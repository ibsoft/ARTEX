package notify

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"strconv"
	"time"
)

// dingTalkChannel implements the DingTalk custom robot.
//
// Platform characteristics (these drive the trade-offs made here):
//   - A single robot is rate limited to 20 messages/minute and the excess is
//     dropped silently (the HTTP status may still be 200), so the rate limit
//     has to be enforced client-side, see DefaultRatePerMin.
//   - Of the three security settings (signature / custom keyword / IP
//     allowlist) only the signature does not depend on the message content, so
//     only signing is supported (plus a bare webhook with none of the three
//     enabled).
//   - Success and failure both return HTTP 200 and are told apart by the
//     errcode in the body — not checking errcode records a failed delivery as
//     a success.
type dingTalkChannel struct{}

func (dingTalkChannel) Kind() string { return KindDingTalk }

func (dingTalkChannel) DefaultRatePerMin() int { return 20 }

// DingTalk's webhook URL carries the access_token, so the whole URL is a
// credential and is masked as a whole.
func (dingTalkChannel) SecretKeys() []string { return []string{"webhook", "secret"} }

// The destination is the DingTalk webhook URL itself; changing it requires
// taking a fresh stance on the signing secret for the new address.
func (dingTalkChannel) DestinationKeys() []string { return []string{"webhook"} }

func (dingTalkChannel) Validate(cfg map[string]any) error {
	hook := cfgString(cfg, "webhook")
	if hook == "" {
		return errors.New("missing webhook URL")
	}
	if err := validateHTTPURL(hook); err != nil {
		return fmt.Errorf("invalid webhook URL: %w", err)
	}
	return nil
}

// Send delivers one message. A single message that carries a deep link is
// sent as an ActionCard (with a button); otherwise markdown is used.
func (c dingTalkChannel) Send(ctx context.Context, cfg map[string]any, m Message) (int, error) {
	hook := cfgString(cfg, "webhook")
	if err := c.Validate(cfg); err != nil {
		return 0, Permanent(err)
	}
	endpoint, err := dingTalkSignedURL(hook, cfgString(cfg, "secret"), time.Now())
	if err != nil {
		return 0, Permanent(err)
	}

	title := markdownTitle(m)
	// DingTalk's markdown body has no explicit byte limit, but a cap is still
	// applied so that an abnormally large evidence field cannot blow it up.
	text, kept := markdownBody(m, 20000)

	var payload any
	if !m.Batch && len(m.Items) == 1 && m.Items[0].DetailURL != "" {
		payload = map[string]any{
			"msgtype": "actionCard",
			"actionCard": map[string]any{
				"title":          title,
				"text":           text,
				"btnOrientation": "0",
				"singleTitle":    "View details",
				"singleURL":      m.Items[0].DetailURL,
			},
		}
	} else {
		payload = map[string]any{
			"msgtype":  "markdown",
			"markdown": map[string]any{"title": title, "text": text},
		}
	}

	raw, err := doJSON(ctx, "POST", endpoint, nil, payload)
	if err != nil {
		return 0, err
	}
	// DingTalk hides its business errors inside a 200 response.
	var res struct {
		ErrCode int    `json:"errcode"`
		ErrMsg  string `json:"errmsg"`
	}
	if err := json.Unmarshal(raw, &res); err != nil {
		return 0, fmt.Errorf("failed to parse the DingTalk response: %w (%s)", err, snippet(raw))
	}
	if res.ErrCode != 0 {
		// 301000 means the signature check failed and 310000 means the keyword
		// did not match — both are configuration errors that a retry cannot
		// heal.
		return 0, Permanent(fmt.Errorf("DingTalk returned error %d: %s", res.ErrCode, res.ErrMsg))
	}
	return kept, nil
}

// dingTalkSignedURL appends the timestamp and sign parameters to the webhook
// following the official signing rules.
//
// Rules: the string to sign is timestamp + "\n" + secret, the HMAC-SHA256
// **key is the secret as well**, and the result is base64-encoded and then
// URL-encoded. The timestamp is in milliseconds. An empty secret returns the
// hook unchanged, which supports robots that do not enable signing.
func dingTalkSignedURL(hook, secret string, now time.Time) (string, error) {
	if secret == "" {
		return hook, nil
	}
	ts := strconv.FormatInt(now.UnixMilli(), 10)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(ts + "\n" + secret))
	sign := base64.StdEncoding.EncodeToString(mac.Sum(nil))

	u, err := url.Parse(hook)
	if err != nil {
		// err is not passed through: the error text of url.Parse carries the
		// full URL (including the access_token).
		return "", fmt.Errorf("failed to parse the webhook URL: %s", redactRequestTarget(hook))
	}
	q := u.Query()
	q.Set("timestamp", ts)
	q.Set("sign", sign)
	u.RawQuery = q.Encode()
	return u.String(), nil
}

// validateHTTPURL checks that the address is usable, that the scheme is
// supported and that a literal IP target is not an internal address.
//
// Two points of care:
//
//  1. **The error message must be redacted**. url.Parse returns a *url.Error
//     whose Error() carries the **full original URL**, and the URLs of the
//     platforms supported here embed credentials (DingTalk's access_token,
//     WeCom's key, Telegram's bot token, Feishu's hook id). This used to
//     `return err` directly, so the "malformed URL" error carried the
//     credentials out into the 400 response of the test endpoint, the
//     last_error stored for every delivery, the server logs and the delivery
//     history API.
//
//  2. **A literal IP is judged internal right away**, while hostnames are left
//     to the dialing phase (blockInternalDial is the point where the check
//     finally takes effect and it also covers DNS rebinding). Doing it here
//     means the user gets a hint when saving the configuration instead of
//     only on the first failed delivery.
//
// Restricting the scheme is defensive: schemes like file:///gopher:// make
// http.Client behave in unexpected ways (the scheme check already blocks
// them, but there is no reason to open that door).
func validateHTTPURL(raw string) error {
	u, err := url.Parse(raw)
	if err != nil {
		return fmt.Errorf("cannot parse the URL (%s)", redactRequestTarget(raw))
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return fmt.Errorf("only http/https are supported, got %q", u.Scheme)
	}
	if u.Host == "" {
		return errors.New("missing host name")
	}
	if ip := net.ParseIP(u.Hostname()); ip != nil && isBlockedDialIP(ip) && !allowLocalTargets() {
		return fmt.Errorf("refusing to deliver to a local/link-local address %s (if you really must deliver to a local service, set %s=1)", ip, AllowLocalTargetsEnv)
	}
	return nil
}
