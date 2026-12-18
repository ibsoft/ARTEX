package selfupdate

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"os/exec"
	"strings"
	"time"
)

// smokeEnv lets the child process started by the smoke test skip Bootstrap.
//
// Strictly speaking, leaving it out would not break anything: the child's
// os.Executable() is artex-insbhrs.new, so every derived path carries the .new prefix
// and never touches the real upgrade files. Relying on that coincidence is
// too fragile though; the explicit short-circuit is obvious at a glance and
// also saves the child one pointless disk probe.
const smokeEnv = "ARTEX_INSBHRS_SELFUPDATE_SMOKE"

// Action is the instruction Bootstrap gives to main.
type Action int

const (
	// Continue: start the server as usual.
	Continue Action = iota
	// Restart: exit immediately with ExitRestart so the supervising script
	// relaunches us.
	Restart
)

// State describes the upgrade state of this start, so /api/update/check can
// tell the frontend honestly whether the last upgrade succeeded or was rolled
// back.
type State struct {
	Pending     bool   // swapped in, stability not confirmed yet
	RolledBack  bool   // this start just performed an automatic rollback
	FailedStage bool   // the staged file failed verification/smoke test and was discarded
	Detail      string // one user-facing sentence explaining what happened
}

// Bootstrap runs at the very beginning of main and must be called before any
// port is bound or the database is opened.
//
// Three situations:
//
//	(1) a staged artex-insbhrs.new exists -> verify + smoke test; on success swap it in
//	    and ask for a restart, on failure discard it and keep running the old
//	    build
//	(2) only the marker file is left -> the swap just happened, count one
//	    attempt; roll back after too many consecutive failures
//	(3) nothing at all -> a normal start
func Bootstrap() (Action, State) {
	if os.Getenv(smokeEnv) != "" {
		return Continue, State{}
	}
	p, err := ResolvePaths()
	if err != nil {
		log.Printf("[update] skipping the self-update bootstrap: %v", err)
		return Continue, State{}
	}

	if _, err := os.Stat(p.New); err == nil {
		return applyStaged(p)
	}

	m, ok := readMarker(p.Marker)
	if !ok {
		return Continue, State{}
	}
	return confirmOrRollback(p, m)
}

// applyStaged handles the "a staged file exists" situation: swap it in when
// the verification passes, discard it when it fails.
//
// This is the only place in the whole upgrade chain that overwrites the
// executable, and it is the last gate: the smoke test catches corrupt
// downloads, a wrong architecture and missing dynamic libraries. Once a binary
// that cannot run is let through, the supervising script relaunches it
// tirelessly, the Go code never even gets to run, and the automatic rollback
// becomes impossible.
func applyStaged(p Paths) (Action, State) {
	m, _ := readMarker(p.Marker)

	if err := verifyStaged(p); err != nil {
		log.Printf("[update] the staged new version failed verification, it was discarded and the current version keeps running: %v", err)
		cleanStaged(p)
		_ = os.Remove(p.Marker)
		return Continue, State{FailedStage: true, Detail: "the new version failed verification and was discarded: " + err.Error()}
	}

	if err := swap(p); err != nil {
		log.Printf("[update] the swap failed, the current version keeps running: %v", err)
		cleanStaged(p)
		_ = os.Remove(p.Marker)
		return Continue, State{FailedStage: true, Detail: "the swap failed: " + err.Error()}
	}

	// The swap succeeded. Keep the marker so that the next start - which runs
	// the new build - can confirm whether it is stable.
	m.Attempts = 0
	if m.StagedAt == 0 {
		m.StagedAt = time.Now().Unix()
	}
	if err := writeMarker(p.Marker, m); err != nil {
		log.Printf("[update] writing the upgrade marker failed (the automatic rollback capability is lost): %v", err)
	}
	log.Printf("[update] swapped to %s, exiting to restart (exit %d)", orUnknown(m.To), ExitRestart)
	return Restart, State{Pending: true}
}

// confirmOrRollback handles "the start after a swap": it counts the attempts
// and puts the old build back once the limit is exceeded.
//
// The counter only advances after the Go code is running, so it covers
// failures of the "it executes but crashes during initialization" kind
// (incompatible configuration, port already in use, a DB migration blowing
// up); "it cannot even be exec'd" is caught by the smoke test before the swap,
// and the two together are complete.
func confirmOrRollback(p Paths, m marker) (Action, State) {
	m.Attempts++
	if m.Attempts > maxAttempts {
		if err := rollback(p); err != nil {
			// If even the rollback failed, do not restart again: that would
			// loop forever. Drop the marker and let the process start in its
			// current state - if it cannot start, the user at least sees the
			// reason in the logs.
			log.Printf("[update] the new version failed to start %d times in a row and the rollback failed too: %v", maxAttempts, err)
			_ = os.Remove(p.Marker)
			return Continue, State{Detail: "the new version failed to start and the rollback failed too: " + err.Error()}
		}
		log.Printf("[update] the new version failed to start %d times in a row, rolled back to %s, exiting to restart (exit %d)",
			maxAttempts, orUnknown(m.From), ExitRestart)
		_ = os.Remove(p.Marker)
		return Restart, State{RolledBack: true, Detail: fmt.Sprintf("the new version failed to start, rolled back to %s", orUnknown(m.From))}
	}
	if err := writeMarker(p.Marker, m); err != nil {
		log.Printf("[update] updating the upgrade marker failed: %v", err)
	}
	log.Printf("[update] the new version is starting (attempt %d/%d), the upgrade is confirmed once it runs stably",
		m.Attempts, maxAttempts)
	return Continue, State{Pending: true}
}

