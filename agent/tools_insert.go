package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/url"
	"strconv"
	"strings"

	"github.com/Autumn-27/artex-insbhrs/db"
	actool "github.com/Autumn-27/norma/tool"
)

// assetInterceptCandidates extracts the domain/IP/URL candidate strings of one
// asset input item that is about to be inserted, for the asset interception match.
// The host of a URL is split out and classified, so that a service/endpoint asset
// that only carries a URL is also matched by a domain/IP rule.
func assetInterceptCandidates(item assetInputItem) (domains, ips, urls []string) {
	add := func(dst *[]string, s string) {
		if s = strings.TrimSpace(s); s != "" {
			*dst = append(*dst, s)
		}
	}
	add(&domains, item.Domain)
	for _, d := range item.BoundDomains {
		add(&domains, d)
	}
	add(&ips, item.IP)
	add(&ips, item.ServiceIP)
	add(&urls, item.URL)
	if item.URL != "" {
		if u, err := url.Parse(item.URL); err == nil {
			if h := u.Hostname(); h != "" {
				if net.ParseIP(h) != nil {
					add(&ips, h)
				} else {
					add(&domains, h)
				}
			}
		}
	}
	return domains, ips, urls
}

// assetInputLabel returns a short label of an asset that is about to be inserted,
// used by the interception notice message.
func assetInputLabel(item assetInputItem) string {
	typ := strings.TrimSpace(item.Type)
	var target string
	switch {
	case strings.TrimSpace(item.Domain) != "":
		target = strings.TrimSpace(item.Domain)
	case strings.TrimSpace(item.URL) != "":
		target = strings.TrimSpace(item.URL)
	case strings.TrimSpace(item.IP) != "":
		target = strings.TrimSpace(item.IP)
	case strings.TrimSpace(item.ServiceIP) != "":
		target = strings.TrimSpace(item.ServiceIP)
	default:
		target = "(unknown)"
	}
	if typ != "" {
		return fmt.Sprintf("[%s] %s", typ, target)
	}
	return target
}

// =====================================================================
// Unified asset insertion tools
// =====================================================================

// SetAssetStore wires the asset store and company store onto this ToolSet
// so the insert_assets, add_company_scope, and list_assets tools are active.
func (t *ToolSet) SetAssetStore(as *db.AssetStore, cs *db.CompanyStore) {
	t.as = as
	t.cs = cs
}

// assetInputItem is one element of the insert_assets "assets" array.
type assetInputItem struct {
	Type string `json:"type"` // root_domain|ip|subdomain|app|service|endpoint

	// ---- root_domain / subdomain ----
	Domain      string   `json:"domain"`
	ICP         string   `json:"icp"`
	RecordType  string   `json:"record_type"`
	RecordValue []string `json:"record_value"`

	// ---- ip ----
	IP           string           `json:"ip"`
	BoundDomains []string         `json:"bound_domains"`
	OpenPorts    []db.PortService `json:"open_ports"`

	// ---- app ----
	AppName     string `json:"app_name"`
	BundleID    string `json:"bundle_id"`
	Category    string `json:"category"`
	Description string `json:"description"`
	AppICP      string `json:"app_icp"`
	CompanyID   *int64 `json:"company_id"` // explicit company link (app only; others auto-attribute via scope)

	// ---- service (http) ----
	URL           string           `json:"url"`
	Technologies  []string         `json:"technologies"`
	StatusCode    *int             `json:"status_code"`
	ContentLength *int64           `json:"content_length"`
	PageTitle     string           `json:"page_title"`
	FaviconMMH3   string           `json:"favicon_mmh3"`
	Auth          []map[string]any `json:"auth"`
	ServiceName   string           `json:"service_name"`
	ServiceIP     string           `json:"service_ip"` // optional enrichment IP

	// ---- service (other) ----
	Port  int    `json:"port"`
	Proto string `json:"proto"`

	// ---- endpoint ----
	Method string           `json:"method"`
	Params []map[string]any `json:"params"`
}

