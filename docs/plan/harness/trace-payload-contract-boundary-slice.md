# Trace Payload Contract Boundary Slice

## Purpose

This slice executes the `trace_payload_contract_boundary` queue item from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Keep route workflow trace material inside the existing diagnostic trace envelope unless a public contract change is explicitly accepted.
```

This packet accepts `chat-gateway` ownership of socket publication and diagnostic trace envelopes. It does not add a socket event, change a socket event name, move route workflow fields to the top-level payload, or promote trace payload shape to a public contract.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `trace_payload_contract_boundary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md), [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Route workflow evidence is useful to clients and CLI evidence capture, but treating it as top-level public payload would widen the public socket contract. |
| `contractChange` | No public contract change. Preserve existing diagnostic `chat_trace_event` envelope. |
| `nonOwnerRules` | `chat-gateway` owns publication envelope shape; other modules must not require top-level socket fields for route workflow material. |
| `compatibilityPath` | Keep route workflow material nested under `chat_trace_event.event`; any top-level payload change must open `public_contract_gate`. |
| `publicSurfaceImpact` | `diagnostic_only` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required for this boundary packet. Future public payload changes require `public_contract_gate` evidence. |
| `validationCommands` | Publisher, submission workflow, CLI evidence reader tests, and link check. |
| `regressionHandoff` | Future patch/socket scenario should verify event labels and envelope shape, not exact AI text. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; route workflow evidence remains diagnostic projection material. |
| `public_contract_change` | rejected in this slice; any shape change requires `public_contract_gate`. |
| `patch_owned_drift` | not selected; current tests show accepted envelope behavior. |
| `needs_patch_evidence` | reserved for future client-visible mismatch or live socket capture drift. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root or hard gate is introduced. |

## Current Boundary Baseline

| Surface | Owner | Current Evidence | Rule |
|---|---|---|---|
| Generic trace envelope | `chat-gateway` socket publisher | `ChatReplySocketEvents.trace` emits `chat_trace_event` with payload `{ event, requestRef, taskRef }`. | Trace-specific fields stay nested under `event`. |
| Publisher port | `chat-gateway` outbound adapter | `ChatPromptClientPublisherService.traceEvent` delegates to `ChatReplySocketEvents.trace`. | Publisher must not expose route workflow fields as top-level payload. |
| Route workflow trace emission | `chat-gateway` prompt-run submission | `PromptRunSubmissionWorkflow` emits `type: route_workflow_expectation` inside `chat_trace_event.event`. | Route workflow material is diagnostic trace content, not public payload expansion. |
| CLI evidence capture | `chat-gateway` CLI adapter | CLI evidence reader can inspect both nested and older shapes for evidence extraction. | Evidence extraction compatibility must not define the public socket contract. |
| Public contract gate | harness plan workflow | This packet records no accepted public payload change. | Any top-level route workflow payload field requires `public_contract_gate`. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not publish socket payloads or decide client event shape. |
| `agent-runtime` | Must not publish socket traces or interpret public client payload contract. |
| `chat-gateway` application workflow | Must not add top-level public route fields while emitting diagnostic trace material. |
| CLI/evidence tooling | Must not treat evidence extraction convenience as a public payload contract. |

## Compatibility Path

1. Preserve `chat_trace_event` event name.
2. Preserve payload envelope `{ event, requestRef, taskRef }`.
3. Keep route workflow detail nested under `event`.
4. Keep CLI evidence extraction tolerant of nested diagnostic detail.
5. If a public client needs top-level route fields, stop and run `public_contract_gate`.

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Socket publisher keeps trace events in the generic diagnostic envelope. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-client-publisher.service.test.ts` | passed, 1 file / 4 tests |
| Prompt-run submission emits route workflow detail nested under `chat_trace_event.event`. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-submission-workflow.test.ts` | passed, 1 file / 2 tests |
| CLI evidence capture can still read route evidence without changing the public contract. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts terminal-chat-client.test.ts` | passed, 2 files / 11 tests |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/trace-payload-contract-boundary-slice.md` | passed, 0 issues / 0 warnings |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns socket publication and diagnostic trace envelope. | satisfied |
| Contract impact is explicit. | No public socket contract change; impact is `diagnostic_only`. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent conversation/runtime/CLI from owning public socket shape. | satisfied |
| Compatibility path exists. | Five-step envelope compatibility path is recorded. | satisfied |
| Validation matches scope. | Focused publisher, submission, CLI evidence, and link checks passed. | satisfied |
| Patch regression need is decided. | Future live socket mismatch requires patch evidence; not needed for this packet. | satisfied |
| Current state is synchronized. | README and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle, A2A, hard gate, or runtime behavior change. | satisfied |

## Next Action

Treat the diagnostic trace envelope as the accepted boundary and require `public_contract_gate` before any top-level route workflow payload field is introduced.

The accepted baseline is:

- `chat_trace_event` remains the event name for diagnostic trace publication;
- payload shape remains `{ event, requestRef, taskRef }`;
- route workflow material remains nested under `event`;
- CLI evidence extraction compatibility does not define the public socket payload contract.
