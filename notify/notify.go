// Package notify implements the IM / email push channel adapters that deliver
// vulnerability findings.
//
// Layering: this package is a **leaf package** and depends only on the standard
// library. It knows neither the database nor the server. Channel configuration
// arrives as map[string]any (the notification_channels.config JSONB column) and
// the payload to push arrives as Message. The benefit of this split: signature
// computation, UTF-8 truncation and filter matching — the parts that really do
// break — can be unit tested without PostgreSQL, and the host only has to
// orchestrate on the server side.
//
// Concurrency contract: Channel implementations must be **stateless**. A single
// Channel instance is reused concurrently by multiple channel configurations
// (even by several bot instances of the same channel), so every credential must
// be passed in through cfg; implementations must never cache a webhook URL or
// similar state in their own fields.
package notify

// Channel kind identifiers. The values double as the legal set of
// notification_channels.kind, validated by a server-side allowlist (same
// rationale as findings.status: no DB CHECK constraint, so new kinds are easy
// to add).
const (
	KindDingTalk = "dingtalk" // DingTalk custom robot
	KindFeishu   = "feishu"   // Feishu (incl. Lark) custom robot
	KindWeCom    = "wecom"    // WeCom group robot
	KindWebhook  = "webhook"  // Generic webhook: custom method/headers/JSON template
	KindTelegram = "telegram" // Telegram Bot API
	KindEmail    = "email"    // SMTP email
)

// Event kinds, mirroring notification_events.kind.
const (
	EventFindingCreated       = "finding_created"
	EventFindingStatusChanged = "finding_status_changed"
)

// InitKind is the fallback kind used when the config's kind is empty.
const InitKind = KindDingTalk

// severityRank maps a severity onto a comparable ordinal. Unknown severities
// rank 0, so any min_severity setting keeps them out — when in doubt we do
// not push, to avoid flooding the channel with false positives.
var severityRank = map[string]int{
	"low":      1,
	"medium":   2,
	"high":     3,
	"critical": 4,
}

// SeverityRank returns the ordinal of a severity; unknown severities rank 0.
func SeverityRank(severity string) int { return severityRank[severity] }

// SeverityLabel returns the emoji-prefixed severity label used in message
// titles and card colors.
// Unknown severities are echoed verbatim; no label is invented.
func SeverityLabel(severity string) string {
	switch severity {
	case "critical":
		return "🔴 Critical"
	case "high":
		return "🟠 High"
	case "medium":
		return "🟡 Medium"
	case "low":
		return "🔵 Low"
	default:
		return severity
	}
}

// StatusLabel renders a disposition status for status-change messages.
func StatusLabel(status string) string {
	switch status {
	case "pending":
		return "Pending"
	case "in_progress":
		return "In Progress"
	case "confirmed":
		return "Confirmed"
	case "resolved":
		return "Resolved"
	case "fixed":
		return "Fixed"
	case "false_positive":
		return "False Positive"
	case "ignored":
		return "Ignored"
	case "duplicate":
		return "Duplicate"
	case "risk_accepted":
		return "Risk Accepted"
	default:
		return status
	}
}

// AtLeast reports whether severity reaches the min threshold. An empty min
// means "no threshold" and always passes.
// Note that an unknown severity ranks 0 and is therefore rejected by any
// non-empty min (see the severityRank comment).
func AtLeast(severity, min string) bool {
	if min == "" {
		return true
	}
	return SeverityRank(severity) >= SeverityRank(min)
}
