# A2A Lifecycle Hardening Decision Classifier Slice

## Purpose

This slice refines the P4 A2A hardening intake runner so observed A2A policy/interruption evidence cannot be mistaken for lifecycle hardening approval.

Goal:

```text
Separate A2A policy evidence observation from the implementation decision classification for lifecycle hardening.
```

The runner may still emit `promotionDecision = ask_user_for_decision` when policy/interruption evidence is present. The new contract adds `decisionClassification = lifecycle_hardening_decision_required` for observed policy evidence and `decisionClassification = policy_evidence_absent` for absent evidence. This keeps the evidence useful while preventing the next loop from opening `agent-runtime` lifecycle, A2A execution, tool-boundary, rollback, or public payload work without a complete hardening proposal.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_lifecycle_hardening_decision_classifier` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md), [A2A Runtime Lifecycle Hardening Evidence Task](./a2a-runtime-lifecycle-hardening-evidence-task.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | The P4 runner could generate validator-ready drafts for present/absent policy evidence, but downstream loops still had to infer from prose that observed policy evidence only opens a hardening decision and does not authorize A2A runtime behavior. |
| `contractChange` | Add `decisionClassification` and `lifecycleControlBoundary` to `A2ARuntimePolicyHardeningIntakeReport` and `A2ARuntimePolicyHardeningIntakeDraft`. Map observed policy/interruption evidence to `lifecycle_hardening_decision_required` with `runtimePermission=not_selected`; map absent evidence to `policy_evidence_absent` with `fallback=local_phase_execution`. Preserve both signals in the value-free A2A policy evidence fields. |
| `nonOwnerRules` | `conversation` must not select runtime A2A execution or concrete runtime agents. `chat-gateway` must not execute A2A, widen public payloads, or turn CLI policy evidence into prompt request metadata. `agent-runtime` must not execute A2A without a later lifecycle hardening proposal and regression gate. |
| `compatibilityPath` | Existing consumers can keep reading `promotionDecision`; new loops should prefer `decisionClassification` when deciding whether P4 can open hardening proposal work. The new field is additive and intake validation still accepts the draft because the A2A policy evidence signal is preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Uses the existing A2A policy-present and policy-absent intake evidence path; no new runtime behavior or scenario capture is introduced by this classifier. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- a2a-runtime-policy-hardening-intake.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json`; packet checker; link checks. |
| `regressionHandoff` | Future P4 work should inspect `decisionClassification` first: `lifecycle_hardening_decision_required` means fill repeated local-execution failure, lifecycle root, role contracts, budget, aggregation, stop condition, rollback, tool boundary, and regression evidence before product code. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; this is an evidence report/intake decision classification projection. |
| `needs_patch_evidence` | selected; repeated scenario evidence and lifecycle controls are still required before a hardening proposal. |
| `runtime_lifecycle_hardening` | rejected for this slice; no lifecycle root or A2A execution is introduced. |
| `module_feature_slice` | rejected; no `agent-runtime` behavior changes. |
| `public_contract_change` | rejected; no public socket event or payload shape changes. |

## Contract

| Field | Meaning |
|---|---|
| `promotionDecision` | Raw promotion intake decision: policy-present drafts ask for a targeted hardening decision, policy-absent drafts reject or defer. |
| `decisionClassification` | Implementation decision result. `lifecycle_hardening_decision_required` means policy evidence is observed but cannot authorize A2A behavior. `policy_evidence_absent` means hardening work is deferred until policy/interruption evidence appears. |
| `lifecycleControlBoundary` | Runtime permission boundary. Observed policy evidence records `decision_required` and `runtimePermission=not_selected`; absent evidence records `not_selected` and `fallback=local_phase_execution`. |
| `A2A policy evidence signal` | Value-free signal now includes `decisionClassification` so validators and reports can preserve the distinction between policy evidence and lifecycle permission. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.ts` | Adds `A2ARuntimePolicyHardeningDecisionClassification`, writes `decisionClassification` and `lifecycleControlBoundary` to the report and generated intake draft, and includes both signals in the A2A policy evidence fields. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.test.ts` | Verifies policy-present drafts emit `lifecycle_hardening_decision_required` plus `runtimePermission=not_selected`, policy-absent drafts emit `policy_evidence_absent` plus `fallback=local_phase_execution`, and saved intake output preserves the boundary signals. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| A2A intake focused tests preserve policy observation, decision classification, and lifecycle-control boundary. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- a2a-runtime-policy-hardening-intake.test.ts` | passed, revalidated 2026-07-11 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-11 |
| Built runner includes the additive decision and boundary fields. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | passed, revalidated 2026-07-11 |
| Policy-absent fixture generates a validator-accepted defer intake with `fallback=local_phase_execution`. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a-policy-absent/cli-evidence.json --output tmp/harness/a2a-policy-absent/promotion-intake.json`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-policy-absent/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Policy-present fixture generates a validator-accepted hardening-decision intake with `runtimePermission=not_selected`. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a-policy-present/cli-evidence.json --output tmp/harness/a2a-policy-present/promotion-intake.json`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-policy-present/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Runner guardrails remain visible to the harness validator. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, revalidated 2026-07-10 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-lifecycle-hardening-decision-classifier-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the evidence runner. | satisfied |
| Contract impact is explicit. | Additive report/intake field only; raw `promotionDecision` remains compatible. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning, runtime lifecycle, A2A execution, public payloads, prompt request metadata, and tool grants closed. | satisfied |
| Compatibility path exists. | Existing `promotionDecision` remains available while new loops can read `decisionClassification`. | satisfied |
| Validation matches scope. | Focused runner test, typecheck, build, runner validation, packet checker, and link check passed. | satisfied |
| Patch regression need is decided. | Runtime behavior remains deferred until repeated local-execution failure and lifecycle controls are selected. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, hard gate, runtime preparation mutation, tool grant, or driver behavior is introduced. | satisfied |

## Next Action

Use `decisionClassification` when selecting the next P4 action.

If `decisionClassification = lifecycle_hardening_decision_required`, do not open A2A runtime code. Fill the hardening minimum first: repeated local-execution failure, lifecycle root, role contracts, budget, aggregation, stop condition, rollback, tool boundary, observation plan, regression handoff, owner, changed `agent-runtime` artifact, and focused validation. If those cannot be named, keep `local_phase_execution` and reject or defer A2A runtime behavior.
