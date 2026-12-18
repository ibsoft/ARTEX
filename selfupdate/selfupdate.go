// Package selfupdate implements ARTEX-InsBhrs's one-click update from the web UI: it
// pulls the new binary from a GitHub Release, verifies it, stages it and swaps
// it in atomically on the next start.
//
// Division of labour (see start.sh / start.bat):
//
//	start script = a dumb supervision loop that only decides, from the exit code,
//	               whether to launch us again
//	this package = all the error-prone logic (download / SHA256 / smoke test /
//	               swap / rollback on failure)
//
// The swap lives in Go rather than in the scripts because the SHA256 check and
// the smoke test would have to be written twice (sha256sum / shasum / certutil)
// for sh and bat — and that is exactly the part that must never go wrong:
// swapping in a binary that cannot run makes the supervisor dutifully relaunch
// it forever, leaving the user to rescue the machine by hand.
//
// A full upgrade spans three process starts:
//
//	(1) the old server receives /api/update/apply -> download and verify ->
//	    stage artex-insbhrs.new -> exit 75
//	(2) the script relaunches the old build -> Bootstrap finds artex-insbhrs.new ->
//	    verify + smoke test -> swap -> exit 75
//	(3) the script relaunches us, now on the new build -> Bootstrap records one
//	    attempt -> the marker is cleared after a successful start
//
// Any failing step falls back to the old build: in (2) a failed verification
// deletes the staged file and keeps running the old version; in (3) three
// consecutive starts that never reach the marker cleanup (they crash on the
// way) automatically restore artex-insbhrs.old.
package selfupdate

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

// ExitRestart is the exit code that asks the supervisor to launch us again
// (EX_TEMPFAIL). The start script reruns immediately when it sees it, without
// counting it as a crash for the backoff. 0 means the user stopped the service
// normally (the script leaves its loop); anything else counts as a crash.
const ExitRestart = 75

// maxAttempts is how many starts are allowed after the swap. Every start of
// the new build increments the counter, surviving settleDelay clears the
// marker; crashing maxAttempts times in a row means the new build cannot start
// at all, so the update is rolled back automatically.
const maxAttempts = 3

// Paths lists every file involved in an upgrade; they all live in the
// **directory of the executable**. Deliberately not the CWD: a service-style
// deployment may run with the working directory set to / or to any other path,
// and using the CWD would drop the staged file somewhere else and break the
// swap entirely.
type Paths struct {
	Dir     string // directory holding the executable
	Current string // the binary that is running now   artex-insbhrs      / artex-insbhrs.exe
	New     string // the staged new version           artex-insbhrs.new  / artex-insbhrs.new.exe
	Sum     string // the sha256 (hex) of the new one   artex-insbhrs.new.sha256 / artex-insbhrs.new.exe.sha256
	Old     string // the old version backed up before the swap  artex-insbhrs.old / artex-insbhrs.old.exe
	Marker  string // the upgrade state marker         artex-insbhrs.upgrade.json
}

// ResolvePaths derives every upgrade path from the running executable.
//
// On Windows the .new/.old names must keep the .exe suffix as well, otherwise
// both the smoke test and the execution after the swap fail; the extension is
// therefore stripped and re-appended so the naming stays symmetric across
// platforms.
func ResolvePaths() (Paths, error) {
	exe, err := os.Executable()
	if err != nil {
		return Paths{}, fmt.Errorf("locate the executable: %w", err)
	}
	if resolved, err := filepath.EvalSymlinks(exe); err == nil {
		exe = resolved
	}
	dir := filepath.Dir(exe)
	name := filepath.Base(exe)
	ext := filepath.Ext(name) // ".exe" on Windows, usually empty on Unix
	stem := strings.TrimSuffix(name, ext)

	join := func(suffix string) string { return filepath.Join(dir, stem+suffix+ext) }
	return Paths{
		Dir:     dir,
		Current: exe,
		New:     join(".new"),
		Sum:     join(".new") + ".sha256",
		Old:     join(".old"),
		Marker:  filepath.Join(dir, stem+".upgrade.json"),
	}, nil
}

// marker records the progress of one swap, so that a new build that refuses
// to start can trigger an automatic rollback.
type marker struct {
	From     string `json:"from"`     // the version before the upgrade
	To       string `json:"to"`       // the target version
	Attempts int    `json:"attempts"` // how many starts were attempted after the swap
	StagedAt int64  `json:"staged_at"`
}

func readMarker(path string) (marker, bool) {
	b, err := os.ReadFile(path)
	if err != nil {
		return marker{}, false
	}
	var m marker
	if json.Unmarshal(b, &m) != nil {
		return marker{}, false
	}
	return m, true
}

func writeMarker(path string, m marker) error {
	b, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(path, b, 0o644)
}

// cleanStaged removes the staged file. A successful swap, a failed
// verification and a user cancellation all go through it, so that a leftover
// artex-insbhrs.new is not retried on the next start.
func cleanStaged(p Paths) {
	_ = os.Remove(p.New)
	_ = os.Remove(p.Sum)
}

// CompareVersions compares two version numbers and returns -1/0/1
// (a<b / a==b / a>b). ok=false means at least one side is not a comparable
// version number (for example a local development build "dev", or the
// "0.3.7-2-gabc1234-dirty" produced by git describe); the caller should then
// disable the one-click update, otherwise it would "upgrade" a work-in-progress
// build to a formal release and overwrite uncommitted changes.
func CompareVersions(a, b string) (int, bool) {
	av, aok := parseVersion(a)
	bv, bok := parseVersion(b)
	if !aok || !bok {
		return 0, false
	}
	for i := range 3 {
		if av[i] != bv[i] {
			if av[i] < bv[i] {
				return -1, true
			}
			return 1, true
		}
	}
	return 0, true
}

// parseVersion parses a version number of the form "v0.3.7" / "0.3.7" into a
// [3]int.
//
// Only a clean three-part version is accepted: for non-tag builds build.sh
// uses git describe, which produces suffixed versions such as
// "0.3.7-2-gabc1234"; those must be judged as not comparable instead of being
// taken for 0.3.7 - otherwise a development build is either mistaken for
// "already up to date" or overwritten by a formal release.
func parseVersion(s string) ([3]int, bool) {
	s = strings.TrimSpace(s)
	s = strings.TrimPrefix(s, "v")
	if s == "" {
		return [3]int{}, false
	}
	parts := strings.Split(s, ".")
	if len(parts) != 3 {
		return [3]int{}, false
	}
	var out [3]int
	for i, p := range parts {
		n, err := strconv.Atoi(p)
		if err != nil || n < 0 {
			return [3]int{}, false
		}
		out[i] = n
	}
	return out, true
}

// InDocker reports whether the process runs inside a container. Under Docker
// the swap writes to the container's writable layer, and `docker compose up -d`
// recreating the container falls back to the version shipped in the image -
// that is the expected behaviour (the user is pulling a new image anyway), but
// the frontend has to be able to explain it that way.
func InDocker() bool {
	if _, err := os.Stat("/.dockerenv"); err == nil {
		return true
	}
	b, err := os.ReadFile("/proc/1/cgroup")
	if err != nil {
		return false
	}
	s := string(b)
	return strings.Contains(s, "docker") || strings.Contains(s, "containerd")
}
