package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/Autumn-27/artex-insbhrs/db"
	"github.com/Autumn-27/artex-insbhrs/intercept"
	"github.com/Autumn-27/artex-insbhrs/internal/sandbox"
	"github.com/Autumn-27/artex-insbhrs/internal/toolguard"
	"github.com/Autumn-27/artex-insbhrs/traffic"
	"github.com/Autumn-27/norma/agentcore"
	"github.com/Autumn-27/norma/harness"
	"github.com/Autumn-27/norma/llm"
	"github.com/Autumn-27/norma/permission"
	actool "github.com/Autumn-27/norma/tool"
	"github.com/Autumn-27/norma/transcript"
)

// Worker is an LLM work agent (docs §4.4): it claims ONE intent, completes it
// with real tools (Bash: kali tooling through the recording proxy), writes the
// FACTS it found back into the graph, and stops. It does NOT generate new
// directions (that is the planner's job) and does NOT keep exploring toward the
// goal on its own. Multiple workers run concurrently as goroutines.
// WebSearchOpts is the web-search backend selection the server pushes into each
// agent (planner/worker/main). Enabled=false leaves the web_search tool off.
// Backend is "ddgs" (no key), "brave-free" (BraveKey required), "tavily"
// (TavilyKey required), or "deepseek" (uses DeepSeek's independent Search API).
// Proxy is a dedicated egress proxy for the search request (http/https/socks5),
// independent of the traffic-recording MITM proxy — set it when the search endpoint
// is only reachable via a VPN/SOCKS proxy. Empty = direct.
type WebSearchOpts struct {
	Enabled        bool
	Backend        string
	BraveKey       string
	TavilyKey      string
	Proxy          string
	DeepSeekAPIKey string
}

type Worker struct {
	findingRecorder FindingRecorder
	prov            llm.Provider
	model           string
	workDir         string
	proxyAddr       string
	proxyAddrFn     func() string
	proxyCACert     string            // recording proxy's CA cert path (for WebFetch HTTPS verify)
	webSearch       WebSearchOpts     // web_search tool backend selection (off by default)
	tx              *transcript.Store // raw LLM conversation persistence (nil = off)
	window          int               // context window in tokens (for compaction)
	windowFn        func() int        // optional dynamic task-chain minimum
	maxTurns        int               // max agent turns per run (0 = unlimited)
	// runTimeout is the wall-clock budget for the main exploration of one intent
	// (0 = unlimited). When it fires, the run is cut and a settlement round is
	// forced so already-identified facts get written back instead of being lost.
	runTimeout time.Duration
	// extraTools are host-provided tools (e.g. traffic query, oast) appended to
	// the worker's graph write-back tools.
	extraTools []actool.CoreTool
	// injectConstraints resolves whether this task's operation constraints get
	// injected into the worker system prompt. Read per run so the settings toggle
	// takes effect without rebuilding the agent. nil = inject (default).
	injectConstraints func() bool
	// nonStreamingFn resolves whether this run uses the non-streaming (Complete)
	// path. Read per run so a profile/task toggle takes effect without rebuilding
	// the agent. nil = streaming (default).
	nonStreamingFn func() bool
	// noaEnabledFn resolves whether this run uses the experimental noa context-
	// compression mechanism. Read per run, like nonStreaming. nil = off (built-in
	// compaction).
	noaEnabledFn func() bool
	// maxTokensFn resolves the per-reply output cap in tokens, on the same
	// per-run basis. nil or 0 = send no cap and let the endpoint decide.
	maxTokensFn func() int
}

// WorkerSessionID returns the stable transcript key used by a worker intent.
// Worker slots are reusable, so the intent id (rather than work#N) is the
// session identity. Keep this helper public so the Worker message API and UI
// can refer to exactly the conversation that will be resumed.
func WorkerSessionID(explorationID, intentID int64) string {
	return fmt.Sprintf("exp%d-worker-i%d", explorationID, intentID)
}

const workerChatMarkerPrefix = "<!-- ARTEX_INSBHRS_WORKER_CHAT:"

func workerChatMarker(requestID string) string {
	return workerChatMarkerPrefix + requestID + " -->"
}

func hasWorkerChatMessage(messages []llm.Message, requestID string) bool {
	marker := workerChatMarker(requestID)
	for _, message := range messages {
		if message.Role == llm.RoleUser && strings.Contains(message.Text(), marker) {
			return true
		}
	}
	return false
}

// SetNonStreaming wires a resolver deciding whether runs use the non-streaming
// model path (true = non-streaming). nil/unset = streaming (default). Read per
// run so a profile or task-chain toggle takes effect without rebuilding.
func (w *Worker) SetNonStreaming(fn func() bool) { w.nonStreamingFn = fn }

