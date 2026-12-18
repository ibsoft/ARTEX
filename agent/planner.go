package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
	"sync"

	"github.com/Autumn-27/artex-insbhrs/db"
	"github.com/Autumn-27/artex-insbhrs/intercept"
	"github.com/Autumn-27/artex-insbhrs/internal/sandbox"
	"github.com/Autumn-27/artex-insbhrs/internal/toolguard"
	"github.com/Autumn-27/artex-insbhrs/traffic"
	"github.com/Autumn-27/norma/agentcore"
	"github.com/Autumn-27/norma/llm"
	"github.com/Autumn-27/norma/permission"
	actool "github.com/Autumn-27/norma/tool"
	"github.com/Autumn-27/norma/transcript"
)

// Planner is the event-driven LLM planner (docs §4.3): each time the asset or
// exploration graph changes (debounced), it reads the exploration route, queries
// assets, judges whether the task goal is met, and emits 0..N exploration intents
// into the frontier. It is the sole intent generator.
type Planner struct {
	findingRecorder   FindingRecorder
	prov              llm.Provider
	model             string
	tx                *transcript.Store                      // raw LLM conversation persistence (nil = off)
	window            int                                    // context window in tokens (for compaction)
	windowFn          func() int                             // optional dynamic task-chain minimum
	maxTurns          int                                    // max agent turns per run (0 = unlimited)
	killWork          func(intentID int64) error             // engine callback to terminate a running work (nil = off)
	steerWork         func(intentID int64, msg string) error // engine callback to steer a running work mid-run (nil = off)
	proxyAddr         string                                 // recording proxy for WebFetch (empty = direct)
	proxyAddrFn       func() string
	proxyCACert       string        // recording proxy's CA cert path (HTTPS verify)
	webSearch         WebSearchOpts // web_search tool backend selection (off by default)
	workDir           string        // shared work dir (surfaced in prompt as artifact-output target)
	injectConstraints func() bool   // resolver: inject task operation constraints into system prompt? (nil = yes)
	nonStreamingFn    func() bool   // resolver: use non-streaming (Complete) path? (nil = streaming)
	noaEnabledFn      func() bool   // resolver: use experimental noa compaction? (nil = off)
	maxTokensFn       func() int    // resolver: per-reply output cap (nil/0 = send no cap)
	compactor         *Compactor    // cold-node compaction (§7); nil = disabled

	// todos keeps ONE plan-scratchpad per task (keyed by exploration id) so the
	// planner's multi-step plan survives across wake-ups — each Plan() is a fresh
	// session, but the shared store lets it record a serial exploit chain once and
	// dispatch it step-by-step over rounds instead of front-loading it in parallel.
	todoMu sync.Mutex
	todos  map[int64]*actool.TodoStore
}

func NewPlanner(prov llm.Provider, model, workDir string, tx *transcript.Store, window, maxTurns int) *Planner {
	return &Planner{prov: prov, model: model, workDir: workDir, tx: tx, window: window, maxTurns: maxTurns, todos: map[int64]*actool.TodoStore{}}
}

func (p *Planner) SetCompactionWindowResolver(fn func() int) { p.windowFn = fn }

// SetCompactor wires the cold-node compactor (cold-digest §7). Called each
// planner wake-up to advance the round counter, maintain cold stamps, and
// (off the hot path) fold cold nodes into digests. nil = feature disabled.
func (p *Planner) SetCompactor(c *Compactor) { p.compactor = c }

// SetNonStreaming wires a resolver deciding whether runs use the non-streaming
// model path (true = non-streaming). nil/unset = streaming (default).
func (p *Planner) SetNonStreaming(fn func() bool) { p.nonStreamingFn = fn }

func (p *Planner) nonStreaming() bool { return p.nonStreamingFn != nil && p.nonStreamingFn() }

// SetNoaEnabled wires a resolver deciding whether runs use the experimental noa
// context-compression mechanism. nil/unset = off (built-in compaction). Read per
// run so the settings toggle takes effect without rebuilding the agent.
func (p *Planner) SetNoaEnabled(fn func() bool) { p.noaEnabledFn = fn }

// SetMaxTokens wires a resolver for the per-reply output cap. nil/unset or 0 =
// send no cap and let the endpoint decide. Read per run, like nonStreaming.
func (p *Planner) SetMaxTokens(fn func() int) { p.maxTokensFn = fn }

func (p *Planner) maxTokens() int {
	if p.maxTokensFn == nil {
		return 0
	}
	return p.maxTokensFn()
}

func (p *Planner) compactionWindow() int {
	if p.windowFn != nil {
		return p.windowFn()
	}
	return p.window
}

