# Localization: English-only console

The console ships in **English only**. It still uses `i18next` + `react-i18next`
so that message keys stay stable, the Next.js static export keeps working, and
the existing URLs are unchanged. The Go service keeps serving the same static
bundle.

Scope: the interface, non-AI system copy, built-in display text, exported
fixed text and notifications. AI output and the prompts sent to the model are
**not** rewritten by the UI layer.

## What is in place

- Sign-in, first-run setup, terms of use, account actions, sidebar navigation,
  page search, theme and layout controls.
- Common status text, pagination, date/time controls and the helper text of
  several base components.
- Search aliases and display names for the nine `@` mention kinds. New text
  uses stable kinds such as `@[finding#123 name]`; the front end and the back
  end both still recognise the legacy formats.
- The authentication and HTTP Basic Auth endpoints return a structured
  `code`/`params` pair and keep the legacy `error` field. The front end keeps
  the raw server message as the fallback for unknown error codes.
- Every fixed string on the system settings pages: categories and search,
  version and update, access verification, proxy pool, egress IP, runtime
  toggles and keyboard shortcuts.
- Dashboard titles, legends, statistic labels, empty states and relative
  times; conversation list actions, the composer, attachment actions, the
  fixed labels of execution records, side questions, the todo panel and the
  approval focus hints.
- The schedules page: list, create/edit form, date/time zone, run timeline,
  bulk actions and the name/remark editors.
- The task list, task creation, category management, concurrency settings,
  archive/restore/delete confirmations, task template controls, the LLM
  configuration chain and the task-level asset rule editor.
- The notification page: the six channel forms, global settings, filter
  summaries, the delivery list, status and time columns, the common
  validation errors and the demo-mode notices.

## Message catalog

`messages.ts` (and the split modules next to it) holds every product message
as a plain English string:

```ts
export const messages: Record<string, string> = {
  "common.cancel": "Cancel",
  ...
};
```

`screen-catalog.json` adds roughly 2,000 screen strings under `screen.<hash>`
keys. `statuses` in `messages.ts` holds the status vocabulary per domain and
is merged into the same flat namespace as `status.<domain>.<value>`.

`resources` exposes the single `en` bundle, so `i18n.t(key)` resolves against
English everywhere.

## Reading translations in components

- `useUITranslation()` returns `ui` (follows the render) and `liveUI` (stable
  identity, for polling and request callbacks).
- `useLiveTranslation()` returns the reactive `t` from `react-i18next` plus a
  stable `liveT` bound to the instance.
- `useDateLocale()` returns the `en-US` date-fns locale and the `MMM d, yyyy`
  pattern.

## Conventions for future work

- Register a message in `messages.ts` (or one of its split modules) with a
  stable key and an English value. Derive navigation, status and option
  labels through `t` inside the component instead of caching translations at
  module level.
- Keep object IDs, enums, API fields, tool keys, the DSL and mention kinds
  stable. User names, remarks, custom templates, historical reports, request
  and response bodies and raw command output stay verbatim.
- Use `count` plus the `_one`/`_other` resources for quantity strings.
- The approval explanation in `intercept/prompt.go` is parsed against fixed
  phrases. Translate the prompt and its parser together so the two stay in
  sync, and keep the historical conventions such as the `[model]` marker, the
  manual approval source and the default "New conversation" label compatible.
  Execution records already use the stable `command`/`output` kinds instead of
  comparing a localized label.
- Never run the fixed-text translator over reports, prompts, request bodies,
  user names or arbitrary AI output.

## Checks

In the `web` directory:

```
npm run test:i18n
node --test src/lib/api-*.test.cjs
npx tsc --noEmit --incremental false
npm run build:static
```

In the repository root:

```
go test ./server -run 'TestBasicAuth|TestEgress|TestChatMention|TestValidatePassword|TestProductError|TestPasswordValidationCodes' -count=1
```

`i18n.test.cjs` covers the catalog itself, the English-only instance, the
fallback behaviour of unknown error codes, the settings search, the plural
forms and the fixed-text boundaries. `screen-pages.test.cjs` renders every
main page and the task detail tabs, and asserts that the migrated pages
reference existing keys and contain no hardcoded non-English display text.

Browser automation is not available in this environment, so actual clicking,
dialog opening, narrow-screen layout and cross-tab preferences have not been
verified in a browser.
