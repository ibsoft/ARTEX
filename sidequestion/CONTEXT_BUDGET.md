# Side-Question Long Conversations and Context Budget

Fixed on 2026-09-11. The original implementation treated the character count of the request JSON as the token count and inherited the 32K output reservation of the main task, so normal side questions were rejected too early when there were many HTML, JS and tool results.

## Cross-Check Against Open-Source Implementations

- [Grok CLI side-question context](https://github.com/superagent-ai/grok-cli/blob/fb97af83f06dca873281d60168430f06c8de6324/src/agent/agent.ts#L739): extracts snippets from the most recent user and assistant text, with a character budget of about 2000 and at most 400 characters per entry. It does not maintain a continuous side-question history on this path.
- [Grok CLI standalone request](https://github.com/superagent-ai/grok-cli/blob/fb97af83f06dca873281d60168430f06c8de6324/src/utils/side-question.ts): a separate cancellation signal; an output cap of 2048 tokens when the model supports it; no tools are offered.
- [Grok CLI main-session compaction](https://github.com/superagent-ai/grok-cli/blob/fb97af83f06dca873281d60168430f06c8de6324/src/agent/compaction.ts): estimates tokens, keeps recent content, folds new content into an older summary and handles cross-turn truncation.
- [OpenCode session compaction](https://github.com/anomalyco/opencode/blob/b3f1a96c6dd7adeb28b36dd11add1998fc84d67b/packages/core/src/session/compaction.ts): full-request estimation, output/buffer reservations, recent content plus a rolling summary, tool-free summary requests; that implementation defaults to a recent budget of 8000 and a summary output cap of 4096 tokens.
- [OpenCode overflow recovery](https://github.com/anomalyco/opencode/blob/b3f1a96c6dd7adeb28b36dd11add1998fc84d67b/packages/core/src/session/runner/llm.ts): overflow recovery is only attempted before the assistant output has started, and the recovered call no longer enters the same overflow recovery path.

ARTEX-InsBhrs borrows the separate output budget, the recent content with rolling summary, and the limited recovery. It keeps the structured messages and tool pairing of norma v0.3.6 instead of copying Grok's text excerpting, and it does not write OpenCode's main-session compaction events into the ARTEX-InsBhrs main transcript.

## Request Budget and Execution

- Messages reuse norma's UTF-8 byte estimation per content block plus a 4/3 margin; the system prompt, tool schemas and the message envelope overhead are added on top. The estimate is not the model's exact token count.
- The side-question output is capped at 8192 tokens by default and never exceeds the output limit already configured for the main task. The service environment variable `ARTEX_INSBHRS_BTW_MAX_OUTPUT_TOKENS` can set a cap between 256 and 32768; it never modifies the product default model or the main task parameters.
- The input budget is the context window minus the output cap and a safety margin; an unknown window uses the platform default of 200K. The safety margin is 5% of the window, at least 128 and at most 8192 tokens.
- Successful question/answer pairs are loaded in batches of at most 20, in increasing ordinal order. At most 20 original pairs are kept, their token budget is at most a quarter of the input budget and never exceeds 16K.
- Excess question/answer pairs are folded into the rolling summary. The summary carries the history origin and the context time; historical assistant answers are not the same as new tool evidence, and on conflicts the latest main snapshot wins.
- When the main context is still too long, only the older messages of the summarized copy are summarized and at most 8K tokens of recent content are kept; the cut point never splits a tool call from its result. A single oversized pair is summarized as a whole.
- The summary input is split into UTF-8-safe chunks according to the actually remaining window, with an output cap of 2048 tokens for the first attempt. An empty summary, truncation or an over-long summary triggers one automatic retry with the raw material: the output budget is raised to 8192 tokens and the body is asked to be condensed to at most 600 tokens. The chunking reserves the output and prompt space needed for the retry in advance; a failed half-written summary is never used as the next input. Tool calls and provider errors fail immediately, and no unacceptable summary is written to the cache. A single side question makes at most 12 summary calls (including retries) and is subject to the same 120-second timeout; reaching the limit fails explicitly instead of looping forever.
- If the model reports a context overflow on the first response and has not yet produced text or a tool call, one further retry is allowed after shrinking the request; if the estimated size does not decrease, the recovery stops immediately. Other model errors and partial streamed output do not trigger this recovery.
- All usage that was obtained is accumulated into the same side-question request, including summaries, failed attempts and usage at cancellation time. When the provider does not return usage, only zero may be recorded; estimates must never be passed off as actual usage.

## Persistence and UI

`side_question_sessions.memory` stores the summaries of old question/answer pairs, the covered ordinals and the main context summary cached per snapshot identity. `side_question_requests.context_info` stores the preparation phase, the number of actually replayed pairs, the summary usage and the budget estimates.

Summaries are only saved while the original request is still running and the cleanup version matches; clearing removes the cache as well, and late writes do not restore already cleared data. A new snapshot does not reuse the summary of an old snapshot. The summary fields are stored with the v3 task archive; when an old v3 is missing the fields, an empty object is filled in, and v1/v2 remain compatible.

The POST first accepts and returns the request; the preparation and compaction run in the background without holding an admission lock or a database transaction. SSE/history show the preparation, the organizing of the question/answer pairs, the compacted copy and the answering phase; a compaction failure is stored as the final failed state of that side-question request. The frontend keeps the error and restores the draft of the failed question, and does not cover the input box with a floating notification; history polling no longer clears the submission error.

## 2026-11-11 Investigation of Summary Failures

The original "the side-question summary was not generated completely, please retry" message merged three different causes -- an empty body, a `max_tokens` / `length` truncation and a tool call -- and a failure of any summary chunk prevented the formal answer. A very long main snapshot on the first question also triggered a summary, not only when the side-question history exceeded 20 pairs. With a fixed 2048 tokens and no summary recovery, a manual retry by the user could still walk the same failing path.

`Thinking=disabled` expresses the request intent, but it cannot guarantee that all compatible endpoints stop reasoning. For example, the Chat Completions adapter of the current norma v0.4.3 still passes through the profile's `reasoning_effort`; reasoning may consume the output budget. Raising the recovery budget accommodates this case, while the summary body must still respect the original 2200-token estimation cap. The final error now distinguishes output truncation (including the budget and the stop reason), an empty body, tool calls and an over-long summary.

The failure mechanism above was confirmed by code paths and by mock provider regressions. The local test database contains no side-question requests or corresponding model call records, so it cannot be used to determine which category a specific user-side failure belongs to, nor to quantify how often it happens.

Validation of this change: `go test -race ./sidequestion -count=1` and the backend build pass; the new cases cover an empty body, thinking-only output, the two truncation causes, the recovery from an over-long summary, UTF-8 multi-chunk splitting, 32K/200K windows, cancellation, the shared call limit, failed usage and cache integrity. The side-question and archive related db/server/agent tests were run under an isolated PostgreSQL, and 33 tests and sub-tests passed without skips. `TestSideTaskArchiveVersions` (with three sub-tests) and `TestSideTaskContextModelUnavailableIsDistinct` failed; re-running the summary code and the tests of the starting commit `5860bf8` through a Go overlay produced the same failures and the same number of passes, so these are pre-existing baseline problems. No real model was called and no service was deployed in this pass.

## Validation Records

- Replaying 19/20/21/50 pairs, keeping old conclusions across 20 pairs, and reusing the summary cache after a restart: automated checks pass.
- Over-long Chinese answers and code context, chunked request budgets, tool pairing, unchanged snapshots and invalidated new snapshot caches: automated checks pass.
- Summary failures / cancellation / truncation / over-long summaries / tool returns, cleanup races, the call limit, the single overflow recovery and no retry on partial streams: automated checks pass.
- Paging, restart, v1/v2/v3 archives, archiving and restoring the summary cache and budget metadata, old v3 missing the new field, and 20 parent sessions sharing four concurrency slots on a standalone PostgreSQL: pass.
- Go candidate service build, frontend TypeScript check, Biome check of the changed components, and the Next.js production build in a standalone directory: pass.
- The built-in browser with a standalone UI fixture verified the organizing phase, the summary scope hint, the draft recovery after a failure, the absence of floating error notifications, the absence of horizontal overflow and the absence of console errors at 1280×720 and 390×844. The temporary fixture was removed.
- A read-only replay of the existing worker snapshot on this machine passes the new budget check; for example, Worker #3's 293085-character snapshot is no longer rejected by the local character-count check. This item involves no external model call.
- Sending the private worker snapshot to Grok in a real conversation test was rejected by the automatic approval review, was not executed and is not counted as a pass.
- On 2026-09-11 00:37 the local backend was restarted at the user's request, reusing the original database, data directory and login configuration. The SHA-256 of the running files matches the candidate binary; `/api/health` of both the backend and the frontend proxy returns normally.

Validation commands (only using the standalone test database):

```sh
go test -race ./sidequestion ./db ./server -run 'TestSide|TestCheckpoint|TestSnapshot|TestBuildRequest|TestService|TestMainSide|TestTaskArchive' -count=1
go build ./cmd/artex-insbhrs
npx tsc --noEmit
npm run build -- --webpack
```

The frontend production build uses a separate copy to avoid overwriting the `.next` directory of the current preview. The candidate service is located at `/private/tmp/artex-insbhrs-btw-budget-candidate`, was copied to `/private/tmp/artex-insbhrs-btw-preview/artex-insbhrs` and started; the original binary was backed up as `artex-insbhrs.before-context-budget` in the same directory.
