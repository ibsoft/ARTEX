package notify

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"strings"
	"syscall"
	"time"
)

// allowLocalTargets decides whether messages may be delivered to loopback or
// link-local addresses.
//
// It refuses by default. These address ranges are not where an IM robot or a
// public mail server lives, and what they can reach is sensitive: the admin
// port of another service on the same machine, and the metadata endpoint of a
// cloud environment (169.254.169.254, which exposes the instance
// credentials). The delivery address is configured by an administrator, but a
// borrowed admin session (XSS/CSRF) or a second person sharing the same JWT
// can change the configuration and read the response back — doJSON writes the
// first 200 bytes of a 4xx/5xx body into last_error, and the delivery history
// API echoes it, which makes a semi-blind read primitive.
//
// A "local SMTP relay" (postfix on 127.0.0.1:25), however, is a common
// setup for self-hosted mail and a blanket ban would lock people out. So
// instead of hard-coding a permission there is an explicit escape hatch:
// setting ARTEX_INSBHRS_NOTIFY_ALLOW_LOCAL=1 allows it.
//
// It is exported as AllowLocalTargetsEnv so that the tests can turn it on
// explicitly — this package and the server package use httptest fake receivers
// on 127.0.0.1 in many cases, and without it the guard would block them
// all.
const AllowLocalTargetsEnv = "ARTEX_INSBHRS_NOTIFY_ALLOW_LOCAL"

func allowLocalTargets() bool {
	v := strings.TrimSpace(os.Getenv(AllowLocalTargetsEnv))
	return v == "1" || strings.EqualFold(v, "true")
}

// isBlockedDialIP reports whether the target IP belongs to an address range
// that is not allowed by default.
//
// Only loopback, link-local (including the cloud metadata address
// 169.254.169.254), unspecified and multicast are refused.
// RFC1918 private networks are **not** refused: an in-house Mattermost or SMTP
// relay is a very common legitimate use, and blocking them as well would make
// the feature unusable in real deployments. The trade-off is deliberate — the
// protection has to block the genuinely sensitive targets without putting
// ordinary deployments out of business.
func isBlockedDialIP(ip net.IP) bool {
	if ip == nil {
		return true
	}
	// An IPv4-mapped IPv6 address (::ffff:127.0.0.1) has to be converted back
	// to IPv4 before the check, otherwise the check is bypassed.
	if v4 := ip.To4(); v4 != nil {
		ip = v4
	}
	return ip.IsLoopback() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() ||
		ip.IsInterfaceLocalMulticast() || ip.IsUnspecified() || ip.IsMulticast()
}

// blockInternalDial is the Control hook of the http.Transport dialer; it
// checks the target address **when the connection is established**.
//
// Why it sits in the dialing phase rather than only in the save-time
// validation: this is the point where the check finally takes effect.
// It also covers the two ways the save-time validation can be bypassed — DNS
// rebinding (the validation resolves to a public IP, the real connection
// resolves to an internal one) and redirects (cross-host redirects are
// already refused, but a same-host redirect can still point the path
// elsewhere).
func blockInternalDial(_, address string, _ syscall.RawConn) error {
	if allowLocalTargets() {
		return nil
	}
	host, _, err := net.SplitHostPort(address)
	if err != nil {
		return err
	}
	ip := net.ParseIP(host)
	if ip == nil {
		return fmt.Errorf("cannot resolve the target address %q", host)
	}
	if isBlockedDialIP(ip) {
		return fmt.Errorf("refusing to deliver to a local/link-local address %s (if you really must deliver to a local service, set %s=1)", ip, AllowLocalTargetsEnv)
	}
	return nil
}

// notifyTransport adds nothing but a dial guard on top of the default
// transport.
// Clone keeps all of the default tuning (connection pool, HTTP/2, timeouts,
// proxy, …) so that adding one check does not change any other behaviour.
var notifyTransport = func() *http.Transport {
	t, ok := http.DefaultTransport.(*http.Transport)
	if !ok {
		return &http.Transport{}
	}
	clone := t.Clone()
	clone.DialContext = (&net.Dialer{Timeout: 10 * time.Second, Control: blockInternalDial}).DialContext
	return clone
}()

