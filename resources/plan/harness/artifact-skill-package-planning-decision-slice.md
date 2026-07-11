# Artifact Skill Package Planning Decision Slice

## Purpose

Open one bounded P2 `planning-decision behavior beyond continuity` target for canonical `skill_packages` material.

Goal:

```text
Let canonical loop-architecture skill package evidence influence dynamic workflow planning decisions without granting tools, loading hooks, changing runtime policy, or exposing public payload.
```

This slice is narrower than runtime preparation policy, selected-agent tool grant policy, hook loading boundary, gateway artifact readiness, routing-context mediation, lifecycle, A2A, or public payload changes. It records planning-only skill package evidence on `DynamicWorkflowPlan`.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_planning_decision` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md), [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | `skill_packages` refs were preserved and count-diagnosed, but canonical loop skill packages did not yet affect any dynamic workflow planning decision beyond ref continuity. |
| `contractChange` | Add optional `DynamicWorkflowPlan.skillPackagePlanning` evidence, derived only from canonical `resources/artifacts/loop-architecture/skill/*` refs, with selected skill ids, planning role hints, validation depth, and explicit planning-only permission boundary. |
| `nonOwnerRules` | `chat-gateway` must not change artifact readiness, routing mediation, public payload, or runtime handoff behavior for this slice. `agent-runtime` must not convert this evidence into tool grants, hook loading, runtime preparation policy, lifecycle, A2A, or driver ref exposure. `conversation` remains route-meaning owner. |
| `compatibilityPath` | The new plan field is optional and absent when loop-architecture skill refs are not present. Existing phase architecture planning, workflow nodes, materialization, driver events, and public payloads remain unchanged. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | Existing P2 material/continuity evidence is enough for this fast planning target. Stronger behavior targets still need separate target evidence and owner approval. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts`; `npm --prefix core-domain/agent-runtime test -- plan-dynamic-workflow-phase-requirement.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`; harness packet/link checks. |
| `regressionHandoff` | Future P2 work for runtime preparation policy, selected-agent tool grants, hook loading, artifact readiness, routing-context mediation, lifecycle, A2A, or public payload must open a separate behavior target and must not reuse this planning evidence as permission. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes dynamic workflow planning output. |
| `projection_only` | selected; loop skill refs become planning evidence only. |
| `needs_patch_evidence` | rejected for this fast slice; existing P2 material evidence and focused unit tests bound the change. |
| `public_contract_change` | rejected; no socket/public payload change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or stop condition is introduced. |
| `support_only` | rejected; this is a TypeScript module-owned planning feature slice. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-plan.ts` | Adds `DynamicWorkflowSkillPackagePlanningDecision`, optional `DynamicWorkflowPlan.skillPackagePlanning`, canonical loop-skill matching, clone isolation, planning role hints, and planning-only permission boundary. |
| `core-domain/agent-runtime/application/dynamic-workflow-planning.ts` | Projects `availableAgents` and `primaryAgent` skill refs into planning-only skill package evidence during dynamic workflow plan draft assembly. |
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.test.ts` | Verifies canonical loop-architecture skill refs are promoted into planning evidence and personal `.collab.artifact` skills are ignored. |
| `core-domain/agent-runtime/test/plan-dynamic-workflow-phase-requirement.test.ts` | Verifies dynamic workflow plans carry skill package planning evidence while the phase architecture runtime boundary remains `planning_output_only`. |

## Acceptance Scenario

```text
Given a dynamic workflow planning request has candidate agents with canonical loop-architecture skill package refs,
when agent-runtime projects a DynamicWorkflowPlan,
then the plan includes `skillPackagePlanning` with selected loop skill ids, planning role hints, validation depth, and `planning_only_no_runtime_permission`,
and it does not change tool grants, hook loading, runtime preparation policy enforcement, gateway readiness, routing mediation, lifecycle, A2A, driver ref exposure, or public payload.
```

## Boundary Decision

| Boundary | Decision |
|---|---|
| Canonical loop skills | Only refs matching `resources/artifacts/loop-architecture/skill/loop-operation`, `loop-plan-generation`, `loop-skill-improvement`, or `skill-extraction` are promoted into planning evidence. |
| Personal/team overlays | `.collab.artifact` and non-framework skill refs are ignored by this planning decision unless they also reference the canonical loop-architecture package. |
| Planning decision | `DynamicWorkflowPlan.skillPackagePlanning` records role hints and validation depth beyond continuity/count-only diagnostics. |
| Tool grants | Not changed. `permissionBoundary = planning_only_no_runtime_permission`. |
| Hook loading | Not changed. Hook behavior remains closed until a hook-loading target is separately selected. |
| Runtime preparation policy | Not changed. This is advisory planning evidence, not policy enforcement. |
| Gateway readiness/routing | Not changed. Gateway targets require separate `chat-gateway` owner slices. |
| Lifecycle/A2A/public payload | Not changed. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Domain policy promotes only canonical loop-architecture skill refs into planning evidence. | `npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts` | passed, 2026-07-11 |
| Dynamic workflow projection carries planning-only skill package evidence and preserves phase architecture boundary. | `npm --prefix core-domain/agent-runtime test -- plan-dynamic-workflow-phase-requirement.test.ts` | passed, 2026-07-11 |
| Agent-runtime TypeScript surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-11 |
| Harness packet shape remains synchronized. | `python3 resources/harness/scripts/check_harness_plan_packets.py resources/plan/harness --strict` | passed, 2026-07-11 |
| Harness planning links remain valid. | `python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/harness/artifact-skill-package-planning-decision-slice.md` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns dynamic workflow planning output. | satisfied |
| Changed artifact is named. | Dynamic workflow plan domain and planning application artifacts are named. | satisfied |
| Execution flow is bound. | Candidate skill refs -> dynamic workflow plan draft input -> `DynamicWorkflowPlan.skillPackagePlanning`. | satisfied |
| Runtime/public impact is explicit. | Runtime preparation planning evidence only; public impact none. | satisfied |
| Wrong-owner risk is addressed. | Gateway readiness/routing, conversation route meaning, grants, hooks, runtime policy, lifecycle, A2A, and public payload remain closed. | satisfied |
| Validation matches behavior. | Focused planning tests and module typecheck pass. | satisfied |

## Next Action

Keep P2 stronger behavior targets gated.

This slice closes only `planning-decision behavior beyond continuity` for canonical loop-architecture skill packages. It does not open `runtime preparation behavior`, `tool grant policy`, `hook loading boundary`, `artifact readiness`, `routing-context mediation`, lifecycle, A2A, or public payload changes.
