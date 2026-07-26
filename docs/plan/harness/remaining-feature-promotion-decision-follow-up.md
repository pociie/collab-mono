# Remaining Feature Promotion Decision Follow-Up

## Purpose

This follow-up packet executes the `select_remaining_feature_promotion_target` work item from the Harness Loop Phase Module Current State.

Goal:

```text
Decide whether any remaining harness candidate has enough local evidence to open the next module-owned feature slice.
```

The current queue must not drift back into boundary-only tests or speculative runtime fields. This packet records the local evidence review for the remaining candidates after `structured_route_workflow_expectation_refresh` and `harness_plan_packet_shape_checker` were implemented. A later source inspection opened [Runtime Phase Requirement Handoff Preservation Slice](./runtime-phase-requirement-handoff-preservation-slice.md) as report-only gateway compatibility work; direct runtime behavior promotion remains evidence-gated.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `select_remaining_feature_promotion_target` |
| `ownerModule` | `harness-plan-workflow` |
| `acceptedBaseline` | [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md), [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md) |
| `capabilityGap` | The remaining direct behavior candidates do not yet name enough local evidence for behavior promotion. |
| `contractChange` | Add this follow-up decision packet only; subsequent P1 handoff preservation is recorded in its own module-owned slice. |
| `nonOwnerRules` | Product modules must not add runtime preparation fields, artifact runtime behavior, websocket payload changes, or A2A execution to satisfy an unresolved planning decision. |
| `compatibilityPath` | Existing accepted packets remain valid. Future code work must open a new responsibility packet after owner, changed artifact, scenario, impact, and validation are named. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before code for runtime phase requirement promotion, artifact runtime promotion, downstream websocket parity regression, or A2A hardening. |
| `validationCommands` | Harness packet checker and harness document link checks. |
| `regressionHandoff` | Not applicable until a concrete remaining candidate is selected. |

## Classification

| Classification | Decision |
|---|---|
| `support_only` | selected; this packet records the decision workflow and targeted missing evidence. |
| `needs_patch_evidence` | selected for runtime phase requirement promotion, artifact runtime promotion, downstream websocket parity, and A2A hardening. |
| `module_feature_slice` | rejected for this packet; no product module changed artifact is selected. |
| `projection_only` | rejected for this packet; no new read-only projection is added. |
| `public_contract_change` | rejected; no socket payload or external contract change is requested. |
| `runtime_lifecycle_hardening` | rejected for normal feature flow; A2A remains hardening-only. |

## Local Evidence Review

| Candidate | Local Evidence Inspected | Decision |
|---|---|---|
| `runtime_phase_requirement_consumption` | `RuntimeExecutionPreparationInput`, `RuntimeExecutionPreparationRunner`, `RuntimeExecutionPreparationResultMaterial`, `RuntimePreparationTraceKind`, `DefaultRuntimePreparationTraceProjector`, `runtimeExecutionPreparationInput`, `projectAgentRuntimePhaseRequirementSnapshot`, `PlanDynamicWorkflowInput`, `DynamicWorkflowPlan.architecture`, and driver initial event projection show runtime preparation already has context, handoff, guardrail, confidence, dynamic workflow, capability manifest, trace material, phase-derived architecture planning evidence, and internal materialized-workflow driver handoff diagnostics. `AgentRuntimePhaseRequirementSnapshot` remains report-only material outside the accepted planning projection. | P1 trace-only handoff implemented in [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md), gateway handoff preservation implemented in [Runtime Phase Requirement Handoff Preservation Slice](./runtime-phase-requirement-handoff-preservation-slice.md), CLI evidence visibility implemented in [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md), trace-present/absent intake drafting implemented in [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md), trace-present decision classification implemented in [Runtime Phase Requirement Output Gap Decision Classifier Slice](./runtime-phase-requirement-output-gap-decision-classifier-slice.md), dynamic workflow architecture planning evidence implemented in [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md), and materialized dynamic workflow driver handoff visibility implemented in [Dynamic Workflow Driver Diagnostic Slice](./dynamic-workflow-driver-diagnostic-slice.md). The architecture output now also carries token budget class, conflict rule, synthesis owner, workflow generation decision, and `planning_output_only` runtime boundary. Driver diagnostic detail is id/status/count based only. Direct consumption still needs runtime output gap evidence before manifest, guardrail, tool grant, capability-ref driver diagnostics, lifecycle, or hard gate behavior changes. |
| `artifact_component_promotion` | `PromptRunRuntimeArtifactReadiness` reads approved bundles and approval pins; `PromptRunRuntimeArtifactSettlement` overlays approved bundles into team settings; `PromptRunRoutingContextProjection` consumes approved artifact entries and MCP servers for routing context; `FileRuntimeArtifactReader` also collects skill packages, assistant hooks, and policies; artifact integration snapshots remain report-only. Continuation inspection also found that selected `agent.skillRefs` can already flow through runtime capability load planning into `skillLoads` and `skill` grant sources, while dynamic workflow `agentCandidates` remain planning/capability material. | P2 policy manifest diagnostic implemented in [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md), CLI evidence visibility implemented in [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md), material-present/absent intake drafting implemented in [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), material-present decision classification implemented in [Artifact Behavior Target Decision Classifier Slice](./artifact-behavior-target-decision-classifier-slice.md), `skill_packages` dynamic workflow/capability continuity implemented in [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), selected-agent grant boundary CLI summary implemented in [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md), count-only driver-facing diagnostics implemented in [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md), canonical loop-skill planning decision evidence implemented in [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md), and internal gateway artifact-readiness summary implemented in [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md). Broader behavior promotion still needs one accepted remaining behavior target or new scenario, owner, scenario, conflict rule, and impact decision; grant/policy behavior must target the selected-agent capability/grant path, not candidate continuity. |
| `downstream_websocket_parity` | `Websocket Parity Slice` records socket and CLI ingress sharing `SubmitPrompt`; `ChatGateway.handleSendChatPrompt` and `runChatPromptCli` both call `SubmitPrompt.send(client, request)`; CLI evidence captures route/runtime/context/tool summaries outside the request. [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md) adds the TypeScript comparison rule, stored evidence record comparison, and CLI envelope summary. [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md) adds the socket capture method. [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) adds the stored evidence comparison runner, validator-ready `promotionIntakeDraft` output, and shared replay evidence writer. [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md) fixes the selected replay as the focused scenario packet, and [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md) separates raw `patch_owned_drift` from `decisionClassification = source_bound_replay_decision_required`. A later same-identity Codex CLI/socket pair validates as `no_drift`, and paired plan-doc / narrow workspace-readable plan-context captures validate as `no_drift`. Downstream socket runtime parity remains patch-owned evidence until direct/repeated evidence proves non-`no_drift` or an explicit public contract gate chooses behavior beyond classifier acceptance. | P3 inspection, classifier acceptance, and no-drift defers are completed. Do not open feature code. A value-free live-evidence-derived shared replay validates as raw `patch_owned_drift`, but its decision classification plus direct no-drift evidence keep product code closed until direct/repeated evidence proves non-`no_drift` or an explicit gate chooses otherwise. Isolated prompt-run checks must make `--file` refs workspace-readable before model behavior is judged. |
| `a2a_runtime_behavior` | `projectAgentRuntimeCollaborationPolicySnapshot` projects report-only A2A eligibility/rejection; incomplete A2A falls back to `local_phase_execution`; gateway interruption projection can surface `agent_runtime` policy interruptions without executing A2A. CLI evidence visibility for emitted policy/interruption material is implemented in [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md), ask/defer intake drafting is implemented in [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md), and lifecycle hardening decision classification is implemented in [A2A Lifecycle Hardening Decision Classifier Slice](./a2a-lifecycle-hardening-decision-classifier-slice.md). | P4 inspection, evidence projection, hardening-intake drafting, and decision classification completed. Do not open runtime behavior. Need hardening proposal plus repeated local-execution failure or insufficiency evidence before runtime A2A behavior. |

## Evidence Triangulation

| Perspective | Current Finding | Implementation Signal |
|---|---|---|
| `module_owner_reviewer` | P1 named and implemented trace-only `agent-runtime` artifacts plus a `chat-gateway` handoff preservation artifact. Direct P1 behavior and P2-P4 candidates still need selected artifacts. | partial |
| `business_flow_reviewer` | No concrete remaining scenario is captured that fails today and passes after a named change. | insufficient |
| `runtime_policy_reviewer` | Remaining runtime-impact candidates require evidence before moving beyond report-only or hardening. | insufficient |
| `artifact_resource_reviewer` | Artifact resources remain advisory unless a named material is promoted through policy. | insufficient |
| `patch_evidence_reviewer` | Downstream parity and phase consumption need scenario evidence before feature model changes. | insufficient |
| `test_scope_reviewer` | No new product test is justified because no changed functionality is selected. | insufficient |
| `synthesis_reviewer` | Local evidence met the rule for P1 report-only trace projection and handoff preservation. Remaining behavior work still needs targeted evidence or user decision. | ask targeted user questions for remaining candidates |

## Local Probe Outcomes

Priority execution has now run local unavailable-environment probes through the TypeScript evidence runners. These probes verify that the decision gates reject weak evidence; they are not product behavior evidence.