// insertAssets is the unified insert_assets agent tool.
func (t *ToolSet) insertAssets() actool.CoreTool {
	return writeTool(
		"insert_assets",
		"Register newly discovered assets in batches, several types can be mixed in one call (see the type enum).\n"+
			"Required fields per type: root_domain→domain; ip→ip (it must be an IPv4/IPv6 address, not a hostname); subdomain→domain; app→app_name; service(HTTP)→url; service(non-HTTP)→service_name+port (fill at least one of ip/domain); endpoint→url+method. The meaning of the other fields is described with each of them.\n"+
			"auth/technologies/params are merged (append), they do not overwrite the existing values.\n"+
			"Returns: {results:[{index,id,type}], errors:[{index,error}]}",
		obj(map[string]any{
			// task_id is not exposed to the model: the task a worker belongs to is assigned
			// authoritatively by the program through SetTaskID (see the handler).
			"assets": map[string]any{
				"type":        "array",
				"description": "the array of assets, every element is one asset record",
				"items": obj(map[string]any{
					"type": map[string]any{
						"type":        "string",
						"enum":        []string{"root_domain", "ip", "subdomain", "app", "service", "endpoint"},
						"description": "the asset type",
					},
					// root_domain / subdomain
					"domain":      str("the root domain or the subdomain (required for root_domain/subdomain)"),
					"icp":         str("the ICP filing number (optional)"),
					"record_type": str("the DNS record type: A/AAAA/CNAME/MX etc. (optional for subdomain)"),
					"record_value": map[string]any{
						"type":        "array",
						"items":       map[string]any{"type": "string"},
						"description": "the list of DNS record values (optional for subdomain, e.g. [\"1.2.3.4\",\"2.3.4.5\"])",
					},
					// ip
					"ip": str("the IP address, it must be an IPv4/IPv6 address and not a hostname (for a hostname use the domain field with type=subdomain); it is required for the ip type; it can be filled for the service/endpoint types to link the IP"),
					"bound_domains": map[string]any{
						"type":        "array",
						"items":       map[string]any{"type": "string"},
						"description": "the list of domains bound to this IP (optional for the ip type)",
					},
					"open_ports": map[string]any{
						"type":        "array",
						"description": "the list of open ports (optional for the ip type)",
						"items": obj(map[string]any{
							"port":    intp("the port number"),
							"service": str("the service name, e.g. http/ssh/mysql etc. (optional)"),
						}, "port"),
					},
					// app
					"app_name":    str("the name of the application (required for the app type)"),
					"bundle_id":   str("the Bundle ID (optional for the app type)"),
					"category":    str("the category of the application (optional)"),
					"description": str("the description of the application (optional)"),
					"app_icp":     str("the ICP filing of the application (optional)"),
					"company_id":  intp("the id of the owning company (optional for the app type; an app cannot be attributed automatically through the scope, so it has to be given explicitly. The id is returned by add_company_scope)"),
					// service (http)
					"url":         str("the complete URL, with the scheme and the port (required for an HTTP service; service_type is set to http automatically)"),
					"status_code": intp("the HTTP response status code, e.g. 200/301/403/404 (optional)"),
					"content_length": map[string]any{
						"type":        "integer",
						"description": "the size of the HTTP response body in bytes (optional)",
					},
					"page_title":   str("the content of the page <title> (optional)"),
					"favicon_mmh3": str("the MMH3 hash of the favicon (optional)"),
					"technologies": map[string]any{
						"type":        "array",
						"items":       map[string]any{"type": "string"},
						"description": "the list of fingerprints/technologies, e.g. [\"Nginx\",\"Vue\",\"Bootstrap\"] (optional)",
					},
					"auth": map[string]any{
						"type":        "array",
						"description": "the list of discovered credentials, each one holds the fields type/username/password etc. (optional, appended and never overwriting)",
						"items":       map[string]any{"type": "object"},
					},
					// service (other, non-HTTP)
					"service_name": str("the service name, e.g. ssh/mysql/redis (required for a non-HTTP service)"),
					"port":         intp("the port number (required for a non-HTTP service)"),
					// endpoint
					"method": str("the HTTP method: GET/POST/PUT/PATCH/DELETE etc. (required for endpoint)"),
					"params": map[string]any{
						"type":        "array",
						"description": "the list of request parameters, each one holds location(query/body/header/path)/name/value/type (optional, appended and never overwriting)",
						"items":       map[string]any{"type": "object"},
					},
				}, "type"),
			},
		}, "assets"),
		func(ctx context.Context, in json.RawMessage) (actool.Result, error) {
			if t.as == nil {
				return actool.Errorf("insert_assets is not enabled: the AssetStore is not initialized"), nil
			}
			var a struct {
				Assets []assetInputItem `json:"assets"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("invalid input: " + err.Error()), nil
			}
			// task_id is assigned authoritatively by the program (worker: SetTaskID) and
			// the value passed in by the model is not accepted — that avoids assets that
			// are not attributed to a task or that are attributed to the wrong task. The
			// callers without a task context (auto/pentest/chat) have t.taskID=0.
			taskID := t.taskID

			type result struct {
				Index int    `json:"index"`
				ID    int64  `json:"id"`
				Type  string `json:"type"`
			}
			type errEntry struct {
				Index int    `json:"index"`
				Error string `json:"error"`
			}

			var results []result
			var errs []errEntry

			// The asset gate rules are loaded once; if the read fails the check is skipped
			// (it does not block the insertion).
			// The interception rules = the global ones ∪ the task-level block ones; the
			// allowed rules = the task-level allow ones.
			blockRules, _ := t.as.ListAssetInterceptRules()
			var allowRules []db.AssetInterceptRule
			if t.taskID > 0 {
				if tb, ta, err := t.as.TaskInterceptRulesSplit(t.taskID); err == nil {
					blockRules = append(blockRules, tb...)
					allowRules = ta
				}
			}

			for i, item := range a.Assets {
				// The asset gate: first block, then allow; a rejected asset must not be
				// inserted (the Upsert and the side effects are skipped).
				domains, ips, urls := assetInterceptCandidates(item)
				if d := db.EvaluateAssetGate(blockRules, allowRules, domains, ips, urls); !d.Allowed {
					errs = append(errs, errEntry{
						Index: i,
						Error: fmt.Sprintf("the asset %s %s, the insertion is forbidden", assetInputLabel(item), d.Reason),
					})
					continue
				}

				typ := strings.TrimSpace(item.Type)
				var id int64
				var err error

				switch typ {
				case "root_domain":
					id, err = t.as.UpsertRootDomain(db.UpsertRootDomainReq{
						Domain: item.Domain,
						ICP:    item.ICP,
						TaskID: taskID,
					})

				case "ip":
					id, err = t.as.UpsertIP(db.UpsertIPReq{
						IP:           item.IP,
						BoundDomains: item.BoundDomains,
						OpenPorts:    item.OpenPorts,
						TaskID:       taskID,
					})

				case "subdomain":
					id, err = t.as.UpsertSubdomain(db.UpsertSubdomainReq{
						Domain:      item.Domain,
						RecordType:  item.RecordType,
						RecordValue: item.RecordValue,
						ICP:         item.ICP,
						TaskID:      taskID,
					})

				case "app":
					id, err = t.as.UpsertApp(db.UpsertAppReq{
						Name:        item.AppName,
						BundleID:    item.BundleID,
						Category:    item.Category,
						Description: item.Description,
						ICP:         item.AppICP,
						CompanyID:   item.CompanyID,
						TaskID:      taskID,
					})

				case "service":
					// distinguish HTTP vs other by presence of url
					if item.URL != "" {
						// agent may send "ip" or "service_ip" for the enrichment IP; accept both
						svcIP := item.ServiceIP
						if svcIP == "" {
							svcIP = item.IP
						}
						id, err = t.as.UpsertHTTPService(db.UpsertHTTPServiceReq{
							URL:           item.URL,
							Technologies:  item.Technologies,
							StatusCode:    item.StatusCode,
							ContentLength: item.ContentLength,
							PageTitle:     item.PageTitle,
							FaviconMMH3:   item.FaviconMMH3,
							Auth:          item.Auth,
							IP:            svcIP,
							TaskID:        taskID,
						})
					} else {
						id, err = t.as.UpsertOtherService(db.UpsertOtherServiceReq{
							Domain:      item.Domain,
							IP:          item.IP,
							Port:        item.Port,
							ServiceName: item.ServiceName,
							Auth:        item.Auth,
							TaskID:      taskID,
						})
					}

				case "endpoint":
					id, err = t.as.UpsertEndpoint(db.UpsertEndpointReq{
						URL:    item.URL,
						Method: item.Method,
						Params: item.Params,
						IP:     item.ServiceIP,
						TaskID: taskID,
					})

				default:
					errs = append(errs, errEntry{Index: i, Error: "unknown type: " + typ})
					continue
				}

				if err != nil {
					errs = append(errs, errEntry{Index: i, Error: err.Error()})
					continue
				}
				if intelligenceEnabled() && typ == "service" && taskID > 0 {
					for _, auth := range item.Auth {
						raw, _ := json.Marshal(auth)
						input := db.IntelligenceInput{Kind: "credential", Title: fmt.Sprintf("the credentials of the service #%d", id), Content: string(raw), Evidence: fmt.Sprintf("reported by insert_assets, the service asset #%d, the source intent #%d", id, t.ownerNode), Confidence: "observed", Status: "unverified", AssetIDs: []int64{id}}
						if _, err := t.saveIntelligence(ctx, 0, input); err != nil {
							errs = append(errs, errEntry{Index: i, Error: "the asset was saved but the credential intelligence was not saved: " + err.Error()})
						}
					}
				}
				results = append(results, result{Index: i, ID: id, Type: typ})
				t.writes.Assets++
				t.anchorOwner(id)
				if taskID > 0 {
					var sourceNodeID *int64
					if t.ownerNode > 0 {
						nodeID := t.ownerNode
						sourceNodeID = &nodeID
					}
					summary := "the Agent registered it through insert_assets"
					if t.ownerNode > 0 {
						summary = fmt.Sprintf("the Worker intent #%d registered it through insert_assets", t.ownerNode)
					}
					_ = t.as.SetTaskAssetSource(taskID, id, "agent", summary, sourceNodeID)
				}
				// Automatic entry into the test scope (source='auto'): only for the item that
				// the worker inserted explicitly at the top level, a conservative scope is
				// added according to its type; the assets derived as a side effect do not go
				// through here, so the scope is not blindly widened. Nothing happens when taskID=0.
				// It is unrelated to the coverage switch: task_scope is the scope boundary of
				// the task (the filter baseline for the list/queries), the coverage switch only
				// decides whether it is used as the denominator of the metrics, it does not
				// decide whether the scope itself accumulates.
				{
					svcIP := item.ServiceIP
					if svcIP == "" {
						svcIP = item.IP
					}
					_ = t.as.AddAutoScope(taskID, typ, item.Domain, item.URL, svcIP)
				}
			}

			return jsonResult(map[string]any{
				"results": results,
				"errors":  errs,
			})
		},
	)
}

// addCompanyScope writes to company_scope table and triggers asset attribution.
func (t *ToolSet) addCompanyScope() actool.CoreTool {
	return writeTool(
		"add_company_scope",
		"Add a domain/IP/CIDR/ICP filing/company keyword to the 【asset scope】 of a company — the domains, the networks and the ICP automatically claim the matching assets, the keywords are only given to the Agent as a scope hint.\n"+
			"The company name is unique: if the company does not exist it is created, if it exists it is reused (the scope is only merged into it).\n"+
			"One scope entry per line, the system recognizes them automatically: root domain / URL / single IP / CIDR range / ICP filing / company keyword.\n"+
			"Always give a reason that explains the attribution basis (whois/certificate/ASN etc.).\n"+
			"Guardrails: a bare TLD and an over-wide range are rejected (an IPv4 prefix has to be /16-/32, an IPv6 prefix has to be /32-/128), an invalid line is skipped and returned in the errors.",
		obj(map[string]any{
			"company": str("the company name (created when it does not exist, reused when it exists; the name is unique)"),
			"scope":   str("the asset scope, one entry per line: domain / URL / IP / CIDR / ICP filing / company keyword"),
			"reason":  str("the attribution basis (the evidence/the source), it is mandatory"),
			"logo":    str("the URL of the company icon (optional; it only takes effect when the company is created)"),
		}, "company", "scope"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if t.cs == nil {
				return actool.Errorf("add_company_scope is not enabled: the CompanyStore is not initialized"), nil
			}
			var a struct {
				Company string `json:"company"`
				Scope   string `json:"scope"`
				Reason  string `json:"reason"`
				Logo    string `json:"logo"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf(err.Error()), nil
			}
			if strings.TrimSpace(a.Company) == "" {
				return actool.Errorf("company must not be empty"), nil
			}
			companyID, _, err := t.cs.UpsertCompany(a.Company, a.Logo)
			if err != nil {
				return actool.Errorf("failed to create/get the company: " + err.Error()), nil
			}
			lines := splitLines(a.Scope)
			added, skipped, invalid, errMsgs := t.cs.AddScope(companyID, lines, a.Reason)
			out := map[string]any{
				"company_id": companyID,
				"added":      added,
				"skipped":    skipped,
				"invalid":    invalid,
			}
			if len(errMsgs) > 0 {
				out["errors"] = errMsgs
			}
			return jsonResult(out)
		},
	)
}

