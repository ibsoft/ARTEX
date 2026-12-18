package agent

import (
	"context"
	actool "github.com/Autumn-27/norma/tool"
)

type findingReviewKey struct{}

// Historical consolidation has a narrower capability set than new reporting.
func WithFindingCaseReview(ctx context.Context) context.Context {
	return context.WithValue(ctx, findingReviewKey{}, true)
}
func isFindingCaseReview(ctx context.Context) bool {
	v, _ := ctx.Value(findingReviewKey{}).(bool)
	return v
}

func historicalFindingCaseTools(tools []actool.CoreTool) []actool.CoreTool {
	allowed := map[string]bool{}
	for _, name := range []string{"search_finding_duplicates", "get_finding_record", "merge_finding_records", "get_finding_case", "update_finding_case_report", "complete_finding_case_review", "get_finding_traffic", "traffic_search", "traffic_get", "traffic_blob", "get_task_node_detail", "list_task_findings", "get_task_graph", "list_task_worker_traces", "get_task_worker_trace", "Read"} {
		allowed[name] = true
	}
	out := make([]actool.CoreTool, 0, len(tools))
	for _, tool := range tools {
		if allowed[tool.Name()] {
			out = append(out, tool)
		}
	}
	return out
}

// This guidance is appended to the runtime prompt, including editable old prompts.
// Never reintroduce unbound tools or recreate a deleted Reporter.
func findingCaseWorkflow(key string, tools []actool.CoreTool) ([]actool.CoreTool, string) {
	if key != "reporter" {
		return tools, ""
	}
	has := map[string]bool{}
	for _, t := range tools {
		has[t.Name()] = true
	}
	if !has["search_finding_duplicates"] || !has["merge_finding_records"] || !has["get_finding_case"] || !has["update_finding_case_report"] {
		return tools, ""
	}
	return tools, `

【Consolidating several reports of the same vulnerability】Keep the independent report of this run and do not overwrite the other original reports. The old guidance that stops as soon as the report is done is extended here: first save the report of this run, then use search_finding_duplicates(finding_id=the id of the standalone record) to page through the candidate summaries of the same task (ordered by score; strong = the same vulnerability class with overlapping assets, check it first; weak = it does not have both the same vulnerability class and overlapping assets, check it against the hit_reasons, it is only a reference), and use get_finding_record to read the evidence as needed. The vulnerability class, the title, the token, the login entry point being similar, or the high/medium/low severity alone is not enough to merge; you must compare the target, the endpoint, the parameter, the privilege boundary, the root cause and the evidence that was actually verified. Only records of the same task may be processed, and the revoked or rejected finding_case_blocks must be respected.
【Decision rules】The AI makes the final judgement and completes the merge itself; it no longer submits a suggestion that waits for a manual choice or a confirmation. You must compare the endpoint/route, the handler or the backend component, the vulnerable parameter, the privilege boundary, the missing check and the evidence that was actually verified: when the evidence is enough to decide that it is the same real defect/root cause, call merge_finding_records(task_id,finding_ids,title,reason) directly to complete the merge; when the evidence shows a different code path/a different defect, or when there is not enough basis to confirm the same root cause, keep it independent (you must not force a merge just because the vulnerability class, the assets, the title, the token or the login entry point look similar). Do not report again, do not delete records and do not probe the target again. When you consolidate the historical records automatically you may only process the records that are in the scope of this run and you must not add records from outside the scope (the members of an existing group may be used as report context).
After a successful merge, or when there is already a case_id, get_finding_case records the actual version, you page through all the members and you use get_finding_record / get_finding_traffic as needed to read the original reports, the PoCs and the saved traffic. A clear root cause does not make the merge wait for the unified report: you must then make the best effort to save the unified report with update_finding_case_report; when this run cannot complete it, the folder shows "the unified report is pending an update" and a later reporter run or a human completes it. When it is saved, the unified report must still contain the sections with content: overview, impact, preconditions, reproduction steps, evidence, PoC, root cause analysis and remediation advice; it must not be cut in half. The rating and the severity_reason must be based on the verified impact and must not simply take the highest severity of the members. Gather the preconditions, the complete execution order, how the inputs and the outputs connect, the runnable complete script and the commands; do not scatter the necessary steps over the original reports. Mark the missing conditions and the unverified steps honestly. When the version conflicts, re-read the material and regenerate the report instead of only swapping the version and retrying. Every member still keeps its own report, its own rating and its own evidence. When a tool is disabled, do not work around the configuration.`
}

const historicalFindingReviewGuidance = `

【Historical consolidation mode, which takes precedence over the old report-writing and the automatic traffic-binding guidance】This time the AI judges and completes the merge of the already existing reports automatically. Even when the original report is empty or pending an update, you only record the missing part; you never call update_finding_report, report_finding or bind_finding_traffic, you do not modify the original title, rating, status, evidence or report, and you do not run Bash, write files or probe the target again.
First read the records that are in the scope of this run one by one with get_finding_record; an existing original report is reused directly as judgement material and is not rewritten. Only look for the same real defect inside the scope of this run and read the existing evidence as needed. When the evidence clearly points at a shared root cause (the same endpoint/route, the same handler or backend component, the same parameter or the same missing check), call merge_finding_records directly to complete the merge; when the structured evidence shows a different code path or there is not enough basis for the root cause, keep it independent (only the type, the assets, the title, the token or the login entry point being similar is not enough to merge). You no longer submit a merge suggestion that waits for a manual choice or a confirmation; the same-task restriction and the revoked or rejected merge blocks must be respected.
The historical mode forbids update_finding_report, report_finding and bind_finding_traffic, forbids modifying the original title, rating, status, evidence or report, and forbids running Bash, writing files or probing the target again. For an existing or a newly created folder, read all the members and make the best effort to write a complete and up-to-date unified report with update_finding_case_report; the merge is not blocked by a temporarily missing report, and when it is not finished the folder shows "the unified report is pending an update" which a later run or a human completes. The unified report is a separate material and does not overwrite the original report. At the end you must call complete_finding_case_review and submit for every finding_id that awaits a decision the verdict (independent or merged only), the reason and the root_cause_evidence, and provide a summary. The root cause evidence must state the concrete checks that are the same or different and the origin of the evidence. You may only announce the completion after the server has accepted it. The historical consolidation may only process the scope of this run and must not add records from outside the scope. When a tool is unavailable or the acceptance fails, report it honestly; you must not merely claim in natural language that it is done.`