| Priority | Probe | Runner Result | Decision Meaning |
|---|---|---|---|
| P1 `runtime_phase_requirement_consumption` | `p1_output_gap_environment_probe`; `phase-output-gap` trace-present fixture | Earlier unavailable-environment evidence produced `phaseRequirementTraceSummary.observedCount = 0` and validates as `reject_or_defer` with `decisionClassification = phase_requirement_evidence_absent`; later local trace-present fixture observed `capturedEvidence.phaseRequirementTraceSummary.observedCount = 1` and validates as `ask_user_for_decision` with `decisionClassification = runtime_output_gap_decision_required`. | Phase requirement trace presence is now proven enough to ask the targeted runtime output gap question, but the classifier prevents trace presence from becoming behavior approval. Direct `agent-runtime` behavior remains closed until output gap, phase material, acceptance scenario, runtime impact, and validation are named. |
| P2 `artifact_component_promotion` | `p2_skill_packages_environment_probe`; `artifact-consumer-chain` material-present probe | Earlier unavailable-environment evidence produced `runtimeManifestSummary_missing` and `reject_or_defer`; later local consumer-chain evidence observed `capturedEvidence.runtimeManifestSummary.artifactAssetSummary.skillPackageRefCount = 1` and validates as `ask_user_for_decision`. CLI evidence now also emits `capturedEvidence.runtimeGrantSourceSummary`, and the P2 intake runner preserves a `runtime grant source evidence signal` when present. | `skill_packages` material presence and selected-agent grant-boundary evidence were enough to ask the targeted behavior question. The count-only `driver-facing diagnostics` target is now implemented by [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md). Other artifact behavior remains closed until behavior target, owner, execution flow, consumer-chain proof, conflict rule, impact, and validation are named. If the target is grant/policy behavior, it must bind to selected `agent.skillRefs` -> runtime `skillLoads`/`skill` grant sources, not to dynamic workflow candidate ref continuity. |
| P3 `downstream_websocket_parity` | `p3_failure_parity_smoke`; `p3_live_codex_minimal_response`; `p3_shared_replay_coordination_drift`; `shared-replay-from-live-p3-codex`; paired plan-doc route/runtime captures in [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md) | Failure smoke validates as `missing_capture_evidence`; live Codex same-scenario CLI/socket comparison validates as `missing_capture_evidence` because the count-only differences came from two independent live run ids; deterministic shared replay validates the replay/intake path as `patch_owned_drift`; live-evidence-derived shared replay validates the observed value-free replay script as raw `patch_owned_drift` with `decisionClassification = source_bound_replay_decision_required`; paired direct plan-doc captures validate as `no_drift`. The paired harness-readiness route/runtime run records a model `request_context` stop from broad context budget, and the narrower P3 plan-context file-ref run validates as `no_drift` after copying the selected plan into the isolated workspace. | The compare/intake path works and a meaningful replay has been selected. Classifier acceptance plus direct no-drift evidence is the current safe P3 result; no product drift fix is open. Keep P3 in classifier/evidence mode before product code, runtime behavior, prompt request shape, or public payload changes. Future model-behavior checks should narrow the attached mission/context and ensure `--file` refs exist under the isolated workspace rather than changing transport code. |
| P4 `a2a_runtime_behavior` | `p4_a2a_environment_probe` | `runtime_policy_interruption_not_observed`; generated intake validates as `reject_or_defer` and should carry `decisionClassification = policy_evidence_absent` after classifier regeneration. | A2A lifecycle hardening cannot open without runtime policy evidence, repeated local-execution failure or insufficiency, lifecycle controls, and tool-boundary proof. |

Use these probe outcomes as stop conditions for repeated local smoke work. The next valid evidence must be a real selected scenario, production-like provider/model/workspace capture, or user-provided behavior target that fills the missing fields below.

## Validated Ask-Decision Drafts

The current P2 handoff has a validator-accepted `ask_user_for_decision` draft. This draft does not authorize product code, but it is the concrete decision record the next loop should continue from instead of recreating broad templates.

| Priority | Intake Draft | Validated Decision | Current Meaning |
|---|---|---|---|
| P2 | `tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json` | `ask_user_for_decision`; `decisionClassification = behavior_target_decision_required` | Historical validator-accepted draft for the P2 behavior-target question. It selected `artifact readiness`, which is now implemented and closed; it must not remain a current ask without a different target or new scenario. |

## Consumed Ask-Decision Drafts

These drafts are validator-accepted historical decision records. They must not appear as current `validatedAskDecisionDrafts` in the next-action report.

| Priority | Intake Draft | Consumed By | Current Meaning |
|---|---|---|---|
| P2 | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` | [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md) | `skill_packages` material presence, selected-agent grant-boundary evidence, and completed continuity/planning/diagnostic/runtime-preparation/readiness behavior are preserved as supporting evidence for the completed P2 behavior-target decision. Do not treat this material-present draft as a second active ask-decision. |
| P2 | `tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json` | [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md) and [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md) | The behavior-target decision selected `artifact readiness`, the filled readiness intake was implemented and closed, and this ask draft is now historical completion evidence. Reopen P2 only with a different target or new scenario. |
| P1 | `tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json` | [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md) and [Dynamic Workflow Driver Diagnostic Slice](./dynamic-workflow-driver-diagnostic-slice.md) | P1 dynamic workflow planning and internal materialized-workflow driver diagnostic evidence are implemented; reopen P1 only with a different runtime output gap scenario beyond trace visibility, `DynamicWorkflowPlan.architecture`, and current driver diagnostic visibility. |
| P4 | `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` | [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md) and [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md) | The non-owner `chat-gateway` count-only CLI evidence summary decision is implemented and closed; reopen only with a new filled intake and target-specific P4 evidence. |

Validation commands:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-consumer-chain/promotion-intake.json --plan-dir docs/plan/harness --format json
```

These commands returned `ok: true` on 2026-07-10 or later revalidation on 2026-07-11. The P2 material-present and behavior-target ask drafts plus the P1 and P4 consumed drafts are recorded above only for historical/supporting continuity. The next loop must not treat any of them as active asks; continue only with a different P2 target/new scenario, a new P1 runtime output gap, a concrete P3 parity scenario, or target-specific P4 lifecycle hardening evidence. Do not generate another support-only intake unless new scenario evidence changes one of these draft decisions.

Completed exception: [Chat Gateway Business Framework Plan Evidence Task](./chat-gateway-business-framework-plan-evidence-task.md) has already verified whether `resources/plan/chat-gateway/` and other non-harness plan documents map to actual `apps/components/generic-sub-domain/chat-gateway/` business logic. It produced the bounded [Chat Gateway Route Workflow Trace Publisher Boundary Slice](./chat-gateway-route-workflow-trace-publisher-boundary-slice.md), then found no additional product-code gap for the inspected plan claims. Do not run this broad support/evidence pass again before feature selection unless a new non-harness plan claim names a concrete source-boundary gap, patch scenario, or targeted question.

## Repeated Loop Stop Rule

The current follow-up has already completed the broad local evidence review for P1-P4. The next loop must not repeat that review unless a new evidence signal changes the decision state.

Treat the following as already established:

| Candidate | Established State | Do Not Repeat |
|---|---|---|
| P1 `runtime_phase_requirement_consumption` | `DynamicWorkflowPlan.architecture` / `planning_output_only` is implemented, and `dynamic_workflow_diagnostic` now covers internal materialized-workflow driver handoff visibility. | Do not re-run generic trace, handoff, CLI, classifier, architecture planning, or dynamic workflow driver diagnostic discovery. |
| P2 `artifact_component_promotion` | `skill_packages` material is observed, planning/capability continuity is implemented, selected-agent grant-boundary visibility and selected-agent grant narrowing are implemented, count-only driver-facing diagnostics are implemented, canonical loop-skill planning decision evidence is implemented, advisory runtime preparation readiness condition evidence is implemented, structured runtime preparation policy input is implemented, review-required package decisions are implemented, and the internal gateway artifact-readiness summary is implemented. | Do not re-prove material presence, candidate continuity, grant-source visibility, selected-agent grant narrowing, count-only driver diagnostic handoff, planning-decision behavior, advisory/structured/review-required runtime preparation behavior, or the completed `artifactReadinessSummary` handoff. |
| P3 `downstream_websocket_parity` | Source-bound replay and classifier acceptance preserve patch evidence only. | Do not treat the same replay as direct product parity. |
| P4 `a2a_runtime_behavior` | Policy evidence intakes classify absence/presence but do not open runtime behavior. | Do not repeat A2A eligibility review without repeated local-execution failure or insufficiency. |

For any future P2 reopen, the next loop must choose one of these exits:

| Exit | Required Condition |
|---|---|
| `accepted_safe_defer` | Use `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` when the project keeps implemented dynamic workflow/capability continuity only. |
| `validated_existing_draft` | Use completed slice records as evidence only: count-only driver diagnostics, canonical loop-skill planning, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal gateway artifact-readiness summary, and selected-agent grant policy narrowing are already implemented. |
| `asked_targeted_question` | Ask which single P2 behavior target should be selected when a stronger behavior is desired. |
| `opened_patch_evidence_task` | Open one evidence task only when the selected target has a concrete missing evidence source. |
| `opened_module_feature_slice` | Open code only after one owner, changed TypeScript artifact, execution flow, acceptance scenario, runtime/public impact, conflict rule, and focused validation are named. |
| `rejected_repeated_no_progress` | Stop when the same active gate, same target question, same readiness statuses, and same defer draft remain unchanged. |

## Current Loop Result

The current decision-state fingerprint from [Harness Next Action Report Slice](./harness-next-action-report-slice.md) may change when the planning documents are edited, but the semantic repeat-stop state is unchanged when `productCodeAllowed = false`, `repeatStopRecommendation.recommendedResult = validated_existing_draft`, and `currentLoopResult = accepted_safe_defer` still point at `tmp/harness/artifact-component-continuity-defer/promotion-intake.json`.

Do not update this packet just to copy a new fingerprint value from the report. Update it only when the decision state changes semantically: a new behavior target is selected, a new evidence delta is captured, a changed TypeScript artifact is named, a patch scenario is opened, or a targeted user/project answer changes the gate.

Current accepted result:

