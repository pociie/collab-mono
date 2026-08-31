# Harness Promotion Evidence Intake Slice

## Purpose

This slice adds the evidence intake template for promoting one remaining harness candidate.

Goal:

```text
Capture the exact evidence needed before a remaining candidate can open product code or product tests.
```

The remaining candidates are not blocked by missing documents alone. They are waiting for a selected target, acceptance scenario, changed artifact, runtime/public impact, and validation scope. This support slice makes that intake explicit so the next loop can collect evidence without inventing feature behavior.

This is report-only support tooling. It does not select a candidate and does not authorize product code.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `harness_promotion_evidence_intake` |
| `ownerModule` | `harness-phase-contract / harness-engineering` |
| `acceptedBaseline` | [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | The remaining promotion decision names targeted questions, but the evidence fields required to turn an answer into a feature or patch packet need one reusable intake shape. |
| `contractChange` | Add and extend this support packet plus `artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py` as the evidence intake template, candidate guidance, validator for the remaining promotion candidates, helper-guided P2 behavior target handoff matrix output for `artifact_component_promotion` `guide` and template commands, and a `validate-listed-drafts` guard that revalidates every intake draft the next-action report still labels as validated. |
| `nonOwnerRules` | Product modules must not treat a partially filled intake as permission to add code, tests, runtime behavior, or public payload changes. |
| `compatibilityPath` | Existing decision and candidate packets remain authoritative; this intake only records the evidence needed to open the next packet. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required only after a selected candidate identifies a scenario needing patch evidence. |
| `validationCommands` | Harness promotion evidence intake tests, intake schema/template/validation commands, `validate-listed-drafts`, harness next action report, packet checker, and harness document link checks. |
| `regressionHandoff` | If the intake selects patch evidence, create or update the relevant patch scenario before product code changes. |

## Classification

| Classification | Decision |
|---|---|
| `support_only` | selected; this is planning evidence intake. |
| `needs_patch_evidence` | selected only when the filled intake chooses a patch/scenario path. |
| `module_feature_slice` | rejected for this slice; no product module artifact is changed. |
| `projection_only` | rejected; no product projection is added. |
| `public_contract_change` | rejected; public payload work must open a gate. |
| `runtime_lifecycle_hardening` | rejected here; A2A/lifecycle work must open a hardening proposal. |

## Evidence Intake Fields

Fill these fields before opening the next module-owned code slice.

Every field in this table is required by the validator. Candidate-specific or conditional details must be recorded inside the existing evidence fields instead of adding ad hoc top-level fields unless the validator and all templates are changed together.

Generated guidance and templates may include helper fields such as `candidateGuidance`, `candidateDecisionChecklist`, `p2BehaviorTargetHandoffs`, `p2BehaviorTargetReadiness`, `behaviorTargetReadiness`, `selectedBehaviorTarget`, `selectedBehaviorTargetHandoff`, and `selectedBehaviorTargetReadiness`. For `artifact_component_promotion`, the `guide` output and helper-guided templates must include P2 behavior target handoff rows copied from [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md) plus readiness rows shared with [Harness Next Action Report Slice](./harness-next-action-report-slice.md), so the operator can choose a target with owner/artifact/flow context and current missing-evidence status. The `candidateDecisionChecklist.alreadyImplemented` list must stay synchronized with the current P2 closed targets: manifest/report-only diagnostics, dynamic workflow/capability continuity, selected-agent grant-boundary CLI/intake summary, selected-agent grant narrowing, count-only driver-facing diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required runtime preparation package decision, and internal gateway artifact-readiness summary. The `candidateDecisionChecklist.mustChooseExactlyOneBehaviorTarget` list must include the safe `keep implemented dynamic workflow/capability continuity` option as well as broader behavior targets, because continuity is a valid target decision even though it must not open product code. Escalation-only choices such as `lifecycle/A2A hardening evidence` and `public payload gate` belong in `candidateGuidance.decisionOptions`, not in `mustChooseExactlyOneBehaviorTarget`, because they route to another gate instead of selecting a P2 module feature target. A helper-guided template may also pass `--behavior-target "<target>"` to copy one selected handoff row and one selected readiness row into `candidateDecisionChecklist.selectedBehaviorTargetHandoff` and `candidateDecisionChecklist.selectedBehaviorTargetReadiness`. Those helper fields are for drafting only. A finalized intake draft must remove them before validation, or use the `template --bare` command to generate a helper-free draft shell.

| Field | Purpose |
|---|---|
| `selectedCandidate` | One of `runtime_phase_requirement_consumption`, `artifact_component_promotion`, `downstream_websocket_parity`, or `a2a_runtime_behavior`. |
| `promotionDecision` | `open_module_feature_slice`, `open_patch_evidence_task`, `open_lifecycle_hardening_proposal`, `support_only`, `ask_user_for_decision`, or `reject_or_defer`. |
| `selectedArchitecturePattern` | Evidence discovery pattern selected for this intake using the TypeScript-compatible pattern vocabulary: `fan_out_fan_in`, `pipeline`, `supervisor`, `hierarchical_delegation`, or `generator_validator`. |
| `architectureRationale` | Why the selected pattern fits the current evidence gap, and why heavier runtime/A2A behavior is accepted, rejected, or deferred. |
| `ownerModule` | The single module that owns the next changed artifact, or `harness-plan-workflow` for another decision packet. |
| `changedArtifact` | Type, read model, port, projection, policy, compatibility input, script, patch scenario, or artifact package to change. |
| `acceptanceScenario` | Concrete prompt-run, route, runtime, artifact, or socket scenario that fails, is missing, or cannot be represented today. |
| `evidenceSearchPlan` | The concrete surfaces to inspect across module source, business flow, runtime policy, artifact/resource evidence, patch/scenario evidence, and validation. |
| `perspectiveFindings` | Findings from at least three discovery perspectives such as `module_owner_reviewer`, `business_flow_reviewer`, `runtime_policy_reviewer`, `artifact_resource_reviewer`, `patch_evidence_reviewer`, `test_scope_reviewer`, and `synthesis_reviewer`. |
| `typescriptHandoffTarget` | The TypeScript module surface that must receive the next feature slice: `conversation`, `chat-gateway`, `agent-runtime`, or explicit `not_applicable_support_only`. |
| `moduleExecutionFlowBinding` | The existing execution flow where the TypeScript artifact will be consumed, such as prompt opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection. |
| `typescriptTestScope` | Focused TypeScript test files or explicit no-test reason tied to the selected changed artifact. |
| `localEvidenceRefs` | Source files, packet docs, tests, scenario captures, or artifact refs inspected before selecting the candidate. |
| `rejectedEvidence` | Evidence that was considered but must not drive implementation. |
| `runtimeImpact` | `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`. |
| `publicSurfaceImpact` | `none`, `diagnostic_only`, or `public_contract_gate_required`. |
| `patchEvidencePlan` | Scenario command, fixture, live capture, or explicit `not_required` decision. |
| `testJustification` | The changed behavior or proven regression that justifies any new test. |
| `validationCommands` | Focused commands that prove the selected changed artifact and document synchronization. |
| `nonOwnerRules` | What adjacent modules and support tooling must not implement. |
| `nextPacket` | Feature slice, patch scenario, hardening proposal, support packet, or targeted user question that follows this intake. |

## Conditional Candidate Evidence

Some decisions need additional candidate-specific evidence, but those details are conditional and should be carried in `evidenceSearchPlan`, `perspectiveFindings`, `moduleExecutionFlowBinding`, `rejectedEvidence`, `nonOwnerRules`, or `nextPacket`.

| Conditional Evidence | Applies When | Where To Record | Required Meaning |
|---|---|---|---|
| `selectedAgentGrantBoundary` | `artifact_component_promotion` selects `tool grant policy` or otherwise mentions tool grants, grant policy, grant source, or grant-source behavior. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, `rejectedEvidence`, and `nonOwnerRules`. | Bind the question to the selected-agent capability/grant path where selected `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources. Dynamic workflow candidate refs and continuity evidence are not enough. |
| `chatGatewayArtifactTargetBoundary` | `artifact_component_promotion` selects `artifact readiness` or `routing-context mediation`. | `changedArtifact`, `moduleExecutionFlowBinding`, `acceptanceScenario`, `evidenceSearchPlan`, `perspectiveFindings`, and `nonOwnerRules`. | For artifact readiness, name the readiness gap, consumer flow, and conflict boundary. For routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail; `conversation` remains the route-meaning owner and public payload changes stay closed. |
| `expectedBehaviorDecisionGate` | `downstream_websocket_parity` uses source-bound shared replay or live-derived replay as patch evidence. | `evidenceSearchPlan`, `perspectiveFindings`, `patchEvidencePlan`, or `nextPacket`. | Preserve the default `defer_product_patch_until_direct_or_repeated_evidence` decision before opening product publication or parity fixes. |
| `directDownstreamParityEvidence` | `downstream_websocket_parity` is considered for CLI capture parity, socket publication parity, or other product parity work. | `evidenceSearchPlan`, `patchEvidencePlan`, `perspectiveFindings`, `localEvidenceRefs`, and `nextPacket`. | Name same scenario identity, direct same-run or repeated-stable CLI/socket evidence, stored comparison classification, `SubmitPromptRequest` preservation, and public socket payload guardrail before product parity work. |
| `runtimePreparationOutputTarget` | `runtime_phase_requirement_consumption` asks which output phase requirement material should affect. | `moduleExecutionFlowBinding`, `evidenceSearchPlan`, `perspectiveFindings`, or `nextPacket`. | Name the exact runtime preparation output, such as dynamic workflow plan, report-only diagnostic summary, or compatibility input, and keep manifest/guardrail/tool/driver/lifecycle changes closed unless separately accepted. |
| `lifecycleControlBoundary` | `a2a_runtime_behavior` asks for lifecycle hardening. | `architectureRationale`, `evidenceSearchPlan`, `perspectiveFindings`, `patchEvidencePlan`, `nonOwnerRules`, or `nextPacket`. | Preserve lifecycle owner/root, budget, aggregation, stop condition, rollback, and tool-boundary controls before proposing runtime hardening. If the selected scenario is plan-loop composition over `docs/plan/harness`, also preserve repeat-stop or unchanged decision-state evidence such as `stopAfterUnchangedDecisionState=3`. |

Do not add these names to the top-level intake field table unless the validator is updated to support optional or candidate-scoped fields. Today, adding them as top-level fields would make every candidate intake require them, including unrelated P1/P3/P4 decisions.

## Candidate Evidence Paths

| Candidate | Minimum Evidence Before Code | Likely Next Packet |
|---|---|---|
| `runtime_phase_requirement_consumption` | Scenario or fixture proving runtime preparation output is insufficient without phase requirement material. | `agent-runtime` feature slice or patch evidence task. |
| `artifact_component_promotion` | Named artifact material and accepted policy for influencing runtime behavior beyond current approved-bundle routing context and artifact override trace. | Patch evidence task first, then `agent-runtime` or `chat-gateway` feature slice only if behavior target evidence is accepted. |
| `downstream_websocket_parity` | Production-like socket capture showing downstream runtime drift compared to CLI-visible behavior. | Patch scenario/regression packet. |
| `a2a_runtime_behavior` | Repeated scenario evidence that local phase execution is insufficient plus accepted lifecycle owner/root, budget, aggregation, stop condition, rollback, and tool boundary controls. | Lifecycle hardening proposal. |

## Priority Start Criteria

Start remaining work in P1 -> P2 -> P3 -> P4 order, but treat priority as an inspection order rather than implementation permission.

| Priority | Candidate | Current Local Triage | Additional Information Needed Before Product Work |
|---|---|---|---|
| P1 | `runtime_phase_requirement_consumption` | Trace projection, handoff preservation, CLI summary, and intake drafting exist; local output-target triage could not select manifest, guardrail, confidence, dynamic workflow, handoff, or driver behavior from code evidence alone. | One runtime output gap, phase material, changed `agent-runtime` artifact, acceptance scenario, runtime impact, and focused TypeScript validation. |
| P2 | `artifact_component_promotion` | `skill_packages` material presence is observable and validates as decision intake evidence. Dynamic workflow/capability continuity, selected-agent grant narrowing, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal gateway artifact-readiness summary are implemented bounded targets. Routing-context mediation, stronger runtime policy beyond review-required package decisions, extension execution, ref-valued diagnostics, lifecycle/A2A, public payload, and any new artifact-readiness scenario remain unselected. Selected `agent.skillRefs` already have a separate runtime `skillLoads` / `skill` grant-source path. | One remaining behavior target or new scenario, owner module, consumer-chain proof, conflict rule, runtime/public impact, acceptance scenario, and focused validation. If the target is tool grant policy, the intake must bind the question to the selected-agent capability/grant path and name approval or denial behavior. If the target is artifact readiness, it must be a new readiness gap beyond the completed internal summary. If the target is runtime preparation behavior, it must name behavior beyond review-required package decisions. |
| P3 | `downstream_websocket_parity` | Live Codex comparison remains `missing_capture_evidence` as direct drift proof because it used independent live run ids; live-evidence-derived shared replay now validates the selected value-free replay script as `patch_owned_drift` under `tmp/harness/p3-live-derived-shared-replay/out` only when its shared replay source signal and `expectedBehaviorDecisionGate` are preserved. Source-bound replay defaults to `defer_product_patch_until_direct_or_repeated_evidence`. | Focused patch scenario/regression packet naming the selected expected behavior, owner, changed artifact, comparison rule, regression handoff, and preserved `SubmitPromptRequest` plus public socket payload guardrails. |
| P4 | `a2a_runtime_behavior` | Local A2A probe produced `runtime_policy_interruption_not_observed`; local hardening-control triage leaves `local_phase_execution` as the only locally proven state. | Repeated local-execution failure plus lifecycle owner/root, role contract, budget, aggregation, stop condition, rollback, tool-boundary, observation, and regression evidence. |

If a higher-priority candidate cannot fill its additional-information column, record the missing fields and move to the next candidate only as evidence capture, patch work, or a targeted user decision. Do not open product behavior from priority alone.

## Candidate Decision Options

The priority order chooses which candidate to inspect first; it does not choose the implementation target by itself. Generated intake templates and candidate guidance must include `candidateGuidance.decisionOptions` so the next operator can choose a concrete option before opening TypeScript work.

| Candidate | Decision Options To Choose Before Code |
|---|---|
| `runtime_phase_requirement_consumption` | `manifest assembly gap`, `guardrail decision gap`, `confidence decision gap`, `dynamic workflow plan gap`, `handoff package gap`, `driver-facing diagnostic gap`, or `keep report-only trace projection`. |
| `artifact_component_promotion` | `keep implemented dynamic workflow/capability continuity`, `planning-decision behavior beyond continuity`, `runtime preparation behavior`, `tool grant policy`, `hook loading boundary`, `driver-facing diagnostics`, `artifact readiness`, `routing-context mediation`, escalation-only `lifecycle/A2A hardening evidence`, escalation-only `public payload gate`, or `keep manifest diagnostic/report-only`. |
| `downstream_websocket_parity` | `honor expectedBehaviorDecisionGate before product patch`, `capture superseding production-like CLI/socket evidence`, `repeat stable live capture`, or `defer patch drift fix`. |
| `a2a_runtime_behavior` | `collect repeated local-execution failure or insufficiency evidence`, `define lifecycle owner/root`, `define budget/aggregation/stop/rollback/tool-boundary controls`, or `keep local_phase_execution`. |

If the selected option still lacks owner, changed TypeScript artifact, handoff target, execution flow binding, acceptance scenario, runtime/public impact, and validation, the correct next packet is a question, evidence task, support packet, or hardening proposal rather than product code. The `lifecycle/A2A hardening evidence` and `public payload gate` options are escalation-only; they route to P4 hardening or public contract decisions and must not open P2 product code.

## Architecture Pattern Intake

The default pattern for unresolved harness promotion is `fan_out_fan_in` because the current problem needs independent owner, business-flow, runtime-policy, artifact/resource, patch-evidence, and validation review before synthesis.

Choose another pattern only when the intake records why local independent review is insufficient.

| Pattern | Use When | Must Still Record |
|---|---|---|
| `fan_out_fan_in` | One candidate needs independent evidence review across several module and policy perspectives. | At least three perspective findings plus synthesis. |
| `pipeline` | Evidence has ordered dependencies and each output becomes the next input. | Handoff order, stop condition, and validation evidence. |
| `supervisor` | Long-running evidence collection needs bounded delegation. | Worker cap, task contracts, aggregation rule, and budget. |
| `hierarchical_delegation` | Multiple ownership boundaries require area leads. | Lead boundaries, escalation rule, and evidence-preserving summaries. |
| `generator_validator` | A generated packet or scenario needs a separate validation pass. | Generator output, validator criteria, and rejection handling. |

If feature evidence is insufficient, fill `evidenceSearchPlan` with the missing searches and `perspectiveFindings` with accepted, rejected, and unresolved findings. If at least three perspectives do not agree on the same changed artifact, choose `ask_user_for_decision`, `open_patch_evidence_task`, or `reject_or_defer` instead of product code.

The validator enforces the executable promotion subset of this rule: `open_module_feature_slice` and `open_lifecycle_hardening_proposal` require at least three non-empty `perspectiveFindings`, at least three distinct non-synthesis reviewer perspectives, and one synthesis finding. Patch evidence, support-only, user-question, and reject/defer decisions may record fewer findings when the decision is explicitly not opening product behavior.

Known reviewer perspective names are:

| Reviewer | Purpose |
|---|---|
| `module_owner_reviewer` | Confirms owner module and changed artifact. |
| `business_flow_reviewer` | Confirms concrete before/after scenario and acceptance behavior. |
| `runtime_policy_reviewer` | Confirms runtime impact and hardening boundary. |
| `artifact_resource_reviewer` | Confirms artifact/resource promotion boundary. |
| `patch_evidence_reviewer` | Confirms patch drift, scenario evidence, or regression handoff. |
| `test_scope_reviewer` | Confirms focused test scope or no-test decision. |
| `synthesis_reviewer` | Confirms the final promotion, patch, hardening, question, or defer decision. |

The validator first checks static candidate/decision compatibility. This table means "structurally possible for this candidate," not "currently allowed by the active gate":

| Candidate | Structurally Compatible Promotion Decisions |
|---|---|
| `runtime_phase_requirement_consumption` | `open_module_feature_slice`, `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` |
| `artifact_component_promotion` | `open_module_feature_slice`, `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` |
| `downstream_websocket_parity` | `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` |
| `a2a_runtime_behavior` | `open_module_feature_slice` only for bounded non-owner count-only `chat-gateway` CLI evidence projection or bounded `agent-runtime` worker execution driver after preflight, `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, `reject_or_defer` |

The validator then narrows those decisions through current-state `Priority Gate Status`. Generated `candidateGuidance.allowedPromotionDecisions` must show this gate-compatible subset, while `possiblePromotionDecision` may still record the eventual promotion class for a later ready gate:

| Gate Status | Allowed Promotion Decisions |
|---|---|
| `evidence_gated` | `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` |
| `patch_evidence_required` | `open_patch_evidence_task`, `ask_user_for_decision`, `reject_or_defer` |
| `lifecycle_hardening_required` | `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, `reject_or_defer` |
| `projection_ready` | `open_module_feature_slice`, `ask_user_for_decision`, `reject_or_defer` |
| `ready_for_intake` | `open_module_feature_slice`, `open_patch_evidence_task`, `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, `reject_or_defer` |

The validator rejects impact or escalation combinations that would bypass gates:

| Decision | Impact Rule |
|---|---|
| `open_module_feature_slice` | `runtimeImpact` must not be `lifecycle_hardening`, and `publicSurfaceImpact` must not be `public_contract_gate_required`. |
| `artifact_component_promotion` + `open_module_feature_slice` | Escalation-only decisions such as `lifecycle/A2A hardening evidence` and `public payload gate` must not open a P2 module feature slice. They must route to P4 hardening or public contract decision packets. |
| `open_lifecycle_hardening_proposal` | `runtimeImpact` must be `lifecycle_hardening`. |

P4 exceptions:

- `a2a_runtime_behavior` may validate as `open_module_feature_slice` for bounded non-owner `chat-gateway` CLI evidence projection only when the filled intake keeps `runtimeImpact = none`, keeps `publicSurfaceImpact = none`, names `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts`, preserves `a2a_reviewer_lifecycle`, and records count-only/raw-detail/public/runtime/tool-boundary guardrails. This exception does not authorize runtime A2A execution.
- `a2a_runtime_behavior` may validate as `open_module_feature_slice` for bounded `agent-runtime` worker execution driver work only after the worker execution preflight intake validates. The filled intake must keep `ownerModule = agent-runtime`, `typescriptHandoffTarget = agent-runtime`, `runtimeImpact = driver_behavior`, `publicSurfaceImpact = none`, name `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts`, preserve `A2AReviewerWorkerExecutionPreflightPolicy` and `preflight_ready_report_only`, record repeated `local_phase_execution` failure and `stopAfterUnchangedDecisionState=3` or equivalent unchanged decision-state evidence, and name exact model/tool/MCP/hook invocation policy, rollback behavior, aggregation behavior, worker budget, public payload closure, grant boundary, and focused validation. This exception authorizes only the selected driver artifact; model/tool/MCP/hook grants, public payload changes, route ownership, raw reviewer detail exposure, and grant widening remain closed unless separately selected.
| `support_only` | `runtimeImpact` and `publicSurfaceImpact` must both be `none`. |

The validator rejects owner/handoff mismatches:

| Decision | Owner Rule |
|---|---|
| `open_module_feature_slice` | `ownerModule` must match `typescriptHandoffTarget` so the next TypeScript artifact has exactly one product owner. |
| `open_lifecycle_hardening_proposal` | `ownerModule` and `typescriptHandoffTarget` must both resolve to `agent-runtime`. |

The validator also protects test and patch-evidence scope:

| Decision | Scope Rule |
|---|---|
| `open_patch_evidence_task` | `patchEvidencePlan` must name a scenario command, fixture, or live capture. |
| `open_module_feature_slice` | `typescriptTestScope` must name focused TypeScript test scope, and `testJustification` must name changed behavior or proven regression. |
| `open_module_feature_slice`, `open_patch_evidence_task`, `open_lifecycle_hardening_proposal` | `localEvidenceRefs` must include a concrete source path, packet doc, test file, scenario ref, or artifact ref, and `validationCommands` must include an executable validation command. |

The validator also rejects P2 artifact promotion drafts that lose the consumer-chain guardrail:

| Candidate | Rule |
|---|---|
| `artifact_component_promotion` with `ask_user_for_decision` or `open_module_feature_slice` | The intake must preserve consumer-chain proof before asking for behavior promotion or opening a feature slice, and it must acknowledge the implemented dynamic workflow/capability continuity slice or identify behavior beyond continuity. |
| `artifact_component_promotion` with a tool-grant target | The intake must bind the decision to the selected-agent capability/grant path. Dynamic workflow candidate refs and continuity evidence are not enough to ask for or open tool grant behavior. |
| `artifact_component_promotion` with `planning-decision behavior` | The intake must name the changed planning decision beyond preserving artifact refs, such as candidate selection, agent selection, workflow node choice, workflow decision, materialization decision, planning policy, planning rejection, rejected option, ranking, or prioritization. |
| `artifact_component_promotion` with `runtime preparation behavior` | The intake must name the runtime preparation artifact, such as runtime preparation input, `PrepareRuntimeExecution`, runtime manifest, runtime assembly, structured policy input, or review-required package decision, plus the advisory-vs-runtime policy decision. |
| `artifact_component_promotion` with `hook loading boundary` | The intake must name assistant hook evidence plus a timing boundary and policy boundary before hook loading can open. |
| `artifact_component_promotion` with `driver-facing diagnostics` | The intake must name the diagnostic field or sink, the driver-facing/internal boundary, and a public payload guardrail such as `publicSurfaceImpact none`, no public payload, or unchanged public contract. |
| `artifact_component_promotion` with `artifact readiness` | The intake must name the readiness gap, the readiness consumer flow such as prompt opening or readiness handoff, and the conflict boundary that prevents artifact readiness from becoming runtime policy or grant behavior. |
| `artifact_component_promotion` with `routing-context mediation` | The intake must name the routing context source, the projection consumer such as route execution handoff or route collaboration, and the route-meaning guardrail that keeps `conversation` as the source of route meaning. |
| `artifact_component_promotion` with `open_module_feature_slice` | The intake must select exactly one behavior target beyond implemented diagnostics/continuity, preserve a conflict rule against team settings, route expectations, or runtime policy, and keep owner/handoff aligned with the selected target. |
| `artifact_component_promotion` with `keep manifest diagnostic/report-only` or `keep implemented dynamic workflow/capability continuity` | The intake must not use `open_module_feature_slice`; keep the decision as evidence-gated, `ask_user_for_decision`, or `reject_or_defer` because no broader product behavior is selected. |
| `artifact_component_promotion` with `open_module_feature_slice` and `tool grant policy` | The intake must name approval or denial behavior in addition to the selected-agent capability/grant path. `runtimeGrantSourceSummary` and `runtime grant source evidence signal` are evidence, not grant approval. |
| `artifact_component_promotion` with a completed P2 target | The intake must name a new target-specific scenario beyond the completed implementation before reopening product code: planning work must be beyond `DynamicWorkflowPlan.skillPackagePlanning`, runtime preparation must be beyond review-required package decisions, driver diagnostics must be beyond the implemented count-only summary, and artifact readiness must be beyond `artifactReadinessSummary`. |

The validator also rejects P1 phase requirement promotion drafts that lose the runtime-output-gap guardrail:

| Candidate | Rule |
|---|---|
| `runtime_phase_requirement_consumption` with `ask_user_for_decision` or `open_module_feature_slice` | The intake must preserve the runtime output gap and bind the gap to runtime preparation or `PrepareRuntimeExecution` before direct phase requirement consumption can be considered. |

The validator also rejects P3 downstream websocket parity drafts that bypass public-contract guardrails:

| Candidate | Rule |
|---|---|
| `downstream_websocket_parity` with `public_contract_gate_required` | The intake must use `reject_or_defer` and route `nextPacket` to a public contract gate before any public socket payload change. |
| `downstream_websocket_parity` with `open_patch_evidence_task` | The intake must keep `publicSurfaceImpact` as `none` and preserve `SubmitPromptRequest` or prompt request shape plus public socket payload guardrails. |
| `downstream_websocket_parity` with direct product parity evidence | The intake must name same scenario identity for CLI/socket comparison, direct same-run or repeated-stable evidence, and the comparison classification before product parity work. |
| `downstream_websocket_parity` with source-bound shared replay | The intake must preserve `expectedBehaviorDecisionGate` and the `defer_product_patch_until_direct_or_repeated_evidence` default before any product publication patch is opened. |

The validator also rejects P4 A2A runtime behavior drafts that lose lifecycle-hardening controls:

| Candidate | Rule |
|---|---|
| `a2a_runtime_behavior` with `ask_user_for_decision` or `open_lifecycle_hardening_proposal` | The intake must preserve lifecycle owner/root, budget, aggregation, stop condition, rollback, and tool boundary or tool grant controls before asking for or opening A2A lifecycle hardening. |
| `a2a_runtime_behavior` with `open_lifecycle_hardening_proposal` | The intake must also preserve repeated local-execution failure or insufficiency evidence before agent-runtime hardening can be proposed; repeated lifecycle review alone is not enough. |

## TypeScript Handoff Requirement

This intake may be generated and validated by Python support tooling, but the tooling is not the implementation surface. A filled intake can authorize feature implementation only when `promotionDecision` is `open_module_feature_slice` and the handoff fields identify a concrete TypeScript component.

| Decision | Required Handoff |
|---|---|
| `open_module_feature_slice` | `typescriptHandoffTarget` must be `conversation`, `chat-gateway`, or `agent-runtime`; `changedArtifact`, `moduleExecutionFlowBinding`, and `typescriptTestScope` must name the TypeScript contract and flow. |
| `open_patch_evidence_task` | `moduleExecutionFlowBinding` may name the suspected flow, but product code waits for scenario evidence. |
| `open_lifecycle_hardening_proposal` | `typescriptHandoffTarget` must be `agent-runtime`, `runtimeImpact` must be `lifecycle_hardening`, and `nextPacket` must describe the hardening proposal before runtime behavior changes. |
| `support_only` | `typescriptHandoffTarget` must be `not_applicable_support_only`; the work stays in docs/scripts/examples and must not add product tests. |
| `ask_user_for_decision` | Handoff fields should record what is unknown and which TypeScript module could own the work after the answer. |
| `reject_or_defer` | Handoff fields should record the deferred module surface or the gate that prevents TypeScript implementation. |

The next feature slice must be written as a TypeScript module-owned packet, not as another standalone Python tool, unless the decision remains `support_only`.

## Changed Artifacts

| Artifact | Change |
|---|---|
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_priority_gate_policy.py` | Provides the shared priority gate candidates, allowed gate statuses, and gate-compatible promotion decisions consumed by the intake validator and next-action report so feature/patch/hardening loops cannot drift apart. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py` | Adds focused unittest coverage for the shared gate decision policy. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_evidence_signal_policy.py` | Provides the shared TypeScript runner evidence-signal vocabulary consumed by the intake validator and next-action report. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py` | Adds focused unittest coverage for the shared runner signal policy. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py` | Prints the intake schema, generates candidate-specific intake JSON templates with embedded `candidateGuidance`, injects P2 behavior target handoff and readiness rows into helper-guided `artifact_component_promotion` guide and template outputs, supports `template artifact_component_promotion --behavior-target "<target>"` to copy one selected handoff row and readiness row into helper output, generates `--bare` finalized draft shells without helper fields, prints candidate-specific or all-candidate current-evidence, missing-evidence, priority gate status, next evidence action, candidate decision options, `possiblePromotionDecision` as the eventual promotion class, gate-compatible `allowedPromotionDecisions` from the current priority gate status, P2 flow-binding guidance for artifact readiness, routing-context mediation, runtime preparation, planning-decision behavior, tool grant policy, hook loading boundary, and driver-facing diagnostics, P3/P4 local triage status, and TypeScript evidence-runner guidance, and validates filled intake JSON against the evidence intake fields, helper-field removal, conditional evidence top-level field rejection, allowed values, candidate/decision compatibility, current priority gate status, impact compatibility, owner/handoff compatibility, patch evidence scope, test scope, evidence refs, validation commands, TypeScript runner evidence-signal preservation in both generated drafts and runner source files, P1 runtime-output-gap preservation in generated intake and P1 runner source, P2 consumer-chain proof preservation in generated intake and P2 runner source, P2 selected-agent capability/grant-path preservation when a tool grant target is mentioned, P2 planning-decision target proof beyond ref continuity, P2 runtime-preparation artifact plus advisory-vs-runtime policy proof, P2 hook-loading assistant-hook/timing/policy boundary proof, P2 exact behavior-target/conflict-rule/owner-alignment/approval-or-denial gates for feature slices, P2 report-only/continuity-only feature-slice rejection, P3 public contract/`SubmitPromptRequest` guardrail preservation in generated intake and P3 runner source, P4 lifecycle/budget/aggregation/stop/rollback/tool-boundary preservation in generated intake and P4 runner source, listed validated draft freshness through `validate-listed-drafts`, and `promotionDecision`/`nextPacket` consistency with markdown or JSON output. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | Adds focused unittest coverage for schema extraction, guided template creation with candidate decision options, P2 behavior target handoff/readiness helper output, single selected P2 behavior target handoff/readiness helper output, helper-free `--bare` template generation, template-helper rejection in finalized drafts, template rejection until evidence fields are filled, candidate current-evidence guidance including P2 selected-agent capability/grant-path evidence and full P2 flow-binding guidance, gate-compatible candidate guidance that does not list `open_module_feature_slice` as allowed while a candidate is `evidence_gated`, P3 `missing_capture_evidence`, shared replay source signal, `expectedBehaviorDecisionGate`, default defer decision boundaries and P4 `local_phase_execution` boundaries, priority gate status, priority-gated promotion decision rejection, `ready_for_intake` feature acceptance, representative P1/P2/P3/P4 runner-style draft acceptance, runner-generated draft rejection when the expected evidence signal is missing, P1 phase requirement draft rejection when runtime output gap or runtime preparation binding is missing, P2 artifact promotion draft rejection when consumer-chain proof or implemented continuity/beyond-continuity guardrails are missing, P2 tool-grant target rejection when selected-agent capability/grant path is missing, P2 planning-decision feature rejection when no changed planning decision is named beyond ref continuity, P2 runtime-preparation feature rejection when runtime preparation artifact plus advisory-vs-runtime policy decision is missing, P2 hook-loading feature rejection when assistant hook evidence plus timing/policy boundary is missing, P2 feature-slice rejection when behavior target, conflict rule, owner alignment, report-only/continuity-only decision, or tool-grant approval/denial behavior is missing, P3 downstream parity draft rejection when public contract impact bypasses the gate, source-bound replay omits `expectedBehaviorDecisionGate`, or patch evidence omits `SubmitPromptRequest`/public socket payload guardrails, P4 A2A draft rejection when lifecycle-hardening controls, repeated local-execution failure evidence, or plan-loop repeat-stop evidence are missing, listed validated draft revalidation and missing listed draft detection, runner source rejection when the required signal is absent, P1 runner source rejection when runtime output gap guardrail is absent, P2 runner source rejection when consumer-chain or dynamic workflow/capability continuity guardrails are absent, P3 runner source rejection when `SubmitPromptRequest` or public socket payload guardrails are absent, P4 runner source rejection when lifecycle/budget/aggregation/stop/rollback/tool-boundary guardrails are absent, evidence runner commands, all-candidate guidance, missing/empty fields, invalid allowed values, invalid next-packet semantics, candidate/decision mismatch, invalid impact combinations, owner/handoff mismatch, patch evidence scope, feature test scope, concrete evidence refs, validation commands, distinct-perspective/synthesis promotion gates, valid intake acceptance, and validation JSON output. |
| `docs/plan/harness/harness-promotion-evidence-intake-slice.md` | Records the intake fields, candidate evidence paths, validation, and guardrails. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not fill runtime ownership or tool selection gaps for artifact, phase, or A2A candidates. |
| `chat-gateway` | Must not turn socket parity evidence into public payload changes without a gate. |
| `agent-runtime` | Must not consume report-only phase/artifact material or execute A2A before selected evidence and gates exist. |
| `harness-phase-contract / harness-engineering` | Must not treat this intake template as a hard gate or product behavior proof. |
| patch/support tooling | Must not add tests unless the intake names changed functionality or proven regression evidence. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Shared priority gate policy focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py` | passed, 2026-07-09 |
| Shared runner evidence signal policy focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py` | passed, 2026-07-09 |
| Promotion evidence intake focused tests pass, including generated draft, P2 guide handoff/readiness rows, and runner source evidence-signal preservation semantics. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-10 |
| Promotion evidence intake schema can be printed for automation. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py schema --plan-dir docs/plan/harness` | passed, 2026-07-09 |
| Promotion evidence intake template can be generated for a remaining candidate with embedded `candidateGuidance`, including candidate decision options; the P2 helper-guided template includes behavior target handoff/readiness rows, keeps `keep implemented dynamic workflow/capability continuity` in `mustChooseExactlyOneBehaviorTarget`, and keeps escalation-only choices in `candidateGuidance.decisionOptions` rather than the behavior-target checklist; the template remains invalid until concrete evidence fields are filled. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template runtime_phase_requirement_consumption --plan-dir docs/plan/harness`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --plan-dir docs/plan/harness` | passed, 2026-07-11 |
| P2 artifact promotion helper-guided template can pin one selected behavior target handoff row and readiness row before the finalized intake is filled. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --behavior-target "tool grant policy" --plan-dir docs/plan/harness` | passed, 2026-07-10 |
| P2 artifact promotion helper-guided template lists all currently implemented P2 targets in `candidateDecisionChecklist.alreadyImplemented`, including selected-agent grant narrowing, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal gateway artifact-readiness summary. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-11 |
| Promotion evidence intake bare template can be generated without helper fields for a finalized draft shell. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --bare --plan-dir docs/plan/harness` | passed, 2026-07-10 |
| Promotion evidence intake validation can emit machine-readable JSON and reject mismatched `promotionDecision`/`nextPacket` combinations, including promotion decisions disallowed by current `Priority Gate Status` and runner-generated drafts that omit their candidate evidence signal. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate filled-intake.json --plan-dir docs/plan/harness --format json` | command shape and semantics verified by focused tests, 2026-07-09 |
| Representative P1/P2/P3/P4 TypeScript runner-style drafts remain accepted by the gate-aware validator when their decision matches current `Priority Gate Status`. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-09 |
| P2 tool-grant target drafts are rejected unless they bind the decision to the selected-agent capability/grant path. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-10 |
| P2 feature-slice drafts are rejected unless they name exactly one behavior target, conflict rule, owner alignment, and approval or denial behavior for tool-grant slices; report-only or continuity-only decisions cannot open module feature slices. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-10 |
| P2 feature-slice drafts are rejected when they reopen a completed target without a new target-specific scenario, such as trying to reopen count-only driver diagnostics without diagnostics beyond the implemented count-only summary. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-11 |
| Promotion evidence intake guidance can describe candidate-specific current evidence, missing evidence, priority gate status, next evidence action, decision options, and TypeScript evidence-runner commands before a filled intake exists. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide a2a_runtime_behavior --plan-dir docs/plan/harness --format json` | command shape and semantics verified by focused tests, 2026-07-09 |
| Promotion evidence intake guidance can compare all remaining candidates, their priority gate status, decision options, and their TypeScript evidence-runner commands in one report-only output. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown` | command shape and semantics verified by focused tests, 2026-07-09 |
| P2 artifact promotion guidance prints behavior target handoff rows with owner, TypeScript artifact, flow binding, missing evidence, and validation direction before product code is selected. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide artifact_component_promotion --plan-dir docs/plan/harness --format markdown` | passed, 2026-07-10 |
| Promotion evidence intake can validate that candidate guidance runner commands point at local TypeScript sources, validate the generated intake output path, confirm the runner source preserves its required evidence signal, confirm the P1 runner source preserves the runtime output gap guardrail, confirm the P2 runner source preserves consumer-chain and dynamic workflow/capability continuity guardrails, confirm the P3 runner source preserves `SubmitPromptRequest` and public socket payload guardrails, and confirm the P4 runner source preserves lifecycle/budget/aggregation/stop/rollback/tool-boundary guardrails. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, 2026-07-09 |
| Next-action report validated draft lists are not stale: every listed ask/defer/evidence intake exists and passes the current validator. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Next action report includes evidence intake fields. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness` | passed, 2026-07-09 |
| Next action report focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | passed, 2026-07-09 |
| Harness packet shape checker passes with no issues or warnings. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `harness-phase-contract / harness-engineering` owns this support packet. | satisfied |
| Contract impact is explicit. | Adds evidence intake template only; no product/runtime contract changes. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent partially filled intake from becoming implementation permission. | satisfied |
| Compatibility path exists. | Existing candidate and decision packets remain authoritative. | satisfied |
| Validation matches scope. | Intake focused test, intake schema/template/guide commands with P2 handoff output, validation command shape, report command, focused report test, packet checker, and link checks passed on 2026-07-10. | satisfied |
| Patch regression need is decided. | The template requires `patchEvidencePlan` before patch-driven product work. | satisfied |
| Current state is synchronized. | README, feature addition plan, and current-state link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, runtime behavior, or hard gate is introduced. | satisfied |

## Next Action

Use this intake when the user selects a remaining candidate or provides scenario evidence.

Print the current intake schema before generating or validating filled intake:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py schema --plan-dir docs/plan/harness
```

Validate candidate guidance runner commands before using them:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
```

Compare all remaining candidates before choosing a target:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown
```

For the current P2 behavior-target decision, first generate the helper-guided template, then generate a helper-free finalized draft shell:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --bare --plan-dir docs/plan/harness
```

Use JSON validation output when another tool or agent consumes the result:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate filled-intake.json --plan-dir docs/plan/harness --format json
```

Do not open product code until the intake has enough evidence to name one owner, one changed artifact, one acceptance scenario, one runtime/public impact, one test justification, and one validation command.
