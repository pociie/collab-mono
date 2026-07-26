# Artifact Runtime Policy Enforcement Slice

## Purpose

Implement the bounded P2 `runtime preparation behavior` scenario selected by [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md).

Goal:

```text
When canonical loop-operation skill package evidence reaches runtime preparation as `readiness_review_required` policy input, `agent-runtime` records a review-required package decision instead of treating that policy input as an accepted package decision.
```

This is runtime preparation policy only. It does not change public payloads, route behavior, external invocation, runtime collaboration, or package execution.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_runtime_policy_enforcement` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md), [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md), [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | `RuntimePreparationPolicyInput.skillPackage()` produced `readiness_review_required` policy inputs, but `DefaultPreparationPackagePolicy.accept()` preserved those inputs while still returning `accepted` when preparation state and configuration were ready. |
| `contractChange` | Add `review_required` to `PreparationPackageDecisionKind`, add `PreparationPackageDecision.reviewRequired()`, and have `DefaultPreparationPackagePolicy` return that decision when policy inputs require readiness review. |
| `nonOwnerRules` | `chat-gateway` may pass artifact evidence but does not enforce runtime preparation policy. `conversation` remains route owner. `harness-phase-contract / harness-engineering` and `resources/artifacts` remain evidence/package sources. |
| `compatibilityPath` | Decisions without `readiness_review_required` policy inputs preserve existing `accepted`, `blocked_by_issue`, `state_not_ready`, and `missing_configuration` behavior. Existing policy input snapshots remain preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | `tmp/harness/artifact-component-runtime-policy-enforcement-evidence/promotion-intake.json` validated as `open_patch_evidence_task`; `tmp/harness/artifact-component-runtime-policy-enforcement-filled/promotion-intake.json` validated as `open_module_feature_slice` after P2 moved to `ready_for_intake`. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`; filled intake validation; packet checker; link checks. |
| `regressionHandoff` | Future denial, stronger stop behavior, public payload reporting, route behavior, external invocation, runtime collaboration, or broader policy behavior must open a separate target-specific slice. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` | Adds `review_required` package decision kind and maps `readiness_review_required` policy inputs to review-required package decisions. |
| `core-domain/agent-runtime/test/runtime-preparation.test.ts` | Adds focused coverage for review-required policy inputs and unchanged accepted behavior without selected policy inputs. |
| `tmp/harness/artifact-component-runtime-policy-enforcement-filled/promotion-intake.json` | Records the validator-accepted filled P2 intake that opened this bounded feature slice. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` package decisions now produce `review_required` for `readiness_review_required` policy inputs. |
| `projection_only` | rejected; the changed artifact is runtime preparation domain policy behavior. |
| `patch_owned_drift` | rejected; no drift is claimed. |
| `public_contract_change` | rejected; no public payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, runtime collaboration, rollback, or external invocation is introduced. |

## Boundary

| Boundary | Decision |
|---|---|
| Runtime policy | `readiness_review_required` policy input now requires runtime preparation review. |
| Advisory conditions | Existing readiness conditions remain evidence and are not the product change. |
| Structured policy input | Existing policy input preservation remains compatible; it now has a decision effect for this one policy value. |
| Public payload | Closed. |
| Route behavior | Closed. |
| External invocation | Closed. |
| Runtime collaboration | Closed. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled runtime policy enforcement intake validates. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-runtime-policy-enforcement-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed while P2 was temporarily `ready_for_intake`, 2026-07-11. After completion, the live board returns P2 to `evidence_gated`, so re-validating the same `open_module_feature_slice` intake is expected to reject. |
| Focused runtime-preparation tests pass. | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts` | passed, 2026-07-11 |
| Agent-runtime typecheck passes. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime`. | satisfied |
| Contract impact is explicit. | Package decision kind gains `review_required`. | satisfied |
| Non-owner boundaries are preserved. | Public payload, route behavior, external invocation, and runtime collaboration remain closed. | satisfied |
| Compatibility path exists. | Existing package decisions without policy inputs keep their prior result. | satisfied |
| Validation matches scope. | Focused runtime-preparation test, typecheck, filled intake validation, packet checker, and link checks. | satisfied |

## Next Action

Close this P2 runtime policy enforcement scenario as implemented. Future P2 work must select a different target or stronger scenario with a separate filled intake.
