package server

import (
	"time"

	"github.com/Autumn-27/artex-insbhrs/agent"
	"github.com/Autumn-27/artex-insbhrs/db"
)

// Server-side resolution of the retry policy. It has five layers:
//   - connect / empty response / the same-provider safety window follow the
//     endpoint, so every LLM profile can override the global default (a profile
//     that leaves a field empty inherits the global value, and when the global
//     value is unset too the built-in default applies);
//   - the circuit breaker and the intent replay are process-wide and only
//     exist globally.
//
// The global policy is read once from a single DB settings row; every call site
// sits on a low-frequency path (building the provider, finishing a work,
// saving the configuration), so it is not worth another cache layer. The
// circuit-breaker parameters are the exception — they are read on every failure
// path, so applyRetryPolicy pushes them into the Registry.

// retryPolicy reads the global policy; a nil DB yields the zero policy (all
// layers on their built-in defaults).
func (s *Server) retryPolicy() db.LLMRetryPolicy {
	if s.m == nil || s.m.pg == nil {
		return db.LLMRetryPolicy{}
	}
	return s.m.pg.LLMRetryPolicy()
}

// resolveRetry layers one profile's override on top of the global policy and
// converts the result into the form agent.Config carries. Rules combine field by
// field, so a profile that only pins an interval still inherits the global count.
func resolveRetry(o db.RetryOverride, pol db.LLMRetryPolicy) agent.RetryConfig {
	connect := o.Connect.Or(pol.Connect)
	empty := o.Empty.Or(pol.Empty)
	stream := o.Stream.Or(pol.Stream)
	return agent.RetryConfig{
		// The counts keep their original "0=default / negative=disabled"
		// semantics here: the SDK's MaxRetries / EmptyResponseRetries are
		// isomorphic to them, so the SDK can parse them itself.
		ConnectAttempts: connect.Attempts, ConnectInterval: connect.Interval(),
		EmptyAttempts: empty.Attempts, EmptyInterval: empty.Interval(),
		StreamAttempts: stream.Attempts, StreamInterval: stream.Interval(),
	}
}

// applyProfileRetry fills cfg.Retry for a profile read from the DB.
func (s *Server) applyProfileRetry(cfg *agent.Config, p *db.LLMProfile) {
	if p == nil {
		return
	}
	cfg.Retry = resolveRetry(p.Retry, s.retryPolicy())
}

// The default values of the circuit breaker (the polling cooldown) match the
// ones built into llmpool — they are only overridden here when the user has
// configured a value. The defaults for the intent replay live in engine.go as
// modelErrorRetries / modelErrorRetryBackoff.

// applyRetryPolicy pushes the process-wide layers of the policy into the objects
// that consume them on a hot path: the circuit-breaker registry. Called at
// startup and whenever the policy is saved.
func (s *Server) applyRetryPolicy() {
	pol := s.retryPolicy()
	if s.llmHealth != nil {
		s.llmHealth.SetPolicy(pol.Breaker.Attempts, pol.Breaker.Interval())
	}
}

// modelErrorRetryPolicy resolves the intent-level replay knobs (layer ⑤): how
// many times a model_error work is re-run and how long to back off between runs.
func (e *Engine) modelErrorRetryPolicy() (retries int, backoff time.Duration) {
	retries, backoff = modelErrorRetries, modelErrorRetryBackoff
	if e == nil || e.m == nil || e.m.pg == nil {
		return retries, backoff
	}
	rule := e.m.pg.LLMRetryPolicy().Intent
	if rule.Attempts != 0 {
		retries = max(rule.Attempts, 0)
	}
	if d := rule.Interval(); d > 0 {
		backoff = d
	}
	return retries, backoff
}

// emptyTurnNudgeLimit resolves how many empty-turn continuations one work may
// inject (see steerHooks.Stop). It deliberately reuses the knob of layer ②,
// "empty response retry count": the two are two means to the same end. The SDK
// layer covers "not a single content block", with the means of resending the
// very same request; this one covers "only thinking, neither body nor tool",
// with the means of appending an instruction that lets the model continue from
// its existing thinking (resending the same request is pointless for an idle
// turn that is decided by the shape of the context). The emptiness criteria
// differ because the SDK goes by "did it ever yield an event", and a thinking
// delta is itself an event — but when the user configures "how many times to
// retry an empty response" they mean "try again when the model produced no
// substantial content", so both layers have to share one count to match that
// mental model.
//
// It reads the global policy instead of a per-profile override: a run may
// switch profile halfway through because of a failover, while this is the total
// gate of the whole intent and must not change with the endpoint. The semantics
// are isomorphic to the SDK's emptyRetries(): 0 = the default
// defaultEmptyTurnNudges; -1 (negative) = disable the idle-turn continuation;
// > 0 = use that value.
func (e *Engine) emptyTurnNudgeLimit() int {
	if e == nil || e.m == nil || e.m.pg == nil {
		return defaultEmptyTurnNudges
	}
	switch n := e.m.pg.LLMRetryPolicy().Empty.Attempts; {
	case n == 0:
		return defaultEmptyTurnNudges
	case n < 0:
		return 0
	default:
		return n
	}
}
