package server

// egress_probe.go —— connectivity probes for the global egress proxy.
//
// settings.global_proxy is only format-checked when it is saved and not a single
// byte is sent, so a dead proxy still saves fine. Here real probe requests are
// sent: ① the egress IP over a direct connection, ② the egress IP through that
// proxy. ② decides where the request goes — egressTarget is the only place in
// this file that has to judge anything.

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"syscall"
	"time"

	"github.com/Autumn-27/artex-insbhrs/internal/httpidentity"
	"github.com/Autumn-27/artex-insbhrs/traffic"
)

const settingEgressProbeURL = "egress_probe_url"

// defaultEgressProbes are tried in order; the first success wins. Used when no
// custom probe URL is configured.
var defaultEgressProbes = []string{
	"https://api.ipify.org?format=json", // returns {"ip":"1.2.3.4"}
	"https://ifconfig.me/ip",            // returns the plain text 1.2.3.4
}

func (m *Manager) EgressProbeURL() string {
	if m == nil || m.pg == nil {
		return ""
	}
	raw, _, _ := m.pg.GetSetting(settingEgressProbeURL)
	return strings.TrimSpace(raw)
}

// egressProbes reads settings for every probe so saves take effect without a restart.
func (m *Manager) egressProbes() []string {
	if raw := m.EgressProbeURL(); raw != "" {
		return []string{raw}
	}
	return defaultEgressProbes
}

// validateProbeURL only accepts absolute http(s) URLs that point at neither
// "this machine" nor a link-local address.
//
// This endpoint requires a login, but it still has to be guarded: an agent may
// be lured by a target page into calling it, and "this machine" inside a
// container is ARTEX-InsBhrs itself (the admin port, the cloud metadata endpoint
// 169.254.169.254). **Private network addresses are deliberately allowed** —
// the main use of a custom probe service is an intranet echo, and blocking
// 192.168/10/172.16 would defeat the feature.
func validateProbeURL(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	u, err := url.Parse(raw)
	if err != nil {
		return "", errors.New("probe_url is not a valid URL")
	}
	if !strings.EqualFold(u.Scheme, "http") && !strings.EqualFold(u.Scheme, "https") {
		return "", errors.New("probe_url only supports http / https")
	}
	if u.Host == "" || u.Hostname() == "" {
		return "", errors.New("probe_url is missing the host name")
	}
	if err := probeCheckURL(u); err != nil {
		return "", err
	}
	return raw, nil
}

// probeCheckRedirect validates every hop, blocking tricks like "a public
// address 302-redirects to 127.0.0.1".
func probeCheckRedirect(next *http.Request, via []*http.Request) error {
	if len(via) >= 3 {
		return errors.New("Too many redirects")
	}
	if len(via) > 0 && next.URL.Host != via[0].URL.Host {
		return fmt.Errorf("Cross-host redirects are rejected (%s → %s)", via[0].URL.Host, next.URL.Host)
	}
	return probeCheckURL(next.URL)
}

// probeCheckURL rejects only loopback, link-local, unspecified, and multicast
// destinations. RFC1918 addresses remain valid for intranet echo services.
func probeCheckURL(u *url.URL) error {
	host := strings.TrimSuffix(strings.TrimSpace(u.Hostname()), ".")
	if zone := strings.IndexByte(host, '%'); zone >= 0 {
		host = host[:zone]
	}
	ip := net.ParseIP(host)
	if ip == nil && repeaterLooksNumericHost(host) {
		var ok bool
		ip, ok = repeaterParseLegacyIPv4(host)
		if !ok {
			return fmt.Errorf("Rejecting the unresolvable numeric host address %q", host)
		}
	}
	if strings.EqualFold(host, "localhost") || (ip != nil && probeIsBlockedDialIP(ip)) {
		return errors.New("Refusing to access a local/link-local address")
	}
	return nil
}

func probeIsBlockedDialIP(ip net.IP) bool {
	if ip == nil {
		return true
	}
	if v4 := ip.To4(); v4 != nil {
		ip = v4
	}
	return ip.IsLoopback() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() ||
		ip.IsInterfaceLocalMulticast() || ip.IsUnspecified() || ip.IsMulticast()
}

// probeBlockSensitiveDial is always enabled for direct probes. Unlike the
// repeater, probe_url has no local-target escape hatch.
func probeBlockSensitiveDial(_, address string, _ syscall.RawConn) error {
	host, _, err := net.SplitHostPort(address)
	if err != nil {
		return err
	}
	ip := net.ParseIP(host)
	if ip == nil {
		return fmt.Errorf("Cannot resolve the target address %q", host)
	}
	if probeIsBlockedDialIP(ip) {
		return fmt.Errorf("Refusing to access a local/link-local address %s", ip)
	}
	return nil
}

