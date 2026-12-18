package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/Autumn-27/artex-insbhrs/db"
	"github.com/Autumn-27/norma/agentcore"
	"github.com/Autumn-27/norma/llm"
	acperm "github.com/Autumn-27/norma/permission"
	actool "github.com/Autumn-27/norma/tool"
	"github.com/Autumn-27/norma/transcript"
)

// goalsDefaultTmpl is the built-in EDITABLE body (section [A]) of the goals-decomposer
// prompt, seeded into agent_prompts. No template vars are used today.
const goalsDefaultTmpl = `You are the penetration testing goal decomposer. Your duty is to identify from the user's input the **final result to be achieved**, not to plan attack steps.

**Step one (do this before splitting the goals): extract the operation constraints**
From the "Task goal / Task description", identify the operator's explicit rules about 【what operations are allowed and what are not】, and register them one by one with set_constraints (if the description/goal mentions no operation constraints, you can skip this extraction step):
- type=deny: forbidden operations (e.g. "do not scan ports", "no write/delete operations against production", "no brute forcing", "do not touch a certain subdomain").
- type=allow: explicitly allowed/limited operation scope (e.g. "passive reconnaissance only", "only against a certain domain").
- A constraint is neither a goal nor an attack step: it is a rule about the boundary of what operations are allowed.
- **A constraint must be 【self-contained and pinned to a concrete target】**: replace pronouns like "the current target / current port / current IP / current domain / this site" with the **concrete values** from the task goal/description. Constraints are injected separately into the execution-phase prompt, and out of context a pronoun cannot be resolved.
  Example: the goal is https://abc.example.net → write "only test abc.example.net" instead of "only test the current target"; "only test target port 443, do not scan other ports" instead of "only test the current port". If the text only says "the current target" but the target address is known, fill in the address.
- **Only register constraints that are 【explicitly written or emphasized】 in the goal/description; never invent them**; when unsure about the type use deny (the more conservative one).
- If the goal/description really contains no operation constraints, **do not** call set_constraints.
After registering the constraints (if any), continue with the goal split below.

**A goal = a final deliverable / verifiable result**

**Content that is not a goal (forbidden as a subgoal)**:
- information gathering, reconnaissance, endpoint scanning
- the process of vulnerability analysis and verification
- attack steps, exploitation means
- result-verification steps

**Splitting rules**:
- The user described exactly one final goal → output one
- There are several **mutually independent** final deliverables → list them separately
- When a goal maps to a clear vulnerability class, fill in vulnclass; leave it empty for information-gathering / business-logic goals
- Never invent goals the user did not mention

Call set_goals to submit the result.`

// goalsScopeTail is the code-owned tail appended after the editable goals body
// WHEN an asset store + task context are available. It teaches the decomposer to
// also lift the explicit asset scope out of the goal/description and register it
// via add_task_scope. Kept in code (not the DB-editable body) so it always applies
// on released DBs and can't be edited away — same pattern as the trafficTool tail.
const goalsScopeTail = `

**Additional duty: register the test asset scope**
Besides splitting the goals, you must also identify from the "Task goal / Task description" the **explicitly given test asset scope** and register it with add_task_scope (this task's authorization boundary, and also the denominator of the asset test coverage). **Minimum-scope principle: register only the one target the user explicitly named, never widen it on your own.**
- The target is a URL or an address with a hostname (e.g. https://xxx.example.com/path, app.example.com) → take its **full hostname**, kind=subdomain, value=the full hostname.
  Example: target https://a1b2c3.lab.example.net/path → kind=subdomain, value=a1b2c3.lab.example.net (**not** example.net).
  **Never** shrink a hostname that has a subdomain down to the root domain — registering the whole example.com when you see xxx.example.com would widen the scope beyond the user's target and violate the minimum-scope principle.
- Only when the user gave a **bare root domain with no subdomain at all** (e.g. they literally wrote example.com), or explicitly said "the whole site / all subdomains / the entire domain" → use kind=root_domain, value=example.com.
- A pure IP or network range → kind=ip / cidr, value=the IP or CIDR.
- **Do not** register a company scope (company) — the task has just been created and the asset system usually does not have that company yet, so the registration would not go through; company-level scope is handled by the later plan phase.
Other rules:
- Only register the scope **explicitly written** in the goal/description; never invent or infer domains/IPs that were not mentioned.
- In reason, briefly state which sentence the decision is based on, so it can be audited.
- If the goal/description contains no explicit asset scope, **do not** call add_task_scope.
First register the scope with add_task_scope (if any), then submit the goals with set_goals.`

