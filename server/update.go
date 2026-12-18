package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"github.com/Autumn-27/artex-insbhrs/selfupdate"
)

// The HTTP side of the one-click update in the UI. The actual download /
// verification / swap logic all lives in the selfupdate package; this file only
// handles the authorization boundary, the concurrency mutex, the progress
// broadcast and telling main that "it is time to exit".
//
// The restart is not performed by this process: once the new version is staged
// the process exits with selfupdate.ExitRestart and the supervisor script
// (start.sh / start.bat, the ENTRYPOINT under Docker) starts it again.

// restartCh is closed once the upgrade is ready or the rollback has finished;
// main exits with ExitRestart when it sees that.
var (
	restartOnce sync.Once
	restartCh   = make(chan struct{})
)

// RestartRequested returns a channel that is closed when the process should
// exit so the supervisor can start it again.
func RestartRequested() <-chan struct{} { return restartCh }

func requestRestart() { restartOnce.Do(func() { close(restartCh) }) }

// bootState is the outcome of selfupdate.Bootstrap for this boot (the upgrade
// succeeded / it was just rolled back / the staged file was discarded). main
// injects it so that /api/update/check can tell the frontend honestly how the
// last upgrade ended.
var (
	bootStateMu sync.Mutex
	bootState   selfupdate.State
)

// SetBootUpdateState is called once by main at startup.
func SetBootUpdateState(st selfupdate.State) {
	bootStateMu.Lock()
	defer bootStateMu.Unlock()
	bootState = st
}

func bootUpdateState() selfupdate.State {
	bootStateMu.Lock()
	defer bootStateMu.Unlock()
	return bootState
}

// releaseCache caches the result of the latest-release query against GitHub.
//
// The "a new version is available" hint in the top bar queries once per full
// page load, and the unauthenticated GitHub API allows 60 requests per IP per
// hour — without a cache, opening a few tabs or refreshing a few times burns
// the quota, and then a real update cannot be queried at all. When the user
// explicitly clicks "check for updates" the force flag bypasses the cache.
type releaseCache struct {
	mu      sync.Mutex
	rel     *selfupdate.Release
	err     error
	at      time.Time
	network string
	// fetch is the data-fetching function, an injection point kept for tests;
	// when it is nil the real GitHub query is used.
	fetch func(context.Context, *http.Client) (*selfupdate.Release, error)
}

const (
	releaseTTL = 30 * time.Minute
	// Failures are cached for a short while as well, otherwise every page load
	// has to wait out a timeout when GitHub is unreachable; the TTL stays short
	// so that it recovers on its own as soon as the network is back.
	releaseErrTTL = 2 * time.Minute
	// The timeout used for the query. NewClient's 30 minute timeout is meant
	// for downloading the whole bundle, a version query cannot wait that long.
	releaseTimeout = 20 * time.Second
)

var relCache = &releaseCache{}

// get returns the latest Release, hitting the network only on a cache miss.
//
// The lock is held for the whole fetch: concurrent requests queue up for the
// result of a single query instead of each hitting GitHub on its own (several
// tabs querying at once right after a page load is exactly when the rate limit
// is most likely to be hit).
func (c *releaseCache) get(ctx context.Context, client *http.Client, force bool, network string) (*selfupdate.Release, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if !force && c.network == network {
		ttl := releaseTTL
		if c.err != nil {
			ttl = releaseErrTTL
		}
		if !c.at.IsZero() && time.Since(c.at) < ttl {
			return c.rel, c.err
		}
	}

	fetch := c.fetch
	if fetch == nil {
		fetch = selfupdate.FetchLatest
	}
	ctx, cancel := context.WithTimeout(ctx, releaseTimeout)
	defer cancel()
	rel, err := fetch(ctx, client)
	// A cancelled request (the user closed the tab) does not mean GitHub is
	// broken, so it must not be cached — otherwise the next visitor would get
	// a puzzling "canceled" error.
	if err != nil && ctx.Err() != nil && errors.Is(ctx.Err(), context.Canceled) {
		return c.rel, err
	}
	c.rel, c.err, c.at, c.network = rel, err, time.Now(), network
	return rel, err
}

// updateProgress is one progress update pushed to the frontend.
type updateProgress struct {
	Phase   selfupdate.Phase `json:"phase"`
	Percent int              `json:"percent"` // only meaningful during the download phase; -1 otherwise
	Message string           `json:"message"`
	Version string           `json:"version,omitempty"`
	Error   string           `json:"error,omitempty"`
}

// updateHub holds the progress of one upgrade and broadcasts it to the SSE
// subscribers.
//
// running doubles as the mutex: while an upgrade is in progress another
// POST /api/update/apply gets a 409 right away, so two goroutines never write
// to the same artex-insbhrs.new at the same time.
type updateHub struct {
	mu      sync.Mutex
	running bool
	cur     updateProgress
	subs    map[chan updateProgress]struct{}
}

