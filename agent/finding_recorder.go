package agent

import (
	"context"

	"github.com/Autumn-27/artex-insbhrs/db"
)

// FindingRecorder is injected by the host; agents never synthesize or copy
// evidence bodies themselves. Its implementation owns the atomic write.
type FindingRecorder interface {
	Record(context.Context, db.RecordFindingInput, []db.TrafficRef) (*db.RecordedFinding, error)
}

// Tool-use guidance is appended without replacing the user's editable prompt.
// It does not require capture or claim that unavailable traffic tools exist.
const findingTrafficGuidance = "\n\n**Vulnerability traffic evidence (optional)**: when you call report_finding to register a vulnerability, if you have already reviewed HTTP requests/responses that you confirmed support the conclusion of the vulnerability, you may bind the real IDs with traffic_refs in reproduction order; the domain and the time are only candidate filters and never imply an association. For TCP and other non-HTTP vulnerabilities, when nothing was captured or there is no exact match, omit it or pass [], and keep the other verifiable evidence (command output, logs) in evidence; explain why nothing was bound. Do not guess IDs and do not probe again just to fill in a packet."

func (t *ToolSet) SetFindingRecorder(r FindingRecorder)   { t.findingRecorder = r }
func (w *Worker) SetFindingRecorder(r FindingRecorder)    { w.findingRecorder = r }
func (p *Planner) SetFindingRecorder(r FindingRecorder)   { p.findingRecorder = r }
func (m *MainAgent) SetFindingRecorder(r FindingRecorder) { m.findingRecorder = r }
