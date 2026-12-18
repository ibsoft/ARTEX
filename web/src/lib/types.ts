// ARTEX-InsBhrs domain model — types used across the UI.
// Derived from the functional spec (section 7: key data shapes).

export type TaskStatus = "created" | "queued" | "running" | "paused" | "done" | "failed" | "timeout";
export type EngineMode = "exploring" | "paused" | "stalled" | "idle";

// Keep these limits aligned with db.MaxTaskRemarkRunes and db.MaxTaskWorkerCount.
export const MAX_TASK_REMARK_RUNES = 2000;
export const MAX_FINDING_REMARK_RUNES = 2000;
export const MAX_TASK_WORKER_COUNT = 50;

// Parse the optional worker-count input without silently changing invalid values.
// An empty field means 0 (use the global default); every other value must be an
// integer in the backend's accepted range.
export function parseWorkerCountInput(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return 0;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
  if (parsed < 0 || parsed > MAX_TASK_WORKER_COUNT) return null;
  return parsed;
}

export interface Task {
  numeric_id?: number; // Underlying numeric identity when demo route IDs use aliases.
  distinct_findings?: FindingDistinctStats;
  id: string;
  remark?: string;
  worker_count?: number; // Worker count for this task; 0/absent = use the global default
  worker_actual_count?: number; // Worker pool loops currently alive, including loops winding down after a scale-down
  worker_target_count?: number; // Number of Worker slots currently wanted
  name?: string; // Optional task name; empty/absent = unnamed, the UI falls back to the description
  category_id?: number;
  category_name?: string;
  pinned?: boolean;
  pinned_at?: string | null;
  description: string;
  goal: string;
  status: TaskStatus;
  no_result_seconds?: number;
  no_result_min_findings?: number;
  no_result_min_severity?: "" | "low" | "medium" | "high" | "critical";
  stop_reason?: string;
  created_at: string;
  created_unix?: number;
  completed_at?: string; // RFC3339 finish time (done/failed); "" if unfinished
  completed_unix?: number; // completed_at as unix seconds (0/undef if unfinished)
  last_activity_unix?: number; // unix seconds of the last activity (0/undef if none)
  run_seconds?: number; // backend-computed active runtime seconds
  active_run_seconds?: number; // completed running segments in seconds
  run_segment_started_unix?: number; // current running segment start; 0 when inactive
  paused?: boolean;
  pause_reason?: string;
  reconnect?: { attempt: number; max: number; next_at?: number; exhausted: boolean; last_error?: string };
  queued?: boolean;
  active?: boolean;
  in_flight?: number;
  findings?: { critical: number; high: number; medium: number; low: number }; // Registered findings, bucketed by severity
  last_activity?: string;
  stalled?: boolean;
  goals_total?: number;
  goals_met?: number;
  engine_mode?: EngineMode;
  tokens?: TokenTotal; // whole-task token consumption
  llm_profile_id?: number; // LLM profile used; absent = default profile
  llm_profile_ids?: number[]; // ordered task-level failover chain
  active_llm_profile_id?: number; // profile used by the next LLM call
  llm_failover_state?: "default" | "ready" | "chain_exhausted" | string;
  llm_failover_reason?: string;
  source_task_ids?: string[]; // directly related tasks inherited as read-only context
  archive_blocked_by_task_id?: string; // live direct dependent that must be archived first
  company_ids?: number[]; // associated company scopes; current company assets join the task at creation
  share_global_assets?: boolean; // opt-in global asset visibility; default false
  coverage_enabled?: boolean; // Asset coverage feature switch (fixed at creation, on by default); false = coverage is neither computed nor shown
  proxy_route?: TaskProxyRoute;
}

export interface TaskProxyRoute {
  mode: "inherit" | "direct" | "pool" | "proxy" | string;
  proxy_pool_id?: string;
  proxy_url?: string;
  effective_proxy?: string;
}

