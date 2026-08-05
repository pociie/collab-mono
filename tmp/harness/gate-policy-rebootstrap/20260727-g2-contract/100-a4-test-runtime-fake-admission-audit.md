# A4 Test-Runtime Fake Admission Audit

## Verdict

`RETURN — corrective implementation required before A4 validation can pass.`

The current Gateway test-runtime branches return their fake workflow client and
fake Agent Runtime driver before they call the shared Agent Runtime model
adapter. Consequently an absent, copied, foreign, disposed, or wrong-view
session can reach a fake. This contradicts packet `91`'s explicit requirement
that the exact session/view is checked before _any_ test fake, resolver,
selector, probe, constructor, host, or external edge.

This is a bounded correction within approval record `97`; it does **not** need
a new user decision. It implements the exact test-fake admission behavior
already required by packet `91`, and does not add a capability, final-edge
category, public view/authority API, transport field, persistence, or Gateway
deep import.

## Reproduced current flow

| Flow                | Current order                                                                                                                                                | Result                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route model client  | `MODEL_CLIENT_FACTORY` provider -> `createServerAIClient(composition.runtimeModelAdapters, request)` -> `usesTestRuntime()` -> fake return                   | The call at `server-ai-clients.ts:179-181` returns before the shared adapter call at `:183-191`; route-client-create admission at Agent Runtime `runtime-model-adapters.ts:146-161` never runs.  |
| Full runtime driver | `AGENT_RUNTIME_DRIVER_FACTORY` provider -> `createServerAgentRuntimeDriver(composition.runtimeModelAdapters, request)` -> `usesTestRuntime()` -> fake return | The call at `server-ai-clients.ts:204-205` returns before shared full-view admission at Agent Runtime `runtime-model-adapters.ts:169-190`; neither the full view nor the driver edge is checked. |

The two Gateway factories bind the same composition object at
`composition/runtime-adapter.providers.ts:49-61`. That composition is
constructed without an override at
`composition/runtime-collaboration.providers.ts:40-42`.

The shared Agent Runtime adapter is already the correct admission point:

- `runtime-model-adapters.ts:146-161` rejects a missing session and calls
  `assertRoute(route_model_client_create)` **before** its injected workflow
  factory; it then guards structured/text/first-stream edges at `:63-85`.
- `runtime-model-adapters.ts:169-190` rejects a missing session and calls
  `assertFull(outer_driver_create)` before model resolution, selection, or its
  driver builder. The returned driver has its final stream/run checks at
  `:111-136`.
- `runtime-execution-preparation.ts:185-222` creates the one private
  preflight/authority and supplies it to `runtimeModelAdapters`. A standalone
  adapter intentionally has no preflight and is strict-unavailable; the
  existing focused test records that invariant in
  `test/agent-runtime-driver.test.ts:2051-2089`.

Packet `91:46-55` and `:164-174` bind this exact rule to test fakes and require
zero fake calls for missing/copied/foreign/disposed/wrong-edge inputs.

## Smallest architecture-safe correction

Keep the fake implementation Gateway-local, but make it an **injected private
composition collaborator** of the already-created `runtimeModelAdapters`.
Do not retain the early `usesTestRuntime()` returns in
`server-ai-clients.ts:179-181` or `:204-205`.

1. Extend the internal `RuntimeExecutionPreparationOptions` only enough to
   receive Gateway-provided model-adapter test collaborators (a workflow-client
   factory and, where needed, the existing driver-factory dependencies). In
   `runtimeExecutionPreparationUseCases`, spread those collaborators into
   `runtimeModelAdapters` but set its newly-created `compatibilityPreflight`
   last. The Gateway can supply a fake, but cannot replace, read, mutate, or
   bypass the authority.
2. In `runtime-collaboration.providers.ts`, select these collaborators only
   through `chatGatewayTestRuntimeEnabled(process.env)`. The test workflow
   factory returns the current deterministic fake client; the test driver
   dependencies return the current deterministic fake driver (including a
   deterministic model resolution/selection if that is necessary to preserve
   the present no-credential smoke behavior).
3. Let `runtime-adapter.providers.ts:49-61` continue passing
   `composition.runtimeModelAdapters` to the server adapters. With the early
   returns removed, the existing calls at `server-ai-clients.ts:183-191` and
   `:208-219` now enter Agent Runtime first. A valid route session reaches the
   fake only after `route_model_client_create`; a valid, fully-bound session
   reaches the fake driver only after `outer_driver_create`. Existing guarded
   wrappers continue checking structured/text/first-stream and driver
   stream/run before the fake executes.
4. Keep `workflow-modification` on its existing factory with no synthetic
   session. It remains strict-unavailable because the shared adapter rejects
   the absent carrier before an injected fake is called.

This uses the `RuntimeModelAdaptersOptions` seams already present at
`runtime-model-adapters.ts:37-43` rather than creating a separate Gateway
preflight, a mutable singleton scope, an ambient registry, or a public
"validate session" method. The existing Agent Runtime admission test at
`runtime-execution-compatibility-admission.test.ts:110-168` demonstrates the
desired factory-after-admission ordering.

## Required focused proof after correction

- With `CHAT_GATEWAY_TEST_RUNTIME=1`, missing/copied/foreign/disposed/wrong
  route sessions produce the existing unavailable result and invoke neither
  workflow fake nor real factory; a valid session invokes the fake only after
  route creation admission.
- The guarded fake client rejects structured/text/first-stream after disposal
  without advancing the fake.
- A test driver with no session or without full binding invokes no fake; a
  fully-bound valid session uses the fake and still rejects stream/run after
  close.
- The non-test composition retains its current real-factory path, and
  standalone `runtimeModelAdapters()` remains strict-unavailable.
- Test mode in `NODE_ENV=production` continues to fail through
  `chat-gateway-test-runtime.ts:8-13` before composition starts.

## Approval assessment

Approval record `97:23-27` authorizes the private route-model/full-execution
views, the exact carrier paths, focused tests, and validation. The correction
only makes packet `91:52-54` true for the pre-existing developer-ready fake.
It introduces no new path outside the packet's named model adapter and
composition files, and none of record `97:29-36`'s exclusions. Therefore it
is a mandatory in-scope implementation correction under the standing
conditional approval, not a fresh decision packet.
