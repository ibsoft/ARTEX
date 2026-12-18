package agent

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/Autumn-27/norma/harness"
)

// runTrace retains the latest tool call so an interrupted run can identify the
// operation that was still in flight.
type runTrace struct {
	startedAt time.Time
	id        string
	name      string
	input     string
	at        time.Time
	pending   bool
}

func (t *runTrace) start(id, name, input string) {
	t.id, t.name, t.input, t.at, t.pending = id, name, input, time.Now(), true
}

func (t *runTrace) done(id string) {
	if id == t.id {
		t.pending = false
	}
}

var reasonHint = map[harness.TerminalReason]string{
	harness.ReasonCompleted:         "the model finished this round normally but left no text summary; the facts and the assets are the ones recorded by this round's tool calls",
	harness.ReasonMaxTurns:          "the step limit (MaxTurns) was reached: the SDK ran the wrap-up and wrote the facts and the assets back; the intent is marked exhausted so the planner can continue with another direction instead of treating it as a failure",
	harness.ReasonTimeout:           "the wall-clock budget of a single run (MaxDuration) was reached: the running tools are interrupted on the spot and the wrap-up runs right there, the identified facts and assets are written back and the intent is marked exhausted",
	harness.ReasonModelError:        "the model or the API call failed (network, authentication, rate limit, provider 5xx, etc.); after the retries are exhausted the intent is marked blocked — a transport-layer failure means this intent was basically not explored; look at its execution trace (get_worker_trace) before deciding to re-dispatch it or to change the approach",
	harness.ReasonBlockingLimit:     "the context length reached the hard limit and the request was blocked before it was sent; narrow down the granularity of the intent or compress the tool output",
	harness.ReasonPromptTooLong:     "the prompt is too long and the context-compaction retries are already exhausted, the run cannot continue",
	harness.ReasonImageError:        "the current model does not support the multimodal content of this round; switch to a model with vision support or avoid tools that return images",
	harness.ReasonStopHookPrevented: "the Stop hook prevented the end of this round and the run could not continue; check whether the task Guard rules are too strict",
	harness.ReasonHookStopped:       "a tool or a hook actively stopped the execution, e.g. an out-of-scope target or a forbidden command; check the interception note of the last tool_result",
	harness.ReasonAbortedStreaming:  "the run was cancelled during the streaming generation of the model output",
	harness.ReasonAbortedTools:      "the run was cancelled during the tool execution",
}

// terminalText renders a terminal event with no final text into a compact summary
// and a Markdown detail block.
func terminalText(ctx context.Context, term *harness.Terminal, tr *runTrace) (string, string) {
	reason := term.Reason
	aborted := reason == harness.ReasonAbortedStreaming || reason == harness.ReasonAbortedTools
	// Prompt may return ctx.Err directly without a terminal event. Preserve the
	// cancellation cause instead of falling back to an empty/unknown terminal reason.
	if reason == "" && ctx.Err() != nil {
		aborted = true
	}

	var sum string
	if aborted {
		_, short, _, ok := AbortReason(ctx)
		if !ok {
			short = "could not obtain the cancellation reason"
		}
		stage := "during the execution"
		switch reason {
		case harness.ReasonAbortedStreaming:
			stage = "the model output stage"
		case harness.ReasonAbortedTools:
			stage = "the tool execution stage"
		}
		sum = "(the run was interrupted: " + short + "; it stopped at " + stage + progressSuffix(term, tr) + ", unfinished)"
	} else if reason == harness.ReasonMaxTurns || reason == harness.ReasonTimeout {
		sum = "(the run budget limit was reached (" + string(reason) + "), the wrap-up wrote the facts back" + progressSuffix(term, tr) + "; there is no text summary this time)"
	} else {
		hint := terminalReasonHint(reason)
		sum = "(no text summary, terminal state " + terminalReasonLabel(reason) + ": " + firstLine(hint, 80) + ")"
	}

	var b strings.Builder
	b.WriteString(sum)
	b.WriteString("\n\n")
	displayReason := terminalReasonLabel(reason)
	fmt.Fprintf(&b, "- **terminal state**: `%s` - %s\n", displayReason, terminalReasonHint(reason))
	if aborted {
		code, _, why, ok := AbortReason(ctx)
		if ok {
			fmt.Fprintf(&b, "- **interruption reason** (`%s`): %s\n", code, why)
		} else {
			b.WriteString("- **interruption reason**: not available; the canceller may not have attached a named reason via context.WithCancelCause\n")
		}
	}
	if term.Err != nil {
		fmt.Fprintf(&b, "- **underlying error**: `%v`\n", term.Err)
	}
	if aborted && strings.TrimSpace(term.Text) != "" {
		b.WriteString("- **partial output generated before the cancellation**:\n\n")
		b.WriteString(term.Text)
		b.WriteString("\n\n")
	}
	if term.Turns > 0 {
		fmt.Fprintf(&b, "- **executed**: %d model turns\n", term.Turns)
	}
	if !tr.startedAt.IsZero() {
		fmt.Fprintf(&b, "- **duration of this run**: %s\n", roundDur(time.Since(tr.startedAt)))
	}
	if u := term.Usage; u.InputTokens+u.OutputTokens+u.CacheReadTokens+u.CacheWriteTokens > 0 {
		fmt.Fprintf(&b, "- **cumulative tokens**: input %d / output %d / cache read %d / cache write %d\n",
			u.InputTokens, u.OutputTokens, u.CacheReadTokens, u.CacheWriteTokens)
	}
	if tr.name == "" {
		b.WriteString("- **tool calls**: this run ended before it issued any tool call\n")
	} else if tr.pending {
		fmt.Fprintf(&b, "- **tool running at the interruption**: `%s` (running for %s, **no result returned**)\n\n  ```json\n  %s\n  ```\n",
			tr.name, roundDur(time.Since(tr.at)), firstLine(tr.input, 300))
	} else {
		fmt.Fprintf(&b, "- **last tool before the interruption**: `%s` (returned normally)\n", tr.name)
	}
	return sum, b.String()
}

func terminalReasonLabel(reason harness.TerminalReason) string {
	if reason == "" {
		return "context_canceled"
	}
	return string(reason)
}

func terminalReasonHint(reason harness.TerminalReason) string {
	if hint := reasonHint[reason]; hint != "" {
		return hint
	}
	if reason == "" {
		return "the run context was cancelled but the layer below did not produce a Terminal event"
	}
	return "unknown terminal state; the harness may have added a new TerminalReason, please extend reasonHint"
}

func progressSuffix(term *harness.Terminal, tr *runTrace) string {
	var parts []string
	if term.Turns > 0 {
		parts = append(parts, fmt.Sprintf("%d turns", term.Turns))
	}
	if !tr.startedAt.IsZero() {
		parts = append(parts, roundDur(time.Since(tr.startedAt)))
	}
	if len(parts) == 0 {
		return ""
	}
	return ", running for " + strings.Join(parts, " / ")
}

func roundDur(d time.Duration) string {
	switch {
	case d < time.Minute:
		return d.Round(100 * time.Millisecond).String()
	case d < time.Hour:
		return d.Round(time.Second).String()
	default:
		return d.Round(time.Minute).String()
	}
}