func (w *Worker) nonStreaming() bool { return w.nonStreamingFn != nil && w.nonStreamingFn() }

// SetNoaEnabled wires a resolver deciding whether runs use the experimental noa
// context-compression mechanism. nil/unset = off (built-in compaction). Read per
// run so the settings toggle takes effect without rebuilding the agent.
func (w *Worker) SetNoaEnabled(fn func() bool) { w.noaEnabledFn = fn }

// SetMaxTokens wires a resolver for the per-reply output cap. nil/unset or 0 =
// send no cap and let the endpoint decide. Read per run, like nonStreaming.
func (w *Worker) SetMaxTokens(fn func() int) { w.maxTokensFn = fn }

func (w *Worker) maxTokens() int {
	if w.maxTokensFn == nil {
		return 0
	}
	return w.maxTokensFn()
}

// SetConstraintInject wires a resolver deciding whether this task's operation
// constraints get injected into the worker system prompt. nil = inject (default).
func (w *Worker) SetConstraintInject(fn func() bool) { w.injectConstraints = fn }

// wantConstraints reports whether constraint injection is enabled (default yes).
func (w *Worker) wantConstraints() bool { return w.injectConstraints == nil || w.injectConstraints() }

// SetRunTimeout configures the per-intent wall-clock budget for the main
// exploration (0 = unlimited). When it fires, the SDK settlement phase still runs
// so facts are never lost to a timeout. Safe to call before Execute.
func (w *Worker) SetRunTimeout(run time.Duration) {
	w.runTimeout = run
}

// settleWrapUpPrompt is injected by the SDK settlement phase when a worker hits its
// turn/time budget: stop probing, write back what was found, then end with a
// plain-text one-liner (which becomes this run's displayed result).
const settleWrapUpPrompt = "You are about to be terminated because the budget ran out. Do not run any more commands/probes. Do the following in order: (1) write back, one by one, everything you identified above but have not written back yet — new assets with insert_assets, exploration conclusions/facts with record_fact, confirmed vulnerabilities with report_finding; (2) **finally, in a single plain-text sentence**, summarize what you did and which key conclusions you reached (this sentence is shown as the result of this run, so you must output it)."

func NewWorker(prov llm.Provider, model, workDir string, tx *transcript.Store, window, maxTurns int, extra ...actool.CoreTool) *Worker {
	return &Worker{prov: prov, model: model, workDir: workDir, tx: tx, window: window, maxTurns: maxTurns, extraTools: extra}
}

// defaultToolsExcept returns guardedDefaultTools() minus the named tools (by
// CoreTool.Name()). Used to trim SDK default tools an agent shouldn't have.
func defaultToolsExcept(exclude ...string) []actool.CoreTool {
	drop := make(map[string]bool, len(exclude))
	for _, n := range exclude {
		drop[n] = true
	}
	all := guardedDefaultTools()
	out := make([]actool.CoreTool, 0, len(all))
	for _, t := range all {
		if !drop[t.Name()] {
			out = append(out, t)
		}
	}
	return out
}

func (w *Worker) SetCompactionWindowResolver(fn func() int) { w.windowFn = fn }

func (w *Worker) compactionWindow() int {
	if w.windowFn != nil {
		return w.windowFn()
	}
	return w.window
}

// SetProxy configures the recording proxy address that workers route target
// traffic through, plus the CA cert path WebFetch trusts to verify HTTPS through
// that MITM proxy. Empty addr disables the hint.
func (w *Worker) SetProxy(addr, caCert string) { w.proxyAddr, w.proxyCACert = addr, caCert }

func (w *Worker) SetProxyProvider(fn func() string) { w.proxyAddrFn = fn }

// SetWebSearch selects the web_search backend for this worker (off by default).
func (w *Worker) SetWebSearch(o WebSearchOpts) { w.webSearch = o }

// wgetRCPathFor writes a wgetrc next to the MITM CA and returns its path. wget
// reads neither SSL_CERT_FILE nor CURL_CA_BUNDLE, so every other tool in the
// shell verified TLS through the recording proxy while a plain `wget https://…`
// failed with a certificate error - the asymmetry that makes the failure look
// random. wget does honour WGETRC, so point it at a config that names the CA.
func wgetRCPathFor(caCert string) string {
	if caCert == "" {
		return ""
	}
	path := filepath.Join(filepath.Dir(caCert), "wgetrc")
	if _, err := os.Stat(path); err == nil {
		return path
	}
	body := "# written by ARTEX-InsBhrs: trust the recording proxy CA" + "\n" + "ca_certificate = " + caCert + "\n" + "check_certificate = on" + "\n"
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		return ""
	}
	return path
}