// addTaskScope lets the plan agent add test scope to THE CURRENT TASK — the coverage
// denominator and the task's authorization edge. Worker discoveries are auto-scoped
// (precise host) by insertAssets; this tool is for DELIBERATELY WIDENING: pull a whole
// root domain or whole company into scope, or add a specific subdomain / ip.
func (t *ToolSet) addTaskScope() actool.CoreTool {
	return writeTool(
		"add_task_scope",
		"Add a test scope to 【the current task】 — it is the authorization boundary of the task and the denominator of the asset test coverage.\n"+
			"kind supports: company(all the assets of a company) / root_domain(the whole root domain, including all the subdomains) / subdomain(one exact subdomain) / ip / cidr / icp / keyword.\n"+
			"Note: the hosts that the worker runs into are 【automatically】 added to the scope by the system (as an exact subdomain); this tool is for 【actively widening】 the scope — pulling a whole root domain / a whole company in, or adding a specific subdomain / IP.\n"+
			"value: company takes the company name or its id (the company has to exist already); root_domain/subdomain take a domain; ip/cidr take an IP or a range; icp/keyword take a filing number or a company keyword.\n"+
			"Always give a reason that explains the basis (it is auditable). Use the entries array for several entries.",
		obj(map[string]any{
			"entries": map[string]any{"type": "array", "description": "in batch: [{kind, value}]. kind∈company/root_domain/subdomain/ip/cidr/icp/keyword.", "items": map[string]any{"type": "object"}},
			"kind":    str("[single] company / root_domain / subdomain / ip / cidr / icp / keyword"),
			"value":   str("[single] the company name or id / a domain / an IP / a CIDR / an ICP / a keyword"),
			"reason":  str("the basis of the addition (used for the audit), it is mandatory"),
		}),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if t.as == nil {
				return actool.Errorf("add_task_scope is not enabled: the AssetStore is not initialized"), nil
			}
			if t.taskID <= 0 {
				return actool.Errorf("add_task_scope requires the task context (there is no task right now)"), nil
			}
			type scopeEntry struct {
				Kind  string `json:"kind"`
				Value string `json:"value"`
			}
			var a struct {
				Entries    []scopeEntry `json:"entries"`
				scopeEntry              // the single mode
				Reason     string       `json:"reason"`
			}
			_ = json.Unmarshal(in, &a)
			items := a.Entries
			if len(items) == 0 {
				items = []scopeEntry{a.scopeEntry}
			}
			var added []map[string]any
			errs := map[string]string{}
			for i, e := range items {
				ts, err := t.as.AddAgentScope(t.taskID, strings.TrimSpace(e.Kind), e.Value, a.Reason, "agent")
				if err != nil {
					errs[strconv.Itoa(i)] = err.Error()
					continue
				}
				added = append(added, map[string]any{"kind": ts.Kind, "domain": ts.Domain, "net": ts.Net, "value": ts.Value, "company_id": ts.CompanyID})
			}
			out := map[string]any{"added": added}
			if len(errs) > 0 {
				out["errors"] = errs
			}
			return jsonResult(out)
		},
	)
}