// httpClient is the client shared by every channel delivery.
//
// It deliberately does **not** reuse the project's global egress proxy (the
// server-side GlobalProxy): that proxy exists for pentest target traffic and
// is often an unstable tunnel, while the availability of notifications must
// not be held hostage by the flakiness of the target network. IM pushes can go
// out directly. The timeout is 15 seconds — a peer slower than that is
// effectively broken already.
//
// Cross-host redirects are refused: the delivery addresses of this feature
// all have the shape of "one fixed endpoint" and normally never redirect to
// another host, while the credentials of these platforms (DingTalk's
// access_token, WeCom's key, Telegram's bot token) are **in the URL**, so
// following a cross-host redirect amounts to handing the credentials to the
// redirect target. Same-host redirects (such as a trailing slash) are still
// allowed.
var httpClient = &http.Client{
	Timeout:   15 * time.Second,
	Transport: notifyTransport,
	CheckRedirect: func(req *http.Request, via []*http.Request) error {
		if len(via) >= 5 {
			return errors.New("too many redirects")
		}
		if len(via) > 0 && req.URL.Host != via[0].URL.Host {
			return fmt.Errorf("refusing a cross-host redirect (%s → %s)", via[0].URL.Host, req.URL.Host)
		}
		return nil
	},
}

// respBodyLimit caps the size of the response body that is read. A
// misbehaving peer can return an enormous body, while all we need is the
// error code and a short description to show in the delivery history.
const respBodyLimit = 8 << 10

// doJSON sends one request and returns the response body (length-capped).
//
// A nil payload sends an empty body (used for GET or for platforms that do
// not want a body). The headers are attached verbatim and carry the custom
// headers of the generic webhook.
//
// Classifying the errors is the core responsibility of this function: network
// level failures and 5xx/408/429 are "retryable", the remaining 4xx are
// "permanent" — retrying a 403 just writes the same error to the log three
// times.
func doJSON(ctx context.Context, method, url string, headers map[string]string, payload any) ([]byte, error) {
	var body io.Reader
	if payload != nil {
		raw, err := json.Marshal(payload)
		if err != nil {
			// A serialization failure is a local bug (a configuration field has
			// the wrong type); retrying will not help.
			return nil, Permanent(fmt.Errorf("failed to build the request body: %w", err))
		}
		body = bytes.NewReader(raw)
	}
	req, err := http.NewRequestWithContext(ctx, method, url, body)
	if err != nil {
		// An invalid URL is most likely a typo by the user and is a permanent
		// failure.
		// err is not passed through here either: the error text of url.Parse
		// contains the full URL.
		return nil, Permanent(fmt.Errorf("invalid request URL: %s", redactRequestTarget(url)))
	}
	if payload != nil {
		req.Header.Set("Content-Type", "application/json; charset=utf-8")
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := httpClient.Do(req)
	if err != nil {
		// Connection refused, DNS failure, timeout — mostly transient faults
		// that are left to the backoff retry.
		//
		// The error text has to be redacted before it leaves. The reason:
		// http.Client.Do returns a *url.Error whose Error() is
		// `Op "full URL": underlying error`, and the credentials of the
		// platforms supported here are **in the URL** (DingTalk access_token,
		// WeCom key, Feishu hook id, Telegram /bot<token>/).
		// Unredacted, the credentials would flow out through this error into
		// four places: the last_error of notification_deliveries (stored in
		// clear text), the response of the delivery history API (**bypassing
		// the channel configuration's masking**), the server logs, and the 502
		// text the test-send endpoint returns to the frontend.
		return nil, fmt.Errorf("request failed: %s", redactTransportError(err))
	}
	defer resp.Body.Close()
	raw, readErr := io.ReadAll(io.LimitReader(resp.Body, respBodyLimit))
	if readErr != nil {
		return nil, fmt.Errorf("failed to read the response: %w", readErr)
	}
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return raw, nil
	}
	// 429 (rate limit) and 408 (timeout) are worth retrying; the remaining 4xx
	// are configuration or permission problems where a retry is pointless.
	if resp.StatusCode == http.StatusTooManyRequests || resp.StatusCode == http.StatusRequestTimeout {
		return nil, fmt.Errorf("the peer rate limited us or timed out (HTTP %d): %s", resp.StatusCode, snippet(raw))
	}
	if resp.StatusCode >= 500 {
		return nil, fmt.Errorf("the peer service failed (HTTP %d): %s", resp.StatusCode, snippet(raw))
	}
	return nil, Permanent(fmt.Errorf("the peer rejected the request (HTTP %d): %s", resp.StatusCode, snippet(raw)))
}

