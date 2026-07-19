# Artifact Skill Package Driver Diagnostic Slice

## Purpose

Open one bounded P2 `driver-facing diagnostics` target for observed `skill_packages` material.

Goal:

```text
Show that approved dynamic workflow capability-card skill package refs reached the runtime driver handoff, without exposing ref values or approving any runtime behavior.
```

This slice is intentionally narrower than tool grants, hook loading, runtime preparation policy, planning-decision behavior, lifecycle, A2A, or public payload changes. It adds only an internal `model_trace` count summary.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_driver_diagnostic` |
| `ownerModule` | `agent-runtime` owns the driver diagnostic; `chat-gateway` owns the runtime text handoff projection. |
| `acceptedBaseline` | [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md), [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | P2 evidence proved `skill_packages` material and dynamic workflow/capability continuity, but the driver-side diagnostic only showed the materialized workflow id/status/count. It did not show whether skill package capability material survived into the driver handoff boundary. |
| `contractChange` | Add optional `dynamicWorkflowCapabilityCards` to `AgentRuntimeDriverExecutionInput`; have `chat-gateway` pass prepared capability cards into runtime text driver input; emit an internal `model_trace` labeled `artifact_skill_package_diagnostic` with count-only skill package summary when a materialized workflow and skill refs are present. |
| `nonOwnerRules` | `chat-gateway` may only preserve the prepared cards into the driver input. It must not approve grants, load hooks, change route meaning, or publish this as a public payload. `agent-runtime` must keep the diagnostic count-only and must not treat it as policy, grant, or hook permission. |
| `compatibilityPath` | The new driver input field is optional. The diagnostic is absent unless both `dynamicWorkflow` and capability-card `skillRefs` are present. Existing driver events, prompts, tool projection, public payloads, and execution behavior remain unchanged. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `driver_behavior` |
| `patchEvidenceDependency` | The active P2 material-present and continuity evidence is enough for this diagnostic target. Stronger behavior still needs a separate selected target. |
| `validationCommands` | `npm --prefix core-domain/agent-runtime test -- agent-runtime-driver.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-text-execution-context.test.ts`; package typechecks; harness packet/link checks. |
| `regressionHandoff` | Future P2 work for `tool grant policy`, `hook loading boundary`, `runtime preparation behavior`, or planning decisions must open a separate behavior target and must not reuse this diagnostic as permission. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; the changed artifacts are TypeScript handoff and driver diagnostic contracts. |
| `projection_only` | selected; this is an internal count-only diagnostic projection. |
| `needs_patch_evidence` | rejected for this slice; the behavior is bounded by existing P2 material/continuity evidence and focused unit tests. |
| `public_contract_change` | rejected; no socket/public payload change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or hard gate is introduced. |
| `support_only` | rejected; product TypeScript diagnostic behavior changes. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `core-domain/agent-runtime/application/ports/outbound/agent-runtime-driver.ts` | Adds optional `dynamicWorkflowCapabilityCards` to `AgentRuntimeDriverExecutionInput`. |
| `core-domain/agent-runtime/application/runtime-driver-session.ts` | Emits count-only `artifact_skill_package_diagnostic` when a driver run has `dynamicWorkflow` plus capability-card `skillRefs`. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts` | Preserves prepared `capabilityCards` in `ManifestPreparationResult`. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts` | Passes prepared capability cards into runtime text driver execution input. |
| `core-domain/agent-runtime/test/agent-runtime-driver.test.ts` | Verifies count-only diagnostic and checks package/name refs are not exposed. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts` | Verifies runtime text driver input preserves prepared capability cards. |

## Acceptance Scenario

```text
Given runtime preparation has a materialized dynamic workflow and approved capability cards that include skill package refs,
when chat-gateway builds the runtime text driver input and agent-runtime projects provider-neutral initial driver events,
then the driver event stream includes an internal `model_trace` labeled `artifact_skill_package_diagnostic`
with capability-card count, skill package ref count, descriptor-path count, selected-ref count, and explicit `not_selected` grant/hook decisions,
and it does not expose skill names, package refs, descriptor paths, tool grants, hook loading, runtime policy changes, lifecycle state, A2A behavior, or public socket fields.
```

## Boundary Decision

| Boundary | Decision |
|---|---|
| Skill package refs | Counted only. Names, package refs, paths, descriptors, and policy overlays are not exposed. |
| Tool grants | Not changed. Diagnostic detail records `toolGrantPolicyDecision = not_selected`. |
| Hook loading | Not changed. Diagnostic detail records `hookLoadingDecision = not_selected`. |
| Runtime policy | Not changed. Guardrail and hook policy decisions remain separate. |
| Public payload | Not changed. Gateway publication still requires `public_contract_gate`. |
| Lifecycle/A2A | Not changed. No start/stop/resume/rollback/A2A state is introduced. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Agent-runtime driver emits count-only skill package diagnostic and does not expose ref values. | `npm --prefix core-domain/agent-runtime test -- agent-runtime-driver.test.ts` | passed, 2026-07-11 |
| Chat-gateway runtime text handoff preserves prepared capability cards into driver input. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-text-execution-context.test.ts` | passed, 2026-07-11 |
| Agent-runtime TypeScript surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-11 |
| Chat-gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-11 |
| Harness planning links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-skill-package-driver-diagnostic-slice.md` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns the driver diagnostic; `chat-gateway` owns the handoff projection. | satisfied |
| Changed artifact is named. | Driver input, driver session, manifest preparation result, runtime text execution context, and focused tests are named. | satisfied |
| Execution flow is bound. | `chat-gateway` runtime text handoff -> `AgentRuntimeDriverExecutionInput` -> `DefaultRuntimeDriverInitialEventProjector`. | satisfied |
| Runtime/public impact is explicit. | Internal driver diagnostic only; public impact none. | satisfied |
| Wrong-owner risk is addressed. | Route meaning, grants, hooks, runtime policy, lifecycle, A2A, and public payload remain closed. | satisfied |
| Validation matches behavior. | Focused driver/gateway handoff tests, module typechecks, packet checker, and link check pass. | satisfied |

## Next Action

Keep P2 stronger behavior targets gated.

This slice closes only the `driver-facing diagnostics` target for count-only visibility. It does not open `tool grant policy`, `hook loading boundary`, `runtime preparation behavior`, `planning-decision behavior beyond continuity`, `artifact readiness`, or `routing-context mediation`.
