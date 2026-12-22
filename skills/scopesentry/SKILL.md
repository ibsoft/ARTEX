---
name: scopesentry-mcp
description: 'Manage a security scanning platform (projects, tasks, templates, assets, nodes) through the ScopeSentry MCP. Use it when the user mentions ScopeSentry, MCP, API Key, scan tasks or asset queries.'
---

# ScopeSentry MCP Usage Guide

For users of an **already deployed ScopeSentry instance**. Connect to the platform through Cursor (or another MCP client); no local source code is needed.

## 1. Preparation

### 1.1 Confirm that the service is reachable

- Default web interface: `http://<host>`
- MCP endpoint: `http://<host>/mcp` (if a reverse proxy or a frontend proxy sits in front, use the effective `/mcp` address)

### 1.2 Create an API Key

1. Log into the ScopeSentry web interface in the browser
2. Open the **API Key** management page and create a key (or have an administrator create it through an API)
3. Save the returned `ssk_...` string (**it is shown only once**)

### 1.3 Configure the MCP server in Cursor

Cursor → Settings → MCP → add a server:

```json
{
  "mcpServers": {
    "scopesentry": {
      "url": "http://<your-host>:8082/mcp",
      "headers": {
        "X-API-Key": "ssk_your_key"
      }
    }
  }
}
```

You can also use: `Authorization: Bearer ssk_your_key`

After configuring, restart the MCP server or reload Cursor and confirm that tools such as `list_projects` and `list_assets` appear in the tool list.

---

## 2. Tool Overview


| Tool                     | Purpose                                   |
| ---------------------- | ----------------------------------------- |
| `list_projects`        | Project tree grouped by tag (with project IDs) |
| `list_projects_data`   | Paginated project list, searchable by name     |
| `get_project`          | Project details                       |
| `create_project`       | Create a project                      |
| `list_tasks`           | List of scan tasks                    |
| `get_task`             | Task details                         |
| `list_scan_templates`  | List of scan templates                |
| `get_scan_template`    | Template details                      |
| `list_plugin_modules`  | Names of the scan pipeline modules         |
| `list_plugins`         | Available plugins (with hash and default parameters) |
| `create_scan_template` | Create a scan template               |
| `create_scan_task`     | Create a scan task                   |
| `list_assets`          | Query the various asset types (paginated list)  |
| `count_assets`         | Count the assets (`/api/assets/common/total`)    |
| `get_asset_detail`     | Asset or vulnerability details        |
| `add_asset_tag`        | Add a tag to an asset                |
| `list_nodes`           | List of scan nodes                   |


The parameters of each tool are defined by the MCP tool description (schema); the search and filter syntax of `list_assets` / `count_assets` is identical, so read the `list_assets` description before querying assets.

Use `count_assets` when you need to know the total number of records (it corresponds to the web pagination total endpoint) instead of paging through `list_assets` repeatedly just to count them.

---

## 3. Common Workflows

### 3.1 Query the assets of a project

When the user or the context **already contains a project condition**, prefer adding `filter.project` to narrow the scope down and avoid a slow response caused by too much cross-project data. Without a clear project, the project filter is not mandatory.

1. `list_projects` or `list_projects_data` to obtain the **ObjectID** of the target project (`id` / `children[].value`)
2. `list_assets` with `filter.project` (**it must be the ID, not the project display name**)

```json
{
  "asset_type": "asset",
  "pageIndex": 1,
  "pageSize": 20,
  "search": "domain=^example.com",
  "filter": {
    "project": ["<project ObjectID>"]
  }
}
```

### 3.2 Create a scan task

1. `list_nodes` to obtain the names of the online nodes
2. `list_scan_templates` or `create_scan_template` to obtain the template **ObjectID**
3. `create_scan_task`: `name` and `node` are required, `template` takes the template ID (not the template name)

**Target source `targetSource` (identical to the web UI):**

| targetSource | Description | Required parameters |
| --- | --- | --- |
| `general` | Enter the targets directly | `target` |
| `project` | Read the targets from a project | `project` (array of project ObjectIDs) |
| `asset` | Search the web asset inventory | `search`; optional `project`, `filter`, `targetNumber` |
| `RootDomain` | Search the root domain inventory | `search`; optional `project`, `filter`, `targetNumber` |
| `subdomain` | Search the subdomain inventory | `search`; optional `project`, `filter`, `targetNumber` |
| `UrlScan` | Search the URL scan results | `search`; optional `project`, `filter`, `targetNumber` |
| `*Source` (e.g. `subdomainSource`) | Created from "select/search" on the asset page | `search` when `targetTp=search`; `targetIds` when `targetTp=select` |

**Example — scanning a root domain directly:**

```json
{
  "name": "example-subdomain-collection",
  "node": ["node-1"],
  "template": "<template ObjectID>",
  "targetSource": "general",
  "target": "example.com\nfoo.com",
  "project": ["<project ObjectID>"]
}
```

**Example — continuing a scan from the subdomain inventory (filtered by the previous task name):**