// snippet squeezes the response body into a short single line for error
// messages. A response may contain newlines and a lot of whitespace, and
// dropping that into last_error would break the layout of the delivery
// history page.
func snippet(raw []byte) string {
	return OneLine(string(raw), 200)
}

// redactRequestTarget squeezes the delivery address into "scheme://host/…"
// for use in error messages.
//
// This is the only address-redaction convention in the package, and it is
// deliberately **rough enough**: everything except the scheme and the host is
// discarded. The reason is that there is no "general and safe" way to tell
// which part of a URL is a credential:
//
//	DingTalk   the credential is in the query      /robot/send?access_token=xxx
//	WeCom     the credential is in the query      /cgi-bin/webhook/send?key=xxx
//	Feishu    the credential is in the **last path segment** /open-apis/bot/v2/hook/<hook_id>
//	Telegram  the credential is in the **middle of the path** /bot<token>/sendMessage
//
// Keeping "only the useful part" would require a patch per channel, and
// missing a single one is a credential leak. Keeping the host is already
// enough to troubleshoot (DNS failures, unreachable hosts and wrong
// certificates can all be located), while which bot it is can be recognized
// from the masked suffix in the channel configuration.
//
// A fixed placeholder is returned when parsing fails — the original string is
// never echoed back.
func redactRequestTarget(raw string) string {
	u, err := url.Parse(raw)
	if err != nil || u.Host == "" {
		return "(unparsable address)"
	}
	return u.Scheme + "://" + u.Host + "/…"
}

// redactTransportError strips the address from a transport-level error and
// keeps only the underlying cause.
//
// A *url.Error has the shape {Op, URL, Err} and its Error() prints the URL as
// well. This explicitly takes the Err field and bypasses its Error() — more
// reliable than a string replacement afterwards, because a replacement has to
// cope with all the variants of URL encoding and escaping and easily misses
// one.
func redactTransportError(err error) string {
	var uerr *url.Error
	if errors.As(err, &uerr) {
		host := ""
		if u, parseErr := url.Parse(uerr.URL); parseErr == nil {
			host = u.Host
		}
		if uerr.Err != nil {
			return fmt.Sprintf("%s %s: %s", uerr.Op, host, uerr.Err)
		}
		return fmt.Sprintf("%s %s: unknown error", uerr.Op, host)
	}
	// Errors that are not *url.Error (such as the ones returned by the
	// redirect policy) can also carry an address, so they are redacted too.
	return redactURLsInText(err.Error())
}

// redactURLsInText replaces the http(s) addresses in a piece of text with
// their redacted form.
//
// It is the safety net for the errors whose structured fields are not
// available (redirect policy errors, custom errors from third-party
// libraries). Only the http/https prefixes are recognised and the text is
// split on whitespace and quotes — an address never contains those.
func redactURLsInText(s string) string {
	var b strings.Builder
	for i := 0; i < len(s); {
		rest := s[i:]
		if strings.HasPrefix(rest, "http://") || strings.HasPrefix(rest, "https://") {
			end := len(rest)
			if j := strings.IndexAny(rest, " \t\n\"'"); j >= 0 {
				end = j
			}
			b.WriteString(redactRequestTarget(rest[:end]))
			i += end
			continue
		}
		b.WriteByte(s[i])
		i++
	}
	return b.String()
}
