# Runtime Phase Requirement Trace Projection Slice

## Purpose

This slice promotes the safe P1 TypeScript handoff from [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md).

Goal:

```text
Expose report-only phase requirement material in agent-runtime runtime preparation trace without changing runtime execution behavior.
```

`AgentRuntimePhaseRequirementSnapshot` already classifies role, artifact, configuration, interruption, validation, observation, and finding material. Before this slice, runtime preparation trace could show context assembly, handoff, guardrails, inspection, confidence, and dynamic workflow material, but it could not show the phase requirement decision that explained why a phase needed review, interruption, or blocking.

This slice does not make phase requirements block execution. It only preserves optional report-only phase requirement snapshots on `RuntimeExecutionPreparation` and projects them into trace items.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_trace_projection` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | Runtime preparation trace could not represent report-only phase requirement decisions, so a review/interruption phase could not be diagnosed from preparation trace alone. |
| `contractChange` | Add optional `phaseRequirements` report-only material to runtime preparation input/result and add `phase_requirement` trace projection. |
| `nonOwnerRules` | `chat-gateway` and `conversation` must not construct or reinterpret phase requirements; support tooling must not treat this trace as a hard gate. |
| `compatibilityPath` | `phaseRequirements` is optional. Existing runtime preparation callers continue to work and produce no phase requirement trace item when omitted. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Not required for trace-only visibility. Required before phase requirements affect manifest assembly, guardrails, driver behavior, or lifecycle gating. |
| `validationCommands` | Focused agent-runtime trace/material tests plus agent-runtime typecheck and harness document checks. |
| `regressionHandoff` | Future patch evidence must prove direct runtime consumption before this material can influence execution behavior. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes a TypeScript runtime preparation contract and trace projection artifact. |
| `projection_only` | selected; the phase requirement remains report-only diagnostic material. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, stop condition, rollback, or A2A execution is introduced. |
| `public_contract_change` | rejected; no socket or public payload shape changes. |
| `patch_owned_drift` | not selected; the gap is local trace visibility rather than live behavior drift. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `RuntimeExecutionPreparationInput` | Accepts optional `phaseRequirements` as `AgentRuntimePhaseRequirementSnapshot[]`. |
| `RuntimeExecutionPreparation` | Preserves optional report-only phase requirement material for trace projection. |
| `RuntimePreparationTraceKind` and `RuntimePreparationTrace` | Adds `phase_requirement` trace item with decision-based status and count summary. |
| `PhaseRequirementTraceSection` | Records phase requirement trace items through the existing trace section pattern. |
| `DefaultRuntimePreparationTraceProjector` | Projects `input.phaseRequirements ?? []` without changing other runtime preparation sections. |
| Focused tests | Cover trace item projection and preparation result preservation. |

## Acceptance Scenario

Given:

- `agent-runtime` receives a report-only `AgentRuntimePhaseRequirementSnapshot`;
- the snapshot decision is `review_required` because the phase has advisory artifact findings;
- runtime preparation is otherwise valid.

Then:

- final `RuntimeExecutionPreparation` preserves the phase requirement material;
- runtime preparation trace includes a `phase_requirement` item;
- the trace item status is `running` for `review_required` and `interruption_required`, `failed` for `blocked`, and `success` for `ready`;
- the trace summary includes phase id, decision, role count, artifact count, interruption count, and finding count;
- no manifest, guardrail, driver, public socket payload, lifecycle root, or A2A execution behavior changes.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not construct runtime phase requirement material or decide runtime preparation behavior. |
| `chat-gateway` | Must not add phase requirement data to public socket payloads or reinterpret the trace as route meaning. |
| `agent-runtime` | Must not use `phaseRequirements` as a hard gate, manifest mutation source, tool grant source, or driver behavior input without a later evidence-backed slice. |
| `harness-phase-contract / harness-engineering` | Must not convert this trace projection into a hidden runtime policy. |
| patch/support tooling | Must not add product tests beyond changed trace/material behavior unless patch evidence proves runtime drift. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Phase requirement trace item and runtime preparation material preservation pass. | `npm --prefix core-domain/agent-runtime test -- runtime-preparation-trace.test.ts prepare-runtime-execution-materials.test.ts` | passed, 2026-07-09 |
| Agent runtime type surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns runtime preparation and phase requirement read-model material. | satisfied |
| Contract impact is explicit. | Optional report-only preparation material and trace projection only. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules preserve conversation, gateway, support, and runtime boundaries. | satisfied |
| Compatibility path exists. | Optional input keeps existing callers valid. | satisfied |
| Validation matches scope. | Focused trace/material tests and typecheck passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Required only before phase requirements affect runtime behavior. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and follow-up packet link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, manifest mutation, or driver behavior is introduced. | satisfied |

## Next Action

Keep direct `PrepareRuntimeExecution` phase requirement consumption in evidence mode.

The next normal feature candidate should move to `artifact_component_promotion` only if a named artifact material and runtime behavior target are provided. Otherwise, continue with patch evidence or targeted user questions.