```json
{
  "name": "example-ports-and-vulnerabilities",
  "node": ["node-1"],
  "template": "<follow-up module template ObjectID>",
  "targetSource": "subdomain",
  "search": "task==\"example-subdomain-collection\"",
  "project": ["<project ObjectID>"]
}
```

### 3.3 Full information collection for root domains (two phases recommended)

When the input is a **root domain** and you want to do **full information collection**, run two scans instead of the whole pipeline at once.

**Reason:** distributed tasks are dispatched **per single target**. When the target is a root domain, the subdomains that a node discovers are also executed on that node with the follow-up modules, which easily leads to an uneven load, a slow run and more errors.

**Best practice:**

1. **Phase 1 — subdomains only**
   - `targetSource`: `general`
   - `target`: all root domains (multiple lines)
   - Template: only enable `SubdomainScan` and `SubdomainSecurity` (subdomain scan + subdomain takeover)
   - Use `get_task` to wait for the task to finish

2. **Phase 2 — follow-up modules**
   - `targetSource`: `subdomain`
   - `search`: `task=="<name of the phase 1 task>"` (an exact task name match)
   - Optional `project` to narrow the scope
   - Template: port scan, asset mapping, vulnerability scan, etc. (may exclude SubdomainScan)
   - The subdomains are dispatched to the nodes as independent targets, which is much more efficient in parallel

In the web UI you can also filter the "subdomain" asset page by task name and then use "create a task from subdomains"; the result is the same.

```mermaid
flowchart LR
  A[Root domain list] --> B[Phase 1: general + SubdomainScan]
  B --> C[Subdomains stored]
  C --> D[Phase 2: subdomain + task==phase 1 task name]
  D --> E[Port/asset/vulnerability modules]
```

### 3.4 Create a scan template

1. `list_plugin_modules` → the list of module names
2. `list_plugins` (optionally filtered by `module`) → the `hash` and the default `parameter` of each plugin
3. `create_scan_template`: use `modules` to specify "module → array of plugin hashes"

---

## 4. Asset Queries (`list_assets` / `count_assets`)

`count_assets` and `list_assets` use the same `asset_type`, `search` and `filter`, and return `{ "total": N }`, which corresponds to the web endpoint `/api/assets/common/total`.

```json
{
  "asset_type": "subdomain",
  "search": "task==\"<task name>\"",
  "filter": {"project": ["<project ObjectID>"]}
}
```

