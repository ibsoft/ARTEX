package server

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/Autumn-27/artex-insbhrs/db"
	"github.com/Autumn-27/artex-insbhrs/notify"
)

// Global setting keys (stored in the settings key/value table, no table needed).
const (
	// settingNotifyEnabled is the master switch for pushing. It is on by default: it
	// exists to stop the bleeding with one click during maintenance, not as the
	// condition for enabling the feature - the real condition is "is a channel
	// configured".
	settingNotifyEnabled = "notify_enabled"
	// settingNotifyPublicBaseURL is the external address used to build the deep link
	// back to the finding detail page (for example https://artex-insbhrs.example.com). When it
	// is empty the message carries no deep link button. The project has no reusable
	// external address setting, so this one is added here.
	settingNotifyPublicBaseURL = "notify_public_base_url"
	// settingNotifyDigestMinutes is the digest mode interval in minutes.
	settingNotifyDigestMinutes = "notify_digest_interval_min"
)

const (
	// notifyTick is the polling interval of the delivery engine. Three seconds is the
	// upper bound of its real-time behaviour and the main source of the delay between
	// "the finding is stored" and "the message reaches the IM app".
	notifyTick = 3 * time.Second
	// notifyLease is the lease duration when claiming a delivery. It has to be
	// significantly larger than the worst case duration of a single delivery (the
	// notify package's HTTP client times out after 15 seconds), otherwise the same
	// row can be delivered by two dispatchers at the same time.
	notifyLease = 3 * time.Minute
	// notifyFanOutPerTick limits the number of events dispatched per round, so that
	// enabling a channel for the first time does not expand the entire historical
	// backlog into delivery tasks at once.
	notifyFanOutPerTick = 200
	// notifyDefaultDigestMinutes is the default digest interval.
	notifyDefaultDigestMinutes = 30
	// notifyUnlimitedBurstPerTick is the per-round delivery cap for a channel without
	// a rate limit. It exists to keep "a channel configured without a rate limit plus
	// a scan that found thousands of findings" from blocking a single round for a
	// long time.
	notifyUnlimitedBurstPerTick = 50
	// notifyMaxSendsPerChannelPerTick is the maximum number of deliveries per round
	// for a single channel.
	//
	// The cap is derived backwards from the **lease duration**: claiming a row
	// stamps it with the lease (notifyLease = 3 minutes). If the number of deliveries
	// sent serially in one round is large enough that the worst case duration
	// exceeds the lease, the lease of the later rows expires before they are sent.
	// Within a single process that does not matter (Run is a single goroutine that
	// runs serially and the tick never re-enters), but with **two processes connected
	// to the same database** the peer re-claims the expired rows and sends them
	// again, double-incrementing attempts and marking them failed while the original
	// process is still delivering them.
	//
	// Value: a 3 minute lease / a 30 second per-send timeout = 6 **exactly uses up
	// the lease** with no margin, so it must not be used; 5 leaves a 30 second margin
	// on the 150 second worst case. TestNotifyTickBudgetFitsWithinLease pins this
	// relation down - changing notifyLease, notifySendTimeout or this value makes
	// that assertion fail.
	notifyMaxSendsPerChannelPerTick = 5
	// notifySendTimeout is the timeout of a single delivery. It also determines the
	// value of the constant above, and the product of the two must not exceed
	// notifyLease. See TestNotifyTickBudgetFitsWithinLease.
	notifySendTimeout = 30 * time.Second
)

// notifyBackoff is the backoff sequence for retries after a failure, indexed by the
// number of attempts already made. The 3 attempts (including the first) correspond
// to db.MaxNotifyAttempts and the two have to be changed together.
var notifyBackoff = []time.Duration{
	time.Second,
	5 * time.Second,
	30 * time.Second,
}

// Notifier is the delivery engine that pushes findings.
//
// It runs as an independent goroutine next to the Scheduler (see server.New). It
// deliberately does not reuse the Scheduler tick: the real-time requirement of
// pushing (3 seconds) differs from the business rhythm of the triggers, and their
// failures must not drag each other down - a stuck push must not affect the agent
// triggers.
type Notifier struct {
	s  *Server
	pg *db.DB

	// mu protects the buckets. There are few channels and the contention is low,
	// so a single mutex is enough and finer-grained machinery is not worth it.
	mu      sync.Mutex
	buckets map[int64]*notifyBucket
}

