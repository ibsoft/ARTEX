package server

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"strconv"
	"strings"
	"time"

	"github.com/Autumn-27/artex-insbhrs/agent"
	"github.com/Autumn-27/artex-insbhrs/db"
	"github.com/Autumn-27/artex-insbhrs/intercept"
	"github.com/Autumn-27/norma/permission"
	actool "github.com/Autumn-27/norma/tool"
)

// jsonResult marshals v to a JSON tool result.
func jsonResult(v any) (actool.Result, error) {
	b, err := json.Marshal(v)
	if err != nil {
		return actool.Errorf(err.Error()), nil
	}
	return actool.Text(string(b)), nil
}

// This file implements the P2 "cross-task orchestration tool set". These are host
// tools - they need access to the Manager (the Store of any task), the Engine
// (pause) and the task creation flow, so they live in the server layer.
// The read tools redirect the "existing per-task tools" onto the store of the
// target task (they build a temporary ToolSet and call the matching tool), which
// reuses exactly the same logic; the control tools (spawn/pause) call the
// Manager/Engine directly.
// Like the traffic tools they are seeded into the tools table and bound per
// agent (only bound to the orchestration agent, so only it can see them).

// hostTools is the runtime host-tool provider fed to ToolAugment: traffic tools
// (gated by capture) + cross-task orchestration tools + user-defined custom tools.
// The second return is the names of custom tools flagged `deferred` (schema
// withheld, routed via SearchExtraTools/ExecuteExtraTool). Per-agent binding still
// decides who actually sees any of them.
//
//nolint:unused // used as the hostTools provider in wireAgentAugment
func (s *Server) hostTools() ([]actool.CoreTool, map[string][]string) {
	tools := append(s.m.HostTools(), s.orchestrationTools()...)
	tools = append(tools, s.findingRetestTools()...)
	tools = append(tools, s.platformTools()...) // Platform operation tools (create/update skill/tool/MCP, for Auto)
	custom, err := s.customTools()
	if err != nil {
		log.Printf("[custom-tool] failed to load: %v", err)
		return tools, nil
	}
	tools = append(tools, custom...)
	// deferred custom tools → name -> its bound agent keys. ToolAugment turns a
	// name into a deferred entry only for agents it's actually bound to (so we don't
	// advertise a tool the per-agent binding will drop from the callable set).
	deferred := map[string][]string{}
	rows, _ := s.m.pg.ListCustomTools()
	for _, t := range rows {
		if t.Deferred && t.Enabled {
			deferred[t.Key] = t.Agents
		}
	}
	return tools, deferred
}

// orchestrationTools returns the cross-task tool set. Bound per-agent via the
// tools table (default: no binding — opt-in for orchestration agents).
func (s *Server) orchestrationTools() []actool.CoreTool {
	return append([]actool.CoreTool{
		s.toolListTasks(),
		s.toolListLLMProfiles(),
		s.toolSpawnTask(),
		s.toolPauseTask(),
		s.toolResumeTask(),
		s.toolGetTaskGraph(),
		s.toolListTaskFindings(),
		s.toolAddHint(),
		s.toolSetTaskGoals(),
		s.toolAddTaskIntent(),
		s.toolGetWorkerTrace(),
		s.toolListWorkerTraces(),
		s.toolSearchWorkerTraces(),
		s.toolGetTaskNodeDetail(),
		s.toolReadTaskFile(),
		s.toolUpdateFindingReport(),
		s.toolGetFindingTraffic(),
		s.toolBindFindingTraffic(),
		s.toolListProxyPool(),
		s.toolSetTaskProxy(),
		s.toolListTaskSchedules(),
		s.toolCreateTaskSchedule(),
		s.toolUpdateTaskSchedule(),
		s.toolDeleteTaskSchedule(),
	}, s.findingCaseTools()...)
}

// --- schema helpers ---

func strParam(desc string) map[string]any {
	return map[string]any{"type": "string", "description": desc}
}

// parseProfileID reads an LLM profile id from a tool arg that may arrive as a JSON
// number (5) or a numeric string ("5"); returns 0 when absent/unparseable.
func parseProfileID(raw json.RawMessage) int64 {
	if len(raw) == 0 {
		return 0
	}
	var n int64
	if json.Unmarshal(raw, &n) == nil {
		return n
	}
	var str string
	if json.Unmarshal(raw, &str) == nil {
		v, _ := strconv.ParseInt(strings.TrimSpace(str), 10, 64)
		return v
	}
	return 0
}

func objSchema(props map[string]any, required ...string) map[string]any {
	m := map[string]any{"type": "object", "properties": props}
	if len(required) > 0 {
		req := make([]any, len(required))
		for i, r := range required {
			req[i] = r
		}
		m["required"] = req
	}
	return m
}

func roTool(name, desc string, schema map[string]any, run func(context.Context, json.RawMessage) (actool.Result, error)) actool.CoreTool {
	return actool.Build(actool.Spec{
		Name: name, Description: desc, Schema: schema,
		ReadOnly:   func(json.RawMessage) bool { return true },
		Concurrent: func(json.RawMessage) bool { return true },
		Permissions: func(context.Context, json.RawMessage, permission.Context) permission.Decision {
			return permission.Allowed()
		},
		Run: func(ctx context.Context, in json.RawMessage, _ *actool.ToolContext) (actool.Result, error) {
			return run(ctx, in)
		},
	})
}

func wrTool(name, desc string, schema map[string]any, run func(context.Context, json.RawMessage) (actool.Result, error)) actool.CoreTool {
	return actool.Build(actool.Spec{
		Name: name, Description: desc, Schema: schema,
		Permissions: func(context.Context, json.RawMessage, permission.Context) permission.Decision {
			return permission.Allowed()
		},
		Run: func(ctx context.Context, in json.RawMessage, _ *actool.ToolContext) (actool.Result, error) {
			return run(ctx, in)
		},
	})
}

// delegateToTask resolves the `task_id` in the input, builds a ToolSet bound to
// that task's store, strips task_id, and calls the chosen per-task tool — so the
// cross-task read reuses the exact in-task logic against another task.
func (s *Server) lookupTask(raw string) (*Task, bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return nil, false
	}
	if t, ok := s.m.Task(trimmed); ok {
		return t, true
	}
	if id, ok := canonicalTaskID(trimmed); ok {
		return s.m.Task(id)
	}
	return nil, false
}

func (s *Server) delegateToTask(ctx context.Context, in json.RawMessage, pick func(*agent.ToolSet) actool.CoreTool) (actool.Result, error) {
	var head struct {
		TaskID string `json:"task_id"`
	}
	_ = json.Unmarshal(in, &head)
	if strings.TrimSpace(head.TaskID) == "" {
		return actool.Errorf("task_id is required"), nil
	}
	t, ok := s.lookupTask(head.TaskID)
	if !ok {
		return actool.Errorf("task does not exist: " + head.TaskID), nil
	}
	if s.engine != nil {
		if !s.engine.beginTaskOperation(t.ID) {
			return actool.Errorf("the task is being deleted and cannot be operated on: " + t.ID), nil
		}
		defer s.engine.decInflight(t.ID)
	}
	var m map[string]json.RawMessage
	_ = json.Unmarshal(in, &m)
	delete(m, "task_id")
	inner, _ := json.Marshal(m)
	tsx := agent.NewToolSet(t.Store, "orchestrator")
	if taskIDInt, err := strconv.ParseInt(t.ID, 10, 64); err == nil && taskIDInt > 0 {
		tsx.SetTaskID(taskIDInt)
	}
	if s.m.Assets() != nil {
		tsx.SetAssetStore(s.m.Assets(), s.m.Assets().Companies())
	}
	tsx.SetNotify(t.Notify)                       // Generic wake-up (used by the write operations without a dedicated callback; a no-op for the read tools)
	tsx.SetResumeTask(func() { s.reviveTask(t) }) // set_task_goals / add_task_intent -> pull a finished/paused task back into running
	tsx.SetNotifyGoal(t.NotifyGoal)               // set_task_goals -> record a "the user added N goals: ..." trigger and wake the planner
	tsx.SetNotifyHint(t.NotifyHint)               // add_hint -> record a "the user added N strategic hints: ..." trigger and wake the planner
	return pick(tsx).Call(ctx, inner, nil)
}