// userinfoRe matches the user:pass@ part of a URL.
var userinfoRe = regexp.MustCompile(`://[^/@\s]+@`)

// maskSecrets strips the username and password from a URL. They would end up in
// Configured / Path / probes[].error, and all three are rendered by the UI or
// written to the log.
func maskSecrets(s string) string { return userinfoRe.ReplaceAllString(s, "://***@") }

// egressAttempt keeps the failure reason per address, so "cannot reach the
// proxy" can be told apart from "the proxy works but the egress does not".
type egressAttempt struct {
	URL       string `json:"url"`
	OK        bool   `json:"ok"`
	IP        string `json:"ip,omitempty"`
	LatencyMS int64  `json:"latency_ms"`
	Error     string `json:"error,omitempty"`
}

// egressProbeResult is the probe summary for one link shape.
type egressProbeResult struct {
	OK        bool            `json:"ok"`
	ExitIP    string          `json:"exit_ip,omitempty"` // the egress IP seen from the outside
	Via       string          `json:"via,omitempty"`     // direct / http / https / socks5
	ViaLabel  string          `json:"via_label,omitempty"`
	LatencyMS int64           `json:"latency_ms"`
	Error     string          `json:"error,omitempty"`
	Probes    []egressAttempt `json:"probes"` // per-address detail, handy for troubleshooting
}

// egressCheck is one row of the report; it maps to one link shape.
type egressCheck struct {
	Key        string            `json:"key"`   // direct | global
	Label      string            `json:"label"` // English description, shown by the frontend as-is
	Path       string            `json:"path"`  // the proxy address actually used (empty = direct)
	Skipped    bool              `json:"skipped,omitempty"`
	SkipReason string            `json:"skip_reason,omitempty"`
	SkipCode   string            `json:"skip_code,omitempty"`
	Result     egressProbeResult `json:"result"`
}

// egressReport is the response body of POST /api/settings/proxy/test.
type egressReport struct {
	OK             bool             `json:"ok"`          // judged by "② via the global proxy"; without a proxy look at "① direct"
	Capture        bool             `json:"capture"`     // whether traffic capture is currently on
	Configured     string           `json:"configured"`  // the global_proxy submitted by the form
	AgentProxy     string           `json:"agent_proxy"` // the actual value returned by ProxyAddr()
	Checks         []egressCheck    `json:"checks"`
	Warnings       []string         `json:"warnings,omitempty"`
	WarningDetails []productMessage `json:"warning_details,omitempty"`
}

// probeEgress touches neither the database nor the Server, so the tests can
// call it directly and fully offline.
func probeEgress(ctx context.Context, proxyRaw, caPEMPath string, probes []string, timeout time.Duration) egressProbeResult {
	start := time.Now()

	// Reuse the traffic package validation so that "what counts as a valid
	// proxy" is defined in exactly one place in the whole project.
	var proxyURL *url.URL
	if strings.TrimSpace(proxyRaw) != "" {
		u, err := traffic.ValidateProxyURL(proxyRaw)
		if err != nil {
			return egressProbeResult{
				OK:        false,
				Error:     maskSecrets(err.Error()),
				LatencyMS: time.Since(start).Milliseconds(),
				// An empty array, not nil: nil serializes to JSON null and the
				// frontend expects an array.
				Probes: []egressAttempt{},
			}
		}
		proxyURL = u
	}

	tr, caErr := buildProbeTransport(proxyURL, caPEMPath)

	client := &http.Client{
		Transport: tr,
		// 2 seconds wider than ctx, so ctx expires first and the error says
		// "context deadline exceeded".
		Timeout:       timeout + 2*time.Second,
		CheckRedirect: probeCheckRedirect,
	}

	attempts := make([]egressAttempt, 0, len(probes))
	for _, target := range probes {
		reqCtx, cancel := context.WithTimeout(ctx, timeout)
		t0 := time.Now()
		ip, err := probeOne(reqCtx, client, target)
		cancel()

		a := egressAttempt{URL: maskSecrets(target), LatencyMS: time.Since(t0).Milliseconds()}
		if err != nil {
			a.Error = maskSecrets(err.Error())
			// Only add a note for certificate errors, otherwise an unreachable
			// proxy would also carry an unrelated CA explanation.
			// It has to go into probes[].error — that is what the UI renders,
			// not result.error.
			if caErr != nil && strings.Contains(a.Error, "certificate") {
				a.Error = "The traffic capture CA is unusable (" + caErr.Error() + "): the certificate error may stem from it. " + a.Error
			}
		} else {
			a.OK, a.IP = true, ip
		}
		attempts = append(attempts, a)

		if a.OK {
			// via describes the proxy protocol, not the network type of the egress.
			via, viaLabel := "direct", "Direct connection"
			if proxyURL != nil {
				via, viaLabel = proxyURL.Scheme, schemeLabel(proxyURL.Scheme)
			}
			return egressProbeResult{
				OK:        true,
				ExitIP:    ip,
				Via:       via,
				ViaLabel:  viaLabel,
				LatencyMS: time.Since(start).Milliseconds(),
				Probes:    attempts,
			}
		}
	}

	return egressProbeResult{
		OK:        false,
		Error:     "All probe addresses failed",
		LatencyMS: time.Since(start).Milliseconds(),
		Probes:    attempts,
	}
}