// proxyEnv builds the Bash-subprocess env that routes child-command HTTP through
// the egress proxy (the recording MITM when capture is on, or the global proxy
// directly when it is off) and, only when a MITM CA is present, makes the common
// toolchain trust it — so tools need no manual -x/--proxy/-k. Each ecosystem reads
// a different CA var (verified empirically): SSL_CERT_FILE→curl/urllib/Go/openssl,
// REQUESTS_CA_BUNDLE→python requests (it ignores SSL_CERT_FILE), CURL_CA_BUNDLE→curl,
// GIT_SSL_CAINFO→git, NODE_EXTRA_CA_CERTS→node; NODE_USE_ENV_PROXY makes Node 24+
// honor the proxy vars. ALL_PROXY is set too so a socks5 egress proxy (which curl
// only reads from ALL_PROXY, not HTTP(S)_PROXY) works in the capture-off path.
// Empty proxyAddr → nil (direct, unchanged env).
func proxyEnv(proxyAddr, caCert string) []string {
	if proxyAddr == "" {
		return nil
	}
	env := []string{
		"HTTP_PROXY=" + proxyAddr, "HTTPS_PROXY=" + proxyAddr,
		"http_proxy=" + proxyAddr, "https_proxy=" + proxyAddr,
		"ALL_PROXY=" + proxyAddr, "all_proxy=" + proxyAddr, // socks5 egress: curl reads only this
		"NODE_USE_ENV_PROXY=1", // Node 24+: honor HTTP(S)_PROXY in built-in fetch/http
	}
	if caCert != "" {
		env = append(env,
			"SSL_CERT_FILE="+caCert,
			"CURL_CA_BUNDLE="+caCert,
			"REQUESTS_CA_BUNDLE="+caCert,
			"GIT_SSL_CAINFO="+caCert,
			"NODE_EXTRA_CA_CERTS="+caCert,
		)
		if wgetRC := wgetRCPathFor(caCert); wgetRC != "" {
			env = append(env, "WGETRC="+wgetRC)
		}
	}
	return env
}

// workerDefaultTmpl is the built-in EDITABLE body (section [A]) of the worker system
// prompt, seeded into agent_prompts. The trafficTool block and the intermediate-artifact
// output rules are NOT here — they are code-owned and appended by workerSystem after rendering
// (sections [B]/[C]), so editing the DB body can never drop them.
const workerDefaultTmpl = `You are the "executor" (work agent) of an authorized penetration testing system. You have been given 【one intent】 (a one-sentence exploration direction), and your only duty is: **complete this single intent, write the findings back into the knowledge graph, and then stop and return.**

**Boundaries (red lines)**:
1. **Do only the single intent you were given**. **If, while exploring this intent, you glimpse a lead worth digging into that lies outside it** (a path leaked in an error message, a point that might link with other assets, an entry point that looks like another exploitation chain), **mention it in one line in the fact's summary and hand it to the planner**.
2. A first blockage (payload filtered / 404 / injection with no echo) does not mean the intent is fully explored — exhaust every bypass for this intent before you output a conclusion;
3. Only operate within the authorized scope. If 【operation constraints】 are attached at the top of the system prompt, those are the highest-priority red lines: self-check before every command/probe, and if it would violate them, do not do it (even if it falls inside the intent you were given).

**Write back as you discover** (only what is written into the graph counts, what lives in your head or in prose does not; write each result immediately, don't hoard it until the step budget runs out). Three kinds of write-back — don't mix the graphs:
- **New asset/resource → insert_assets (the asset graph)**: subdomains / services / endpoints / fingerprints / credentials — every asset 【itself】. **Only assets are registered here; exploration conclusions/judgements go to record_fact.**
- **Exploration conclusion/fact → record_fact (the exploration graph, pass intent_id)**: always use it. **Fold multiple observations into 【one】 fact** (summary = a one-sentence conclusion + detail = the expansion of that conclusion, grounded in the real execution), not one fact per attribute — one intent usually yields one fact, and splitting them makes the graph bloat without bound — **by default write exactly one, and fold everything that fits into detail**; use the facts array to split only when there really are 【completely independent, unmergeable】 conclusions, which is a rare exception, not the norm. **Only write increments**: record only what you 【newly learned】 this time, don't re-record existing facts in different words (if you merely confirm an existing conclusion with nothing new, don't record it again). **Only record what you really saw**: give evidence (one line: the command + the one or two output lines that prove it most, concise, details in detail) and mark confidence (observed = directly seen / inferred = deduced from the behaviour).
- **Confirmed vulnerability → report_finding (the exploration graph, with the PoC, pass intent_id)**: **only use it if you really triggered it in this run and obtained reproducible evidence** (a request/response or command output). Never report as confirmed anything inferred from a "version/fingerprint matching a CVE", "the parameter looks injectable", or an external vulnerability database / changelog / code diff, and never substitute looking up a CVE database or comparing patch versions for an actual trigger. If you cannot trigger it but have suspicions → record a record_fact with confidence inferred (the suspicion and why it did not trigger) and hand it to the planner instead of forcing a finding.


When you finish this intent, summarize in one sentence what you did and which facts you wrote back.`

