# Websocket Parity Slice

## Purpose

This slice executes the `websocket_parity` queue item from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Compare socket and CLI prompt-run boundaries after the CLI baseline is stable.
```

This packet records a boundary audit for socket and CLI prompt-run ingress. It should not be counted as feature advancement unless downstream runtime evidence proves a feature gap.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `websocket_parity` |
| `ownerModule` | `chat-gateway` |
| `relatedModules` | `conversation`, `agent-runtime` as downstream prompt-run collaborators |
| `acceptedBaseline` | [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Transport-level delegation is already represented. The unproven gap is downstream runtime parity through real route/runtime/model collaborators. |
| `contractChange` | No public socket contract change. Add/record parity boundary evidence. |
| `nonOwnerRules` | `chat-gateway` owns transport ingress/publication; `conversation` owns route meaning; `agent-runtime` owns runtime behavior; patch tooling must not inject loop metadata into prompt requests. |
| `compatibilityPath` | Keep socket and CLI ingress on `SubmitPrompt.send(client, request)`; open patch evidence before claiming downstream runtime parity drift. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required only if downstream runtime parity is selected with a production-like scenario. |
| `validationCommands` | Existing gateway, CLI, publication, typecheck, and link-check commands for boundary audit only. |
| `regressionHandoff` | Future patch scenario: `socket_work_directory_edit_smoke` or equivalent downstream runtime socket capture. |

## Classification

| Classification | Decision |
|---|---|
| `patch_owned_drift` | not selected; no socket drift is proven yet. |
| `needs_patch_evidence` | open for production-like downstream runtime parity only. |
| `projection_only` | selected for current code-level boundary evidence. |
| `public_contract_change` | rejected; socket event names and payload shapes stay unchanged. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root or hard gate is introduced. |

## Current Parity Baseline

| Surface | Current Evidence | Parity Rule |
|---|---|---|
| Websocket ingress | `ChatGateway.handleSendChatPrompt` delegates `send_chat_prompt` to `SubmitPrompt.send(client, request)`. | Socket transport must not add execution-surface, loop, or patch metadata to `SubmitPromptRequest`. |
| CLI ingress | `runChatPromptCli` parses CLI input, creates `TerminalChatClient`, and calls the same `SubmitPrompt.send(client, request)` port. | CLI may write harness evidence outside the prompt request, but must not mutate prompt-run behavior to satisfy patch docs. |
| Publication envelope | `ChatPromptClientPublisherService` and `ChatReplySocketEvents` publish stable reply, trace, approval, coordination, and status event payloads. | Socket and CLI-visible events should be compared through emitted event labels and payload envelopes, not exact AI text. |
| Route trace payload | Route workflow material remains nested under `chat_trace_event.event`. | Route workflow data must not move to top-level public payload fields without `public_contract_gate`. |
| Runtime evidence | CLI evidence captures runtime manifest summary from emitted events. | Socket parity needs equivalent captured event summary before claiming live parity. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not publish websocket events or encode CLI/socket transport concerns in route meaning. |
| `agent-runtime` | Must not publish socket payloads or classify prompt ingress surface. |
| `chat-gateway` | Must not recalculate route meaning or change public payload shape to make parity easier. |
| patch/support tooling | Must not inject loop metadata into socket or CLI prompt requests. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Websocket ingress delegates prompt requests through `SubmitPrompt` without transport metadata injection. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat.gateway.test.ts` | passed, 1 file / 6 tests |
| CLI ingress still submits through `SubmitPrompt` and writes business evidence separately. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts terminal-chat-client.test.ts` | passed, 2 files / 11 tests |
| Publication envelope remains stable and route trace material stays diagnostic. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-client-publisher.service.test.ts prompt-run-submission-workflow.test.ts` | passed, 2 files / 6 tests |
| Chat gateway type surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/websocket-parity-slice.md` | passed, 0 issues / 0 warnings |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `ownerModule` is `chat-gateway`. | satisfied |
| Contract impact is explicit. | No public socket contract or runtime behavior change is selected. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent conversation/runtime transport ownership. | satisfied |
| Compatibility path exists. | Existing `SubmitPrompt` boundary remains unchanged for socket and CLI ingress. | satisfied |
| Validation matches scope. | Existing gateway/CLI/publication tests and chat-gateway typecheck can validate the boundary audit. | satisfied |
| Patch regression need is decided. | Production-like downstream runtime parity remains future patch evidence if selected. | satisfied |
| Current state is synchronized. | README and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle, A2A, or hard gate change is selected. | satisfied |

## Next Action

Keep downstream runtime websocket scenario comparison as a future patch evidence item rather than a feature model change.

The boundary audit baseline is:

- websocket ingress passes prompt requests to `SubmitPrompt` without transport metadata;
- CLI ingress uses the same `SubmitPrompt` boundary and writes harness evidence outside the prompt request;
- publication envelope tests preserve stable socket event payloads and diagnostic route trace nesting.

Do not add more parity tests unless a downstream runtime scenario exposes a stable feature gap or regression.