// schemeLabel turns the protocol name into plain language ("http" → "HTTP proxy").
func schemeLabel(scheme string) string {
	switch strings.ToLower(scheme) {
	case "http":
		return "HTTP proxy"
	case "https":
		return "HTTPS proxy"
	case "socks5", "socks5h":
		return "SOCKS5 proxy"
	default:
		return strings.ToUpper(scheme) + " proxy"
	}
}

// buildProbeTransport cannot use http.DefaultTransport: its Proxy reads the
// HTTP_PROXY of the container, so "testing the direct connection" would really
// go through the proxy. Leaving Proxy nil is what makes it a real direct
// connection.
func buildProbeTransport(proxyURL *url.URL, caPEMPath string) (*http.Transport, error) {
	tr := &http.Transport{
		DisableKeepAlives:   true,
		TLSHandshakeTimeout: 8 * time.Second,
	}
	if proxyURL != nil {
		tr.Proxy = http.ProxyURL(proxyURL)
	} else {
		// For a direct connection check once more at dial time: this blocks
		// "the name only resolves to 127.0.0.1" (DNS rebinding).
		// It is not installed when going through a proxy — the dial then targets
		// the proxy address, and a user-configured local proxy on 127.0.0.1 is
		// allowed.
		tr.DialContext = (&net.Dialer{Timeout: 10 * time.Second, Control: probeBlockSensitiveDial}).DialContext
	}
	// An unusable CA must not panic; the reason is carried back and folded into
	// the failure message — otherwise only x509 shows up and the real cause is
	// hidden.
	if path := strings.TrimSpace(caPEMPath); path != "" {
		pemBytes, err := os.ReadFile(path)
		if err != nil {
			return tr, fmt.Errorf("cannot read %s", path)
		}
		pool := x509.NewCertPool()
		if !pool.AppendCertsFromPEM(pemBytes) {
			return tr, fmt.Errorf("%s is not a valid PEM", path)
		}
		tr.TLSClientConfig = &tls.Config{RootCAs: pool}
	}
	return tr, nil
}

// probeOne supports JSON ({"ip":"..."}) and plain text; if it cannot tell, it
// errors out and never guesses an IP.
func probeOne(ctx context.Context, client *http.Client, target string) (string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return "", err
	}
	httpidentity.Apply(req)

	resp, err := client.Do(req)
	if err != nil {
		// Return it verbatim: dial refused / deadline exceeded / x509 each map to
		// a different failure.
		return "", err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<10))
	if err != nil {
		return "", err
	}
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}

	var v struct {
		IP string `json:"ip"`
	}
	if json.Unmarshal(body, &v) == nil && v.IP != "" {
		if net.ParseIP(strings.TrimSpace(v.IP)) == nil {
			return "", errors.New("the ip field in the response is not a valid IP")
		}
		return strings.TrimSpace(v.IP), nil
	}

	// net.ParseIP also filters out HTML (anti-bot pages, proxy error pages).
	if s := strings.TrimSpace(string(body)); net.ParseIP(s) != nil {
		return s, nil
	}
	return "", fmt.Errorf("cannot parse an IP out of the response (received %d bytes, it may be an anti-bot page or a proxy error page)", len(body))
}

// egressTarget decides where ② sends its request:
//
//	capture off → the form value; capture on + saved → MITM; capture on +
//	not saved → the form value (skip the MITM)
//
// The third case must not go through the MITM: the MITM upstream is only
// updated by SetGlobalProxy, so it never sees the new value in the request body
// and probing it would only measure the old proxy. viaMITM lets the caller
// relax the timeout.
func egressTarget(cfg string, capture, pending bool, agentProxy, agentCA string) (addr, ca string, viaMITM bool) {
	if cfg == "" {
		return "", "", false
	}
	if capture && !pending && agentProxy != "" {
		return agentProxy, agentCA, true
	}
	return cfg, "", false
}