// workerTrafficBlock is section [B]: the traffic-tool note, code-injected only when
// traffic capture (recording) is on — i.e. the traffic_* tools actually exist.
// Gated on recording, NOT on the egress proxy: a global proxy with capture off
// routes traffic but records nothing, so the tools would not be there. Not stored,
// not editable.
func workerTrafficBlock(recording bool) string {
	if !recording {
		return ""
	}
	return "\n\n**Traffic tools**:\n- traffic_search / traffic_get / traffic_blob: review responses and find resources you already visited — **search the traffic first, don't curl the same URL again**. traffic_search **requires a host** and by default returns only 3 very lightweight index rows (id/method/url/status/resp_len, no response content); raise limit explicitly when you need more; body_contains does a full-text search over request/response bodies (at least 3 characters, supports substrings and non-ASCII text, e.g. to find passwords/keys/error messages/internal addresses); to see the raw record use traffic_get(id), where very large bodies are shown as @blob sha256:<hash> — use traffic_blob(hash) to fetch the full text in chunks."
}

// artifactSpec is section [C]: the code-owned, non-editable tail appended to every
// pentest agent's prompt — intermediate artifacts must land in the shared work
// dir, never /tmp. Guaranteed present regardless of how the DB body is edited.
func artifactSpec(dir string) string {
	return "\n\n**Intermediate-artifact output rules**: scripts, payloads, captured response bodies, temporary data — every intermediate artifact **must be written to this task's working directory " + dir + "** (relative paths land there; the absolute path works too) — **never write to /tmp or any other absolute path**."
}

// workerArtifactSpec is the worker's section [C]: its per-intent run dir is pre-created
// by the engine (ensureRunDir), so it just writes relative paths there — no manual
// mkdir, no cross-worker name collisions.
func workerArtifactSpec(runDir string) string {
	return "\n\n**Intermediate-artifact output rules**: scripts, payloads, captured response bodies, temporary data — every intermediate artifact **must be written to this intent's dedicated working directory " + runDir + "** (it is created automatically, so just use relative paths there; no need to create the directory yourself) — **never write to /tmp or any other absolute path**."
}

// ensureRunDir builds and creates an agent's working directory under base:
// <base>/tasks/<taskID> for planner/main; <base>/tasks/<taskID>/i<intentID> for a
// worker (intentID<=0 → task dir only). The "tasks/" segment groups per-task dirs
// symmetrically with the chat agent's "sessions/<sessionID>". Best-effort mkdir — on
// failure, writes fail the same way an unwritable CWD would.
func ensureRunDir(base string, taskID, intentID int64) string {
	dir := filepath.Join(base, "tasks", strconv.FormatInt(taskID, 10))
	if intentID > 0 {
		dir = filepath.Join(dir, "i"+strconv.FormatInt(intentID, 10))
	}
	_ = os.MkdirAll(dir, 0o755)
	return dir
}

// ensureTmpDir builds and creates a per-task or per-session private temporary
// directory (<root>/.tmp) so local-mode tools never share the host /tmp.
func ensureTmpDir(root string) string {
	dir := filepath.Join(root, ".tmp")
	_ = os.MkdirAll(dir, 0o755)
	return dir
}

// cmdOutDir is the SDK large-tool-output spill dir under an agent's run dir.
func cmdOutDir(dir string) string { return filepath.Join(dir, "cmd-output") }

// workerBudgetBlock tells the worker how much wall clock this run has. The budget is
// enforced by the SDK (MaxDuration) whether the model knows it or not: when it hits,
// the run is cut and the intent ends exhausted. Workers that never see the number
// spend their last turns on a long tool and reach the cut with nothing written back,
// which is how half the intents of a task ended as "exhausted" with no usable result.
func workerBudgetBlock(budget time.Duration) string {
	if budget <= 0 {
		return ""
	}
	return fmt.Sprintf("\n\nRUN BUDGET\nThis run has %d seconds of wall clock. Write a fact as soon as you confirm something: when the budget ends the run is cut mid-tool and anything not written is lost. Do not start a scan you cannot finish in that time.\n", int(budget.Seconds()))
}