// listUntestedAssets lets the plan agent pull the current + directly inherited
// scope's not-yet-tested assets on demand (filter by type, paginated).
func (t *ToolSet) listUntestedAssets() actool.CoreTool {
	return readTool(
		"list_untested_assets",
		"Query the assets of 【the current task and the directly related tasks】 that are not covered by a fact anchor yet (the related scope is read-only, it helps you judge whether to test them further, it does not decide for you).\n"+
			"Optionally filter by asset type: root_domain/subdomain/service/app/endpoint/ip.\n"+
			"Pagination: page starts at 1, page_size defaults to 10. Returns {assets:[{id,type,label}], total, page, page_size}. Only available in a task context.",
		obj(map[string]any{
			"type":      str("the asset type filter (optional): root_domain/subdomain/service/app/endpoint/ip"),
			"page":      intp("the page number, starting at 1 (default 1)"),
			"page_size": intp("the number of entries per page (default 10)"),
		}),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if t.as == nil {
				return actool.Errorf("list_untested_assets is not enabled: the AssetStore is not initialized"), nil
			}
			if t.taskID <= 0 || t.ts == nil {
				return actool.Errorf("list_untested_assets requires the task context"), nil
			}
			var a struct {
				Type     string `json:"type"`
				Page     int    `json:"page"`
				PageSize int    `json:"page_size"`
			}
			_ = json.Unmarshal(in, &a)
			if a.Page <= 0 {
				a.Page = 1
			}
			if a.PageSize <= 0 {
				a.PageSize = 10
			}
			offset := (a.Page - 1) * a.PageSize
			assets, total, err := t.as.ListUntestedAssetsWithSources(t.taskID, strings.TrimSpace(a.Type), a.PageSize, offset)
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			return jsonResult(map[string]any{
				"assets": assets, "total": total, "page": a.Page, "page_size": a.PageSize,
			})
		},
	)
}

