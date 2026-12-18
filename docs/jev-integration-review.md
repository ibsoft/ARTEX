# Jev / System One Integration Review

Review date: 2026-11-03. Protocol reference: the official TypeSafe `https://api.typesafe.ai/openapi.json` (OpenAPI 3.1.0, API schema 0.2.0).

## Requests and Configuration

- A Bearer API key is used to submit `model`, `state` and the named `questions` through `POST /v1/systemone`. Intercept adjudication uses the `choice` question with the `allow / ask / deny` criteria.
- `GET /v1/models` returns `models[].name`, not OpenAI's `data[].id`. The model management page can load the models available to the account; the default alias is `jev-latest`.
- The base URL may be the service root, `/v1` or the complete `/v1/systemone` URL; only HTTP(S) is accepted, and query parameters and fragments are rejected.
- The dedicated proxy from the configuration is used; an empty proxy means a direct connection and no process proxy environment is inherited. The Jev configuration may only be used for the intercept adjudicator and must not be set as the chat or task model.

## Adjudication and Failure Handling

- The type, the verdict value, the required confidence and the three probability fields of `answers.decision` are validated. Confidence and probabilities must be finite numbers between 0 and 1; invalid responses enter the existing retry/failure strategy and are never treated as a valid pass.
- Results below the configured threshold go to manual approval; when the evidence is incomplete or truncated, Jev's `allow` becomes `ask`.
- HTTP errors, malformed responses and cancellation/timeout count as call failures; production calls obey the adjudicator's single-call timeout and retry configuration. Connection tests and model list queries are limited to 30 seconds.
- Accounting uses the official `usage.input_tokens / output_tokens`; review records keep the input and a configuration summary.

## Validation Scope

The automated tests cover the native model list protocol, the proxy, URL normalization, normal adjudication, malformed responses, low confidence, truncated evidence, usage accounting and the management endpoint wiring; the frontend type check, the static export and the existing frontend API regression tests are part of the release validation as well.

**No production service was called with a real Jev API key.** The virtual machine has no saved Jev profile and the currently enabled adjudicator is a different model. The protocol tests and the mock service tests cannot prove real account permissions, balance, service reachability or the accuracy of the model's verdicts; before using it in production, the Jev configuration should still be saved and a connection test plus a business-sample acceptance should be performed.

This release contains the Jev functionality and the fixes described above. The historical `v0.3.25` does not contain the Jev integration; restoring the virtual machine to that version will not deploy the Jev functionality.
