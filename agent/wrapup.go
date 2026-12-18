package agent

import (
	"strings"

	"github.com/Autumn-27/norma/harness"
)

// The wrap-up / settlement prompt: when an agent is terminated because its
// 【step budget ran out (MaxTurns)】 or 【it timed out (run_seconds/MaxDuration)】,
// the SDK's settlement phase injects this prompt so the agent first writes the
// content it identified but has not written back, then outputs a one-line summary,
// avoiding a dangling ending.
//
// Each agent's wrap-up prompt can be overridden in the backend as needed (stored
// in agents.wrapup_prompt); leaving it empty uses the built-in default here. Only
// the 【prompt body】 is editable; which tools are disabled and how many rounds
// the wrap-up itself gets are code-owned policy.

// WrapupOverride, if set, returns the stored wrap-up prompt for an agent key and
// whether a non-empty one exists. Wired by the server to the agents table (like
// PromptOverride for system prompts). nil / empty → the built-in default is used.
var WrapupOverride func(agentKey string) (string, bool)

// WrapupMaxTurnsOverride, if set, returns the admin-configured turn budget for the
// wrap-up phase of an agent and whether a positive one exists. Wired to the agents
// table. nil / ≤0 → the built-in per-agent default (wrapupTurnDefaults) is used.
var WrapupMaxTurnsOverride func(agentKey string) (int, bool)

// The built-in default wrap-up prompts, indexed by agent key. The worker reuses
// the historically hard-coded settleWrapUpPrompt (defined in worker.go);
// planner/mainagent each have their own version; anything unmatched (a custom
// agent) falls back to the generic one.
var wrapupDefaults = map[string]string{
	"worker":    settleWrapUpPrompt,
	"planner":   plannerWrapUpDefault,
	"mainagent": mainAgentWrapUpDefault,
}

// wrapupTurnDefaults: the built-in default round budget for each agent's own
// 【wrap-up phase】 (overridable from the backend with a value >0). All get 10
// rounds so the wrap-up phase has enough steps to persist its results.
// Anything unmatched uses genericWrapupTurns.
var wrapupTurnDefaults = map[string]int{
	"worker":    10,
	"planner":   10,
	"mainagent": 10,
}

const genericWrapupTurns = 10

const plannerWrapUpDefault = "Your planning step budget for this round is about to run out — note that only 【this round】 ends; the system will wake you again later as the situation changes, this is NOT the end of the task, and you do not need to wrap up the entire planning effort here. Land the conclusions you have already reached this round so it is not wasted, but also 【do not pad the wrap-up with forced intents】 (0 intents this round is still a perfectly normal result): (1) if you have already judged that some exploration direction 【should be dispatched now】, submit them with a single batched add_intent call (don't hold back what you have decided); (2) for goals already proven met by some finding/fact, call prove_goal to mark them met (don't miss any); (3) if you identified a serial exploitation chain that needs to be done step by step, note it with TodoWrite so the next wake-up can continue dispatching it. When you are done, just end this round — no summary text is needed."

const mainAgentWrapUpDefault = "Your step budget is about to run out and this interaction is ending. Do not start any new exploration/operation. Please **summarize the current progress, the key conclusions and the suggested next step for the user in a single plain-text sentence**."

const genericWrapUpDefault = "You are about to be terminated because the budget ran out. First write back the results you have completed but not yet persisted, then **summarize in a single plain-text sentence** what you did and which key conclusions you reached (this sentence is shown as the result of this run)."

// WrapupDefault returns the built-in default wrap-up prompt for an agent key —
// used by the admin UI as the "restore default" value and empty-field placeholder.
func WrapupDefault(agentKey string) string {
	if d, ok := wrapupDefaults[agentKey]; ok {
		return d
	}
	return genericWrapUpDefault
}

// WrapupTurnsDefault returns the built-in wrap-up turn budget for an agent key —
// used by the admin UI as the "0 = default N" hint.
func WrapupTurnsDefault(agentKey string) int {
	if n, ok := wrapupTurnDefaults[agentKey]; ok {
		return n
	}
	return genericWrapupTurns
}

// resolveWrapup returns the effective wrap-up prompt: the DB override (if set and
// non-empty) over the built-in default.
func resolveWrapup(agentKey string) string {
	if WrapupOverride != nil {
		if t, ok := WrapupOverride(agentKey); ok && strings.TrimSpace(t) != "" {
			return t
		}
	}
	return WrapupDefault(agentKey)
}

// resolveWrapupTurns returns the effective wrap-up turn budget: a positive DB
// override over the built-in per-agent default.
func resolveWrapupTurns(agentKey string) int {
	if WrapupMaxTurnsOverride != nil {
		if v, ok := WrapupMaxTurnsOverride(agentKey); ok && v > 0 {
			return v
		}
	}
	return WrapupTurnsDefault(agentKey)
}

