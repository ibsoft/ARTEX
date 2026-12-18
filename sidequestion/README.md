# ARTEX-InsBhrs `/btw`

Regular chat, the task MainAgent and the Worker of the current task support standalone side questions. Type `/btw <question>` in the main input box to submit it; an empty `/btw` or the "side question" button opens the history. On the desktop a resizable side panel is used, on mobile a Drawer.

Side answers are generated from the agent context snapshot taken at submission time and support streaming output, follow-up questions, stopping and clearing. Closing the panel, refreshing the page or disconnecting the SSE does not cancel the model request. Stopping only affects the current side question; clearing cancels the side question and deletes the side-question history while keeping the main context snapshot.

## Implementation Boundaries

It reuses Go, norma v0.3.7, Next.js and the existing Markdown / ResizablePanel / Drawer / AlertDialog components; the norma sources were not modified and no dependency was added for the side question. Planner, Workers inherited from other tasks and tool-style sub-tasks are out of scope for this work.

```mermaid
flowchart LR
    A[Main Agent QueryDeps] --> B[Actual provider binding]
    B --> C[Immutable structured snapshot]
    B --> D[Main agent normal tool loop]
    C --> E[(Latest snapshot in PostgreSQL)]
    E --> F[Snapshot + recent successful side Q&A + question]
    F --> G[SideQuestionService single provider request]
    G --> H[(Separate side history and usage)]
    H --> I[Streaming answers SSE / side panel]
```

- `capture.go` only marks the main loop requests via `Options.Deps.CallModel / CallModelSync`. The provider decorator sits inside the concrete model and outside the routing-pool selection, so the actually selected model is recorded; compaction and summary requests do not overwrite the snapshot.
- The snapshot is published at the start of a request, on a complete model reply and on the final run state. Half-generated replies are not published; tool calls keep their pairing through norma's `MessagesForAPI`, and tool results enter the snapshot on the next main model request or on the final run state. An aborted stream keeps the last valid boundary.
- The snapshot preserves the structured messages, the system prompt, the tool definitions and the generation parameters through a deep JSON copy. Model inference holds neither the snapshot lock nor a database transaction.
- `SideQuestionService` calls the concrete provider; if necessary it first generates a side summary. The final answer may be retried once with a reduced request only when the context overflow occurs on the first response and no text or tool call has been produced yet. It creates no agent session, is not wired into the tool executor, the main transcript, the activity stream or the task graph, and does not go through the task model switch chain. Keeping the tool definitions in the answer is for compatibility with the existing structured tool context; summary requests offer no tools. Newly returned tool calls have no execution path.
- One running request per parent session, at most four per service process, and a single-call timeout of 120 seconds. The side question uses its own cancellation context scoped to the service lifetime.
- The side-question request keeps a reference to the model configuration and a non-sensitive identity summary; the credentials are taken from the existing configuration at request time. If the configuration was deleted, or identity fields such as the model, protocol or address changed, the main Agent has to be run first to refresh the snapshot. Tests never change the product default model.

## Persistence and Recovery

`db/schema.sql` automatically creates `side_question_sessions` and `side_question_requests`. The former stores the parent resource, the latest snapshot, the run number, the version and the cleanup version; the latter stores the question, the accumulated answer, the state, the model, the snapshot time, the usage, the event sequence number and the paging sequence number.

The parent session key uses the conversation ID, or the task ID + exploration ID + intent ID. Workers do not use a reusable execution slot name.

Snapshots are written per parent session, flushed every 250 ms, and the database compares `(run_id, version)` to prevent an old version from overwriting a newer one. The selected snapshot is saved again before the side question is submitted. After a successful save the large in-memory snapshot is released; on failure the pending version is kept. The accumulated answer is written at most every 250 ms while streaming events arrive, the final state is saved immediately and retried a limited number of times on database errors.

On startup, leftover `running` requests are marked as `interrupted`; the already persisted partial answers and usage are kept and the requests are not replayed automatically. The most recently saved context can be used directly for the next question. If the main session of a task has no main agent snapshot, a read-only task-level context is used when the task already has a description, planner/worker results or findings; every GET/POST rebuilds a synthetic snapshot with `RunID=0, Version=0` from the current task material and the current model. Legacy `(0,0)` rows in the database are only used to initialize side sessions, are never returned as the final context and never enter `side.latest/seen`; later real checkpoints (`RunID>0`) always take precedence. Sessions, workers and approval side questions still require their own agent snapshot or approval material; only when there really is no usable material is the corresponding preparation hint shown.

The clear operation increments the cleanup version and deletes the requests; a conditional update prevents late callbacks from writing back. Deleting the physical parent resource relies on the foreign key cascade, while a logical worker delete removes the side-question data in the same transaction and rejects later late snapshots. Task archiving first blocks new requests, waits for the main flow to stop, cancels and waits for the side question to be persisted; the archive format is v3 and v1/v2 without the side-question tables remain compatible.

The history is stored completely and is returned with a cursor by ordinal, at most 20 entries per page. The model request replays at most the 20 most recent successful question/answer pairs verbatim, while the replay amount is additionally limited by the token budget; older pairs are kept in a separate rolling summary. When the main context exceeds the budget, only the older part of the summarized side copy is summarized and the recent structured tool calls and results are kept. Summaries, preparation progress and usage are all subject to the side question's concurrency, cancellation and 120-second timeout limits. See [Context Budget and Open-Source References](CONTEXT_BUDGET.md) for details.

## HTTP Contract

The following paths act as `{parent}` and reuse the existing authentication and resource validation:

- `/api/conversations/{id}`
- `/api/tasks/{id}/chat`
- `/api/tasks/{id}/intents/{iid}`

| Request | Response and behavior |
| --- | --- |
| `GET {parent}/side-questions?before={ordinal}` | `items` ordered newest to oldest, an independent `current` run state, `snapshot` metadata and `next_cursor`; a cursor of 0 means the newest page / no next page |
| `POST {parent}/side-questions` | JSON `{ "question": "…", "client_request_id": "UUID" }`; a new request returns 202 plus the request object; the same ID and question returns the existing object with 200 |
| `DELETE {parent}/side-questions` | Cancels and clears the side questions of the current parent session |
| `GET /api/side-questions/{requestID}/events` | `snapshot` SSE events with an increasing `id` and a `data` holding the complete accumulated request object; `cleared` is sent when clearing |
| `POST /api/side-questions/{requestID}/cancel` | Explicit cancellation; the final state can be read from the history or via SSE |

The question is limited to 4000 characters. A missing snapshot, a changed model configuration, a busy parent session or an idempotency ID conflict returns 409; the global concurrency limit returns 429. Every SSE connection first sends the accumulated state and does not depend on text fragments the client received earlier. The frontend merges by request ID + sequence number and discards old callbacks when switching parent sessions or clearing.

## Validation and References

See [VALIDATION.md](VALIDATION.md) for the automated checks, the real model usage and the known limitations.

The standalone request follows [Grok CLI side-question.ts (pinned commit)](https://github.com/superagent-ai/grok-cli/blob/fb97af83f06dca873281d60168430f06c8de6324/src/utils/side-question.ts) and the isolated run follows [OpenCode (pinned commit)](https://github.com/anomalyco/opencode/tree/b3f1a96c6dd7adeb28b36dd11add1998fc84d67b). ARTEX-InsBhrs uses norma's structured messages for the context instead of concatenating text from frontend logs.
