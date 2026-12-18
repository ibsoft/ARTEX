package agent

import (
	"context"
	"encoding/json"

	actool "github.com/Autumn-27/norma/tool"
)

// This file turns the "built-in tools" from pure code into an enumerable catalog
// that the DB can override:
//   - BuiltinToolSeeds(): it expands the built-in tool sets of the execution
//     agents into seed records (key + description + parameter schema + the agents
//     they are bound to by default), so that the server can seed them idempotently
//     into the tools table on startup.
//   - The ToolResolve hook: at runtime it post-processes the assembled tools
//     against the tools rows of the DB with a "filter by agent + override the
//     description/schema + inject the parameter defaults". The key/handler stay in
//     the code layer, the DB only changes the "prose and the defaults".
// The handler (the Call behaviour) always comes from the code — the DB cannot
// change it, it can only change the description the model sees and the default
// arguments.

// ToolSeed is the seedable snapshot of a built-in tool: the key is CoreTool.Name()
// (it is hard-bound to the handler, the UI reads it only), the Desc/Schema come
// from the tool definition in the code, and the Agents are the agents the code
// gives it to by default.
type ToolSeed struct {
	Key    string         // = CoreTool.Name(), the primary key, it cannot be changed
	Desc   string         // the top-level description (it can be overridden in the UI)
	Schema map[string]any // the JSON-Schema of the parameters (the structure is read-only, the description/default can be changed in the UI)
	Agents []string       // the agent keys it is bound to by default (worker/planner/mainagent)
}

// builtinToolsByAgent builds the domain tool set of each execution agent with a
// "read-only empty shell" ToolSet (nil stores). The tool constructors only put a
// closure into the Spec and they do not dereference the store while they are
// built, so they are nil-safe — these tools are only used here to read
// Name()/Description()/InputSchema(), they are never called.
//
// It deliberately does NOT contain the generic SDK tools actool.DefaultTools()
// (Read/Write/Edit/MultiEdit/LS/Glob/Grep/Bash): every agent owns them
// unconditionally, there is no "to whom is it bound" trade-off, and most of their
// documentation lives in Prompt() (this table only overrides Description(), which
// would be a misleading half-override). Not seeded → no DB row → ToolResolve
// lets them through unchanged, the behaviour is the same as before. Only the
// domain tools of artex-insbhrs itself are managed in the table.
func builtinToolsByAgent() map[string][]actool.CoreTool {
	ts := NewToolSet(nil, "")
	return map[string][]actool.CoreTool{
		"mainagent": ts.MainAgentTools(),
		"planner":   ts.PlannerTools(),
		"worker":    ts.WorkerTools(),
		// goals (the goal decomposer) binds set_goals + set_constraints by default: they write the
		// decomposed goals and the extracted operation constraints into the DB. It shares the same
		// managed tools with mainagent, the web side can change the description/schema and tick
		// the agents.
		"goals": {ts.setGoals(), ts.setConstraints()},
		// auto binds the vulnerability reporting + the asset management tools by default, the other
		// domain tools can be ticked in the UI as needed.
		// A new DB is seeded this way; an old DB is migrated by seedAutoDefaultBindings.
		"auto": {ts.addFinding(), ts.insertAssets(), ts.addCompanyScope(), ts.listAssets(), ts.listCompanies()},
		// asset_mapper only reads the asset inventory, for the asset mapping and the topology explanation.
		"asset_mapper": {ts.listAssets(), ts.listCompanies()},
		// pentest (the standalone pentest agent) binds by default: query the assets / insert the assets /
		// report a vulnerability / query the vulnerabilities / query the companies.
		// A new DB is seeded this way; an old DB is migrated by seedPentestDefaultBindings.
		"pentest": {ts.listAssets(), ts.insertAssets(), ts.addFinding(), ts.listFindings(), ts.listCompanies()},
	}
}

// defaultUnbound: these system tools enter the catalog as usual (the web side sees
// them and can tick them per agent by hand), but by default they are NOT bound to
// any agent — ToolResolve drops a tool with an empty binding for every agent, so
// an explicit opt-in is required.
// They still stay in the base tool set of an agent (e.g. goal_met in
// PlannerTools) for two reasons: first, so that the seed can build it and get its
// desc/schema; second, so that after the user binds it back by hand it is in the
// base at runtime and ToolResolve keeps it.
//
// goal_met: it bypasses the individual prove_goal calls and announces 【the whole
// task is complete】 globally, it carries a lot of weight and has a false-positive
// risk, and it duplicates "prove_goal marks the last goal → automatic wrap-up",
// so it is not given to any agent by default; bind it by hand when it is needed.
var defaultUnbound = map[string]bool{"goal_met": true}