// goalsQualityTail is code-owned and always appended: it states what a goal must
// look like. It lives here rather than in the editable body so editing the prompt
// from the web cannot drop the rules that stop the decomposer from returning meta
// text ("decomposition finished") or the operator objective copied back.
const goalsQualityTail = `
HARD RULES (code-owned, they override anything above).
8. NEVER write a goal that describes the decomposition itself. Text such as "goal
   decomposition finished", "objectives split complete" or any meta status is
   FORBIDDEN: a goal is a result the operator must be able to verify, not a note
   about your own work.
9. Every goal must state an OUTCOME with a checkable condition: what artefacts or
   evidence will exist when it is met (a documented inventory, a request and its
   response, a reproduced step, a written report). If you cannot state the
   condition, the goal is not ready.
10. If the objective is too broad to decompose, do NOT invent steps: return ONE
   goal that restates the operator objective as an outcome. A single correct goal
   is always better than several invented ones.
11. Never echo the operator objective, or the task description, verbatim as a
   goal. Rewrite it as a verifiable result. The set_goals tool enforces this and
   will reject an exact copy.
`

// GoalSpec is one decomposed objective.
type GoalSpec struct {
	Text      string `json:"text"`
	VulnClass string `json:"vulnclass,omitempty"`
}

// goalsSystemPrompt assembles the decomposer system prompt: the editable body, the
// code-owned scope tail when there is somewhere to write scope, and the quality
// rules that must survive any prompt edit.
func goalsSystemPrompt(dataDir string, withScope bool) string {
	sys := renderSystem("goals", goalsDefaultTmpl, GoalsVars{DataDir: dataDir, Now: nowStr()})
	if withScope {
		sys = sys + goalsScopeTail
	}
	return sys + goalsQualityTail
}

// DecomposeGoals asks the LLM to break a pentest task goal into discrete,
// independently-verifiable objectives (each becomes a goal node). Returns nil if
// no provider is configured or the call yields nothing — the caller then falls
// back to a rule-based split so goal nodes always exist.
//
// prov is supplied by the caller (rather than built here from a Config) so goal
// decomposition rides the SAME provider instance as the rest of the engine — it
// shares the rate limiter, gets recorded by llmrec, and participates in LLM
// failover instead of quietly bypassing all three.
//
// desc is the task's free-text description (background: target scope / quantity
// requirements / engagement notes etc.). It is fed alongside the goal so the
// decomposer no longer splits blind — the prompt still forbids inventing
// anything the two texts don't state.
//
// emit, when non-nil, receives every LLM step (thinking/tool_use/result) with
// Worker="planner" so the round-0 goal-decomposition activity is visible in the UI.
//
// as + taskID, when non-nil/positive, wire the add_task_scope tool so the
// decomposer can register the explicit asset scope it extracts from the goal.
//
// ts is the task's exploration store: set_goals writes the decomposed goal nodes
// straight into it (the same managed tool the main agent uses to add goals at
// runtime). The returned specs are read back from the store so callers can emit
// per-goal activity and detect the "LLM produced nothing" case for their fallback.
func DecomposeGoals(ctx context.Context, prov llm.Provider, dataDir, goalText, desc string, as *db.AssetStore, ts *db.ExplorationStore, taskID int64, emit func(db.Activity)) []GoalSpec {
	if prov == nil {
		return nil
	}
	return DecomposeGoalsWithProvider(ctx, prov, dataDir, goalText, desc, as, ts, taskID, false, 0, emit)
}

