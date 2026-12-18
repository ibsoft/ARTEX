package db

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

// This file is the claiming of delivery jobs and their state transitions.
//
// Claiming uses a "lease" rather than a long transaction: the row is set to
// sending and next_attempt_at is pushed into the future as the lease expiry
// time, and only after the transaction is committed is the network delivery
// performed. That way no database lock is held during the delivery — a network
// request can take seconds (the client times out after 15 seconds), and holding
// the row lock that long would bring down every other write on the same
// database.
//
// The price is that a row stays in sending if the process crashes mid
// delivery. This is **self-healing**: once the lease expires next_attempt_at
// falls into the past and the next claiming round picks the same row up again
// (see the state IN ('pending','sending') condition of the claim). The retry
// counter was already incremented at claim time, so a crash cannot cause
// endless retries — once the MaxNotifyAttempts chances are used up the row
// falls into failed and waits for manual handling.

// MaxNotifyAttempts is the maximum number of attempts for one delivery
// (including the first one).
// It is defined here rather than in the delivery engine because it is the
// state machine's own policy; the engine is merely the executor.
const MaxNotifyAttempts = 3

// MaxDigestBatchSize is the maximum number of deliveries merged into a single
// digest batch.
//
// The reason is resources: if one digest cycle picks up tens of thousands of
// findings (entirely possible — a full scan does it), then without an upper
// bound the claim would read every row into memory, render it into one hugely
// long message and then have most of it cut off by the channel's length limit —
// wasting memory and **silently losing** the findings that were cut off. With
// an upper bound the excess stays in the database and becomes the next batch,
// which goes out in the next cycle, so nothing is lost.
//
// The basis for 500: it is the order of magnitude that still has "readable
// content" after being rendered into a message within WeCom's 4096 byte limit;
// a larger value would only move the truncation further along.
const MaxDigestBatchSize = 500

// NotificationDelivery is one delivery job, including the channel
// configuration and the event snapshot needed to render it.
type NotificationDelivery struct {
	ID            int64           `json:"id"`
	EventID       int64           `json:"event_id"`
	ChannelID     int64           `json:"channel_id"`
	State         string          `json:"state"`
	Attempts      int             `json:"attempts"`
	NextAttemptAt time.Time       `json:"next_attempt_at"`
	LastError     string          `json:"last_error"`
	BatchID       *int64          `json:"batch_id,omitempty"`
	CreatedAt     time.Time       `json:"created_at"`
	SentAt        *time.Time      `json:"sent_at,omitempty"`
	Snapshot      json.RawMessage `json:"snapshot,omitempty"`
	// The rendering context loaded together with the row; it is not part of
	// the JSON (the server layer assembles the DTO).
	Channel *NotificationChannel `json:"-"`
	// FindingID/EventKind are carried over from the event so that the history
	// list can jump straight to the finding details.
	FindingID int64  `json:"finding_id,string"`
	EventKind string `json:"event_kind"`
	// ChannelName/ChannelKind are redundant fields used by the list view, which
	// saves the front end a second query.
	ChannelName string `json:"channel_name"`
	ChannelKind string `json:"channel_kind"`
}

const notificationDeliveryCols = `d.id, d.event_id, d.channel_id, d.state, d.attempts, d.next_attempt_at,
       d.last_error, d.batch_id, d.created_at, d.sent_at`

// joinedDeliveryQuery is the unified shape used to read a delivery row:
// delivery + event snapshot + channel configuration.
// Rendering one message needs all three; querying them separately would cost
// three round trips.
const joinedDeliveryQuery = `SELECT ` + notificationDeliveryCols + `,
       e.snapshot, e.kind, e.finding_id,
       c.id, c.name, c.kind, c.enabled, c.config, c.mode, c.filter, c.rate_per_min
FROM notification_deliveries d
JOIN notification_events e ON e.id = d.event_id
JOIN notification_channels c ON c.id = d.channel_id`