// Settle confirms that the new version runs stably and clears the upgrade
// marker.
//
// main calls it with a delay, after the HTTP listener is up: only surviving
// that stretch counts, otherwise the marker stays in place and the next start
// keeps counting attempts until the rollback is triggered.
func Settle() {
	p, err := ResolvePaths()
	if err != nil {
		return
	}
	settle(p)
}

func settle(p Paths) {
	if _, ok := readMarker(p.Marker); !ok {
		return // not a start after an upgrade, nothing to do
	}
	if err := os.Remove(p.Marker); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Printf("[update] clearing the upgrade marker failed: %v", err)
		return
	}
	log.Printf("[update] the new version runs stably, the upgrade is complete (the previous version is kept as %s)", p.Old)
}

// SettleDelay is how long the new version has to run before it counts as
// having survived.
const SettleDelay = 30 * time.Second

// verifyStaged verifies the staged file: first compare the SHA256, then
// actually launch it once.
func verifyStaged(p Paths) error {
	want, err := os.ReadFile(p.Sum)
	if err != nil {
		return fmt.Errorf("read the checksum: %w", err)
	}
	got, err := fileSHA256(p.New)
	if err != nil {
		return fmt.Errorf("compute the checksum: %w", err)
	}
	if !strings.EqualFold(strings.TrimSpace(string(want)), got) {
		return errors.New("the SHA256 does not match (the download is corrupt or tampered with)")
	}
	return smokeTest(p.New)
}

// smokeTest launches the new binary with -h to confirm that it really
// executes on this system. That rules out a whole class of problems:
// truncated downloads, a wrong architecture (exec format error), missing
// dependencies and so on.
func smokeTest(bin string) error {
	if err := os.Chmod(bin, 0o755); err != nil {
		return fmt.Errorf("grant the execute permission: %w", err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	cmd := exec.CommandContext(ctx, bin, "-h")
	cmd.Env = append(os.Environ(), smokeEnv+"=1")
	out, err := cmd.CombinedOutput()
	if ctx.Err() != nil {
		return errors.New("the smoke test timed out (the new binary does not respond)")
	}
	if err != nil {
		snippet := strings.TrimSpace(string(out))
		if len(snippet) > 300 {
			snippet = snippet[:300] + "…"
		}
		return fmt.Errorf("the smoke test failed: %v: %s", err, snippet)
	}
	return nil
}

// swap replaces the current binary with the staged new version.
//
// Both Unix and Windows allow renaming a running executable (what Windows
// forbids is deleting and overwriting it, not renaming), so no platform
// specific code is needed here and we do not have to stop ourselves first.
func swap(p Paths) error {
	// A Windows rename does not overwrite an existing target, so the .old left
	// over by the previous upgrade has to be removed first.
	if err := os.Remove(p.Old); err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("clean up the old backup %s: %w", p.Old, err)
	}
	if err := os.Rename(p.Current, p.Old); err != nil {
		return fmt.Errorf("back up the current version: %w", err)
	}
	if err := os.Rename(p.New, p.Current); err != nil {
		// The swap failed but the current version has already been moved
		// away; it has to be put back unchanged, otherwise the next start has
		// no executable at all.
		if rerr := os.Rename(p.Old, p.Current); rerr != nil {
			return fmt.Errorf("installing the new version failed (%v) and restoring the current version failed too: %w", err, rerr)
		}
		return fmt.Errorf("install the new version: %w", err)
	}
	_ = os.Remove(p.Sum)
	return nil
}

// rollback puts the old version backed up by swap back in place.
func rollback(p Paths) error {
	if _, err := os.Stat(p.Old); err != nil {
		return fmt.Errorf("there is no backup to roll back to (%s): %w", p.Old, err)
	}
	// Move the version that refuses to start to .failed for inspection instead
	// of deleting it outright.
	failed := p.Current + ".failed"
	_ = os.Remove(failed)
	if err := os.Rename(p.Current, failed); err != nil {
		return fmt.Errorf("move the failed version away: %w", err)
	}
	if err := os.Rename(p.Old, p.Current); err != nil {
		return fmt.Errorf("restore the old version: %w", err)
	}
	return nil
}

// Rollback implements /api/update/rollback: it goes back to the previous
// version on purpose. It only performs the swap; the restart is left to the
// supervising script as well (the caller then exits with ExitRestart).
func Rollback() error {
	p, err := ResolvePaths()
	if err != nil {
		return err
	}
	if _, err := os.Stat(p.Old); err != nil {
		return errors.New("there is no previous version to roll back to (" + p.Old + " does not exist)")
	}
	cleanStaged(p)
	if err := smokeTest(p.Old); err != nil {
		return fmt.Errorf("the previous version cannot be executed, refusing to roll back: %w", err)
	}
	// Swap the current version and the backup: after the rollback it is still
	// possible to roll forward again.
	tmp := p.Current + ".swap"
	_ = os.Remove(tmp)
	if err := os.Rename(p.Current, tmp); err != nil {
		return fmt.Errorf("move the current version away: %w", err)
	}
	if err := os.Rename(p.Old, p.Current); err != nil {
		_ = os.Rename(tmp, p.Current)
		return fmt.Errorf("install the previous version: %w", err)
	}
	if err := os.Rename(tmp, p.Old); err != nil {
		log.Printf("[update] tidying up the backup after the rollback failed (this does not affect the runtime): %v", err)
	}
	_ = os.Remove(p.Marker)
	return nil
}

// HasBackup reports whether a previous version exists to roll back to, so
// the frontend can decide whether to show the rollback button.
func HasBackup() bool {
	p, err := ResolvePaths()
	if err != nil {
		return false
	}
	_, err = os.Stat(p.Old)
	return err == nil
}

func fileSHA256(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

func orUnknown(s string) string {
	if strings.TrimSpace(s) == "" {
		return "unknown version"
	}
	return s
}
