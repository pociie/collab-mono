# Downstream Websocket Parity Follow-Up

## Purpose

This follow-up packet executes the P3 priority item from the Remaining Feature Promotion Decision Follow-Up.

Goal:

```text
Keep websocket parity as patch evidence until a production-like downstream runtime scenario proves CLI/socket drift.
```

This packet starts from the accepted websocket boundary audit and records what is still missing before any feature code or public payload change can be justified.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity` |
| `ownerModule` | `chat-gateway` |
| `relatedModules` | `conversation`, `agent-runtime` |
| `acceptedBaseline` | [Websocket Parity Slice](./websocket-parity-slice.md), [Trace Payload Contract Boundary Slice](./trace-payload-contract-boundary-slice.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md), [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md), [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) |
| `capabilityGap` | Socket and CLI ingress share `SubmitPrompt`, but downstream runtime parity through route/runtime/model collaborators is not captured with a production-like socket scenario. |
| `contractChange` | None in this packet. This is a patch evidence follow-up and does not change public socket payloads. |
| `nonOwnerRules` | `chat-gateway` owns transport ingress and publication; `conversation` owns route meaning; `agent-runtime` owns runtime behavior; patch tooling must compare events without mutating prompt requests. |
| `compatibilityPath` | Keep socket and CLI ingress on `SubmitPrompt.send(client, request)`. If drift appears, classify it as patch-owned drift, feature model gap, public contract request, or out-of-scope before editing contracts. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before feature code: provider/model/workspace socket scenario, comparable CLI evidence, comparison report, and regression handoff. The event-envelope comparison rule is implemented in [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md), the socket capture method is implemented in [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md), and the stored evidence comparison runner is implemented in [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md). |
| `validationCommands` | Harness packet checker and harness document link checks. Product tests are not added because no product behavior changes in this packet. |
| `regressionHandoff` | Future patch scenario should capture socket and CLI event labels/envelopes for the same prompt-run scenario, run the stored evidence comparison runner with `--intake-output`, validate the generated `promotionIntakeDraft`, and attach the comparison report to the next packet. |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; downstream runtime parity is not proven by ingress boundary tests. |
| `patch_owned_drift` | rejected until a production-like scenario captures socket drift. |
| `projection_only` | selected for current boundary evidence only. |
| `module_feature_slice` | rejected; no changed TypeScript artifact is selected. |
| `public_contract_change` | rejected; no socket payload expansion is accepted. |
| `runtime_lifecycle_hardening` | rejected; parity capture is not lifecycle behavior. |

## P3 Priority Inspection

This item is third in the priority order because it may expose user-visible drift, but it should not change feature contracts until live downstream evidence exists.

| Anchor | Local Finding | Consequence |
|---|---|---|
| `ChatGateway.handleSendChatPrompt` | `send_chat_prompt` delegates directly to `SubmitPrompt.send(client, request)`. | Socket ingress does not currently add loop or transport metadata to the request. |
| `runChatPromptCli` | CLI parses input, creates `TerminalChatClient`, calls the same `SubmitPrompt.send(client, request)`, and writes harness evidence outside the request. | CLI evidence capture must remain side-channel evidence, not prompt-run behavior. |
| `SubmitPromptRequest` | Shared request contract contains team/user/content/provider/model/context/workspace/history/task fields only. | Parity work must not add patch or loop metadata to the shared request. |
| `ChatPromptClientPublisherService` and socket event helpers | Publication remains event-envelope based, including `chat_trace_event`. | Compare event labels and payload envelopes, not exact AI text. |
| CLI harness evidence | Captures selected route, runtime manifest summary, context projection, tool attempts, event counts, event-envelope summary, and final output excerpt. | Socket parity needs comparable captured summaries before claiming downstream parity. |
| Trace payload boundary | Route workflow material remains nested under diagnostic event payloads. | Public socket payload expansion requires `public_contract_gate`. |

## Candidate Patch Handoff If Evidence Appears

Do not open product feature code from this packet. Use this patch handoff only after a production-like socket scenario is selected.

| Field | Candidate Value |
|---|---|
| `typescriptHandoffTarget` | `chat-gateway` only if drift is proven to be a gateway publication or mediation gap; otherwise keep as patch evidence. |
| `changedArtifact` | Candidate patch scenario fixture, socket event capture script, or focused gateway publication regression. |
| `moduleExecutionFlowBinding` | `socket ingress -> SubmitPrompt -> publication envelope`, compared against `CLI ingress -> SubmitPrompt -> TerminalChatClient evidence`. |
| `runtimeImpact` | `none` for evidence capture; promote only if drift identifies a runtime preparation or driver behavior gap. |
| `publicSurfaceImpact` | `none`; use `public_contract_gate_required` only if the accepted fix needs public payload shape changes. |
| `typescriptTestScope` | Add focused gateway tests only for proven publication/mediation regression, not for unchanged ingress parity. |

## Evidence Required For Promotion

A future patch or code slice may open only if at least one of these is captured:

| Evidence | Promotion Signal |
|---|---|
| Same provider/model/workspace prompt produces different socket vs CLI event labels or required envelope fields. | Open patch-owned drift regression. |
| Socket event stream omits route/runtime evidence that CLI can capture without public payload changes. | Open diagnostic projection or publication regression in `chat-gateway`. |
| Drift requires adding public top-level socket fields. | Run `public_contract_gate` before implementation. |
| Drift originates in runtime preparation or model execution rather than publication. | Reclassify to `agent-runtime` feature evidence or patch scenario. |
| Scenario cannot be reproduced without live provider/model/workspace state. | Keep as patch evidence and record required external-state setup. |

## Event Envelope Evidence Helper

The comparison rule required by the original P3 follow-up is now available as a TypeScript patch evidence helper.

| Artifact | Evidence Role |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-parity.ts` | Normalizes CLI/socket event labels, summarizes payload envelope keys without copying values, compares raw event streams or stored evidence records, compares diagnostic trace envelope shapes, and classifies drift as patch-owned, missing capture evidence, public contract gate, or out-of-scope. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `capturedEvidence.eventEnvelopeSummary` to CLI evidence JSON without changing prompt request or runtime behavior. |