func scanNotificationDelivery(sc interface{ Scan(...any) error }) (*NotificationDelivery, error) {
	var (
		dl        NotificationDelivery
		lastErr   sql.NullString
		batchID   sql.NullInt64
		sentAt    sql.NullTime
		snapshot  []byte
		eventKind string
		channel   NotificationChannel
		chEnabled bool
	)
	if err := sc.Scan(&dl.ID, &dl.EventID, &dl.ChannelID, &dl.State, &dl.Attempts, &dl.NextAttemptAt,
		&lastErr, &batchID, &dl.CreatedAt, &sentAt,
		&snapshot, &eventKind, &dl.FindingID,
		&channel.ID, &channel.Name, &channel.Kind, &chEnabled, &channel.Config, &channel.Mode, &channel.Filter, &channel.RatePerMin); err != nil {
		return nil, err
	}
	dl.LastError = lastErr.String
	if batchID.Valid {
		dl.BatchID = &batchID.Int64
	}
	if sentAt.Valid {
		dl.SentAt = &sentAt.Time
	}
	dl.Snapshot = json.RawMessage(snapshot)
	dl.EventKind = eventKind
	dl.ChannelName = channel.Name
	dl.ChannelKind = channel.Kind
	channel.Enabled = &chEnabled
	dl.Channel = &channel
	return &dl, nil
}

// claimQuery describes one claim: first select the candidates with sel and
// lock them, then set them to sending and extend their lease. The lease
// placeholder inside sel is filled in by the caller with $n.
type claimQuery struct {
	sql  string
	args []any
}

// ClaimRealtimeDeliveries claims one batch of due realtime deliveries for a
// channel, at most limit of them.
//
// It deliberately claims per **single channel** instead of "claiming a global
// batch and picking the ones to send": the rate-limit gate in the delivery
// engine is maintained per channel, so the rate limit only avoids burning
// retries if the number of rows claimed matches the number of messages this
// channel may still send in this round. The other way round — claim first,
// discard later — the rows blocked by the rate limit have already counted one
// attempt, so the budget of 3 attempts is burned by pure waiting and the rows
// end up in failed.
//
// The condition includes "sending rows whose lease has expired" — that is
// where the crash self-healing lands. The lease must be significantly larger
// than the worst-case duration of a single delivery (the channel HTTP client
// times out after 15 seconds), otherwise the same row could be delivered by
// two dispatchers at once. Disabled channels are blocked as well: the
// disable operation already marked the existing deliveries as skipped, and
// this adds a second guard so that a disable racing with a claim cannot let
// anything slip through.
func (d *DB) ClaimRealtimeDeliveries(ctx context.Context, channelID int64, limit int, lease time.Duration) ([]*NotificationDelivery, error) {
	if limit <= 0 {
		return nil, nil
	}
	return d.claimDeliveries(ctx, lease, claimQuery{
		sql: `SELECT dd.id FROM notification_deliveries dd
JOIN notification_channels c ON c.id = dd.channel_id
WHERE dd.channel_id = $1 AND dd.state IN ($2,$3) AND dd.next_attempt_at <= now()
  AND c.enabled AND c.mode = $4
ORDER BY dd.next_attempt_at, dd.id
FOR UPDATE OF dd SKIP LOCKED
LIMIT $5`,
		args: []any{channelID, NotifyStatePending, NotifyStateSending, NotifyModeRealtime, limit},
	}, nil)
}

// DigestBatchDue reports whether the channel has already collected a due
// batch: there are pending deliveries and **the oldest one** has reached the
// digest period.
//
// The decision is based on the age of the oldest delivery rather than on the
// wall clock: that way a brand new channel does not immediately emit a
// "digest" with a single entry just because it happens to be aligned to the
// hour, and a batch that has been waiting for a long time does not have to
// wait another cycle for nothing.
//
// It is separate from ClaimDigestBatch because the semantics differ: this
// function only answers "should we send", while the claim takes away **all**
// pending rows of the channel (including those that have not reached the
// required age yet) — otherwise one cycle would be split into several
// messages and the digest would lose its meaning.
func (d *DB) DigestBatchDue(ctx context.Context, channelID int64, minAge time.Duration) (bool, error) {
	var due bool
	err := d.QueryRowContext(ctx, `SELECT EXISTS (
  SELECT 1 FROM notification_deliveries d
  JOIN notification_channels c ON c.id = d.channel_id
  WHERE d.channel_id = $1 AND d.state IN ($2,$3) AND c.enabled
  GROUP BY d.channel_id
  HAVING min(d.created_at) <= now() - make_interval(secs => $4)
)`, channelID, NotifyStatePending, NotifyStateSending, int64(minAge.Seconds())).Scan(&due)
	return due, err
}