var updHub = &updateHub{
	cur:  updateProgress{Phase: selfupdate.PhaseIdle, Percent: -1},
	subs: map[chan updateProgress]struct{}{},
}

// begin takes the upgrade right; it returns false when one is already running.
func (h *updateHub) begin(version string) bool {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.running {
		return false
	}
	h.running = true
	h.cur = updateProgress{Phase: selfupdate.PhaseDownload, Percent: 0, Message: "Preparing…", Version: version}
	h.fanout(h.cur)
	return true
}

// finish ends one upgrade. A nil err means the staging succeeded and the
// restart is pending.
func (h *updateHub) finish(err error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.running = false
	if err != nil {
		h.cur = updateProgress{Phase: selfupdate.PhaseFailed, Percent: -1, Message: "The update failed", Error: err.Error(), Version: h.cur.Version}
	} else {
		h.cur = updateProgress{Phase: selfupdate.PhaseStaged, Percent: 100, Message: "The new version is ready, restarting…", Version: h.cur.Version}
	}
	h.fanout(h.cur)
}

func (h *updateHub) publish(ph selfupdate.Phase, pct int, msg string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.cur = updateProgress{Phase: ph, Percent: pct, Message: msg, Version: h.cur.Version}
	h.fanout(h.cur)
}

// fanout must be called while holding h.mu. The subscriber channels are
// buffered and a full one is dropped — the progress is a disposable transient
// message, a stuck SSE connection must never block the upgrade itself.
func (h *updateHub) fanout(p updateProgress) {
	for ch := range h.subs {
		select {
		case ch <- p:
		default:
		}
	}
}

func (h *updateHub) snapshot() (updateProgress, bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	return h.cur, h.running
}

func (h *updateHub) subscribe() (<-chan updateProgress, func()) {
	ch := make(chan updateProgress, 64)
	h.mu.Lock()
	h.subs[ch] = struct{}{}
	h.mu.Unlock()
	var once sync.Once
	return ch, func() {
		once.Do(func() {
			h.mu.Lock()
			delete(h.subs, ch)
			h.mu.Unlock()
			close(ch)
		})
	}
}

// detectDeployDir derives the host deployment directory from ARTEX_INSBHRS_HOST_DATA_DIR
// (the standard deployment is <deploy_dir>/data). It only returns the parent
// directory when the path is absolute, not the example placeholder and its last
// path element is named data, so that it does not report anything by mistake.
func detectDeployDir(hostDataDir string) string {
	raw := strings.TrimSpace(hostDataDir)
	if raw == "" {
		return ""
	}
	clean := filepath.Clean(raw)
	if !filepath.IsAbs(clean) || clean == "/path/to/ARTEX-InsBhrs/data" || filepath.Base(clean) != "data" {
		return ""
	}
	dir := filepath.Dir(clean)
	if dir == "" || dir == "/" || dir == "." {
		return ""
	}
	return dir
}

// updateCheck queries the latest stable release on GitHub and compares it with
// the current version.
//
// The frontend also talks to api.github.com directly (GitHub's CORS is *), but
// **this endpoint is authoritative**: the download is done by the backend, so
// only the backend being able to reach GitHub makes an update possible at all.
// "The browser can connect but the server cannot" is common (the server is on
// an internal network, or the proxy is only configured in the browser), and
// clicking update would fail in that case — so it is better to report the error
// honestly already at the check step.
func (s *Server) updateCheck(w http.ResponseWriter, r *http.Request) {
	current := BuildVersion
	mode := "binary"
	if selfupdate.InDocker() {
		mode = "docker"
	}
	boot := bootUpdateState()
	out := map[string]any{
		"current":     current,
		"mode":        mode,
		"os":          runtime.GOOS,
		"arch":        runtime.GOARCH,
		"has_backup":  selfupdate.HasBackup(),
		"repo":        selfupdate.Repo,
		"boot_notice": boot.Detail,
		"rolled_back": boot.RolledBack,
	}
	if mode == "docker" {
		out["deploy_tag"] = strings.TrimSpace(os.Getenv("ARTEX_INSBHRS_TAG"))
		if dir := detectDeployDir(os.Getenv("ARTEX_INSBHRS_HOST_DATA_DIR")); dir != "" {
			out["deploy_dir"] = dir
		}
	}

	// The top-bar hint uses the cache (the default); when the user clicks
	// "check for updates" it sends force=1 to bypass the cache.
	force := r.URL.Query().Get("force") != ""
	client, network, err := s.updateClient()
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	defer client.CloseIdleConnections()
	rel, err := relCache.get(r.Context(), client, force, network)
	if err != nil {
		out["error"] = err.Error()
		writeJSON(w, 200, out)
		return
	}

	latest := rel.TagName
	out["latest"] = latest
	out["notes"] = rel.Body
	out["html_url"] = rel.HTMLURL
	if !rel.PublishedAt.IsZero() {
		out["published_at"] = rel.PublishedAt.Format(time.RFC3339)
	}

	asset := selfupdate.AssetName(latest, runtime.GOOS, runtime.GOARCH)
	out["asset"] = asset
	if a, ok := rel.FindAsset(asset); ok {
		out["asset_available"] = true
		out["size"] = a.Size
	} else {
		out["asset_available"] = false
	}

	cmp, comparable := selfupdate.CompareVersions(current, latest)
	out["comparable"] = comparable
	out["has_update"] = comparable && cmp < 0
	if !comparable {
		// Development builds (dev / git describe with a suffix) have no
		// comparable version number. Letting them through would only overwrite
		// the binary that is currently being debugged locally with a stable
		// release, so no update is offered at all.
		out["reason"] = fmt.Sprintf("the current version %q is not a released version, the one-click update is disabled", current)
	}
	writeJSON(w, 200, out)
}

