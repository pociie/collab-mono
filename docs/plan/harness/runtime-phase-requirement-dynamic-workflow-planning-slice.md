# Runtime Phase Requirement Dynamic Workflow Planning Slice

## Purpose

This slice implements the selected P1 direction as an `agent-runtime` dynamic workflow planning contract.

Goal:

```text
Use phase requirement material as evidence for dynamic workflow architecture selection during runtime preparation.
```

This slice connects optional phase requirement material to dynamic workflow planning output so the plan can explain architecture selection, trade-off, parallelism, aggregation, and guardrails without opening lifecycle or A2A behavior.

The selected P1 output target is `dynamic workflow plan`. Phase requirement material should help runtime preparation choose an appropriate agent architecture pattern and workflow shape for the phase. It must not directly block execution, mutate manifests, widen guardrails, select tools, or introduce runtime A2A behavior.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_dynamic_workflow_planning` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md), [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md) |
| `capabilityGap` | Runtime preparation could expose report-only phase requirement trace material, but dynamic workflow plans could not carry phase-derived architecture selection evidence. |
| `contractChange` | Add optional `phaseRequirements` to `PlanDynamicWorkflowInput`, project phase requirement material into `DynamicWorkflowPlan.architecture`, and preserve architecture selection evidence plus continuation controls in `DynamicWorkflowPlanDraft`. |
| `nonOwnerRules` | `chat-gateway` and `conversation` must not choose architecture patterns, workers, tools, or runtime policies from phase material. Support tooling must not treat this packet as behavior authorization. |
| `compatibilityPath` | Any future TypeScript input must be optional and must preserve existing runtime preparation behavior when phase requirement planning evidence is absent. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | Not required for this planning-output feature; required before phase requirement architecture evidence changes manifest, guardrail, tool grant, driver, lifecycle, or A2A execution behavior. |
| `validationCommands` | Focused `agent-runtime` dynamic workflow planning tests, `agent-runtime` typecheck, and harness document checks. |
| `regressionHandoff` | If a runtime scenario proves a wrong architecture choice, preserve the scenario as patch evidence before broadening behavior. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes a TypeScript planning input/output contract and focused tests. |
| `projection_only` | selected as a bounded planning projection because phase requirement material becomes architecture-selection rationale, not execution control. |
| `needs_patch_evidence` | rejected for this slice; later behavior promotion still needs scenario evidence. |
| `runtime_lifecycle_hardening` | rejected; no A2A execution, lifecycle root, stop condition, rollback, or worker execution is accepted here. |
| `public_contract_change` | rejected; no public socket payload or external contract changes. |
| `support_only` | rejected for the next implementation slice; this packet is planning support, but the next executable feature must be TypeScript-owned. |

## Changed Artifacts

| Artifact | Expected Change |
|---|---|
| `core-domain/agent-runtime/application/ports/inbound/plan-dynamic-workflow.ts` | Adds optional `phaseRequirements` to `PlanDynamicWorkflowInput` as runtime-owned planning evidence. |
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-plan.ts` | Adds `DynamicWorkflowPlan.architecture`, `DynamicWorkflowArchitectureSelection`, trade-off, token budget class, parallelism, aggregation, conflict rule, synthesis owner, workflow generation decision, runtime behavior boundary, and guardrail projection. |
| `core-domain/agent-runtime/application/dynamic-workflow-planning.ts` | Connects `phaseRequirements` through `DefaultDynamicWorkflowPlanDraftInputAssembler` into the plan draft. |
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.test.ts` | Covers architecture selection value behavior and plan draft output preservation. |
| `core-domain/agent-runtime/test/plan-dynamic-workflow-phase-requirement.test.ts` | Covers the application planning projector flow from phase requirement snapshot to `DynamicWorkflowPlan.architecture`. |

## Acceptance Scenario

Acceptance scenario:

```text
Given a phase requirement snapshot with role requirements, artifact bindings, validation refs, and observation/finding material,
when runtime preparation builds dynamic workflow planning material,
then it selects one architecture pattern, records the quality/speed/token trade-off, classifies token budget, caps parallelism, records aggregation and conflict handling, names the synthesis owner, records the workflow generation decision, and emits anti-pattern guardrails without changing public payloads or executing A2A.
```

Current missing workflow output:

```text
Dynamic workflow plans previously had trigger, decision, rationale, nodes, edges, rejected options, and execution policy, but no phase-derived architecture selection output. The plan could not explain that phase requirement material selected `fan_out_fan_in` with `generator_validator`, bounded parallelism, synthesis, and guardrails.
```

## Architecture Selection Evidence Contract

| Field | Required Meaning |
|---|---|
| `phaseRequirementMaterial` | Consumed from optional `PlanDynamicWorkflowInput.phaseRequirements`, especially phase id, primary/nested patterns, decision, role count, artifact count, configuration count, interruption count, validation refs, observation categories, and findings. |
| `selectedArchitecturePattern` | Stored as `DynamicWorkflowPlan.architecture.primaryPattern`. |
| `nestedArchitecturePattern` | Stored as `DynamicWorkflowPlan.architecture.nestedPatterns`. |
| `workflowGenerationDecision` | Stored as `DynamicWorkflowPlan.architecture.workflowGenerationDecision` so selected patterns map to sequential, bounded parallel, generator/validator, delegated, or hierarchical workflow shapes. |
| `qualitySpeedTokenTradeoff` | Stored as `DynamicWorkflowPlan.architecture.qualitySpeedTokenTradeoff`. |
| `tokenBudgetClass` | Stored as `DynamicWorkflowPlan.architecture.tokenBudgetClass` as `low`, `medium`, or `high` based on the selected topology. |
| `parallelismLimit` | Stored as `DynamicWorkflowPlan.architecture.parallelismLimit`, bounded by `DynamicWorkflowSpawnBudget`. |
| `aggregationRule` | Stored as `DynamicWorkflowPlan.architecture.aggregationRule`. |
| `conflictRule` | Stored as `DynamicWorkflowPlan.architecture.conflictRule` so parallel or delegated planning cannot hide disagreement handling. |
| `synthesisOwner` | Stored as `DynamicWorkflowPlan.architecture.synthesisOwner` so the workflow has one owner for final planning acceptance. |
| `antiPatternGuardrails` | Stored as `DynamicWorkflowPlan.architecture.antiPatternGuardrails`. |
| `runtimeBehaviorBoundary` | Stored as `planning_output_only`; no manifest, guardrail, tool grant, lifecycle, or A2A behavior changes. |

## Workflow Construction Guardrail

This slice allows phase requirement material to explain a workflow plan. It does not allow the plan to execute additional agents, grant tools, widen runtime policy, or publish new public payload fields.

Future work that consumes `DynamicWorkflowPlan.architecture` must preserve this sequence:

```text
phase requirement snapshot
  -> architecture selection evidence
  -> bounded planning artifact
  -> focused TypeScript validation
  -> patch/runtime evidence if behavior should change
  -> separate feature or hardening slice
