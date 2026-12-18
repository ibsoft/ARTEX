package server

// egress_probe_test.go —— offline tests for the egress probes.
// Every service is started locally with httptest and the real internet is
// never touched — otherwise CI would fail randomly on network hiccups.

import (
	"context"
	"encoding/pem"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

// fakeIPServer starts a fake IP echo service. It uses the documentation-only
// network range so it cannot be confused with a real address.
func fakeIPServer(ip string) *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ip":"` + ip + `"}`))
	}))
}

func TestProbeOneUserAgent(t *testing.T) {
	for _, ua := range []string{"", "Captured-UA/1.0"} {
		t.Run(ua, func(t *testing.T) {
			t.Setenv("ARTEX_INSBHRS_HTTP_USER_AGENT", ua)
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if got := r.UserAgent(); ua == "" && !strings.HasPrefix(got, "Mozilla/5.0 ") {
					t.Errorf("random UA missing: %q", got)
				} else if ua != "" && got != ua {
					t.Errorf("User-Agent = %q, want %q", got, ua)
				}
				fmt.Fprint(w, `{"ip":"203.0.113.7"}`)
			}))
			defer server.Close()
			ip, err := probeOne(context.Background(), server.Client(), server.URL)
			if err != nil || ip != "203.0.113.7" {
				t.Fatalf("ip = %q, err = %v", ip, err)
			}
		})
	}
}

// TestProbeEgress covers the input/response shapes of probeEgress: success, an
// invalid scheme, a dead proxy, a bad response and the fallback.
// Every case brings its own server and assertions, so the t.Run name points
// straight at the failing case.
func TestProbeEgress(t *testing.T) {
	okSrv := fakeIPServer("203.0.113.7")
	defer okSrv.Close()
	htmlSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte("<html><body>access denied</body></html>"))
	}))
	defer htmlSrv.Close()
	deniedSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "nope", http.StatusForbidden)
	}))
	defer deniedSrv.Close()
	fallbackSrv := fakeIPServer("203.0.113.42")
	defer fallbackSrv.Close()
	proxy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Host {
		case strings.TrimPrefix(okSrv.URL, "http://"):
			_, _ = w.Write([]byte(`{"ip":"203.0.113.7"}`))
		case strings.TrimPrefix(htmlSrv.URL, "http://"):
			_, _ = w.Write([]byte("<html><body>access denied</body></html>"))
		case strings.TrimPrefix(deniedSrv.URL, "http://"):
			http.Error(w, "nope", http.StatusForbidden)
		case strings.TrimPrefix(fallbackSrv.URL, "http://"):
			_, _ = w.Write([]byte(`{"ip":"203.0.113.42"}`))
		default:
			http.Error(w, "unknown target", http.StatusBadGateway)
		}
	}))
	defer proxy.Close()

	cases := []struct {
		name    string
		proxy   string
		probes  []string
		timeout time.Duration
		check   func(t *testing.T, res egressProbeResult)
	}{
		{
			name: "IP obtained through the proxy", proxy: proxy.URL, probes: []string{okSrv.URL}, timeout: 5 * time.Second,
			check: func(t *testing.T, res egressProbeResult) {
				if !res.OK || res.ExitIP != "203.0.113.7" || res.Via != "http" {
					t.Fatalf("got %+v, want success with via=http and IP=203.0.113.7", res)
				}
			},
		},
		{
			// The elapsed time proves it never really hit the network.
			name: "invalid scheme rejected locally", proxy: "ftp://127.0.0.1:21", probes: nil, timeout: time.Second,
			check: func(t *testing.T, res egressProbeResult) {
				if res.OK || res.Error == "" {
					t.Fatalf("an invalid scheme must fail with a reason, got %+v", res)
				}
				if res.LatencyMS > 500 {
					t.Fatalf("the format check must happen locally, %dms is too slow", res.LatencyMS)
				}
				// A nil slice serializes to JSON null and the frontend expects an
				// array.
				if res.Probes == nil {
					t.Fatal("probes must not be nil (it serializes to null)")
				}
			},
		},
		{
			// The core regression covered here: the format is valid but the port
			// is not open, and that has to be recognized.
			name: "dead proxy carries a reason", proxy: "socks5://127.0.0.1:1",
			probes: []string{"http://example.invalid"}, timeout: 2 * time.Second,
			check: func(t *testing.T, res egressProbeResult) {
				if res.OK {
					t.Fatal("a dead proxy must not succeed")
				}
				if len(res.Probes) == 0 || res.Probes[0].Error == "" {
					t.Fatalf("expected at least one attempt with a reason, got %+v", res.Probes)
				}
			},
		},
		{
			name: "HTML is not taken for an IP", proxy: proxy.URL, probes: []string{htmlSrv.URL}, timeout: 5 * time.Second,
			check: func(t *testing.T, res egressProbeResult) {
				if res.OK {
					t.Fatalf("an anti-bot/error page must not be taken for an IP, exit_ip=%q", res.ExitIP)
				}
			},
		},
		{
			name: "a failing first address falls back to the next", proxy: proxy.URL,
			probes: []string{deniedSrv.URL, fallbackSrv.URL}, timeout: 5 * time.Second,
			check: func(t *testing.T, res egressProbeResult) {
				if !res.OK || res.ExitIP != "203.0.113.42" {
					t.Fatalf("expected a fallback to the second address and success, got %+v", res)
				}
				if len(res.Probes) != 2 {
					t.Fatalf("expected two recorded attempts, got %d", len(res.Probes))
				}
			},
		},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			c.check(t, probeEgress(context.Background(), c.proxy, "", c.probes, c.timeout))
		})
	}
}

