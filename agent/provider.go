// Package agent wires real LLM-driven planner and work agents (on top of the
// agent-core SDK) to the dual SQLite graph. See docs/ARTEX-InsBhrs-architecture-design.md
// §4.3 (planner) and §4.4 (work agent).
//
// Provider configuration is read from the environment so the system runs with
// any Anthropic-, OpenAI-, or Gemini-format endpoint. If no key is configured,
// FromEnv returns ok=false and the exploration engine stays idle (an LLM is required).
package agent

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"

	"github.com/Autumn-27/artex-insbhrs/llmhttp"
	"github.com/Autumn-27/artex-insbhrs/llmrec"
	"github.com/Autumn-27/norma/agentcore"
	"github.com/Autumn-27/norma/compaction"
	"github.com/Autumn-27/norma/llm"
	acperm "github.com/Autumn-27/norma/permission"
	actool "github.com/Autumn-27/norma/tool"
	"github.com/Autumn-27/norma/transcript"
)

// Config describes the LLM backend resolved from the environment.
type Config struct {
	Format llm.Format
	// Jev marks the TypeSafe System One judge protocol. It must never be sent
	// through the chat/completions provider path.
	Jev     bool
	BaseURL string
	APIKey  string
	Model   string
	// Proxy routes all LLM requests through the given proxy URL (http/https/socks5,
	// optionally with user:pass@ credentials). Empty means direct — it does NOT
	// fall back to the standard *_PROXY environment variables.
	Proxy string
	// RatePerSecond / RatePerMinute cap the shared request rate across ALL agents
	// using the provider (0 = that window unlimited).
	RatePerSecond float64
	RatePerMinute float64
	// ContextWindowK is the model's context window in K tokens (user-configured),
	// used to size compaction thresholds. 0 = default; see CompactionWindow.
	ContextWindowK int
	// ThinkingType independently controls the thinking "switch" field (thinking.type):
	//   "" = do not send it (default, for the models that do not support the field);
	//   "disabled" = explicitly off; "enabled" = on. It is completely decoupled from
	//   ReasoningEffort — some endpoints have no thinking field and activate the
	//   thinking through the strength parameter alone, so the two can be set separately.
	ThinkingType string
	// ReasoningEffort independently controls the thinking "strength" field:
	//   "" = do not send it (default); "low"/"medium"/"high"/"xhigh"/"max" = the
	//   matching strength. OpenAI maps it to the top-level reasoning_effort;
	//   Anthropic maps it to output_config.effort.
	ReasoningEffort string
	// Stream controls whether this profile uses the streaming (SSE) endpoint.
	// true (default) = streaming; false = really non-streaming (it sends stream:false
	// and gets the complete JSON in one go, through Provider.Complete). The
	// non-streaming path can work around the poor SSE implementations of some
	// gateways (empty frames, dropped thinking frames), at the price of losing the
	// live progress and the live token count during a run. It is mapped to
	// agentcore.Options.NonStreaming = !Stream.
	Stream bool
	// MaxTokens is the output cap of a single reply (in tokens). 0 = do not send
	// the field, the server default decides (the historical behaviour). Unlike
	// ContextWindowK, which is the total capacity of the model and is only used
	// locally to compute the compaction threshold and never appears in the request,
	// this value is sent with every request. It is mapped to
	// agentcore.Options.MaxTokens.
	MaxTokens int
	// MaxTokensField selects the request field name used for MaxTokens; it only
	// applies to format=openai:
	//   "" = max_tokens (default); "max_completion_tokens" = the newer field.
	// The OpenAI reasoning models (the o series / GPT-5) only accept the latter
	// and report unsupported_parameter when they receive max_tokens, while most
	// compatible gateways only accept the former, so there is no automatic
	// inference: the user picks it per endpoint.
	MaxTokensField string
	// SessionHeaderKey, when it is not empty, makes every LLM request carry a
	// custom HTTP header whose name is this value and whose value is the
	// 【session id of the current session】 (a chat session = conv-<id>, a worker =
	// exp<x>-worker-i<intent> etc., see WorkerSessionID). It is used by the
	// gateways that do the prompt caching / sticky routing on a session-id header.
	// Empty = do not send it. The value is put on the request context by
	// transcript.WithSessionID and read back by the RoundTripper, so a shared
	// provider can still send a different header value per session.
	SessionHeaderKey string
	// Retry is the retry parameters resolved for this configuration (the profile
	// overrides → the global policy → the built-in default, resolved on the server
	// side). The meaning of the three layers is described in RetryConfig; the zero
	// value = fully keep the built-in default.
	Retry RetryConfig
}

