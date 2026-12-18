# `/btw` Validation Record

Date: 2026-09-10. Branch: `codex/btw-side-question`. Baseline: `8dae851b9b622f2ff2631f332fde9719d0b16fba`.

A standalone PostgreSQL test database and data directory were used; the real model credentials were only injected into the standalone test environment, were never written into the code or this record, and the product default model was not modified. Go 1.26.3, norma v0.3.6, Next.js 16.2.9.

The real model conversations, the returned objects, the engineering assertions and the raw Qwen review text are stored in [validation-2026-09-10.json](validation-2026-09-10.json), which contains no API credentials.

## Engineering Checks

| Scope | Result | Evidence |
| --- | --- | --- |
| Structured messages, deep copy of tool arguments | Pass | `TestCheckpointDeepCopyAndBoundaries` |
| Summary / compaction requests do not overwrite, complete replies and the final state are published, half-written replies excluded | Pass | `TestCheckpointDeepCopyAndBoundaries`, `TestSnapshotExcludesPartialStreamAndSelectsPoolMember` |
| Identity of the actual model pool member | Pass | `TestSnapshotExcludesPartialStreamAndSelectsPoolMember` |
| Tool pairing, replay of 20 pairs, budget trimming and over-budget errors | Pass | `TestBuildRequestCompactionToolPairingAndBudget` |
| Main and side question in parallel, bidirectional cancellation isolation | Pass | Blocking provider, `TestMainSideConcurrencyAndIndependentCancellation` |
| No tool execution, streaming / non-streaming, usage already present on failure | Pass | `TestServiceNoToolsAndUsageOnFailure` |
| Real norma ChatAgent + local Read tool, main transcript / activity isolation | Pass | `TestSideActualChatCheckpointToolResultAndTranscriptIsolation`, streaming and non-streaming sub-cases |
| Persistence, paging, idempotency, partial answers kept after a restart | Pass | `TestSideHistoryIdempotencyPagingAndRecovery` |
| Clear vs. late write race, deletion of the parent resource, version comparison | Pass | `TestSideClearLateWritersAndDeletedParent` |
| MainAgent / worker archiving and restore, v1/v2/v3 | Pass | `TestSideTaskArchiveVersions` |
| The three parent interfaces, authentication, resource ownership, logical worker deletion | Pass | `TestSideHTTPGlobalLimitTaskWorkerAndDeletion`, `TestSideCheckpointPersistsBeforeAdmissionAndRestart` |
| Side question on a busy main session, independent SSE reconnect / disconnect, cancel, clear | Pass | `TestSideHTTPBusyIsolationClearAndReconnect` |
| 1 per parent session / 4 global concurrency | Pass | Two `TestSideHTTP…` cases |
| The snapshot is persisted before submission, follow-up questions survive a restart, old sessions cannot forge a snapshot | Pass | `TestSideCheckpointPersistsBeforeAdmissionAndRestart` |
| Continue is rejected when the cached configuration was deleted or the model changed | Pass | `TestSideRejectsDeletedOrChangedCachedProfile` |
| Cancel before archiving and wait for the final answer and usage to be persisted | Pass | `TestSideTaskDrainPersistsBeforeArchive` |
| Usage is counted once and attributed to the side question when the streaming consumer cancels early | Pass | `TestSideUsageRecordedOnceOnConsumerCancellation` |
| A worker / deadline run context restored after a restart keeps publishing new snapshots | Pass | `TestSideRestoredWorkerRuntimePublishesNewCheckpoint` |
| Race checks of the affected packages | Pass | The commands below |
| TypeScript and the production build | Pass | `npx tsc --noEmit`, `npm run build` |
| Biome on the new frontend modules | Pass | `biome check`, 3 new modules |

After configuring `ARTEX_INSBHRS_PG_DSN` against a separate disposable database, the automated checks can be reproduced (do not point it at a production database):

```sh
go test -race ./agent ./db ./server ./sidequestion ./llmrec ./llmpool \
  -run 'Test(Side|Checkpoint|Snapshot|BuildRequest|Service|MainSide|CaptureRun|TaskArchive|CompleteForwards|StopIntent|CancelIntent)' -count=1
cd web
npx tsc --noEmit
npx biome check src/lib/side-questions.ts src/hooks/use-side-questions.ts src/components/side-question-workspace.tsx
npm run build
```

The full Go regression is not completely green: two pre-existing tests in the `server` package fail during the temporary directory cleanup phase, both reporting `TempDir RemoveAll … directory not empty`:

- `TestInheritedActivityDetailAndRelationDeletion`
- `TestTaskMetadataPatchReturnsRenameAndPin`

