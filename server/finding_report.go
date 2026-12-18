package server

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/Autumn-27/artex-insbhrs/db"
)

// generateFindingReport requeues the existing reporter workflow for a finding.
// This is intentionally separate from report_finding: a restart can leave a
// finding persisted while the one-shot trigger conversation is gone.
func (s *Server) generateFindingReport(w http.ResponseWriter, r *http.Request) {
	id, ok := pathInt(r, "id")
	if !ok || id <= 0 {
		writeErr(w, http.StatusBadRequest, "bad finding id")
		return
	}
	f, err := s.m.pg.GetFinding(id)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	if f == nil {
		writeErr(w, http.StatusNotFound, "finding not found")
		return
	}
	if f.NodeID == nil || *f.NodeID <= 0 {
		writeErr(w, http.StatusConflict, "the finding has no usable exploration node, so reproduction steps cannot be generated")
		return
	}
	reporter, err := s.m.pg.GetAgentByKey("reporter")
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	if reporter == nil || !reporter.Enabled {
		writeErr(w, http.StatusConflict, "the reporting agent is disabled; enable reporter in agent management")
		return
	}
	if s.resolveChatAgent(&db.Conversation{AgentKey: reporter.Key}) == nil {
		writeErr(w, http.StatusServiceUnavailable, s.chatUnavailableReason())
		return
	}
	if s.ctx.Err() != nil {
		writeErr(w, http.StatusServiceUnavailable, "the service is shutting down")
		return
	}

	var taskID int64
	var taskDesc, taskGoal string
	if f.TaskID != nil {
		taskID = *f.TaskID
		if task := s.m.ResolveTask(strconv.FormatInt(taskID, 10)); task != nil {
			taskDesc, taskGoal = task.Description, task.Goal
		}
	}
	message := manualFindingReportMessage(f, taskID)
	conversation, err := s.m.pg.CreateConversation("reporter", fmt.Sprintf("Finding report · finding#%d", f.ID), nil)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "failed to create the report conversation: "+err.Error())
		return
	}
	if err := s.m.pg.SetFindingReportConversationID(f.ID, conversation.ID); err != nil {
		writeErr(w, http.StatusInternalServerError, "failed to link the report conversation: "+err.Error())
		return
	}
	s.StartTriggeredRunWithConversation(
		"reporter",
		fmt.Sprintf("Manual step and report generation · finding#%d", f.ID),
		message,
		taskID,
		false,
		taskDesc,
		taskGoal, conversation.ID,
	)
	writeJSON(w, http.StatusAccepted, map[string]any{
		"queued":          true,
		"agent_key":       "reporter",
		"finding_id":      f.ID,
		"finding_node_id": *f.NodeID,
		"conversation_id": conversation.ID,
	})
}

func manualFindingReportMessage(f *db.DBFinding, taskID int64) string {
	var b strings.Builder
	b.WriteString("[Manual regeneration of steps and report] This is an already registered finding; please generate its structured reproduction steps and complete detailed report. Do not create a new finding record, and do not modify or delete the original evidence.\n")
	fmt.Fprintf(&b, "Standalone finding record ID (finding_id)=%d; exploration node ID (finding_node_id)=%d.\n", f.ID, *f.NodeID)
	if taskID > 0 {
		fmt.Fprintf(&b, "Source task ID=%d.\n", taskID)
	}
	b.WriteString("First read the current evidence list and version of get_finding_traffic(finding_id), then read the node details and the task execution log; only use the requests, responses and execution evidence that were actually saved, and never invent steps or data packets.\n")
	b.WriteString("The report must contain \"Overview\", \"Impact and Impact Severity\", \"Affected Scope\", \"Reproduction Steps\", \"Root Cause Analysis\" and \"Remediation Recommendations\", and must spell out the reproduction steps as \"Step 1, Step 2 …\". Data packets may only reference the real traffic already bound to this finding.\n")
	b.WriteString("Finally call update_finding_report: use the exploration node ID for finding_id and the freshly read evidence version for evidence_version; save the report body as Markdown.")
	return b.String()
}