// TestProbeEgressThroughProxy verifies that the request **really went through
// the proxy**, and confirms that via / via_label are filled in together.
//
// It asserts that "the proxy received the request", not that "the result is
// right": without Transport.Proxy the probe would still succeed (a direct
// connection returns the IP), which would create the illusion of "it looks
// like it used the proxy but did not". The fake proxy here does not forward
// anything and just answers with an IP — over plain HTTP through a proxy Go
// sends it the absolute URI.
func TestProbeEgressThroughProxy(t *testing.T) {
	var proxied int32
	proxy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		atomic.AddInt32(&proxied, 1)
		_, _ = w.Write([]byte(`{"ip":"198.51.100.9"}`))
	}))
	defer proxy.Close()

	res := probeEgress(context.Background(), proxy.URL, "", []string{"http://example.invalid/ip"}, 5*time.Second)
	if !res.OK {
		t.Fatalf("probing through the proxy should succeed: %s / %+v", res.Error, res.Probes)
	}
	if atomic.LoadInt32(&proxied) == 0 {
		t.Fatal("the proxy received no request — the Transport did not use the proxy")
	}
	if res.ExitIP != "198.51.100.9" {
		t.Fatalf("egress IP = %q, want the 198.51.100.9 returned by the proxy", res.ExitIP)
	}
	if res.Via != "http" || res.ViaLabel != "HTTP proxy" {
		t.Fatalf("via/via_label are wrong: %q / %q", res.Via, res.ViaLabel)
	}
}