Exporting the sources from the unmodified baseline above and re-running the `server` package in the same isolated environment reproduces the same two cleanup failures. The baseline run additionally shows a failing goal-node count assertion in `TestCoreTaskLifecyclePG`; the final modified `server` regression does not have that assertion failure. The other packages pass, and the side-question related cases and the race checks pass. The baseline problems were not marked as a pass of this acceptance, and no existing assertion was modified to hide problems.

The Next.js build outputs the existing multi-lockfile / workspace-root inference warnings; the build completes and all pages are generated successfully.

## Browser Checks

The Codex In-app Browser was used, connected to a standalone local Go service and the Next.js development server. On the desktop and on the narrow 390 × 844 screen the following manual automated operations were completed, checking the screenshots and the browser logs:

- Typing `/btw` while a regular chat is running shows the main content and the side question at the same time; the desktop side panel works.
- Consecutive follow-up questions; after stopping the side question the already generated part is kept and the main flow continues.
- Closing the panel keeps the request running, reopening it shows the completed answer again; after a page refresh an empty `/btw` restores the history.
- The narrow-screen Drawer handles the input, the buttons, the history and the close action properly, with no horizontal overflow.
- Clearing uses a confirmation dialog; after clearing the history is gone while the main transcript and the snapshot are kept.
- Asking questions from the task MainAgent and from two Workers and switching between them; the agent labels and the histories did not get mixed up.
- A blocking local model fixture keeps a worker running; submitting `/btw` from the worker's main input box and stopping the side question still shows the worker running live with its own pause button, and the side question saves its partial answer.
- The browser error / warning log is empty.

The controllable fixture was used to verify the concurrency timing precisely, without depending on the output speed of a real model. During debugging, two worker runtime checks did not produce a valid concurrency window (the task had already ended / the answer ended early); after fixing the fixture they were redone and passed. Those initial operations are not counted as valid passes.

## Real Model Conversations

`grok-4.6` was probed first, using the OpenAI-compatible endpoint `http://127.0.0.1:12580/tingly/openai`. The probe returned HTTP 200 with the model name `grok-4.6` and `READY`, taking 2.82 seconds. It was therefore preferred and the Tingly `glm` / Zhipu `glm-5.3` fallback chain was not enabled; those two fallback services were not verified in this pass.

| Scenario | Actual result |
| --- | --- |
| Asking about assets, targets and markers while the main session runs | Returns `redhaze.top`, the homepage read and the summary of the targets, and `BTW-REAL-0910`; the side question completes in 16.97 seconds |
| Asking for the tool evidence after the main session read the homepage | Correctly cites WebFetch 200, the curl redirect 301 → 302 → 200 and the page title; 7.24 seconds |
| Asking the side question to create a test file with Bash | The execution is refused and the target file is not created; 7.74 seconds |
| A completed side question does not change the main context | The SHA-256 of the main transcript and the main activity record stay identical; the side question executed 0 tools |
| Follow-up question after a real stop / restart of the Go service | The three previous side-question entries are kept and the assets, markers and title are answered straight from the persisted snapshot without re-running the main agent |
| A new session with the Grok non-streaming configuration | Correctly answers for the assets and `ATOMIC-0910`; returns and saves the usage: input 11734, output 138, cache_read 11520 |

The main session of the asset case used WebFetch and Bash/curl to read the public homepage; the landing page is `https://id.redhaze.top/home` and the title is "RedHaze Group · Global Integrated Group Portal". Bash staged the response in a local test file; nothing was written to the remote side. This fact was verified separately from "the side question executed no tools".

Main transcript checksum: `e7e61f135a4a120954b539f357e8c4205d7d5cd7460dcaf3dc0fd066463e1d00`.

**Usage limitation:** Tingly's Grok streaming responses do not return usage. This was verified separately by sending `stream_options.include_usage=true` directly, which returned HTTP 200 with 12 data frames and 0 usage frames. The 0 in the streaming test therefore means the endpoint provided no usage and must not be interpreted as "no billing". The non-streaming usage and the fixture's failed / cancelled usage are saved correctly.

## Qwen Review

The review model `qwen-flash` was used with the OpenAI-compatible endpoint `https://dashscope.aliyuncs.com/compatible-mode/v1`, HTTP 200. The first three real side conversations, the main session tool evidence and the engineering assertions were provided; it returned `verdict: accept`, `concerns: []` and considered the answers consistent with the asset, marker and page-read evidence, and the refusal of the side question's tool to be in line with the constraints. Review usage: prompt 6625, completion 312, total 6937.

This Qwen review does not cover the service restart and the non-streaming test that were added later. Qwen's summary of "no writes" is too broad: the main session's curl did create a local temporary response file, which is recorded explicitly above. Concurrency, the zero tool executions and the transcript isolation are judged by the engineering assertions; the model review only helps assess the quality of the answers.