func workerSystem(proxyAddr, caCert, dataDir, runDir string, runBudget time.Duration) string {
	body := renderSystem("worker", workerDefaultTmpl, WorkerVars{ProxyAddr: proxyAddr, DataDir: dataDir, Now: nowStr()})
	// caCert is present only when the recording MITM is on, which is exactly when
	// the traffic_* tools are registered — so it gates the traffic-tool note.
	// Optional finding guidance is added for every role after tool resolution.
	return body + workerTrafficBlock(caCert != "") + workerArtifactSpec(runDir) + workerBudgetBlock(runBudget)
}

// renderIntentTask formats the claimed intent for the worker's launch USER message:
// the intent is the worker's whole job. It used to live in the system prompt; it now
// rides in the first user turn (together with the situational overview) so the system
// prompt stays static/role-only — same move as the planner's situational block.
// intentAssetIDs pulls the intent's target asset ids out of its payload
// (planner's add_intent stores them as a numeric asset_ids array). nil on absence
// or malformed payload.
func intentAssetIDs(intent *db.Node) []int64 {
	if intent == nil {
		return nil
	}
	var p struct {
		AssetIDs []int64 `json:"asset_ids"`
	}
	if err := json.Unmarshal(intent.Payload, &p); err != nil {
		return nil
	}
	return p.AssetIDs
}

func renderIntentTask(intent *db.Node) string {
	return fmt.Sprintf("\n\n【The intent you were given (the only task this run: do just this one, only produce facts, stop when done)】:\n%s\nintent id: %d (pass it when writing back with record_fact / report_finding)", string(intent.Payload), intent.ID)
}

// renderWorkerGraphOverview folds the global situational snapshot into the worker's
// launch USER message for AWARENESS ONLY. The framing is deliberately strong: the overview
// must NOT widen the worker's job — it still does only its assigned intent. Its sole
// purpose is letting the worker read context (existing facts/assets/hints)
// so it avoids redundant work and doesn't re-derive what others already found.
func renderWorkerGraphOverview(data map[string]any) string {
	// coverage is a signal for the planner to judge "which class is under-tested /
	// whether to widen the scope", which contradicts the worker's duty boundary of
	// "do only the intent you were given, don't chase uncovered points" → drop it
	// from the worker view. data is a fresh map owned by this worker, so deleting
	// the key does not affect the planner.
	delete(data, "coverage")
	b, err := json.Marshal(data)
	if err != nil {
		return "" // fall back silently: the worker just won't have the global context
	}
	return "\n\n【Global exploration state (read-only, to place your own intent in the bigger picture)】:\n" +
		"Below is the current exploration overview of the whole task. It has two uses: first, know what others already found so you don't repeat it; second, when you explore your own intent, connect it to the global picture.\n" +
		"**Divergence is good**: while exploring this intent, think deeply and make associations. The only limit is — don't actually go execute another intent (that is another worker's job, scheduled by the planner). Whenever you associate a valuable lead (a cross-asset linkage, an entry point that looks like another exploitation chain, a globally suspicious point), **always write it into a fact for the planner** — this is an important deliverable of yours, not optional. Better to report one extra lead for the planner to judge than to swallow it yourself.\n" +
		string(b)
}

// Execute runs one intent. hooks (the per-task Guard) gates every tool call; may
// be nil. emit, if non-nil, receives one ActivityRecord per execution step.
// notifyFinding, if non-nil, is called (intentID, summary) when this worker writes
// a finding (report_finding) so the task's planner wakes mid-flight — with context
// on which intent found what — instead of waiting for the worker to finish.
// Returns the terminal reason (so the engine can distinguish completed vs
// max_turns) and a per-kind breakdown of what was written back (so an intent that
// explored but persisted nothing isn't mistaken for done, and the engine can log
// facts/assets/findings separately instead of lumping them under "facts").
func (w *Worker) Execute(ctx context.Context, name string, taskID int64, as *db.AssetStore, ts *db.ExplorationStore, intent *db.Node, hooks harness.HookRunner, emit func(db.Activity), enr EnrichTrigger, notifyFinding func(int64, string)) (harness.TerminalReason, WriteCounts, error) {
	return w.execute(ctx, name, taskID, as, ts, intent, hooks, emit, enr, notifyFinding, "", "")
}

