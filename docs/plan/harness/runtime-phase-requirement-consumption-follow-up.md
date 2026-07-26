# Runtime Phase Requirement Consumption Follow-Up

## Purpose

This follow-up packet executes the `runtime_phase_requirement_consumption` queue item from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Do not make PrepareRuntimeExecution consume report-only phase requirement material until evidence proves the runtime preparation boundary needs it.
```

This packet keeps `AgentRuntimePhaseRequirementSnapshot` as runtime-owned report-only/read-model material. The safe trace-only handoff is now implemented in [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md), CLI patch evidence visibility is implemented in [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md), and trace-present/absent evidence can now generate a promotion-intake draft through [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md). Direct `PrepareRuntimeExecution` consumption for manifest construction, guardrails, driver behavior, lifecycle roots, or hard gates remains rejected until evidence appears.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_consumption` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md) |
| `capabilityGap` | It is not yet proven that runtime preparation must directly consume phase requirement snapshots. |
| `contractChange` | None in this follow-up packet. The accepted trace-only contract change is recorded in [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md), CLI evidence summary projection is recorded in [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md), and evidence-to-intake drafting is recorded in [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md). |
| `nonOwnerRules` | `agent-runtime` owns phase requirement and runtime preparation contracts; `chat-gateway`, `conversation`, and support tooling must not inject phase requirement into runtime execution. |
| `compatibilityPath` | Keep phase requirement material optional and report-only. Existing callers may omit it. Require scenario or fixture evidence before it becomes a runtime behavior input. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Required before code change: scenario or fixture evidence showing `PrepareRuntimeExecution` cannot prepare runtime material without phase requirement input. |
| `validationCommands` | Phase requirement snapshot test, runtime preparation material test, and link check. |
| `regressionHandoff` | If promoted, patch regression must prove runtime preparation consumes the new compatibility input without breaking existing callers. |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; direct consumption is unproven. |
| `projection_only` | selected for current read-model evidence. |
| `module_feature_slice` | selected only for the trace-only handoff in [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md); direct consumption remains rejected. |
| `runtime_lifecycle_hardening` | rejected; report-only material must not become a hard gate here. |
| `public_contract_change` | rejected; no public payload or inbound API change. |

## Current Baseline

| Surface | Owner | Current Evidence | Rule |
|---|---|---|---|
| Phase requirement read model | `agent-runtime` | `projectAgentRuntimePhaseRequirementSnapshot` aggregates role requirements, artifact bindings, configuration resolutions, interruptions, validation refs, and observation categories. | Report-only material can classify `ready`, `review_required`, `interruption_required`, or `blocked`. |
| Runtime preparation input | `agent-runtime` | `RuntimeExecutionPreparationInput` contains route, workspace, model, tool policy, context, handoff, continuation, profile, intent material, and optional report-only `phaseRequirements`. | Optional phase material is for trace visibility only and must not drive runtime behavior. |
| Review escalation | `agent-runtime` | Advisory artifact bindings, findings, interruptions, and rejected configuration can escalate decision status. | Escalation is read-model evidence, not runtime gate behavior. |
| Gateway runtime handoff | `chat-gateway` | Gateway passes runtime material through existing runtime preparation ports. | Gateway must not invent phase requirement consumption to compensate for missing runtime evidence. |
| CLI patch evidence | `chat-gateway` | CLI evidence can summarize emitted `phase_requirement` trace decisions, statuses, sources, and totals. | Evidence visibility must not become runtime preparation input or public payload. |
| Phase requirement promotion intake | `chat-gateway` | CLI evidence can generate `ask_user_for_decision` or `reject_or_defer` drafts for `runtime_phase_requirement_consumption` while preserving observed phase ids, decisions, totals, and missing reasons as the next decision signal. | Intake drafting must not become runtime preparation behavior approval. |

## P1 Priority Inspection

This item is first in the remaining priority order because it is closest to the `agent-runtime` runtime preparation boundary. The first pass starts with evidence inspection, not implementation.

| Anchor | Local Finding | Consequence |
|---|---|---|
| `RuntimeExecutionPreparationInput` | The input already carries route, workspace, context, handoff, continuation, provider/model, runtime knowledge evidence, profile, intent material, and optional report-only phase requirements. | Direct runtime consumption beyond trace projection would be a behavior change and requires scenario evidence. |
| `RuntimeExecutionPreparationRunner` | The runner assembles context, guardrails, manifest, inspection, confidence, dynamic workflow, runtime preparation, and then delegates trace projection. | Phase requirement consumption cannot be slipped into the runner without changing preparation semantics. |
| `RuntimeExecutionPreparationResultMaterial` | The final preparation preserves optional report-only `phaseRequirements` and lets the configured projector produce trace items. | Trace-only visibility is implemented; direct manifest, guardrail, driver, or lifecycle consumption remains gated. |
| `RuntimePreparationTraceKind` | Trace kinds now include `phase_requirement` for report-only phase requirement visibility. | Future work must not reinterpret this trace kind as a public contract or hard gate. |
| `DefaultRuntimePreparationTraceProjector` | The projector records `phaseRequirements` through `PhaseRequirementTraceSection`. | The projection path is implemented without changing non-owner modules. |
| `projectAgentRuntimePhaseRequirementSnapshot` | The read model already computes counts and decisions from role requirements, artifacts, configuration, interruptions, validation refs, observation categories, and findings. | The missing question is not whether the read model exists, but which part must be visible during runtime preparation. |