**Performance advice (for both `list_assets` and `count_assets`):** when a project condition exists, prefer `filter.project` to narrow the scope; inside `search`, use `==` (exact match) or the `^` prefix match for indexed fields (see [4.3](#43-search-search-expression)) and avoid broad `=` fuzzy queries that slow the response down. Without a project context, the project filter is not mandatory.

The types that support `filter.project` are listed in the table of [4.4](#44-filter-exact-filtering).

### 4.1 Asset type `asset_type`

`asset`, `RootDomain`, `subdomain`, `app`, `mp`, `UrlScan`, `SensitiveResult`, `DirScanResult`, `crawler`, `vulnerability`, `PageMonitoring`, `IPAsset`, `SubdomainTakerResult`

Alias examples: `web`→asset, `vuln`→vulnerability, `ip`→IPAsset, `url`→UrlScan

### 4.2 Parameter Description


| Parameter                | Description                                            |
| ------------------------ | ------------------------------------------------------ |
| `pageIndex` / `pageSize` | Paging, default 1 / 20                                  |
| `search`                 | Search expression (see the next section)               |
| `filter`                 | Exact filtering JSON (see the next section)             |
| `sort`                   | Only UrlScan and DirScanResult support sorting by `length` |
| `sid`                    | Only SensitiveResult: the name of the sensitive rule   |


`search` and `filter` **can be used together**.

### 4.3 search search expression

A custom DSL (**not SQL**):


| Operator | Meaning                        | Indexed | Example                         |
| ---- | ---- | ---- | ---------------------------- |
| `=`  | Fuzzy match (regex)            | Not indexed | `domain=example`           |
| `==` | Exact match (equality)         | **Indexed** | `port==443`                |
| `!=` | Exclusion                      | — | `port!="80"`                   |
| `&&` | AND                            | — | `domain==example.com && port==443` |
| `||` | OR                             | — | `title=admin || body=login`    |


**Indexes and operators:** fields such as `domain`, `ip`, `port` and `title` are indexed, but only **`==` equality** or a **prefix match whose value starts with `^`** (e.g. `domain=^example.com`) can use the index; **`=` is turned into a regex fuzzy match and cannot use the index**, which becomes slow with large amounts of data.

**Search fields common to all types:** `tag`, `task` (task name), `rootDomain`

**project must not be written inside search** (it is invalid or causes an error when combined with `&&`). Use `filter.project` to filter by project.

**Common search fields per type:**


| asset_type           | Fields                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------- |
| asset                | domain, ip, port, service, app, title, statuscode, icon, banner, type, body, header |
| RootDomain           | domain, icp, company                                                                |
| subdomain            | domain, ip, type, value                                                             |
| app                  | name, icp, company, category, description, url, apk                                 |
| mp                   | name, icp, company, category, description, url                                      |
| UrlScan              | url, input, source, resultId, type                                                  |
| SensitiveResult      | url, sname, body, info, md5                                                         |
| DirScanResult        | url, statuscode, redirect, length                                                   |
| vulnerability        | url, vulname, matched, request, response, level                                     |
| crawler              | url, method, body, resultId                                                         |
| PageMonitoring       | url, hash, diff, response                                                           |
| IPAsset              | ip, domain, port, service, webServer, app                                           |
| SubdomainTakerResult | domain, value, type, response                                                       |


**search examples:**

- `domain==www.example.com && port==443` (equality, uses the index)
- `domain=^example.com` (prefix match, uses the index)
- `ip==192.168.1.1`
- `task=="<task name>"`
- `level==high` (vulnerability)
- `statuscode==200` (DirScanResult)

Only use `=` when a fuzzy containment match is really needed, e.g. `title=admin` (it does not use the index, so it should be combined with a project or other conditions to narrow the scope).

### 4.4 filter exact filtering

A JSON object: several values for the same key are **OR**, different keys are **AND**.

**Prefer `project` when a project condition exists:** if the user or the context already names a project and the asset_type supports `project`, add it to narrow the scope; without project information it is not mandatory.


| filter key   | Meaning       | Value description                                                  |
| ------------ | -------- | -------------------------------------------------------- |
| `project`    | Owning project     | **ObjectID**, obtained with `list_projects` / `list_projects_data` |
| `task`       | Source task     | **Task name**, the `name` of `list_tasks`                         |
| `port`       | Port       | e.g. `"443"`                                                |
| `service`    | Service/protocol   | e.g. `"https"`                                              |
| `app`        | Application fingerprint | e.g. `"Nginx"`                                              |
| `icon`       | Icon hash  |                                                          |
| `statuscode` | HTTP status code | Mainly used for asset                                               |
| `status`     | Status       | UrlScan/DirScan HTTP code; the handling status of vulnerabilities/sensitive results |
| `level`      | Vulnerability level    | critical / high / medium / low / info                    |
| `type`       | Type       | e.g. the record type A of a subdomain, CNAME                                         |
| `color`      | Sensitive rule color   | SensitiveResult                                          |
| `sname`      | Sensitive rule name    | SensitiveResult                                          |
| `tags`       | Tags       |                                                          |


**Available filter keys per type:**


| asset_type                            | filter key                                                      |
| ------------------------------------- | --------------------------------------------------------------- |
| asset                                 | project, port, service, app, icon, statuscode, type, task, tags |
| RootDomain                            | project, tags                                                   |
| subdomain                             | project, type, task, tags                                       |
| app / mp                              | project, tags                                                   |
| UrlScan                               | status, tags                                                    |
| DirScanResult                         | status, tags                                                    |
| SensitiveResult                       | status, color, sname, tags                                      |
| crawler                               | project, task, tags                                             |
| vulnerability                         | project, level, status, task, tags                              |
| PageMonitoring / SubdomainTakerResult | tags                                                            |
| IPAsset                               | project, port, service, app                                     |


**filter examples:**

```json
{"project": ["<project ObjectID>"], "port": ["443"]}
```

**Combined query example:**

```json
{
  "asset_type": "asset",
  "search": "domain=^baidu && port==443",
  "filter": {"project": ["<project ObjectID>"]},
  "pageIndex": 1,
  "pageSize": 10
}
```

**Notes:**

- Prefer `filter.project` when a project condition exists (if it is supported); without a project context it is not mandatory
- Never put the project display name into `filter.project`
- Use `==` for known values and `^` for prefixes; avoid abusing `=` fuzzy matching on large tables
- Use `filter.status` for the HTTP status of UrlScan; DirScanResult can use `statuscode==200` inside search
- SensitiveResult is filtered by rule name: use `sname=<rule name>` in `search`, or `filter.sname`

### 4.5 Sorting sort

Only **UrlScan** and **DirScanResult** support it:

```json
{"length": "ascending"}
```

Other types ignore `sort` and use the default time-based ordering.

---

## 5. Scan Template Module Names

`TargetHandler`, `SubdomainScan`, `SubdomainSecurity`, `PortScanPreparation`, `PortScan`, `PortFingerprint`, `AssetMapping`, `AssetHandle`, `URLScan`, `WebCrawler`, `URLSecurity`, `DirScan`, `VulnerabilityScan`, `PassiveScan`

---

## 6. Troubleshooting


| Symptom        | Handling                                                 |
| --------- | -------------------------------------------------- |
| The MCP has no tools   | Check the URL, the API Key and whether ScopeSentry is running                    |
| 401 / 403 | Recreate or replace the API Key                                    |
| No assets found     | Make sure `filter.project` is an ObjectID; never write project into search |
| Creating a template/task fails | `template` must be a template ObjectID; `node` takes the name of an online node            |
| Queries are slow/hang   | Add `filter.project` when a project exists; use `==` or the `^` prefix instead of `=` for indexed fields; reduce `pageSize` |


---