// ClaimDigestBatch claims the currently due pending deliveries of a channel as
// one digest batch, at most MaxDigestBatchSize entries per batch.
//
// All deliveries of the same batch share a batch_id; the smallest id of the
// set is used as the batch number (stable, readable, no extra sequence
// needed). On retry COALESCE keeps the original batch number, so that "these N
// entries were sent together" still holds after several retries.
//
// The first N rows are taken in ascending id order rather than at random: the
// oldest delivery goes out first, so a backlog never starves older findings
// behind newer ones.
func (d *DB) ClaimDigestBatch(ctx context.Context, channelID int64, limit int, lease time.Duration) ([]*NotificationDelivery, error) {
	if limit <= 0 {
		return nil, nil
	}
	// limit is the **memory upper bound**; the caller passes
	// MaxDigestBatchSize, and it is clamped once more here so that a caller
	// cannot pass in something larger.
	//
	// The "rate limit allowance" is deliberately not accepted as the batch
	// size: the unit of the rate limit is the number of messages — one batch
	// sends one message and consumes one token, deducted by takeTokens in the
	// server layer — which is a different dimension from "how many findings fit
	// into one batch". This used to pass the per-round request budget in as the
	// batch size to make rate_per_min effective for digests, and as a result a
	// channel with rate=20/min only fitted one finding per batch and the digest
	// degenerated into a realtime push with digest wording. To change the rate
	// limit, change the want of takeTokens; do not touch this.
	if limit > MaxDigestBatchSize {
		limit = MaxDigestBatchSize
	}
	out, err := d.claimDeliveries(ctx, lease, claimQuery{
		sql: `SELECT dd.id FROM notification_deliveries dd
JOIN notification_channels c ON c.id = dd.channel_id
WHERE dd.channel_id = $1 AND dd.state IN ($2,$3) AND dd.next_attempt_at <= now() AND c.enabled
ORDER BY dd.id
FOR UPDATE OF dd SKIP LOCKED
LIMIT $4`,
		args: []any{channelID, NotifyStatePending, NotifyStateSending, limit},
	}, func(tx *sql.Tx, ids []int64) error {
		batchID := ids[0]
		for _, id := range ids {
			if id < batchID {
				batchID = id
			}
		}
		ph, idArgs := placeholders(2, ids)
		_, err := tx.ExecContext(ctx, `UPDATE notification_deliveries SET batch_id = COALESCE(batch_id, $1)
WHERE id IN (`+ph+`)`, append([]any{batchID}, idArgs...)...)
		return err
	})
	return out, err
}

// claimDeliveries performs "select + set to sending and extend the lease +
// read the full rows", all inside one transaction.
// postClaim is an optional extra step (the digest batch uses it to write
// batch_id).
func (d *DB) claimDeliveries(ctx context.Context, lease time.Duration, cq claimQuery, postClaim func(*sql.Tx, []int64) error) ([]*NotificationDelivery, error) {
	tx, err := d.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback() //nolint:errcheck // no-op once committed

	ids, err := selectForClaim(ctx, tx, cq.sql, cq.args...)
	if err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return nil, tx.Commit()
	}
	// Set to sending and push next_attempt_at into the future: that future
	// moment is the lease expiry time, so "the lease has not expired" and "the
	// retry time has not come" share one condition and no new column is needed.
	ph, idArgs := placeholders(3, ids)
	if _, err := tx.ExecContext(ctx, `UPDATE notification_deliveries
SET state=$1, attempts=attempts+1, next_attempt_at=now()+make_interval(secs => $2)
WHERE id IN (`+ph+`)`,
		append([]any{NotifyStateSending, lease.Seconds()}, idArgs...)...); err != nil {
		return nil, err
	}
	if postClaim != nil {
		if err := postClaim(tx, ids); err != nil {
			return nil, err
		}
	}
	out, err := loadDeliveriesTx(ctx, tx, ids)
	if err != nil {
		return nil, err
	}
	return out, tx.Commit()
}