// listAssets lets an agent query the asset table.
func (t *ToolSet) listAssets() actool.CoreTool {
	return readTool(
		"list_assets",
		"Query the asset inventory: search with a DSL expression, or fetch directly by id/ids; pagination is supported. By default it only returns the assets of the current task and of the directly related tasks; once the user enabled the sharing of the global assets the global assets can be queried too.\n"+
			"DSL: field=value fuzzy (ILIKE) | field==value exact | field!=value exclusion | the numeric fields support > >= < <= | a bare word = a full-text fuzzy match; AND/OR can be combined (AND has the higher priority) and parentheses can group them. The asset type uses its own type parameter, it does not go into the DSL.\n"+
			"When neither id nor ids is passed, the dsl must not be empty (an unconditional full query is not allowed).\n"+
			"Available fields: domain(root/sub/service domain), root_domain, ip, url, page_title, icp, service_name, app_name, method(e.g. GET/POST), service_type(http|other), record_type(e.g. A/CNAME), technology(array, =fuzzy ==exact), port/status_code/company_id(integer).\n"+
			"Examples: status_code>=400 AND technology=shiro ; (port==80 OR port==443) AND technology=nginx",
		obj(map[string]any{
			"dsl":    str(`the DSL query expression (the syntax/the fields are described in the tool description). It must not be empty when neither id nor ids is passed.`),
			"type":   str("the asset type filter: root_domain|ip|subdomain|app|service|endpoint (a separate field, it can be combined with the dsl; the type alone is not enough to query, the dsl is still needed)"),
			"id":     intp("fetch a single asset directly by its id (optional, mutually exclusive with dsl/type)"),
			"ids":    map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "fetch several assets directly by their ids (optional, mutually exclusive with dsl/type)"},
			"limit":  intp("the limit of the result, default 10 (optional)"),
			"offset": intp("the pagination offset, default 0 (optional)"),
		}),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if t.as == nil {
				return actool.Errorf("list_assets is not enabled: the AssetStore is not initialized"), nil
			}
			var a struct {
				DSL    string  `json:"dsl"`
				Type   string  `json:"type"`
				ID     int64   `json:"id"`
				IDs    []int64 `json:"ids"`
				Limit  int     `json:"limit"`
				Offset int     `json:"offset"`
			}
			_ = json.Unmarshal(in, &a)
			if a.Limit <= 0 {
				a.Limit = 10
			}

			var assets []*db.Asset
			var err error
			switch {
			case a.ID > 0:
				assets, err = t.as.GetByIDsInScope(t.taskID, []int64{a.ID})
			case len(a.IDs) > 0:
				assets, err = t.as.GetByIDsInScope(t.taskID, a.IDs)
			case a.DSL != "":
				assets, err = t.as.QueryDSLInScope(a.DSL, a.Type, t.taskID, a.Limit, a.Offset)
			default:
				return actool.Errorf("the dsl must not be empty when neither id nor ids is passed: an unconditional query of all the assets is not allowed, please provide a query condition"), nil
			}
			if err != nil {
				return actool.Errorf("DSL error: " + err.Error()), nil
			}
			return jsonResult(map[string]any{
				"count":  len(assets),
				"assets": assets,
			})
		},
	)
}