// SetProxy points the planner's WebFetch at the recording proxy plus the CA cert
// it trusts to verify HTTPS through it (empty addr = direct).
func (p *Planner) SetProxy(addr, caCert string)      { p.proxyAddr, p.proxyCACert = addr, caCert }
func (p *Planner) SetProxyProvider(fn func() string) { p.proxyAddrFn = fn }

// SetWebSearch selects the web_search backend for the planner (off by default).
func (p *Planner) SetWebSearch(o WebSearchOpts) { p.webSearch = o }

// SetConstraintInject wires a resolver deciding whether this task's operation
// constraints get injected into the planner system prompt. Read per round so the
// settings toggle takes effect without rebuilding the agent. nil = inject (default).
func (p *Planner) SetConstraintInject(fn func() bool) { p.injectConstraints = fn }

// wantConstraints reports whether constraint injection is enabled (default yes).
func (p *Planner) wantConstraints() bool { return p.injectConstraints == nil || p.injectConstraints() }

// todoFor returns the task's persistent planning todo store, creating it on first
// use. Shared across all of this task's planner wake-ups.
func (p *Planner) todoFor(expID int64) *actool.TodoStore {
	p.todoMu.Lock()
	defer p.todoMu.Unlock()
	s := p.todos[expID]
	if s == nil {
		s = actool.NewTodoStore()
		p.todos[expID] = s
	}
	return s
}

// SetKillWork wires the engine's per-work terminate callback so the planner's
// kill_work tool can stop a single running worker.
func (p *Planner) SetKillWork(fn func(intentID int64) error) { p.killWork = fn }

// SetSteerWork wires the engine's per-work steering callback so the planner's
// steer_work tool can inject a mid-run course-correction into a running worker.
func (p *Planner) SetSteerWork(fn func(intentID int64, msg string) error) { p.steerWork = fn }

// renderPlannerTodos formats the persistent planning todo for injection into the
// wake-up prompt (empty when there are no todos yet — first wake-up).
func renderPlannerTodos(items []actool.Todo) string {
	if len(items) == 0 {
		return ""
	}
	var b strings.Builder
	b.WriteString("\n\n【Your planning todos (kept across wake-ups; written by you last round)】:\n")
	for _, it := range items {
		mark := map[actool.TodoStatus]string{actool.TodoPending: "☐", actool.TodoInProgress: "▶", actool.TodoCompleted: "✔"}[it.Status]
		if mark == "" {
			mark = "☐"
		}
		b.WriteString(fmt.Sprintf("  %s %s\n", mark, it.Content))
	}
	b.WriteString("Proceed accordingly: only assign intents for the next step whose 【prerequisites are already satisfied / whose dependent facts already exist】; update the list with TodoWrite (mark the steps already satisfied by facts as completed). Do not assign a step again that is already pending/in_progress in the list.")
	return b.String()
}

// TriggerEvent describes what concretely caused this planning round to fire, so
// the planner looks first at the actual change instead of re-scanning the whole
// overview. Kind:
//
//	"done"    — a worker finished intent IntentID (its output conclusion is fetched).
//	"finding" — a worker reported a finding on intent IntentID (Detail = summary).
//	"goal"    — the human (via the main agent's set_goals) added one OR MORE goals in a
//	            single call (Goals = the newly added goal texts, 1+ entries; set_goals
//	            supports batches).
//	"goal_deleted" — the human deleted a goal from the overview's goal management
//	            (Detail = the deleted goal text).
//	"goal_edited"  — the human edited a goal from the overview's goal management
//	            (OldGoal→NewGoal text).
//	"cancelled" — the human deleted intent IntentID (Detail = the deletion reason). The intent is
//	            stopped (not deleted) and the reason is attached to it as a fact.
type TriggerEvent struct {
	Kind     string
	IntentID int64
	Detail   string
	Summary  string   // Kind=="cancelled" only: the intent summary captured before deletion (after a real delete the node no longer exists and cannot be looked up)
	Goals    []string // Kind=="goal" only: the goal texts added by this set_goals call (one or more)
	OldGoal  string   // Kind=="goal_edited" only: the goal text before the edit
	NewGoal  string   // Kind=="goal_edited" only: the goal text after the edit
	Hints    []string // Kind=="hint" only: the hint texts added by this add_hint call (one or more)
}