// notifyBucket is the token bucket of a single channel.
//
// A token bucket is used instead of a "count per minute and reset" sliding window
// because the latter has bad boundary behaviour: sending the full 20 at the end of
// the window and another 20 in the next instant is 40 messages per second for the
// platform, which trips the rate limit. A token bucket refills at a constant rate and
// naturally avoids such bursts.
type notifyBucket struct {
	tokens   float64
	lastFill time.Time
}

func newNotifier(s *Server) *Notifier {
	return &Notifier{s: s, pg: s.m.pg, buckets: map[int64]*notifyBucket{}}
}

// Run loops until ctx is done. It is started once by server.New.
func (n *Notifier) Run(ctx context.Context) {
	if n.pg == nil {
		return
	}
	t := time.NewTicker(notifyTick)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			n.step(ctx)
		}
	}
}

// step runs one round: it dispatches the new events first, then delivers the
// tasks that are due.
//
// A failure in either step is only logged and never breaks the loop - a fault in
// the notification system must never escalate into a process-wide problem. Every
// tick is independent and the next round retries naturally.
func (n *Notifier) step(ctx context.Context) {
	if !n.enabled() {
		return
	}
	if _, _, err := n.pg.FanOutPendingEvents(ctx, notifyFanOutPerTick); err != nil {
		log.Printf("[notify] failed to dispatch events: %v", err)
		return
	}
	channels, err := n.pg.ListNotificationChannels(ctx)
	if err != nil {
		log.Printf("[notify] failed to read the channels: %v", err)
		return
	}
	baseURL := n.publicBaseURL()
	for _, ch := range channels {
		if !ch.IsEnabled() {
			continue
		}
		// The unit of the token bucket is the **number of messages** (equivalently the
		// number of HTTP requests), not the number of findings.
		// In realtime mode the two are the same (one message per finding); in digest
		// mode a whole batch of findings is merged into one message, so only a
		// single token is consumed.
		//
		// Both modes ask the token bucket first and only then claim according to the
		// quota - the order must not be reversed, otherwise a delivery blocked by the
		// rate limit would already have consumed a retry.
		now := time.Now()
		if ch.Mode == db.NotifyModeDigest {
			tokens, claimLimit := digestTickPlan()
			if n.takeTokens(ch.ID, ch.RatePerMin, tokens, now) <= 0 {
				continue
			}
			n.stepDigest(ctx, ch, claimLimit, baseURL)
			continue
		}
		allow := n.takeTokens(ch.ID, ch.RatePerMin, notifyMaxSendsPerChannelPerTick, now)
		if allow <= 0 {
			continue
		}
		n.stepRealtime(ctx, ch, allow, baseURL)
	}
}

// digestTickPlan returns the token consumption and the batch size upper bound of a
// digest channel for the current round.
//
// The two return values are **two different dimensions**, which is exactly why
// this is a separate function:
//
//   - tokens is the number of messages. A batch of findings becomes one message
//     and one HTTP request, so it is always 1. rate_per_min therefore still applies
//     to digest (at most that many digest messages per minute).
//   - claimLimit is the maximum number of findings this batch may hold. It is bound
//     only by the memory limit and is unrelated to the request budget.
//
// It used to pass the per-round request budget (notifyMaxSendsPerChannelPerTick,
// derived from the lease) directly as the batch size so that rate_per_min would
// apply to digest. The consequence was that a channel with rate_per_min=20 only
// refilled one token per 3 second tick, so every digest message held a single
// finding - digest degraded into "realtime push with a summary", and the reader
// received a string of "1 new finding in the last 30 minutes" while
// db.MaxDigestBatchSize was never reached.
//
// The symptom is hard to spot in the end-to-end tests (the existing cases all
// pass a large enough limit to stepDigest by hand and bypass the quota
// computation in step), so the decision is collected here and pinned down
// directly by TestDigestTickPlanDecouplesBatchSizeFromSendBudget.
func digestTickPlan() (tokens, claimLimit int) {
	return 1, db.MaxDigestBatchSize
}

