# Artifact Skill Package Runtime Preparation Policy Input Slice

## Purpose

This slice implements the user-selected P2 `runtime preparation behavior` scenario beyond the completed advisory readiness conditions.

Goal:

```text
When canonical loop-operation skill package evidence is selected, agent-runtime runtime preparation policy can preserve that package as structured policy input for readiness review, not only as planning output or advisory readiness condition text.
```

This is runtime preparation policy input only. It does not approve permissions, execute extensions, change route meaning, change public payloads, or open lifecycle/A2A execution.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_runtime_preparation_policy_input` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md), [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | Runtime preparation could preserve selected canonical package evidence as advisory readiness `conditions`, but `DefaultPreparationPackagePolicy` could not carry package-derived structured policy input into the package decision snapshot. |
| `contractChange` | Add `RuntimePreparationPolicyInput.skillPackage` and preserve optional `policyInputs` on `PreparationPackageDecisionSnapshot`. |
| `nonOwnerRules` | `chat-gateway` may provide artifact evidence but must not own preparation policy. `conversation` remains route-meaning owner. This slice must not approve permissions, execute extensions, change public payloads, or open lifecycle/A2A behavior. |
| `compatibilityPath` | Existing package decisions keep the same snapshot shape when no policy inputs are provided. Existing `kind`, `accepted`, and `reasons` semantics are preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | `tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json` validated while P2 was temporarily `ready_for_intake`. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix core-domain/agent-runtime run typecheck`, filled intake validation while P2 was ready, packet checker, and link checks. |
| `regressionHandoff` | Future runtime policy enforcement, permission approval/denial, extension execution, route mediation, public payload, lifecycle, or A2A behavior must open a separate target-specific slice. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` package decisions can preserve structured package policy input. |
| `projection_only` | rejected; the changed artifact is runtime preparation policy decision material. |
| `patch_owned_drift` | rejected; no drift is claimed. |
| `public_contract_change` | rejected; no public payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or hard gate is introduced. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts` | Adds `RuntimePreparationPolicyInput`, skill-package policy input snapshots, and optional `policyInputs` preservation on package decisions. |
| `core-domain/agent-runtime/test/runtime-preparation.test.ts` | Adds focused coverage that selected `loop-operation` package evidence becomes structured policy input and remains snapshot-isolated without granting runtime permission. |
| `tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json` | Records the validator-accepted filled P2 intake that opened this stronger runtime-preparation scenario. |

## Boundary

| Boundary | Decision |
|---|---|
| Advisory-vs-runtime policy | `conditions` remain advisory readiness evidence; `policyInputs` are structured package policy decision material. |
| Runtime policy conflict | Runtime policy wins over selected target gate, selected target gate wins over package evidence, team/canonical package wins over personal overlay, and plan wording is not permission. |
| Permission grants | Closed; no approval or denial behavior is selected. |
| Extension execution | Closed; no extension evidence, timing, policy boundary, or rollback is selected. |
| Gateway route context | Closed; `conversation` remains route-meaning owner. |
| Public payload | Closed; no socket or CLI public payload field is added. |
| Lifecycle/A2A | Closed; no lifecycle hardening proposal is opened. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P2 runtime-preparation policy input intake validates while P2 is ready. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Focused runtime-preparation tests pass. | `npm --prefix core-domain/agent-runtime test -- runtime-preparation.test.ts` | passed, 2026-07-11 |
| Agent-runtime typecheck passes. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime`. | satisfied |
| Contract impact is explicit. | Package decisions preserve optional structured policy inputs. | satisfied |
| Non-owner boundaries are preserved. | Permissions, extensions, route meaning, public payload, lifecycle, and A2A remain closed. | satisfied |
| Compatibility path exists. | Decisions without policy inputs omit the optional `policyInputs` field and preserve prior decision semantics. | satisfied |
| Validation matches scope. | Focused tests, typecheck, and filled intake validation passed. | satisfied |

## Next Action

Close this P2 scenario as implemented. Future P2 work must select a different target or a stronger runtime-preparation scenario such as policy enforcement, permission approval/denial, extension execution, route mediation, public payload, lifecycle, or A2A behavior with a separate filled intake.