// wrapupSettlement builds the settlement config for an agent's run. Prompt and the
// turn budget are admin-editable per agent; disabled tools are code-owned policy so
// a user can't edit away the "stop probing" guardrail. Resolved fresh each run
// (reads DB live), so edits apply on the next run without a restart.
func wrapupSettlement(agentKey string, disabledTools []string) *harness.Settlement {
	return &harness.Settlement{
		Prompt:        resolveWrapup(agentKey),
		DisabledTools: disabledTools,
		MaxTurns:      resolveWrapupTurns(agentKey),
	}
}

// ---------- Task-level timeout wrap-up wording (see the task timeout and wrap-up design doc) ----------
//
// This is a 【separate set】 from the per-run wrap-up wording: the per-run one means
// "the budget of THIS run is used up", while the task timeout means "the whole task
// has reached its deadline and is about to end". The semantics are often opposite
// (especially for the planner: the per-run one says "don't stop, keep planning",
// the task timeout says "stop planning, make the final judgement"). Configured for
// worker/planner only.

// WrapupTaskTimeoutOverride / …TurnsOverride: the DB overrides for the task
// timeout wrap-up wording and its round budget (wired to
// agents.task_timeout_wrapup_prompt / _max_turns, worker/planner only).
var (
	WrapupTaskTimeoutOverride      func(agentKey string) (string, bool)
	WrapupTaskTimeoutTurnsOverride func(agentKey string) (int, bool)
)

var taskTimeoutWrapupDefaults = map[string]string{
	"worker":  workerTaskTimeoutDefault,
	"planner": plannerTaskTimeoutDefault,
}

const workerTaskTimeoutDefault = "**The whole task has reached its timeout limit and is about to end** (this is not your run's budget — the entire exploration has reached its deadline). This is the last chance: (1) persist 【all】 the content you identified but have not written back — new assets with insert_assets, exploration conclusions/facts with record_fact, confirmed vulnerabilities with report_finding; (2) do not start any new command/probe; (3) **finally, in a single plain-text sentence**, summarize the key conclusions on this intent."

const plannerTaskTimeoutDefault = "**The whole task has reached its timeout limit and is about to end** (this is not the round, the whole task is terminating). Based on the current 【full】 set of facts and findings, make one final goal judgement: call prove_goal to mark met every goal proven met by the evidence (don't miss any). **Do not generate any new intent** (intents dispatched now would not be executed anyway). Wrap up right after the judgement — no summary text is needed."

// TaskTimeoutWrapupDefault returns an agent's built-in default task-timeout
// wrap-up wording (for the backend placeholder / "restore default" action).
func TaskTimeoutWrapupDefault(agentKey string) string {
	return taskTimeoutWrapupDefaults[agentKey] // not configured (mainagent/chat) returns an empty string
}

// resolveTaskTimeoutWrapup: the DB override (when non-empty) wins over the
// built-in default. An empty string means that agent has no task-timeout wording
// (i.e. it is not worker/planner), and the caller should fall back to the per-run
// wording.
func resolveTaskTimeoutWrapup(agentKey string) string {
	if WrapupTaskTimeoutOverride != nil {
		if t, ok := WrapupTaskTimeoutOverride(agentKey); ok && strings.TrimSpace(t) != "" {
			return t
		}
	}
	return TaskTimeoutWrapupDefault(agentKey)
}

func resolveTaskTimeoutTurns(agentKey string) int {
	if WrapupTaskTimeoutTurnsOverride != nil {
		if v, ok := WrapupTaskTimeoutTurnsOverride(agentKey); ok && v > 0 {
			return v
		}
	}
	return resolveWrapupTurns(agentKey) // by default the per-run round count is reused
}

// wrapupSettlementForTask builds settlement for a worker/planner run that is aware
// of the task deadline. See §5 of the design doc:
//   - clamped=true  → this run is clamped by the task deadline: wrapping up because
//     of Timeout means the task reached its deadline → use the task-timeout wording;
//     wrapping up because of MaxTurns means the steps ran out inside the clamped
//     window while the task still has a few minutes → fall back to the per-run wording.
//   - clamped=false → the task is still early: both reasons use the per-run wording
//     (i.e. it degenerates to wrapupSettlement).
//
// harness's PromptByReason picks at wrap-up time based on the 【actual】 reason, so
// there is no mismatch from building it up front.
func wrapupSettlementForTask(agentKey string, disabledTools []string, clamped bool) *harness.Settlement {
	perRun := resolveWrapup(agentKey)
	st := &harness.Settlement{
		Prompt:        perRun, // fallback (also the value used for both reasons when not clamped)
		DisabledTools: disabledTools,
		MaxTurns:      resolveWrapupTurns(agentKey),
	}
	if clamped {
		if tt := resolveTaskTimeoutWrapup(agentKey); tt != "" {
			st.PromptByReason = map[harness.TerminalReason]string{
				harness.ReasonTimeout:  tt,     // the task reached its deadline
				harness.ReasonMaxTurns: perRun, // the steps ran out first, the task still has time
			}
			st.MaxTurns = resolveTaskTimeoutTurns(agentKey)
		}
	}
	return st
}
