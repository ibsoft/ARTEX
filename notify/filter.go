package notify

import (
	"encoding/json"
	"fmt"
	"slices"
	"strings"
)

// Filter is the contract for the notification_channels.filter JSONB column: the
// filter conditions of one channel instance.
// Every field is optional and an omitted field means "no filtering" — that is
// exactly the fallback semantics for a malformed config, see ParseFilter.
type Filter struct {
	// MinSeverity is the lowest severity accepted (low/medium/high/critical);
	// empty means no threshold.
	MinSeverity string `json:"min_severity"`
	// TaskIDs / AssetIDs as empty arrays mean "unrestricted"; when non-empty
	// the event must intersect with them.
	TaskIDs  []int64 `json:"task_ids"`
	AssetIDs []int64 `json:"asset_ids"`
	// VulnClassInclude being empty accepts everything; when non-empty the
	// vulnclass must hit one of the keywords.
	// VulnClassExclude excludes on any keyword hit (exclusion wins over
	// inclusion).
	// Matching is a case-insensitive substring — safer than a regex: a
	// misconfigured regex cannot silently disable the channel.
	VulnClassInclude []string `json:"vulnclass_include"`
	VulnClassExclude []string `json:"vulnclass_exclude"`
	// OnStatusChange decides whether the channel receives finding status-change
	// events (only meaningful in realtime mode).
	OnStatusChange bool `json:"on_status_change"`
}

// ParseFilter parses a channel filter configuration.
//
// It **never returns an error**. That is a deliberate design choice: a
// malformed filter configuration always degrades to the zero-value Filter
// (= no filtering = everything matches), because for a vulnerability
// notification system **one extra push is far better than silently dropping a
// critical finding**. Turning a parse failure into "do not push" would hand
// the user a channel that looks configured but delivers nothing — the worst
// possible failure mode.
func ParseFilter(raw []byte) Filter {
	var f Filter
	if len(raw) == 0 {
		return f
	}
	// On a parse failure f keeps its zero value, i.e. no filtering.
	_ = json.Unmarshal(raw, &f)
	return f
}

// ValidMinSeverity reports whether s is a legal severity threshold (an empty
// string means no threshold).
func ValidMinSeverity(s string) bool {
	if s == "" {
		return true
	}
	_, ok := severityRank[s]
	return ok
}

// Validate checks the **constrained-value** fields of a filter configuration and
// is called when a channel is saved.
//
// Why it must be caught on write: Match's verdict for an unknown threshold is
// `rank >= 0`, which is always true — in other words, a one-character typo in
// min_severity ("hgih") makes the filter **silently degrade** into "push
// everything". That is consistent with this package's "rather over-push than
// under-push" trade-off (nothing is missed), but the consequence is that the
// user believes they configured tiered delivery while in fact every finding is
// flooded into the group, with no sign whatsoever that they misconfigured
// something. This kind of "silent degradation" is exactly what the entry point
// should reject.
//
// Note that Validate is only used on the **write** path. The read path keeps
// ParseFilter's lenient semantics, so a bad value already present in historic
// data cannot make the whole channel unreadable.
func (f Filter) Validate() error {
	if !ValidMinSeverity(f.MinSeverity) {
		return fmt.Errorf("minimum severity %q is invalid; options: low / medium / high / critical, or leave it empty for no threshold", f.MinSeverity)
	}
	return nil
}

// Match decides whether an event should be delivered to a channel carrying
// this filter.
//
// It **never returns an error**, for the same reason as ParseFilter: any
// internal anomaly is treated as a match.
// Evaluation order: event kind → severity threshold → task/asset scope →
// vulnerability class keywords.
func Match(f Filter, s Snapshot) bool {
	// Status-change events are only received by channels that opted in. It is
	// off by default because most users mean "push" as "a new finding was
	// discovered", not as following every status transition like a log.
	if s.Kind == EventFindingStatusChanged && !f.OnStatusChange {
		return false
	}
	if !AtLeast(s.Severity, f.MinSeverity) {
		return false
	}
	if len(f.TaskIDs) > 0 && !slices.Contains(f.TaskIDs, s.TaskID) {
		return false
	}
	if len(f.AssetIDs) > 0 && !intersectsInt(f.AssetIDs, s.AssetIDs) {
		return false
	}
	// Exclusion wins: hitting any exclude keyword is disqualifying, even when
	// the include list matches as well.
	if len(f.VulnClassExclude) > 0 && containsAnyFold(s.VulnClass, f.VulnClassExclude) {
		return false
	}
	if len(f.VulnClassInclude) > 0 && !containsAnyFold(s.VulnClass, f.VulnClassInclude) {
		return false
	}
	return true
}

func intersectsInt(a, b []int64) bool {
	// A linear scan over small sets is enough: both sides are on the order of
	// the few dozen entries a person ticks by hand, so building a map costs
	// more than it saves.
	for _, v := range b {
		if slices.Contains(a, v) {
			return true
		}
	}
	return false
}

// containsAnyFold reports whether s contains any of the keywords
// (case-insensitively).
func containsAnyFold(s string, keywords []string) bool {
	lower := strings.ToLower(s)
	for _, kw := range keywords {
		kw = strings.ToLower(strings.TrimSpace(kw))
		if kw != "" && strings.Contains(lower, kw) {
			return true
		}
	}
	return false
}