```

Required evidence before broadening the behavior:

| Proposed Broadening | Required Evidence Before Work Starts |
|---|---|
| Manifest or runtime policy change | Scenario showing the current planning-only architecture is insufficient, plus owner, compatibility, rollback, and validation. |
| Confidence decision | Scenario showing existing confidence/fallback/review/approval behavior misses a phase-specific risk, plus changed confidence artifact, before/after decision, compatibility, and focused `agent-runtime` validation. |
| Guardrail decision | Proven safety, ownership, permission, or public contract gap, plus named guardrail artifact, allow/warn/block posture, fail-open/fail-closed rule, priority order, rollback, and regression evidence. |
| Lifecycle behavior | Repeated interruption, resume, cancellation, retry, rollback, or persistence scenario that planning-only output cannot handle, plus lifecycle owner/root, transition contract, observation plan, compatibility, and hardening acceptance. |
| Tool grant or skill/hook loading | Named artifact or capability material, consumer flow, policy owner, conflict rule, and regression evidence. |
| Driver-facing behavior | Concrete runtime scenario, before/after driver contract, failure mode, and focused runtime validation. |
| Parallel runtime execution | Worker cap, token/cost budget, aggregation rule, stop condition, failure handling, rollback, and lifecycle hardening acceptance. |
| A2A communication | Accepted lifecycle hardening gate with budget, routing, aggregation, stop condition, rollback, tool boundary, and regression evidence. |
| Public payload change | Accepted `public_contract_gate`, compatibility path, and socket/CLI regression evidence. |

Pattern-specific execution guardrails:

| Selected Pattern In Plan | Allowed In This Slice | Requires Later Gate |
|---|---|---|
| `pipeline` | Explain ordered workflow planning steps. | Any hard execution gate or manifest mutation. |
| `fan_out_fan_in` | Explain bounded parallel review topology and synthesis. | Runtime worker execution, cost control, lifecycle semantics. |
| `expert_pool` | Explain specialist role selection as planning evidence. | Tool grants, skill loading, or cross-module behavior changes. |
| `generator_validator` | Explain generation plus independent validation as workflow design. | Automated revision loops or driver behavior. |
| `supervisor` | Explain delegated topology only as a planning option. | Runtime delegation, worker lifecycle, stop/rollback handling. |

If future evidence cannot name a concrete changed TypeScript artifact and focused validation command, keep the work as patch evidence, support evidence, or a targeted user decision instead of expanding this slice.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not select runtime architecture patterns, workers, tools, or phase execution policy. |
| `chat-gateway` | Must not infer dynamic workflow planning behavior from CLI evidence, socket payloads, or prompt-run handoff material. |
| `agent-runtime` | Must not turn phase requirement evidence into hard gates, tool grants, A2A execution, or lifecycle behavior in this slice. |
| `harness-phase-contract / harness-engineering` | Must not convert architecture selection vocabulary into hidden runtime policy. |
| patch/support tooling | Must not add product tests until the TypeScript planning artifact changes. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Harness packet shape remains synchronized after adding this packet. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-dynamic-workflow-planning-slice.md` | passed, 2026-07-09 |
| TypeScript behavior is focused on `agent-runtime`. | `npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts plan-dynamic-workflow-phase-requirement.test.ts phase-architecture-pattern-hint.test.ts` | passed, 2026-07-10 |
| TypeScript surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-10 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns runtime preparation and dynamic workflow planning. | satisfied |
| Contract impact is explicit. | Optional dynamic workflow planning evidence and plan architecture projection, including token budget class, conflict rule, synthesis owner, workflow generation decision, and `planning_output_only` runtime boundary; no public payload or lifecycle behavior. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep `conversation`, `chat-gateway`, resources, and support tooling out of architecture selection. | satisfied |
| Compatibility path exists. | `phaseRequirements` is optional and plans omit `architecture` when no phase requirement evidence is supplied. | satisfied |
| Validation matches scope. | Focused tests cover the new planning artifact and absence compatibility. | satisfied |
| Patch regression need is decided. | Scenario evidence is required before implementation completion. | satisfied |
| Current state is synchronized. | Current-state, README, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No hard gate, A2A execution, public contract change, or hidden tool grant is accepted. | satisfied |

## Next Action

Keep this slice bounded to dynamic workflow planning evidence.

The next priority loop may continue to P2 `artifact_component_promotion` because P1 now has the selected TypeScript planning-output feature. Do not broaden P1 into manifest assembly, guardrail changes, tool grants, driver behavior, lifecycle roots, or runtime A2A without a later evidence-backed slice.
