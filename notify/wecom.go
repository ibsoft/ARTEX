package notify

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
)

// weComMarkdownLimit is the hard limit on the markdown content of a WeCom
// group robot (in bytes, not characters).
// It is the tightest limit of all six channels and the main reason
// TruncateBytes exists.
const weComMarkdownLimit = 4096

// weComChannel implements the WeCom group robot.
//
// Platform characteristics:
//   - It authenticates only through the key in the URL and does not support
//     signing, so the webhook URL itself is the entire credential.
//   - The markdown content limit is 4096 **bytes** and an overlong message is
//     rejected outright (not truncated). A CJK ideograph takes 3 bytes, so
//     only a little over a thousand characters fit and the client has to
//     truncate.
//   - The rate limit is 20 messages/minute, again enforced client-side.
type weComChannel struct{}

func (weComChannel) Kind() string { return KindWeCom }

func (weComChannel) DefaultRatePerMin() int { return 20 }

// WeCom has exactly one credential, the key in the URL, and it does not
// support signing — the whole address is the entire credential, so there is
// no other field to mask.
func (weComChannel) SecretKeys() []string { return []string{"webhook"} }

// WeCom has a single webhook field that is both destination and credential, so
// there is no "credential left over after an address change" to speak of.
func (weComChannel) DestinationKeys() []string { return []string{"webhook"} }

func (weComChannel) Validate(cfg map[string]any) error {
	hook := cfgString(cfg, "webhook")
	if hook == "" {
		return errors.New("missing webhook URL")
	}
	if err := validateHTTPURL(hook); err != nil {
		return fmt.Errorf("invalid webhook URL: %w", err)
	}
	return nil
}

func (c weComChannel) Send(ctx context.Context, cfg map[string]any, m Message) (int, error) {
	if err := c.Validate(cfg); err != nil {
		return 0, Permanent(err)
	}
	// A digest batch can be long (50 items × one line each plus a prefix), so
	// 4096 bytes is easily exceeded.
	// The truncation happens here rather than relying on a platform error: a
	// rejection means the whole batch is lost, while truncating at least
	// delivers the first few items.
	content, kept := markdownBody(m, weComMarkdownLimit)
	payload := map[string]any{
		"msgtype":  "markdown",
		"markdown": map[string]any{"content": content},
	}
	raw, err := doJSON(ctx, "POST", cfgString(cfg, "webhook"), nil, payload)
	if err != nil {
		return 0, err
	}
	var res struct {
		ErrCode int    `json:"errcode"`
		ErrMsg  string `json:"errmsg"`
	}
	if err := json.Unmarshal(raw, &res); err != nil {
		return 0, fmt.Errorf("failed to parse the WeCom response: %w (%s)", err, snippet(raw))
	}
	if res.ErrCode != 0 {
		// 45009 means the API call rate exceeded the limit — the platform's
		// rate-limit window rolls forward, so retrying after a backoff is
		// effective and it is explicitly classified as retryable. Reaching
		// this point means the client-side rate_per_min is set too
		// aggressively; the retry is only a safety net and the real fix is to
		// lower the rate limit of this channel.
		if res.ErrCode == 45009 {
			return 0, fmt.Errorf("WeCom rate limit %d: %s", res.ErrCode, res.ErrMsg)
		}
		// 93000 means the webhook key is invalid — a permanent failure that a
		// retry cannot heal.
		return 0, Permanent(fmt.Errorf("WeCom returned error %d: %s", res.ErrCode, res.ErrMsg))
	}
	return kept, nil
}
