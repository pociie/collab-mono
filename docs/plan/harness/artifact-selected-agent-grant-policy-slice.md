# Artifact Selected-Agent Grant Policy Slice

## Purpose

Implement the bounded P2 `tool grant policy` feature slice for `artifact_component_promotion`.

This slice consumes the validated patch evidence at `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` and the feature intake at `tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json`. It changes only `agent-runtime` execution-configuration grant preparation: selected agent skill refs now act as a narrowing boundary for skill grant sources.

It does not change `chat-gateway` public contracts, `conversation` route meaning, assistant hook execution, lifecycle collaboration, A2A behavior, provider tools, MCP execution, or route ownership.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_selected_agent_grant_policy` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | Selected-agent grant-boundary visibility existed as report-only evidence, but `agent-runtime` grant preparation did not explicitly narrow `skill` grant sources to selected agent skill refs. |
| `contractChange` | Add a domain policy that can deny unselected `skill` grant sources before grant preparation and thread selected runtime `skillLoads` names into configuration material. |
| `nonOwnerRules` | `chat-gateway` remains evidence/handoff producer only; `conversation` remains route-meaning owner; public contracts, assistant hook execution, lifecycle collaboration, A2A behavior, provider tools, MCP execution, and route ownership remain closed. |
| `compatibilityPath` | Existing grant preparation behavior is preserved when no selected-agent skill refs are supplied. Non-skill grant sources keep their existing preparation rules, and approval-required selected sources keep approval-required behavior. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- execution-configuration.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`; harness packet/link checks. |
| `regressionHandoff` | Future grant behavior beyond selected-agent skill grant narrowing must open a new target-specific intake with owner, scenario, conflict rule, no-permission-widening proof, and focused validation. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes execution-configuration grant preparation. |
| `needs_patch_evidence` | rejected; the required patch evidence intake was already validated and consumed before implementation. |
| `projection_only` | rejected; the previous CLI summary remains report-only, but this slice changes domain grant preparation. |
| `public_contract_change` | rejected; no public payload or socket contract change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or stop condition is introduced. |
| `support_only` | rejected; this is a TypeScript module-owned feature slice. |

## Feature Addition Source Of Truth

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_selected_agent_grant_policy` |
| `selectedCandidate` | `artifact_component_promotion` |
| `selectedBehaviorTarget` | `tool grant policy` |
| `ownerModule` | `agent-runtime` |
| `typescriptHandoffTarget` | `agent-runtime` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `publicSurfaceImpact` | `none` |
| `validatedPatchEvidence` | `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` |
| `validatedFeatureIntake` | `tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json` validated while P2 was `ready_for_intake` on 2026-07-11. |

## Changed Artifacts

| Artifact | Change | Boundary |
|---|---|---|
| `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts` | Adds `SelectedAgentCapabilityGrantPolicy` and `SelectedAgentGrantPolicyReview`; `DefaultCapabilityGrantPreparation` can now narrow skill grant sources by `selectedAgentSkillRefs`. | Domain-only grant preparation policy. |
| `core-domain/agent-runtime/domain/execution-configuration/configuration-material.ts` | Passes optional `selectedAgentSkillRefs` into grant preparation. | Configuration material remains DTO adaptation and aggregate creation input. |
| `core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts` | Threads selected runtime `skillLoads` names into configuration material as selected-agent skill refs. | Uses runtime assembly selected loads only; dynamic workflow candidate refs are not grant permission. |
| `core-domain/agent-runtime/test/execution-configuration.test.ts` | Adds focused tests for selected skill approval, unselected skill denial, approval-required preservation, and snapshot isolation. | Product test scope is limited to changed grant policy behavior. |

## Acceptance Scenario

When runtime preparation receives selected `agent.skillRefs` and runtime `skillLoads`, only selected skill grant sources may prepare `skill` grants. A skill grant source that is not present in the selected-agent skill refs is denied before grant preparation. Selected sources that require approval preserve approval-required behavior. Candidate dynamic workflow refs, material presence, and `runtimeGrantSourceSummary` remain evidence only and cannot widen permissions.

## Conflict Rule

Team settings, route expectations, runtime policy, and selected-agent scope may narrow grants. Selected skill package refs must not widen permissions by themselves. `chat-gateway` may report the selected-agent grant boundary, but `agent-runtime` owns grant policy meaning.

## Validation Matrix

| Assertion | Command | Result |
|---|---|---|
| Feature intake validated while P2 was open. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Focused agent-runtime grant policy behavior passes. | `npm --prefix core-domain/agent-runtime test -- execution-configuration.test.ts` | passed, 30 tests |
| agent-runtime typecheck passes. | `npm --prefix core-domain/agent-runtime run typecheck` | passed |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns execution-configuration grant preparation. | satisfied |
| Changed artifact is named. | `grant-preparation.ts`, `configuration-material.ts`, and `runtime-preparation-lifecycle.ts` are named. | satisfied |
| Execution flow is bound. | selected `agent.skillRefs` -> runtime `skillLoads` -> `skill` grant sources -> selected-agent grant policy narrowing. | satisfied |
| Runtime/public impact is explicit. | Runtime preparation grant policy only; public impact none. | satisfied |
| Wrong-owner risk is addressed. | `chat-gateway` and `conversation` remain non-owners for grant meaning. | satisfied |
| Validation matches behavior. | Focused agent-runtime test and typecheck pass. | satisfied |

## Post-Completion Gate

After this slice is implemented, P2 returns to `evidence_gated`. Future P2 work must select a different behavior target or a new scenario beyond selected-agent grant policy narrowing. This completed slice does not authorize assistant hook execution, public contracts, lifecycle collaboration, A2A behavior, provider tools, MCP execution, route ownership, or route meaning changes.

## Next Action

Keep P2 closed for selected-agent grant policy narrowing.

Future P2 work must select a different behavior target or a new grant scenario beyond selected-agent skill grant narrowing. Do not reuse material presence, dynamic workflow candidate refs, `runtimeGrantSourceSummary`, or the completed selected-agent policy slice as permission for broader grant escalation.