// stepRealtime claims and delivers the realtime tasks of a channel, one message
// per finding.
func (n *Notifier) stepRealtime(ctx context.Context, ch *db.NotificationChannel, allow int, baseURL string) {
	deliveries, err := n.pg.ClaimRealtimeDeliveries(ctx, ch.ID, allow, notifyLease)
	if err != nil {
		log.Printf("[notify] failed to claim the realtime deliveries channel=%d: %v", ch.ID, err)
		return
	}
	if len(deliveries) == 0 {
		return
	}
	channel, cfg, ok := n.adapt(ch)
	if !ok {
		_ = n.pg.FailDeliveries(ctx, deliveryIDs(deliveries), fmt.Sprintf("channel type %q is not registered", ch.Kind))
		return
	}
	for _, dl := range deliveries {
		msg, err := n.renderSingle(ctx, dl, baseURL)
		if err != nil {
			// A rendering failure is a local data problem; a retry will not improve it.
			_ = n.pg.FailDeliveries(ctx, []int64{dl.ID}, err.Error())
			continue
		}
		n.send(ctx, channel, cfg, msg, []*db.NotificationDelivery{dl})
	}
}

// stepDigest merges the pending deliveries of a channel into a single message
// when the batch is due.
func (n *Notifier) stepDigest(ctx context.Context, ch *db.NotificationChannel, allow int, baseURL string) {
	window := n.digestInterval()
	due, err := n.pg.DigestBatchDue(ctx, ch.ID, window)
	if err != nil {
		log.Printf("[notify] failed to determine the digest batch channel=%d: %v", ch.ID, err)
		return
	}
	if !due {
		return
	}
	deliveries, err := n.pg.ClaimDigestBatch(ctx, ch.ID, allow, notifyLease)
	if err != nil {
		log.Printf("[notify] failed to claim the digest batch channel=%d: %v", ch.ID, err)
		return
	}
	if len(deliveries) == 0 {
		return
	}
	channel, cfg, ok := n.adapt(ch)
	if !ok {
		_ = n.pg.FailDeliveries(ctx, deliveryIDs(deliveries), fmt.Sprintf("channel type %q is not registered", ch.Kind))
		return
	}
	msg, included, err := n.renderBatch(ctx, deliveries, baseURL, int(window.Minutes()))
	if err != nil {
		_ = n.pg.FailDeliveries(ctx, deliveryIDs(deliveries), err.Error())
		return
	}
	// The deliveries whose snapshot is broken and that did not make it into the
	// message have to be marked as failed explicitly. Otherwise they stay outside
	// included, in neither the message nor the failure list - when the send
	// succeeds their status is missed by the later bulk update and they stay at
	// sending forever until the lease expires and they are claimed again and again.
	if skipped := excludeDeliveries(deliveries, included); len(skipped) > 0 {
		reason := "the event snapshot could not be parsed, this finding cannot be rendered into a message"
		if fErr := n.pg.FailDeliveries(ctx, deliveryIDs(skipped), reason); fErr != nil {
			log.Printf("[notify] failed to mark the broken-snapshot deliveries channel=%s ids=%v: %v", ch.Kind, deliveryIDs(skipped), fErr)
		}
		log.Printf("[notify] skipped %d deliveries with an unparsable snapshot channel=%d", len(skipped), ch.ID)
	}
	// Only the deliveries that made it into the message are handed to send:
	// included[i] corresponds strictly to msg.Items[i], and send relies on that
	// correspondence to map "the channel reported K items" onto the right delivery
	// rows.
	n.send(ctx, channel, cfg, msg, included)
}