export interface TaskCategory {
  id: number;
  name: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskTemplate {
  id: number;
  name: string;
  description: string;
  goal: string;
  remark?: string; // Preset remark
  category_id?: number | null; // Preset category; null/absent = none
  intercept_rules?: AssetInterceptRuleInput[]; // Preset task-level block/allow rules
  worker_count?: number; // Preset Worker count; 0/absent = use the global default
  created_at: string;
  updated_at: string;
}

export interface DeleteTaskOptions {
  delete_assets: boolean;
  delete_traffic: boolean;
  delete_files: boolean;
  delete_findings: boolean;
  delete_llm_records: boolean;
}

export interface DeleteTaskResult {
  deleted: string;
  assets_deleted: number;
  assets_detached: number;
  traffic_deleted: number;
  files_deleted: boolean;
  findings_deleted: number;
  llm_records_deleted: number;
  cleanup_warning?: string;
}

export type TaskArchiveState =
  | "archive_queued"
  | "archiving"
  | "archive_failed"
  | "ready"
  | "restore_queued"
  | "restoring"
  | "restore_failed"
  | "delete_queued"
  | "deleting"
  | "delete_failed";

export interface TaskArchiveTokenStats {
  calls?: number;
  input_tokens?: number;
  output_tokens?: number;
  cache_read_tokens?: number;
  cache_write_tokens?: number;
}

export interface TaskArchive {
  id: number;
  task_id: number;
  state: TaskArchiveState;
  phase: string;
  progress: number;
  error?: string;
  warnings?: string[];
  format_version: number;
  sha256?: string;
  original_size: number;
  compressed_size: number;
  task_name: string;
  task_description: string;
  task_goal: string;
  original_status: TaskStatus;
  category_id?: number;
  category_name?: string;
  source_task_ids: number[];
  remaining_timeout_seconds: number;
  data_counts: Record<string, number>;
  aggregate_stats: {
    tokens?: TaskArchiveTokenStats;
    skills?: Record<string, number>;
    tools?: Record<string, number>;
    findings?: Record<string, number>;
  };
  archived_at?: string;
  requested_at: string;
  created_at: string;
  updated_at: string;
}

export interface TaskArchivePage {
  items: TaskArchive[];
  total: number;
  page: number;
  size: number;
}

export interface ArchiveBatchItem {
  id: string;
  archive_id?: number;
  ok: boolean;
  queued: boolean;
  error?: string;
}

// ---- Asset graph (global, shared across tasks) ----
export type AssetType =
  | "company"
  | "domain"
  | "ip"
  | "port"
  | "service"
  | "site"
  | "endpoint"
  | "parameter"
  | "tech"
  | "credential"
  | "data";

export type NodeState = "observed" | "confirmed" | "tombstoned";

export interface AssetNode {
  id: string;
  type: AssetType;
  name: string;
  key: string; // nkey
  value?: string;
  company_id?: string; // Owning company asset id; empty = unassigned
  state: NodeState;
  confidence: number; // 0..1
  attrs?: Record<string, unknown>;
  first_seen: string;
  last_seen: string;
}

export type AssetRel =
  | "owns"
  | "resolves"
  | "exposes"
  | "runs"
  | "serves"
  | "has_endpoint"
  | "has_param"
  | "fingerprinted"
  | "authenticates_as"
  | "reachable"
  | "has_subdomain";

export interface Edge {
  src: string;
  dst: string;
  rel: AssetRel | ExploreRel;
}

// Task asset view — server-side enriched, paginated.
export interface TaskAssetRef {
  id: string;
  name?: string;
  key: string;
  attrs?: Record<string, unknown>;
}

export interface TaskAssetItem extends AssetNode {
  techs?: TaskAssetRef[];
  auth?: TaskAssetRef[];
  params?: TaskAssetRef[];
}

export interface TaskAssetView {
  counts: Record<string, number>;
  total: number;
  items: TaskAssetItem[];
}

// ---- New unified asset model (new backend) ----
export type NewAssetType = "root_domain" | "ip" | "subdomain" | "app" | "service" | "endpoint";

export interface Asset {
  id: number;
  type: NewAssetType;
  company_id?: number;
  task_ids: number[];
  domain?: string;
  root_domain?: string;
  ip?: string;
  c_segment?: string;
  port?: number;
  icp?: string;
  bound_domains?: string[];
  open_ports?: { port: number; service?: string }[];
  record_type?: string;
  record_value?: string[] | string;
  bundle_id?: string;
  app_name?: string;
  category?: string;
  app_description?: string;
  app_icp?: string;
  url?: string;
  service_type?: string;
  service_name?: string;
  favicon_mmh3?: string;
  status_code?: number;
  content_length?: number;
  page_title?: string;
  technologies?: string[];
  auth?: Record<string, unknown>[];
  method?: string;
  params?: Record<string, unknown>[];
  extra?: Record<string, unknown>;
  last_seen: string;
  task_source?: string;
  task_source_summary?: string;
  task_source_node_id?: number;
}

export interface IntentAsset {
  intent_id: number | string;
  asset_id: number;
  type: NewAssetType;
  label: string;
  source: string;
  source_summary: string;
  source_node_id?: number;
  source_task_id: number;
  inherited: boolean;
}

export interface TaskAssetMutation {
  requested: number;
  attached: number;
  existing: number;
}

export interface TaskAssetScopeMutation {
  requested: number;
  assets_linked: number;
  assets_existing: number;
  scopes_added: number;
  scopes_existing: number;
}

// ---- Asset coverage graph (per task) ----
// One node of the force-directed "asset coverage graph". The key is unique:
// asset = "a:<id>", company = "c:<id>", root domain without an asset row =
// "r:<domain>". in_scope=false marks the grey context nodes that only draw lines.
export interface CoverageGraphNode {
  key: string;
  kind: "company" | "root_domain" | "subdomain" | "ip" | "service" | "app" | "endpoint";
  label: string;
  tested: boolean;
  in_scope: boolean;
  asset_id?: number;
  company_id?: number;
  domain?: string;
  root_domain?: string;
  ip?: string;
  url?: string;
  port?: number;
  service_type?: string;
  app_name?: string;
  page_title?: string;
  status_code?: number;
  zone?: "internet" | "boundary" | "internal";
  zone_reason?: string;
}

export interface CoverageGraphEdge {
  src: string;
  dst: string;
}

export interface CoverageGraphData {
  nodes: CoverageGraphNode[];
  edges: CoverageGraphEdge[];
}

// The intents/facts/findings linked to an asset in this task's exploration graph (used by the coverage graph node drawer).
export interface CoverageAssetRef {
  id: number;
  kind: string;
  state: string;
  summary: string;
  source_task_id?: string;
  inherited?: boolean;
}
export interface CoverageAssetRefs {
  intents: CoverageAssetRef[];
  facts: CoverageAssetRef[];
  findings: CoverageAssetRef[];
}

// ---- Workspace file manager (workDir) ----
export interface WorkspaceEntry {
  name: string;
  path: string; // workspace-relative, forward slashes
  dir: boolean;
  size: number;
  mtime: number; // unix millis
}
export interface WorkspaceListing {
  path: string;
  entries: WorkspaceEntry[];
}
export interface WorkspaceFile {
  path: string;
  size: number;
  binary: boolean;
  too_large?: boolean;
  content?: string;
}

// One entry of a task's test scope (the coverage denominator and the authorization boundary).
export interface TaskScopeRow {
  id: number;
  task_id: number;
  kind: "company" | "root_domain" | "subdomain" | "ip" | "cidr" | "icp" | "keyword";
  company_id?: number;
  company_name?: string; // Resolved by the backend JOIN on companies; only set when kind=company
  domain?: string;
  net?: string;
  value?: string;
  source: "auto" | "agent" | "manual";
  reason?: string;
}

export type CompanyScopeKind = "domain" | "ip" | "cidr" | "icp" | "keyword";

// A structured asset scope rule submitted when adding a company.
export interface CompanyScopeRule {
  kind: CompanyScopeKind;
  value: string;
}

// The result of writing asset scope rules. errors are the invalid rows of this
// submission; warnings are pre-existing data problems (unrelated to this
// submission) that would make the ownership result unexpected — e.g. an asset
// whose ip field stores a hostname.
export interface CompanyScopeMutation {
  added: number;
  skipped: number;
  invalid: number;
  errors?: string[];
  warnings?: string[];
}

// One company asset scope rule (the single source of truth for ownership).
export interface ScopeRow {
  id: number;
  company_id: number;
  kind: CompanyScopeKind;
  domain?: string; // Set when kind=domain
  net?: string; // Set when kind=ip|cidr
  value?: string; // May be returned directly by the backend when kind=icp|keyword
  raw: string; // Original user input, used for display and for back-filling the form
  reason?: string;
}

// A company: a type=company asset node plus its icon, asset count and asset scope rules.
export interface Company {
  id: number;
  name: string;
  logo?: string; // Remote icon URL; empty means the UI uses the initial of the name
  asset_count: number;
  scope?: ScopeRow[];
}

// ---- Exploration graph (per task) ----
export type ExploreKind = "task" | "begin" | "goal" | "intent" | "fact" | "finding" | "hint" | "digest";
export type GoalState = "open" | "met" | "abandoned";
export type IntentState = "open" | "running" | "paused" | "done" | "blocked" | "exhausted" | "stopped";
export type FindingState = "confirmed" | "dismissed";
export type HintState = "active" | "consumed";
export type ExploreRel = "spawns" | "derived_from" | "yields" | "proves" | "covers";

export interface TaskNode {
  id: string;
  type: ExploreKind;
  payload?: string;
  priority: number; // 0..10
  state: string; // GoalState | IntentState | FindingState | HintState
  origin: string;
  ts: string;
  source_task_id?: string;
  inherited?: boolean;
  delete_reason?: string; // Why the intent was soft-deleted (state='deleted')
}

// One page of the bulletin board: nodes paginated by creation order + the edges
// on this page + the nodes at the other end of those edges (refs, indexed by id),
// so every bulletin can explain "where it came from and what it produced"
// without pulling down the whole graph.
export interface ExplorationNodePage {
  items: TaskNode[];
  total: number;
  page: number;
  size: number;
  edges: Edge[];
  refs: Record<string, TaskNode>;
  // Node id → the assets that node is anchored to (shown when a bulletin is expanded, including this page's nodes and their neighbours).
  assets: Record<string, FindingAsset[]>;
}

export interface ExplorationNodeQuery {
  page?: number;
  size?: number;
  kinds?: ExploreKind[];
  states?: string[];
  q?: string;
  order?: "asc" | "desc";
}

// A goal used by the goal-management card (the backend already split the payload into text/vulnclass).
export interface TaskGoal {
  id: string;
  text: string;
  vulnclass?: string;
  state: string; // GoalState
  origin?: string;
  ts: string;
}

// An operational constraint used by the constraint-management card (allow = permit / deny = forbid).
export type ConstraintKind = "allow" | "deny";
export interface TaskConstraint {
  id: string;
  kind: ConstraintKind;
  text: string;
  origin?: string;
  ts?: string;
}

// ---- Findings ----
export type Severity = "critical" | "high" | "medium" | "low";

// Finding handling status: pending / in progress / confirmed / resolved / fixed / false positive / ignored / duplicate / risk accepted.
export type FindingStatus =
  | "pending"
  | "in_progress"
  | "confirmed"
  | "resolved"
  | "fixed"
  | "false_positive"
  | "ignored"
  | "duplicate"
  | "risk_accepted";

// A FindingAsset is an asset bound to a finding (the label is pre-rendered by the backend).
export interface FindingAsset {
  id: string;
  type: string;
  label: string;
}

export interface Finding {
  case_id?: string;
  traffic_count?: number;
  evidence_version?: number;
  report_evidence_version?: number;
  report_stale?: boolean;
  id: string;
  finding_id?: string; // Row id in the standalone findings table, the handle used for status updates (older in-task nodes may lack it)
  vulnclass: string;
  name?: string; // Finding name; when empty the UI falls back to vulnclass
  severity: Severity;
  status: FindingStatus;
  summary: string;
  evidence: string;
  remark?: string; // Manual remark
  report?: string; // Detailed report (Markdown); only the detail endpoint returns it, the list leaves it empty
  report_conversation_id?: number;
  intent_id?: string;
  param_id?: string;
  task_id?: string;
  task_description?: string;
  source_task_id?: string;
  inherited?: boolean;
  assets?: FindingAsset[];
  ts: string;
}

// FindingsPage is the server-side paginated response of the findings list.
export interface FindingsPage {
  items: Finding[];
  total: number;
  page: number;
  page_size: number;
}

export interface FindingGroup {
  task_id: string | number | null;
  task_name?: string; // Optional task name; empty/absent = unnamed
  task_description: string;
  task_status: string;
  task_stop_reason?: string;
  count: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  last_found_at: string;
}

export interface FindingGroupsPage {
  items: FindingGroup[];
  total: number;
  finding_total: number;
  page: number;
  page_size: number;
}

export interface FindingDeepenResponse {
  task_id: string;
  intent_id: string;
  state: IntentState;
  queued: boolean;
}

// The FindingStats counts follow the list filters and are not affected by pagination; the type and task options keep their global scope.
export interface FindingStats {
  distinct?: FindingDistinctStats;
  total: number;
  pending: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  vulnclasses: string[];
  tasks: FindingTaskOption[];
}

// A FindingTaskOption is one entry of the "by task" filter dropdown on the findings
// page: a task that has findings (an empty description means the task was deleted, so
// the UI falls back to showing the id) and its finding count.
export interface FindingTaskOption {
  id: string | number;
  name?: string; // Optional task name; empty/absent = unnamed
  description: string;
  count: number;
}

// FindingQuery holds the pagination, filter and sort parameters of the findings list.
export interface FindingQuery {
  page: number;
  pageSize: number;
  severity?: "all" | Severity;
  status?: "all" | FindingStatus;
  vulnclass?: string;
  task?: string; // Task id; "all"/empty = do not filter by task
  query?: string;
  sort?: "severity" | "time";
  timeDirection?: "asc" | "desc"; // Missing = newest first; secondary to severity when sort="severity".
  from?: string; // ISO timestamp, inclusive
  to?: string; // ISO timestamp, inclusive
  // Asset tree node key; selecting a node selects its whole subtree. Empty = do not filter by asset.
  assetScope?: string;
}

// ---- Findings by asset (asset view) ----
export type FindingAssetKind = "company" | "root_domain" | "subdomain" | "ip" | "service" | "app" | "endpoint" | "none";

// A FindingAssetNode is one node of the asset tree. The key looks like a:<id>
// (asset), c:<id> (company), r:<domain> (root domain without an asset row) or
// __none__ (not linked to any asset).
export interface FindingAssetNode {
  key: string;
  parent?: string;
  kind: FindingAssetKind;
  label: string;
  asset_id?: number;
  company_id?: number;
  self: number; // Findings attached directly to this asset
  total: number; // Including descendants, deduplicated by finding
  critical: number;
  high: number;
  medium: number;
  low: number;
  last_found_at: string;
}

export interface FindingAssetTree {
  nodes: FindingAssetNode[];
  finding_total: number;
  truncated: boolean;
  dropped_kinds?: string[];
}

// FINDING_UNASSIGNED_ASSET mirrors the backend's db.FindingUnassignedAsset.
export const FINDING_UNASSIGNED_ASSET = "__none__";

// ---- Activity / sessions ----
export type ActivityKind =
  | "tool_use"
  | "tool_result"
  | "text"
  | "thinking"
  | "result"
  | "user"
  | "intent" // LLM-generated exploration objective leading a worker session (UI-synthesized)
  | "round" // planner round boundary marker (engine-emitted)
  | "usage" // live cumulative token usage (per model turn); not rendered
  | "llm_switch" // automatic/manual task-level LLM switch
  | "llm_failover" // task-level provider switch / chain exhaustion audit event
  | "intercept_request"; // user-approval request from the intercept layer

// A ChatAttachment is one uploaded file: path is relative to the session/task working directory (the agent's CWD).
export interface ChatAttachment {
  name: string;
  path: string;
  size: number;
  abs?: string; // Absolute path (returned for scope=staging uploads; write it into the description before creating the task)
}

export interface Activity {
  seq: number;
  intent_id?: string;
  worker: string; // session owner: planner | mainagent | work#1 ...
  ts: string;
  kind: ActivityKind;
  tool?: string;
  tool_use_id?: string;
  is_error?: boolean;
  summary: string;
  detail?: string;
  metadata?: {
    llm_transition?: LLMTransition;
  };
  source_task_id?: string;
  inherited?: boolean;
  main_seg?: number; // main-agent conversation segment (present only on worker="mainagent" rows)
  // token usage (present only on kind='result')
  input_tokens?: number;
  output_tokens?: number;
  cache_read_tokens?: number;
  cache_write_tokens?: number;
}

export interface LLMAuditProfile {
  id: number;
  name: string;
  format: string;
  model: string;
}

export interface LLMTransition {
  mode: "automatic" | "manual" | "exhausted";
  reason: string;
  previous?: LLMAuditProfile;
  next?: LLMAuditProfile;
}

export interface TaskLLMResolution {
  profile_id?: number;
  name: string;
  format: string;
  model: string;
  source: "task_chain" | "agent_binding" | "global_profile" | "environment" | "global";
  available: boolean;
  reason?: string;
}

export interface TaskLLMResolutions {
  mainagent: TaskLLMResolution;
  planner: TaskLLMResolution;
  worker: TaskLLMResolution;
}

// ---- Agent triggers (P3 scheduling, custom agents only) ----
export interface AgentTrigger {
  id: number;
  agent_key: string;
  enabled: boolean;
  interval_sec: number; // Scheduled: every N seconds (0 = no schedule)
  on_finding: boolean; // Fire when any task registers a finding
  on_goal_met: boolean; // Fire when any task meets a goal
  on_task_timeout: boolean; // Fire when any task times out
  on_tool_call: boolean; // Fire when a selected tool is called (execution finished)
  on_task_create: boolean; // Fire when any task is created
  interval_message: string; // Separate user message per trigger condition
  finding_message: string;
  goal_message: string;
  task_timeout_message: string;
  tool_call_message: string;
  task_create_message: string;
  tool_names: string[]; // Tool keys selected for on_tool_call (at least one)
  last_fire?: string;
}

export interface TaskSchedule {
  id: number;
  name: string;
  remark?: string;
  enabled: boolean;
  timezone_mode: "beijing" | "system";
  timezone?: string;
  schedule_type: "once" | "weekly";
  run_date?: string;
  end_date?: string;
  weekdays: number[];
  start_time: string;
  end_time?: string;
  start_immediately: boolean;
  proxy_mode?: "inherit" | "direct" | "pool" | "proxy" | string;
  proxy_pool_id?: string;
  proxy_url?: string;
  effective_proxy?: string;
  status: "waiting" | "running" | "outside" | "completed" | "error" | "paused";
  last_window_key?: string;
  last_transition_at?: string;
  last_error?: string;
  next_start?: string;
  next_end?: string;
  run_count?: number;
  last_run_at?: string;
  task_ids: number[];
  history?: Array<{
    id: number;
    task_id?: number;
    action: string;
    success: boolean;
    message: string;
    created_at: string;
  }>;
}

// ---- Conversations (chat page) ----
export interface ActiveFindingRetest {
  id: number;
  finding_id: string;
  conversation_id: number;
  status: "pending" | "running";
}

export interface FindingRetest {
  id: number;
  finding_id: number;
  conversation_id: number | null;
  status: "pending" | "running" | "completed" | "failed" | "stopped";
  verdict: "" | "reproduced" | "fixed" | "inconclusive";
  notes: string;
  summary: string;
  evidence: string;
  error: string;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface Conversation {
  id: number;
  running?: boolean; // live server state, returned with the conversation list
  agent_key: string;
  title: string;
  llm_profile_id?: number;
  pinned?: boolean;
  pinned_at?: string | null;
  // Sandbox the conversation's commands actually use. task → that task's container.
  sandbox_scope?: string;
  sandbox_owner_id?: string;
  created_at: string;
  updated_at: string;
}

// ---- Backend logs (/logs page) ----
export interface LogLine {
  seq: number;
  db_id?: number; // server_logs.id; present for DB-persisted lines
  ts: string;
  level: "info" | "warn" | "error";
  tag: string;
  text: string;
}

export type SessionRole = "mainagent" | "planner" | "worker" | "system" | "trigger";
export type SessionStatus = "running" | "paused" | "done" | "blocked" | "exhausted" | "pending" | "stopped" | "deleted";

// Daily token aggregate bucket (GET /api/tokens/daily).
export interface DailyTokenBucket {
  date: string; // "YYYY-MM-DD"
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

// Per-worker token usage (GET /api/exploration/tokens).
export interface TokenUsage {
  worker: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export interface SessionTokenUsage {
  session: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export interface BatchControlItem {
  id: string;
  ok: boolean;
  status?: string;
  queued?: boolean;
  error?: string;
}

// The per-task result of a bulk category change. A failure can only mean the task was deleted; the category write itself is atomic.
export interface BatchCategoryItem {
  id: string;
  ok: boolean;
  error?: string;
}

// Whole-task (all agents) token aggregate.
export interface TokenTotal {
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

// Global per-profile token spend from the llm_usage ledger (GET /api/tokens/usage).
export interface ProfileUsage {
  profile_name: string;
  calls: number;
  tasks: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

// One (profile, UTC day) token bucket for the dashboard's daily chart (new source).
export interface ProfileDayUsage {
  profile_name: string;
  date: string; // YYYY-MM-DD
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
}

// Response of GET /api/tokens/usage — the dashboard's "new" (llm_usage) token view.
export interface UsageStats {
  by_profile: ProfileUsage[];
  daily: ProfileDayUsage[];
}

// Per-model token usage for one task (GET /api/llm/records/by-model), from the
// always-on llm_usage metering ledger. calls = number of LLM calls on this model.
export interface ModelTokenStat {
  model: string;
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export interface Session {
  id: string;
  role: SessionRole;
  title: string;
  status: SessionStatus;
  live: boolean;
  last_activity: string;
  intent_id?: string;
  source_task_id?: string;
  inherited?: boolean;
  seg?: number; // main-agent session: which conversation segment (0 = original)
}

// ---- Security ----
export interface AuditEntry {
  ts: string;
  tool: string;
  action: "allow" | "block";
  reason?: string;
  command?: string;
}

export interface Audit {
  entries?: AuditEntry[];
  attributions?: Record<string, number>;
}

// ---- Traffic ----
export interface TrafficExchange {
  id: string;
  ts: string;
  host: string;
  method: string;
  url: string;
  status: number;
  content_type: string;
  resp_len: number;
  sandbox_scope?: string;
  sandbox_owner_id?: string;
  container_id?: string;
  session_id?: string;
  intent_id?: number;
  src_ip?: string;
}

export interface TrafficResp {
  enabled: boolean;
  store_error_traffic?: boolean;
  proxy?: string;
  count?: number; // global total (unfiltered)
  total?: number; // rows matching the current filter (for pagination)
  page?: number;
  size?: number;
  exchanges?: TrafficExchange[];
}

// Full raw request/response of one exchange (lazy-loaded on row select).
export interface TrafficDetail {
  req: string;
  resp: string;
}

// One distinct recorded host with its exchange count (target picker).
export interface TrafficHost {
  host: string;
  count: number;
}

// ---- App settings (runtime toggles) ----
export interface Settings {
  traffic_capture: boolean;
  /** Whether to expose the browser MCP screenshot tool to visible Agents. On by default. */
  browser_screenshot_enabled?: boolean;
  /** Whether to show the screenshot capture time in the top-right of report screenshots. On by default. */
  browser_screenshot_timestamp_enabled?: boolean;
  /** Whether to inject the shared OPSEC guidelines into Agents. Off by default. */
  opsec_enabled?: boolean;
  credential_agent_enabled: boolean;
  credential_traffic_binding: boolean;
  task_intelligence_enabled: boolean; // On by default; when off no intelligence tools or prompts are injected
  task_auto_title_enabled: boolean; // Agents generate the task name automatically when creating a task
  chat_auto_title_enabled: boolean; // Generate the conversation title automatically after the first message
  agent_traffic_binding: boolean; // Agents bind traffic evidence automatically, on by default; manual binding is unaffected
  llm_record: boolean; // LLM recording switch (off by default); when off no LLM call is recorded
  // Web search. brave_key_set / tavily_key_set reflect whether a key is stored
  // (the values are never returned). On PUT, send the corresponding field to set/clear.
  web_search_enabled: boolean;
  web_search_backend: string; // "ddgs" | "brave-free" | "tavily" | "deepseek"
  brave_key_set: boolean;
  tavily_key_set: boolean;
  deepseek_search_key_set: boolean;
  // write-only: only sent on PUT to store/clear the key.
  brave_search_api_key?: string;
  tavily_search_api_key?: string;
  deepseek_search_api_key?: string;
  // Dedicated egress proxy (http/https/socks5) used to reach search endpoints; unrelated to the traffic-recording MITM proxy. Empty = direct connection.
  web_search_proxy?: string;
  // Global egress proxy (http/https/socks5, may carry user:pass) that all target traffic
  // goes through. It acts as the MITM upstream while traffic capture is enabled; with
  // capture off it is injected straight into the agent's bash/WebFetch calls.
  // Empty = direct connection.
  global_proxy?: string;
  proxy_pool?: ProxyPoolEntry[];
  proxy_pool_active_id?: string;
  proxy_pool_switch_log?: ProxySwitchLog[];
  proxy_rotate_timed_enabled?: boolean;
  proxy_rotate_interval_seconds?: number;
  proxy_rotate_on_failure?: boolean;
  proxy_rotate_strategy?: "sequential" | "random";
  proxy_health_fail_threshold?: number;
  proxy_health_cooldown_seconds?: number;
  proxy_health_check_interval_seconds?: number;
  proxy_reconnect_max_attempts?: number;
  proxy_reconnect_interval_seconds?: number;
  show_egress_ip?: boolean; // Show the direct/global-proxy egress IP in the top bar; off by default
  egress_probe_url?: string; // Custom IP probe service; empty = the default public echo service
  python_interpreter?: string; // Python interpreter path for the script tool (empty = detect at runtime)
  workers?: number; // Number of concurrent worker agents (default 3); tasks pick up hot changes from the global config
  worker_pools: WorkerPool[];
  // Task concurrency cap: the maximum number of tasks "running" at the same time. Off = unlimited; when on, new tasks beyond the cap are queued and start automatically once a slot frees up.
  task_concurrency_enabled?: boolean; // false by default
  task_concurrency_limit?: number; // 5 by default once enabled
  // LLM round-robin (failover). Off by default; when on, an agent with no explicit
  // model automatically switches to the next configuration whenever the current one
  // is unavailable (out of credit / expired key / rate limit / service failure).
  llm_pool_enabled?: boolean; // false by default
  // Whether agents/tasks bound to a specific configuration also fall back to the failover chain on failure. false by default = a binding is exclusive.
  llm_pool_bind_fallback?: boolean;
  // Operational constraint injection scope (all on by default): the task's allow/deny constraints are appended to the matching agent's system prompt.
  constraints_inject_planner?: boolean;
  constraints_inject_worker?: boolean;
  // Experimental: noa model-driven context compaction (off by default). When on, the four
  // agent types the platform plugs into (planner / worker / main agent / chat) let noa
  // take over context compaction in place of the built-in compaction; it is read once
  // per run and applies to runs started afterwards.
  noa_compaction?: boolean;
  // ---- Finding IM notifications (channels are resources of their own, see /api/notify/*; only three global settings live here) ----
  notify_enabled?: boolean; // Master switch for notifications, on by default; lets you stop the bleeding with one toggle during maintenance
  notify_public_base_url?: string; // Public base URL used to build links back to finding details; empty = messages carry no link
  notify_digest_interval_min?: number; // Digest mode period in minutes, 30 by default
}

export interface ProxyPoolEntry {
  id: string;
  url: string;
  name?: string;
  remark?: string;
  enabled: boolean;
  egress_ip?: string;
  latency_ms?: number;
  last_error?: string;
  last_checked_at?: string;
  consecutive_failures: number;
  health: "healthy" | "unhealthy-cooling" | "disabled" | string;
}

export interface ProxySwitchLog {
  at: string;
  from: string;
  to: string;
  reason: string;
}

export interface WorkerPool {
  profile_id: string;
  workers: number;
}

// ---- Finding IM notifications ----

// A NotificationFilter holds a channel's filter conditions; every field is optional
// and an absent field means "no filtering".
// The backend validates none of the fields: a malformed configuration is treated
// as a match (over-notify rather than under-notify).
export interface NotificationFilter {
  min_severity?: string; // "" | low | medium | high | critical
  task_ids?: number[]; // Empty = no limit; when set, the finding's task must be one of them
  asset_ids?: number[]; // Empty = no limit; when set, the finding's anchored asset must be one of them
  vulnclass_include?: string[]; // Empty = accept everything; when set, the finding type must match any keyword (case-insensitive substring)
  vulnclass_exclude?: string[]; // Matching any keyword excludes the finding (exclusion wins over inclusion)
  on_status_change?: boolean; // Whether to also receive finding status-change events
}

// A NotificationChannel is one channel instance. The fields of config depend on the
// kind, and credential fields are replaced on read with masked values that start
// with "__masked__" — sending them back unchanged means "leave as is".
export interface NotificationChannel {
  id: number;
  name: string;
  kind: string;
  enabled: boolean;
  mode: "realtime" | "digest";
  config: Record<string, unknown>;
  filter: NotificationFilter;
  rate_per_min: number;
  created_at: string;
  updated_at: string;
  // secret_keys is provided by the backend per channel kind; the UI uses it to
  // render password fields and the "leave empty to keep the current value" hint
  // instead of hardcoding any channel knowledge.
  secret_keys: string[];
}

// A NotificationKind is the channel-type metadata returned by /api/notify/meta.
export interface NotificationKind {
  kind: string;
  default_rate_per_min: number;
  secret_keys: string[];
}

export interface NotificationMeta {
  kinds: NotificationKind[];
  enabled: boolean;
  public_base_url: string;
  digest_interval_min: string;
  defaults: { digest_interval_min: number };
  stats: {
    channels: number;
    channels_on: number;
    pending: number;
    failed: number;
    sent_today: number;
    backlog_age_ms: number;
  };
}

// A NotificationDelivery is one delivery record, used for the delivery history and for resending failures.
export interface NotificationDelivery {
  id: number;
  finding_id: string;
  event_kind: string; // finding_created | finding_status_changed
  channel_id: number;
  channel_name: string;
  channel_kind: string;
  state: "pending" | "sending" | "sent" | "failed" | "skipped";
  attempts: number;
  last_error: string;
  batch_id?: number;
  created_at: string;
  sent_at?: string;
  next_attempt_at: string;
  title: string;
  severity: string;
}

// ---- LLM config ----
export interface LLMProfile {
  id: string;
  name: string;
  format: "openai" | "anthropic" | "openai-responses" | "gemini" | "jev";
  base_url?: string;
  proxy?: string;
  model: string;
  api_key_hint?: string;
  rate_per_second: number;
  rate_per_minute: number;
  context_window_k?: number;
  // Thinking switch (thinking.type): "" = do not send (default) | "disabled" = off | "enabled" = on
  thinking_type?: string;
  // Thinking effort: "" = do not send (default) | "low"/"medium"/"high"/"xhigh"/"max"
  reasoning_effort?: string;
  is_default: boolean;
  // Failover order: the larger the value the earlier it is picked. The active configuration is always first in the chain, regardless of this value.
  priority?: number;
  // true = not used as a failover target (it can still be bound explicitly by an agent/task).
  pool_exclude?: boolean;
  // true (default) = streaming (SSE) | false = truly non-streaming (stream:false, one-shot response).
  streaming?: boolean;
  // Output cap for a single reply (tokens). 0 = do not send the field and let the server default apply.
  // Do not confuse this with context_window_k: that is the model's total capacity and is only used locally for the compaction threshold.
  max_tokens?: number;
  // Which request field carries the cap; only meaningful for format="openai":
  // "" = max_tokens (default) | "max_completion_tokens" (the only one OpenAI reasoning models accept)
  max_tokens_field?: string;
  // Custom session header name: when non-empty every request carries that HTTP header
  // with the current session/intent session id as its value. "" = do not send. Useful
  // for gateways that do prompt caching or sticky routing on a session-id header.
  session_header_key?: string;
  // This configuration's retry overrides (connect / empty response / same-provider safety window). Empty or all zero = follow the global policy.
  retry?: LLMRetryOverride;
}

// ---- LLM retry policy ----
// The two knobs of one retry layer. Both treat "0" as "not configured":
//   attempts    0 = use the default count | -1 = disable this layer | >0 = retry count
//   interval_ms 0 = use the default exponential backoff | >0 = use this fixed interval in ms
export interface LLMRetryRule {
  attempts: number;
  interval_ms: number;
}

// The three retry layers a single LLM configuration can override (all of them follow the endpoint).
export interface LLMRetryOverride {
  connect: LLMRetryRule; // Connect retries: connection reset / timeout / 429 / 5xx, before the stream starts
  empty: LLMRetryRule; // Empty-response retries: completed but with no content (openai format only)
  stream: LLMRetryRule; // Same-provider safety-window retries: replaying a stream that broke before any output was delivered
}

// The global policy = the defaults of the three layers above + two global-only layers:
//   breaker  failover circuit breaker (attempts = how many consecutive transient
//            failures trip it, interval_ms = fixed cooldown duration)
//   intent   intent re-run (the whole intent re-runs after a worker ends with model_error)
export interface LLMRetryPolicy extends LLMRetryOverride {
  breaker: LLMRetryRule;
  intent: LLMRetryRule;
}

// ---- LLM failover (round-robin) ----
// A configuration's position in the failover chain and its health. state:
//   ok        healthy
//   degraded  has consecutive failures but has not reached the breaker threshold
//   tripped   breaker tripped, skipped until the cooldown ends (cooldown_secs holds
//             the remaining seconds)
export interface LLMPoolMember {
  profile_id: string;
  name: string;
  model: string;
  format: string;
  priority: number;
  active: boolean; // Whether this is the currently active configuration (always first in the chain)
  excluded: boolean; // pool_exclude: does not take part in the failover chain
  state: "ok" | "degraded" | "tripped";
  fails: number;
  trips: number;
  cooldown_secs: number;
  last_error?: string;
  last_at?: string;
}

export interface LLMPoolStatus {
  enabled: boolean;
  bind_fallback: boolean;
  chain: LLMPoolMember[];
}

// ---- Agents ----
export interface Agent {
  id: string;
  key: string; // goals/planner/mainagent/worker for the built-ins; a user-chosen key for custom agents
  name: string;
  description?: string;
  role: string;
  builtin: boolean;
  enabled: boolean;
  llm_profile_id?: number | null; // Bound LLM configuration; null/absent = follow the task/session/global setting
  max_turns?: number; // 0 = unlimited
  run_seconds?: number; // Wall-clock cap of a single worker run in seconds; 0 = unlimited
  web_search?: boolean; // Whether web search is enabled (gated by the global system switch)
  interactive_shell?: boolean; // Whether the interactive shell is enabled (the persistent PTY session tool family)
  // P3 post-trigger processing policy (only meaningful for custom agents)
  trigger_run_mode?: "serial" | "parallel"; // Queue serially / run one concurrent session per trigger
  trigger_merge_mode?: "by_task" | "all" | "none"; // serial only: merge per task / merge everything / do not merge
  trigger_max_parallel?: number; // parallel only: per-agent concurrency cap; 0 = unlimited
  // Binding counts (list endpoint only): visible MCP servers / visible Skills / bound tools
  mcp_count?: number;
  skill_count?: number;
  tool_count?: number;
}

export interface PromptVar {
  name: string;
  description: string;
  example: string;
  source: "exploration" | "runtime" | "distilled";
}

export interface PromptVersion {
  version: number;
  ts: string;
  note: string;
  template_text: string;
}

export interface AgentDetail {
  agent: Agent;
  prompt: string;
  variables: PromptVar[];
  versions: PromptVersion[];
  visibility: { mcp: number[]; skill: string[] };
  // Bindable LLM configuration candidates (for the "default model" dropdown); the current binding is agent.llm_profile_id
  llm_profiles?: { id: number; name: string; model: string; is_default: boolean }[];
  wrapup_prompt?: string; // Saved wrap-up prompt (empty = use the built-in default)
  wrapup_default?: string; // Built-in default wrap-up prompt (placeholder / restore default)
  wrapup_max_turns?: number; // Saved wrap-up turn count (0 = use the built-in default)
  wrapup_max_turns_default?: number; // Built-in default wrap-up turn count (for the "0 = default N" hint)
  // Task-level timeout wrap-up prompt (worker/planner only; this section is shown when task_timeout_wrapup_supported=true)
  task_timeout_wrapup_supported?: boolean;
  task_timeout_wrapup_prompt?: string;
  task_timeout_wrapup_default?: string;
  task_timeout_wrapup_max_turns?: number;
  task_timeout_wrapup_max_turns_default?: number;
}

// ---- MCP ----
export interface MCPServer {
  id: number;
  name: string;
  transport: "stdio" | "http" | "sse";
  command?: string;
  args: string[];
  env: Record<string, string>;
  url?: string;
  enabled: boolean;
  insecure?: boolean; // http: skip TLS cert verification (self-signed servers)
  tools?: string[]; // mcp_tools_cache (names only, for the count)
}

export interface MCPTool {
  name: string;
  description: string;
}

// ---- Skills ----
// Fields align with the agentskills.io open specification.
// description covers both "what the skill does" and "when to use it".
export interface SkillItem {
  name: string; // unique key = directory name
  description?: string; // required per spec; covers what + when to use
  license?: string; // optional: SPDX identifier or free text
  compatibility?: string; // optional: environment requirements
  mcps?: string[]; // MCP server names this skill unlocks on load
  files: string[]; // files in the skill directory
  // Call statistics (the skill_usage ledger). A skill that was never called: calls=0, last_used absent.
  calls: number;
  tasks: number; // Number of tasks that loaded it (chat sessions do not count)
  usage_agents: string[]; // Agent keys that loaded it
  last_used?: string;
}

// A SkillCall is one Skill() invocation (the recent-call list of a single skill).
export interface SkillCall {
  ts: string;
  agent_key: string;
  task_id: number; // 0 = not task scoped (chat session)
  session_id: string;
  args_len: number;
}

// A MissingSkill is a skill that was named but does not exist — the "wanted but missing" gap.
export interface MissingSkill {
  skill: string;
  calls: number;
  agents: string[];
  last_used?: string;
}

// ---- Tools (built-in tool catalog) ----
// key + handler live in Go; only these fields are page-editable. system tools lock
// the key and the parameter *structure* (name/type/required) — the per-param
// description/default and the agent binding are what move.
export interface Tool {
  key: string;
  system: boolean;
  description: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  schema: Record<string, any>; // full JSON-Schema (object with properties)
  agents: string[]; // bound agent keys
  enabled: boolean;
  kind?: "builtin" | "shell" | "command" | "script" | "http"; // Custom tool kind
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  exec?: Record<string, any>; // Custom tool execution spec (kind != builtin)
  deferred?: boolean; // Deferred schema (SearchExtraTools/ExecuteExtraTool)
  calls?: number; // persistent runtime invocation count (older APIs may omit it)
}

// ---- Stats ----
export interface Stats {
  assets: number;
  engine_mode: EngineMode;
  llm_configured: boolean;
  roe_enabled: boolean;
  findings_confirmed: number;
  active_task?: Partial<Task>;
}

export interface SystemMetricValue {
  used_bytes: number;
  total_bytes: number;
  percent: number;
}

export interface SystemMetrics {
  scope: "container" | "unsupported" | string;
  supported: boolean;
  timestamp: string;
  container_metrics: boolean;
  cpu: SystemMetricValue;
  memory: SystemMetricValue;
  disk: SystemMetricValue;
  data_disk: SystemMetricValue;
}

// ---- Intercept Rules ----
export type InterceptAction = "allow" | "deny" | "ask";
export type InterceptMatchTarget = "tool_name" | "tool_input";
export type InterceptMatchType = "string" | "regex";

export interface InterceptRule {
  id: number;
  name: string;
  enabled: boolean;
  priority: number;
  match_target: InterceptMatchTarget;
  match_type: InterceptMatchType;
  pattern: string;
  action: InterceptAction;
  message: string;
  timeout_enabled: boolean;
  timeout_seconds: number;
  timeout_action: "deny" | "allow";
  created_at: string;
  updated_at: string;
}

// ---- Asset Intercept Rules (asset blocking: the global blacklist) ----
export type AssetInterceptKind =
  | "exact_domain"
  | "exact_ip"
  | "exact_url"
  | "fuzzy_domain"
  | "fuzzy_ip"
  | "fuzzy_url"
  | "cidr";

// action only applies to task-level rules: block = block (testing forbidden), allow = allow (whitelist).
export type AssetInterceptAction = "block" | "allow";

// An entry of the task-level asset block/allow rules (used when creating a task and when editing task details).
export interface AssetInterceptRuleInput {
  action: AssetInterceptAction;
  kind: AssetInterceptKind;
  pattern: string;
  note: string;
  enabled: boolean;
}

export interface AssetInterceptRule {
  id: number;
  enabled: boolean;
  action?: AssetInterceptAction; // Global rules carry no action (they always block); task-level rules distinguish block/allow
  kind: AssetInterceptKind;
  pattern: string;
  note: string;
  builtin: boolean;
  created_at: string;
  updated_at: string;
}

export interface InterceptPending {
  decision_source?: "rule" | "model" | "manual" | "unknown" | "";
  id: number;
  rule_id?: number;
  conversation_id?: number;
  task_id?: string;
  agent_name: string;
  tool_name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tool_input: Record<string, any>;
  status: "pending" | "allowed" | "denied" | "timeout";
  reason: string; // The rule message or the model's rationale (model decisions are prefixed with "[model]")
  decided_at?: string;
  created_at: string;
}

export interface InterceptPendingSummary {
  count: number;
  agent_names: string[];
}

// JudgeConfig: the global settings of the model fallback approval (the model only decides when no intercept rule matched).
export interface JudgeConfig {
  enabled: boolean;
  profile_id: number; // 0 = follow the active/default configuration
  prompt: string; // Decision prompt; when GET returns nothing the backend fills in the full built-in template
  timeout_seconds: number; // Timeout of each model approval call
  retry_count: number; // Extra retries after a failed approval, 0 = no retry
  retry_interval_ms: number; // Approval retry interval in milliseconds, 0 = retry immediately
  fail_action: "allow" | "ask" | "deny"; // Fallback when the model errors, times out or returns something unparsable
  ask_timeout_seconds: number; // Approval wait timeout after the model answered "ask" and the case went to a human
  ask_timeout_action: "allow" | "deny"; // Default action after the approval times out
  incomplete_script_action: "ask" | "model"; // When the script snapshot is incomplete: review by a human or keep reviewing with the model
  confidence_threshold: number; // Below this Jev confidence the case goes to a human
}

// JudgeUsage: the cumulative token usage of the model fallback approval (judge channel) plus a per-day series over the last N days.
export interface JudgeDayUsage {
  date: string; // YYYY-MM-DD (UTC)
  calls: number;
  input_tokens: number;
  output_tokens: number;
}
export interface JudgeUsage {
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  daily: JudgeDayUsage[];
}

export interface InterceptApprovalFilter {
  status?: InterceptPending["status"];
  decision_source?: "rule" | "model" | "manual" | "unknown";
  q?: string;
  from?: string;
  to?: string;
}

// InterceptApprovalRow enriches InterceptPending with conversation/task and rule context.
export interface InterceptApprovalRow extends InterceptPending {
  conv_title: string; // "" if no linked conversation
  conv_agent_key: string; // "" if no linked conversation
  rule_name: string; // "" if rule was deleted
}

export interface InterceptApprovalPage {
  items: InterceptApprovalRow[];
  total: number;
  total_approximate?: boolean;
  total_capped?: boolean;
  has_more?: boolean;
}

// ── Asset sync (ScopeSentry data source) ─────────────────────────────────────────
export interface SSProject {
  id: string; // MongoDB ObjectID — used as filter.project
  name: string;
  logo?: string;
  AssetCount?: number;
  tag?: string;
}

export interface SSTask {
  id: string;
  name: string; // used as filter.task
  status?: number;
  progress?: number;
  creatTime?: string;
  endTime?: string;
}

// ConvTokenSummary — one conversation's token total (+ profile/date) for merging
// chat usage into the dashboard token stats. GET /api/tokens/conversations.
export interface ConvTokenSummary {
  llm_profile_id: number | null;
  created_at: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

// ---- Command recording (Bash execution history) ----
export interface CommandRecord {
  id: number;
  exploration_id: number;
  worker: string;
  tool: string;
  command: string; // raw tool input (JSON)
  output: string;
  is_error: boolean;
  created_at: string;
}

// Call statistics for a single tool (/commands/stats); errors is the number of failures.
export interface ToolStat {
  tool: string;
  total: number;
  errors: number;
}

// ---- LLM recording ----
export interface LLMRecordItem {
  id: number;
  ts: string;
  model: string;
  profile_name: string;
  session_id: string;
  task_id: string;
  worker: string;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  cache_read: number;
  cache_write: number;
  status: string;
  error?: string;
}

export interface LLMRecordDetail extends LLMRecordItem {
  request_body: string;
  response_body: string;
  // The raw HTTP bodies the provider actually sent and received: the request is
  // the complete body emitted by buildBody() (including the tool schema), the
  // response is the raw SSE frames. request_body/response_body above are
  // normalised views that drop the tool schema and tool_use blocks. Older records
  // are empty.
  raw_request?: string;
  raw_response?: string;
}

// One distinct task with its LLM-record count (task picker on the records page).
export interface LLMTask {
  task_id: string;
  count: number;
}

// The exact JSON sent to the review model, retained for all model verdicts.
export interface InterceptReviewInput {
  version: number;
  script_capture_status?: "not_applicable" | "complete" | "incomplete";
  script_files?: {
    path: string;
    source?: "file" | "command";
    sha256?: string;
    bytes?: number;
    content?: string;
    complete?: boolean;
    truncated?: boolean;
    read_error?: string;
  }[];
  background?: {
    // worker_summary is retained only for immutable v2/v3 snapshots.
    source: "user_message" | "worker_summary";
    text: string;
    truncated?: boolean;
  };
  // Version 1 snapshots are immutable and remain readable in historical audits.
  task?: {
    task_id: number;
    description: string;
    goal: string;
    constraints: { id: number; kind: string; text: string; origin: string; created_at: number }[];
    truncated?: boolean;
  };
  working_directory?: string;
  worker_intent?: string;
  turn_input?: string;
  background_truncated?: boolean;
  // Legacy v1/v2 snapshots only; v3 never sends execution history.
  history?: {
    tool_use_id: string;
    tool: string;
    arguments_preview: string;
    result: string;
    status: "succeeded" | "failed";
    truncated?: boolean;
  }[];
  history_truncated?: boolean;
  correlation?: "exact" | "ambiguous" | "unavailable";
  tool_name: string;
  arguments: Record<string, unknown>;
}

// Immutable review snapshot plus separately recorded execution outcome.
export interface InterceptAudit {
  model_input?: InterceptReviewInput;
  model_input_digest?: string;
  run_id?: string;
  tool_use_id?: string;
  correlation: "exact" | "ambiguous" | "unavailable";
  input_digest: string;
  user_message: string;
  user_truncated?: boolean;
  context:
    | { kind: string; tool?: string; tool_use_id?: string; text: string; is_error?: boolean; truncated?: boolean }[]
    | null;
  context_truncated?: boolean;
  captured_at: string;
  model_fallback?: boolean;
  initial_action: "allow" | "ask" | "deny";
  initial_reason: string;
  effective_action?: "allow" | "deny";
  decision_reason?: string;
  rule_name?: string;
  config_digest?: string;
  profile_id?: number;
  execution_status: "not_started" | "not_executed" | "awaiting_result" | "succeeded" | "failed" | "unknown";
  output?: string;
  output_truncated?: boolean;
  execution_ended_at?: string;
}
export interface InterceptDetail extends InterceptApprovalRow {
  audit: InterceptAudit | null;
}

export type TrafficEvidenceRole = "baseline" | "proof" | "verification" | "supporting";
export interface TrafficEvidenceRef {
  traffic_id: string;
  role?: TrafficEvidenceRole;
  note?: string;
}
export interface TrafficEvidenceSnapshot {
  id: string;
  source_traffic_id: string;
  captured_at: number;
  url: string;
  method: string;
  status: number;
  content_type: string;
  req_head?: string;
  resp_head?: string;
  req_hash: string;
  resp_hash: string;
  req_len: number;
  resp_len: number;
}
export interface FindingTrafficBinding {
  id: string;
  finding_id: string;
  snapshot_id: string;
  role: TrafficEvidenceRole;
  note: string;
  position: number;
  created_at: string;
  snapshot: TrafficEvidenceSnapshot;
}
export interface FindingTraffic {
  finding_id: string;
  version: number;
  report_version: number;
  bindings: FindingTrafficBinding[];
}
export interface EvidenceBodyPreview {
  content: string;
  offset: number;
  total: number;
  next_offset: number;
  truncated: boolean;
  binary: boolean;
}
export interface FindingTrafficDetail {
  binding: FindingTrafficBinding;
  request: EvidenceBodyPreview;
  response: EvidenceBodyPreview;
}

export interface RepeaterSendRequest {
  method: string;
  http_version?: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  timeout_ms?: number;
  insecure_skip_verify?: boolean;
  use_recording_proxy?: boolean;
}

export interface RepeaterSendResponse {
  status: number;
  status_text: string;
  proto: string;
  headers: Record<string, string[]>;
  body: string;
  body_truncated: boolean;
  body_bytes: number;
  elapsed_ms: number;
  url: string;
  error?: string;
}

export interface UpdateSettings {
  proxy: string;
}

  /** GET /api/update/check — the comparison between the current version and the latest GitHub release. */
export interface UpdateCheck {
  /** The version currently running; dev builds report "dev" or the suffixed form of git describe. */
  current: string;
  /** How the app runs. Under docker an in-place upgrade only touches the container's writable layer; recreating the container falls back to the image version. */
  mode: "docker" | "binary";
  os: string;
  /** The ARTEX_INSBHRS_TAG passed in from .env for docker deployments (may be empty, "latest" or a fixed version). */
  deploy_tag?: string;
  /** The host deployment directory derived for docker deployments (contains update.sh and docker-compose.yml). */
  deploy_dir?: string;
  arch: string;
  repo: string;
  /** Whether a previous version is available to roll back to (artex-insbhrs.old). */
  has_backup: boolean;
  /** The conclusion of the self-update bootstrap at this startup (upgrade failed / rolled back, …); empty when nothing happened. */
  boot_notice?: string;
  rolled_back?: boolean;
  /** The reason the GitHub query failed; the fields below are unset in that case. */
  error?: string;
  latest?: string;
  notes?: string;
  html_url?: string;
  published_at?: string;
  /** The release asset name for the current platform and whether that Release actually ships it. */
  asset?: string;
  asset_available?: boolean;
  size?: number;
  has_update?: boolean;
  /** Whether the two versions can be compared; false for dev builds, in which case one-click update is disabled. */
  comparable?: boolean;
  /** The explanation used when comparable is false. */
  reason?: string;
}

/** One update progress event pushed by /api/update/stream. */
export interface UpdateProgress {
  phase: "idle" | "downloading" | "verifying" | "extracting" | "staged" | "failed";
  /** Only meaningful during the download phase (0-100); every other phase uses -1. */
  percent: number;
  message: string;
  version?: string;
  error?: string;
}

// Original execution selected from an approval, never submitted to the reviewer.
export interface InterceptExecution {
  conversation_id: number | null;
  task_id: string | null;
  session: string;
  seq: number;
  items: Activity[];
}

export interface FindingDistinctStats {
  total: number;
  reports: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  unassessed: number;
}
export interface FindingCase {
  id: string;
  task_id: string | null;
  title: string;
  reason: string;
  severity: Severity | "";
  severity_reason: string;
  report?: string;
  version: number;
  report_version: number;
  active: boolean;
  count: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  created_at: string;
}
export interface FindingCaseListRow {
  task_name?: string;
  task_description?: string;
  assets?: FindingAsset[];
  asset_count?: number;
  last_found_at?: string;
  case?: FindingCase | null;
  finding?: Finding;
  matched_ids: number[];
}
export interface FindingCasePage {
  matching_reports?: number;
  items: FindingCaseListRow[];
  total: number;
  page: number;
  page_size: number;
  stats: FindingDistinctStats;
}
export interface FindingCaseEvent {
  id: string;
  action: string;
  actor: string;
  reason: string;
  finding_ids: number[];
  created_at: string;
}
export interface FindingCaseDetail {
  case: FindingCase;
  events: FindingCaseEvent[];
}
export interface FindingCaseReviewRun {
  conversation_id: number;
  task_id: string;
  state: "queued" | "running" | "done" | "failed";
  error: string;
}

export type IntelligenceKind = "credential" | "lead" | "sensitive_data";
export interface CredentialAccount {
  label?: string;
  username?: string;
  password?: string;
  token?: string;
  cookie?: string;
  endpoint?: string;
  protocol?: string;
}
export interface CredentialTraffic {
  id: string;
  url: string;
  method: string;
  status: number;
  side: string;
  excerpt: string;
  accounts: number[];
}
export interface CredentialAnalysis {
  state: "queued" | "processing" | "ready" | "error";
  method?: "rules" | "agent";
  accounts: CredentialAccount[] | null;
  traffic: CredentialTraffic[] | null;
  traffic_state: string;
  traffic_note?: string;
  note?: string;
  error?: string;
  model?: string;
  input_tokens: number;
  output_tokens: number;
  processed_at?: string;
}
export interface CredentialTrafficDetail {
  reference: CredentialTraffic;
  req?: string;
  resp?: string;
  unavailable: boolean;
}
export interface TaskIntelligence {
  credentials?: CredentialAnalysis;
  source_session?: string;
  id: number;
  task_id: number;
  node_id?: number;
  kind: IntelligenceKind;
  title: string;
  content: string;
  evidence: string;
  confidence: "observed" | "inferred";
  status: string;
  asset_ids: number[];
  worker: string;
  created_at: string;
  updated_at: string;
  inherited: boolean;
}
export interface IntelligencePage {
  credential_agent_enabled: boolean;
  credential_traffic_binding: boolean;
  items: TaskIntelligence[];
  total: number;
  counts: Record<IntelligenceKind, number>;
  enabled: boolean;
}

// ---- Egress proxy connectivity test (POST /api/settings/proxy/test) ----
export interface EgressProbeResult {
  ok: boolean;
  exit_ip?: string;
  via?: "direct" | "http" | "https" | "socks5";
  via_label?: string;
  latency_ms: number;
  error?: string;
  // Per-address detail: distinguishes "cannot reach the proxy" from "the proxy works but cannot reach the internet".
  probes: {
    url: string;
    ok: boolean;
    ip?: string;
    latency_ms: number;
    error?: string;
  }[];
}

// One line of the report: ① direct / ② via the global proxy.
export interface EgressCheck {
  key: "direct" | "global";
  label: string;
  path?: string;
  skipped?: boolean;
  skip_reason?: string;
  skip_code?: string;
  result: EgressProbeResult;
}

export interface EgressReport {
  ok: boolean;
  capture: boolean;
  configured: string;
  // agent_proxy is the proxy address Agents actually use: with capture on it is the traffic-capture address, not the value in the input box.
  agent_proxy: string;
  checks: EgressCheck[];
  warnings?: string[];
  warning_details?: { code: string; params?: Record<string, unknown>; message: string }[];
}

// Task-relative, read-only file browser.
export interface TaskFileEntry extends WorkspaceEntry {
  symlink: boolean;
  intent_id?: number;
  intent_title?: string;
  intent_state?: string;
}
export interface TaskFileListing {
  path: string;
  entries: TaskFileEntry[];
  total: number;
  size: number;
  truncated: boolean;
  missing: boolean;
}

// ---- Sandbox Container Isolation ----
export interface SandboxContainerInfo {
  scope: "task" | "session" | "ephemeral" | string;
  owner_id: string;
  owner_title?: string;
  task_running?: boolean;
  name: string;
  container_id?: string;
  short_id?: string;
  image: string;
  state: "running" | "exited" | "created" | "missing" | "local" | "error" | string;
  status_text?: string;
  created_at?: string;
  started_at?: string;
  active_runs: number;
  cpu_percent?: number;
  mem_usage_bytes?: number;
  mem_limit_bytes?: number;
  pids_current?: number;
  work_dir_container: string;
  network?: string;
  runtime?: string;
  error?: string;
}

export interface SandboxGlobalStatus {
  mode: "local" | "docker" | string;
  enabled: boolean;
  available: boolean;
  error?: string;
  docker_proxy_needs_upgrade?: boolean;
  image: string;
  network: string;
  runtime: string;
  memory_mb: number;
  cpus: number;
  pids_limit: number;
  shm_size_mb: number;
  auto_stop_on_complete: boolean;
  session_idle_minutes: number;
  containers: SandboxContainerInfo[];
}

export interface SandboxRuntimeOverrides {
  image?: string;
  memory_mb?: number;
  cpus?: number;
  pids_limit?: number;
  shm_size_mb?: number;
  runtime?: string;
  auto_stop_on_complete?: boolean;
  session_idle_minutes?: number;
}

// ---- Proxy Egress Blacklist (#218) ----
export interface EgressBlacklistRule {
  id: string;
  enabled: boolean;
  kind: "domain" | "suffix" | "ip" | "cidr" | string;
  pattern: string;
  port?: number;
  note?: string;
  source?: "custom" | "asset_intercept" | string;
  created_at?: string;
  updated_at?: string;
}

export interface EgressBlockEvent {
  at: string;
  host: string;
  port?: string;
  method?: string;
  url?: string;
  src_ip?: string;
  scope?: string;
  owner_id?: string;
  reason: string;
  rule_kind?: string;
  rule_id?: string;
  pattern?: string;
  source?: "ssrf_guard" | "custom" | "asset_intercept" | string;
}

export interface EgressBlacklistState {
  rules: EgressBlacklistRule[];
  synced_rules: EgressBlacklistRule[];
  sync_asset_intercept: boolean;
  events: EgressBlockEvent[];
}

// ---- Non-HTTP Traffic (TCP/UDP/TLS Flows & DNS Queries, #218 Phase 3/4) ----
export interface TrafficNetFlow {
  id: string;
  ts: number;
  ended_at?: number;
  duration_ms: number;
  protocol: "tcp" | "tls" | "udp" | string;
  dst_ip: string;
  dst_port: number;
  dst_host?: string;
  sni?: string;
  action: "allow" | "block" | "error" | "passthrough" | string;
  block_reason?: string;
  upstream_proxy?: string;
  bytes_tx: number;
  bytes_rx: number;
  tx_preview_text?: string;
  tx_preview_hex?: string;
  tx_binary?: boolean;
  rx_preview_text?: string;
  rx_preview_hex?: string;
  rx_binary?: boolean;
  sandbox_scope?: string;
  sandbox_owner_id?: string;
  container_id?: string;
  session_id?: string;
  intent_id?: number;
  src_ip?: string;
  src_port?: number;
  error?: string;
}

export interface TrafficNetFlowsResp {
  enabled: boolean;
  store_error_traffic?: boolean;
  count: number;
  total: number;
  page: number;
  size: number;
  flows: TrafficNetFlow[];
}

export interface TrafficDNSQuery {
  id: string;
  ts: number;
  duration_ms: number;
  qname: string;
  qtype: string;
  rcode: string;
  answers: string[];
  action: "allow" | "block" | "error" | string;
  block_reason?: string;
  upstream?: string;
  sandbox_scope?: string;
  sandbox_owner_id?: string;
  container_id?: string;
  session_id?: string;
  intent_id?: number;
  src_ip?: string;
  error?: string;
}

export interface TrafficDNSResp {
  enabled: boolean;
  store_error_traffic?: boolean;
  count: number;
  total: number;
  page: number;
  size: number;
  queries: TrafficDNSQuery[];
}

// ---- Per-Container Proxy Routes & Transparent Gateway (#218 Phase 3/4) ----
export interface ContainerProxyRoute {
  scope: "task" | "session" | string;
  owner_id: string;
  mode: "inherit" | "direct" | "pool" | "proxy" | string;
  proxy_pool_id?: string;
  proxy_url?: string;
  note?: string;
  updated_at?: string;
}

export interface ContainerRouteStatusItem extends ContainerProxyRoute {
  container_name?: string;
  container_id?: string;
  state?: string;
  ip?: string;
  effective_proxy: string;
}

export interface TransparentGatewayStatus {
  connected: boolean;
  embedded: boolean;
  gateway_id?: string;
  last_seen?: string;
  udp_policy: "block_on_proxy" | "block" | "direct" | string;
  dns_upstream?: string;
  store_error_traffic?: boolean;
}

export interface ProxyRoutesState {
  global_proxy: string;
  routes: ContainerProxyRoute[];
  containers: ContainerRouteStatusItem[];
  gateway: TransparentGatewayStatus;
}

// ---- Annual Wrapped Report (#229, count-only, zero sensitive details) ----
export interface AnnualNamedCount {
  name: string;
  count: number;
}

export interface AnnualModelUsage {
  model: string;
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_read: number;
  cache_write: number;
  total_tokens: number;
}

export interface AnnualMonthStat {
  month: number;
  findings: number;
  tasks: number;
  conversations: number;
  total: number;
}

export interface AnnualHourStat {
  hour: number;
  count: number;
}

export interface AnnualDailyStat {
  date: string;
  count: number;
}

export interface AnnualFindingsStats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  confirmed: number;
  fixed: number;
  retests_total: number;
  retests_fixed: number;
  retests_reproduced: number;
  top_vuln_classes: AnnualNamedCount[];
  first_finding_at?: string;
  peak_day?: string;
  peak_day_count: number;
  peak_month: number;
  peak_month_count: number;
}

export interface AnnualTasksStats {
  total: number;
  completed: number;
  active_run_seconds: number;
  exploration_nodes: number;
  schedules_total: number;
  scheduled_tasks: number;
  companies_total: number;
}

export interface AnnualAssetsStats {
  total: number;
  by_type: AnnualNamedCount[];
}

export interface AnnualConversationsStats {
  total: number;
  turns: number;
  main_sessions: number;
  side_questions: number;
  top_agents: AnnualNamedCount[];
}

export interface AnnualArsenalStats {
  tool_calls_total: number;
  top_tools: AnnualNamedCount[];
  skill_calls_total: number;
  top_skills: AnnualNamedCount[];
  llm_calls: number;
  input_tokens: number;
  output_tokens: number;
  cache_read: number;
  cache_write: number;
  total_tokens: number;
  cache_hit_rate: number;
  top_models: AnnualModelUsage[];
}

export interface AnnualTrafficStats {
  available: boolean;
  http_exchanges: number;
  net_flows: number;
  dns_queries: number;
  total_records: number;
}

export interface AnnualRhythmStats {
  active_days: number;
  longest_streak: number;
  streak_start?: string;
  streak_end?: string;
  best_month: number;
  best_month_activity: number;
  best_weekday: number;
  best_weekday_count: number;
  peak_hour: number;
  first_activity_date?: string;
  monthly: AnnualMonthStat[];
  hourly: AnnualHourStat[];
  daily_heatmap: AnnualDailyStat[];
}

export interface AnnualReport {
  year: number;
  generated_at: string;
  window_start: string;
  window_end: string;
  timezone: string;
  has_data: boolean;
  seen: boolean;
  persona_code: string;
  rank_tier: string;
  findings: AnnualFindingsStats;
  tasks: AnnualTasksStats;
  assets: AnnualAssetsStats;
  conversations: AnnualConversationsStats;
  arsenal: AnnualArsenalStats;
  traffic: AnnualTrafficStats;
  rhythm: AnnualRhythmStats;
}
