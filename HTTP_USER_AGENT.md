# HTTP Request Identity Audit

This review covers the Go HTTP requests in the repository, the Python / JavaScript scripts, the installation scripts, the frontend examples, and the WebFetch / WebSearch implementation of the norma v0.4.3 actually in use. The audit scope includes User-Agent case variants, header construction, proxy forwarding, redirects and the direct-connection retry after a proxy failure.

## Already Handled

| Channel | Audit result and handling |
|---|---|
| Built-in WebFetch | The SDK hardcodes `norma/0.4` for the initial and the retry request. Worker, planner, main and chat use a local adapter through the unified session entry point; the SDK's tool schema, permissions, static-asset restrictions, proxy, CA verification and HTML / RECON output are preserved. |
| Asset enrichment | `artex-insbhrs-enrich/1.0` was removed; HTTP probing uses the unified policy. |
| Egress connectivity probe | The additional `artex-insbhrs-egress-probe/1.0` was found, removed and wired into the unified policy. |
| Static harvesting / same-origin crawler template | `spa-api-recon` / `spa-api-recon spider` were removed so that urllib no longer inserts its own default UA; the entry point, download, redirect and retry all follow the same configuration. |
| HTTP custom tool | There was no ARTEX-InsBhrs-specific UA before, but Go filled in a default when none was set. The unified policy is now used and explicit template headers take precedence. |
| Request repeater | There was no ARTEX-InsBhrs-specific UA before. The unified policy is now used, explicit user headers (including empty values) take precedence, and the ability to configure the original request is preserved. |
| Recording proxy | When forwarding a request without a UA, Go used to add a default client identity. The explicit-omission semantics are now preserved, and the empty header that suppresses the default internally is not shown in the recording. The random or fixed UA chosen by the client is preserved. |
| GitHub self-update | The two additional `artex-insbhrs-selfupdate` sites shared by the version query, the checksum download and the release download were found. Both were removed; like all other requests they now use a random browser sample or an explicitly configured non-empty UA, without the default ARTEX-InsBhrs name. |
| Frontend mock | `ARTEX-InsBhrs-worker/1.0` was only sample HTTP text and never issued a request; the line was deleted to avoid confusion. |

## Configuration

The default is a random UA pool. Go and the two standalone Python templates ship the same 20 complete browser UA samples covering the standard desktop formats of Chrome / Edge / Firefox / Safari. A complete sample is chosen at random, duplicates are allowed, no random version is appended and no AI service is called.

The samples were checked and updated on 2026-11-11, using the standard format of recent stable versions of the mainstream browsers:

| Browser | Version | Platform | Count |
|---|---|---|---|
| Chrome | 154 / 155 / 156 / 157 | Windows / macOS / Linux | 12 |
| Edge | 156 / 157 | Windows / macOS | 4 |
| Firefox | 159 | Windows / macOS / Linux | 3 |
| Safari | 27.1 | macOS | 1 |