| Field | Value |
|---|---|
| `loopResult` | `accepted_safe_defer` |
| `candidate` | P2 `artifact_component_promotion` |
| `safeDeferDraft` | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` |
| `validatedDecision` | `reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity` |
| `validation` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-continuity-defer/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true` on 2026-07-11. |
| `productCodeAllowed` | `false` for stronger behavior targets; later packets selected and implemented count-only `driver-facing diagnostics`, canonical loop-skill `planning-decision behavior beyond continuity`, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal gateway `artifact readiness`, and selected-agent `tool grant policy` narrowing as bounded feature slices. |
| `decisionMeaning` | Keep `skill_packages` at implemented dynamic workflow/capability continuity, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness condition evidence, structured runtime preparation policy input, review-required package decisions, internal gateway artifact-readiness summary, and selected-agent grant policy narrowing for completed behavior targets. Routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook execution, ref-valued diagnostics, lifecycle, A2A, and public payload behavior remain closed. |
| `nextReopenCondition` | Reopen P2 only when a later packet selects exactly one additional behavior target or new scenario with owner, changed TypeScript artifact, execution flow, acceptance scenario, runtime/public impact, conflict rule, and focused validation. |

### Repeated No-Progress Diagnosis

If this P2 loop is repeated three times after the current accepted result, record the following correction instead of doing another artifact-readiness or `skill_packages` audit:

| Field | Value |
|---|---|
| `wrongProblem` | Treating completed bounded P2 slices as if they were still open implementation targets. |
| `rootCause` | Completed slice records, evidence tasks, decision follow-ups, and report output used overlapping wording, so the loop kept reconciling documents instead of selecting a new target/scenario or stopping. |
| `planCorrection` | Keep the live board as the only queue owner, keep completed slices as evidence records, and require a new filled intake before reopening `chat-gateway` or `agent-runtime` product code. |
| `nextAllowedMove` | Ask the single P2 target/scenario question, accept safe defer, explicitly select P3/P4 evidence, or open a module-owned feature slice only after the validator accepts a new filled intake. |

This result is not permission to skip future project decisions. It only closes the current repeated P2 loop so the next harness work does not re-prove `skill_packages` material presence, dynamic workflow/capability continuity, selected-agent grant-boundary visibility and grant narrowing, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, or the internal artifact-readiness summary.

Continuation validation on 2026-07-11 also revalidated the now-consumed P2 ask-decision draft:

| Intake Draft | Validated Decision | Validation |
|---|---|---|
| `tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json` | `ask_user_for_decision`; `decisionClassification = behavior_target_decision_required` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-behavior-target-decision/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |

Operational consequence: the next loop must not open product code from this unchanged fingerprint. It must either accept the recorded safe defer as the current state, ask the single P2 behavior-target question, or proceed to a lower-priority P3/P4 evidence lane only when a concrete scenario is selected.

### Runtime Preparation Target Audit

Use this audit when the next proposed work says that `skill_packages` with `loop-operation` should make runtime preparation record a readiness condition.

| Proposed Work | Current Classification | Required Next Move |
|---|---|---|
| Runtime preparation records an advisory readiness condition for canonical `loop-operation` package evidence. | Already implemented by [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md). | Do not reopen product code or write another filled intake for the same condition. |
| Runtime preparation preserves canonical `loop-operation` package evidence as structured policy input beyond advisory condition text. | Already implemented by [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md). | Do not reopen product code or rerun the old `tmp/harness/artifact-component-runtime-preparation-filled/promotion-intake.json` as if it were still active. |
| Runtime preparation should enforce policy, approve or deny permission, create a hard readiness gate, execute extensions, or change rollback/lifecycle behavior. | The review-required runtime preparation package decision is implemented by [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md). Stronger behavior beyond that selected decision is not currently selected. | Reopen only with a new target-specific filled intake that names behavior beyond the review-required package decision, `agent-runtime` artifact, conflict rule, acceptance scenario, and focused validation. |

This audit prevents the phrase "runtime preparation behavior" from collapsing completed advisory evidence, completed structured policy input, and future hard runtime policy behavior into one loop. If those cases are mixed, the correct result is `wrongProblem = reopened_completed_runtime_preparation_target`, then update the plan or choose a stronger scenario instead of editing `agent-runtime`.

## Validated Defer Decision Drafts

These drafts record safe non-promotion decisions that keep product code closed. Use them when the current evidence supports a report-only or continuity-only result, not as approval to skip a required user/project decision for broader behavior.

| Priority | Intake Draft | Validated Decision | Current Meaning |
|---|---|---|---|
| P2 | `tmp/harness/artifact-component-continuity-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = keep implemented dynamic workflow/capability continuity` | The current evidence supports keeping unselected `skill_packages` behavior at implemented dynamic workflow/capability continuity plus count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness condition evidence, structured runtime preparation policy input, review-required package decisions, internal gateway artifact-readiness summary, and selected-agent grant policy narrowing. Routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook execution, ref-valued diagnostics, lifecycle, A2A, and public payload behavior remain closed until a later targeted decision selects exactly one target or new scenario. |
| P2 | `tmp/harness/artifact-component-routing-context-mediation-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = routing-context mediation` | Focused routing-context evidence found no concrete gateway projection gap for the current `skill_packages` scenario. `PromptRunRoutingContextProjection` already exposes artifact-bundle-derived route consultation capabilities, structured route readiness returns through `conversation`, and route execution handoff consumes conversation-owned route workflow expectation. Product code remains closed until a later scenario proves one named missing gateway projection consumer field. |
| P2 | `tmp/harness/artifact-component-hook-loading-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = hook loading boundary` | Current material-present evidence selects `skill_packages`, not `assistant_hooks`; the local hook counts remain zero, and no assistant hook ref, load timing, default decision, policy boundary, rollback, or focused validation is selected. Product code remains closed until a later hook-specific intake supplies actual assistant hook evidence and names the `agent-runtime` hook-loading policy artifact and validation. |
| P2 | `tmp/harness/artifact-component-runtime-policy-enforcement-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = stronger runtime policy behavior beyond review-required package decision` | Advisory conditions, structured `PreparationPackageDecision.policyInputs`, and review-required package decisions are implemented for canonical loop-operation evidence, but no stronger deny, hard-stop, extension execution, lifecycle, A2A, public payload, broader permission behavior, or focused validation is selected. Product code remains closed until a later `agent-runtime` intake names one concrete stronger behavior and validation. |
| P2 | `tmp/harness/artifact-component-ref-valued-driver-diagnostics-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = ref-valued driver-facing diagnostics` | Count-only internal `artifact_skill_package_diagnostic` is implemented, but no ref-valued diagnostic field, diagnostic sink, public payload guardrail, raw ref exposure rule, grant/hook/policy diagnostic behavior, or focused validation is selected. Product code remains closed until a later diagnostics intake names one concrete internal/public diagnostic boundary and validation. |
| P2 | `tmp/harness/artifact-component-stronger-grant-behavior-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = stronger grant behavior beyond selected-agent narrowing` | Selected-agent skill grant narrowing is implemented, but no broader grant approval, denial, escalation, provider-tool grant, MCP grant, hook grant, public grant reporting, no-permission-widening proof, or focused validation is selected. Product code remains closed until a later `agent-runtime` grant intake names one concrete grant decision and validation. |
| P2 | `tmp/harness/artifact-component-new-readiness-scenario-safe-defer/promotion-intake.json` | `reject_or_defer`; `behaviorTarget = new artifact-readiness scenario beyond summary` | Internal `artifactReadinessSummary` and route collaboration preservation are implemented, but no new readiness gap, consumer flow, conflict boundary, changed `chat-gateway` artifact, acceptance scenario, or focused validation is selected. Product code remains closed until a later readiness intake names one concrete gap and consumer. |
| P3 | `tmp/harness/downstream-websocket-parity/current-safe-defer/promotion-intake.json` | `reject_or_defer`; `decisionClassification = no_drift / missing_capture_evidence / source_bound_replay_decision_required aggregation` | Current P3 evidence is sufficient to close product parity work: direct paired same-execution and production-like same-identity comparisons are `no_drift`, independent plan-document captures remain `missing_capture_evidence`, the paired harness-readiness route/runtime capture, narrower workspace-readable P3 plan-context capture, and artifact-readiness/P3 continuation capture validate as `no_drift`, and source-bound replay remains classifier-only with `defer_product_patch_until_direct_or_repeated_evidence`. Reopen only with direct same-run or repeated-stable non-`no_drift` evidence, or an explicit public contract gate. |
| P4 | `tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json` | `reject_or_defer`; bounded local worker execution driver plus report-only synthesis trace/CLI summary safe defer | The bounded local driver, report-only synthesis policy, internal synthesis trace projection, and count-only CLI synthesis evidence summary are the current P4 implementation. Worker-budget stop behavior is `validated_existing_budget_stop`, and rollback stop behavior is `validated_existing_rollback_stop`. Stronger model/tool/MCP/hook invocation, public payloads, socket projection, route ownership, raw reviewer detail exposure, grant approval/denial, worker-budget behavior beyond the validated stop behavior, rollback behavior beyond the validated stop behavior, or distributed runtime execution remain closed until a new filled intake selects exactly one stronger target and focused validation. |

