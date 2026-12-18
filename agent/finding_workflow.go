package agent

import (
	"encoding/json"
	"fmt"

	"github.com/Autumn-27/artex-insbhrs/db"
	actool "github.com/Autumn-27/norma/tool"
)

const findingIDGuidance = "\n\n**Finding id convention**: finding_id is the id of the standalone vulnerability record; finding_node_id is the id of the exploration node. The id of list_findings / list_task_findings / node_detail / get_task_node_detail stays the exploration node id; read the standalone id from the finding_id of the same return value. get_finding_traffic / bind_finding_traffic use the standalone finding_id. The finding_id parameter of the old update_finding_report still takes the finding_node_id. Do not use the number on the first line of report_finding for the evidence tools, and do not guess other numbers when you hit an id error."

// The server supplies the persisted setting. A missing setting/host is off.
// Consulted at assembly and again on writes so an already-running session
// cannot keep binding after the user switches the feature off.
var FindingTrafficBindingEnabled func() bool

func findingTrafficBindingEnabled() bool {
	return FindingTrafficBindingEnabled != nil && FindingTrafficBindingEnabled()
}

// Applied after ToolResolve: user descriptions and prompts remain intact, while
// all actual reporters (including Planner and custom chat agents) see the same
// API contract. Disabled/unbound tools are never reintroduced here.
func findingWorkflowTools(agentKey string, tools []actool.CoreTool) ([]actool.CoreTool, string) {
	if !findingTrafficBindingEnabled() {
		out := make([]actool.CoreTool, 0, len(tools))
		for _, tool := range tools {
			if tool.Name() == "bind_finding_traffic" {
				continue
			}
			if agentKey == "reporter" && (tool.Name() == "traffic_search" || tool.Name() == "traffic_get" || tool.Name() == "traffic_blob") {
				continue
			}
			switch tool.Name() {
			case "report_finding", "add_hint", "add_task_hint":
				// Work on a copy: toggling back on must restore the original schema.
				raw, _ := json.Marshal(tool.InputSchema())
				var schema map[string]any
				if json.Unmarshal(raw, &schema) == nil {
					stripTrafficParameters(schema)
					tool = DecorateTool(tool, tool.Description(), schema)
				}
			}
			out = append(out, tool)
		}
		return out, ""
	}
	out := append([]actool.CoreTool(nil), tools...)
	has := map[string]bool{}
	for i, tool := range out {
		has[tool.Name()] = true
		note := ""
		switch tool.Name() {
		case "report_finding":
			note = "\nBy default the report Agent verifies and binds the traffic before it writes the report. The reporter keeps the verification commands, the key outputs, the already known real traffic ids and their purpose in the evidence, so that the report Agent can verify them against the execution trace; there is no need to look up extra packets for the binding. An explicit immediate binding is still supported: traffic_refs or evidence_hint_id can submit the verified references, the latter reads the structured references of the hint designated by this task; if either of them is invalid, the whole report of this run fails. The TCP/no-packet cases do not need these optional parameters. The returned finding_id and finding_node_id denote the standalone record and the exploration node respectively."
		case "add_hint", "add_task_hint":
			note = "\nWhen you hand over a confirmed vulnerability, keep the ids of the verified traffic, their purpose, their description and their order in the traffic_refs of the matching hint (a single one goes at the top level, a batch goes into the matching hints element), and state in the text which specific vulnerability it proves. The caller must not hand over only the text and drop the existing traffic references. Unverified candidates must not be passed on as evidence."
		case "get_finding_traffic", "bind_finding_traffic", "list_findings", "list_task_findings", "node_detail", "get_task_node_detail", "update_finding_report":
			note = findingIDGuidance
		}
		if note != "" {
			out[i] = DecorateTool(tool, tool.Description()+note, tool.InputSchema())
		}
	}
	guidance := ""
	if has["report_finding"] || has["add_task_hint"] || has["add_hint"] {
		guidance = "\n\n**Traffic evidence handover (optional)**: the automatic binding is by default done by the report Agent after the vulnerability was stored and before the report is written. The reporter should keep the verification commands, the key outputs, the already known real traffic ids and their purpose in the evidence, together with the intent_id of the task, so that the report Agent can trace them; there is no need to look up extra packets for the binding. When Auto / Planner reports on behalf of somebody else, do not drop the references that the executor already has. add_hint / add_task_hint can hand the traffic over with traffic_refs; an explicit immediate binding is still compatible with the traffic_refs / evidence_hint_id of report_finding. For TCP or when there is no packet, register it normally, do not guess the ids and do not probe again just to fill in a packet."
		if has["add_task_hint"] && !has["add_hint"] {
			guidance += "\nWhen the platform chat has no task context, do not call report_finding directly; hand it over to the matching existing task with add_task_hint, let the agent of the task register it and check the result with list_task_findings."
		}
		if has["prove_goal"] || has["goal_met"] {
			guidance += "\nBefore you decide that the goal is met, first complete the report/handover of the evidence that this run already has. Do not end the task or cancel the Workers merely because the textual vulnerability was registered while the evidence handover is not finished; a case without packets does not require you to wait or to capture them forcibly."
		}
	}
	if has["update_finding_report"] && has["bind_finding_traffic"] && has["get_finding_traffic"] {
		guidance += "\n\n**Automatic traffic binding before the report (enabled)**: you are responsible for verifying and binding the traffic of the vulnerability that was triggered by this run, and only then for writing the report. First get the explicit finding_id and finding_node_id from the JSON returned by report_finding or from get_task_node_detail / list_task_findings. Read the details of the vulnerability, the execution trace of the matching intent and the list of the existing evidence, and prefer the real ids that the reporter handed over. When this verification is over HTTP and the traffic tools are available, use traffic_search to filter the candidates and then use traffic_get to verify one by one that the request/response really supports the vulnerability; the domain and the time are only used for filtering and do not prove the ownership. Link the confirmed evidence in the reproduction order with bind_finding_traffic(finding_id, traffic_refs), choose baseline / proof / verification / supporting and explain the purpose. You may only work on the vulnerability of this run, you must not create the vulnerability again or probe the target again. After a successful binding, call get_finding_traffic again to get the latest version, read the body you need and pass the version you actually read as evidence_version to update_finding_report (its finding_id parameter still takes the finding_node_id). An existing binding does not have to be appended again. For TCP, when nothing was captured, when a tool is unavailable or when there is no exact match, skip the automatic binding, write the report normally from the textual/command evidence and explain the reason; never guess in order to complete the traffic. Do not claim a success when the binding failed; keep the existing evidence and explain in the report why nothing was bound."
	}
	if guidance != "" || has["get_finding_traffic"] || has["update_finding_report"] {
		guidance += "\n\n**Traffic id convention**: the traffic id that the traffic page displays/copies is exactly the id returned by traffic_search, and it is also the original string used by traffic_get(id) and by traffic_refs[].traffic_id. It is not the row number of the list and it does not change with the pagination, the sorting or the filters. When the user hands over a complete id, read and verify it directly with traffic_get first; do not rewrite, shorten or guess an id, and keep the complete id in the report when it cites the traffic evidence so that it can be looked up on the traffic page." + findingIDGuidance
	}
	return out, guidance
}

