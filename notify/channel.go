package notify

import (
	"context"
	"errors"
	"sort"
	"strconv"
	"strings"
)

// Channel is the adapter for one notification channel. Implementations must be
// **stateless**: one instance is reused concurrently by several channel
// configurations, and every credential is passed in through the cfg argument.
type Channel interface {
	// Kind returns the channel type identifier; it must match the registry key.
	Kind() string
	// Validate is called when the configuration is saved and checks required
	// fields and formats. The returned error is shown to the person configuring
	// the channel, so the wording must name *which* field is missing rather
	// than a generic "invalid configuration".
	Validate(cfg map[string]any) error
	// Send delivers one message and returns the **number of items actually
	// delivered** together with an error.
	//
	// Why the count is returned: every platform has a message length limit, so
	// a digest that cannot hold the whole batch gets truncated. If the caller
	// unconditionally marked the whole batch as delivered, the truncated items
	// would vanish — invisible in the message and shown as successful in the
	// delivery history, with nowhere that could reveal that the missing ones
	// were never sent. After the count is returned, the caller marks only the
	// first N items and leaves the rest for the next batch.
	//
	// A returned error means delivery failed; *PermanentError means it should
	// not be retried. On failure the count is meaningless and the caller should
	// ignore it.
	Send(ctx context.Context, cfg map[string]any, m Message) (int, error)
	// DefaultRatePerMin returns the platform's officially recommended delivery
	// rate per minute, used as the default limit when a channel instance is
	// created. 0 means there is no known limit.
	DefaultRatePerMin() int
	// SecretKeys returns the names of the configuration keys that hold
	// credentials. The API masks those values on echo, and an update that
	// comes back with a masked value keeps the stored original. Only the
	// implementation knows which fields count as credentials (for WeCom the
	// whole webhook URL is a credential, whereas for DingTalk only the secret
	// inside it is), so that knowledge must come from the channel rather than
	// be guessed by the layer above.
	SecretKeys() []string
	// DestinationKeys returns the names of the configuration keys that decide
	// *where the message is sent*.
	//
	// Like SecretKeys this is security-relevant: the target address and the
	// credentials are two independent field sets. If "change the address but
	// keep the credentials as they are" were allowed, anyone able to edit a
	// channel configuration could send the real stored credentials to a server
	// they control, which would render the channel masking completely
	// meaningless.
	// See PrepareConfigUpdate.
	DestinationKeys() []string
}

// registry is the channel registry. It deliberately uses explicit literals
// instead of init() self-registration: that way "which channels exist" is
// visible in one place, and a new channel surfaces a missing registration at
// compile time instead of relying on runtime side effects.
var registry = map[string]Channel{
	KindDingTalk: dingTalkChannel{},
	KindFeishu:   feishuChannel{},
	KindWeCom:    weComChannel{},
	KindWebhook:  webhookChannel{},
	KindTelegram: telegramChannel{},
	KindEmail:    emailChannel{},
}

// Get returns the channel implementation for a kind.
func Get(kind string) (Channel, bool) {
	c, ok := registry[kind]
	return c, ok
}

// ValidKind reports whether kind is a supported channel type.
func ValidKind(kind string) bool {
	_, ok := registry[kind]
	return ok
}

// Kinds returns every supported channel kind in lexicographic order (for a
// stable UI dropdown).
func Kinds() []string {
	out := make([]string, 0, len(registry))
	for k := range registry {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

// PermanentError marks a delivery failure that must not be retried: bad
// credentials, a rejected target, an illegal request body, and so on.
// Retrying only makes sense for transient failures (network hiccups, rate
// limits, a peer 5xx); repeatedly backing off and retrying a permanent failure
// cannot succeed and only drowns the real error in the retry logs.
type PermanentError struct{ Err error }

func (e *PermanentError) Error() string { return e.Err.Error() }
func (e *PermanentError) Unwrap() error { return e.Err }

// Permanent marks err as a permanent failure. It returns nil when err is nil,
// so it reads naturally as `return Permanent(someCheck())`.
func Permanent(err error) error {
	if err == nil {
		return nil
	}
	return &PermanentError{Err: err}
}

// IsPermanent reports whether the error chain carries a permanent-failure mark.
func IsPermanent(err error) bool {
	var pe *PermanentError
	return errors.As(err, &pe)
}

// ---- config reading helpers ----
//
// Channel configuration comes from a JSONB column in the database; after
// encoding/json deserialization it is a map[string]any where every number is a
// float64 and every array is a []any. The helpers below normalize that layer
// and tolerate the type drift users cause by leaving UI fields blank (for
// example typing the port as a string).

// cfgString reads a string config entry, trimming surrounding whitespace —
// copy-pasting from a web form easily brings some along.
func cfgString(cfg map[string]any, key string) string {
	v, ok := cfg[key]
	if !ok {
		return ""
	}
	s, ok := v.(string)
	if !ok {
		return ""
	}
	return strings.TrimSpace(s)
}

// cfgInt reads an integer config entry, accepting both float64 (the JSON
// default) and string sources.
func cfgInt(cfg map[string]any, key string) int {
	switch v := cfg[key].(type) {
	case float64:
		return int(v)
	case int:
		return v
	case string:
		n, err := strconv.Atoi(strings.TrimSpace(v))
		if err != nil {
			return 0
		}
		return n
	default:
		return 0
	}
}

// cfgBool reads a boolean config entry, accepting the strings "true"/"1".
func cfgBool(cfg map[string]any, key string) bool {
	switch v := cfg[key].(type) {
	case bool:
		return v
	case string:
		s := strings.ToLower(strings.TrimSpace(v))
		return s == "true" || s == "1" || s == "yes"
	default:
		return false
	}
}

// cfgStrings reads a string-slice config entry, trimming whitespace and
// dropping empty strings.
func cfgStrings(cfg map[string]any, key string) []string {
	raw, ok := cfg[key].([]any)
	if !ok {
		// Also accept a single string, so a form with only one value still works.
		if s := cfgString(cfg, key); s != "" {
			return []string{s}
		}
		return nil
	}
	out := make([]string, 0, len(raw))
	for _, v := range raw {
		s, ok := v.(string)
		if !ok {
			continue
		}
		if s = strings.TrimSpace(s); s != "" {
			out = append(out, s)
		}
	}
	return out
}

// cfgMap reads a string-map config entry (e.g. custom HTTP headers), trimming
// keys and values and dropping empty keys.
func cfgMap(cfg map[string]any, key string) map[string]string {
	raw, ok := cfg[key].(map[string]any)
	if !ok {
		return nil
	}
	out := make(map[string]string, len(raw))
	for k, v := range raw {
		k = strings.TrimSpace(k)
		if k == "" {
			continue
		}
		s, ok := v.(string)
		if !ok {
			continue
		}
		out[k] = s
	}
	return out
}