// RetryConfig holds the retry parameters that travel with one LLM configuration.
// The "count" of every layer has a uniform meaning: 0 = use the built-in default
// count; a negative number = switch that layer off; >0 = use that value. The
// "interval" of every layer: 0 = keep the exponential backoff of that layer;
// >0 = use this fixed interval instead.
type RetryConfig struct {
	// ConnectAttempts/ConnectInterval: the SDK connection retries (connection
	// reset/timeout/429/5xx, before the stream starts), mapped directly to
	// llm.Config.MaxRetries / RetryInterval. The default is 3 attempts with an
	// exponential backoff starting at 0.5s (capped at 8s).
	ConnectAttempts int
	ConnectInterval time.Duration
	// EmptyAttempts/EmptyInterval: the SDK empty-response retries (finished but no
	// content block, only for the openai format), mapped to
	// llm.Config.EmptyResponseRetries / EmptyResponseInterval. The default is 2
	// attempts with the same exponential gradient.
	EmptyAttempts int
	EmptyInterval time.Duration
	// StreamAttempts/StreamInterval: the same-provider safe-window retries — a
	// layer this project adds on top of the SDK. It replays a broken stream / an
	// overload / a 429 inside the stream only while "nothing was delivered to the
	// caller yet". The SDK cannot see it; it is consumed by server/task_llm.go.
	// The default is 2 attempts with an exponential backoff starting at 0.5s
	// (capped at 4s).
	StreamAttempts int
	StreamInterval time.Duration
}

// compaction window resolution bounds (in K tokens). Below the floor the
// threshold math (window − summary reserve − buffer) would go non-positive and
// compaction would fire every turn; above the cap it would never fire.
const (
	defaultWindowK = 200  // unset → assume a 200K window (Claude default)
	minWindowK     = 32   // floor so effectiveWindow stays comfortably positive
	maxWindowK     = 1000 // cap at 1M tokens (user request)
)

// CompactionWindow returns the model context window in TOKENS for compaction
// thresholds, resolved from the user-configured size (ContextWindowK). 0/unset →
// a 200K default; otherwise clamped to [32K, 1M] so compaction stays effective.
func (c Config) CompactionWindow() int {
	k := c.ContextWindowK
	if k <= 0 {
		k = defaultWindowK
	}
	if k < minWindowK {
		k = minWindowK
	}
	if k > maxWindowK {
		k = maxWindowK
	}
	return k * 1000
}

// compactionConfig builds the agent-core compaction config for a context window
// in tokens. agentcore.NewSession wires the summarizer (same provider) when this
// is set on Options.Compaction.
func compactionConfig(windowTokens int) *compaction.Config {
	if windowTokens <= 0 {
		windowTokens = defaultWindowK * 1000
	}
	return &compaction.Config{ContextWindow: windowTokens}
}