func stripTrafficParameters(schema map[string]any) {
	props, _ := schema["properties"].(map[string]any)
	delete(props, "traffic_refs")
	delete(props, "evidence_hint_id")
	if required, ok := schema["required"].([]any); ok {
		kept := required[:0]
		for _, key := range required {
			if key != "traffic_refs" && key != "evidence_hint_id" {
				kept = append(kept, key)
			}
		}
		schema["required"] = kept
	}
	if hints, ok := props["hints"].(map[string]any); ok {
		if items, ok := hints["items"].(map[string]any); ok {
			stripTrafficParameters(items)
		}
	}
}

// HintTrafficSchema is shared by the task-local and cross-task hint tools.
func HintTrafficSchema() map[string]any {
	return map[string]any{"type": "array", "description": "Optional: the references of the verified traffic that corresponds to the specific vulnerability of this hint, keep the order; after the handover report_finding can carry these references with evidence_hint_id.", "items": obj(map[string]any{"traffic_id": str("the real traffic id"), "role": str("baseline / proof / verification / supporting"), "note": str("what conclusion this traffic supports")}, "traffic_id")}
}

func (t *ToolSet) findingRefsFromHint(hintID int64, explicit []db.TrafficRef) ([]db.TrafficRef, error) {
	if hintID <= 0 {
		return db.NormalizeTrafficRefs(explicit)
	}
	n, err := t.ts.GetNode(hintID) // local store only: inherited hints cannot supply evidence
	if err != nil {
		return nil, err
	}
	if n == nil || n.Kind != db.KindHint {
		return nil, fmt.Errorf("evidence_hint_id=%d must be a hint node of this task (an inherited hint cannot be used for the binding directly)", hintID)
	}
	var payload struct {
		Refs []db.TrafficRef `json:"traffic_refs"`
	}
	if err := json.Unmarshal(n.Payload, &payload); err != nil {
		return nil, err
	}
	return db.NormalizeTrafficRefs(append(append([]db.TrafficRef{}, explicit...), payload.Refs...))
}