// listCompanies lets an agent enumerate the companies with their scope + asset count.
func (t *ToolSet) listCompanies() actool.CoreTool {
	return readTool(
		"list_companies",
		"List the 【companies】 that are visible in the current task with their asset scope and the number of visible assets; once the global assets are shared the global companies can be queried too. It is used to see which companies there are and to "+
			"get the company_id (it is used to link an app in insert_assets and to filter list_assets by company_id)."+
			"The optional search filters the companies by a fuzzy name match (case-insensitive), an empty value returns all of them.",
		obj(map[string]any{
			"search": str("filter the companies by a fuzzy name match (optional, case-insensitive); an empty value returns all of them"),
		}),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if t.cs == nil {
				return actool.Errorf("list_companies is not enabled: the CompanyStore is not initialized"), nil
			}
			var a struct {
				Search string `json:"search"`
			}
			_ = json.Unmarshal(in, &a)
			cos, err := t.cs.ListCompaniesForTask(t.taskID)
			if err != nil {
				return actool.Errorf("failed to query the companies: " + err.Error()), nil
			}
			q := strings.ToLower(strings.TrimSpace(a.Search))
			type companyOut struct {
				ID         int64    `json:"id"`
				Name       string   `json:"name"`
				AssetCount int      `json:"asset_count"`
				Scope      []string `json:"scope"`
			}
			out := make([]companyOut, 0, len(cos))
			for _, c := range cos {
				if q != "" && !strings.Contains(strings.ToLower(c.Name), q) {
					continue
				}
				scope := make([]string, 0, len(c.Scope))
				for _, r := range c.Scope {
					scope = append(scope, r.Raw)
				}
				out = append(out, companyOut{ID: c.ID, Name: c.Name, AssetCount: c.AssetCount, Scope: scope})
			}
			return jsonResult(map[string]any{"count": len(out), "companies": out})
		},
	)
}

