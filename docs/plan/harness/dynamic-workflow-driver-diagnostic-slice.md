# Dynamic Workflow Driver Diagnostic Slice

## Purpose

Add the smallest module-owned diagnostic slice that lets runtime driver evidence show when a dynamic workflow was actually handed to the driver.

This slice is intentionally narrower than the open P2 `skill_packages` behavior-target decision. It does not expose artifact refs, approve tool grants, load hooks, alter runtime policy, or change public socket payloads. It only adds a provider-neutral internal driver trace summary for an already-materialized dynamic workflow.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `dynamic_workflow_driver_diagnostic` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md), [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Runtime preparation can produce `dynamicWorkflow`, but driver session initial events previously did not expose an internal provider-neutral diagnostic that the driver received that materialized workflow. This made it hard to distinguish planning-only evidence from driver handoff evidence without inspecting broader preparation traces. |
| `contractChange` | Add an internal `model_trace` event labeled `dynamic_workflow_diagnostic` from `DefaultRuntimeDriverInitialEventProjector` when `AgentRuntimeDriverExecutionInput.dynamicWorkflow` is present. |
| `nonOwnerRules` | `chat-gateway` must not publish this as a public socket payload. `conversation` must not infer route meaning from it. `harness-phase-contract / harness-engineering` must not treat it as P2 `skill_packages` behavior approval. |
| `compatibilityPath` | The event is emitted only when `dynamicWorkflow` is already present. Existing driver input fields, public contracts, tool projection, model prompts, and execution selection remain unchanged. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `driver_behavior` |
| `patchEvidenceDependency` | None. This is a bounded diagnostic slice with a local acceptance scenario; P2 stronger artifact behavior still requires a separate selected behavior target. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- agent-runtime-driver.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`. |
| `regressionHandoff` | Future P2 `driver-facing diagnostics` for `skill_packages` must open a separate selected-target packet if it needs capability refs or grant/hook/policy diagnostics. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; the changed artifact is an `agent-runtime` TypeScript driver diagnostic projector. |
| `projection_only` | selected; the output is an internal provider-neutral diagnostic event. |
| `needs_patch_evidence` | rejected for this slice; behavior is local and covered by a focused unit test. |
| `public_contract_change` | rejected; no socket payload or public event envelope changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, rollback state, A2A execution, or hard gate is introduced. |
| `support_only` | rejected; product TypeScript behavior changes, but diagnostic-only. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/application/runtime-driver-session.ts` | Emits a `model_trace` event labeled `dynamic_workflow_diagnostic` when `dynamicWorkflow` is present in driver execution input. Detail contains only workflow id/status, node/edge counts, validation status, and finding count. |
| `core-domain/agent-runtime/test/agent-runtime-driver.test.ts` | Covers the diagnostic event and verifies the detail stays count/status based instead of exposing capability refs. |

## Acceptance Scenario

```text
Given runtime preparation has materialized a dynamic workflow,
when the agent runtime driver session projects provider-neutral initial events,
then the driver event stream includes a `model_trace` diagnostic with workflow id, status, node count, edge count, validation status, and finding count,
and it does not expose skill package refs, grant approvals, hook load decisions, policy overrides, lifecycle state, or public socket fields.
```

## Boundary Decision

This slice is not the P2 `skill_packages` behavior target.

| Boundary | Decision |
|---|---|
| Artifact refs | Not exposed. Capability refs remain in preparation planning/capability material, not driver diagnostic detail. |
| Tool grants | Not changed. `runtime_tools_projected` remains the grant/tool diagnostic event. |
| Hook loading | Not changed. Hook dispatch summaries remain the hook diagnostic surface. |
| Runtime policy | Not changed. Guardrail and hook policy decisions remain separate. |
| Public payload | Not changed. Gateway publication needs `public_contract_gate`. |
| Lifecycle/A2A | Not changed. No start/stop/resume/rollback/A2A execution state is introduced. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Driver initial events include the diagnostic only from existing `dynamicWorkflow` input and keep detail summary-based. | `npm --prefix core-domain/agent-runtime test -- agent-runtime-driver.test.ts` | passed, 2026-07-10 |
| Agent-runtime TypeScript surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-10 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `ownerModule = agent-runtime`. | satisfied |
| Changed artifact is named. | `runtime-driver-session.ts` and focused test are named. | satisfied |
| Execution flow is bound. | Runtime driver session initial event projection. | satisfied |
| Runtime/public impact is explicit. | Diagnostic-only driver event; public impact none. | satisfied |
| Non-owner risk is addressed. | Route meaning, gateway publication, artifact behavior promotion, grants, hooks, policy, and lifecycle remain closed. | satisfied |
| Validation matches behavior. | Focused driver test and package typecheck passed. | satisfied |

## Next Action

Keep broader P2 `artifact_component_promotion` behavior gated.

If the project wants `skill_packages` or package-backed refs in driver diagnostics, open a separate selected P2 `driver-facing diagnostics` packet that names the diagnostic sink, exact fields, public boundary, conflict rule, and focused validation.