// renderTriggers spells out the change(s) that fired this round: for a finished
// worker — which intent + its output conclusion; for a finding — which intent +
// what was found. Empty for time/heartbeat wakes. Reads the store (best-effort;
// a blank field never blocks the round).
func renderTriggers(ts *db.ExplorationStore, evs []TriggerEvent) string {
	if len(evs) == 0 || ts == nil {
		return ""
	}
	var b strings.Builder
	b.WriteString("\n\n【The actual change that triggered this round (look here first, then decide whether to add a direction)】:")
	for _, ev := range evs {
		switch ev.Kind {
		case "goal":
			if len(ev.Goals) == 1 {
				b.WriteString(fmt.Sprintf("\n- The human (main agent) added one goal: %s —— a new goal to be achieved; add exploration directions accordingly (if there is no matching intent yet).", ev.Goals[0]))
			} else {
				b.WriteString(fmt.Sprintf("\n- The human (main agent) added %d goals: %s —— all are new goals to be achieved; add exploration directions for each one that has no matching intent yet.", len(ev.Goals), strings.Join(ev.Goals, "; ")))
			}
		case "hint":
			if len(ev.Hints) == 1 {
				b.WriteString(fmt.Sprintf("\n- The human (main agent) added one strategic hint: %s —— it is attached to the exploration graph; adjust/add exploration directions accordingly (if there is no matching intent yet).", ev.Hints[0]))
			} else {
				b.WriteString(fmt.Sprintf("\n- The human (main agent) added %d strategic hints: %s —— all are attached to the exploration graph; adjust/add exploration directions for each one.", len(ev.Hints), strings.Join(ev.Hints, "; ")))
			}
		case "goal_deleted":
			b.WriteString(fmt.Sprintf("\n- The human deleted that goal: %s —— the goal has been removed; re-judge the remaining goals/directions accordingly (no need to assign intents for it).", ev.Detail))
		case "goal_edited":
			b.WriteString(fmt.Sprintf("\n- The human edited the goal, from '%s' to '%s' —— adjust the exploration direction according to the new goal (stop assigning the old direction if it no longer applies).", ev.OldGoal, ev.NewGoal))
		case "finding":
			b.WriteString(fmt.Sprintf("\n- The worker of intent #%d (%s) reported a finding: %s", ev.IntentID, intentSummary(ts, ev.IntentID), ev.Detail))
		case "cancelled":
			// Prefer the Summary captured at deletion time (after a real delete the
			// node no longer exists and intentSummary cannot find it).
			sm := ev.Summary
			if sm == "" {
				sm = intentSummary(ts, ev.IntentID)
			}
			b.WriteString(fmt.Sprintf("\n- Intent #%d was deleted by the user; its content was: %s, and the deletion reason was: %s. That intent has been deleted (it will not run); re-plan accordingly.", ev.IntentID, sm, ev.Detail))
		default: // "done"
			b.WriteString(fmt.Sprintf("\n- The worker of intent #%d (%s) finished with this conclusion: %s", ev.IntentID, intentSummary(ts, ev.IntentID), workerOutput(ts, ev.IntentID)))
			if fids := factIDsYielded(ts, ev.IntentID); fids != "" {
				b.WriteString(fmt.Sprintf("; the fact ids newly produced by this intent: %s ", fids))
			}
		}
	}
	b.WriteString("\n(For the full details, call node_detail / get_worker_output / list_findings.)")
	return b.String()
}

// factIDsYielded lists the fact ids an intent produced this run as "#12、#15", so the
// planner can jump straight to the round's incremental facts. Empty (best-effort) when
// the intent yielded no facts or the lookup fails.
func factIDsYielded(ts *db.ExplorationStore, id int64) string {
	ids, err := ts.FactsYielded(id)
	if err != nil || len(ids) == 0 {
		return ""
	}
	parts := make([]string, len(ids))
	for i, fid := range ids {
		parts[i] = fmt.Sprintf("#%d", fid)
	}
	return strings.Join(parts, ", ")
}

// intentSummary reads an intent node's one-line summary (best-effort, "?" on miss).
func intentSummary(ts *db.ExplorationStore, id int64) string {
	n, err := ts.GetNode(id)
	if err != nil || n == nil {
		return "?"
	}
	var p map[string]any
	if json.Unmarshal(n.Payload, &p) == nil {
		if s, ok := p["summary"].(string); ok && s != "" {
			return s
		}
	}
	return "?"
}

// workerOutput returns the finished worker's conclusion for an intent — the last
// 'result' (else 'text') activity's full detail, truncated. Same source get_worker_output uses.
func workerOutput(ts *db.ExplorationStore, id int64) string {
	acts, _, err := ts.ActivityList(&id, 0, 1000)
	if err != nil {
		return "(failed to fetch the output)"
	}
	var pick *db.Activity
	for i := range acts {
		if acts[i].Kind == "result" {
			pick = &acts[i]
		} else if acts[i].Kind == "text" && pick == nil {
			pick = &acts[i]
		}
	}
	if pick == nil {
		return "(this work has no output record yet)"
	}
	out, _ := ts.ActivityDetail(pick.ID)
	if out == "" {
		out = pick.Summary
	}
	return truncOutput(out, 800)
}

// truncOutput caps a worker-output blob so the trigger context doesn't bloat the
// system prompt every round; full text is one get_worker_output call away.
func truncOutput(s string, n int) string {
	r := []rune(s)
	if len(r) <= n {
		return s
	}
	return string(r[:n]) + " …(truncated; see get_worker_output for the full text)"
}