Validation commands:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-continuity-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
```

## Validated Evidence Drafts

No lower-priority evidence draft is currently active. P2 runtime-policy enforcement evidence, P3 source-bound/missing-capture records, and P4 lifecycle/hardening records are historical evidence consumed by completed slices or current safe-defer drafts, not active evidence tasks. Use the historical notes below as continuity points for later evidence discovery, not as approval to change runtime behavior.

| Priority | Intake Draft | Validated Decision | Current Meaning |
|---|---|---|---|

Historical P4 evidence note: `tmp/harness/a2a-policy-absent/promotion-intake.json`, `tmp/harness/a2a-policy-present/promotion-intake.json`, `tmp/harness/a2a/20260711-145000-p4-a2a-live-codex-policy-evidence/out/promotion-intake.json`, `tmp/harness/a2a-loop-composition-hardening/promotion-intake.json`, `tmp/harness/a2a-loop-composition-implementation-slice/promotion-intake.json`, `tmp/harness/a2a-loop-composition-read-model-use-case/promotion-intake.json`, `tmp/harness/a2a-loop-composition-trace-projection/promotion-intake.json`, `tmp/harness/a2a-reviewer-runtime-execution-hardening/promotion-intake.json`, `tmp/harness/a2a-reviewer-worker-scheduler-hardening/promotion-intake.json`, `tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json`, `tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json`, `tmp/harness/a2a-bounded-driver-safe-defer/promotion-intake.json`, `tmp/harness/a2a-reviewer-worker-synthesis-hardening/promotion-intake.json`, `tmp/harness/a2a-bounded-synthesis-safe-defer/promotion-intake.json`, `tmp/harness/a2a-reviewer-worker-synthesis-trace-projection/promotion-intake.json`, `tmp/harness/a2a-bounded-synthesis-trace-safe-defer/promotion-intake.json`, and `tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json` are consumed by `tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json`. They should not remain current P4 evidence tasks unless a new stronger A2A target is selected.

Historical P2 evidence note: `tmp/harness/artifact-component-routing-context-mediation-evidence/promotion-intake.json` validated as `open_patch_evidence_task` and was consumed by the safe-defer intake above. It should not remain a current evidence draft unless a new route projection scenario is selected.

Historical P2 runtime policy note: `tmp/harness/artifact-component-runtime-policy-enforcement-evidence/promotion-intake.json` validated as `open_patch_evidence_task` through [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md) and was consumed by [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md). `tmp/harness/artifact-component-runtime-policy-enforcement-filled/promotion-intake.json` validated as `open_module_feature_slice` while P2 was temporarily `ready_for_intake`. They should not remain current evidence drafts unless a stronger runtime preparation policy scenario is selected.

Historical P3 evidence note: `tmp/harness/p3-shared-replay/out/promotion-intake.json`, `tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace-repeat-1/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-paired-plan-doc-harness-readiness-route-runtime/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-paired-narrow-plan-context/out/promotion-intake.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-paired-narrow-plan-context-file-ref/out/promotion-intake.json`, and `tmp/harness/downstream-websocket-parity/20260711-p3-paired-harness-artifact-readiness-continuation/out/promotion-intake.json` are consumed by `tmp/harness/downstream-websocket-parity/current-safe-defer/promotion-intake.json`. They should not remain current P3 evidence tasks unless a new direct/repeated non-`no_drift` scenario or public contract gate is selected.

Validation commands:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/downstream-websocket-parity/current-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-policy-absent/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-policy-present/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-implementation-slice/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-read-model-use-case/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-trace-projection/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-runtime-execution-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts evaluate-a2a-reviewer-lifecycle-use-case.test.ts
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-preflight-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-execution-preflight-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
```

### P1 Implemented Direction: Dynamic Workflow Plan

The current P1 output target is implemented as `dynamic workflow plan` planning evidence in [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md).

This means phase requirement material can become evidence for runtime preparation workflow planning, especially architecture-pattern selection and workflow generation. It does not mean phase requirements may directly block execution, mutate manifests, widen guardrails, select tools, or execute A2A.

The implemented TypeScript contract is:

| Implemented Field | Implemented Meaning |
|---|---|
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `PlanDynamicWorkflowInput.phaseRequirements`, `DynamicWorkflowPlan.architecture`, `DynamicWorkflowArchitectureSelection`, and `DefaultDynamicWorkflowPlanDraftInputAssembler`. |
| `moduleExecutionFlowBinding` | Dynamic workflow planning inside runtime preparation. |
| `acceptanceScenario` | A phase requirement with reviewer/synthesizer roles, advisory artifact findings, validation refs, and observation categories projects `fan_out_fan_in` plus `generator_validator` into `DynamicWorkflowPlan.architecture`. |
| `phaseRequirementMaterial` | Phase id, primary/nested patterns, decision, role count, artifact count, configuration count, interruption count, validation refs, observation categories, and findings. |
| `selectedArchitecturePattern` | Stored in `DynamicWorkflowPlan.architecture.primaryPattern`. |
| `qualitySpeedTokenTradeoff` | Stored in `DynamicWorkflowPlan.architecture.qualitySpeedTokenTradeoff`. |
| `tokenBudgetClass` | Stored in `DynamicWorkflowPlan.architecture.tokenBudgetClass`. |
| `parallelismLimit` | Stored in `DynamicWorkflowPlan.architecture.parallelismLimit`, bounded by `DynamicWorkflowSpawnBudget`. |
| `aggregationRule` | Stored in `DynamicWorkflowPlan.architecture.aggregationRule`. |
| `conflictRule` | Stored in `DynamicWorkflowPlan.architecture.conflictRule`. |
| `synthesisOwner` | Stored in `DynamicWorkflowPlan.architecture.synthesisOwner`. |
| `workflowGenerationDecision` | Stored in `DynamicWorkflowPlan.architecture.workflowGenerationDecision`. |
| `runtimeBehaviorBoundary` | Stored in `DynamicWorkflowPlan.architecture.runtimeBehaviorBoundary` as `planning_output_only`. |
| `antiPatternGuardrails` | Stored in `DynamicWorkflowPlan.architecture.antiPatternGuardrails`. |
| `typescriptTestScope` | `dynamic-workflow-planning-policy.test.ts`, `plan-dynamic-workflow-phase-requirement.test.ts`, and `phase-architecture-pattern-hint.test.ts`. |

### P1 Strong Runtime Targets: Documented, Not Selected

The remaining P1 strong runtime targets are now documented as separate promotion or hardening paths, not as continuations of the implemented planning slice.

| Target | Current Decision | Required Before Work |
|---|---|---|
| `confidence decision` | Closed unless a phase-specific confidence, fallback, review, approval, or interruption scenario is named. | Changed `agent-runtime` confidence/readiness artifact, before/after decision, compatibility, and focused validation. |
| `guardrail decision` | Closed unless a proven safety, ownership, permission, or public contract gap exists. | Named guardrail artifact, allow/warn/block posture, fail-open/fail-closed rule, policy priority, rollback, and regression evidence. |
| `lifecycle behavior` | Hardening-only. | Lifecycle owner/root, transition contract, rollback, observation plan, compatibility, and repeated lifecycle scenario evidence. |
| `A2A behavior` | Hardening-only and later than local execution evidence. | Repeated local-execution failure or insufficiency, role contracts, budget, worker cap, aggregation, stop condition, rollback, tool-boundary proof, and regression handoff. |

Current consequence: keep P1 at `DynamicWorkflowPlan.architecture` / `planning_output_only` unless a new scenario selects one target above with owner, changed artifact, runtime impact, rollback or compatibility, and validation. The next default continuation is P2 behavior-target evidence.

## Priority Execution Order

Use this order when selecting the next candidate. The order balances harness engineering importance, TypeScript handoff clarity, evidence cost, public/runtime risk, and lifecycle hardening risk.

| Priority | Candidate | Work Type | Why This Order | Required Before Work |
|---|---|---|---|---|
| P1 | `runtime_phase_requirement_consumption` | Trace-only, gateway handoff preservation, CLI evidence, intake drafting, decision classification, dynamic workflow planning evidence, and dynamic workflow driver diagnostic TypeScript slices implemented; broader direct consumption still evidence-gated | This is closest to core runtime preparation and phase requirement collaboration. The safe report-only handoff, `decisionClassification = runtime_output_gap_decision_required`, `DynamicWorkflowPlan.architecture` planning output, and internal materialized-workflow driver diagnostic now exist. | New evidence is required before phase requirements affect manifest, guardrail, tool grant, capability-ref driver diagnostics, lifecycle, or hard gate behavior. |
| P2 | `artifact_component_promotion` | Policy diagnostic, CLI evidence projection, intake drafting, material-present decision classification, `skill_packages` dynamic workflow/capability continuity, selected-agent grant-boundary CLI summary, selected-agent grant policy narrowing, count-only driver diagnostics, canonical loop-skill planning decision, advisory runtime preparation readiness condition, structured runtime preparation policy input, review-required package decisions, and internal gateway artifact-readiness summary TypeScript slices implemented; broader material-present evidence still asks for any additional behavior target or new scenario | Artifact promotion can influence runtime readiness, but material presence, grant-boundary visibility, selected-agent grant narrowing, count-only diagnostics, planning-only evidence, advisory readiness conditions, structured policy input, review-required package decisions, and the completed internal readiness summary must not silently turn resource vocabulary into broader runtime behavior. Selected-agent skill refs already have a runtime load/grant-source path, and that path is now narrowed for skill grants; any stronger grant change must be an explicit new policy decision. | A behavior target decision is required before `skill_packages` affects hook loading boundary, stronger runtime policy beyond review-required package decisions, routing-context mediation, ref-valued diagnostics, lifecycle, A2A, public payload, stronger grant behavior beyond selected-agent narrowing, or any artifact-readiness behavior beyond the implemented internal summary. |
| P3 | `downstream_websocket_parity` | Patch evidence before feature work; source-bound classifier acceptance implemented | This may be user-visible, but current evidence is source-bound replay triage, not direct product-code permission. | Direct same-run evidence, repeated-stable evidence, or explicit public contract gate before CLI capture parity, socket publication parity, or public payload changes. |
| P4 | `a2a_runtime_behavior` | Lifecycle hardening only; CLI policy evidence projection, hardening-intake drafting, and decision classification implemented | This has the highest execution and lifecycle risk. It must remain last unless repeated scenario evidence proves local phase execution failed or is insufficient and lifecycle controls are accepted. The implemented CLI summary, intake runner, and classifier only improve hardening-decision evidence. | Hardening proposal with repeated local-execution failure or insufficiency, lifecycle, budget, aggregation, stop condition, rollback, tool boundary, cost, and regression evidence. |

If a higher-priority item cannot answer its required-before-work column, do not skip into code. Record the missing information, then either ask the targeted question or move to the next priority as evidence capture only.