func selectForClaim(ctx context.Context, tx *sql.Tx, query string, args ...any) ([]int64, error) {
	rows, err := tx.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}

func loadDeliveriesTx(ctx context.Context, tx *sql.Tx, ids []int64) ([]*NotificationDelivery, error) {
	ph, args := placeholders(1, ids)
	rows, err := tx.QueryContext(ctx, joinedDeliveryQuery+` WHERE d.id IN (`+ph+`) ORDER BY d.id`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []*NotificationDelivery{}
	for rows.Next() {
		dl, err := scanNotificationDelivery(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, dl)
	}
	return out, rows.Err()
}

// MarkDeliveriesSent marks a batch of deliveries as delivered.
func (d *DB) MarkDeliveriesSent(ctx context.Context, ids []int64) error {
	ph, args := placeholders(2, ids)
	if len(args) == 0 {
		return nil
	}
	_, err := d.ExecContext(ctx, `UPDATE notification_deliveries
SET state=$1, sent_at=now(), last_error='' WHERE id IN (`+ph+`)`, append([]any{NotifyStateSent}, args...)...)
	return err
}

// RescheduleDeliveries pushes a batch of deliveries back to pending and
// postpones their retry time.
//
// Going back to pending instead of introducing a new intermediate state keeps
// "how many chances are left" expressed in exactly one place
// (MaxNotifyAttempts), so that the branches of the state machine do not grow
// with the retry policy.
func (d *DB) RescheduleDeliveries(ctx context.Context, ids []int64, delay time.Duration, errMsg string) error {
	ph, args := placeholders(4, ids)
	if len(args) == 0 {
		return nil
	}
	_, err := d.ExecContext(ctx, `UPDATE notification_deliveries
SET state=$1, next_attempt_at=now()+make_interval(secs => $2), last_error=$3
WHERE id IN (`+ph+`)`,
		append([]any{NotifyStatePending, delay.Seconds(), truncateNotifyError(errMsg)}, args...)...)
	return err
}

// DeferDeliveries pushes a batch of deliveries back to pending, immediately
// claimable again, and **undoes the attempt that was counted at claim time**.
//
// It has exactly one purpose: when a digest message is split into several
// parts because of the channel's length limit, the entries that did not fit
// into this part have to stay for the next batch. That is not a failure, so it
// must not consume the retry budget — attempts was already optimistically
// incremented by 1 at claim time and has to be decremented back here.
// Otherwise a backlog of 500 entries split into 25 parts of 20 would have its
// tail entries judged as failed by MaxNotifyAttempts in the third part, even
// though they never failed.
//
// GREATEST(...,0) covers the case where "someone manually resent a delivery,
// which zeroed attempts, and then it ended up here", so that the counter
// cannot become negative.
func (d *DB) DeferDeliveries(ctx context.Context, ids []int64, reason string) error {
	ph, args := placeholders(3, ids)
	if len(args) == 0 {
		return nil
	}
	_, err := d.ExecContext(ctx, `UPDATE notification_deliveries
SET state=$1, attempts=GREATEST(attempts-1, 0), next_attempt_at=now(), last_error=$2
WHERE id IN (`+ph+`)`,
		append([]any{NotifyStatePending, truncateNotifyError(reason)}, args...)...)
	return err
}

// FailDeliveries marks a batch of deliveries as finally failed, waiting for a
// human to resend them from the delivery history.
func (d *DB) FailDeliveries(ctx context.Context, ids []int64, errMsg string) error {
	// The placeholders start at $3: $1 is state, $2 is last_error.
	ph, args := placeholders(3, ids)
	if len(args) == 0 {
		return nil
	}
	_, err := d.ExecContext(ctx, `UPDATE notification_deliveries SET state=$1, last_error=$2 WHERE id IN (`+ph+`)`,
		append([]any{NotifyStateFailed, truncateNotifyError(errMsg)}, args...)...)
	return err
}

// RetryNotificationDelivery manually resends one delivery: it is reset to
// pending, the retry counter is cleared and it becomes due immediately.
// Clearing the counter is deliberate — a human clicking "resend" means the
// cause of the previous failures has been handled, so limiting it with the old
// counter makes no sense.
func (d *DB) RetryNotificationDelivery(ctx context.Context, id int64) error {
	res, err := d.ExecContext(ctx, `UPDATE notification_deliveries
SET state=$2, attempts=0, next_attempt_at=now(), last_error=''
WHERE id=$1 AND state IN ($3,$4)`, id, NotifyStatePending, NotifyStateFailed, NotifyStateSkipped)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return fmt.Errorf("delivery %d does not exist or its current state does not allow a resend", id)
	}
	return nil
}