// --- tools ---

func (s *Server) toolListTasks() actool.CoreTool {
	return roTool("list_tasks",
		"List all tasks (id/description/goals/status/runtime/parent task/LLM configuration). The orchestration agent uses it to get the global picture, to spot the tasks that have been stuck for too long and to see which LLM each of them uses. The runtime only accumulates the actual execution time; the time spent paused, queued or in a terminal state is not counted. llm_profile: the name of the configuration used by the planner/worker of the task, (active configuration) = follow the globally active one.",
		objSchema(map[string]any{}),
		func(context.Context, json.RawMessage) (actool.Result, error) {
			// id -> name to resolve each task's pinned LLM profile.
			profName := map[int64]string{}
			if profs, err := s.m.pg.ListProfiles(); err == nil {
				for _, p := range profs {
					profName[p.ID] = p.Name
				}
			}
			out := make([]map[string]any, 0)
			for _, t := range s.m.List() {
				status := s.deriveTaskStatus(t)
				lifecycle := t.lifecycleSnapshot()
				dur := taskRunSeconds(lifecycle.ActiveRunSeconds, lifecycle.RunSegmentStartedAt, time.Now().Unix(), status, lifecycle.Paused, lifecycle.Queued)
				row := map[string]any{"id": t.ID, "description": t.Description, "goal": t.Goal, "status": status, "run_seconds": dur}
				if t.ParentRef != "" {
					row["parent_ref"] = t.ParentRef
				}
				llmState := t.llmStateSnapshot()
				if llmState.ProfileID == nil {
					row["llm_profile"] = "(active configuration)"
				} else if n, ok := profName[*llmState.ProfileID]; ok {
					row["llm_profile"] = n
				} else {
					row["llm_profile"] = fmt.Sprintf("#%d(deleted)", *llmState.ProfileID)
				}
				out = append(out, row)
			}
			return jsonResult(out)
		})
}

// toolListLLMProfiles lists the available LLM profiles (name/model/active) so an
// orchestration agent can pick one for spawn_task's llm_profile. Never leaks keys.
func (s *Server) toolListLLMProfiles() actool.CoreTool {
	return roTool("list_llm_profiles",
		"List the available LLM configurations (profiles): id, name, model, format and whether it is the currently active configuration. Use the id to give the spawn_task llm_profile_id parameter a dedicated LLM for the subtask (a cheap model for reconnaissance, a strong model for exploitation). Does not contain the API Key.",
		objSchema(map[string]any{}),
		func(context.Context, json.RawMessage) (actool.Result, error) {
			profs, err := s.m.pg.ListProfiles()
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			out := make([]map[string]any, 0, len(profs))
			for _, p := range profs {
				out = append(out, map[string]any{
					"id": p.ID, "name": p.Name, "model": p.Model, "format": p.Format, "is_active": p.IsDefault,
				})
			}
			return jsonResult(map[string]any{"profiles": out})
		})
}