// FromEnv resolves the LLM provider config:
//
//	ARTEX_INSBHRS_LLM_PROVIDER = anthropic|openai|openai-responses|gemini (default: inferred from keys)
//	ARTEX_INSBHRS_LLM_MODEL    = model id        (default: per provider)
//	ARTEX_INSBHRS_LLM_BASE_URL = endpoint        (optional)
//	ARTEX_INSBHRS_LLM_PROXY    = proxy URL        (optional; http/https/socks5)
//	ANTHROPIC_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY = credentials
func FromEnv() (Config, bool) {
	prov := os.Getenv("ARTEX_INSBHRS_LLM_PROVIDER")
	anthKey := os.Getenv("ANTHROPIC_API_KEY")
	oaiKey := os.Getenv("OPENAI_API_KEY")
	geminiKey := os.Getenv("GEMINI_API_KEY")
	if geminiKey == "" {
		geminiKey = os.Getenv("GOOGLE_API_KEY")
	}

	if prov == "" {
		switch {
		case anthKey != "":
			prov = "anthropic"
		case oaiKey != "":
			prov = "openai"
		case geminiKey != "":
			prov = "gemini"
		default:
			return Config{}, false
		}
	}

	c := Config{
		BaseURL: os.Getenv("ARTEX_INSBHRS_LLM_BASE_URL"),
		Model:   os.Getenv("ARTEX_INSBHRS_LLM_MODEL"),
		Proxy:   strings.TrimSpace(os.Getenv("ARTEX_INSBHRS_LLM_PROXY")),
		// Streaming by default; ARTEX_INSBHRS_LLM_STREAM=false/0/off explicitly switches to the non-streaming path.
		Stream: !isFalsy(os.Getenv("ARTEX_INSBHRS_LLM_STREAM")),
	}
	switch prov {
	case "openai":
		c.Format = llm.FormatOpenAI
		c.APIKey = oaiKey
		if c.Model == "" {
			c.Model = "gpt-4o"
		}
	case "openai-responses":
		c.Format = llm.FormatOpenAIResponses
		c.APIKey = oaiKey
		if c.Model == "" {
			c.Model = "gpt-5"
		}
	case "gemini":
		c.Format = FormatGemini
		c.BaseURL = NormalizeGeminiBaseURL(c.BaseURL)
		c.APIKey = geminiKey
		if c.Model == "" {
			c.Model = defaultGeminiModel
		}
	default:
		c.Format = llm.FormatAnthropic
		c.APIKey = anthKey
		if c.Model == "" {
			c.Model = "claude-opus-4-8"
		}
	}
	if c.APIKey == "" {
		return Config{}, false
	}
	return c, true
}

// ConfigFrom builds a Config from UI-provided strings (provider defaults to
// anthropic; model defaults per provider). Inputs are trimmed and the base URL
// is normalized to the API base the provider expects (the provider appends the
// endpoint path itself), so a full endpoint URL is tolerated.
func ConfigFrom(provider, model, baseURL, apiKey, proxy string) Config {
	c := Config{
		Model:   strings.TrimSpace(model),
		BaseURL: strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		APIKey:  strings.TrimSpace(apiKey),
		Proxy:   strings.TrimSpace(proxy),
		Stream:  true, // streaming by default; the caller overrides it per profile
	}
	switch strings.TrimSpace(provider) {
	case "jev":
		c.Jev = true
		if c.Model == "" {
			c.Model = "jev-latest"
		}
	case "openai":
		c.Format = llm.FormatOpenAI
		// provider appends "/chat/completions"; tolerate a full endpoint URL.
		c.BaseURL = strings.TrimRight(strings.TrimSuffix(c.BaseURL, "/chat/completions"), "/")
		if c.Model == "" {
			c.Model = "gpt-4o"
		}
	case "openai-responses":
		c.Format = llm.FormatOpenAIResponses
		// provider appends "/responses"; tolerate a full endpoint URL.
		c.BaseURL = strings.TrimRight(strings.TrimSuffix(c.BaseURL, "/responses"), "/")
		if c.Model == "" {
			c.Model = "gpt-5"
		}
	case "gemini":
		c.Format = FormatGemini
		c.BaseURL = NormalizeGeminiBaseURL(c.BaseURL)
		if c.Model == "" {
			c.Model = defaultGeminiModel
		}
	default:
		c.Format = llm.FormatAnthropic
		// provider appends "/v1/messages".
		c.BaseURL = strings.TrimRight(strings.TrimSuffix(c.BaseURL, "/v1/messages"), "/")
		if c.Model == "" {
			c.Model = "claude-opus-4-8"
		}
	}
	return c
}

// isFalsy reports whether an env-var string explicitly requests "off". Empty or
// unrecognized → false (so an unset var keeps the streaming default).
func isFalsy(s string) bool {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "0", "false", "off", "no":
		return true
	}
	return false
}

// Provider returns the short provider name ("anthropic"/"openai"/"openai-responses"/"gemini"/"jev").
func (c Config) Provider() string {
	if c.Jev {
		return "jev"
	}
	switch c.Format {
	case llm.FormatOpenAI:
		return "openai"
	case llm.FormatOpenAIResponses:
		return "openai-responses"
	case FormatGemini:
		return "gemini"
	}
	return "anthropic"
}