// updateApply downloads and stages the new version and then lets the process
// exit so the supervisor script restarts it.
//
// It returns 202 immediately; the real work runs on a background goroutine:
// downloading the whole bundle can take minutes and hanging it on the request
// would get it cut off by the reverse proxy timeout. The progress is served by
// /api/update/stream.
func (s *Server) updateApply(w http.ResponseWriter, r *http.Request) {
	current := BuildVersion

	// Go through the cache so that what gets installed is exactly the version
	// the user saw and confirmed in the UI.
	client, network, err := s.updateClient()
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	defer client.CloseIdleConnections()
	rel, err := relCache.get(r.Context(), client, false, network)
	if err != nil {
		writeErr(w, 502, err.Error())
		return
	}
	cmp, comparable := selfupdate.CompareVersions(current, rel.TagName)
	if !comparable {
		writeErr(w, 400, fmt.Sprintf("the current version %q is not a released version, the one-click update is disabled", current))
		return
	}
	if cmp >= 0 {
		writeErr(w, 400, fmt.Sprintf("the current version %s is already the latest", current))
		return
	}
	if !updHub.begin(rel.TagName) {
		writeErr(w, 409, "an update is already in progress")
		return
	}

	go func() {
		// Deliberately use s.ctx instead of the request context: the request is
		// over as soon as the HTTP response is sent, and a download hanging on
		// it would be cancelled right away.
		defer client.CloseIdleConnections()
		err := selfupdate.Stage(s.ctx, client, rel, current, func(ph selfupdate.Phase, pct int, msg string) {
			updHub.publish(ph, pct, msg)
		})
		updHub.finish(err)
		if err != nil {
			log.Printf("[update] the update failed: %v", err)
			return
		}
		log.Printf("[update] %s → %s has been staged, exiting now to complete the swap", current, rel.TagName)
		// Give the frontend a moment to receive the last progress update
		// before triggering the exit.
		time.Sleep(1500 * time.Millisecond)
		requestRestart()
	}()

	writeJSON(w, 202, map[string]any{"ok": true, "target": rel.TagName})
}

// updateRollback rolls back to the previous version on demand (the artex-insbhrs.old
// that was backed up before the swap).
func (s *Server) updateRollback(w http.ResponseWriter, r *http.Request) {
	if _, running := updHub.snapshot(); running {
		writeErr(w, 409, "an update is in progress, it cannot be rolled back")
		return
	}
	if err := selfupdate.Rollback(); err != nil {
		writeErr(w, 400, err.Error())
		return
	}
	log.Printf("[update] rolled back to the previous version manually, exiting now to complete the switch")
	writeJSON(w, 202, map[string]any{"ok": true})
	go func() {
		time.Sleep(500 * time.Millisecond)
		requestRestart()
	}()
}

// updateStream pushes the update progress over SSE.
func (s *Server) updateStream(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeErr(w, 500, "streaming unsupported")
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")

	ch, unsub := updHub.subscribe()
	defer unsub()

	send := func(p updateProgress) {
		b, _ := json.Marshal(p)
		fmt.Fprintf(w, "data: %s\n\n", b)
		flusher.Flush()
	}
	// Send the current state first, so that a page refresh immediately shows
	// the upgrade that is running.
	cur, _ := updHub.snapshot()
	send(cur)

	ctx := r.Context()
	ping := time.NewTicker(20 * time.Second)
	defer ping.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case p, ok := <-ch:
			if !ok {
				return
			}
			send(p)
		case <-ping.C:
			fmt.Fprint(w, ": ping\n\n")
			flusher.Flush()
		}
	}
}