// BuiltinToolSeeds merges the built-in tool sets of the agents into a deduplicated
// seed list: a tool with the same name (e.g. list_assets, which several agents
// have) becomes a single entry and the Agents are the union; the tools of
// defaultUnbound are forced to have an empty binding.
func BuiltinToolSeeds() []ToolSeed {
	byAgent := builtinToolsByAgent()
	order := []string{"mainagent", "goals", "planner", "worker", "auto", "asset_mapper", "pentest"}

	type acc struct {
		tool   actool.CoreTool
		agents []string
	}
	m := map[string]*acc{}
	var keys []string
	for _, ak := range order {
		for _, t := range byAgent[ak] {
			a, ok := m[t.Name()]
			if !ok {
				a = &acc{tool: t}
				m[t.Name()] = a
				keys = append(keys, t.Name())
			}
			a.agents = append(a.agents, ak)
		}
	}

	out := make([]ToolSeed, 0, len(keys))
	for _, k := range keys {
		a := m[k]
		agents := a.agents
		if defaultUnbound[k] {
			agents = []string{} // it enters the catalog and can be bound by hand, but by default it is not given to any agent (stored as [] and not as null, like the other tools)
		}
		out = append(out, ToolSeed{
			Key:    k,
			Desc:   a.tool.Description(),
			Schema: a.tool.InputSchema(),
			Agents: agents,
		})
	}
	return out
}

// ToolResolve, if set, post-processes an agent's fully-assembled tool list against
// the DB tools table: it drops tools not bound to this agent (or globally disabled)
// and wraps the rest so the model sees the DB-overridden description/schema and
// the default arguments get injected. Tools with no matching DB row (MCP/skill/host
// tools like traffic) pass through untouched. nil = tools unchanged. Wired in
// server/assembly.go.
var ToolResolve func(ctx context.Context, agentKey string, tools []actool.CoreTool) []actool.CoreTool

// DecorateTool wraps t so Description()/InputSchema() report the DB overrides and
// Call() injects scalar parameter defaults (from schema's "default" props) whenever
// the model omitted them. Name/Prompt/permission/scheduler flags delegate to t, so
// the tool's identity and handler are unchanged. Empty desc/schema fall back to t's.
func DecorateTool(t actool.CoreTool, desc string, schema map[string]any) actool.CoreTool {
	if desc == "" {
		desc = t.Description()
	}
	if len(schema) == 0 {
		schema = t.InputSchema()
	}
	return &overriddenTool{CoreTool: t, desc: desc, schema: schema}
}

// overriddenTool is a CoreTool decorator: it embeds the original (so all behavioral
// methods — Prompt/IsReadOnly/IsConcurrencySafe/CheckPermissions/Name — delegate)
// and overrides only the model-facing description/schema plus default injection.
type overriddenTool struct {
	actool.CoreTool
	desc   string
	schema map[string]any
}

func (o *overriddenTool) Description() string         { return o.desc }
func (o *overriddenTool) InputSchema() map[string]any { return o.schema }

func (o *overriddenTool) Call(ctx context.Context, in json.RawMessage, tc *actool.ToolContext) (actool.Result, error) {
	return o.CoreTool.Call(ctx, injectDefaults(in, o.schema), tc)
}

// injectDefaults fills scalar parameter defaults declared in the (possibly edited)
// schema into the input JSON whenever the model omitted the field or left it empty/
// null. The structure (names/types/required) is untouched — only the default
// values are merged in.
func injectDefaults(in json.RawMessage, schema map[string]any) json.RawMessage {
	defs := scalarDefaults(schema)
	if len(defs) == 0 {
		return in
	}
	m := map[string]json.RawMessage{}
	if len(in) > 0 {
		if err := json.Unmarshal(in, &m); err != nil {
			return in // non-object input: don't touch it
		}
	}
	changed := false
	for k, dv := range defs {
		if cur, ok := m[k]; !ok || isEmptyJSON(cur) {
			m[k] = dv
			changed = true
		}
	}
	if !changed {
		return in
	}
	b, err := json.Marshal(m)
	if err != nil {
		return in
	}
	return b
}

// scalarDefaults extracts properties[k]["default"] for scalar params (string/
// integer/number/boolean). Array/object defaults are skipped: merging them is
// ambiguous and not worth the surprise.
func scalarDefaults(schema map[string]any) map[string]json.RawMessage {
	props, _ := schema["properties"].(map[string]any)
	if len(props) == 0 {
		return nil
	}
	out := map[string]json.RawMessage{}
	for name, raw := range props {
		p, ok := raw.(map[string]any)
		if !ok {
			continue
		}
		dv, ok := p["default"]
		if !ok || dv == nil {
			continue
		}
		switch p["type"] {
		case "string", "integer", "number", "boolean":
			if b, err := json.Marshal(dv); err == nil {
				out[name] = b
			}
		}
	}
	return out
}

func isEmptyJSON(raw json.RawMessage) bool {
	s := string(raw)
	return s == "null" || s == `""`
}
