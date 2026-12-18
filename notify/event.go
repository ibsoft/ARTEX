package notify

// Snapshot is the contract for the notification_events.snapshot JSONB column.
// The writer is the db-layer transaction that stores a finding; the readers are
// the server-layer delivery engine and the filter matching. It lives in this
// package because it is the payload of the *notification domain*: db only
// serializes it and does not understand the field meanings.
//
// Why the finding fields are stored redundantly instead of being looked up at
// render time: a finding may later be renamed, re-rated or re-statused, while
// the push must reflect the conclusion **as of the moment it happened** — a
// lookup would yield the dangerous "later downgraded to low" misreading.
// Fan-out and rendering therefore avoid joining the findings/tasks/assets
// tables.
type Snapshot struct {
	// Event kind: finding_created / finding_status_changed
	Kind      string  `json:"kind"`
	FindingID int64   `json:"finding_id"`
	TaskID    int64   `json:"task_id"`
	VulnClass string  `json:"vulnclass"`
	Name      string  `json:"name"`
	Severity  string  `json:"severity"`
	Summary   string  `json:"summary"`
	AssetIDs  []int64 `json:"asset_ids"`
	// Only populated when kind=finding_status_changed.
	FromStatus string `json:"from_status,omitempty"`
	ToStatus   string `json:"to_status,omitempty"`
}

// Item is one finding pending delivery, ready for a channel to render.
type Item struct {
	FindingID int64
	Name      string
	VulnClass string
	Severity  string
	Summary   string
	// Assets holds the resolved display names of the assets (e.g. domain/IP).
	// Filled in by the server layer — this package never touches the database
	// and therefore cannot get the names.
	Assets []string
	// DetailURL is the deep link back to the finding; empty means no
	// public_base_url is configured and rendering omits it.
	DetailURL string
	// Status-change events only; when both are set the item renders as
	// "Pending → Fixed".
	FromStatus string
	ToStatus   string
}

// IsStatusChange reports whether the item is a status-change event.
func (i Item) IsStatusChange() bool { return i.FromStatus != "" || i.ToStatus != "" }

// Title returns the display title of the item: the manually named name first,
// falling back to the vulnerability class vulnclass, and to a placeholder when
// both are empty — an empty title is never emitted.
func (i Item) Title() string {
	if i.Name != "" {
		return i.Name
	}
	if i.VulnClass != "" {
		return i.VulnClass
	}
	return "(unnamed finding)"
}

// Message is the full payload of one channel send.
type Message struct {
	// Length 1 for a single push; a whole batch for a digest push.
	// An empty slice is invalid; the caller must guarantee at least one item.
	Items []Item
	// When Batch is true the message is rendered as a digest (different title,
	// plus the time window and the item count).
	Batch bool
	// WindowMinutes is the digest window in minutes; only used for the
	// "last N minutes" wording when Batch is true.
	// It is passed in explicitly by the configuration instead of being
	// computed with time.Since at render time: rendering stays deterministic,
	// which makes it testable.
	WindowMinutes int
	// HomeURL is the platform console address (the global public_base_url);
	// when empty no console entry point is included.
	HomeURL string
}