The normal UA reduction fields are kept (such as Chrome's `0.0.0` and the frozen macOS version), and no tool name, random device model, extension marker or custom suffix is added. "Common" refers to the standard UA format of the mainstream browsers; it does not mean that the usage share of these 20 entries on the target sites has been measured. The browser type and version can still be read from the UA.

Format and version references:

- [Chromium UA Reduction](https://www.chromium.org/updates/ua-reduction/)
- [Chrome stable release notes](https://chromereleases.googleblog.com/search/label/Stable%20updates)
- [Edge UA format](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/user-agent-guidance)
- [Edge stable release notes](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnote-stable-channel)
- [Firefox UA format](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/User-Agent/Firefox)
- [Firefox 159 release notes](https://www.firefox.com/en-US/firefox/159.0/releasenotes/)
- [Safari 27.1 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_1-release-notes)

- Go picks one sample per logical HTTP request; WebFetch picks a new one per tool call, while redirects, proxied requests and the direct-connection retry after a failure reuse the same value.
- The Python scripts pick one sample per run; the entry point, the concurrent resource downloads and the retries reuse the same value, while a standalone `fetch()` call picks its own value each time.
- A non-empty and valid `ARTEX_INSBHRS_HTTP_USER_AGENT` overrides the random value; an empty value, a blank value or an invalid value falls back to the random pool. Go uses the system cryptographic random source; if the random source fails, the first non-empty valid sample of the pool is kept.
- The Python `--user-agent VALUE` takes precedence over the environment variable, `--user-agent ''` still omits the header explicitly; a UA explicitly provided for a custom HTTP tool / repeater (including an empty value) likewise takes precedence, preserving the original control over the request.
- A fixed value only accepts printable ASCII and is trimmed of leading and trailing whitespace; control characters and non-ASCII values fall back to the random pool to prevent header injection.

The Go service uses the new configuration after a restart; under Docker, recreate the container after configuring `.env`. Running the Python templates directly inherits the environment variable of the same name. The agent OPSEC prompt was synchronized to avoid conflicts between old prompts and the platform's random policy; when rate limits or similar anomalies occur the run still stops instead of continuing the current direction with a different UA.

Randomizing the UA does not change TLS, cookies or other browser characteristics in sync, and cannot guarantee that the client is unidentifiable; third-party egress proxies may rewrite the request headers again.

## Other Channels Examined and Boundaries

| Channel | Result |
|---|---|
| SDK web search | norma's DDGS backend contains a fixed Firefox 128 browser UA without the ARTEX-InsBhrs / norma name; it is only sent to the search service, is part of the dependency's compatibility strategy, was left unchanged, and is not controlled by this environment variable. No ARTEX-InsBhrs-specific UA was found for the Brave / Tavily and DeepSeek searches. |
| Browser automation / runtime_harvest.js | The browser request headers are reused; the runtime forwarding copies the captured headers and hardcodes no ARTEX-InsBhrs UA. |
| LLM requests / model list / JEV | No hardcoded ARTEX-InsBhrs UA was found; HTTP libraries, SDKs, service protocols and user-defined identifiers may still be present and the target traffic configuration is not applied to them. |
| MCP HTTP / SSE | No ARTEX-InsBhrs UA was found; explicit custom headers are preserved. The initialization protocol body still contains `clientInfo.name = artex-insbhrs`, which is the protocol self-identification towards the user-configured MCP service and is not changed in this pass. |
| Webhook / notifications | No hardcoded ARTEX-InsBhrs UA was found; user-defined headers and the client default behavior are preserved. |
| Installation scripts | No ARTEX-InsBhrs UA was found; the curl that fetches the Docker installation script still uses its native identity. External commands and user-authored scripts are not taken over by this policy. |
| phpfinger | The repository does not contain its source code, so its default cannot be verified; it has to be configured separately in that standalone tool via `--user-agent`. |

The `X-Artex-InsBhrs-Auth` response header is still used by the frontend to recognize the unauthenticated Basic Auth state; it belongs to the site's own response protocol towards visitors and is not a request header sent to the target site. This protocol is not changed in this pass, and no promise is made to remove server-side page, API, TLS or other traffic characteristics.

## Regression Validation

- Go: real HTTP wire headers, random sample selection / fixed-value override / explicit empty value, proxy and direct-connection retry after a failure, redirects, CA trust, static-asset restrictions, HTML / RECON parsing, agent session registration, custom tool / repeater overrides, the self-update query and download, and proxy recording.
- Python: a local HTTP service verifies the default random value / environment variable / CLI override / explicit empty value, invalid header values, redirects, cookie preservation and artifact generation; no real target is contacted.

Local commands:

```sh
go test ./internal/httpidentity ./internal/webfetch ./enrich ./agent ./selfupdate ./traffic
go test ./server -run 'TestProbe|TestRepeater|TestRunHTTPTool|TestHTTPTool|TestTargetHTTPIdentity' -count=1
go test -race ./internal/httpidentity ./internal/webfetch ./enrich ./traffic
python3 -m unittest discover -s skills/api-recon/scripts -p 'test_*.py' -v
```

All of the dedicated regressions above, the Go race checks and the three Python tests pass. The regression after the pool was extended also checks that there are exactly 20 distinct samples, that each one can be selected, and that the samples of Go and the two Python templates are identical.

On 2026-11-11, `go test ./... -count=1 -p 1 -timeout 180s` was executed with the local PostgreSQL provided by the project, in a newly created standalone test database that was deleted afterwards. The full suite did not pass completely:

- `TestGraphOverviewExpandsAssociatedCompanyScope` and `TestCaptureApprovalLifecycle` in `agent`, plus `TestInterceptApprovalFilters` and `TestSideTaskArchiveVersions` in `db`, failed; the same failures were reproduced in an independent copy of commit `17c2fc5` and in another newly created test database.
- On the first run of `server`, three cases reported `directory not empty` during the temporary directory cleanup phase, namely `TestInheritedActivityDetailAndRelationDeletion`, `TestTaskMetadataPatchReturnsRenameAndPin` and `TestTaskMetadataPatchGlobalAssetSharing`; these are not UA assertion failures. When the full `server` suite was run again in a newly created isolated database these three passed, but `TestCoreTaskLifecyclePG` reported `expected goal nodes seeded, got 0`. The full `server` suite of the original commit passed; after the changes the full `server` suite still does not come out completely green.