// NewProvider builds a provider with its own HTTP request limiter. Every HTTP
// attempt, including SDK retries, counts toward both rolling rate windows.
func (c Config) NewProvider() (llm.Provider, error) {
	return c.NewProviderWithLimiter(&RequestLimiter{})
}

// NewProviderWithLimiter reuses quota history across provider rebuilds. Callers
// sharing a profile must retain the same limiter outside their provider cache.
func (c Config) NewProviderWithLimiter(limiter *RequestLimiter) (llm.Provider, error) {
	if c.Jev {
		return nil, fmt.Errorf("Jev System One can only be used as the interception decision model, it cannot be a chat provider")
	}
	client, err := quotaAwareHTTPClient(c.Proxy, c.SessionHeaderKey)
	if err != nil {
		return nil, err
	}
	return c.newProvider(client, limiter)
}

func (c Config) newProvider(client *http.Client, limiter *RequestLimiter) (llm.Provider, error) {
	if limiter == nil {
		limiter = &RequestLimiter{}
	}
	if err := limiter.configure(c.RatePerSecond, c.RatePerMinute); err != nil {
		return nil, err
	}
	client.Transport = rateLimitedTransport{base: client.Transport, limiter: limiter}
	if c.Format == FormatGemini {
		return newGeminiProvider(c, client)
	}
	lc := llm.Config{
		Format:     c.Format,
		BaseURL:    c.BaseURL,
		APIKey:     c.APIKey,
		Model:      c.Model,
		HTTPClient: client,
	}
	// The thinking switch and the strength are passed through independently (empty =
	// the field is not sent). The two are decoupled: you can send only
	// thinking.type, only the effort, both, or neither.
	lc.ThinkingType = c.ThinkingType
	lc.ReasoningEffort = c.ReasoningEffort
	// The field name used for the output cap (empty = use max_tokens). The "value"
	// of the cap is not here: it travels with agentcore.Options.MaxTokens on every
	// turn, the provider only decides which key it goes into.
	lc.MaxTokensField = c.MaxTokensField
	// The retry parameters have the same semantics as in the SDK (count 0=default /
	// negative=off, interval 0=exponential backoff / >0=fixed), passed through as they are.
	lc.MaxRetries = c.Retry.ConnectAttempts
	lc.RetryInterval = c.Retry.ConnectInterval
	lc.EmptyResponseRetries = c.Retry.EmptyAttempts
	lc.EmptyResponseInterval = c.Retry.EmptyInterval
	// Norma's limiter allows a full-window burst and excludes establishment
	// retries. Enforce limits on HTTP attempts instead; do not also enable it.
	return llm.NewProvider(lc)
}

// IsQuotaExhaustedMessage deliberately recognizes only explicit balance,
// billing, credit, quota, or account/plan usage-limit exhaustion signals.
// Generic 429/rate-limit text, authentication failures, network errors, and
// server failures are excluded.
var nonFailoverHTTPStatus = regexp.MustCompile(`(?:status(?:\s+code)?|http(?:\s+status)?)\s*[=:]?\s*(?:401|403|5\d\d)\b`)
var transientQuotaLimit = regexp.MustCompile(`(?i)(?:\b(?:rpm|tpm|rpd|qps)\b|quota[_\s-]*metric|rate[_\s-]*limit|too many requests|(?:requests?|tokens?)\s+(?:per|/)\s*(?:second|minute)|(?:per|/)\s*(?:second|minute)\s+(?:requests?|tokens?)|generate[_\s-]*requests[_\s-]*per[_\s-]*(?:minute|second)|tokens?[_\s-]*per[_\s-]*(?:minute|second))`)

