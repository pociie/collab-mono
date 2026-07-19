# Runtime Phase Requirement Output Gap Decision Classifier Slice

## Purpose

This slice refines the P1 phase requirement promotion intake runner so observed phase requirement trace material cannot be mistaken for direct runtime preparation approval.

Goal:

```text
Separate phase requirement trace observation from runtime output gap implementation permission.
```

The runner may still emit `promotionDecision = ask_user_for_decision` when trace material is present. The new contract adds `decisionClassification = runtime_output_gap_decision_required` for trace-present evidence and `decisionClassification = phase_requirement_evidence_absent` for trace-absent evidence. This keeps the evidence useful while preventing the next loop from opening manifest assembly, guardrail changes, tool grants, driver behavior, lifecycle roots, or A2A behavior without a named runtime output gap.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_output_gap_decision_classifier` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md), [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | The P1 runner could generate validator-ready drafts for trace-present/trace-absent evidence, but downstream loops still had to infer from prose that trace presence only opens a runtime output gap decision and does not authorize direct runtime behavior. |
| `contractChange` | Add `decisionClassification` to `PhaseRequirementPromotionIntakeReport` and `PhaseRequirementPromotionIntakeDraft`. Map observed trace material to `runtime_output_gap_decision_required`; map absent trace material to `phase_requirement_evidence_absent`. Preserve the classification in the value-free phase requirement evidence signal. |
| `nonOwnerRules` | `conversation` must not construct phase requirement material. `chat-gateway` must not inject phase requirements into prompt requests, runtime preparation input, or public payloads. `agent-runtime` must not turn report-only phase requirement material into runtime behavior without a later owner slice. |
| `compatibilityPath` | Existing consumers can keep reading `promotionDecision`; new loops should prefer `decisionClassification` when deciding whether P1 can open direct consumption work. The new field is additive and intake validation still accepts the draft because the phase requirement evidence signal is preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Uses the existing trace-present and trace-absent P1 intake evidence path; no new runtime behavior or scenario capture is introduced by this classifier. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- phase-requirement-promotion-intake.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; generated P1 intake validation; runner validation; packet checker; link checks. |
| `regressionHandoff` | Future P1 work should inspect `decisionClassification` first: `runtime_output_gap_decision_required` means choose exactly one runtime output gap, owner artifact, runtime impact, scenario, and validation before product code. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; this is an evidence report/intake decision classification projection. |
| `needs_patch_evidence` | selected; a concrete runtime output gap and scenario evidence are still required before product behavior changes. |
| `module_feature_slice` | rejected; no runtime preparation behavior changes. |
| `public_contract_change` | rejected; no public socket event or payload shape changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |

## Contract

| Field | Meaning |
|---|---|
| `promotionDecision` | Raw promotion intake decision: trace-present drafts ask for a targeted decision, trace-absent drafts reject or defer. |
| `decisionClassification` | Implementation decision result. `runtime_output_gap_decision_required` means trace material is observed but cannot authorize runtime behavior. `phase_requirement_evidence_absent` means direct consumption work is deferred until trace material appears. |
| `phase requirement evidence signal` | Value-free signal now includes `decisionClassification` so validators and reports can preserve the distinction between observation and implementation permission. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/phase-requirement-promotion-intake.ts` | Adds `PhaseRequirementPromotionDecisionClassification`, writes `decisionClassification` to the report and generated intake draft, and includes the decision classification in the phase requirement evidence signal. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/phase-requirement-promotion-intake.test.ts` | Verifies trace-present drafts emit `runtime_output_gap_decision_required`, trace-absent drafts emit `phase_requirement_evidence_absent`, and saved intake output preserves the decision classification. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Phase requirement intake focused tests preserve trace observation and decision classification. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- phase-requirement-promotion-intake.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Generated P1 trace-present intake remains validator-accepted. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --cli-evidence tmp/harness/runtime-phase-requirement-output-gap/cli-evidence.json --output tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-09 |
| Runner guardrails remain visible to the harness validator. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, 2026-07-09 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-output-gap-decision-classifier-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the evidence runner. | satisfied |
| Contract impact is explicit. | Additive report/intake field only; raw `promotionDecision` remains compatible. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep runtime preparation behavior, prompt requests, conversation meaning, public payloads, lifecycle roots, and hard gates closed. | satisfied |
| Compatibility path exists. | Existing `promotionDecision` remains available while new loops can read `decisionClassification`. | satisfied |
| Validation matches scope. | Focused runner test, typecheck, build/regenerated intake validation, runner validation, packet checker, and link check passed. | satisfied |
| Patch regression need is decided. | Product behavior remains deferred until one runtime output gap and scenario are selected. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, manifest mutation, guardrail change, driver behavior, tool grant, or runtime behavior is introduced. | satisfied |

## Next Action

Use `decisionClassification` when selecting the next P1 action.

If `decisionClassification = runtime_output_gap_decision_required`, do not open direct runtime behavior code. Choose exactly one runtime output gap beyond trace projection and dynamic workflow planning, then name owner, changed TypeScript artifact, runtime preparation flow, runtime impact, acceptance scenario, and focused validation. If those cannot be named, keep P1 evidence-gated and continue to P2 behavior-target evidence.