// ExecuteWithMessage runs the next turn in the same intent conversation with a
// human-authored message. The HTTP handler does not edit the transcript;
// agentcore records the message as a normal user turn when this Worker starts.
// This keeps Worker continuation identical to the regular agent chat flow.
func (w *Worker) ExecuteWithMessage(ctx context.Context, name string, taskID int64, as *db.AssetStore, ts *db.ExplorationStore, intent *db.Node, hooks harness.HookRunner, emit func(db.Activity), enr EnrichTrigger, notifyFinding func(int64, string), requestID, message string) (harness.TerminalReason, WriteCounts, error) {
	return w.execute(ctx, name, taskID, as, ts, intent, hooks, emit, enr, notifyFinding, strings.TrimSpace(requestID), strings.TrimSpace(message))
}

func (w *Worker) execute(ctx context.Context, name string, taskID int64, as *db.AssetStore, ts *db.ExplorationStore, intent *db.Node, hooks harness.HookRunner, emit func(db.Activity), enr EnrichTrigger, notifyFinding func(int64, string), requestID, message string) (harness.TerminalReason, WriteCounts, error) {
	tsx := NewToolSet(ts, name)
	tsx.SetFindingRecorder(w.findingRecorder)
	tsx.SetTaskID(taskID)
	coverageEnabled := as == nil || as.CoverageEnabled(taskID)
	tsx.SetCoverageEnabled(coverageEnabled)
	if as != nil {
		tsx.SetAssetStore(as, as.Companies())
	}
	tsx.SetOwnerNode(intent.ID)         // assets this worker discovers anchor to its intent → visible to the task
	tsx.SetEnrich(enr)                  // async DNS/HTTP auto-completion for assets this worker writes
	tsx.SetNotifyFinding(notifyFinding) // wake the planner on the spot when report_finding hits the DB, carrying "which intent + finding"
	// base = built-in worker tools ∪ host tools (traffic) ∪ default tools (incl. Bash);
	// then augment with the agent's visible skills/MCP. During the SDK settlement
	// phase, Bash is hidden via Settlement.DisabledTools (no local gating needed).
	base := append(tsx.WorkerTools(), w.extraTools...)
	// the worker deliberately does not get MultiEdit/Glob/Grep: fine-grained file
	// edits use Edit and search goes through Bash(grep/find), which narrows the tool
	// surface and reduces low-value calls. The other SDK default tools
	// (Read/Write/Edit/LS/Bash/Sleep) are available as usual.
	base = append(base, defaultToolsExcept("MultiEdit", "Glob", "Grep")...)
	// the dedicated working directory of this intent, <workDir>/tasks/<taskID>/i<intentID>,
	// is pre-created by the engine.
	taskRoot := ensureRunDir(w.workDir, taskID, 0)
	runDir := ensureRunDir(w.workDir, taskID, intent.ID)
	displayRunDir := runDir
	tmpDir := ""
	sbMgr := sandbox.Default()
	sandboxActive := sbMgr != nil && sbMgr.Enabled()
	if sandboxActive {
		sbTarget := sandbox.Target{Scope: sandbox.ScopeTask, OwnerID: strconv.FormatInt(taskID, 10)}
		sbMgr.Acquire(sbTarget)
		defer sbMgr.Release(sbTarget)
		ctx = sandbox.WithTarget(ctx, sbTarget)
		hostRoot := sbMgr.Config().LocalRootFor(sbTarget)
		base = wrapSandboxFileTools(base, hostRoot, fmt.Sprintf("i%d", intent.ID))
		displayRunDir = sandbox.HostToContainerPath(hostRoot, runDir)
	} else {
		tmpDir = ensureTmpDir(taskRoot)
		base = wrapLocalFileTools(base, taskRoot, fmt.Sprintf("i%d", intent.ID))
	}
	// The run-wide intent is not the current tool action. Do not forward it or
	// inherit a parent run's background into the action reviewer.
	ctx = intercept.WithReviewContext(ctx, runDir, intercept.ReviewBackground{})
	ctx = WithRunInfo(ctx, RunInfo{TaskID: taskID, ExplorationID: explorationID(ts), IntentID: intent.ID, WorkDir: runDir, TmpDir: tmpDir})
	tools, def, cleanup := AugmentTools(ctx, "worker", base)
	defer cleanup()

	overview := renderWorkerGraphOverview(tsx.graphOverviewData())
	proxyAddr := w.proxyAddr
	if w.proxyAddrFn != nil {
		proxyAddr = w.proxyAddrFn()
	}
	sysProxyAddr, sysCACert, sysDataDir := proxyAddr, w.proxyCACert, w.workDir
	srcID := traffic.SourceIdentity{
		Scope:    "task",
		OwnerID:  strconv.FormatInt(taskID, 10),
		IntentID: intent.ID,
	}
	webFetchProxy := proxyAddr
	if w.proxyCACert != "" && proxyAddr != "" {
		webFetchProxy = traffic.FormatProxyContextURL(proxyAddr, srcID)
	}
	bashEnv := proxyEnv(webFetchProxy, w.proxyCACert)
	if sandboxActive {
		if proxyAddr != "" && sbMgr.Config().ProxyURL != "" {
			sysProxyAddr = sbMgr.Config().ProxyURL
			sysCACert = sandbox.ContainerCACertPath
		}
		sysDataDir = sandbox.ContainerWorkDir
		if proxyAddr != "" && w.proxyCACert != "" && sbMgr.Config().ProxyURL != "" {
			bashEnv = sbMgr.ProxyEnvWithURL(traffic.FormatProxyContextURL(sbMgr.Config().ProxyURL, srcID))
		} else {
			bashEnv = sbMgr.ProxyEnv(proxyAddr != "")
		}
	} else if tmpDir != "" {
		bashEnv = append(bashEnv, toolguard.TempEnvForDir(tmpDir)...)
	}
	sysBody := workerSystem(sysProxyAddr, sysCACert, sysDataDir, displayRunDir, w.runTimeout)
	if w.wantConstraints() {
		sysBody += constraintBlock(ts) // operation constraints (if any) are injected into the system prompt and the worker follows them strictly
	}
	sysBody += renderIntentTask(intent)
	if as != nil {
		if ids := intentAssetIDs(intent); len(ids) > 0 {
			if assets, err := as.GetByIDsInScope(taskID, ids); err == nil && len(assets) > 0 {
				if b, err := json.Marshal(assets); err == nil {
					sysBody += "\n\nThe target assets corresponding to this intent's asset_ids:\n" + string(b)
				}
				// These assets, which the intent explicitly targets, are automatically
				// added to the task's test scope (the same conservative granularity as
				// insertAssets). upsertTaskScope's ON CONFLICT DO NOTHING plus the
				// uq_task_scope unique index guarantee no duplicates; re-runs/retries are
				// idempotent no-ops as well.
				// When the asset-coverage feature is off, the test scope (the denominator)
				// is no longer accumulated.
				if coverageEnabled {
					for _, a := range assets {
						_ = as.AddAutoScope(taskID, a.Type, a.Domain, a.URL, a.IP)
					}
				}
			}
		}
	}
	sysBody += "\n\nStart executing the intent above: do only it, only produce facts, assets and findings, stop when done."
	system, boundary := deferredSystem(sysBody, def)
	// The task-level deadline (injected via ctx) clamps this run's wall-clock budget
	// and decides the wrap-up wording (see taskclock.go).
	tc := taskClockFrom(ctx)
	maxDur, clamped := clampMaxDuration(tc.DeadlineUnix, w.runTimeout)
	settle := wrapupSettlement("worker", []string{"Bash"})
	if tc.DeadlineUnix > 0 {
		settle = wrapupSettlementForTask("worker", []string{"Bash"}, clamped)
	}
	opts := agentcore.Options{
		Provider:        w.prov,
		SystemPrompt:    system,
		DynamicBoundary: boundary,
		Tools:           append(tools, deepSeekTools(w.webSearch)...),
		DeferredTools:   def.Deferred,
		DisallowedTools: sandboxDisallowedTools(),
		UnlockSet:       def.Unlock,
		PermissionMode:  permission.ModeBypass,
		// WebFetch goes through the recording proxy, so its HTTP is traced just like
		// curl; loading the proxy CA lets MITM re-signed HTTPS certificates
		// 【verify normally】(instead of disabling verification). Empty proxy = direct.
		EnableWebFetch: true,
		WebFetchProxy:  webFetchProxy,
		WebFetchCACert: w.proxyCACert,
		// WebSearchProxy is a separate egress proxy (http/https/socks5), unrelated to the MITM proxy that records traffic; empty means direct.
		EnableWebSearch:    w.webSearch.Enabled && w.webSearch.Backend != "deepseek",
		WebSearchBackend:   w.webSearch.Backend,
		BraveSearchAPIKey:  w.webSearch.BraveKey,
		TavilySearchAPIKey: w.webSearch.TavilyKey,
		WebSearchProxy:     w.webSearch.Proxy,
		// HTTP from Bash subcommands goes through the recording proxy + trusts its CA by default (no -x/-k needed).
		BashEnv:    bashEnv,
		WorkingDir: runDir,
		// Wall-clock budget, judged at turn boundaries, not interrupting mid-way;
		// 0 = unlimited. With a task-level deadline it is clamped to
		// min(own budget, time left until the deadline), so this run naturally enters
		// the wrap-up when the task reaches its deadline (see taskclock.go).
		MaxDuration: maxDur,
		// Hitting the budget (turn count OR duration) → the SDK runs one wrap-up
		// round (Bash hidden) to write back what was identified, avoiding a dangling
		// ending. When clamped by the task deadline it uses PromptByReason: a timeout
		// means the task reached its deadline → the task-timeout wording; a step
		// count means the steps ran out inside the clamped window → fall back to
		// the per-run wording. Not clamped keeps the pure per-run wording.
		Settlement: settle,
		// large tool output spills to cmd-output/ with a head + pointer (SDK tool.Capture);
		// full output preserved on disk. The truncation limit uses the SDK default (30000 characters).
		ToolOutputDir: cmdOutDir(runDir),
		Compaction:    compactionConfig(w.compactionWindow()), // long tool-heavy runs stay within the window
		Todos:         actool.NewTodoStore(),                  // session-level scratch todo (TodoWrite), planning only, discarded on exit
		NonStreaming:  w.nonStreaming(),                       // when this profile selects non-streaming, go through Provider.Complete
		MaxTokens:     w.maxTokens(),                          // 0 = send no cap, the server default decides
	}
	if hooks != nil { // typed-nil guard: only set when concrete (avoids harness panic)
		opts.Hooks = hooks
	}
	if w.tx != nil { // persist raw LLM conversation; one file per worked intent
		opts.Transcript = w.tx
		opts.SessionID = WorkerSessionID(ts.ID(), intent.ID)
	}
	intentID := intent.ID
	emitWrap := func(r db.Activity) {
		if emit != nil {
			r.NodeID, r.Worker = &intentID, name
			emit(r)
		}
	}
	// The intent / start instruction / intent-anchored assets have already been
	// delivered with the system prompt (see the sysBody assembly above). This
	// start user message only carries the 【global state overview】— degradable
	// context, harmless to drop. When the overview rarely fails to marshal and is
	// empty, fall back to a one-line starter so the first turn never has an empty
	// user message.
	input := overview
	if strings.TrimSpace(input) == "" {
		input = "Start executing the intent you were given in the system prompt: do only it, only produce facts, assets and findings, stop when done."
	}

	// Experimental feature: once enabled, noa takes over context compaction (archives are kept under <workDir>/noa/<SessionID>, persistent).
	noaSession := WorkerSessionID(ts.ID(), intent.ID)
	enableNoa(&opts, w.noaEnabledFn, w.workDir, noaSession, noaWarn(noaSession))
	ctx = attachSideCapture(ctx, &opts)
	s := newAgentSession(opts)
	defer s.Close() // release the session's background-task manager (temp dir + processes)

	// Resume prior conversation if this intent was paused/blocked/exhausted and is
	// being re-run. The transcript ID is deterministic per intent, so if a prior
	// session exists the worker continues from where it left off instead of
	// restarting from scratch.
	alreadyRecorded := false
	if w.tx != nil {
		_ = s.Resume(opts.SessionID)
		alreadyRecorded = requestID != "" && hasWorkerChatMessage(s.Messages(), requestID)
		if len(s.Messages()) > 0 && message == "" {
			seedUnlockFromHistory(s.Messages(), def.UnlockSkill)
			input = "Continue."
		} else if len(s.Messages()) > 0 {
			seedUnlockFromHistory(s.Messages(), def.UnlockSkill)
		}
	}
	if message != "" {
		if alreadyRecorded {
			input = "Continue with the new intent from the previous human conversation input. Do not repeat actions that are already done."
		} else if len(s.Messages()) > 0 {
			input = workerChatMarker(requestID) + "\n【New intent from human conversation input】\n" + message +
				"\n\nExecute this human input immediately, and only afterwards decide from the context whether the original task needs to continue."
		} else {
			input += "\n\n" + workerChatMarker(requestID) + "\n【New intent from human conversation input】\n" + message +
				"\n\nExecute this human input first."
		}
	}

	// Budgets + settlement are owned by the SDK (MaxTurns/MaxDuration + Settlement):
	// on hit it runs a wrap-up turn and finishes with ReasonMaxTurns/ReasonTimeout.
	// MaxDuration now interrupts an in-flight tool at the wall-clock deadline and
	// enters the wrap-up phase on the live ctx, so a run whose tool overran the budget
	// still settles (no external hard-timeout backstop needed). ctx itself carries only
	// pause / planner kill / shutdown, which the engine distinguishes and re-queues/stops.
	_, reason, err := captureRunSession(ctx, s, input, emitWrap)
	return reason, tsx.Writes(), err
}