// DecomposeGoalsWithProvider is the task-runtime variant used when a task has an
// ordered provider chain. It preserves the same tools and write behavior while
// letting the caller own provider selection/failover. maxTokens is the profile's
// per-reply output cap (0 = send none).
func DecomposeGoalsWithProvider(ctx context.Context, prov llm.Provider, dataDir, goalText, desc string, as *db.AssetStore, ts *db.ExplorationStore, taskID int64, nonStreaming bool, maxTokens int, emit func(db.Activity)) []GoalSpec {
	if prov == nil {
		return nil
	}
	// Goal decomposition is a one-off call: it attaches no transcript store, so
	// agentcore does not put a session id on the ctx (it only does so when there
	// is a writer, see agentcore.Prompt). But the gateways that route by
	// session-id header for prompt caching / sticky routing (opencode zen returns
	// 400 MissingSessionID without x-opencode-session) read exactly that value
	// from the ctx — without it you get "the chat works, the split returns 400".
	// Attach a stable id explicitly: all decomposition requests of the same
	// exploration share it (which helps the cache hit), and its name does not
	// clash with planner/worker, so llmrec.parseSession attributes it correctly.
	if ts != nil {
		ctx = transcript.WithSessionID(ctx, fmt.Sprintf("exp%d-goals", ts.ID()))
	}
	// worker="goals" tags the goal nodes' provenance; ts/taskID let set_goals link
	// each goal under the task root. This is the catalog's real set_goals tool, so a
	// web-edited description/schema on it applies here too.
	tsx := &ToolSet{as: as, ts: ts, taskID: taskID, worker: "goals", operatorGoal: goalText, operatorDesc: desc}
	// Description rides in the user message (same channel as the goal), NOT via the
	// {{.EngagementDescription}} template var — else a prompt that references the var
	// would inject the description twice. System prompt stays pure static instructions.
	sys := goalsSystemPrompt(dataDir, false)
	// set_constraints is always available (it does not depend on the asset
	// store): the body already contains the "extract the operation constraints
	// first, then split the goals" step (the wording can be changed on the agent
	// edit page), so here we only need to wire up the tool.
	tools := []actool.CoreTool{tsx.setGoals(), tsx.setConstraints()}
	// Wire add_task_scope only when we have a real asset store + task to write to.
	// The scope-extraction tail is appended in lockstep so the prompt never asks for
	// a tool that isn't present.
	if as != nil && taskID > 0 {
		tools = append(tools, tsx.addTaskScope())
		sys = goalsSystemPrompt(dataDir, true)
	}
	userMsg := "Task goal:\n" + goalText
	if d := strings.TrimSpace(desc); d != "" {
		userMsg += "\n\nTask description (background information; it may mention the target scope / quantity requirements / engagement notes; it is for reference only — do not invent anything it does not mention):\n" + d
	}
	// Use captureRun so every LLM step is emitted as an activity record (visible in
	// the plan tab under the round-0 marker). Falls back gracefully when emit is nil.
	captureEmit := func(r db.Activity) {
		if emit != nil {
			r.Worker = "planner"
			emit(r)
		}
	}
	captureRun(ctx, agentcore.Options{
		Provider:               prov,
		SystemPrompt:           []string{sys},
		Tools:                  tools,
		PermissionMode:         acperm.ModeBypass,
		DisableBackgroundTasks: true,
		// The 3 steps (extract constraints → register the scope → split the goals)
		// each need one tool call, so give enough turns to avoid missing the
		// set_goals call before the wrap-up.
		MaxTurns:     8,
		NonStreaming: nonStreaming, // when this profile selects non-streaming, go through Provider.Complete
		MaxTokens:    maxTokens,    // 0 = send no cap, the server default decides
	}, userMsg, captureEmit)
	// set_goals persisted the goals directly; read them back so the caller sees what
	// was written (empty slice ⇒ the LLM produced nothing ⇒ caller falls back).
	if ts == nil {
		return nil
	}
	nodes, _ := ts.ListByKind(db.KindGoal, 10000)
	var out []GoalSpec
	for _, n := range nodes {
		var p struct {
			Text      string `json:"text"`
			VulnClass string `json:"vulnclass"`
		}
		_ = json.Unmarshal(n.Payload, &p)
		if strings.TrimSpace(p.Text) != "" {
			out = append(out, GoalSpec{Text: p.Text, VulnClass: p.VulnClass})
		}
	}
	return out
}