// testEgressProxy mirrors the semantics of testWebSearch: the address comes
// from the request body (so an unsaved value can be tested), empty = test the
// direct connection, and it always returns 200 with the result expressed in
// ok.
func (s *Server) testEgressProxy(w http.ResponseWriter, r *http.Request) {
	var req struct {
		GlobalProxy string  `json:"global_proxy"`
		ProbeURL    *string `json:"probe_url"` // omitted = the saved address; empty string = the defaults; non-empty = a temporary override
		Resume      bool    `json:"resume"`    // a manual settings probe may release paused_by_proxy tasks
	}
	// The request body carries a single address, so cap its size instead of
	// accepting a huge payload.
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	// An empty body is equivalent to testing the direct connection.
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeErr(w, 400, err.Error())
		return
	}

	probes := s.m.egressProbes()
	if req.ProbeURL != nil {
		probes = defaultEgressProbes
		if u := strings.TrimSpace(*req.ProbeURL); u != "" {
			checked, err := validateProbeURL(u)
			if err != nil {
				writeErr(w, 400, err.Error())
				return
			}
			probes = []string{checked}
		}
	}

	// These three calls decide which route the agent actually takes.
	capture := s.m.TrafficEnabled() // the traffic capture switch
	agentProxy := s.m.ProxyAddr()   // the proxy address the agent actually uses
	agentCA := s.m.ProxyCACert()    // the MITM CA path while capture is on; empty when it is off
	savedProxy := s.m.GlobalProxy() // the saved global_proxy

	// Overall cap of 40s: a single Timeout only backstops one attempt, not the
	// total; the frontend fetch has no timeout.
	ctx, cancel := context.WithTimeout(r.Context(), 40*time.Second)
	defer cancel()
	var proxyGuards map[string]proxyReconnectGuard
	if req.Resume {
		proxyGuards = s.snapshotProxyReconnectGuardsWithExhausted(false, true)
	}

	configuredProxy := strings.TrimSpace(req.GlobalProxy)
	if strings.Contains(configuredProxy, "***") || strings.Contains(configuredProxy, "******") {
		configuredProxy = s.m.GlobalProxy()
	}
	// When the form value differs from the saved value, ② still probes the form
	// value, but the agent uses the saved one — that has to be flagged.
	// Normalize before comparing: a trailing slash does not mean "not saved".
	pending := normalizeProxy(configuredProxy) != normalizeProxy(savedProxy)
	rep := egressReport{
		Capture:    capture,
		Configured: maskSecrets(configuredProxy),
		AgentProxy: maskSecrets(agentProxy),
	}

	rep.Checks = append(rep.Checks, egressCheck{
		Key:    "direct",
		Label:  "① Direct egress IP (no proxy)",
		Result: s.runProxyProbe(ctx, "", "", probes, 10*time.Second),
	})

	if configuredProxy != "" {
		probeAddr, probeCA, viaMITM := egressTarget(configuredProxy, capture, pending, agentProxy, agentCA)
		timeout := 10 * time.Second
		if viaMITM {
			timeout = 15 * time.Second // one extra TLS decrypt + re-sign hop
		}
		rep.Checks = append(rep.Checks, egressCheck{
			Key:   "global",
			Label: "② Egress IP through the global proxy",
			// Path is the address actually probed (8788 when going through the
			// MITM); that is the one to look at when troubleshooting.
			Path:   maskSecrets(probeAddr),
			Result: s.runProxyProbe(ctx, probeAddr, probeCA, probes, timeout),
		})
	} else {
		skipReason := "The field is empty, no proxy is configured"
		skipCode := "no_proxy"
		if savedProxy != "" {
			// Saying "no proxy is configured" would contradict W1 ("the agent
			// still uses xxx").
			skipReason = "The field is empty; the saved proxy is still active"
			skipCode = "saved_proxy_active"
		}
		rep.Checks = append(rep.Checks, egressCheck{
			Key:        "global",
			Label:      "② Egress IP through the global proxy",
			Skipped:    true,
			SkipReason: skipReason,
			SkipCode:   skipCode,
			Result:     egressProbeResult{Probes: []egressAttempt{}},
		})
	}

	rep.OK = judgeEgress(rep)
	rep.Warnings = egressWarnings(rep, pending, savedProxy)
	rep.WarningDetails = egressWarningDetails(rep, pending, savedProxy)
	if req.Resume && rep.OK && !pending {
		// The navbar uses the same probe endpoint for display-only polling but
		// omits resume. Only an explicit settings-page test can release the
		// guarded paused_by_proxy tasks.
		s.proxyReconnectSuccessWithGuards(proxyGuards, nil)
	}
	writeJSON(w, 200, rep)
}