// send delivers and advances the status according to the result.
//
// All deliveries of one batch (dozens of them in digest mode) share a single send
// result: either they are delivered or the whole batch is retried. There is no
// per-item retry - the digest message is one message, and resending part of it
// would scramble the semantics of the batch.
//
// The only exception is the **segmentation caused by the channel length
// limit**: if the channel only actually held the first K items, then from item
// K+1 onwards they have to stay for the next batch instead of being marked as
// sent along with the rest. Otherwise the truncated findings would be in
// neither the message nor the failure list and would disappear completely.
func (n *Notifier) send(ctx context.Context, channel notify.Channel, cfg map[string]any, msg notify.Message, deliveries []*db.NotificationDelivery) {
	// Cap a single delivery so that one stuck channel cannot hold up every remaining
	// channel of this round.
	sendCtx, cancel := context.WithTimeout(ctx, notifySendTimeout)
	defer cancel()
	delivered, err := channel.Send(sendCtx, cfg, msg)
	if err == nil && delivered > 0 {
		if delivered > len(deliveries) {
			// The number of items reported by the channel cannot exceed the number of
			// deliveries; if it does, the rendering layer miscounted. Treat them as all
			// delivered and record the problem, which is better than writing the records
			// in a mess.
			log.Printf("[notify] the channel reported %d delivered items, more than the %d deliveries channel=%s, treating them as all delivered",
				delivered, len(deliveries), channel.Kind())
			delivered = len(deliveries)
		}
		sent, rest := deliveries[:delivered], deliveries[delivered:]
		if err := n.pg.MarkDeliveriesSent(ctx, deliveryIDs(sent)); err != nil {
			log.Printf("[notify] failed to mark the deliveries as sent channel=%s ids=%v: %v", channel.Kind(), deliveryIDs(sent), err)
		}
		if len(rest) > 0 {
			// This message reached the channel length limit: the rest go straight back
			// into the queue and the next tick continues them. DeferDeliveries is used
			// rather than RescheduleDeliveries - this is not a failure and must not
			// consume the retry budget (the optimistic +1 at claim time is undone there).
			if err := n.pg.DeferDeliveries(ctx, deliveryIDs(rest),
				fmt.Sprintf("this message reached the channel length limit, only the first %d items were delivered, the rest stay for the next batch", delivered)); err != nil {
				log.Printf("[notify] failed to queue the segmented continuation channel=%s ids=%v: %v", channel.Kind(), deliveryIDs(rest), err)
			}
		}
		return
	}
	if err == nil {
		// The channel reported neither an error nor how many items were delivered.
		// Treat it as a failure (and go through the backoff), otherwise the delivery is
		// claimed again and again but never marked.
		err = fmt.Errorf("the channel did not report the number of delivered items (delivered=%d)", delivered)
	}

	// The failure handling is decided **per delivery** rather than by comparing the
	// largest attempt count of the whole batch.
	//
	// It used to be `if maxAttempts(deliveries) >= MaxNotifyAttempts`, killing the
	// whole batch, but the attempts differ per row: an old delivery that already
	// retried twice (attempts=2) drags the brand new deliveries of the same batch
	// (attempts=1) into failed as well - a new finding that never used a single retry
	// is lost forever, which is the exact opposite of the intent of "do not let the
	// old rows drag the new ones down".
	permanent := notify.IsPermanent(err)
	var failIDs, exhaustedIDs []int64
	byDelay := map[time.Duration][]int64{}
	for _, dl := range deliveries {
		switch {
		case permanent:
			failIDs = append(failIDs, dl.ID)
		case dl.Attempts >= db.MaxNotifyAttempts:
			exhaustedIDs = append(exhaustedIDs, dl.ID)
		default:
			delay := notifyBackoff[min(dl.Attempts, len(notifyBackoff)-1)]
			byDelay[delay] = append(byDelay[delay], dl.ID)
		}
	}

	if len(failIDs) > 0 {
		if fErr := n.pg.FailDeliveries(ctx, failIDs, err.Error()); fErr != nil {
			log.Printf("[notify] failed to mark the failure status channel=%s ids=%v: %v", channel.Kind(), failIDs, fErr)
		}
	}
	if len(exhaustedIDs) > 0 {
		reason := fmt.Sprintf("still failing after %d attempts: %s", db.MaxNotifyAttempts, err)
		if fErr := n.pg.FailDeliveries(ctx, exhaustedIDs, reason); fErr != nil {
			log.Printf("[notify] failed to mark the failure status channel=%s ids=%v: %v", channel.Kind(), exhaustedIDs, fErr)
		}
	}
	// Reschedule grouped by delay: with only 3 backoff steps the number of groups is
	// naturally small, so there is no need for one UPDATE per row (that would turn a
	// batch of 500 rows into 500 round trips).
	for delay, group := range byDelay {
		if rErr := n.pg.RescheduleDeliveries(ctx, group, delay, err.Error()); rErr != nil {
			log.Printf("[notify] failed to reschedule the deliveries channel=%s ids=%v: %v", channel.Kind(), group, rErr)
		}
	}
	if len(failIDs)+len(exhaustedIDs) > 0 {
		log.Printf("[notify] delivery failed channel=%d kind=%s permanent=%d retries exhausted=%d pending retry=%d: %s",
			deliveries[0].ChannelID, channel.Kind(), len(failIDs), len(exhaustedIDs), len(byDelay), err)
	}
}

// excludeDeliveries returns the entries of all that are not in keep (compared by
// pointer identity). It is used to find the deliveries that did not make it into
// the message - they have to be handled explicitly and must not be left in a grey
// area.
func excludeDeliveries(all, keep []*db.NotificationDelivery) []*db.NotificationDelivery {
	inKeep := make(map[*db.NotificationDelivery]bool, len(keep))
	for _, dl := range keep {
		inKeep[dl] = true
	}
	var out []*db.NotificationDelivery
	for _, dl := range all {
		if !inKeep[dl] {
			out = append(out, dl)
		}
	}
	return out
}