// TestProbeEgressTrustsCustomCA simulates the critical "through the MITM" path:
// without the CA it must fail (which proves that trusting it is required), and
// with the CA it succeeds.
func TestProbeEgressTrustsCustomCA(t *testing.T) {
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"ip":"192.0.2.5"}`))
	}))
	defer srv.Close()

	caPath := filepath.Join(t.TempDir(), "ca.pem")
	pemBytes := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: srv.Certificate().Raw})
	if err := os.WriteFile(caPath, pemBytes, 0o600); err != nil {
		t.Fatal(err)
	}

	if res := probeEgress(context.Background(), "", "", []string{srv.URL}, 5*time.Second); res.OK {
		t.Fatal("it must not succeed while the self-signed CA is not trusted")
	}
	proxy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodConnect {
			http.Error(w, "CONNECT required", http.StatusMethodNotAllowed)
			return
		}
		upstream, err := net.Dial("tcp", r.Host)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadGateway)
			return
		}
		client, rw, err := http.NewResponseController(w).Hijack()
		if err != nil {
			_ = upstream.Close()
			return
		}
		_, _ = fmt.Fprint(rw, "HTTP/1.1 200 Connection Established\r\n\r\n")
		_ = rw.Flush()
		go func() {
			_, _ = io.Copy(upstream, client)
			_ = upstream.Close()
		}()
		_, _ = io.Copy(client, upstream)
		_ = client.Close()
	}))
	defer proxy.Close()
	res := probeEgress(context.Background(), proxy.URL, caPath, []string{srv.URL}, 5*time.Second)
	if !res.OK || res.ExitIP != "192.0.2.5" {
		t.Fatalf("after trusting the CA it should get the IP, got %+v / %+v", res.Error, res.Probes)
	}
}

// TestJudgeEgress verifies how "overall pass" is decided: with a proxy
// configured ② decides, and only when ② is skipped does ① count.
func TestJudgeEgress(t *testing.T) {
	ok := egressProbeResult{OK: true, ExitIP: "1.2.3.4"}
	bad := egressProbeResult{OK: false, Error: "x"}

	cases := []struct {
		name string
		rep  egressReport
		want bool
	}{
		{"no proxy configured: only ① direct", egressReport{Checks: []egressCheck{
			{Key: "direct", Result: ok}, {Key: "global", Skipped: true},
		}}, true},
		{"proxy configured and working", egressReport{Checks: []egressCheck{
			{Key: "direct", Result: ok}, {Key: "global", Result: ok},
		}}, true},
		// The critical rule: the direct connection works but the proxy does
		// not, so the overall result must fail — otherwise a green light is
		// shown.
		{"direct works but the proxy does not", egressReport{Checks: []egressCheck{
			{Key: "direct", Result: ok}, {Key: "global", Result: bad},
		}}, false},
		{"proxy works, direct does not", egressReport{Checks: []egressCheck{
			{Key: "direct", Result: bad}, {Key: "global", Result: ok},
		}}, true},
		{"both rows failed", egressReport{Checks: []egressCheck{
			{Key: "direct", Result: bad}, {Key: "global", Result: bad},
		}}, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := judgeEgress(c.rep); got != c.want {
				t.Fatalf("got %v want %v", got, c.want)
			}
		})
	}
}

// TestEgressWarnings covers when each of the five reminders fires and when it
// must not fire.
// Every case declares the substring that "must appear" and the one that "must
// not appear", locking both sides at once.
func TestEgressWarnings(t *testing.T) {
	okChecks := []egressCheck{
		{Key: "direct", Result: egressProbeResult{OK: true, ExitIP: "9.9.9.9"}},
		{Key: "global", Result: egressProbeResult{OK: true, ExitIP: "8.8.8.8"}},
	}
	sameIP := []egressCheck{
		{Key: "direct", Result: egressProbeResult{OK: true, ExitIP: "9.9.9.9"}},
		{Key: "global", Result: egressProbeResult{OK: true, ExitIP: "9.9.9.9"}},
	}
	proxyDown := []egressCheck{
		{Key: "direct", Result: egressProbeResult{OK: true, ExitIP: "9.9.9.9"}},
		{Key: "global", Result: egressProbeResult{OK: false, Error: "connection refused"}},
	}

	cases := []struct {
		name    string
		rep     egressReport
		pending bool
		saved   string
		want    string // the substring that must appear (empty = not checked)
		wantNot string // the substring that must not appear
	}{
		{"W2 capture off + socks5", egressReport{Capture: false, Configured: "socks5://1.2.3.4:1080", Checks: okChecks},
			false, "socks5://1.2.3.4:1080", "python urllib", ""},
		{"W2 no false positive: the saved one is http", egressReport{Capture: false, Configured: "socks5://1.2.3.4:1080", Checks: okChecks},
			true, "http://1.2.3.4:8080", "", "python urllib"},
		{"W2 no miss: only the saved one is socks5", egressReport{Capture: false, Configured: "http://1.2.3.4:8080", Checks: okChecks},
			true, "socks5://1.2.3.4:1080", "python urllib", ""},
		{"W2 not mentioned when ② does not work", egressReport{Capture: false, Configured: "socks5://1.2.3.4:1080", Checks: proxyDown},
			false, "socks5://1.2.3.4:1080", "", "python urllib"},
		{"W3 both rows show the same IP", egressReport{Configured: "http://1.2.3.4:8080", Checks: sameIP},
			false, "", "egress IPs are identical", ""},
		{"W3 no false positive: the IPs differ", egressReport{Configured: "http://1.2.3.4:8080", Checks: okChecks},
			false, "", "", "egress IPs are identical"},
		{"W4 capture on + no proxy", egressReport{Capture: true, Configured: ""},
			false, "", "still direct", ""},
		{"W4 no false positive: a proxy is still saved", egressReport{Capture: true, Configured: ""},
			true, "http://1.2.3.4:8080", "", "global proxy is empty"},
		{"W1 the form value is not saved", egressReport{Capture: false, Configured: "socks5://1.2.3.4:1080"},
			true, "", "not saved yet", ""},
		{"W5 loopback 127.0.0.1", egressReport{Configured: "http://127.0.0.1:7897"},
			false, "", "loopback address", ""},
		{"W5 loopback localhost", egressReport{Configured: "socks5://localhost:1080"},
			false, "", "loopback address", ""},
		{"W5 no false positive: a LAN address", egressReport{Configured: "http://192.168.1.5:8080"},
			false, "", "", "loopback address"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			w := egressWarnings(c.rep, c.pending, c.saved)
			if c.want != "" && !hasSubstr(w, c.want) {
				t.Fatalf("expected %q, got %v", c.want, w)
			}
			if c.wantNot != "" && hasSubstr(w, c.wantNot) {
				t.Fatalf("must not contain %q, got %v", c.wantNot, w)
			}
		})
	}
}

// TestSchemeLabel makes sure the UI never shows an unreadable fragment like
// "via http".
func TestSchemeLabel(t *testing.T) {
	cases := map[string]string{
		"http":    "HTTP proxy",
		"HTTPS":   "HTTPS proxy", // case-insensitive
		"socks5":  "SOCKS5 proxy",
		"socks5h": "SOCKS5 proxy",
		"socks4":  "SOCKS4 proxy", // fallback for an unknown scheme: at least readable
	}
	for in, want := range cases {
		if got := schemeLabel(in); got != want {
			t.Errorf("schemeLabel(%q)=%q, want %q", in, got, want)
		}
	}
}

// TestEgressTarget locks down the core decision: where the ② row is actually
// sent.
// The third case (capture on + not saved) is the easiest to get wrong — taking
// the MITM path by default would measure the old proxy.
func TestEgressTarget(t *testing.T) {
	const (
		cfg  = "http://10.0.0.9:8080"
		mitm = "http://127.0.0.1:8788"
		ca   = "/app/data/traffic/_ca/mitmproxy-ca-cert.pem"
	)

	cases := []struct {
		name      string
		cfg       string
		capture   bool
		pending   bool
		agentPrxy string
		wantAddr  string
		wantCA    string
		wantViaM  bool
	}{
		{"capture off: direct with the form value", cfg, false, false, mitm, cfg, "", false},
		{"capture off + not saved: still direct with the form value", cfg, false, true, mitm, cfg, "", false},
		{"capture on + saved: go through the MITM with the CA", cfg, true, false, mitm, mitm, ca, true},
		{"capture on + not saved: skip the MITM", cfg, true, true, mitm, cfg, "", false},
		{"empty proxy: no request is sent", "", true, false, mitm, "", "", false},
		// Edge case: capture is on but the MITM address is unavailable, so fall
		// back to the form value — never return an empty address.
		{"capture on but no MITM address", cfg, true, false, "", cfg, "", false},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			addr, gotCA, viaM := egressTarget(c.cfg, c.capture, c.pending, c.agentPrxy, ca)
			if addr != c.wantAddr || gotCA != c.wantCA || viaM != c.wantViaM {
				t.Fatalf("got (addr=%q ca=%q viaMITM=%v), want (%q %q %v)",
					addr, gotCA, viaM, c.wantAddr, c.wantCA, c.wantViaM)
			}
		})
	}
}

// TestBuildProbeTransport covers the three invariants of the Transport: a
// direct connection ignores the environment variables, a missing CA file is an
// error and invalid CA content is an error too.
func TestBuildProbeTransport(t *testing.T) {
	// This cannot be tested by setting the env var and sending a request:
	// ProxyFromEnvironment only initializes once per process, so after an
	// earlier case the env var has no effect and the test would be falsely
	// green. Assert directly that Proxy is nil instead.
	t.Run("a direct connection ignores HTTP_PROXY", func(t *testing.T) {
		t.Setenv("HTTP_PROXY", "http://127.0.0.1:9")
		t.Setenv("HTTPS_PROXY", "http://127.0.0.1:9")
		tr, err := buildProbeTransport(nil, "")
		if err != nil {
			t.Fatalf("an empty CA must not error: %v", err)
		}
		if tr.Proxy != nil {
			t.Fatal("the Transport of a direct connection must not set Proxy, otherwise it would read HTTP_PROXY")
		}
	})

	t.Run("the CA file does not exist", func(t *testing.T) {
		if _, err := buildProbeTransport(nil, "/nonexistent/ca.pem"); err == nil {
			t.Fatal("it must return an error instead of silently degrading into a Transport that reports x509")
		}
	})

	t.Run("the CA content is not PEM", func(t *testing.T) {
		bad := filepath.Join(t.TempDir(), "bad.pem")
		if err := os.WriteFile(bad, []byte("not a pem"), 0o600); err != nil {
			t.Fatal(err)
		}
		if _, err := buildProbeTransport(nil, bad); err == nil {
			t.Fatal("it must return an error")
		}
	})
}

// hasSubstr reports whether any warning in the list contains the substring.
func hasSubstr(list []string, sub string) bool {
	for _, s := range list {
		if strings.Contains(s, sub) {
			return true
		}
	}
	return false
}

// TestValidateProbeURL locks down the allow-list boundary of probe_url:
// private networks are allowed, this machine and link-local addresses are not.
func TestValidateProbeURL(t *testing.T) {
	t.Setenv(repeaterAllowLocalEnv, "1") // probe_url must not be affected by the repeater escape hatch

	ok := []string{
		"http://192.168.132.130:19000/", // the main use of a custom probe service
		"https://api.ipify.org?format=json",
		"http://10.0.0.5:8080/",
		"https://172.16.10.20/",
		"http://example.com/",
	}
	for _, raw := range ok {
		if _, err := validateProbeURL(raw); err != nil {
			t.Fatalf("%s should be allowed, but got %v", raw, err)
		}
	}

	bad := map[string]string{
		"ftp://example.com/":             "only supports http / https",
		"file:///etc/passwd":             "only supports http / https",
		"/relative/path":                 "only supports http / https",
		"http:///nohost":                 "missing the host name",
		"http://127.0.0.1:8080/":         "Refusing to access a local",
		"http://localhost:8080/":         "Refusing to access a local",
		"http://169.254.169.254/latest/": "Refusing to access a local",
		"http://[::1]:8080/":             "Refusing to access a local",
	}
	for raw, want := range bad {
		_, err := validateProbeURL(raw)
		if err == nil {
			t.Fatalf("%s should be rejected", raw)
		}
		if !strings.Contains(err.Error(), want) {
			t.Fatalf("the error for %s should contain %q, got %v", raw, want, err)
		}
	}
}

// TestProbeCheckRedirect confirms that redirects are validated hop by hop:
// cross-host, this machine and too many hops are all broken.
func TestProbeCheckRedirect(t *testing.T) {
	t.Setenv(repeaterAllowLocalEnv, "")

	via := []*http.Request{httptest.NewRequest(http.MethodGet, "https://api.ipify.org", nil)}
	if err := probeCheckRedirect(httptest.NewRequest(http.MethodGet, "https://api.ipify.org/ip", nil), via); err != nil {
		t.Fatalf("a same-host redirect should be allowed, got %v", err)
	}
	if err := probeCheckRedirect(httptest.NewRequest(http.MethodGet, "https://ifconfig.me/ip", nil), via); err == nil {
		t.Fatal("a redirect to another public host must be rejected")
	}
	if err := probeCheckRedirect(httptest.NewRequest(http.MethodGet, "http://127.0.0.1:8787/api/settings", nil), via); err == nil {
		t.Fatal("a redirect to this machine must be rejected")
	}
	if err := probeCheckRedirect(httptest.NewRequest(http.MethodGet, "https://api.ipify.org", nil),
		[]*http.Request{via[0], via[0], via[0]}); err == nil {
		t.Fatal("more than 3 hops must be rejected")
	}

	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"ip":"203.0.113.9"}`))
	}))
	defer target.Close()
	redirector := httptest.NewServer(http.RedirectHandler(target.URL, http.StatusFound))
	defer redirector.Close()
	_, err := (&http.Client{CheckRedirect: probeCheckRedirect}).Get(redirector.URL)
	if err == nil || !strings.Contains(err.Error(), "Cross-host redirects are rejected") {
		t.Fatalf("a cross-host 302 from httptest should fail, got %v", err)
	}
}