This helper does not prove downstream websocket parity by itself. It only prevents the next socket capture from becoming another subjective or text-value comparison, including after CLI/socket evidence is stored as JSON.

## Socket Capture Evidence Helper

The socket capture method required by the original P3 follow-up is now available as a TypeScript patch evidence helper.

| Artifact | Evidence Role |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/prompt-run-socket-evidence-capture.ts` | Creates a socket evidence client that records emitted websocket prompt-run events through the existing client port, summarizes event envelopes, and records missing diagnostic trace evidence without mutating requests or payloads. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/prompt-run-socket-evidence-capture.test.ts` | Verifies the capture helper can run through `ChatGateway.handleSendChatPrompt`, produce socket evidence, and compare captured events with CLI events through the event-envelope comparison helpers. |

This helper does not prove downstream runtime parity by itself. It supplies the capture method so the remaining evidence can focus on a real provider/model/workspace socket scenario.

## Additional Information Needed

Before implementation, capture these details:

| Needed Information | Why It Is Needed |
|---|---|
| Provider/model/workspace scenario | Ensures parity is downstream runtime behavior, not a synthetic boundary check. |
| Comparable CLI evidence | Provides the baseline event labels and summaries for the same prompt-run flow. |
| Socket capture method | Implemented for TypeScript evidence capture; future live scenario must use or match this capture method. |
| Envelope comparison rule | Implemented for raw event and stored evidence record comparison; future socket capture must use or match this rule. |
| Drift classification | Decides whether the next work is patch drift, feature model gap, public contract request, or out-of-scope. |
| Comparison report | Uses [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) to classify `no_drift`, `patch_owned_drift`, `public_contract_gate_required`, `missing_capture_evidence`, or `out_of_scope`, preserve status/count/finding signal, and produce `promotionIntakeDraft` for validation. |
| Regression handoff | Names the focused command or fixture that prevents recurrence. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not encode socket or CLI transport parity into route meaning. |
| `agent-runtime` | Must not publish socket events or classify transport parity. |
| `chat-gateway` | Must not change public socket payloads or prompt request shape before drift classification. |
| patch/support tooling | Must not inject loop, patch, or scenario metadata into `SubmitPromptRequest`. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Harness packet shape remains synchronized after adding this follow-up. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This follow-up document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-follow-up.md` | passed, 2026-07-09 |
| Product behavior remains unchanged. | No product TypeScript code changed in this packet; product tests are not required. | satisfied |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns transport/publication; downstream modules remain non-owners for transport parity. | satisfied |
| Contract impact is explicit. | No code or public socket contract change in this packet. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent transport concerns from entering route meaning or runtime behavior. | satisfied |
| Compatibility path exists. | Socket and CLI continue through shared `SubmitPrompt` boundary. | satisfied |
| Validation matches scope. | Harness packet and link checks are the correct validation for this decision packet. | satisfied |
| Patch regression need is decided. | Required only after a production-like socket scenario captures drift. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, product behavior, or hard gate is introduced. | satisfied |

## Next Action

Keep this item in `needs_patch_evidence` / classifier-acceptance mode.

Current continuation evidence:

| Evidence | Current Result | Required Consequence |
|---|---|---|
| `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out/promotion-intake.json` | `reject_or_defer`; `decisionClassification = no_drift` for a production-like same-identity Codex CLI/socket pair. | Record as defer evidence. Do not open product parity work from a no-drift scenario. |
| `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/out/promotion-intake.json` | `open_patch_evidence_task`; `decisionClassification = missing_capture_evidence` for a plan-document prompt-run pair with independent live execution count differences. | Keep capture/classifier mode. Do not open product code until direct same-run or repeated-stable evidence exists. |
| `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay/promotion-intake.json` | raw `patch_owned_drift` with `decisionClassification = source_bound_replay_decision_required`. | Use as source-bound classifier evidence only. Do not treat replay drift as product publication permission. |

Do not open feature code until a future scenario captures non-`no_drift` parity with comparable CLI evidence, proven same scenario identity, direct same-run or repeated-stable evidence, `SubmitPromptRequest` preservation, public socket payload guardrails, a stored comparison report and `promotionIntakeDraft` written with `--intake-output`, and a passing `harness_promotion_evidence_intake.py validate` result. Source-bound replay, independent live-pair count drift, or no-drift evidence must keep the defer/classifier gate instead of opening product parity work.