func IsQuotaExhaustedMessage(message string) bool {
	message = strings.ToLower(message)
	// Authentication/authorization and provider-side 5xx failures never rotate,
	// even when a gateway happens to echo a quota-looking phrase in the body.
	if nonFailoverHTTPStatus.MatchString(message) {
		return false
	}
	// Provider APIs frequently describe an ordinary rate limit as "quota
	// exceeded", especially Google-style responses containing a quota metric.
	// These limits recover with time and must stay on the current provider.
	if transientQuotaLimit.MatchString(message) {
		return false
	}
	// The markers are lower-cased: the message is lower-cased before the lookup.
	// Only English-language provider error bodies are recognized here.
	markers := []string{
		"insufficient_quota", "quota_exceeded", "quota exceeded", "quota exhausted",
		"exceeded your current quota", "billing_hard_limit_reached",
		"billing hard limit", "billing_not_active", "credit balance", "insufficient credit",
		"insufficient balance", "balance is too low", "balance is insufficient", "payment required", "status 402",
		"gousagelimiterror", "usage limit reached", "usage_limit_reached",
		"usage limit exceeded", "exceeded your usage limit", "reached your usage limit",
		"insufficient quota", "quota has been exhausted", "payment overdue",
	}
	for _, marker := range markers {
		if strings.Contains(message, marker) {
			return true
		}
	}
	// gRPC RESOURCE_EXHAUSTED is overloaded for both account quota and ordinary
	// request-rate limiting. Preserve it as an explicit exhaustion signal only
	// when the same error does not identify a transient rate limit.
	return strings.Contains(message, "resource_exhausted") &&
		!strings.Contains(message, "rate limit") &&
		!strings.Contains(message, "too many requests")
}

// quotaAwareTransport preserves Norma's normal retry behavior except for a 429
// whose body explicitly says the account quota/balance is exhausted. Norma's
// retry loop treats every 429 as transient; normalizing only that response to
// 402 lets a task router fail over immediately while retaining the original
// response body for provider-specific classification and audit logs.
type quotaAwareTransport struct {
	base http.RoundTripper
	// sessionHeaderKey, when non-empty, is the HTTP header name each request
	// carries; its value is the session id read from the request context. Empty
	// disables it. See Config.SessionHeaderKey.
	sessionHeaderKey string
}

func (t quotaAwareTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	// Custom session-id header: name is user-configured, value is THIS run's
	// session id (norma stashes it on the context via transcript.WithSessionID).
	// Stable across a session's turns and distinct across sessions — exactly what
	// a session-keyed prompt cache wants. Skipped when no session id is present.
	if t.sessionHeaderKey != "" {
		if sid := transcript.SessionIDFrom(req.Context()); sid != "" {
			req.Header.Set(t.sessionHeaderKey, sid)
		}
	}
	// When LLM recording is on, the Recorder puts a Capture on the context so the
	// raw wire bodies can be persisted. This is the only layer that still sees
	// them: norma builds the request body internally and decodes the SSE response
	// before either reaches the recorder.
	capt := llmrec.CaptureFrom(req.Context())
	capt.SetRequest(requestBodySnapshot(req))

	resp, err := t.base.RoundTrip(req)
	if err != nil || resp == nil {
		return resp, err
	}
	// Tee rather than read: a 200 is an SSE stream that must keep streaming. The
	// 429 branch below reads through this wrapper, so its body lands in the
	// capture before being replaced.
	resp.Body = capt.TeeResponse(resp.StatusCode, resp.Body)

	if resp.StatusCode != http.StatusTooManyRequests {
		return resp, nil
	}
	body, readErr := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	resp.Body = io.NopCloser(bytes.NewReader(body))
	resp.ContentLength = int64(len(body))
	if readErr != nil {
		return resp, nil
	}
	if IsQuotaExhaustedMessage(string(body)) {
		resp.StatusCode = http.StatusPaymentRequired
		resp.Status = "402 Payment Required"
	}
	return resp, nil
}

// requestBodySnapshot copies an outgoing request body without consuming it.
// norma builds every model request from a *bytes.Reader, so net/http populates
// GetBody and the copy has no effect on what gets sent.
func requestBodySnapshot(req *http.Request) string {
	if req.GetBody == nil {
		return ""
	}
	rc, err := req.GetBody()
	if err != nil {
		return ""
	}
	defer rc.Close()
	b, err := io.ReadAll(rc)
	if err != nil {
		return ""
	}
	return string(b)
}

func quotaAwareHTTPClient(proxy, sessionHeaderKey string) (*http.Client, error) {
	client, err := llmhttp.NewClient(proxy)
	if err != nil {
		return nil, err
	}
	client.Transport = quotaAwareTransport{base: client.Transport, sessionHeaderKey: strings.TrimSpace(sessionHeaderKey)}
	return client, nil
}