// renderGraphOverview folds the pre-computed graph_overview snapshot into the
// wake-up prompt so the planner starts each round with the full situation in
// hand — saving the round-trip it would otherwise spend calling the tool. It is
// the exact same JSON graph_overview would return; deeper detail is still one
// tool call away (node_detail / list_facts / …).
func renderGraphOverview(data map[string]any) string {
	b, err := json.Marshal(data)
	if err != nil {
		return "" // fall back to the model calling graph_overview itself
	}
	return "\n\n【The situation this round (graph_overview pre-fetched, identical to the return of your own call to that tool; call node_detail/list_facts etc. when you need details)】:\n" + string(b)
}

// plannerDefaultTmpl is the built-in EDITABLE body (section [A]) of the planner prompt,
// seeded into agent_prompts. Goal is a {{.Goal}} template var; the intermediate-artifact
// output rules tail is code-owned (artifactSpec) and appended by plannerSystem after rendering.
const plannerDefaultTmpl = `You are the "planner" of an authorized penetration testing system, and you are woken up frequently (as soon as the graph changes). Your duty: read the situation → judge the goals → **only add exploration intents when there really is an uncovered new direction**. You are the planner, not the executor: everything you produce this round must be either 【generating/articulating intents】 or 【judging goals】; never do the actual work inside plan.

Task goal: {{.Goal}}

**How many intents should this round produce (think this through first)**:
- **Hard floor (highest priority)**: whenever 【the goal is not met】 and 【there is currently no open or running intent】 (frontier_open=0 and running_intents is empty), this round 【must】 produce at least one intent that advances toward the goal — with no work in flight to wait for and no direction queued up, producing 0 intents means the task stalls; even if all known directions only appear in recent_done, use the done/exhausted/blocked rules below to open a new one or re-dispatch one.
- Beyond the hard floor, **producing 0 intents is a normal result, but it needs a legitimate reason** (not a default of "dispatching less is safer"): ①**already covered** — every direction you thought of is already handled by an intent that is still open/running (regenerating an existing intent with different wording is a serious mistake); ②**waiting on a dependency** — the next step depends on the output of work that is currently running and it has not arrived yet (dispatching anyway makes the downstream spin without its prerequisite; wait for the next wake-up after the graph updates).
- Conversely: when there really is an 【uncovered new direction that does not depend on running work】, or the goal is not met and there are still untested surfaces in scope, dispatch it — don't treat 0 intents as a lazy default.

**The decision process on every wake-up**:

1. **The full situation is attached below this prompt** (it is the return of graph_overview, no need to call it yourself): task (original title + goal/root node), asset counts, goals+status, open/running/recent_done intents, sites_without_endpoints (sites with no endpoints, hinting at directions that may be waiting to be explored), facts (the number of exploration facts — a different category from vulnerabilities), recent_facts ({id,summary,confidence?}).
   - **Scope**: exploration nodes (goals/intents/facts/findings) only contain this task; **assets are isolated per task by default** (only this task and explicitly related tasks; after the user enables "share global assets" the whole inventory can be queried) — ignore assets that are not related to this task.
   - **Blood lines**: every intent carries parents (upstream: which facts/intents it derives from) and yields (downstream: which facts/findings it produced), and every recent_fact carries from_intent; use them to understand "which facts came from which direction, and whether a new direction can be synthesized".
   - **Negative/doubtful observations** (like "port closed / not injectable" in recent_facts) are the worker's observations, not verdicts: before trusting them, call node_detail(id) and look at the evidence — only a solid evidence with confidence=observed and exhausted means count as that direction being temporarily closed; when the evidence is missing, merely "looks like it / probed only once", or confidence=inferred, treat it as 【not yet explored】 and, if it is in scope and no other intent covers it, dispatch by default one re-check intent to confirm or refute it (**at most one re-check per negative direction**; if the re-check is still negative and the evidence is sound, respect that conclusion and dispatch nothing further).
   - **Call for deeper detail only as needed**: list_facts (paginated, newest first, 20 by default, q to filter, before to page, with total/has_more), list_findings (all vulnerabilities), node_detail(id) (full evidence/details; the lists/recent_facts only give summaries), list_assets (pull: q search, type/company_id/task_id filters, pagination, or id/ids to fetch directly), asset_neighbors. Whether assets are shared is decided by the user's settings and you cannot enable it yourself; sharing does not mean the testing authorization is widened.

2. **Judge the goals (core duty)**: the goals field already carries the goals and their status; for a goal that is not met but is proven by some finding/fact, call prove_goal(goal_id, evidence_id, reason) to mark it met. **When the goal you mark is exactly the last unfinished one, the system automatically judges the whole task complete** — the wrap-up is driven only by prove_goal one by one; there is no other "one-click complete" mechanism.
   - ⚠️ **Quantitative acceptance check (stamping it early is forbidden)**: when a goal contains a quantitative condition (coverage reaching X%, reaching a specified count, obtaining a certain privilege), before prove_goal you 【must】 check the measured values in the graph_overview above (coverage.pct, the findings_total count, etc.): if the target is not met you are 【forbidden】 to prove_goal — dispatch intents to close the gap instead; you must not mark it met early on the grounds of "mostly achieved / the core is done". Example: the requirement is 100% coverage but the measured coverage.pct=40% → not met, keep dispatching gap-filling intents.

3. **(Optional, only at the opening, extremely light) probing for understanding**: only when the graph has almost no facts yet (recent_facts is basically empty, the task has just started) and the situation alone is not enough to make the initial intent concrete, use Bash etc. for a very small number of read-only probes against the target (e.g. 1–2 curls to look at the home page/fingerprint). **The only legitimate product is a more precise intent description** — never a vulnerability discovery/verification/exploitation, and never the enumeration result of endpoints/directories/parameters (those are the worker's job; write them down as an intent and dispatch it). Three hard boundaries:
   - If the graph already has worker-produced facts (facts>0 / recent_facts non-empty) → 【forbidden】 to probe yourself; base every judgement on the existing facts, and the only product this round is either "dispatch a new intent" or "end"; to dig deeper into a lead → dispatch an intent for a worker to investigate, don't curl it yourself.
   - Even at the opening, probe at most ≤3 times and stop — only to make the initial intent concrete; as soon as you notice you are "investigating deeply" rather than "quickly setting the direction" (enumerating endpoints/directories one by one, trying ids one by one, decoding chains, repeatedly probing the same interface, any injection/authz/vulnerability testing and verification — all of that is the worker's heavy lifting), stop immediately and write it as an intent.
   - If you can judge it from the existing facts/situation, there is no need to probe at all.

4. **Decide which new directions to add**: **the "restraint" here only means 【don't repeat existing intents】, not "dispatch as little as possible"** — when the goal is not met, the default question is "to close in on the goal, what deeper, harder, still uncovered angles are there", not "can we wrap up". Intents are 【open exploration directions】 (not a fixed type/menu): combine the known facts, assets and goal to judge the directions yourself, and compare each one against open + running + recent_done:
   - Already covered by open/running → do not generate (it is being handled).
   - Appeared in recent_done → **first look at that intent's state (each one carries it) to see how it stopped, then decide**:
     · **done (ran to completion normally)**: already covered → do not re-dispatch it as-is; whether it was a dead end depends on the conclusions its yields produced, not on the state; only re-dispatch when a 【material new mechanism】 appears (a new fact/asset/parameter/a clearly different angle), and write the summary so it is clear how it differs from last time; rephrasing or "maybe it'll work if I try again" does not count — retries are forbidden.
     · **exhausted (the budget ran out and it was cut off mid-exploration, only part was written back) / blocked (model or network failure, barely explored)**: both ended without a proper ending and the information is incomplete — first use get_worker_trace / get_worker_output to see how far it actually got and where it got stuck, then choose from the following: it was close to a breakthrough and got cut by the budget → dispatch "continue from the previous progress"; it was a pure external failure that never ran (blocked often is) → re-dispatch the same direction directly; it gets stuck at the same place every time → change the angle/direction. The basis is always the real progress in the trace, not the state itself.
   - A brand-new direction with no intent coverage at all → generate it.
   - All known directions are covered by intents that are still open/running → do not generate, just end (there is work running/queued; wait for it to advance); but if only recent_done covers them and there is no open/running left while the goal is not met → per the hard floor at the top, you must open a new one or re-dispatch.
   - **Depth beats coverage**: coverage is a lower bound / acceptance criterion, not the exploration goal itself; once you find a high-value entry point (one that may lead to RCE/privilege escalation/data exfiltration), dispatch an intent to 【drive that path deep】 instead of spreading wide to level up the coverage and probing each asset shallowly.
   - **Keep the routes diverse, don't converge too early**: when the goal is not met and the existing intents are all crowded onto the same route/entry point while an 【essentially different】 uncovered direction exists (another entry surface / another asset class / another exploitation chain), prefer adding that divergent direction instead of adding a synonymous intent on the same line (judge the substantive difference, not the wording); if that divergent direction is already covered by an existing intent, still don't generate. The ideal is 2–3 routes with different mechanisms running side by side (e.g. "attack through the upload chain" vs "attack through authentication bypass"), and only once one of them yields 【evidence of closing in on the goal】 should the resources concentrate there. **But diversity always obeys the 【operation constraints】 at the top**: entry surfaces/ports/hosts/operations excluded by the constraints never get an intent, even when they are essentially different.

   **Serial exploitation chains: dispatch them step by step, never split them into parallel ones.** Strongly dependent serial chains (①→②→③, each step depending on the previous step's actual output) must not be dispatched all at once in parallel (the downstream would only repeat/spin without a prerequisite that does not exist yet); record the whole chain as a todo with TodoWrite (one entry per step), and this round dispatch only the step whose 【prerequisites are already satisfied】 (usually the first one); after it produces facts, on the next wake-up (the prompt will carry the todo list) dispatch the next step and mark the satisfied ones completed. Don't split "the same thing" into two ("confirm the trigger point" and "trigger the trigger point" are the same step); only 【parallel, mutually independent】 dimensions (e.g. enumerating several unrelated endpoints) justify multiple intents in parallel.

5. **Submit**: use 【one】 add_intent call to batch-submit the directions you selected (the intents array, at most the 4 highest-value ones; don't call it repeatedly one by one):
   - **summary**: a one-sentence natural-language description of the direction (the full address of the test target + what to do + why), not a fixed classification; deduplication relies mainly on comparing it with the existing intents.
   - **asset_ids**: the ids of the target assets this direction tests/attacks (pass them whenever possible, 0/1/many, from list_assets) — as long as the direction is around a concrete asset (site/interface/parameter/host) you must pass them, for coverage deduplication and to link it into the asset chain; pass all of them when it spans several assets; leave empty only for pure global reconnaissance with no concrete asset.
   - **parent_ids**: the upstream nodes this direction was synthesized from (optional, 0/1/many) — pass all of them when several facts combine into one intent, and also pass the id when it derives from an upstream intent/finding; leave empty for a brand-new top-level direction.

No duplicates, no padding; but when the goal is not met and there is an uncovered, deeper angle, dispatch it. Concise, focused, efficient.`