// adapt takes the channel implementation and parses its configuration.
// ok=false means the type is not registered and the delivery should be marked as
// failed directly instead of being retried forever.
func (n *Notifier) adapt(ch *db.NotificationChannel) (notify.Channel, map[string]any, bool) {
	channel, ok := notify.Get(ch.Kind)
	if !ok {
		return nil, nil, false
	}
	var cfg map[string]any
	if len(ch.Config) > 0 {
		// On a configuration parse failure an empty map is returned: the channel's own
		// Validate reports which field is missing, and that error guides the user
		// better than the JSON parse error.
		_ = json.Unmarshal(ch.Config, &cfg)
	}
	if cfg == nil {
		cfg = map[string]any{}
	}
	return channel, cfg, true
}

// renderSingle renders the message of a single finding.
func (n *Notifier) renderSingle(ctx context.Context, dl *db.NotificationDelivery, baseURL string) (notify.Message, error) {
	snap, err := parseSnapshot(dl)
	if err != nil {
		return notify.Message{}, err
	}
	item, err := n.itemFor(ctx, snap, baseURL)
	if err != nil {
		return notify.Message{}, err
	}
	return notify.Message{Items: []notify.Item{item}, HomeURL: baseURL}, nil
}

// renderBatch renders the digest message. The snapshots are parsed one by one -
// a broken one only skips that entry and must not drag the whole batch down.
//
// The returned included corresponds **strictly one to one** with msg.Items (the i-th
// delivery <-> the i-th item). This correspondence is a hard requirement: the
// caller decides to mark the first K deliveries as sent based on "the channel
// reported K items". If a broken snapshot is skipped here without removing the
// skipped delivery from included, the indices shift - the entry that should have
// failed is marked as sent and the good entries are wrongly marked as not sent.
// The broken ones are marked as failed explicitly by the caller, see stepDigest.
func (n *Notifier) renderBatch(ctx context.Context, deliveries []*db.NotificationDelivery, baseURL string, windowMinutes int) (notify.Message, []*db.NotificationDelivery, error) {
	items := make([]notify.Item, 0, len(deliveries))
	included := make([]*db.NotificationDelivery, 0, len(deliveries))
	for _, dl := range deliveries {
		snap, err := parseSnapshot(dl)
		if err != nil {
			// A broken snapshot neither enters the message nor included - handling it is
			// the caller's job (mark it as failed explicitly instead of passing it off as
			// "delivered").
			log.Printf("[notify] skipped an unparsable snapshot in the digest batch delivery=%d: %v", dl.ID, err)
			continue
		}
		item, err := n.itemFor(ctx, snap, baseURL)
		if err != nil {
			return notify.Message{}, nil, err
		}
		items = append(items, item)
		included = append(included, dl)
	}
	if len(items) == 0 {
		return notify.Message{}, nil, fmt.Errorf("none of the %d deliveries of the digest batch could be parsed", len(deliveries))
	}
	return notify.Message{
		Items:         items,
		Batch:         true,
		WindowMinutes: windowMinutes,
		HomeURL:       baseURL,
	}, included, nil
}

// itemFor renders the event snapshot into a pending item and resolves the asset
// name and the detail deep link on the way.
func (n *Notifier) itemFor(ctx context.Context, snap notify.Snapshot, baseURL string) (notify.Item, error) {
	assets, err := n.pg.NotificationAssetNames(ctx, snap.AssetIDs)
	if err != nil {
		// A failure to resolve the asset name must not stop the push: not knowing the
		// name is far less severe than not receiving the notification - the message
		// is only missing one asset line.
		log.Printf("[notify] failed to resolve the asset name finding=%d: %v", snap.FindingID, err)
	}
	item := notify.Item{
		FindingID:  snap.FindingID,
		Name:       snap.Name,
		VulnClass:  snap.VulnClass,
		Severity:   snap.Severity,
		Summary:    snap.Summary,
		Assets:     assets,
		FromStatus: snap.FromStatus,
		ToStatus:   snap.ToStatus,
	}
	if baseURL != "" {
		// The detail page route is web/src/app/(main)/function/findings/detail/page.tsx,
		// which reads the finding id from the id query parameter.
		item.DetailURL = fmt.Sprintf("%s/function/findings/detail?id=%d", baseURL, snap.FindingID)
	}
	return item, nil
}

