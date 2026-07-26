# Artifact Runtime Policy Enforcement Evidence Task

## Purpose

Open one bounded P2 evidence task for `artifact_component_promotion` after the completed runtime-preparation condition and policy-input slices.

This task does not open product code. It decides whether canonical `loop-operation` `skill_packages` evidence should remain advisory/structured input only, or whether a later `agent-runtime` feature slice should implement one explicit runtime policy enforcement behavior beyond `PreparationPackageDecision.policyInputs`.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `artifact_component_promotion` |
| `promotionDecision` | `open_patch_evidence_task` |
| `taskState` | `completed / repeat_stop` |
| `ownerModule` | `harness-plan-workflow` for evidence capture; any future behavior owner is `agent-runtime`. |
| `changedArtifact` | Patch evidence scenario and generated promotion intake draft at `tmp/harness/artifact-component-runtime-policy-enforcement-evidence/promotion-intake.json`; a future feature slice may target `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` or a new runtime preparation policy enforcement value object only after a later `ready_for_intake` draft. |
| `typescriptHandoffTarget` | `agent-runtime` |
| `moduleExecutionFlowBinding` | Approved `skill_packages` evidence -> `PrepareRuntimeExecution` runtime preparation input -> `PreparationPackageDecision.policyInputs` -> runtime preparation policy review. |
| `acceptanceScenario` | When selected `skill_packages` include canonical `loop-operation` evidence and `PrepareRuntimeExecution` receives structured `PreparationPackageDecision.policyInputs`, prove whether `agent-runtime` should only record evidence, require explicit approval, deny preparation, or stop with a hard readiness policy decision before runtime assembly continues. |
| `runtimeImpact` | `runtime_preparation` for the evidence target; no runtime behavior changes in this task. |
| `publicSurfaceImpact` | `none` |
| `patchEvidencePlan` | Compare the current advisory readiness / `policyInputs` behavior with one proposed approval-required or hard readiness decision scenario, preserve the advisory-vs-runtime boundary, name conflict and rollback/no-rollback rules, then either produce a later `ready_for_intake` feature draft or keep the existing safe defer. |
| `typescriptTestScope` | Future focused scope only after `ready_for_intake`: `core-domain/agent-runtime/test/runtime-preparation.test.ts` should prove the selected enforcement decision and unchanged behavior without selected `loop-operation` `policyInputs`. |
| `validationCommands` | Promotion-intake validation for this evidence task, validation for the existing safe defer, packet checker, link checker, and next-action report. |
| `nextPacket` | Completed feature slice record: [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md). |

## Completed Baseline

| Baseline | Status |
|---|---|
| Advisory runtime preparation readiness conditions | Implemented by [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md). |
| Structured runtime preparation policy input | Implemented by [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md). |
| Current enforcement defer | `tmp/harness/artifact-component-runtime-policy-enforcement-safe-defer/promotion-intake.json` validates as `reject_or_defer`. |

## Evidence Questions

| Question | Required Answer Before Product Code |
|---|---|
| Enforcement behavior | Exactly one of record-only, approval-required, deny, hard stop, or safe defer. |
| Runtime policy conflict | Runtime policy wins over `policyInputs`; selected target gate wins over material presence; team/canonical package wins over personal overlay; plan wording is not permission. |
| Rollback/no-rollback | Policy evidence may stop or require approval before assembly, but must not execute extensions, call tools, widen grants, mutate route meaning, or start lifecycle/A2A behavior. |
| Non-owner boundary | `chat-gateway` may provide artifact evidence, `conversation` owns route meaning, and `agent-runtime` owns runtime policy behavior. |
| Validation | Focused `agent-runtime` runtime-preparation test only after the evidence proves one behavior and the filled intake validates as `ready_for_intake`. |

## Non-Owner Rules

| Module | Rule |
|---|---|
| `chat-gateway` | May capture and pass artifact evidence, but must not enforce runtime policy or expose `policyInputs` as public payload. |
| `conversation` | Remains route-meaning owner and must not interpret `policyInputs` as route selection. |
| `agent-runtime` | Must not approve permissions, deny permissions, load hooks, call tools, execute extensions, or start lifecycle/A2A behavior from this evidence task alone. |
| `harness-phase-contract / harness-engineering` | Records evidence and gate state only; a later feature slice must validate before product code opens. |

## Current Status

This evidence task is complete. Product code and product runtime code remain closed for this evidence task. The only product change opened through it is [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md), which is bounded to `agent-runtime` runtime preparation package decisions. Public payloads, route behavior, external invocation, and runtime collaboration remain closed.

## Source Evidence Review

Read-only source inspection found a narrow candidate gap, but not yet product-code permission:

| Evidence | Finding |
|---|---|
| `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` | `RuntimePreparationPolicyInputSnapshot.policy` can be `readiness_review_required`, and `RuntimePreparationPolicyInput.skillPackage()` produces that policy input for skill package material. |
| `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` | `DefaultPreparationPackagePolicy.accept()` preserves `policyInputs` on `blocked_by_issue`, `state_not_ready`, `missing_configuration`, and `accepted` decisions, but it does not convert `readiness_review_required` into approval-required, deny, or hard-stop behavior. |
| `core-domain/agent-runtime/domain/runtime-preparation/runtime-package-readiness.ts` | `RuntimePackageReadiness` can carry readiness `conditions`, but package readiness is still decided by blocking issues, preparation state, and configuration presence. |
| `core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts` | `RuntimePreparation.recordReadinessConditions()` records conditions, while `runtimePackageReadiness()` passes conditions through assessment without making policy inputs an enforcement rule. |

This evidence supports a possible future feature target: "approval-required runtime preparation package decision for `readiness_review_required` policy inputs." It does not by itself move P2 to product-code permission.

## Filled Intake Probe

The probe intake `tmp/harness/artifact-component-runtime-policy-enforcement-filled/promotion-intake.json` was created to test whether the current gate would accept a bounded `agent-runtime` feature slice for review-required runtime preparation package decisions.

Validation result:

```text
ok: true
issueCount: 0
decision: open_module_feature_slice
```

Interpretation:

| Result | Meaning |
|---|---|
| Gate moved to bounded `ready_for_intake`. | The filled intake validates only for the review-required runtime preparation package decision. |
| Filled intake is consumed. | [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md) implements the accepted behavior. |
| Product code closes after completion. | Future work must select a different target or stronger scenario with a new filled intake. |

## Validation

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-runtime-policy-enforcement-evidence/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-runtime-policy-enforcement-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-runtime-policy-enforcement-evidence-task.md
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json
```

## Stop Condition

Stop as safe defer if the evidence cannot name one enforcement behavior, runtime preparation artifact, conflict rule, rollback/no-rollback rule, acceptance scenario, and focused validation. Do not reopen completed readiness-condition or structured-policy-input slices as implementation work.