// normalizeProxy only normalizes the spelling, it does not validate; an empty
// string and a parse failure are returned as they are.
func normalizeProxy(raw string) string {
	return strings.TrimRight(strings.TrimSpace(raw), "/")
}

// judgeEgress is judged by ②; only when ② is skipped does ① count. It is not
// enough that "any row succeeded".
func judgeEgress(rep egressReport) bool {
	for _, c := range rep.Checks {
		if c.Key == "global" && !c.Skipped {
			return c.Result.OK
		}
	}
	for _, c := range rep.Checks {
		if c.Key == "direct" {
			return c.Result.OK
		}
	}
	return false
}

// egressWarnings produces the reminders that are easy to miss when only
// looking at the numbers.
func egressWarnings(rep egressReport, pending bool, savedProxy string) []string {
	var out []string
	for _, notice := range egressWarningDetails(rep, pending, savedProxy) {
		out = append(out, notice.Message)
	}
	return out
}

func egressWarningDetails(rep egressReport, pending bool, savedProxy string) []productMessage {
	var out []productMessage
	add := func(code string, params map[string]any, message string) {
		out = append(out, productMessage{Code: code, Params: params, Message: message})
	}
	safeSavedProxy := maskSecrets(savedProxy)

	// W1 the agent uses the saved configuration; without saying so it looks
	// like "the test passed = the configuration is good".
	if pending {
		switch {
		case rep.Configured == "":
			add("pending_direct", map[string]any{"proxy": safeSavedProxy}, "This address is not saved yet, the agent still uses "+safeSavedProxy+". Saving switches it to a direct connection.")
		case savedProxy == "":
			add("pending_proxy", nil, "This address is not saved yet, the agent still connects directly. "+
				"The result above corresponds to the value in the field; it applies once you save.")
		default:
			add("pending_change", map[string]any{"proxy": safeSavedProxy}, "This address is not saved yet, the agent still uses "+safeSavedProxy+
				". The result above corresponds to the value in the field; it applies once you save.")
		}
	}

	var directIP, proxyIP string
	proxyOK := false
	for _, c := range rep.Checks {
		switch c.Key {
		case "direct":
			directIP = c.Result.ExitIP
		case "global":
			if !c.Skipped {
				proxyIP = c.Result.ExitIP
				proxyOK = c.Result.OK
			}
		}
	}

	// W2 looks at the saved value; it is only shown when ② succeeded — without
	// a working ② the claim "it works here" does not even hold.
	if !rep.Capture && proxyOK && strings.HasPrefix(strings.ToLower(savedProxy), "socks5") {
		add("socks_without_capture", nil, "This is \"capture disabled + socks5\": the test uses the Go client (which always honours the proxy), "+
			"but the agent tools may not — curl can use it while python urllib fails outright. "+
			"So a successful test here does not mean every tool can; enable traffic capture (the MITM proxy dials for you) for a stable result.")
	}

	// W3 both rows are identical → the proxy may not be in effect, or the peer
	// is just forwarding transparently.
	if directIP != "" && proxyIP != "" && directIP == proxyIP {
		add("same_ip", map[string]any{"ip": directIP}, fmt.Sprintf("The direct and proxied egress IPs are identical (%s): the proxy may not be in effect and is only forwarding transparently, "+
			"or the jump host and this machine share the same NAT (so the egress is identical anyway). "+
			"To tell them apart: enter an intranet echo service as the \"custom IP probe service\" and check whether the source IP it sees becomes the jump host.", directIP))
	}

	// W4 also looks at the saved value, otherwise it contradicts W1.
	if rep.Capture && savedProxy == "" {
		add("capture_direct", nil, "Traffic capture is enabled, but the global proxy is empty: capture only records, the egress is still direct.")
	}

	// W5 inside a container 127.0.0.1 means the container itself and cannot
	// reach a proxy on the host.
	if isLoopbackProxy(rep.Configured) {
		add("loopback_proxy", nil, "The proxy address is a loopback address (127.0.0.1 / localhost). "+
			"If ARTEX-InsBhrs runs in a container, 127.0.0.1 here refers to the container itself and cannot reach the proxy on the host; "+
			"use a reachable host IP instead (e.g. http://192.168.x.x:port).")
	}

	return out
}

func isLoopbackProxy(raw string) bool {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || u.Hostname() == "" {
		return false
	}
	h := strings.ToLower(u.Hostname())
	if h == "localhost" {
		return true
	}
	ip := net.ParseIP(h)
	return ip != nil && ip.IsLoopback()
}
