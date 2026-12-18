package agent

import (
	"context"
	"errors"
	"fmt"
)

// AbortCause names why an agent run's context was cancelled. Every cancellation
// site should attach one so the activity trace can report the real initiator.
type AbortCause struct {
	Code  string
	Short string
	Text  string
}

func (c *AbortCause) Error() string { return c.Text }

func cause(code, short, text string) *AbortCause {
	return &AbortCause{Code: code, Short: short, Text: text}
}

// Causef builds a cause that includes runtime-specific detail.
func Causef(code, short, format string, args ...any) *AbortCause {
	return &AbortCause{Code: code, Short: short, Text: fmt.Sprintf(format, args...)}
}

var (
	// Task-level execution context.
	AbortPausedBySchedule = cause("paused_by_schedule", "schedule window ended, task paused", "The task will resume in the next schedule window; this run has stopped")
	AbortPausedByProxy    = cause("paused_by_proxy", "global proxy failed, task paused", "The global egress proxy could not connect, so the task is paused; it resumes automatically once the proxy recovers")
	AbortPausedByUser     = cause("paused_by_user", "the user paused the task",
		"The user paused the task through the task control API (POST /api/tasks/{id}/control, action=pause). This Planner/Worker run was cancelled on purpose; in-flight intents go back to frontier(open) and are re-claimed and executed from the start once the task resumes")
	AbortPausedByOrchestrator = cause("paused_by_orchestrator", "the orchestrating Agent paused the task",
		"The orchestrating Agent called the pause_task tool to pause this task. This Planner/Worker run was cancelled on purpose; in-flight intents go back to frontier(open) and are executed again after the resume")
	AbortTaskDeleted = cause("task_deleted", "the task was deleted",
		"The task is being deleted (DELETE /api/tasks/{id}); the deletion barrier has cancelled the task's running Planner, Worker and main Agent; the result of this run will not be used")
	AbortPausedOnReload = cause("paused_on_reload", "the backend restored the task's paused state",
		"On startup the backend restored the task's paused state from the persisted database state. This run was cancelled; normally no Agent is running during the restore phase")
	AbortGoalMet = cause("goal_met", "the planner determined that the task goal was met",
		"The planner determined that the task goal was met and set the task to done, then cancelled the Workers that were still running; those intents are marked stopped rather than failed")
	AbortNoResultStop = cause("no_result_stop", "the no-result wrap-up wait time ran out",
		"The task reached the no-result checkpoint without meeting the vulnerability count and severity requirements, so after the 90-second wrap-up grace period it is hard-cancelled; intents are marked exhausted and the facts and assets already written are kept")
	AbortSettleDrainTimeout = cause("settle_drain_timeout", "the timeout wrap-up wait time ran out",
		"The task reached its timeout and waited for the running Workers to wrap up gracefully, but the 90-second drain grace period was still not enough, so it is hard-cancelled; intents are marked exhausted and the facts and assets already written during the wrap-up phase are kept")

	// Per-work context.
	AbortKilledByPlanner = cause("killed_by_planner", "the planner terminated this intent",
		"The planner called kill_work to terminate this intent, which usually means the direction went off track or is no longer worth continuing; the intent is marked stopped and is not automatically re-claimed")
	AbortWorkPausedByUser = cause("work_paused_by_user", "the user paused this Worker intent",
		"The user paused the running Worker. This call was cancelled and the intent becomes paused; the registered intents, facts, findings and activity records are all kept, and it is executed from the start again after the resume")
	AbortWorkCancelledByUser = cause("work_cancelled_by_user", "the user deleted this Worker intent",
		"The user deleted the running Worker. This call was cancelled; after the Worker exits the write zone, the server applies the deletion mode the user chose — a soft delete only marks the intent deleted and keeps all output, while a hard delete cascades and removes the intent and the downstream nodes supported only by it")
	AbortWorkFinished = cause("work_finished", "the Worker finished normally and released its context",
		"The Worker finished normally and the engine released its context resources in detachWork. This is not a mid-run interruption; if it shows up in an interruption message, a cancellation raced with the wrap-up event")
	AbortPausedRaceGuard = cause("paused_race_guard", "refused to start a new run while the task is paused",
		"While the task is paused, the engine refuses to issue a new execution context, preventing a race between the claim and the pause from letting Workers keep starting; claimed intents go back to frontier")

	// Main Agent and standalone conversation contexts.
	AbortChatStoppedByUser = cause("chat_stopped_by_user", "the user stopped this conversation turn",
		"The user clicked stop, which actively aborts this main Agent or conversation Agent run. The activity records already produced are kept and the next message can be sent")
	AbortChatPausedWithTask = cause("chat_paused_with_task", "the task pause also cancelled the main Agent conversation",
		"When the user paused the task, the running main Agent conversation was cancelled as well. The activity records already produced are kept; the turn is not replayed automatically after the task resumes")
	AbortChatTurnFinished = cause("chat_turn_finished", "the conversation turn finished normally and released its context",
		"The conversation turn finished normally and the server is releasing that turn's context resources. This is not a mid-run interruption; if it shows up in an interruption message, a cancellation raced with the wrap-up event")

	// Process-level and per-run hard backstop.
	AbortShutdown = cause("shutdown", "the backend process is shutting down",
		"The backend process received SIGINT or SIGTERM and is restarting, updating or shutting down. All running Agents are cancelled; leftover running intents are reset to open and executed again after the restart")
	AbortRunHardTimeout = cause("run_hard_timeout", "the per-run hard timeout backstop was triggered",
		"The single run exceeded the soft wall-clock budget plus the extra grace period, which means a model request or a tool did not return for a long time and the normal turn-boundary wrap-up could not run. Please check the last tool call that had not returned before the interruption")
)

// AbortReason resolves the named cause attached to a cancelled run context.
func AbortReason(ctx context.Context) (code, short, text string, ok bool) {
	c := context.Cause(ctx)
	if c == nil {
		return "", "", "", false
	}
	var ac *AbortCause
	if errors.As(c, &ac) {
		return ac.Code, ac.Short, ac.Text, true
	}
	switch {
	case errors.Is(c, context.DeadlineExceeded):
		return "deadline_exceeded", "upstream context reached its deadline",
			"upstream context reached its deadline, but the setter did not attach a named cause via WithTimeoutCause: " + c.Error(), true
	case errors.Is(c, context.Canceled):
		return "canceled_no_cause", "the canceller did not attach a named cause",
			"upstream context was cancelled, but the canceller did not attach a named cause via context.WithCancelCause; please register the cause in agent/cancelcause.go and wire it into that cancellation point", true
	default:
		return "other", firstLine(c.Error(), 80), c.Error(), true
	}
}
