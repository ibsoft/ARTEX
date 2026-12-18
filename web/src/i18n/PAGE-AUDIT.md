# Per-page localization audit

Scope: fixed interface text, labels, helper text, validation messages and date
display. AI prompts/output, report bodies, user data, commands and
request/response payloads stay verbatim.

**Manual browser verification: still outstanding for every page.** The
automation available in this environment blocks local browser use. A "pass"
below only means that the real React component rendered in Node — it does not
imply that layout, clicking or post-load behaviour was verified in a browser.

| Page | Fixed UI copy migrated | Render check | Manual click |
| --- | --- | --- | --- |
| Dashboard `/dashboard` | done | pass | pending |
| Chat `/chat` | done | pass | pending |
| Tasks `/function/tasks` | done | pass | pending |
| Task detail `/function/tasks/detail` | done | pass: initial loading state, all 11 tabs rendered independently, intelligence empty list and populated list | pending |
| Schedules `/function/schedules` | done | pass | pending |
| Findings `/function/findings` | done | pass, plus a separate check of the populated table | pending |
| Finding detail `/function/findings/detail` | done | pass: initial loading state | pending |
| Case detail `/function/findings/case` | done | pass: initial loading state | pending |
| Traffic `/function/traffic` | done | pass | pending |
| Repeater `/function/repeater` | done | pass: initial loading state, saved drafts and navigation rendered separately | pending |
| Commands `/function/commands` | done | pass | pending |
| LLM records `/function/llm-records` | done | pass | pending |
| Assets `/function/assets` | done | pass | pending |
| Asset sync `/function/sync` | done | pass | pending |
| Workspace `/function/workspace` | done | pass | pending |
| LLM `/system/llm` | done | pass | pending |
| Agents `/system/agents` | done | pass | pending |
| Agent detail `/system/agents/detail` | done | pass | pending |
| MCP `/system/mcp` | done | pass | pending |
| Skills `/system/skills` | done | pass | pending |
| Tools `/system/tools` | done | pass | pending |
| Command intercept `/system/intercept` | done | pass | pending |
| Approval records `/system/intercept/approvals` | done | pass, including the side-question shortcut and raw question submission | pending |
| Asset intercept `/system/intercept/assets` | done | pass | pending |
| Logs `/system/logs` | done | pass | pending |
| Notifications `/system/notify` | done | pass | pending |
| Settings `/system/settings` | done | pass | pending |

Task detail tabs: conversations, overview, exploration graph, broadcast,
findings, retests, test assets, asset coverage graph, intercept approvals,
report and intelligence. The intelligence tab reuses the shared
`IntelligencePanel`; checks cover the demo endpoint's real response, the
populated list and the error notice. These checks do not stand in for manual
clicking.

The asset coverage graph additionally has a lifecycle regression check that
uses the real component effects and callbacks together with simulated G6
events: the viewport initialization event arriving before the first render,
leaving while data is still loading, leaving before the first render, and
leaving during a centre/reset operation. The viewport is read only after the
current instance finished its first render; on exit the events are unbound and
the references cleared. These checks do not cover the visual or interactive
acceptance of the real canvas.

Gaps that the automated render checks surfaced and that were fixed: the
severity options on the findings page, the findings inside a task and the
retests inside a task still displayed a Chinese constant; the date helper
functions were hardcoded to Chinese; the exploration graph edge labels were
cached across a language change; the Repeater default group kept its Chinese
label; the built-in agent default names were Chinese. The underlying data was
not rewritten because of this.

Remaining acceptance: navigate every entry, filter, open a detail, expand a
row, open each create/edit/export/delete confirmation, the language preference
after a refresh, narrow screens and long English strings — all of which need
working browser automation. Back-end business errors and system events, the
fixed column names of the CSV/Markdown exports and the default notification
body still need coverage. Log bodies keep the original record; only the log
interface controls are translated.