// logTestConnection prints the raw HTTP status code(s) and response body of a
// connection test to the server log, so "click Test" leaves a diagnosable trail of
// exactly what the gateway returned — 401 bodies, quota text, empty frames — not
// just the collapsed ok/err the UI shows. Bodies are clipped to keep a chatty
// SSE stream from flooding the log.
func logTestConnection(c Config, capt *llmrec.Capture) {
	attempts := capt.Attempts()
	if len(attempts) == 0 {
		log.Printf("[llm-test] %s / %s @ %s — no HTTP request was issued (the configuration parsing or the connection failed)",
			c.Provider(), c.Model, c.BaseURL)
		return
	}
	for i, a := range attempts {
		log.Printf("[llm-test] %s / %s @ %s — attempt %d/%d HTTP %d\nresponse body: %s",
			c.Provider(), c.Model, c.BaseURL, i+1, len(attempts), a.Status, clipBody(a.Body))
	}
}

// clipBody trims a wire body for logging. 4K is plenty to show an error JSON or
// the head of an SSE stream while bounding a runaway response.
func clipBody(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return "(empty)"
	}
	const max = 4096
	if len(s) > max {
		return s[:max] + fmt.Sprintf("…(truncated, %d bytes in total)", len(s))
	}
	return s
}

// TestConnection makes a minimal real completion to verify the provider/model/
// endpoint/key actually work. Returns the round-trip latency and the model's
// reply text.
func TestConnection(ctx context.Context, c Config) (time.Duration, string, error) {
	prov, err := c.NewProvider()
	if err != nil {
		return 0, "", err
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	// Capture the raw wire messages: what a connection test needs most is to see
	// what the gateway actually answered (status code + response body), and norma
	// decodes the response into StreamEvent, after which that is all gone.
	// quotaAwareTransport finds this Capture on the context and fills in the
	// status code and the body of every HTTP attempt.
	ctx, capt := llmrec.NewCapture(ctx)
	defer logTestConnection(c, capt)
	// The connection test is a single-shot path and does not go through the
	// agentcore session loop, so nobody puts a session id on the context. For an
	// endpoint with a SessionHeaderKey (e.g. opencode zen hard-requires the
	// x-opencode-session header and answers 400 MissingSessionID without it),
	// that would create a gap where "the chat works but the test returns 400".
	// Here a one-off random session id is attached so that the test and a real
	// chat use the same header logic; an endpoint without a SessionHeaderKey
	// ignores it, so there is no side effect.
	ctx = transcript.WithSessionID(ctx, "conntest-"+transcript.NewSessionID())
	start := time.Now()
	// MaxTokens must be generous: the reasoning models (e.g. deepseek-v4-pro)
	// produce a long thinking block before they answer (in practice ~2900 tokens
	// even for a single "ping"). With only 32 the model stays stuck in the
	// "thinking phase" until it hits the output limit (finish=length) and gets
	// truncated; the connection test would still count as passed (err=nil) but it
	// shows up as a mess of "interrupted/length/resume". Give it a big enough
	// budget so that it can spit out the OK cleanly (finish=stop).
	// EscalateMaxTokens stays false: do not raise the cap and retry because of a
	// truncation, that would only burn tokens in a resume loop.
	reply, err := agentcore.Run(ctx, agentcore.Options{
		Provider:               prov,
		Tools:                  []actool.CoreTool{},
		DisableBackgroundTasks: true,
		SystemPrompt:           []string{"You are a connection test. Output the two characters OK directly, do not think, do not explain, do not output anything else."},
		PermissionMode:         acperm.ModeBypass,
		MaxTurns:               1,
		MaxTokens:              8192,
		NonStreaming:           !c.Stream, // use the real send/receive mode of this profile for the connection test
	}, "ping")
	lat := time.Since(start)
	if err != nil {
		return lat, "", err
	}
	// err==nil is not enough: it really happens that the request went through but
	// the model did not output a single character (the thinking burned the whole
	// budget, the body was swallowed by a safety policy, a compatibility layer
	// dropped the content). Such a configuration simply does not answer in a
	// session while the test reports a success — that is exactly the gap this
	// check removes. No visible body = a failure.
	reply = strings.TrimSpace(reply)
	if reply == "" {
		return lat, "", fmt.Errorf("the model returned no content (the request went through but it did not return any text)")
	}
	return lat, reply, nil
}