func (s *Server) toolSpawnTask() actool.CoreTool {
	return wrTool("spawn_task",
		"Create a subtask and start the exploration engine, returning the task_id. Used to dispatch one thing (such as a question or a goal) as an independent task. parent_ref is optional: fill in the id of the parent task of the current orchestration to link parent and child.",
		objSchema(map[string]any{
			"description":            strParam("Task description (a short title)"),
			"goal":                   strParam("Task goal (what has to be achieved)"),
			"parent_ref":             strParam("Optional: parent task id (to link parent and child)"),
			"source_task_ids":        map[string]any{"type": "array", "items": map[string]any{"type": "string"}, "description": fmt.Sprintf("Optional: the list of source task ids inherited read-only (at most %d). The subtask may reference the assets and conclusions these tasks already established as a starting point; unlike parent_ref, which is a plain parent/child pointer, this is an inheritance of content.", db.MaxTaskSourceCount)},
			"llm_profile_id":         map[string]any{"type": "integer", "description": "Optional: the id of the LLM configuration used by the planner/worker of this subtask (see list_llm_profiles); when empty it inherits the parent task and then falls back to the globally active configuration"},
			"no_result_seconds":      map[string]any{"type": "integer", "description": "Optional: after accumulating this many seconds of actual runtime the result is checked only once, and the task stops when the required number of findings is not reached. 0 = off, a positive value is at least 60 seconds; paused and queued time is not counted"},
			"no_result_min_findings": map[string]any{"type": "integer", "description": "The minimum number of independent findings required by the no-result stop, 1 by default; false positives do not count"},
			"no_result_min_severity": map[string]any{"type": "string", "enum": []string{"", "low", "medium", "high", "critical"}, "description": "The lowest finding severity that is counted (inclusive), empty = no limit"},
			"timeout_seconds":        map[string]any{"type": "integer", "description": "Optional: task level timeout in seconds. When it elapses a graceful wrap-up is triggered and the task enters the timeout terminal state; empty or 0 = no limit"},
			"plan_heartbeat_seconds": map[string]any{"type": "integer", "description": "Optional: the planner heartbeat interval in seconds. When this much time has passed since the end of the last planning round or the start of the task and nothing was triggered in between, one planning round is triggered (a deadlock fallback plus a wake-up to supervise the workers in flight). Empty or 0 = the default of 600 (10 min);"},
			"seed_first_intent":      map[string]any{"type": "boolean", "description": "Optional: can be enabled for simple tasks; on creation a seed intent (content = description + goal) is dispatched directly so that the worker starts testing without waiting for the first planner round; false by default (the standard plan first, then execute)."},
			"attachments":            map[string]any{"type": "array", "items": map[string]any{"type": "string"}, "description": "Optional: the list of file paths to carry over from the workspace of the current conversation into the workspace of the new task (/workspace/uploads/), for example [\"uploads/targets.txt\"]."},
			"proxy_mode":             map[string]any{"type": "string", "enum": []string{"inherit", "direct", "pool", "proxy"}, "description": "Optional: the egress proxy mode of the task container (inherit = follow the global setting, direct = connect directly, pool = rotate through the proxy pool, proxy = use the given node or a custom URL)"},
			"proxy_pool_id":          strParam("Optional (when proxy_mode=proxy): the id or name of the proxy pool node"),
			"proxy_url":              strParam("Optional (when proxy_mode=proxy and no proxy_pool_id was given): a custom proxy URL"),
		}, "description", "goal"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			var a struct {
				Description          string          `json:"description"`
				Goal                 string          `json:"goal"`
				ParentRef            string          `json:"parent_ref"`
				SourceTaskIDs        []string        `json:"source_task_ids"`
				LLMProfileID         json.RawMessage `json:"llm_profile_id"`
				NoResultSeconds      int             `json:"no_result_seconds"`
				NoResultMinFindings  int             `json:"no_result_min_findings"`
				NoResultMinSeverity  string          `json:"no_result_min_severity"`
				TimeoutSeconds       int             `json:"timeout_seconds"`
				PlanHeartbeatSeconds int             `json:"plan_heartbeat_seconds"`
				SeedFirstIntent      bool            `json:"seed_first_intent"`
				Attachments          []string        `json:"attachments"`
				ProxyMode            string          `json:"proxy_mode"`
				ProxyPoolID          string          `json:"proxy_pool_id"`
				ProxyURL             string          `json:"proxy_url"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("invalid parameters: " + err.Error()), nil
			}
			if strings.TrimSpace(a.Description) == "" {
				a.Description = "Untitled task"
			}
			if strings.TrimSpace(a.Goal) == "" {
				return actool.Errorf("goal is required"), nil
			}
			if a.TimeoutSeconds < 0 {
				a.TimeoutSeconds = 0
			}
			// Read-only inheritance of the source tasks: an upper bound on the number plus
			// valid/unique/existing for every id, with the same validation rules as
			// creating a task over HTTP.
			if len(a.SourceTaskIDs) > db.MaxTaskSourceCount {
				return actool.Errorf(fmt.Sprintf("at most %d source tasks can be selected", db.MaxTaskSourceCount)), nil
			}
			sourceIDs := make([]int64, 0, len(a.SourceTaskIDs))
			seenSources := map[int64]bool{}
			for _, raw := range a.SourceTaskIDs {
				id, err := strconv.ParseInt(strings.TrimSpace(raw), 10, 64)
				if err != nil || id <= 0 || seenSources[id] {
					return actool.Errorf("the source task id is invalid or duplicated"), nil
				}
				if _, ok := s.m.Task(strconv.FormatInt(id, 10)); !ok {
					return actool.Errorf(fmt.Sprintf("source task #%d does not exist", id)), nil
				}
				seenSources[id] = true
				sourceIDs = append(sourceIDs, id)
			}
			// LLM profile resolution: explicit id > inherit parent's pin > active(nil).
			var pin *int64
			if id := parseProfileID(a.LLMProfileID); id > 0 {
				if _, ok := s.loadProfileConfig(id); !ok {
					return actool.Errorf(fmt.Sprintf("LLM configuration #%d does not exist or has no API Key", id)), nil
				}
				pin = &id
			} else if a.ParentRef != "" {
				if pt, ok := s.m.Task(a.ParentRef); ok {
					pin = pt.LLMProfileID
				}
			}
			var llmIDs []int64
			if pin != nil {
				llmIDs = []int64{*pin}
			}
			var validatedProxy *ProxyRouteInput
			if strings.TrimSpace(a.ProxyMode) != "" || strings.TrimSpace(a.ProxyPoolID) != "" || strings.TrimSpace(a.ProxyURL) != "" {
				pm := strings.TrimSpace(a.ProxyMode)
				if pm == "" {
					pm = "proxy"
				}
				norm, perr := s.validateAndNormalizeProxyRoute(ProxyRouteInput{
					Mode:        pm,
					ProxyPoolID: a.ProxyPoolID,
					ProxyURL:    a.ProxyURL,
				}, nil)
				if perr != nil {
					return actool.Errorf("the task proxy configuration is invalid: " + perr.Error()), nil
				}
				if norm.Mode != "inherit" {
					validatedProxy = &ProxyRouteInput{
						Mode:        norm.Mode,
						ProxyPoolID: norm.ProxyPoolID,
						ProxyURL:    norm.ProxyURL,
					}
				}
			}
			name := ""
			autoTitleEnabled := s.m.pg.GetBool(db.SettingTaskAutoTitle, false)
			if autoTitleEnabled {
				if err := ctx.Err(); err != nil {
					return actool.Errorf(err.Error()), nil
				}
				active, activeErr := s.m.pg.ActiveProfile()
				if activeErr != nil {
					log.Printf("[auto-title] active profile lookup failed: %v", activeErr)
				} else if active == nil {
					log.Printf("[auto-title] no active profile")
				} else if prov, _, providerOK := s.providerForProfile(active.ID); providerOK {
					titleCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
					defer cancel()
					generated, titleErr := agent.GenerateAutoTitle(titleCtx, prov, a.Description+"\n"+a.Goal)
					if err := ctx.Err(); err != nil {
						return actool.Errorf(err.Error()), nil
					}
					if titleErr == nil {
						name = generated
					} else {
						log.Printf("[auto-title] task title generation failed: %v", titleErr)
					}
				} else {
					log.Printf("[auto-title] task provider unavailable for active profile %d", active.ID)
				}
			}
			if autoTitleEnabled {
				if err := ctx.Err(); err != nil {
					return actool.Errorf(err.Error()), nil
				}
			}
			t, err := s.m.CreateTaskWithOptions(a.Description, a.Goal, db.TaskCreateOptions{
				Name:            name,
				SourceTaskIDs:   sourceIDs,
				LLMProfileIDs:   llmIDs,
				NoResultSeconds: a.NoResultSeconds, NoResultMinFindings: a.NoResultMinFindings, NoResultMinSeverity: a.NoResultMinSeverity,
				TimeoutSeconds:       a.TimeoutSeconds,
				PlanHeartbeatSeconds: a.PlanHeartbeatSeconds,
			})
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			if a.ParentRef != "" {
				t.ParentRef = a.ParentRef
				if id, e := strconv.ParseInt(t.ID, 10, 64); e == nil {
					_ = s.m.PG().SetParentRef(id, a.ParentRef)
				}
			}
			if sessID := agent.RunInfoFrom(ctx).SessionID; sessID != "" {
				newDesc, newGoal, copied := transferSessionAttachmentsToTask(s.m.dir, sessID, t.ID, a.Attachments, a.Description, a.Goal)
				if copied > 0 {
					a.Description, a.Goal = newDesc, newGoal
					t.Description, t.Goal = newDesc, newGoal
					if id, e := strconv.ParseInt(t.ID, 10, 64); e == nil && s.m.pg != nil {
						_, _ = s.m.pg.Exec(`UPDATE tasks SET description=$2, goal=$3 WHERE id=$1`, id, newDesc, newGoal)
					}
				}
			}
			if validatedProxy != nil {
				if _, perr := s.setContainerProxyRoute("task", t.ID, *validatedProxy); perr != nil {
					log.Printf("[spawn_task] failed to apply the proxy route of task #%s: %v", t.ID, perr)
				}
			}
			// The shared post-creation flow reuses the same launchTask section as
			// creating a task over HTTP (server.go createTask): seed + a visible goal
			// decomposition in the background (round 0 / the LLM step / goal by goal) +
			// engine.Run.
			// seed_first_intent is false by default (the standard plan first, then
			// execute); simple tasks can enable it to dispatch a work for testing
			// straight away.
			s.launchTask(t, a.Description+" "+a.Goal, a.SeedFirstIntent)
			return actool.Text(fmt.Sprintf("task created: %s", t.ID)), nil
		})
}

func (s *Server) toolPauseTask() actool.CoreTool {
	return wrTool("pause_task", "Pause the given task (stop its planner/worker loop).",
		objSchema(map[string]any{"task_id": strParam("the id of the task to pause")}, "task_id"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			var a struct {
				TaskID string `json:"task_id"`
			}
			_ = json.Unmarshal(in, &a)
			t, ok := s.m.Task(a.TaskID)
			if !ok {
				return actool.Errorf("task does not exist: " + a.TaskID), nil
			}
			if _, err := s.applyTaskControlWithCause(t, "pause", agent.AbortPausedByOrchestrator); err != nil {
				return actool.Errorf(err.Error()), nil
			}
			return actool.Text("task paused: " + a.TaskID), nil
		})
}

func (s *Server) toolResumeTask() actool.CoreTool {
	return wrTool("resume_task",
		"Resume a paused task, or reopen in place a task that has ended (done/failed/timeout) and still has unfinished goals or pending (open) intents and let it keep running (keeping the existing exploration graph, findings and frontier instead of creating a duplicate task). When the user asks to continue or to reopen an existing task, prefer this tool (or set_task_goals / add_task_intent) over spawning a duplicate task with spawn_task.",
		objSchema(map[string]any{"task_id": strParam("the id of the task to resume or reopen; it may be omitted inside the main agent conversation of a task (defaults to the current task)")}),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			var a struct {
				TaskID string `json:"task_id"`
			}
			_ = json.Unmarshal(in, &a)
			rawID := strings.TrimSpace(a.TaskID)
			if info := agent.RunInfoFrom(ctx); info.TaskID > 0 {
				curID := strconv.FormatInt(info.TaskID, 10)
				if rawID == "" {
					rawID = curID
				} else if canon, ok := canonicalTaskID(rawID); !ok || canon != curID {
					return actool.Errorf(fmt.Sprintf("currently in the context of task #%s, only the current task can be resumed", curID)), nil
				}
			}
			if rawID == "" {
				return actool.Errorf("task_id is required"), nil
			}
			t, ok := s.lookupTask(rawID)
			if !ok {
				return actool.Errorf("task does not exist: " + rawID), nil
			}
			res, err := s.resumeOrReopenTask(t, agent.AbortPausedByOrchestrator)
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			return jsonResult(map[string]any{"task_id": t.ID, "status": res.Status, "queued": res.Queued})
		})
}

func (s *Server) toolGetTaskGraph() actool.CoreTool {
	return roTool("get_task_graph", "Read the overview of the exploration graph of the given task (same as graph_overview: asset counts/frontier/findings/coverage), selected with task_id.",
		objSchema(map[string]any{"task_id": strParam("the task id")}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).GraphOverviewTool)
		})
}

func (s *Server) toolListTaskFindings() actool.CoreTool {
	return roTool("list_task_findings", "Read the confirmed findings of the given task (including flag/PoC; each one carries id/task_id/intent_id/vulnclass/severity/summary/status), selected with task_id.",
		objSchema(map[string]any{"task_id": strParam("the task id")}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).ListFindingsTool)
		})
}

func (s *Server) toolAddHint() actool.CoreTool {
	return wrTool("add_task_hint", "Inject a strategic hint into the given task (the planner of that task reads it when it generates the intents of the next round).\n"+
		"★Prefer batching: submit several hints at once in the hints array (an ids array of the same length and order is returned, with id=0 for the failed ones); for a single hint omit hints and give the top level text directly.",
		objSchema(map[string]any{
			"task_id":      strParam("the task id"),
			"hints":        map[string]any{"type": "array", "description": "【Prefer this】the array of hints, each element with the same fields as the top level (text/asset_ids/traffic_refs).", "items": objSchema(map[string]any{"text": strParam("the hint text"), "asset_ids": map[string]any{"type": "array", "items": map[string]any{"type": "integer"}}, "traffic_refs": agent.HintTrafficSchema()})},
			"text":         strParam("[single] the hint text"),
			"traffic_refs": agent.HintTrafficSchema(),
			"asset_ids":    map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "the anchored asset ids (optional, 0/1/several; asset ids within that task)"},
		}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).AddHintTool)
		})
}

func (s *Server) toolSetTaskGoals() actool.CoreTool {
	return wrTool("set_task_goals",
		"Add an exploration goal to the given task, write it into the task graph and automatically pull a finished/paused task back into the running state so it keeps planning and executing (keeping the existing graph and findings, no need to start a new task).\n"+
			"★Prefer batching: submit several goals at once in the goals array (an ids array of the same length and order is returned, with id=0 for the failed ones, see errors for the details); for a single goal omit goals and give the top level text directly.",
		objSchema(map[string]any{
			"task_id":   strParam("the task id"),
			"goals":     map[string]any{"type": "array", "description": "【Prefer this】the array of goals to add, processed in order. Each element: text (required, one independent verifiable final goal) plus vulnclass (optional).", "items": objSchema(map[string]any{"text": strParam("one independent verifiable final goal"), "vulnclass": strParam("Optional: the matching vulnerability class, such as SQLi/IDOR")}, "text")},
			"text":      strParam("[single] one independent verifiable final goal"),
			"vulnclass": strParam("[single] the matching vulnerability class (if it is clear), such as SQLi/IDOR; it may be empty for a business logic goal"),
		}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).SetGoalsTool)
		})
}

func (s *Server) toolAddTaskIntent() actool.CoreTool {
	return wrTool("add_task_intent",
		"Dispatch an exploration intent directly to the given task, write it into the frontier and automatically pull a finished/paused task back into the running state so that a worker can claim and execute it (keeping the existing graph and findings, no need to start a new task).\n"+
			"★Prefer batching: submit several directions at once in the intents array (an ids array of the same length and order is returned, with id=0 for the failed ones, see errors for the details); for a single direction omit intents and give the top level summary directly.",
		objSchema(map[string]any{
			"task_id":    strParam("the task id"),
			"intents":    map[string]any{"type": "array", "description": "【Prefer this】the array of exploration directions to add, each element with the same fields as the top level (summary/asset_ids/parent_ids/priority).", "items": objSchema(map[string]any{"summary": strParam("the summary of the exploration direction"), "asset_ids": map[string]any{"type": "array", "items": map[string]any{"type": "integer"}}, "parent_ids": map[string]any{"type": "array", "items": map[string]any{"type": "integer"}}, "priority": map[string]any{"type": "integer"}}, "summary")},
			"summary":    strParam("[single] one sentence describing this exploration direction: what to do and why"),
			"asset_ids":  map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "the target asset ids (optional, 0/1/several)"},
			"parent_ids": map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "the upstream anchor fact/finding node ids (optional, 0/1/several; leave empty for a brand new top level direction)"},
			"priority":   map[string]any{"type": "integer", "description": "priority 0-10, 5 by default; 8-10 is recommended for a directly dispatched urgent intent"},
		}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).AddIntentTool)
		})
}

func (s *Server) toolGetWorkerTrace() actool.CoreTool {
	return roTool("get_task_worker_trace",
		"Inspect the execution of a work (intent) in the given task: get_task_worker_trace(task_id, intent_id) shows the step summaries; pass step_ids=[...] as well to get the full content of those steps (at most 5 at a time, more only returns the first 5).",
		objSchema(map[string]any{
			"task_id":   strParam("the task id"),
			"intent_id": map[string]any{"type": "integer", "description": "the intent id (the work inside that task)"},
			"step_ids":  map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "Optional: the ids of the steps whose full content is wanted (at most 5 at a time, more only returns the first 5, the rest are listed in omitted_step_ids)"},
		}, "task_id", "intent_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).GetWorkerTraceTool)
		})
}

func (s *Server) toolListWorkerTraces() actool.CoreTool {
	return roTool("list_task_worker_traces", "List the works (intents) that ran in the given task together with their number of steps, so that the works worth looking at can be found (use get_task_worker_trace on them).",
		objSchema(map[string]any{"task_id": strParam("the task id")}, "task_id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).ListWorkerTracesTool)
		})
}

func (s *Server) toolSearchWorkerTraces() actool.CoreTool {
	return roTool("search_task_worker_traces", "Search the execution of every work in the given task by keyword (returns the summaries of the matching steps together with the intent_id).",
		objSchema(map[string]any{"task_id": strParam("the task id"), "q": strParam("the search keyword")}, "task_id", "q"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).SearchWorkerTracesTool)
		})
}

func (s *Server) toolGetTaskNodeDetail() actool.CoreTool {
	return roTool("get_task_node_detail",
		"Read the full content of an exploration graph node in the given task (finding/fact/intent/goal: summary plus details/evidence/PoC). id is the exploration node id (for example the one returned by report_finding, or the id in list_task_findings). Use it to fetch the complete evidence of a finding before writing its report.",
		objSchema(map[string]any{
			"task_id": strParam("the task id"),
			"id":      map[string]any{"type": "integer", "description": "the exploration graph node id (not an asset id)"},
		}, "task_id", "id"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			return s.delegateToTask(ctx, in, (*agent.ToolSet).NodeDetailTool)
		})
}

// toolUpdateFindingReport writes/overwrites a finding's detailed Markdown report.
// finding_id is the id report_finding returned ("finding recorded: <id>", the
// finding node id). The write (SetFindingReportByNodeID) is keyed by node_id and
// task-agnostic, so this host tool needs no task_id / exploration store.
func (s *Server) toolUpdateFindingReport() actool.CoreTool {
	return wrTool("update_finding_report",
		"Write or update the **detailed report** of an already registered finding (the full Markdown text, replacing the previous content as a whole). finding_id takes the id returned by report_finding (the number in \"finding recorded: <id>\"). The report should contain: an overview of the finding, its impact and severity, the reproduction steps, the evidence/PoC and the remediation advice.",
		objSchema(map[string]any{
			"finding_id":       map[string]any{"type": "integer", "description": "the id of the target finding (the id returned by report_finding)"},
			"report":           strParam("the full text of the detailed report, in Markdown"),
			"evidence_version": map[string]any{"type": "integer", "description": "the evidence version returned by get_finding_traffic; it prevents the report from overwriting a newer evidence change"},
		}, "finding_id", "report"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			var a struct {
				EvidenceVersion *int64          `json:"evidence_version"`
				FindingID       json.RawMessage `json:"finding_id"`
				Report          string          `json:"report"`
			}
			_ = json.Unmarshal(in, &a)
			nodeID := parseProfileID(a.FindingID) // reuse the "number or numeric string" parsing
			if nodeID <= 0 {
				return actool.Errorf("the finding_id is invalid"), nil
			}
			fid, err := s.m.pg.FindingIDByNodeID(nodeID)
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			if fid > 0 {
				if err := s.checkCaseReviewScope(ctx, "update_finding_report", findingCaseRequest{FindingID: json.RawMessage(i64s(fid))}); err != nil {
					return actool.Errorf(err.Error()), nil
				}
				if f, err := s.m.pg.GetFinding(fid); err == nil && f != nil && f.TaskID != nil {
					if err := s.archiveFindingScreenshots(*f.TaskID, a.Report); err != nil {
						return actool.Errorf("failed to archive the report screenshot: " + err.Error()), nil
					}
				}
				if conversationID := intercept.ConvIDFromContext(ctx); conversationID > 0 {
					if err := s.m.pg.SetFindingReportConversationID(fid, conversationID); err != nil {
						return actool.Errorf("failed to link the report conversation: " + err.Error()), nil
					}
				}
			}
			n, err := s.m.pg.SetFindingReportVersionByNodeID(ctx, nodeID, a.Report, a.EvidenceVersion)
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			if n == 0 {
				return actool.Errorf(fmt.Sprintf("no finding record found for finding_id=%d (register it first with report_finding)", nodeID)), nil
			}
			return actool.Text(fmt.Sprintf("finding %d report updated (%d chars)", nodeID, len(a.Report))), nil
		})
}

// deriveTaskStatus mirrors listTasks' status derivation for the list_tasks tool.
func (s *Server) deriveTaskStatus(t *Task) string {
	lifecycle := t.lifecycleSnapshot()
	switch {
	case isTerminalStatus(lifecycle.Status):
		return lifecycle.Status
	case lifecycle.Paused || s.engine.IsPaused(t.ID):
		return "paused"
	case s.engine.ReadyFor(t) && s.engine.Started(t.ID):
		return "running"
	}
	return "created"
}

// orchestrationToolSeeds seeds the cross-task tools into the tools table so they
// are bindable per-agent (default: bound to nobody — opt-in for orchestration
// agents). First-insert only, like the traffic seeds.
func defaultOrchestrationToolBindings(name string) json.RawMessage {
	switch {
	case name == "resume_task":
		return json.RawMessage(`["auto","mainagent"]`)
	case name == "list_proxy_pool" || name == "set_task_proxy" ||
		name == "list_task_schedules" || name == "create_task_schedule" ||
		name == "update_task_schedule" || name == "delete_task_schedule":
		return json.RawMessage(`["auto","mainagent","pentest"]`)
	case name == "bind_finding_traffic" || strings.Contains(name, "finding_case") || name == "search_finding_duplicates" || name == "get_finding_record" || name == "merge_finding_records":
		return json.RawMessage(`["reporter"]`)
	default:
		return json.RawMessage(`["auto"]`)
	}
}

func (s *Server) seedOrchestrationTools() {
	// The task-op and platform tools are bound by default to the built-in Auto agent
	// (it exists to operate the platform). SeedTool only takes effect on the first
	// insert; the rows already seeded in an old database are bound by
	// seedAutoDefaultBindings.
	autoAgents, _ := json.Marshal([]string{"auto"})
	for _, t := range s.orchestrationTools() {
		schema, _ := json.Marshal(t.InputSchema())
		_ = s.m.PG().SeedTool(t.Name(), t.Description(), schema, defaultOrchestrationToolBindings(t.Name()))
	}
	for _, t := range s.platformTools() {
		schema, _ := json.Marshal(t.InputSchema())
		_ = s.m.PG().SeedTool(t.Name(), t.Description(), schema, autoAgents)
	}
	s.refreshBuiltinToolSchemas()
	s.seedAutoDefaultBindings()
	s.seedTaskReopenBindings()
	s.seedProxyToolBindings()
	s.seedScheduleToolBindings()
	s.seedPlannerDefaultBindings()
	s.seedPlannerListAssetsBinding()
	s.seedCompanyScopeRebind()
	s.seedWorkerReadToolsUnbind() // list_facts/list_companies/list_worker_traces are unbound from the worker by default (one-off)
	s.seedWorkerReadbackRebind()  // Fix an old migration that deleted them by mistake: bind search_all_worker_traces/get_worker_trace/node_detail back to the worker (one-off)
	s.seedAutoReportFindingBinding()
	s.unbindGoalMetDefault()
	s.reseedGoalsPrompt()             // The goals prompt gains the "extract the operation constraints" step -> an old database gets a new default version appended (one-off)
	s.reseedAutoPrompt()              // The auto prompt gains resume_task/set_task_goals/add_task_intent and the "prefer continuing in place" principle (one-off)
	s.reseedMainAgentPrompt()         // The mainagent prompt gains the resume_task guidance (one-off)
	s.reseedPlannerPrompt()           // The planner prompt: rewrite the justification for "0 intents" and add the quantified acceptance check (one-off)
	s.reseedWorkerPrompt()            // The worker prompt: add the evidence threshold for a negative conclusion (one-off)
	s.seedReporterAgent()             // Preinstall the "report authoring" agent + the tool bindings + the finding trigger (one-off)
	s.upgradeReporterTriggerMessage() // Migration for an old database: let the reporter send evidence_version back (one-off)
	s.migrateReporterWorkflow()       // Fix the leftover reproduction tool/prompt bindings of an old database
	if s.m.pg.GetBool(settingBrowserScreenshot, defaultBrowserScreenshot) {
		// Re-apply the opt-in after startup seeding so an existing database gets
		// both reporter visibility and the repaired Playwright launch arguments.
		if err := s.setReporterBrowserScreenshotVisibility(true); err != nil {
			log.Printf("[reporter] failed to sync the screenshot MCP startup configuration: %v", err)
		}
	}
	s.seedFindingTrafficTools() // Adds the optional evidence parameters and the read-only evidence tools, keeping the user configuration
	s.seedFindingWorkflowTools()
	s.seedFindingCaseTools()
	// Note: the default tool bindings of pentest need no migration - BuiltinToolSeeds
	// already seeds list_assets/insert_assets/report_finding/list_findings/list_companies
	// together with pentest on a fresh initialisation (the project has no old database
	// yet, so no migration is done).
}

// migrateReporterWorkflow repairs databases created by the short-lived
// structured-reproduction reporter. That workflow referenced
// update_finding_reproduction, which is no longer a runtime tool; leaving the
// old prompt/trigger in place makes a newly reported vulnerability fail after
// all evidence has already been collected. User-authored reporter prompts are
// preserved unless they contain the removed tool contract.
func (s *Server) migrateReporterWorkflow() {
	const flag = "reporter_workflow_markdown_v2"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }()

	reporter, err := s.m.pg.GetAgentByKey("reporter")
	if err != nil || reporter == nil {
		return
	}
	if current, err := s.m.pg.CurrentPrompt(reporter.ID); err == nil &&
		(strings.Contains(current, "update_finding_reproduction") || strings.Contains(current, "Vulnerability step authoring agent") || strings.Contains(current, "漏洞步骤编写 agent")) {
		if _, err := s.m.pg.ResetPromptToDefault(reporter.ID, agent.ReporterDefaultPrompt); err != nil {
			log.Printf("[reporter] failed to migrate the old prompt: %v", err)
		} else {
			log.Printf("[reporter] migrated the old reproduction step prompt into the Markdown report flow")
		}
	}

	// Only fill in the bindings the current report flow needs, without overwriting the
	// other configuration the administrator already has.
	_ = s.m.pg.AddAgentToToolBinding("reporter", []string{
		"update_finding_report", "get_finding_traffic", "bind_finding_traffic",
		"get_task_node_detail", "list_task_findings", "get_task_worker_trace",
		"list_task_worker_traces", "search_task_worker_traces", "get_task_graph",
	})
	// The old rows stay in the tool catalog for the historical audit, but they must
	// no longer be advertised or called at runtime.
	if _, err := s.m.pg.Exec(`UPDATE tools SET enabled=false, updated_at=now() WHERE key='update_finding_reproduction' AND system`); err != nil {
		log.Printf("[reporter] failed to disable the old reproduction tool: %v", err)
	}

	triggers, err := s.m.pg.ListTriggersFor("reporter")
	if err != nil {
		log.Printf("[reporter] failed to read the trigger: %v", err)
		return
	}
	for _, t := range triggers {
		if !t.OnToolCall || !strings.Contains(t.ToolCallMessage, "update_finding_reproduction") {
			continue
		}
		t.ToolCallMessage = reporterToolCallMessage
		if err := s.m.pg.UpdateTrigger(t); err != nil {
			log.Printf("[reporter] failed to migrate the old trigger: %v", err)
			continue
		}
		log.Printf("[reporter] migrated the old reproduction trigger into the report saving flow")
	}
}

// refreshBuiltinToolSchemas propagates code schema/description changes on the
// orchestration + platform tools into already-seeded rows ONCE per version flag —
// SeedTool is first-insert-only, so a new param (e.g. the llm_profile of spawn_task) never
// reaches an old DB otherwise. Preserves each tool's agent binding + enabled flag.
// Bump the flag whenever these tools' schemas/descriptions change in code.
func (s *Server) refreshBuiltinToolSchemas() {
	const flag = "tool_schema_refresh_v11_schedule_tools"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	tools := append(s.orchestrationTools(), s.platformTools()...)
	for _, t := range tools {
		schema, _ := json.Marshal(t.InputSchema())
		if err := s.m.pg.RefreshToolDefaults(t.Name(), t.Description(), schema); err != nil {
			log.Printf("[tools] refresh %s schema failed: %v", t.Name(), err)
		}
	}
	// At the same time it refreshes some built-in agent tools to the code default:
	//   - goal_met: the description seeded in an old database carries the misleading
	//     "end this planning round" wording, which makes the planner treat it as a way
	//     to "end an empty round" and wrongly judge the whole task as done right after
	//     it started.
	//   - insert_assets: gains a related parameter (marking whether an asset is related
	//     to the current task, which decides whether it counts towards the coverage).
	//     SeedTool is first-insert-only, so the schema seeded in an old database would
	//     otherwise never receive this new parameter.
	//   - list_facts: changed to pagination with new limit/before/q parameters; the
	//     empty schema seeded in an old database would otherwise show "no parameters"
	//     on the tool management page and the model would not get their description.
	refreshBuiltin := map[string]bool{"goal_met": true, "insert_assets": true, "list_facts": true}
	for _, sd := range agent.BuiltinToolSeeds() {
		if !refreshBuiltin[sd.Key] {
			continue
		}
		schema, _ := json.Marshal(sd.Schema)
		if err := s.m.pg.RefreshToolDefaults(sd.Key, sd.Desc, schema); err != nil {
			log.Printf("[tools] refresh %s desc failed: %v", sd.Key, err)
		}
	}
	_ = s.m.pg.SetSetting(flag, "true")
	log.Printf("[tools] refreshed the orchestration/platform tool schemas to the code default (one-off)")
}

// unbindGoalMetDefault removes goal_met's default "planner" binding ONCE (guarded by
// a settings flag), so existing DBs match the new default of NO agent. goal_met bypasses
// per-goal prove_goal to declare the whole task done — powerful/risky and redundant with
// the prove_goal→auto-complete path — so it ships unbound; users can re-bind it per agent
// in the UI. A user's own binding to another agent is untouched (we only strip planner).
func (s *Server) unbindGoalMetDefault() {
	const flag = "goal_met_unbind_default_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.RemoveAgentFromTool("planner", "goal_met"); err != nil {
		log.Printf("[tools] failed to unbind goal_met from the planner: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// reseedGoalsPrompt refreshes the prompt of the goals decomposer to the **current code
// default** - the default body gained the "extract the operation constraints
// (set_constraints) first, then split the goals" step, and because SeedPromptIfEmpty is
// first-insert-only the version 1 already in an old database never receives it. Here the
// version management **appends a new version** and switches to it
// (ResetPromptToDefault); the old version stays in the history, so a user who
// customised it can recover it from the version record. A settings flag guards this ->
// it is done once; bump the flag whenever the default changes again. A fresh database
// needs no handling (SeedPromptIfEmpty has already seeded the latest default).
func (s *Server) reseedGoalsPrompt() {
	const flag = "goals_prompt_constraint_step_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once, regardless of the outcome
	a, err := s.m.pg.GetAgentByKey("goals")
	if err != nil || a == nil {
		return // When a fresh database has no agent rows yet, seedPrompts seeds the latest default directly and this migration is not needed
	}
	tmpl := agent.BuiltinPromptSeeds()["goals"]
	if tmpl == "" {
		return
	}
	// On a fresh database seedPrompts has already seeded the latest default -> the current version already equals the code default and there is no need to append a duplicate version.
	if cur, err := s.m.pg.CurrentPrompt(a.ID); err == nil && cur == tmpl {
		return
	}
	if _, err := s.m.pg.ResetPromptToDefault(a.ID, tmpl); err != nil {
		log.Printf("[prompts] failed to refresh the goals prompt to the new default: %v", err)
		return
	}
	log.Printf("[prompts] appended a new default version of the goals prompt (with the operation constraint step, one-off)")
}

// reseedMainAgentPrompt refreshes the prompt of the mainagent to the **current code
// default** - the default body gained the guidance "after all goals are met, when an
// intent is dispatched directly with add_intent, ask the user whether it should be
// registered as a formal goal", and because SeedPromptIfEmpty is first-insert-only the
// versions already in an old database never receive it. The version management
// **appends a new version** and switches to it (ResetPromptToDefault); the old version
// stays in the history, so a user who customised it can recover it from the version
// record. A settings flag guards this -> it is done once. A fresh database needs no
// handling (SeedPromptIfEmpty has already seeded the latest default). It is exactly
// isomorphic to reseedGoalsPrompt.
func (s *Server) reseedMainAgentPrompt() {
	const flag = "mainagent_prompt_task_reopen_v2"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once, regardless of the outcome
	a, err := s.m.pg.GetAgentByKey("mainagent")
	if err != nil || a == nil {
		return // When a fresh database has no agent rows yet, seedPrompts seeds the latest default directly and this migration is not needed
	}
	tmpl := agent.BuiltinPromptSeeds()["mainagent"]
	if tmpl == "" {
		return
	}
	// On a fresh database seedPrompts has already seeded the latest default -> the current version already equals the code default and there is no need to append a duplicate version.
	if cur, err := s.m.pg.CurrentPrompt(a.ID); err == nil && cur == tmpl {
		return
	}
	if _, err := s.m.pg.ResetPromptToDefault(a.ID, tmpl); err != nil {
		log.Printf("[prompts] failed to refresh the mainagent prompt to the new default: %v", err)
		return
	}
	log.Printf("[prompts] appended a new default version of the mainagent prompt (with the question about registering a goal after the goals are met, one-off)")
}

// reseedAutoPrompt refreshes the prompt of the auto agent to the **current code
// default** - it gains resume_task / set_task_goals / add_task_intent and the "prefer
// continuing in place over creating a new task" principle.
func (s *Server) reseedAutoPrompt() {
	const flag = "auto_prompt_task_reopen_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }()
	a, err := s.m.pg.GetAgentByKey("auto")
	if err != nil || a == nil {
		return
	}
	tmpl := agent.BuiltinPromptSeeds()["auto"]
	if tmpl == "" {
		return
	}
	if cur, err := s.m.pg.CurrentPrompt(a.ID); err == nil && cur == tmpl {
		return
	}
	if _, err := s.m.pg.ResetPromptToDefault(a.ID, tmpl); err != nil {
		log.Printf("[prompts] failed to refresh the auto prompt to the new default: %v", err)
		return
	}
	log.Printf("[prompts] appended a new default version of the auto prompt (with resume_task/set_task_goals/add_task_intent, one-off)")
}

// reseedPlannerPrompt refreshes the prompt of the planner to the **current code
// default** - the default body was slimmed down and restructured, "restraint" was
// downgraded to deduplication only, "depth before coverage" and the "hard bottom line:
// something has to be produced while the goals are unmet and no intent is running" were
// added, and the review of a negative conclusion got an upper bound.
// Bump the flag below (currently v2) whenever the default changes substantially so that
// the existing old databases are refreshed once more. Because SeedPromptIfEmpty is
// first-insert-only the versions already in an old database never receive it, so the
// version management **appends a new version** and switches to it
// (ResetPromptToDefault); the old version stays in the history, so a user who
// customised it can recover it from the version record. A settings flag guards this ->
// it is done once. A fresh database needs no handling (SeedPromptIfEmpty has already
// seeded the latest default). It is exactly isomorphic to reseedGoalsPrompt.
func (s *Server) reseedPlannerPrompt() {
	const flag = "planner_prompt_compact_realistic_v2"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once, regardless of the outcome
	a, err := s.m.pg.GetAgentByKey("planner")
	if err != nil || a == nil {
		return // When a fresh database has no agent rows yet, seedPrompts seeds the latest default directly and this migration is not needed
	}
	tmpl := agent.BuiltinPromptSeeds()["planner"]
	if tmpl == "" {
		return
	}
	// On a fresh database seedPrompts has already seeded the latest default -> the current version already equals the code default and there is no need to append a duplicate version.
	if cur, err := s.m.pg.CurrentPrompt(a.ID); err == nil && cur == tmpl {
		return
	}
	if _, err := s.m.pg.ResetPromptToDefault(a.ID, tmpl); err != nil {
		log.Printf("[prompts] failed to refresh the planner prompt to the new default: %v", err)
		return
	}
	log.Printf("[prompts] appended a new default version of the planner prompt (slimmed restructuring + restraint downgraded to deduplication + depth before coverage + an upper bound for the negative review, one-off)")
}

// reseedWorkerPrompt refreshes the prompt of the worker to the **current code
// default** - the record_fact section of the default body dropped the whole sentence
// "a negative conclusion is written as an observation plus a tentative reading", and
// decoupled the confidence (observed/inferred) from "were the means of this intent
// exhausted" (both easily mislead the planner). At the same time the facts array is
// tightened to the rare exceptions that are "completely independent and cannot be
// merged". Bump the flag to v3 so that the existing old databases are refreshed once
// more. Because SeedPromptIfEmpty is first-insert-only the versions already in an old
// database never receive it, so the version management **appends a new version** and
// switches to it; the old version stays in the history and can be recovered. A
// settings flag guards this -> it is done once. A fresh database needs no handling. It
// is exactly isomorphic to reseedGoalsPrompt.
func (s *Server) reseedWorkerPrompt() {
	const flag = "worker_prompt_compact_v4"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once, regardless of the outcome
	a, err := s.m.pg.GetAgentByKey("worker")
	if err != nil || a == nil {
		return // When a fresh database has no agent rows yet, seedPrompts seeds the latest default directly and this migration is not needed
	}
	tmpl := agent.BuiltinPromptSeeds()["worker"]
	if tmpl == "" {
		return
	}
	// On a fresh database seedPrompts has already seeded the latest default -> the current version already equals the code default and there is no need to append a duplicate version.
	if cur, err := s.m.pg.CurrentPrompt(a.ID); err == nil && cur == tmpl {
		return
	}
	if _, err := s.m.pg.ResetPromptToDefault(a.ID, tmpl); err != nil {
		log.Printf("[prompts] failed to refresh the worker prompt to the new default: %v", err)
		return
	}
	log.Printf("[prompts] appended a new default version of the worker prompt (the context lookup section reduced to list_assets/list_findings, list_facts/node_detail/asset_neighbors removed, one-off)")
}

// reporterToolCallMessage must unconditionally require reading get_finding_traffic
// once before writing a report.
// The tool is read-only and "independent of the capture switch", so the manually bound
// evidence can be read whether the automatic binding is on or not. If this read were
// conditional on "only read when the automatic binding is enabled", the reporter would
// not send evidence_version under the default configuration where it is off,
// SetFindingReportVersionByNodeID would then write -1 following the legacy semantics,
// and the finding detail and the Markdown export would permanently show "the evidence
// has changed, the report needs an update" with no way in the UI to clear it.
const reporterToolCallMessage = "A finding has just been registered by report_finding. Read the finding_id (the id of the standalone finding record) and the finding_node_id (the exploration node id) from the returned JSON, " +
	"then read the current evidence list and its version with get_finding_traffic(finding_id) (an empty list is normal, write the report as usual); " +
	"if the run instructions enable the automatic binding, verify and link the traffic of this finding before reading. Use the finding_node_id for the node details. " +
	"Finally save it with update_finding_report(finding_id=finding_node_id, report, evidence_version=the version actually read), " +
	"evidence_version is mandatory, otherwise the report is permanently marked as pending an update. Do not mix up the two kinds of id."

// The legacy trigger message (0.3.8 and earlier). Only the records that still match it
// word for word are overwritten by the migration; the ones a user changed are kept.
const reporterToolCallMessageV1 = "A finding has just been registered by report_finding. Take the finding_id " +
	"(the number in the tool result \"finding recorded: <id>\") and the task id from the trigger context, " +
	"write the detailed report of that finding according to your responsibility, " +
	"and finally save it with update_finding_report(finding_id, report)."

// upgradeReporterTriggerMessage refreshes the reporter trigger message of an old
// database that still holds the default wording.
// seedReporterAgent is guarded by reporter_agent_seed_v1 and only writes the trigger
// when a new agent is created, so a database that was upgraded never receives the new
// wording - the tool schema was completed with evidence_version by
// seedFindingTrafficTools, but nothing tells the reporter to use it. One-off, and it
// only overwrites the wording that was not changed.
func (s *Server) upgradeReporterTriggerMessage() {
	const flag = "reporter_trigger_evidence_version_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once
	triggers, err := s.m.pg.ListTriggersFor("reporter")
	if err != nil {
		log.Printf("[reporter] failed to read the trigger: %v", err)
		return
	}
	for _, t := range triggers {
		if !t.OnToolCall || t.ToolCallMessage != reporterToolCallMessageV1 {
			continue // The user changed it or it is not a finding trigger, leave it alone.
		}
		t.ToolCallMessage = reporterToolCallMessage
		if err := s.m.pg.UpdateTrigger(t); err != nil {
			log.Printf("[reporter] failed to upgrade the trigger message: %v", err)
			return
		}
		log.Printf("[reporter] upgraded the trigger message to read and send back evidence_version")
	}
}

// seedReporterAgent preinstalls a "Report authoring" custom agent (builtin=false, it can
// be edited or deleted in the UI):
// it binds update_finding_report + the task query tools and attaches a "fires as soon as
// report_finding is called" trigger - every registered finding wakes it up to write the
// detailed report. One-off (guarded by a settings flag): once the user deleted it, it is
// not created again.
// Dependency: the orchestration tools were already put into the database by SeedTool
// above this function, so the binding works.
func (s *Server) seedReporterAgent() {
	const flag = "reporter_agent_seed_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	defer func() { _ = s.m.pg.SetSetting(flag, "true") }() // Try once, regardless of the outcome

	if exist, _ := s.m.pg.GetAgentByKey("reporter"); exist != nil {
		return // The key is already taken (the user created it by hand) - do not overwrite it
	}
	a, err := s.m.pg.CreateAgent("reporter", "Report authoring",
		"Authoring the detailed report of a finding: it is triggered automatically when a finding is discovered, looks up the evidence and the execution trace, and then writes and writes back a Markdown report.")
	if err != nil {
		log.Printf("[reporter] failed to create the agent: %v", err)
		return
	}
	if err := s.m.pg.SeedPromptIfEmpty(a.ID, agent.ReporterDefaultPrompt); err != nil {
		log.Printf("[reporter] failed to seed the prompt: %v", err)
	}
	// The trigger run strategy: parallel + none - one report per finding, several
	// findings run concurrently and each writes its own.
	// merge has to be none: otherwise (the default all) a wave of findings would be
	// merged into a single run and the parallelism would be pointless.
	// maxParallel=5: at most 5 report sessions at a time, to avoid a burst of LLM calls.
	if err := s.m.pg.SetAgentTriggerBehavior("reporter", "parallel", "none", 5); err != nil {
		log.Printf("[reporter] failed to set the trigger run strategy: %v", err)
	}
	// Bind the tools it needs: write the report + read the evidence/the execution trace/the situation.
	if err := s.m.pg.AddAgentToToolBinding("reporter", []string{
		"update_finding_report", "get_task_node_detail", "list_task_findings",
		"get_task_worker_trace", "list_task_worker_traces", "search_task_worker_traces",
		"get_task_graph",
	}); err != nil {
		log.Printf("[reporter] failed to bind the tools: %v", err)
	}
	// The trigger: it fires as soon as report_finding is called (the tool result
	// "finding recorded: <id>" carries the finding_id, and the task id is in the trigger
	// message as well).
	if _, err := s.m.pg.CreateTrigger(&db.AgentTrigger{
		AgentKey:        "reporter",
		Enabled:         true,
		OnToolCall:      true,
		ToolNames:       []string{"report_finding"},
		ToolCallMessage: reporterToolCallMessage,
	}); err != nil {
		log.Printf("[reporter] failed to create the trigger: %v", err)
	}
	log.Printf("[reporter] preinstalled the \"Report authoring\" agent and the finding trigger")
}

// seedAutoReportFindingBinding adds "auto" to report_finding's binding ONCE so
// conversation-context agents can call it without requiring an intent_id.
func (s *Server) seedAutoReportFindingBinding() {
	const flag = "auto_report_finding_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("auto", []string{"report_finding"}); err != nil {
		log.Printf("[auto] failed to bind report_finding by default: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedPlannerDefaultBindings adds "planner" to report_finding's binding ONCE
// (guarded by a settings flag), so existing DBs — whose report_finding row was
// seeded as worker-only — also let the planner record findings. Fresh DBs already
// get it via PlannerTools(); this only backfills without overriding a user unbind.
func (s *Server) seedPlannerDefaultBindings() {
	const flag = "planner_report_finding_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("planner", []string{"report_finding"}); err != nil {
		log.Printf("[planner] failed to bind report_finding by default: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedPlannerListAssetsBinding adds "planner" to list_assets's binding ONCE
// (guarded by a settings flag), so existing DBs — whose list_assets row was seeded
// as auto/pentest-only — also let the planner query the asset store by DSL. Fresh
// DBs already get it via PlannerTools(); this only backfills without overriding a
// user unbind.
func (s *Server) seedPlannerListAssetsBinding() {
	const flag = "planner_list_assets_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("planner", []string{"list_assets"}); err != nil {
		log.Printf("[planner] failed to bind list_assets by default: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedCompanyScopeRebind changes add_company_scope's default binding ONCE on
// existing DBs (guarded by a settings flag): the tool moves off worker and onto
// planner — defining a company's asset scope is a planning/main/auto concern, not
// something a worker does mid-exploration. Fresh DBs already get planner via
// PlannerTools() and lack worker via WorkerTools(); this only backfills old rows.
// One-shot + flag-guarded so a user who later re-binds worker isn't overridden.
func (s *Server) seedCompanyScopeRebind() {
	const flag = "company_scope_rebind_v1" // Switch the default binding from the worker to the planner
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("planner", []string{"add_company_scope"}); err != nil {
		log.Printf("[planner] failed to bind add_company_scope by default: %v", err)
		return
	}
	if err := s.m.pg.RemoveAgentFromTool("worker", "add_company_scope"); err != nil {
		log.Printf("[worker] failed to unbind add_company_scope: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedWorkerReadToolsUnbind strips the read-context tools off worker's default
// binding ONCE on existing DBs (guarded by a settings flag): a worker executes one
// intent and writes back — reading facts/companies and listing all workers' traces is
// a planning/main concern, not the executor's. Fresh DBs already lack these via
// WorkerTools(); this only backfills old rows without overriding a user who
// deliberately re-binds worker. Each RemoveAgentFromTool is per-tool +
// membership-guarded, so planner/mainagent bindings of the same tool are untouched.
//
// NOTE: search_all_worker_traces / get_worker_trace / node_detail are intentionally NOT
// unbound — worker owns them for cross-work look-back + node drill-down (see WorkerTools).
// They used to be in this list back when worker lacked them; seedWorkerReadbackRebind
// repairs DBs whose old run stripped them.
func (s *Server) seedWorkerReadToolsUnbind() {
	const flag = "worker_readtools_unbind_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	for _, k := range []string{
		"list_facts", "list_companies", "list_worker_traces",
	} {
		if err := s.m.pg.RemoveAgentFromTool("worker", k); err != nil {
			log.Printf("[worker] failed to unbind %s from the worker: %v", k, err)
			return // On an error the flag is not stored, the next start retries
		}
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedWorkerReadbackRebind re-binds the cross-work look-back / drill-down tools onto
// worker ONCE (guarded by a settings flag): an earlier seedWorkerReadToolsUnbind wrongly
// stripped search_all_worker_traces / get_worker_trace / node_detail from worker after
// they had been added to WorkerTools(), so any DB that ran that migration lost them.
// Fresh DBs already have them via WorkerTools() and this is a harmless no-op there.
// One-shot + flag-guarded so a user who later deliberately unbinds them isn't overridden.
func (s *Server) seedWorkerReadbackRebind() {
	const flag = "worker_readback_rebind_v2" // v2: add node_detail
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("worker", []string{
		"search_all_worker_traces", "get_worker_trace", "node_detail",
	}); err != nil {
		log.Printf("[worker] failed to bind the readback/detail tools again: %v", err)
		return // On an error the flag is not stored, the next start retries
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedAutoDefaultBindings adds "auto" to the task-op + platform tools' bindings
// ONCE (guarded by a settings flag), so existing DBs whose tool rows were seeded
// before Auto existed still give Auto its default toolset — without re-adding it
// after a user deliberately unbinds.
func (s *Server) seedAutoDefaultBindings() {
	const flag = "auto_default_bindings_v4" // v4: add the read_task_file tool that reads the artifacts of another container
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	keys := make([]string, 0, len(platformToolKeys)+13)
	for _, t := range s.orchestrationTools() {
		keys = append(keys, t.Name())
	}
	keys = append(keys, platformToolKeys...)
	// Asset tools: Auto, which operates the platform, often has to look at or register
	// assets and manage the company scope.
	keys = append(keys, "insert_assets", "add_company_scope", "list_assets")
	if err := s.m.pg.AddAgentToToolBinding("auto", keys); err != nil {
		log.Printf("[auto] failed to bind by default: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}

// seedTaskReopenBindings adds the task reopen/steering orchestration tools to
// existing DBs ONCE (guarded by a settings flag), without re-adding unrelated
// tools a user may have deliberately unbound.
func (s *Server) seedTaskReopenBindings() {
	const flag = "task_reopen_bindings_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("auto", []string{"resume_task", "set_task_goals", "add_task_intent"}); err != nil {
		log.Printf("[auto] failed to bind the task reopen/steering tools by default: %v", err)
		return
	}
	if err := s.m.pg.AddAgentToToolBinding("mainagent", []string{"resume_task"}); err != nil {
		log.Printf("[mainagent] failed to bind resume_task by default: %v", err)
		return
	}
	_ = s.m.pg.SetSetting(flag, "true")
}
