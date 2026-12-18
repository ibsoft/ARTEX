package agent

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/Autumn-27/artex-insbhrs/db"
	actool "github.com/Autumn-27/norma/tool"
)

// Missing host/setting means off. Rechecked on every write for running sessions.
var IntelligenceEnabled func() bool
var IntelligenceRecord func(context.Context, int64, int64, string, db.IntelligenceInput) (int64, error)
var CredentialRecorded func()

func intelligenceEnabled() bool { return IntelligenceEnabled != nil && IntelligenceEnabled() }
func intelligenceSchema() map[string]any {
	return obj(map[string]any{
		"kind":       map[string]any{"type": "string", "enum": []string{"credential", "lead", "sensitive_data"}},
		"title":      str("a short title; it must not contain the raw password, token or sensitive data"),
		"content":    str("the information that was actually obtained. Store credentials as a JSON string with the account/password/token etc.; for sensitive data store only a few samples, the amount and the file location, never paste the whole database"),
		"evidence":   str("the real source: the command/request/response/file location and the key observation; do not fabricate"),
		"confidence": map[string]any{"type": "string", "enum": []string{"observed", "inferred"}},
		"status":     str("credential unverified/verified/invalid; lead pending/in_progress/dismissed/converted; sensitive data suspected/confirmed/dismissed. When omitted it defaults to the conservative value; verified requires evidence of a real successful authentication"),
		"asset_ids":  map[string]any{"type": "array", "items": map[string]any{"type": "integer"}},
	}, "kind", "title", "content", "evidence", "confidence")
}
func (t *ToolSet) saveIntelligence(ctx context.Context, nodeID int64, in db.IntelligenceInput) (int64, error) {
	if !intelligenceEnabled() || IntelligenceRecord == nil {
		return 0, fmt.Errorf("automatic task intelligence recording is disabled")
	}
	taskID := t.taskID
	if taskID <= 0 {
		taskID = RunInfoFrom(ctx).TaskID
	}
	if taskID <= 0 {
		return 0, fmt.Errorf("task intelligence requires the current task context")
	}
	if nodeID <= 0 {
		nodeID = t.ownerNode
	}
	if nodeID <= 0 {
		nodeID = RunInfoFrom(ctx).IntentID
	}
	id, err := IntelligenceRecord(ctx, taskID, nodeID, t.worker, in)
	if err == nil {
		t.writes.Intelligence++
	}
	return id, err
}
func (t *ToolSet) recordIntelligence() actool.CoreTool {
	return writeTool("record_intelligence", "Record the credentials, important leads or sensitive data that the current task actually obtained. The task and the execution source are bound by the system; discovering a credential does not mean it was verified successfully. A repeated record is deduplicated. insert_assets.auth already registers credentials automatically, there is no need to call this tool again.", intelligenceSchema(), func(ctx context.Context, raw json.RawMessage) (actool.Result, error) {
		var in db.IntelligenceInput
		if err := json.Unmarshal(raw, &in); err != nil {
			return actool.Errorf("invalid intelligence arguments"), nil
		}
		id, err := t.saveIntelligence(ctx, 0, in)
		if err != nil {
			return actool.Errorf(err.Error()), nil
		}
		return actool.Text(fmt.Sprintf("intelligence recorded: %d", id)), nil
	})
}
func intelligenceWorkflow(ctx context.Context, tools []actool.CoreTool) ([]actool.CoreTool, string) {
	enabled := intelligenceEnabled() && RunInfoFrom(ctx).TaskID > 0
	out := make([]actool.CoreTool, 0, len(tools))
	hasRecord := false
	hasFact := false
	for _, tool := range tools {
		if tool.Name() == "record_intelligence" {
			if !enabled {
				continue
			}
			hasRecord = true
		}
		if tool.Name() == "record_fact" {
			raw, _ := json.Marshal(tool.InputSchema())
			var schema map[string]any
			if json.Unmarshal(raw, &schema) == nil {
				props, _ := schema["properties"].(map[string]any)
				if props != nil {
					delete(props, "intelligence")
					if enabled {
						props["intelligence"] = map[string]any{"type": "array", "maxItems": 20, "description": "write the intelligence back together with the fact; the fields are the same as for record_intelligence, so there is no need to call that tool separately", "items": intelligenceSchema()}
						hasFact = true
					}
				}
				tool = DecorateTool(tool, tool.Description(), schema)
			}
		}
		out = append(out, tool)
	}
	guide := ""
	if enabled && (hasRecord || hasFact) {
		guide = "\n\n**Task intelligence recording is enabled**: as soon as you find a credential, a lead worth following or real sensitive data, write it back in the structured form immediately, do not wait for the user to ask; check for omissions before you finish. record_fact can carry an intelligence array along with the facts (it is supported for a single fact and for the elements of a batch of facts); use record_intelligence for a standalone record (if it is available). insert_assets.auth is registered automatically by the backend, do not call it again. Record only new and valuable information; an ordinary fingerprint or port state still belongs to a plain fact. The title must not contain the raw secret; the body carries the actual content and the source. A credential is unverified by default and only becomes verified after a real successful authentication; an inference must be inferred; for sensitive data write the type, the amount, a few samples and the file location, never paste the whole database."
	}
	return out, guide
}