### P1 Start Result

The priority sequence has started with `runtime_phase_requirement_consumption`.

Current result:

| Finding | Decision |
|---|---|
| `agent-runtime` owns both the phase requirement read model and runtime preparation trace projection. | Keep the next possible TypeScript handoff inside `agent-runtime`. |
| Runtime preparation input now accepts optional report-only `phaseRequirements`, and gateway handoff preserves caller-provided runtime-owned snapshots. | This is allowed only for trace projection and evidence capture, not runtime behavior. |
| Trace projection now has a `phase_requirement` section, and CLI evidence summarizes emitted phase requirement trace decisions and totals. | P1 trace visibility and handoff preservation are implemented as report-only material. |
| CLI phase requirement diagnostics can now be converted into `runtime_phase_requirement_consumption` promotion-intake drafts for trace-present or trace-absent evidence. | Use [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md) before asking broad direct-consumption questions, but do not treat trace presence as behavior approval. |
| Trace-present intake now carries `decisionClassification = runtime_output_gap_decision_required`; trace-absent intake carries `decisionClassification = phase_requirement_evidence_absent`. | Use [Runtime Phase Requirement Output Gap Decision Classifier Slice](./runtime-phase-requirement-output-gap-decision-classifier-slice.md) as the stop/go classifier before any P1 direct-consumption work. |
| Phase requirement read model already computes decision and counts from report-only material. | The remaining gap is whether any runtime behavior must consume it beyond trace projection. |
| Local trace-present fixture produced `phaseRequirementTraceSummary.observedCount = 1` and a validator-accepted `ask_user_for_decision` intake. | Do not repeat generic P1 trace discovery. Next P1 work must choose one runtime output gap target, phase material, runtime impact, and validation. |
| Local output-target triage in [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md) checked manifest assembly, guardrail decision, confidence decision, dynamic workflow plan, handoff package, and driver-facing diagnostic targets. | The selected `dynamic workflow plan` target is implemented as `DynamicWorkflowPlan.architecture`; other P1 output targets remain evidence-gated. |

Information still needed before any broader P1 implementation:

| Information | Required Answer |
|---|---|
| Runtime output gap | Trace projection and dynamic workflow planning evidence are addressed. Which remaining output is insufficient: manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle, or A2A behavior? |
| Phase material | Trace detail preserves the report-only snapshot and dynamic workflow planning can consume phase requirement counts/patterns. Which material must affect any broader behavior? |
| Acceptance scenario | Which prompt-run/runtime scenario fails or cannot be diagnosed without the phase requirement material? |
| Runtime impact | Should the next slice remain `report_only` trace projection, or must it affect `runtime_preparation` behavior? |
| Test scope | What focused `agent-runtime` behavior assertion beyond trace projection should fail before the change and pass after it? |

Current P1 fallback rule: do not reopen P1 for trace visibility, dynamic workflow planning evidence, or internal materialized-workflow driver handoff diagnostics. Continue to P2 unless a new P1 scenario selects a different runtime output target plus scenario, changed artifact, impact, and validation. Do not spend another loop re-proving trace presence or re-inspecting the same runtime preparation source files.

### P2 Start Result

The priority sequence has also inspected `artifact_component_promotion` after P1 stayed in evidence mode.

Current result:

| Finding | Decision |
|---|---|
| Approved artifact `entries` already influence prompt-run routing context. | Do not re-promote entries unless a concrete routing gap is shown. |
| Approved artifact MCP servers already contribute runtime-artifact tool capability descriptors. | Do not change tool grants without an accepted runtime policy boundary. |
| Policy snapshots are collected on approved artifact agents, projected as runtime manifest diagnostic key presence, and summarized in CLI patch evidence. | Keep policy enforcement, selected-agent tool grant policy, hook loading boundary, and ref-valued diagnostics in evidence mode. Count-only driver diagnostics are implemented separately. |
| CLI artifact diagnostics can now be converted into `artifact_component_promotion` promotion-intake drafts for selected material presence or absence. | Use [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md) before asking broad artifact-promotion questions, but do not treat material presence as behavior approval. |
| `skill_packages` is now the named local material candidate, and a material-present intake validates as `ask_user_for_decision` with `decisionClassification = behavior_target_decision_required` after classifier regeneration. | The bounded dynamic workflow/capability continuity target is implemented; do not reopen generic material discovery. |
| `chat-gateway` forwards the full claimed agent into runtime manifest preparation, and its `dynamicWorkflowAgentCandidates` projection now preserves `skillRefs`, `mcpRefs`, and `assistantHookRefs`; `agent-runtime` dynamic workflow candidates and capability cards model those refs as optional planning material. Selected `agent.skillRefs` separately flow through runtime capability load planning into `skillLoads` and `skill` grant sources, and selected-agent grant policy now narrows skill grant preparation to those selected refs. Runtime text handoff now also preserves prepared capability cards into driver input for count-only diagnostics, canonical loop skill refs project into `DynamicWorkflowPlan.skillPackagePlanning`, runtime preparation readiness can preserve selected package evidence as advisory `conditions`, runtime preparation policy can preserve canonical `loop-operation` evidence as structured `policyInputs`, review-required policy inputs produce review-required package decisions, and gateway runtime material readiness now reports the completed internal `artifactReadinessSummary`. | Treat candidate projection, selected-agent grant narrowing, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal artifact-readiness summary as completed bounded behavior, not broader behavior approval. A future P2 slice may only broaden behavior after scenario evidence selects stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook loading boundary, routing-context mediation, ref-valued diagnostics, lifecycle, A2A, public payload, or a new artifact-readiness scenario beyond the implemented summary. Grant/policy changes beyond narrowing must target the selected-agent capability/grant path. |
| `chat-gateway` CLI evidence now emits `runtimeGrantSourceSummary`, and `artifact-manifest-promotion-intake` preserves it as `runtime grant source evidence signal` when present. | This answers the evidence-boundary part of future tool-grant questions, but `toolGrantPolicyDecision = not_selected` keeps grant approval closed until an `agent-runtime` policy slice is selected. |
| `agent-runtime` owns future runtime policy, while `chat-gateway` owns current artifact readiness mediation. | The next TypeScript handoff must select one owner based on the material and flow. |
| Local `skill_packages` consumer-chain fixture produced `skillPackageRefCount = 1` and a validator-accepted `ask_user_for_decision` intake. | Material presence stopped generic P2 discovery and opened the continuity slice plus later count-only driver diagnostics, canonical loop-skill planning evidence, runtime-preparation evidence, internal gateway artifact-readiness summary, and selected-agent grant policy narrowing. Next P2 work must choose any different broader behavior target or new scenario, owner, conflict rule, impact, and validation. Use the helper-guided `artifact_component_promotion` template to inspect the decision checklist and the `--bare` template as the finalized draft shell. |
| Local behavior-target triage in [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md) checked artifact readiness, routing-context mediation, runtime preparation policy, dynamic workflow/capability planning, tool grant policy, hook loading boundary, and driver-facing diagnostics. | Dynamic workflow/capability continuity, count-only driver-facing diagnostics, canonical loop-skill planning decision evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal gateway artifact-readiness summary, and selected-agent grant policy narrowing are implemented. Routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook execution, ref-valued diagnostics, lifecycle, A2A, public payload, and any new artifact-readiness behavior still cannot be selected from local evidence alone. |

Information still needed before implementation:

| Information | Required Answer |
|---|---|
| Named artifact material | `skill_packages` is the selected local material for the next targeted decision. |
| Behavior target | Manifest diagnostics, dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal artifact-readiness summary, and selected-agent grant policy narrowing are implemented. Should `skill_packages` affect routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook execution, ref-valued diagnostics, lifecycle, A2A, public payload, or a new artifact-readiness scenario beyond the implemented summary? |
| Candidate projection contract | Completed for ref continuity. If the target is dynamic workflow or capability planning again, what planning decision should change beyond preserving artifact refs? |
| Conflict rule | What wins when artifact material conflicts with team settings, route expectations, or runtime policy? |
| Owner TypeScript artifact | Should the change land in `chat-gateway` mediation/projection or `agent-runtime` policy/preparation? |
| Acceptance scenario | Which prompt-run/runtime/artifact scenario fails or cannot be represented today? |

Current P2 fallback rule: if the immediate P2 question does not select exactly one behavior target beyond continuity/count-only diagnostics/canonical loop-skill planning/advisory runtime preparation readiness conditions/structured runtime preparation policy input/internal artifact-readiness summary/selected-agent grant narrowing plus owner, conflict rule, scenario, impact, changed artifact, and validation, keep broader P2 as `ask_user_for_decision`/evidence-gated and continue to P3 patch evidence only if P3 is explicitly selected. Do not spend another loop re-proving `skill_packages` material presence or re-inspecting the same manifest/dynamic-workflow/driver diagnostic/planning/readiness/grant-narrowing source files. A future `open_module_feature_slice` intake must pass the P2 validator gate: exactly one behavior target or new scenario, conflict rule, owner/handoff alignment, and approval or denial behavior when the target is stronger grant behavior beyond selected-agent narrowing.

### P3 Start Result

The priority sequence has inspected `downstream_websocket_parity` after P1 and P2 stayed in evidence mode.

Current result:

| Finding | Decision |
|---|---|
| Socket ingress delegates `send_chat_prompt` to `SubmitPrompt.send(client, request)`. | Do not add transport metadata to `SubmitPromptRequest`. |
| CLI ingress also delegates to `SubmitPrompt.send(client, request)` and writes harness evidence out-of-band. | CLI evidence remains patch/support material, not feature behavior. |
| CLI evidence can summarize route, runtime manifest, context projection, tool attempts, event counts, and event-envelope keys. | Socket parity can now use the socket capture helper for comparable event-envelope evidence. |
| Stored CLI/socket evidence can be compared by the TypeScript runner, and the runner can write `promotionIntakeDraft` with `--intake-output`. | Patch evidence can now move from comparison report to promotion-intake validation without hand-written field translation. |
| Live Codex provider/model/workspace socket and CLI runs are recorded for `p3_live_codex_minimal_response`. | Keep P3 as patch evidence, not feature code. |
| Live comparison observed `coordination_requested`, `negotiation_session_started`, `run_trace_event.context_assembly`, and `run_trace_event.guardrail` count differences, but the records have different `runId` values. | Classify this as `missing_capture_evidence`; preserve route meaning, runtime behavior, prompt request shape, and public payload shape until deterministic or repeated evidence proves transport drift. |
| Matching CLI/socket `runId` values can be user-supplied by evidence commands. | Do not treat matching `runId` values as direct same-run proof unless both evidence records carry paired same-execution capture proof. Otherwise count-only drift remains `missing_capture_evidence`. |
| Deterministic shared replay fixture generated CLI/socket evidence, comparison output, and validator-accepted intake for `p3_shared_replay_coordination_drift`. | Use the replay writer for selected event scripts, but do not treat the synthetic fixture alone as live product drift proof. |
| Live-evidence-derived shared replay generated value-free CLI/socket evidence, comparison output, and validator-accepted intake under `tmp/harness/p3-live-derived-shared-replay/out`. | A meaningful replay script is selected for P3 patch triage; [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md) is the focused `chat-gateway` patch scenario/regression packet, and [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md) implements classifier acceptance as the current result. |
| Production-like same-identity Codex CLI/socket pair under `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out`. | The comparison validates as `reject_or_defer` with `decisionClassification = no_drift`, 29 compared event envelopes, and no findings. Record this as defer evidence; do not open product parity work from a no-drift scenario. |
| Plan-document prompt-run evidence under `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/out` plus shared replay under `shared-replay`. | The live pair validates as `missing_capture_evidence` and the value-free replay validates as raw `patch_owned_drift` with `decisionClassification = source_bound_replay_decision_required`; both preserve the plan-doc scenario without opening product code. |
| Local patch-evidence triage in [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md) checked failure smoke, live Codex comparison, deterministic shared replay, live-evidence-derived shared replay, no-drift same-identity evidence, plan-document prompt-run evidence, plan-doc shared replay, and public payload boundary. | The P3 toolchain is executable, selected replay evidence exists, source-bound classifier acceptance is implemented, one production-like same-identity scenario defers as no-drift, and plan-doc evidence remains classifier/capture evidence. Product drift fixes remain closed until direct/repeated evidence proves non-`no_drift` or public contract gate chooses expected behavior. |

Information still needed before implementation:

| Information | Required Answer |
|---|---|
| Socket scenario | The current selected replay uses `tmp/harness/live-p3-codex-parity/socket-evidence.json`; any new live capture must name provider/model/workspace and why it supersedes this replay. |
| Comparable CLI evidence | The current selected replay uses `tmp/harness/live-p3-codex-parity/cli-evidence.json`; any new baseline must share scenario identity and event-envelope summary. |
| Envelope rule | Use [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) for stored evidence records, or record why a socket capture cannot conform to that TypeScript comparison rule. |
| Drift classification | If mismatch appears, the runner must classify it as `patch_owned_drift`, `public_contract_gate_required`, `missing_capture_evidence`, `out_of_scope`, or `no_drift`. |
| Promotion intake | Write `promotionIntakeDraft` with `--intake-output` and validate it with `harness_promotion_evidence_intake.py validate` before opening any follow-up work. |
| Regression handoff | Use `tmp/harness/p3-live-derived-shared-replay/out/comparison.json`, `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay/comparison.json`, or a narrower fixture derived from them only after direct/repeated evidence or a public contract gate chooses expected behavior. The current regression handoff is classifier acceptance plus no-drift defer evidence, not publication/capture mutation. |

Current P3 fallback rule: keep [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md), the same-identity `no_drift` defer intake, plan-document source-bound replay evidence, and paired direct no-drift evidence as the accepted P3 result until a new direct same-run/repeated-stable evidence record proves non-`no_drift`, or a public contract gate selects a publication/capture behavior. Do not open a `chat-gateway` drift fix directly from the replay writer, an independent or unverified live pair, matching user-supplied `runId` values without direct proof, or a no-drift scenario, and do not change public payloads or `SubmitPromptRequest`.

### P4 Start Result

The priority sequence has inspected `a2a_runtime_behavior` after P1, P2, and P3 stayed in evidence or patch mode.

Current result:

| Finding | Decision |
|---|---|
| `agent-runtime` can represent A2A policy eligibility and rejection as report-only read-model material. | Keep policy projection, but do not execute A2A. |
| Incomplete A2A contracts generate rejected reasons and fall back to `local_phase_execution`. | Missing controls remain interruption/rejection evidence. |
| `chat-gateway` can project runtime policy interruption as gateway-internal waiting state. | Gateway must not select concrete agents or run A2A. |
| CLI evidence can now summarize runtime policy interruption projections and report-only collaboration policy snapshots. | Use [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md) as evidence visibility only, not as an A2A execution trigger. |
| CLI A2A policy/interruption diagnostics can now be converted into `a2a_runtime_behavior` promotion-intake drafts for evidence-present or evidence-absent runs, with `decisionClassification` separating policy observation from lifecycle permission. | Use [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md) and [A2A Lifecycle Hardening Decision Classifier Slice](./a2a-lifecycle-hardening-decision-classifier-slice.md) before asking broad A2A hardening questions, but do not treat policy evidence as behavior approval. |
| Runtime collaboration has budget and companion-selection concepts, but no accepted LoopRun/PhaseRun lifecycle root. | Treat P4 as lifecycle hardening, not a normal feature slice. |
| Local A2A probe produced `runtime_policy_interruption_not_observed` and a validator-accepted `reject_or_defer` intake. | Do not open a lifecycle proposal from zero-count policy evidence. Next P4 evidence must prove repeated local-execution failure or insufficiency, hardening controls, and tool-boundary proof. |
| Local hardening-control triage in [A2A Runtime Lifecycle Hardening Evidence Task](./a2a-runtime-lifecycle-hardening-evidence-task.md) checked repeated failure, role contracts, lifecycle owner/root, budget controls, aggregation, tool boundary, observation plan, and regression handoff. | None are fully accepted from local evidence. The only locally proven state is `local_phase_execution` with report-only A2A policy/rejection evidence. |

Information still needed before implementation:

| Information | Required Answer |
|---|---|
| Repeated local-execution failure or insufficiency | Which scenarios prove local phase execution fails or is insufficient? |
| Lifecycle model | What LoopRun/PhaseRun or equivalent root owns A2A start, stop, resume, and rollback? |
| Budget controls | What worker cap, cost bound, revision cap, and stop condition apply? |
| Aggregation rule | How are delegated outputs synthesized, disagreed, rejected, or escalated? |
| Tool boundary | How does A2A avoid widening runtime tool grants? |
| Regression evidence | Which scenario proves A2A improves quality without bypassing ownership or controls? |

Current P4 fallback rule: if repeated local-execution failure or insufficiency and every hardening control are not selected, keep P4 in `reject_or_defer` or `ask_user_for_decision` evidence mode and keep `local_phase_execution`. Do not open an `agent-runtime` lifecycle proposal from policy visibility, eligibility, repeated lifecycle review, or zero-count interruption evidence alone.

## Additional Information To Consider

Before selecting any priority item, capture these cross-cutting decisions:

| Information | Why It Matters |
|---|---|
| User-visible failure or impossible workflow | Prevents adding speculative TypeScript fields without a real acceptance scenario. |
| Existing TypeScript consumer | Confirms the changed artifact will be consumed by prompt opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection. |
| Consumer-chain survival | Confirms selected material survives the full TypeScript consumer path before a feature slice opens, instead of only appearing in static resources or an earlier manifest diagnostic. |
| Public contract exposure | Decides whether the work stays diagnostic/internal or needs `public_contract_gate`. |
| Runtime behavior boundary | Separates report-only evidence, runtime preparation, driver behavior, and lifecycle hardening. |
| Patch evidence source | Determines whether the next work is feature, patch scenario, or hardening proposal. |
| Test justification | Keeps tests tied to changed behavior or proven regression instead of unchanged boundary audits. |

## Targeted Questions

Ask these before opening the next code slice:

| Decision Area | Required Answer |
|---|---|
| Promotion target | Which remaining capability should be promoted first: runtime phase requirement consumption, artifact runtime promotion, downstream websocket parity regression, or A2A hardening? |
| Acceptance scenario | What concrete prompt-run, runtime, artifact, or socket scenario should fail today or be impossible today and pass after the change? |
| TypeScript handoff target | Which TypeScript module surface should own the next feature slice: `conversation`, `chat-gateway`, or `agent-runtime`? |
| Execution flow binding | Which existing flow should consume the changed artifact: prompt opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection? |
| Runtime impact | Should the selected capability remain `report_only`, affect `runtime_preparation`, affect `driver_behavior`, or wait for `lifecycle_hardening`? |
| Artifact promotion | For the current P2 candidate, should observed `skill_packages` influence a new artifact-readiness scenario, routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger tool grant policy beyond selected-agent grant narrowing, hook loading boundary, ref-valued diagnostics, lifecycle, A2A, or public payload beyond continuity/count-only diagnostics/canonical loop-skill planning evidence/advisory runtime preparation readiness conditions/structured runtime preparation policy input/review-required package decisions/internal artifact-readiness summary? |
| Patch evidence | If downstream parity is selected, which provider/model/workspace scenario should be captured as socket evidence and compared through the runner with `--intake-output`? |
| TypeScript test scope | Which TypeScript behavior should a focused product test protect, or why should the selected path remain patch/support evidence without a product test? |

## Active Decision Packet Boundary