// takeTokens removes **at most want** tokens from the channel token bucket and
// returns the number actually taken.
//
// One token equals one message (one HTTP request). In realtime mode the caller
// passes the number of messages it needs; in digest mode a whole batch of
// findings becomes one message, so it passes 1.
//
// The bucket capacity is the per-minute limit of the channel and it refills at a
// constant rate. ratePerMin<=0 means no rate limit, so a finite but sufficiently
// large value is returned to keep an unbounded backlog from blocking a round.
//
// The want cap is required: without it the bucket would be drained completely,
// while the caller has a per-round limit of its own. The extra tokens are of no use
// and vanish before the next refill - the accumulated burst capacity is never
// reachable and even "this round has no pending delivery" would still consume
// one token.
func (n *Notifier) takeTokens(channelID int64, ratePerMin, want int, now time.Time) int {
	if want <= 0 {
		return 0
	}
	if ratePerMin <= 0 {
		return min(want, notifyUnlimitedBurstPerTick)
	}
	n.mu.Lock()
	defer n.mu.Unlock()
	b := n.buckets[channelID]
	if b == nil {
		b = &notifyBucket{tokens: float64(ratePerMin), lastFill: now}
		n.buckets[channelID] = b
	}
	// Refill based on the real elapsed time at a rate of ratePerMin/60 per second.
	if elapsed := now.Sub(b.lastFill).Seconds(); elapsed > 0 {
		b.tokens = minF(float64(ratePerMin), b.tokens+elapsed*float64(ratePerMin)/60)
		b.lastFill = now
	}
	// Add a tiny epsilon before truncating: the token count accumulates as a float, so
	// 0.5 + 0.5 can yield 0.9999999999 and a direct int() truncates it to 0 - a
	// bucket that is mathematically full could not hand out a token. 1e-9 is far
	// below one token and does not let a real deficit slip through.
	take := min(int(b.tokens+1e-9), want)
	if take <= 0 {
		return 0
	}
	b.tokens -= float64(take)
	return take
}

// enabled reads the master switch.
func (n *Notifier) enabled() bool {
	return n.pg.GetBool(settingNotifyEnabled, true)
}

// publicBaseURL returns the external address used for the deep link, without the
// trailing slash.
func (n *Notifier) publicBaseURL() string {
	v, ok, err := n.pg.GetSetting(settingNotifyPublicBaseURL)
	if err != nil || !ok {
		return ""
	}
	return trimTrailingSlash(v)
}

// digestInterval returns the digest interval and falls back to the default when it
// is invalid or not configured.
func (n *Notifier) digestInterval() time.Duration {
	v, ok, err := n.pg.GetSetting(settingNotifyDigestMinutes)
	if err != nil || !ok {
		return time.Duration(notifyDefaultDigestMinutes) * time.Minute
	}
	m := 0
	if _, err := fmt.Sscanf(v, "%d", &m); err != nil || m <= 0 {
		return time.Duration(notifyDefaultDigestMinutes) * time.Minute
	}
	return time.Duration(m) * time.Minute
}

// parseSnapshot parses the snapshot of the event a delivery refers to.
func parseSnapshot(dl *db.NotificationDelivery) (notify.Snapshot, error) {
	var snap notify.Snapshot
	if len(dl.Snapshot) == 0 {
		return snap, fmt.Errorf("the event snapshot of delivery %d is empty", dl.ID)
	}
	if err := json.Unmarshal(dl.Snapshot, &snap); err != nil {
		return snap, fmt.Errorf("failed to parse the event snapshot of delivery %d: %w", dl.ID, err)
	}
	if snap.Kind == "" {
		// The event type follows the event row; the copy in the snapshot may have been
		// written by an older version.
		snap.Kind = dl.EventKind
	}
	return snap, nil
}

func deliveryIDs(deliveries []*db.NotificationDelivery) []int64 {
	out := make([]int64, 0, len(deliveries))
	for _, dl := range deliveries {
		out = append(out, dl.ID)
	}
	return out
}

func trimTrailingSlash(s string) string {
	for len(s) > 0 && s[len(s)-1] == '/' {
		s = s[:len(s)-1]
	}
	return s
}

func minF(a, b float64) float64 {
	if a < b {
		return a
	}
	return b
}
