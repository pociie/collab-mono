# Downstream Websocket Parity Source-Bound Replay Classifier Slice

## Purpose

This slice refines the P3 downstream websocket parity comparator so source-bound replay drift cannot be mistaken for an immediately actionable product patch.

Goal:

```text
Separate raw event-envelope drift classification from the implementation decision classification for live-derived shared replay evidence.
```

The comparator may still report raw `patch_owned_drift` because the replayed event-envelope counts differ. The new contract adds `decisionClassification = source_bound_replay_decision_required` when the same report also carries `expectedBehaviorDecisionGate`. This keeps the evidence useful while preventing the next loop from opening CLI capture, socket publication, or public contract work without direct same-run or repeated stable evidence.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_source_bound_replay_classifier` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md), [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | The comparator could preserve `expectedBehaviorDecisionGate`, but downstream agents still had to infer from text that source-bound replay drift should not be treated as product patch permission. |
| `contractChange` | Add `decisionClassification` and direct downstream parity evidence status to `PromptRunEventEnvelopeEvidenceComparisonReport` and `PromptRunEventEnvelopePromotionIntakeDraft`. Keep raw `classification` unchanged; map source-bound replay `patch_owned_drift` plus `expectedBehaviorDecisionGate` to `source_bound_replay_decision_required`, while explicitly recording that source-bound replay is not direct same-run or repeated-stable evidence. |
| `nonOwnerRules` | `conversation` must not change route meaning; `agent-runtime` must not change runtime preparation or trace generation; `chat-gateway` must not change public socket payloads, socket publications, CLI capture, or `SubmitPromptRequest` from this classifier signal alone. |
| `compatibilityPath` | Existing consumers can keep reading `classification`; new loops should prefer `decisionClassification` when choosing implementation work. Existing intake validation still accepts the draft because the new field is additive and the event-envelope signal is preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Uses `tmp/harness/p3-live-derived-shared-replay/out/comparison.json` and `promotion-intake.json` regenerated from stored live CLI/socket evidence summaries. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-evidence-comparator.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; regenerate live-derived replay; validate generated intake; packet checker; link checks. |
| `regressionHandoff` | Future P3 work should inspect `decisionClassification` first: `source_bound_replay_decision_required` means choose direct/repeated evidence, classifier acceptance, or explicit public contract gate before product patching. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; this is an evidence report/intake classification projection. |
| `needs_patch_evidence` | selected; direct or repeated evidence is still required before product publication changes. |
| `patch_owned_drift` | retained only as raw comparison evidence when event counts differ. |
| `module_feature_slice` | rejected; no runtime prompt-run behavior changes. |
| `public_contract_change` | rejected; no public socket event or payload shape changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle or A2A behavior. |

## Contract

| Field | Meaning |
|---|---|
| `classification` | Raw event-envelope comparison result. It can remain `patch_owned_drift` for source-bound replay count differences. |
| `decisionClassification` | Implementation decision result. `source_bound_replay_decision_required` means the replay is useful evidence but cannot authorize product patch work. |
| `directDownstreamParityEvidence` | Evidence-field signal that must say `source-bound replay only` and that direct same-run or repeated-stable evidence is missing before product parity work. |
| `expectedBehaviorDecisionGate` | Machine-readable gate that records `defer_product_patch_until_direct_or_repeated_evidence` and the allowed alternatives. |
| `event envelope comparison signal` | Value-free signal now includes both `classification` and `decisionClassification` so intake validators and reports can preserve the distinction. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.ts` | Adds `PromptRunEventEnvelopeDecisionClassification`, writes `decisionClassification` and `directDownstreamParityEvidenceSignal` to comparison reports and generated intake drafts, and includes the decision classification plus direct/repeated evidence status in evidence fields. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.test.ts` | Verifies normal no-drift classifications remain unchanged, source-bound replay emits `source_bound_replay_decision_required`, direct same-run evidence is recorded when run ids match, and generated intake preserves the decision classification plus direct downstream parity evidence status. |
| `tmp/harness/p3-live-derived-shared-replay/out/comparison.json` | Regenerated with raw `classification = patch_owned_drift`, `decisionClassification = source_bound_replay_decision_required`, and `directDownstreamParityEvidenceSignal = source-bound replay only`. |
| `tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json` | Regenerated with top-level `decisionClassification = source_bound_replay_decision_required`; `expectedBehaviorDecisionGate` and `directDownstreamParityEvidence: source-bound replay only` are preserved inside `evidenceSearchPlan` as conditional evidence signals, not as top-level intake fields. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Comparator focused tests preserve raw classification, decision classification, and direct downstream parity evidence status. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-evidence-comparator.test.ts` | passed, revalidated 2026-07-11 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-11 |
| Built runner emits the new decision and direct-evidence fields. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence tmp/harness/p3-live-derived-shared-replay/out/cli-evidence.json --socket-evidence tmp/harness/p3-live-derived-shared-replay/out/socket-evidence.json --output tmp/harness/p3-live-derived-shared-replay/out/comparison.json --intake-output tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json` | passed, revalidated 2026-07-11 |
| Generated intake remains validator-accepted while preserving the source-bound direct-evidence gap. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, revalidated 2026-07-11 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-source-bound-replay-classifier-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the comparator runner. | satisfied |
| Contract impact is explicit. | Additive report/intake field only; raw comparison classification remains compatible. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning, runtime behavior, public payloads, and request shape closed. | satisfied |
| Compatibility path exists. | Existing `classification` remains available while new loops can read `decisionClassification`. | satisfied |
| Validation matches scope. | Focused comparator test, typecheck, build, replay regeneration, and intake validation cover this slice. | satisfied |
| Patch regression need is decided. | Product patch remains deferred until direct or repeated evidence exists. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, route meaning, runtime behavior, or request mutation is introduced. | satisfied |

## Next Action

Use `decisionClassification` when selecting the next P3 action.

If `decisionClassification = source_bound_replay_decision_required`, do not open a product publication patch. Either collect direct/repeated evidence, keep the classifier acceptance as the current P3 result, or open a public contract gate only if an explicit public payload decision is requested.