// NotificationDeliveryFilter holds the query conditions for the delivery history.
type NotificationDeliveryFilter struct {
	ChannelID int64
	State     string
	EventKind string
}

func (f NotificationDeliveryFilter) where() (string, []any) {
	var conds []string
	var args []any
	if f.ChannelID > 0 {
		args = append(args, f.ChannelID)
		conds = append(conds, fmt.Sprintf("d.channel_id=$%d", len(args)))
	}
	if f.State != "" {
		args = append(args, f.State)
		conds = append(conds, fmt.Sprintf("d.state=$%d", len(args)))
	}
	if f.EventKind != "" {
		args = append(args, f.EventKind)
		conds = append(conds, fmt.Sprintf("e.kind=$%d", len(args)))
	}
	if len(conds) == 0 {
		return "", nil
	}
	return " WHERE " + strings.Join(conds, " AND "), args
}

// ListNotificationDeliveries returns the delivery history page by page, newest first.
func (d *DB) ListNotificationDeliveries(ctx context.Context, f NotificationDeliveryFilter, page, pageSize int) ([]*NotificationDelivery, int, error) {
	if page < 1 {
		page = 1
	}
	if pageSize <= 0 || pageSize > 200 {
		pageSize = 50
	}
	where, args := f.where()

	var total int
	if err := d.QueryRowContext(ctx, `SELECT count(*) FROM notification_deliveries d
JOIN notification_events e ON e.id = d.event_id`+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	q := fmt.Sprintf("%s%s ORDER BY d.id DESC LIMIT $%d OFFSET $%d",
		joinedDeliveryQuery, where, len(args)+1, len(args)+2)
	rows, err := d.QueryContext(ctx, q, append(args, pageSize, (page-1)*pageSize)...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	out := []*NotificationDelivery{}
	for rows.Next() {
		dl, err := scanNotificationDelivery(rows)
		if err != nil {
			return nil, 0, err
		}
		out = append(out, dl)
	}
	return out, total, rows.Err()
}

// truncateNotifyError truncates the error message to a length the column
// accepts. The response body a channel returns can be very long (especially a
// generic webhook pointed at a self-hosted service), and not truncating it
// would bloat the payload of the history list.
func truncateNotifyError(msg string) string {
	const max = 500
	if len(msg) <= max {
		return msg
	}
	// Back off to a character boundary so that no half UTF-8 character is left
	// behind for the front end to render as mojibake.
	cut := max
	for cut > 0 && !isUTF8Start(msg[cut]) {
		cut--
	}
	return msg[:cut] + "…"
}

func isUTF8Start(b byte) bool { return b&0xC0 != 0x80 }

// placeholders generates the $n placeholder string starting at start and the
// matching arguments, for use in IN (...).
// For example start=3, ids=[7,8] → "$3,$4", [7,8].
func placeholders(start int, ids []int64) (string, []any) {
	ph := make([]string, 0, len(ids))
	args := make([]any, 0, len(ids))
	for i, id := range ids {
		ph = append(ph, fmt.Sprintf("$%d", start+i))
		args = append(args, id)
	}
	return strings.Join(ph, ","), args
}
