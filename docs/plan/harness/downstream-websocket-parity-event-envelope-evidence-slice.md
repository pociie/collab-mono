# Downstream Websocket Parity Event Envelope Evidence Slice

## Purpose

This slice executes the first patch-evidence action for `downstream_websocket_parity`.

Goal:

```text
Give CLI and future socket captures one TypeScript event-envelope comparison rule before any feature contract or public socket payload change is considered.
```

This is not a prompt-run feature implementation. It adds a `chat-gateway` TypeScript evidence contract that can compare CLI and socket captures by event labels and payload envelope keys while ignoring nondeterministic AI text.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_event_envelope_evidence` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md), [Websocket Parity Slice](./websocket-parity-slice.md), [Trace Payload Contract Boundary Slice](./trace-payload-contract-boundary-slice.md) |
| `capabilityGap` | P3 required an event-envelope comparison rule, but CLI evidence only recorded event labels and summaries. There was no TypeScript artifact that future socket captures could use to classify drift. |
| `contractChange` | Add and extend `prompt-run-event-envelope-parity.ts` as a patch evidence TypeScript helper, add CLI `eventEnvelopeSummary` evidence output, and support stored CLI/socket evidence record comparison. No `SubmitPromptRequest`, runtime preparation, or socket payload contract changes are made. |
| `nonOwnerRules` | `conversation` keeps route meaning; `agent-runtime` keeps runtime behavior; `chat-gateway` may compare transport evidence but must not widen public socket payloads or inject patch metadata into prompt requests. |
| `compatibilityPath` | Existing CLI evidence remains valid with an added summary field. Socket and CLI ingress continue through `SubmitPrompt.send(client, request)`. Future socket capture can call the same comparison helper without changing runtime behavior. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Still required for full P3 promotion: provider/model/workspace socket capture, comparable CLI evidence file or command, and regression handoff. This slice only supplies the comparison rule and CLI envelope summary. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-parity.test.ts chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future patch scenario should capture socket events for the same provider/model/workspace prompt-run and compare stored CLI/socket evidence records through [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md), or raw event streams through `comparePromptRunEventEnvelopes` before writing a drift fix. |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; a live socket capture is still missing. |
| `patch_owned_drift` | not selected yet; the helper can classify drift only after comparable captures exist. |
| `projection_only` | selected for CLI evidence summary output. |
| `module_feature_slice` | rejected; no production prompt-run behavior or module contract behavior changes. |
| `public_contract_change` | rejected; top-level socket diagnostic expansion is classified as `public_contract_gate_required`, not implemented. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A behavior, or hard gate is introduced. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-parity.ts` | Defines captured event snapshots, CLI/socket envelope summaries, stored evidence record comparison, comparison status, and drift classifications. | Patch evidence helper only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `capturedEvidence.eventEnvelopeSummary` to CLI evidence JSON. | Evidence output only; prompt request and runtime behavior unchanged. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-parity.test.ts` | Verifies alias normalization, envelope comparison, scenario identity checks, public contract gate classification, and value-free summaries. | Focused support/patch test. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies CLI evidence now contains event envelope summaries. | Focused evidence output regression. |

## Comparison Rule

| Rule | Decision |
|---|---|
| Event label comparison | Normalize legacy CLI labels such as `reply_delta` to socket labels such as `chat_reply_delta`, then compare label counts. |
| Payload envelope comparison | Compare sorted top-level payload keys per event label and occurrence. Do not compare `content`, `delta`, `message`, command text, or other payload values. |
| Diagnostic trace comparison | For `chat_trace_event`, compare nested `payload.event` key shape and `type` visibility as envelope evidence. |
| Scenario identity | If CLI and socket captures name different scenario, provider, model, or workspace values, classify the result as `out_of_scope` / `inconclusive`, not runtime drift. |
| Missing capture | If either side has no events, classify as `missing_capture_evidence`. |
| Public payload expansion | If socket events expose route/runtime diagnostic fields as top-level payload keys, classify as `public_contract_gate_required`. |

## Stored Evidence Record Comparison

Live CLI/socket runs usually write evidence JSON instead of preserving full raw payload streams. The comparison helper now supports this path directly.

| Function | Input | Decision |
|---|---|---|
| `comparePromptRunEventEnvelopes` | Raw captured CLI/socket event arrays. | Use while events are still in memory during a test or capture flow. |
| `comparePromptRunEventEnvelopeEvidence` | Stored CLI/socket evidence records with `capturedEvidence.eventEnvelopeSummary`. | Use for patch work after evidence JSON files are produced; it compares summaries and scenario identity without copying AI text or command values. |

Stored evidence comparison is inconclusive when either record lacks `eventEnvelopeSummary` or records `missingOrMalformedEvidence`.

## Remaining Evidence Needed

| Evidence | Why It Still Matters |
|---|---|
| Provider/model/workspace socket capture | Proves parity in a production-like downstream runtime path instead of a synthetic boundary test. |
| Comparable CLI evidence | Gives the same scenario baseline with route/runtime/context/tool summaries and event envelopes. |
| Socket capture method | Implemented in [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md); future live capture should use or match that method. |
| Stored evidence files | CLI and socket evidence records must include `capturedEvidence.eventEnvelopeSummary` so patch work can compare files through [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) without raw payload values. |
| Regression handoff | Names the fixture, command, or scenario that prevents a proven drift from returning. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not encode socket or CLI transport parity in route meaning. |
| `agent-runtime` | Must not publish socket events or classify transport evidence. |
| `chat-gateway` | Must not change public socket payloads, route meaning, runtime behavior, or prompt request shape for this evidence helper. |
| patch/support tooling | Must not treat envelope comparison success as proof that provider/model/runtime behavior is correct. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Event envelope comparison helper classifies match, patch drift, missing evidence, scenario mismatch, public contract gate cases, and stored evidence record comparisons. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-parity.test.ts chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-event-envelope-evidence-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI/socket mediation evidence. | satisfied |
| Contract impact is explicit. | Adds evidence helper and CLI evidence summary only; no prompt request, runtime, or public payload contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning and runtime behavior outside this helper. | satisfied |
| Compatibility path exists. | Existing CLI evidence gains an additive summary; socket and CLI still submit through `SubmitPrompt`. | satisfied |
| Validation matches scope. | Focused gateway support tests and typecheck cover the changed TypeScript evidence artifact. | satisfied |
| Patch regression need is decided. | Live provider/model/workspace socket capture remains required before opening a drift regression or feature change. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, and P3 follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, or hard gate is introduced. | satisfied |

## Next Action

Keep `downstream_websocket_parity` in patch evidence mode.

The next valid P3 action is to capture a production-like socket evidence record for the same provider/model/workspace scenario as CLI evidence and run the stored records through [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md).

Do not open feature code unless that comparison produces classified drift and the next packet names one owner, one changed artifact, one execution flow binding, one runtime/public impact, and one focused validation command.