// splitLines splits a multi-line string into non-empty trimmed lines.
func splitLines(s string) []string {
	var out []string
	for _, line := range strings.Split(s, "\n") {
		line = strings.TrimSpace(line)
		if line != "" {
			out = append(out, line)
		}
	}
	return out
}

// WorkerTools returns the tool set for a work agent.
func (t *ToolSet) WorkerTools() []actool.CoreTool {
	return []actool.CoreTool{
		// list_findings is kept: before reporting a vulnerability, look up the confirmed
		// findings of this task to avoid reporting the same vulnerability twice.
		t.listFindings(),
		t.addFinding(), t.recordFact(), t.recordIntelligence(),
		// asset management (the handlers guard the nil store internally).
		// add_company_scope is not given to the worker: defining the asset scope of a
		// company is the duty of the planner/main/Auto, the worker only explores.
		t.insertAssets(), t.listAssets(),
		// Looking back across the works: the worker may also reuse the observations of the
		// other works to avoid doing the same work twice.
		// search_all_worker_traces: it does not need to know the intent_id first, it
		// fetches the matching steps globally by keyword;
		// get_worker_trace: once a work is locked, it lists the steps / searches in place
		// / gets the full content.
		t.searchAllWorkerTraces(), t.getWorkerTrace(),
		// node_detail: once the worker has the intent_id/the node id, it can read the full
		// details of that node (it goes with the look-back above).
		t.nodeDetail(),
		// The tools below are still NOT given to the worker, they stay with the
		// planner/main (reading the context and the cross-work retrospective are the
		// duties of the planner, the worker only executes a single intent and writes
		// the results back): list_facts / list_companies / list_worker_traces.
	}
}