## Candidate TypeScript Handoff If Evidence Appears

The trace-only handoff below is implemented. Use the remaining guidance only for direct runtime behavior consumption.

| Field | Candidate Value |
|---|---|
| `typescriptHandoffTarget` | Implemented for trace projection in `agent-runtime` and CLI evidence projection in `chat-gateway`; future direct behavior work remains `agent-runtime`. |
| `changedArtifact` | Implemented: `RuntimeExecutionPreparationInput`, `RuntimeExecutionPreparation`, `RuntimePreparationTraceKind`, `RuntimePreparationTrace`, `RuntimePreparationTraceSections`, `DefaultRuntimePreparationTraceProjector`, and CLI `phaseRequirementTraceSummary`. Future direct behavior work must name a separate artifact. |
| `moduleExecutionFlowBinding` | Implemented: `runtime preparation -> traceProjection -> CLI patch evidence summary -> promotion intake draft` for report-only visibility. Future behavior work needs separate compatibility evidence. |
| `runtimeImpact` | Start as `report_only`; escalate to `runtime_preparation` only if current preparation output is insufficient without phase requirement material. |
| `publicSurfaceImpact` | `none` unless downstream gateway/socket payload explicitly needs the trace in a public envelope, which would require a separate public contract gate. |
| `typescriptTestScope` | Implemented: focused `agent-runtime` trace projection and preparation material tests. |

## Additional Information Needed

Before code is opened, capture these details from local scenario evidence or a user-provided acceptance scenario:

| Needed Information | Why It Is Needed |
|---|---|
| Phase requirement material to surface | Trace projection now surfaces decision and counts. Full role/artifact/configuration/interruption details remain in trace detail as report-only material. |
| Current output gap | Trace visibility is addressed. Name a separate exact output gap before changing manifest assembly, guardrail decision, confidence decision, dynamic workflow plan, or handoff package. |
| Runtime behavior level | Decide whether the change remains report-only trace visibility or must alter runtime preparation behavior. |
| Failing or impossible workflow | Provide a prompt-run/runtime scenario that cannot be diagnosed or executed correctly with the current preparation output. |
| Consumer of the new material | Implemented consumer is internal runtime preparation trace. Driver-facing diagnostic, gateway publication, or future module contract still requires a new gate. |
| Testable acceptance | Implemented assertion covers trace item projection and final preparation material preservation. |

## Evidence Required For Promotion

A future code slice may open only if at least one of these is captured:

| Evidence | Promotion Signal |
|---|---|
| CLI/socket scenario shows runtime preparation missing a required phase-owned capability that cannot be represented by current runtime input. | Open compatibility input proposal. |
| Fixture proves phase requirement validation refs must alter runtime preparation trace or manifest assembly. | Add narrow report-to-trace compatibility path. |
| Repeated patch evidence shows report-only phase requirement decisions are needed before runtime execution starts. | Open lifecycle hardening proposal before hard gate behavior. |
| Reviewer explicitly requests public or cross-module contract change. | Run `feature_contract_gate` before implementation. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `chat-gateway` | Must not add phase requirement fields to runtime preparation requests without agent-runtime contract acceptance. |
| `conversation` | Must not construct runtime phase requirement material or runtime preparation packages. |
| patch/support tooling | Must not inject phase requirement into runtime execution solely to satisfy documentation. |
| `agent-runtime` | Must not make report-only requirement decisions block execution without lifecycle hardening. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Phase requirement snapshot remains report-only and classifies review/interruption states. | `npm --prefix core-domain/agent-runtime test -- phase-requirement-snapshot.test.ts` | passed, 2026-07-09 |
| Runtime preparation material, trace, and CLI evidence tests preserve and project report-only phase requirement material. | `npm --prefix core-domain/agent-runtime test -- runtime-preparation-trace.test.ts prepare-runtime-execution-materials.test.ts` and `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Agent-runtime type surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-09 |
| This follow-up document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-consumption-follow-up.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns phase requirement read-model material. | satisfied |
| Contract impact is explicit. | Trace-only optional preparation material is implemented in the dedicated slice; direct runtime behavior remains rejected here. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent gateway/conversation/support injection. | satisfied |
| Compatibility path exists. | Promotion evidence and gate requirements are listed. | satisfied |
| Validation matches scope. | Focused runtime tests and link check passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Required only if future evidence promotes direct consumption. | satisfied |
| Current state is synchronized. | README and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle, A2A behavior, hard gate, or runtime behavior change. | satisfied |

## Next Action

Keep this item in `needs_patch_evidence`.

Use [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md) to convert CLI phase requirement evidence into a validator-ready targeted question or defer decision before opening product code.

Do not open another implementation slice for direct consumption until scenario or fixture evidence proves that phase requirements must affect runtime behavior beyond report-only trace projection.