This packet is active only while [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) points to it. It does not reopen all P1-P4 work. Its current operational job is to close or defer the next targeted decision quickly.

Current decision:

| Field | Value |
|---|---|
| Active gate | P2 `artifact_component_promotion` |
| Active material | `skill_packages` |
| Already implemented | Dynamic workflow/capability continuity, selected-agent grant-boundary visibility, count-only driver-facing diagnostics through [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md), canonical loop-skill planning evidence through [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md), advisory runtime preparation readiness conditions through [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md), structured runtime preparation policy input through [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md), internal gateway artifact-readiness summary through [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md), and selected-agent grant policy narrowing through [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md). |
| Current safe result | Keep implemented continuity/report-only/count-only diagnostic/selected-agent grant narrowing behavior, with no broader grant escalation, hook execution, policy enforcement, lifecycle/A2A, route behavior, or public contract change. |
| Consumed follow-up evidence | `tool grant policy` evidence intake at `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` validates as `open_patch_evidence_task`; `tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json` validated while P2 was `ready_for_intake` and is now consumed. |
| Next stronger move | Select a different P2 target or new scenario with owner, changed artifact, execution flow, acceptance scenario, runtime/public impact, conflict rule, and validation. Do not reopen selected-agent grant policy narrowing without a new grant-policy gap beyond the completed slice. |

Older P1, P3, and P4 sections remain evidence and fallback guidance. They are not active work unless the live board reselects them or P2 is intentionally deferred.

Parallel review is allowed only to answer a newly selected P2 target question faster:

| Reviewer | Checks |
|---|---|
| `agent-runtime` | Whether the target is runtime preparation, planning-decision behavior, tool grant policy, hook loading, or driver-facing diagnostics. |
| `chat-gateway` | Whether the target is artifact readiness, routing-context mediation, CLI/socket evidence, or handoff projection. |
| `conversation` | Whether the proposed target violates route-meaning ownership. |
| validation | Which focused TypeScript test or existing command is required only if functionality changes. |

The synthesis result must be one of: a different P2 target/new scenario, accepted safe defer, targeted user/project question, concrete P3 evidence task, concrete P4 hardening question, or rejected repeated no-progress. Do not create another support-only document or report field to restate the completed selected-agent grant policy decision.

## Immediate Targeted Decision Packet

The next loop should not ask all remaining questions at once. Apply the priority rule as an ordered decision packet.

### P1 Further-Behavior Question

P1 trace presence, dynamic workflow planning evidence, and internal materialized-workflow driver handoff diagnostics are implemented. Ask this only if a new P1 scenario tries to move beyond planning/diagnostic evidence:

```text
For `runtime_phase_requirement_consumption`, should phase requirement material affect one remaining runtime output beyond trace projection, dynamic workflow planning evidence, and internal dynamic workflow driver diagnostics?
Choose exactly one: manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle behavior, A2A behavior, or keep the implemented planning evidence only.
```

The next packet may open another `agent-runtime` feature slice only after it also records:

| Required Field | P1 Minimum Answer |
|---|---|
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | The specific runtime artifact beyond `DynamicWorkflowPlan.architecture` that will consume phase requirement material. |
| `typescriptHandoffTarget` | `agent-runtime` |
| `moduleExecutionFlowBinding` | The selected runtime preparation, handoff, driver, lifecycle, or A2A subflow. |
| `runtimePreparationOutputTarget` | Required before any new P1 code: name the exact runtime preparation output that phase requirement material should affect, such as manifest assembly, guardrail decision, confidence decision, handoff package, driver-facing diagnostic, lifecycle behavior, A2A behavior, or keep implemented dynamic workflow planning evidence only. |
| `qualitySpeedTokenTradeoff` | Required when workflow planning changes: explain why the selected architecture/topology is worth its quality, latency, parallelism, and token cost. |
| `tokenBudgetClass` | Required when workflow planning changes: record `low`, `medium`, or `high` so bounded parallelism and review depth have an explicit cost class. |
| `parallelismLimit` | Required when workflow planning changes: record the maximum parallel reviewers/workers or `1` for sequential planning. |
| `aggregationRule` | Required when workflow planning changes: record how independent outputs become one accepted workflow decision. |
| `conflictRule` | Required when workflow planning changes: record what wins when phase evidence, module ownership, route expectation, or runtime policy disagrees. |
| `synthesisOwner` | Required when workflow planning changes: name the owner that accepts, rejects, or narrows the workflow decision. |
| `workflowGenerationDecision` | Required when workflow planning changes: record the generated workflow shape, such as sequential handoff, bounded parallel review, generator/validator, delegated planning, or hierarchy. |
| `runtimeBehaviorBoundary` | Required when workflow planning changes: record `planning_output_only` unless a separate feature or hardening gate explicitly opens runtime behavior. |
| `acceptanceScenario` | One prompt-run/runtime scenario where current report-only trace projection is insufficient. |
| `runtimeImpact` | `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`, matching the selected target. |
| `publicSurfaceImpact` | `none` unless a separate public contract gate is opened. |
| `architectureSelectionEvidence` | Already implemented for dynamic workflow planning; new work must state why that is insufficient. |
| `antiPatternGuardrails` | Preserve the guardrails against manifest/guardrail/tool/driver/lifecycle/public behavior changes unless the selected output target explicitly accepts them. |
| `typescriptTestScope` | Focused `agent-runtime` test for the selected changed artifact; no product test if the decision stays report-only. |

If the answer cannot name a scenario, changed artifact, impact, and validation beyond the implemented planning evidence, keep P1 closed and continue to P2 evidence only.

### P2 Fallback Question

Ask this only when P1 remains report-only or cannot fill the feature minimum:

```text
For `artifact_component_promotion`, should observed `skill_packages` affect one new behavior target or scenario beyond implemented dynamic workflow/capability continuity, count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal artifact-readiness summary, and selected-agent grant policy narrowing?
Choose exactly one target or scenario: keep implemented dynamic workflow/capability continuity, planning-decision behavior beyond continuity, runtime preparation behavior beyond review-required package decisions, tool grant policy beyond selected-agent narrowing, hook loading boundary, ref-valued driver-facing diagnostics, artifact readiness, routing-context mediation, lifecycle/A2A hardening evidence, public payload gate, or keep manifest diagnostic/report-only.

Already implemented targets must not be selected again without a new scenario: keep implemented dynamic workflow/capability continuity, count-only driver-facing diagnostics, planning-decision behavior beyond continuity for canonical loop-skill planning through `DynamicWorkflowPlan.skillPackagePlanning`, runtime preparation behavior through advisory readiness `conditions`, structured `policyInputs`, and review-required package decisions, artifact readiness through the internal gateway artifact-readiness summary, and selected-agent grant policy narrowing.
```

If the answer is one behavior target, the next packet may open a TypeScript slice only after it also records:

| Required Field | P2 Minimum Answer |
|---|---|
| `ownerModule` | `agent-runtime` for runtime preparation, stronger grant behavior beyond selected-agent narrowing, hook loading boundary, or ref-valued driver-facing diagnostics; `chat-gateway` only for artifact readiness or routing-context mediation. |
| `changedArtifact` | The specific runtime policy, planning-decision contract, readiness/projection artifact, tool policy, hook boundary, or diagnostic artifact that will consume `skill_packages` beyond continuity. |
| `typescriptHandoffTarget` | `agent-runtime` or `chat-gateway`, matching the owner. |
| `moduleExecutionFlowBinding` | Artifact readiness, routing-context mediation, runtime preparation, stronger grant behavior beyond selected-agent narrowing, hook loading boundary, ref-valued diagnostics, or report-only defer. Lifecycle/A2A hardening evidence and public payload gate are escalation scenarios, not P2 module feature flows. |
| `acceptanceScenario` | One prompt-run/runtime/artifact scenario where the implemented continuity, count-only diagnostics, canonical planning evidence, advisory readiness conditions, structured policy input, review-required package decisions, and internal readiness summary are insufficient for the selected new target. |
| `runtimeImpact` | `runtime_preparation`, `driver_behavior`, or `report_only`, matching the selected target. |
| `publicSurfaceImpact` | `none`; public payload expansion remains rejected without a separate gate. |
| `conflictRule` | What wins if `skill_packages` conflicts with team settings, route expectations, or runtime policy. |
| `chatGatewayArtifactTargetBoundary` | Required when the selected target is `artifact readiness` or `routing-context mediation`: for readiness, name the readiness gap, consumer flow, and conflict boundary; for routing-context mediation, name the routing context source, projection consumer, and route-meaning guardrail that keeps `conversation` as route-meaning owner. |
| `selectedAgentGrantBoundary` | Required only when the selected target is stronger grant behavior beyond selected-agent narrowing: bind the decision to the selected-agent capability/grant path where `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources, then name the new approval, denial, escalation, or rejection behavior. |
| `typescriptTestScope` | Focused TypeScript test for the selected changed artifact; no product test if the decision stays diagnostic. |

If the answer is `keep manifest diagnostic/report-only`, record P2 as intentionally deferred and continue to P3 patch evidence. If the answer cannot name owner, flow, conflict rule, or scenario, keep P2 as `ask_user_for_decision`. If the answer selects stronger grant behavior but cannot name the selected-agent grant boundary and the behavior beyond selected-agent narrowing, keep P2 as `ask_user_for_decision` and do not open product code.

If the answer is `lifecycle/A2A hardening evidence` or `public payload gate`, treat it as an escalation scenario rather than a P2 behavior target:

| Escalation Scenario | Required Next Packet | Product-Code Rule |
|---|---|---|
| `lifecycle/A2A hardening evidence` | P4 lifecycle hardening evidence/proposal packet with repeated local-execution failure or insufficiency, lifecycle owner/root, budget, aggregation, stop condition, rollback owner, tool boundary, and validation. | Keep P2 product code closed. Do not implement A2A behavior from `skill_packages` material presence. |
| `public payload gate` | Public contract decision packet with public surface, compatibility path, rollback/deprecation plan, validation, and owner approval. | Keep P2 product code closed. Do not widen socket, CLI, or public payloads from artifact material evidence. |

### P3/P4 Only After P1/P2 Decisions

Do not move to P3 or P4 merely because they have runnable helpers. Move to them only after P1 and P2 are either intentionally deferred, still missing user/project intent, or lower-risk patch evidence is explicitly selected.

| Candidate | Allowed Immediate Move |
|---|---|
| `downstream_websocket_parity` | Continue from [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md) as the current safe result with `expectedBehaviorDecisionGate`, or recapture `directDownstreamParityEvidence` before choosing CLI capture parity, socket publication parity, or public contract work. The currently selected recapture candidate is a minimal prompt-run with route workflow plus runtime trace, provider `codex`, model `gpt-5.5`, workspace under `tmp/harness/...`, and plan documents from `resources/plan/`; expected evidence compares CLI/socket event envelope count and classification for the same scenario identity. |
| `a2a_runtime_behavior` | Keep in lifecycle hardening evidence mode until `lifecycleControlBoundary` records repeated local-execution failure or insufficiency and lifecycle controls are accepted. The selected hardening evidence candidate treats plan documents as composable loops and asks why repeated `local_phase_execution` is insufficient, then requires worker cap, budget, aggregation rule, rollback owner, tool boundary, lifecycle root, and validation before any A2A behavior can open. The non-owner [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md) has been consumed by [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md); it is completion evidence only, not runtime A2A permission or an active continuation. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not select runtime preparation inputs, artifact execution behavior, socket parity strategy, or A2A runtime agents. |
| `chat-gateway` | Must not widen public socket payloads, construct or reinterpret phase requirement consumption, or treat transport parity as feature advancement without downstream evidence. |
| `agent-runtime` | Must not consume report-only phase/artifact material as runtime behavior or execute A2A without accepted evidence and gates. |
| `harness-phase-contract / harness-engineering` | Must not convert planning vocabulary or this decision packet into hidden runtime policy. |
| patch/support tooling | Must not add product tests for unchanged boundaries or fake parity. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Harness packet shape remains synchronized after adding this follow-up and the active-document operating boundary. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-11 |
| Harness planning links remain valid for the changed active operating documents. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py <changed-doc>` | passed for README, current-state, feature-addition plan, and this packet on 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `harness-plan-workflow` owns this decision packet. | satisfied |
| Contract impact is explicit. | Product contract change is rejected; this packet changes planning docs only. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent product modules from implementing unresolved decisions. | satisfied |
| Compatibility path exists. | Existing packets remain valid; future code slices must open new responsibility packets. | satisfied |
| Validation matches scope. | Harness packet checker and link checks are the correct support validation. | satisfied |
| Patch regression need is decided. | Required before remaining runtime/parity candidates can become code work. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and evidence review link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, product behavior, or hard gate is introduced. | satisfied |