// MainAgentTools returns the human-interface tool set.
func (t *ToolSet) MainAgentTools() []actool.CoreTool {
	return []actool.CoreTool{
		t.graphOverview(), t.listFindings(), t.listFacts(), t.nodeDetail(),
		t.expandDigest(), // cold-digest §6.1
		t.getWorkerOutput(), t.getWorkerTrace(), t.searchAllWorkerTraces(), t.addHint(), t.addIntent(),
		// steer_work: the human can inject a course-correction into a running intent
		// (work) in real time (it does not interrupt and does not discard the progress).
		t.steerWorkTool(),
		// set_goals: the human can add a new final goal to this task at runtime (the
		// planner judges again whether it is met).
		t.setGoals(),
		// set_constraints: the human can add/change the operation constraints of this
		// task at runtime (allow/deny), they bound the exploration of the planner/worker.
		t.setConstraints(),
		// asset management (the handlers guard the nil store internally)
		t.insertAssets(), t.addCompanyScope(), t.listAssets(),
		t.addFinding(), t.recordFact(), t.recordIntelligence(),
		t.addTaskScope(),
		// list_untested_assets: query the untested assets of this task on demand (type +
		// pagination) and decide for yourself whether to test them.
		t.listUntestedAssets(),
	}
}

// AllDomainTools returns the union of all domain tools across all agent types,
// deduped by name (mainagent order wins). Used by the server to build a registry
// for injecting domain tools into agents (Auto, custom) that don't own a per-task
// ToolSet. The caller provides real stores; tools are callable at taskID=0 scope.
func (t *ToolSet) AllDomainTools() []actool.CoreTool {
	seen := map[string]bool{}
	var out []actool.CoreTool
	all := append(append(t.MainAgentTools(), t.PlannerTools()...), t.WorkerTools()...)
	for _, tool := range all {
		if !seen[tool.Name()] {
			seen[tool.Name()] = true
			out = append(out, tool)
		}
	}
	return out
}
