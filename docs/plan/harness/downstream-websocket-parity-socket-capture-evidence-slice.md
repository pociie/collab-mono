# Downstream Websocket Parity Socket Capture Evidence Slice

## Purpose

This slice executes the second patch-evidence action for `downstream_websocket_parity`.

Goal:

```text
Provide a TypeScript socket-side evidence capture method that records emitted websocket prompt-run events without changing prompt requests, runtime behavior, or public socket payloads.
```

This is not a prompt-run feature implementation. It supplies a `chat-gateway` socket evidence client that can be passed through the existing `ChatGateway.handleSendChatPrompt -> SubmitPrompt.send(client, request)` flow and later compared with CLI evidence through the event-envelope rule.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_socket_capture_evidence` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md), [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md), [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md), [Websocket Parity Slice](./websocket-parity-slice.md) |
| `capabilityGap` | P3 still lacked a socket capture method. Event comparison existed, but there was no TypeScript socket-side evidence client that could collect emitted events through the gateway flow. |
| `contractChange` | Add `prompt-run-socket-evidence-capture.ts` as a patch evidence TypeScript helper that can capture socket events and write socket evidence JSON for the comparison runner. No `SubmitPromptRequest`, public socket payload, route meaning, runtime preparation, or model driver contract changes are made. |
| `nonOwnerRules` | `conversation` owns route meaning; `agent-runtime` owns runtime behavior; `chat-gateway` may capture emitted websocket evidence but must not mutate requests or widen public payloads. |
| `compatibilityPath` | Existing socket and CLI ingress remain on `SubmitPrompt.send(client, request)`. The capture client is an additive side-channel evidence client implementing the existing client port. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Still required for full P3 promotion: a production-like provider/model/workspace socket run and comparable CLI evidence. This slice supplies the socket capture method and regression handoff shape. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-socket-evidence-capture.test.ts prompt-run-event-envelope-parity.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future patch scenario should run the selected socket prompt-run through `createPromptRunSocketEvidenceCapture`, collect CLI evidence for the same scenario, and compare stored evidence records through [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md). |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; live socket evidence is still missing. |
| `patch_owned_drift` | not selected; no mismatch has been captured. |
| `projection_only` | selected for side-channel socket evidence projection. |
| `module_feature_slice` | rejected; no production behavior changes. |
| `public_contract_change` | rejected; no socket event name or payload shape change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle, A2A, or hard gate behavior. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/prompt-run-socket-evidence-capture.ts` | Creates a socket evidence client, records emitted events, summarizes event envelopes, counts labels, reports missing diagnostic trace evidence, and writes socket evidence JSON for downstream comparison. | Patch evidence helper only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/prompt-run-socket-evidence-capture.test.ts` | Verifies gateway-flow capture, comparison with CLI events, missing trace classification, nested JSON output creation, and value-free evidence writing. | Focused support/patch test. |

## Capture Rule

| Rule | Decision |
|---|---|
| Capture boundary | Use the existing client `emit(event, payload)` port. Do not instrument route, runtime, model, or socket payload creation. |
| Prompt request boundary | Pass the request unchanged to `SubmitPrompt.send(client, request)`. Do not add scenario, loop, or patch metadata to `SubmitPromptRequest`. |
| Evidence output | Store `captured_by_chat_gateway_socket` evidence with execution surface, provider/model/workspace identity, event labels, event counts, and socket event envelope summaries. `writePromptRunSocketEvidence` writes this evidence as JSON for the comparison runner without copying raw payload values. |
| Missing trace classification | If socket capture has no events, record `no_socket_events_captured`; if no diagnostic trace event appears, record `diagnostic_trace_not_emitted`. |
| Comparison handoff | Use [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) for stored CLI/socket evidence records, or `comparePromptRunEventEnvelopes` only when raw captured events are still in memory. Do not compare AI text values. |

## Remaining Evidence Needed

| Evidence | Why It Still Matters |
|---|---|
| Provider/model/workspace socket scenario | The helper is local and deterministic; live downstream parity still requires a production-like socket prompt-run. |
| Comparable CLI evidence | The socket capture must be compared against the same scenario, provider, model, and workspace. |
| Drift outcome | Only a classified mismatch can open patch-owned drift, public contract gate, feature model gap, or runtime evidence work. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not model socket capture as route meaning. |
| `agent-runtime` | Must not emit socket events or classify transport parity. |
| `chat-gateway` | Must not mutate public socket payloads or prompt request shape for capture convenience. |
| patch/support tooling | Must not treat a synthetic helper test as proof of live provider/model/runtime parity. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Socket evidence client captures emitted gateway prompt-run events, writes socket evidence JSON, and can compare captured envelopes with CLI events. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-socket-evidence-capture.test.ts prompt-run-event-envelope-parity.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-socket-capture-evidence-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns socket ingress and capture evidence. | satisfied |
| Contract impact is explicit. | Adds side-channel evidence helper only; no public payload, runtime, route, or request contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning and runtime behavior out of capture. | satisfied |
| Compatibility path exists. | The capture client implements the existing client port, keeps `SubmitPrompt` unchanged, and writes additive evidence JSON only after capture. | satisfied |
| Validation matches scope. | Focused gateway socket capture, evidence writer, comparator, parity tests, and typecheck cover the changed evidence artifact. | satisfied |
| Patch regression need is decided. | Live provider/model/workspace capture remains required before drift or feature code. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, and P3 follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, or hard gate is introduced. | satisfied |

## Next Action

Keep `downstream_websocket_parity` in patch evidence mode.

The next valid P3 action is a real provider/model/workspace run:

1. Capture socket events through `createPromptRunSocketEvidenceCapture` and write the socket evidence file with `writePromptRunSocketEvidence`.
2. Capture comparable CLI evidence for the same scenario.
3. Compare the two evidence records with [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md).
4. Open drift, public contract gate, feature model gap, or out-of-scope follow-up only if the comparison proves it.
