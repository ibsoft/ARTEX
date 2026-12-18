package agent

import (
	"log"
	"path/filepath"

	"github.com/Autumn-27/norma/agentcore"
	"github.com/Autumn-27/norma/noaadapter"
)

// noaWarn returns a diagnostics sink tagging non-fatal noa messages with the
// session, routed through the package logger (agents have no per-instance one).
func noaWarn(session string) func(string) {
	return func(msg string) { log.Printf("[noa] %s: %s", session, msg) }
}

// noa is the "model-driven context compaction" mechanism introduced in norma
// v0.4.0, offered as a platform experimental feature toggled by the user in the
// system settings. It is mutually exclusive with the built-in compaction:
// noaadapter.Enable is the only entry point, and it attaches the context
// takeover handler (Compactor), the Compress tool and the three resident
// prompt sections in one go — not calling Enable means it is off (the built-in
// compaction keeps working). The toggle is resolved by the noaEnabledFn each
// agent injects and read once per run, so switching it only affects runs started
// afterwards and does not require rebuilding the agent.

// enableNoa wires noa into opts when the resolver reports it enabled.
// archiveRoot is the persistent base directory for the compaction originals
// (taken from the global workDir; every agent lands under <workDir>/noa, so it
// is not scattered across task/intent directories), and sessionID names the
// archive subdirectory under it (globally unique, so no collision inside the
// same base directory).
//
// noa is an experimental feature: a failed attach must not interrupt the real
// task. Errors are reported through onWarn and fall back to the built-in
// compaction. On success opts.Compaction is cleared so agentcore does not warn
// about "two context managers set at the same time".
func enableNoa(opts *agentcore.Options, enabled func() bool, archiveRoot, sessionID string, onWarn func(string)) {
	if enabled == nil || !enabled() {
		return
	}
	if opts.OnWarn == nil {
		opts.OnWarn = onWarn
	}
	if err := noaadapter.Enable(opts, noaadapter.Options{
		ArchiveBaseDir: filepath.Join(archiveRoot, "noa"),
		SessionID:      sessionID,
		OnWarn:         onWarn,
	}); err != nil {
		if onWarn != nil {
			onWarn("noa compaction could not be enabled, falling back to the built-in compaction: " + err.Error())
		}
		return
	}
	// The Compactor overrides Compaction, but agentcore warns every time when
	// both are present; clear it explicitly.
	opts.Compaction = nil
}
