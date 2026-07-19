# Artifact Skill Package Runtime Preparation Readiness Condition Slice

## Purpose

This slice implements the selected P2 `runtime preparation behavior` target for observed `skill_packages`.

Goal:

```text
When canonical loop skill package evidence is selected, agent-runtime runtime preparation can record an advisory readiness condition for that package evidence.
```

This is runtime preparation evidence only. It does not approve tools, load hooks, change route meaning, change public payloads, or open lifecycle/A2A execution.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_runtime_preparation_readiness_condition` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md), [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | `skill_packages` evidence was preserved through planning/capability continuity and canonical planning evidence, but `RuntimePackageReadiness` could not carry a selected runtime preparation readiness condition for canonical skill package material. |
| `contractChange` | Extend `RuntimePackageReadiness` snapshots with advisory `conditions`, add `RuntimePreparationReadinessCondition.skillPackage`, and let `RuntimePreparation` record and preserve those conditions through readiness review and snapshots. |
| `nonOwnerRules` | `chat-gateway` may provide artifact evidence but must not own runtime preparation readiness policy. `conversation` remains route-meaning owner. This slice must not grant tools, load hooks, change public payloads, or open lifecycle/A2A behavior. |
| `compatibilityPath` | Existing readiness behavior remains unchanged when no conditions are recorded; existing `reasons` and `canPrepareRuntimePackage` semantics are preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | Not required; the filled P2 intake selects a bounded module feature slice from existing material-present and consumer-chain evidence. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix core-domain/agent-runtime run typecheck`, filled intake validation, packet checker, and link checks. |
| `regressionHandoff` | Future stronger policy behavior must open a separate slice; this slice only preserves advisory readiness condition evidence. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` runtime preparation readiness snapshots gain advisory condition evidence. |
| `projection_only` | rejected; the changed artifact is runtime preparation domain readiness, not only projection. |
| `patch_owned_drift` | rejected; no drift is claimed. |
| `public_contract_change` | rejected; no public payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or hard gate is introduced. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/domain/runtime-preparation/runtime-package-readiness.ts` | Adds readiness condition snapshots and the skill-package condition value object; readiness snapshots now preserve `conditions`. |
| `core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts` | Lets `RuntimePreparation` record readiness conditions, persist them in snapshots, and pass them into package readiness review. |
| `core-domain/agent-runtime/test/runtime-preparation.test.ts` | Adds focused coverage for selected `loop-operation` skill package readiness conditions and updates readiness snapshots for empty conditions. |
| `tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json` | Records the validator-accepted filled P2 intake that opened this slice. |

## Boundary

| Boundary | Decision |
|---|---|
| Advisory-vs-runtime policy | The selected condition is runtime preparation evidence. It can explain readiness but cannot approve execution permissions. |
| Runtime policy conflict | Runtime policy wins over selected target gate, selected target gate wins over package evidence, team/canonical package wins over personal overlay, and plan wording is not permission. |
| Tool grants | Closed; no approval or denial behavior is selected. |
| Hook loading | Closed; no hook evidence, timing, policy boundary, or rollback is selected. |
| Gateway route context | Closed; `conversation` remains route-meaning owner. |
| Public payload | Closed; no socket or CLI public payload field is added. |
| Lifecycle/A2A | Closed; no lifecycle hardening proposal is opened. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P2 runtime-preparation intake validates. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed while P2 was temporarily `ready_for_intake`, 2026-07-11. After completion, the live board returns P2 to `evidence_gated`, so re-validating the same `open_module_feature_slice` intake is expected to reject. |
| Focused runtime-preparation tests pass. | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts` | passed, 2026-07-11 |
| Agent-runtime typecheck passes. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime`. | satisfied |
| Contract impact is explicit. | Runtime preparation readiness snapshots gain advisory conditions. | satisfied |
| Non-owner boundaries are preserved. | Grants, hooks, route meaning, public payload, lifecycle, and A2A remain closed. | satisfied |
| Compatibility path exists. | Existing behavior emits empty `conditions` and preserves prior readiness decisions. | satisfied |
| Validation matches scope. | Focused tests, typecheck, and filled intake validation passed. | satisfied |

## Next Action

Close this P2 target as implemented. Future P2 work must select a different target or a stronger runtime-preparation scenario, such as a policy-changing readiness condition, with a separate filled intake.