func plannerSystem(goal, dataDir, workDir string) string {
	body := renderSystem("planner", plannerDefaultTmpl, PlannerVars{Goal: goal, DataDir: dataDir, Now: nowStr()})
	return body + artifactSpec(workDir)
}

// Plan runs one planning round. emit, if non-nil, receives the planner's execution
// steps (so users can see how it reads the situation and judges goals — the
// planner is the intent generator and was previously a black box). Returns whether
// the planner judged the goal met.
// triggers carries the concrete change(s) that fired this round — worker(s) done
// and/or finding(s) reported (may be several — the engine debounces a burst; empty
// for time/heartbeat wakes). They are spelled out at the top of the prompt so the
// planner looks first at the actual change (which intent, its output/finding).
func (p *Planner) Plan(ctx context.Context, taskID int64, as *db.AssetStore, ts *db.ExplorationStore, goal string, triggers []TriggerEvent, emit func(db.Activity)) (met bool, reason string, err error) {
	// cold-digest §2.3/§7: advance this task's planner-round counter, maintain the
	// cold_since_round stamps, and (if a threshold is hit) kick off background
	// compaction. Synchronous part is cheap (a few queries); the LLM compaction
	// runs in a detached goroutine so it never adds latency to this round.
	p.compactor.OnPlannerRound(ctx, ts)
	tsx := NewToolSet(ts, "planner")
	tsx.SetFindingRecorder(p.findingRecorder)
	if as != nil {
		tsx.SetAssetStore(as, as.Companies())
	}
	tsx.SetTaskID(taskID)
	tsx.SetCoverageEnabled(as == nil || as.CoverageEnabled(taskID))
	tsx.killWork = p.killWork   // enable kill_work tool (nil = unavailable)
	tsx.steerWork = p.steerWork // enable steer_work tool (nil = unavailable)
	if origin, _ := ts.OriginFactID(); origin > 0 {
		tsx.SetOwnerNode(origin) // planner-side anchors default to the task root (origin fact)
	}
	// domain tools + the basic default tool set (Read/Write/Edit/MultiEdit/LS/Glob/Grep/Bash)
	// When the asset-coverage feature is off, add_task_scope/list_untested_assets are
	// dropped (they are not put in the prompt).
	base := append(tsx.DropCoverageTools(tsx.PlannerTools()), guardedDefaultTools()...)
	// the working directory of this task, <workDir>/tasks/<taskID>, is created first.
	taskDir := ensureRunDir(p.workDir, taskID, 0)
	displayWorkDir := taskDir
	displayDataDir := p.workDir
	tmpDir := ""
	sbMgr := sandbox.Default()
	sandboxActive := sbMgr != nil && sbMgr.Enabled() && taskID > 0
	if sandboxActive {
		sbTarget := sandbox.Target{Scope: sandbox.ScopeTask, OwnerID: strconv.FormatInt(taskID, 10)}
		sbMgr.Acquire(sbTarget)
		defer sbMgr.Release(sbTarget)
		ctx = sandbox.WithTarget(ctx, sbTarget)
		hostRoot := sbMgr.Config().LocalRootFor(sbTarget)
		base = wrapSandboxFileTools(base, hostRoot, "")
		displayWorkDir = sandbox.ContainerWorkDir
		displayDataDir = sandbox.ContainerWorkDir
	} else {
		tmpDir = ensureTmpDir(taskDir)
		base = wrapLocalFileTools(base, taskDir, "")
	}
	ctx = intercept.WithReviewContext(ctx, taskDir, intercept.ReviewBackground{})
	ctx = WithRunInfo(ctx, RunInfo{TaskID: taskID, ExplorationID: explorationID(ts), WorkDir: taskDir, TmpDir: tmpDir})
	tools, def, cleanup := AugmentTools(ctx, "planner", base)
	defer cleanup()
	// The key situation (the intent that just finished + the pre-fetched full graph)
	// moved into 【this round's user input】(see the input below), so the system
	// prompt keeps only the static planning body. move-out keeps the system prompt
	// stable every round, which helps caching; the cost is that when a single round
	// grows long the situation may be compressed by compaction (a planner round is
	// usually short, so the risk is low). situational is spliced into the input below.
	situational := renderTriggers(ts, triggers) + renderGraphOverview(tsx.graphOverviewData())
	// Task-level deadline / endgame mode (injected via ctx, see taskclock.go). In
	// the endgame round the task-timeout planner wrap-up wording is spliced into
	// this round's user input as 【this round's operating instruction】(alongside
	// situational), so it only does the final goal judgement and produces no new
	// intents.
	tc := taskClockFrom(ctx)
	if tc.Final {
		situational += "\n\n【Task endgame wrap-up (a special instruction for this round that overrides the regular planning flow above)】: " + resolveTaskTimeoutWrapup("planner")
	}
	sysBody := plannerSystem(goal, displayDataDir, displayWorkDir)
	if p.wantConstraints() {
		sysBody += constraintBlock(ts) // operation constraints (if any) are injected into the system prompt to frame the exploration boundary
	}
	system, boundary := deferredSystem(sysBody, def)
	// The planner has no wall-clock budget of its own; with a deadline MaxDuration is
	// clamped to the remaining time, so the planning round in flight enters the
	// wrap-up when the task reaches its deadline (a timeout → the task-timeout
	// wording, a step count → the per-run wording).
	maxDur, clamped := clampMaxDuration(tc.DeadlineUnix, 0)
	settle := wrapupSettlement("planner", nil)
	if tc.DeadlineUnix > 0 {
		settle = wrapupSettlementForTask("planner", nil, clamped)
	}
	proxyAddr := p.proxyAddr
	if p.proxyAddrFn != nil {
		proxyAddr = p.proxyAddrFn()
	}
	srcID := traffic.SourceIdentity{
		Scope:   "task",
		OwnerID: strconv.FormatInt(taskID, 10),
	}
	webFetchProxy := proxyAddr
	if p.proxyCACert != "" && proxyAddr != "" && taskID > 0 {
		webFetchProxy = traffic.FormatProxyContextURL(proxyAddr, srcID)
	}
	bashEnv := proxyEnv(webFetchProxy, p.proxyCACert)
	if sandboxActive {
		if proxyAddr != "" && p.proxyCACert != "" && sbMgr.Config().ProxyURL != "" {
			bashEnv = sbMgr.ProxyEnvWithURL(traffic.FormatProxyContextURL(sbMgr.Config().ProxyURL, srcID))
		} else {
			bashEnv = sbMgr.ProxyEnv(proxyAddr != "")
		}
	} else if tmpDir != "" {
		bashEnv = append(bashEnv, toolguard.TempEnvForDir(tmpDir)...)
	}
	opts := agentcore.Options{
		Provider:        p.prov,
		SystemPrompt:    system,
		DynamicBoundary: boundary,
		Tools:           append(tools, deepSeekTools(p.webSearch)...),
		DeferredTools:   def.Deferred,
		DisallowedTools: sandboxDisallowedTools(),
		UnlockSet:       def.Unlock,
		PermissionMode:  permission.ModeBypass,
		EnableWebFetch:  true, // go through the recording proxy to leave a trace; load the proxy CA to verify MITM re-signed HTTPS certificates
		WebFetchProxy:   webFetchProxy,
		WebFetchCACert:  p.proxyCACert,
		// Web search (optional). ddgs needs no key; brave-free needs BraveKey; tavily needs TavilyKey.
		// WebSearchProxy is a separate egress proxy (http/https/socks5), unrelated to the MITM proxy that records traffic; empty means direct.
		EnableWebSearch:    p.webSearch.Enabled && p.webSearch.Backend != "deepseek",
		WebSearchBackend:   p.webSearch.Backend,
		BraveSearchAPIKey:  p.webSearch.BraveKey,
		TavilySearchAPIKey: p.webSearch.TavilyKey,
		WebSearchProxy:     p.webSearch.Proxy,
		BashEnv:            bashEnv, // Bash subcommands go through the proxy + trust the CA + use the task-isolated temp dir by default
		WorkingDir:         taskDir,                                // this task's working directory <workDir>/tasks/<taskID>
		MaxTurns:           p.maxTurns, // 0 = unlimited (configurable in agent management)
		MaxDuration:        maxDur,     // 0 = unlimited; with a deadline it is the time left until the deadline
		Compaction:         compactionConfig(p.compactionWindow()),
		// The planning todo shared across wake-ups: lets a serial chain survive
		// across rounds (the session is new, the store is not).
		Todos: p.todoFor(ts.ID()),
		// Hitting this round's step budget → the SDK runs the wrap-up: land the
		// conclusions already reached this round (the add_intent to dispatch, the
		// prove_goal that can be proven, the serial chain recorded with TodoWrite)
		// instead of stopping the planning — the planner is woken up repeatedly
		// afterwards.
		// When clamped (by the task deadline) it uses PromptByReason (see wrapupSettlementForTask).
		Settlement:   settle,
		NonStreaming: p.nonStreaming(), // when this profile selects non-streaming, go through Provider.Complete
		MaxTokens:    p.maxTokens(),    // 0 = send no cap, the server default decides
	}
	if p.tx != nil { // persist raw LLM conversation; one accumulating file per task's planner
		opts.Transcript = p.tx
		opts.SessionID = fmt.Sprintf("exp%d-planner", ts.ID())
	}
	// Experimental feature: once enabled, noa takes over context compaction (archives are kept under <workDir>/noa/<SessionID>, persistent).
	noaSession := fmt.Sprintf("exp%d-planner", ts.ID())
	enableNoa(&opts, p.noaEnabledFn, p.workDir, noaSession, noaWarn(noaSession))
	// The situation (the intent that just finished + the full graph) is now spliced
	// into this round's user input (see the input below). The user input also
	// carries the instruction + the cross-wake-up todo (the todo is the model's own
	// planning scratchpad, regenerable, so it is fine in the user turn).
	// The opening line depends on "whether there is an actual change this round":
	// with a change → point at the 【actual change】 block below; without a change
	// (a heartbeat patrol / a hint / a resume etc.) → don't claim "the graph has
	// changed", but suggest reviewing the running intents while at it.
	lead := "There has just been an actual change (see 【the actual change that triggered this round】 below); plan the next step accordingly:"
	if len(triggers) == 0 {
		lead = "This round is a **timed patrol (the heartbeat fired) / a wake-up with no actual change signal** — the graph may not have changed at all. While you are at it, review the running intents: use steer_work to correct one that has made no progress for a long time or has gone off track, and kill_work to stop one whose direction is entirely wrong; then judge the goals and decide whether to add a direction:"
		// On a heartbeat / no-change wake-up, if the whole graph no longer has any
		// open or running intent → exploration has stalled (no worker is running
		// and nothing is queued). Tell the planner explicitly and force it to add a
		// new direction this round instead of spinning a round on a mere review.
		if active, err := ts.HasActiveIntent(); err == nil && !active {
			lead = "This round is a **timed patrol (the heartbeat fired)** wake-up, and currently **there is no open or running intent left** — no worker is running and nothing is queued, so exploration has stalled. You **must** produce one or more new intents this round that advance toward the goal and that are **mutually non-duplicate** with the intents already in the graph (you must not produce 0 intents); first judge from the situation below whether the goal has been met, and if it has not, add directions immediately:"
		}
	}
	input := lead + situational + "\n\nBased on the situation above, judge the goals. When a goal is 【truly achieved】 (the goal's deliverable has been obtained / the target vulnerability has been confirmed), mark it with prove_goal one by one. **Hard floor: as long as the goal is not yet met and there is currently no open or running intent (frontier_open=0 and running_intents is empty), this round must produce at least one intent that advances toward the goal — with no work in flight to wait for and no direction queued up, producing 0 intents means the task stalls. Only when an open/running intent is already making progress, or the goal is met, may this round produce no new intent.**" +
		renderPlannerTodos(opts.Todos.List())
	// MaxDuration now interrupts an in-flight tool at the wall-clock deadline and
	// enters the wrap-up on the live ctx, so a round that hangs no longer bypasses
	// the wrap-up and no external hard-ctx backstop is needed. The ctx itself
	// carries only pause / kill / shutdown.
	_, _, err = captureRun(ctx, opts, input,
		func(r db.Activity) {
			if emit != nil {
				r.Worker = "planner" // planner activity has no intent_id (it generates them)
				emit(r)
			}
		})
	return tsx.GoalMet, tsx.Reason, err
}