## Next Action

Priority inspection is complete for P1 through P4, and the P1 trace-only, P1 gateway handoff preservation, and P2 artifact policy diagnostic TypeScript handoffs are implemented. Do not repeat this packet as another support-only audit.

Use this priority execution contract for the next run:

| Step | Action | Continue When | Otherwise |
|---|---|---|---|
| 1 | Try P1 `runtime_phase_requirement_consumption`. | Already satisfied for trace projection, handoff preservation, CLI evidence, intake drafting, and dynamic workflow planning evidence. Continue only if a new scenario targets a different runtime output beyond `DynamicWorkflowPlan.architecture`. | Consider P2 only through the next-action report or a new target/scenario. Use [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md) only for a new broader P1 behavior target. |
| 2 | Try P2 `artifact_component_promotion`. | `skill_packages` behavior target is approved to affect routing-context mediation, stronger runtime policy beyond review-required package decisions, stronger grant behavior beyond selected-agent narrowing, hook loading boundary, ref-valued diagnostics, lifecycle/A2A hardening evidence, public payload gate, or a new artifact-readiness scenario beyond the implemented summary. Count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, internal artifact-readiness summary, and selected-agent grant policy narrowing are already implemented. | Use [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md) to answer any remaining `skill_packages` behavior-target decision; move to P3 only if the target remains unknown or intentionally deferred. |
| 3 | Try P3 `downstream_websocket_parity`. | Current result: live Codex CLI/socket evidence generated validator-accepted `missing_capture_evidence` from independent live run ids; shared replay runners generated validator-accepted raw `patch_owned_drift` intakes from value-free live evidence summaries at `tmp/harness/p3-live-derived-shared-replay/out` and `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay`; the source-bound classifier records `decisionClassification = source_bound_replay_decision_required`; one production-like same-identity Codex CLI/socket pair under `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out` validates as `reject_or_defer` with `decisionClassification = no_drift`; the paired direct plan-doc smoke under `tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out`, the paired harness-readiness route/runtime run under `tmp/harness/downstream-websocket-parity/20260711-p3-paired-plan-doc-harness-readiness-route-runtime/out`, the narrower workspace-readable P3 plan-context run under `tmp/harness/downstream-websocket-parity/20260711-p3-paired-narrow-plan-context-file-ref/out`, and the artifact-readiness/P3 continuation run under `tmp/harness/downstream-websocket-parity/20260711-p3-paired-harness-artifact-readiness-continuation/out` all validate as `reject_or_defer` with `decisionClassification = no_drift`. | Keep classifier acceptance plus no-drift defer as the current P3 result; recapture only if a future same-scenario direct same-run or repeated-stable scenario can plausibly produce a non-`no_drift` comparison, or open a public contract gate. Treat model `request_context`, low-confidence context requests, and unreadable workspace file refs as prompt scope/context setup issues, not transport parity bugs. Move to P4 when no such P3 scenario is selected. |
| 4 | Try P4 `a2a_runtime_behavior`. | Current result: plan-loop composition evidence opened and consumed the lifecycle hardening sequence through report-only lifecycle, boundary, scheduler, preflight, bounded local worker execution driver, report-only synthesis policy, internal synthesis trace projection, and count-only CLI synthesis evidence summary slices. Worker-budget and rollback stronger targets both validated existing behavior, and `tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json` remains the current safe defer for stronger runtime behavior. | Keep stronger runtime A2A closed. Reopen only with a new filled intake that selects exact model/tool/MCP/hook invocation policy beyond disabled, public-surface contract decision, socket projection, route ownership decision, raw-detail exposure decision, grant approval/denial behavior, worker-budget behavior beyond the validated stop behavior, rollback behavior beyond the validated stop behavior, or focused validation for a different selected stronger runtime behavior. |

The priority order controls where to look first, not what is allowed to change. A lower-priority candidate with complete evidence may open before a higher-priority candidate that is still missing its promotion gate, but the missing higher-priority evidence must be recorded so the loop does not look like progress while repeating the same audit.

Before opening implementation, also check:

| Consideration | Required Decision |
|---|---|
| Scope of evidence | Is the evidence local fixture evidence, generated CLI evidence, live socket evidence, or repeated runtime failure evidence? |
| Consumer flow | Which existing flow will consume the changed artifact: route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection? |
| Behavior class | Is the proposed change diagnostic/report-only, runtime preparation behavior, driver-facing behavior, public surface behavior, or lifecycle behavior? |
| Test justification | What new behavior or validated regression makes a test necessary? If the answer is only "the plan changed", do not add product tests. |
| Rollback and compatibility | Can old traces, existing CLI evidence, and existing public payloads remain valid after the change? |

Open the next module-owned implementation slice only after one selected candidate can fill this promotion-intake minimum. For `downstream_websocket_parity`, use the comparison runner to write and validate the draft before selecting follow-up work:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence tmp/harness/downstream-websocket-parity/cli-evidence.json --socket-evidence tmp/harness/downstream-websocket-parity/socket-evidence.json --output tmp/harness/downstream-websocket-parity/comparison.json --intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/downstream-websocket-parity/promotion-intake.json --plan-dir docs/plan/harness --format json
```

For `a2a_runtime_behavior`, use the hardening-intake runner to write and validate the ask/defer draft before selecting any lifecycle follow-up work:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a/cli-evidence.json --output tmp/harness/a2a/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a/promotion-intake.json --plan-dir docs/plan/harness --format json
```

| Field | Required Value |
|---|---|
| `selectedCandidate` | One of the inspected candidates: `runtime_phase_requirement_consumption`, `artifact_component_promotion`, `downstream_websocket_parity`, or `a2a_runtime_behavior`. |
| `promotionDecision` | `open_module_feature_slice`, `open_patch_evidence_task`, `open_lifecycle_hardening_proposal`, `ask_user_for_decision`, or `reject_or_defer`. |
| `ownerModule` | Exactly one owner for the next changed artifact. |
| `changedArtifact` | One TypeScript artifact, patch scenario, or hardening proposal target. |
| `typescriptHandoffTarget` | `conversation`, `chat-gateway`, `agent-runtime`, or `not_applicable_support_only`. |
| `moduleExecutionFlowBinding` | Existing flow that consumes the artifact, such as runtime preparation, artifact readiness, route collaboration, submission trace, publication, or collaboration policy selection. |
| `acceptanceScenario` | Concrete scenario that fails, is missing, or cannot be represented today. |
| `runtimeImpact` and `publicSurfaceImpact` | Impact classification before code. |
| `validationCommands` | Focused validation tied to changed behavior, or support/patch validation if no product behavior changes. |

Ask only the targeted questions above for fields that local evidence cannot resolve.

Do not add product code or product tests for direct P1 consumption, artifact behavior promotion, or P3-P4 remaining candidates until the selected option names one owner, one changed TypeScript artifact, one TypeScript handoff target, one execution flow binding, one acceptance scenario, one runtime/public impact, and one validation command tied to changed functionality.