// TestProbeEgressBlocksLoopback confirms that the dial stage really blocks the
// local addresses (the fallback next to the URL validation, which guards
// against "the name only resolves to 127.0.0.1").
func TestProbeEgressBlocksLoopback(t *testing.T) {
	t.Setenv(repeaterAllowLocalEnv, "1")
	srv := fakeIPServer("203.0.113.7")
	defer srv.Close()

	res := probeEgress(context.Background(), "", "", []string{srv.URL}, 2*time.Second)
	if res.OK {
		t.Fatalf("connecting to 127.0.0.1 should fail, got %+v", res)
	}
	if len(res.Probes) != 1 || !strings.Contains(res.Probes[0].Error, "Refusing to access a local") {
		t.Fatalf("the error should explain that the local address was refused, got %+v", res.Probes)
	}
	if strings.Contains(res.Probes[0].Error, repeaterAllowLocalEnv) {
		t.Fatalf("the probe error must not mention the repeater local escape hatch, got %+v", res.Probes[0])
	}
}

// TestMaskSecrets confirms that credentials never leak into the UI.
func TestMaskSecrets(t *testing.T) {
	cases := map[string]string{
		"http://user:pass@192.168.1.5:8080": "http://***@192.168.1.5:8080",
		"http://192.168.1.5:8080":           "http://192.168.1.5:8080",
		`socks5://u:p@h:1080: dial tcp`:     "socks5://***@h:1080: dial tcp",
	}
	for in, want := range cases {
		if got := maskSecrets(in); got != want {
			t.Fatalf("maskSecrets(%q) = %q, want %q", in, got, want)
		}
	}
}
