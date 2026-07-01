# Agent Runtime Application Helper Classification

## Purpose

This note satisfies Phase 1 of
[agent-runtime-domain-collaboration-refactor-plan.md](./agent-runtime-domain-collaboration-refactor-plan.md).

Before moving code, each application helper is classified by the responsibility it currently carries.
The goal is to avoid mechanical file moves and preserve current behavior while gradually moving reusable
business collaboration into aggregate roots, policies, or domain services.

## Classification Rules

| Question | Target |
|---|---|
| Mutates domain lifecycle state? | Aggregate root method |
| Judges permission, sufficiency, compatibility, risk, trust, quality, or approval? | Policy |
| Coordinates several aggregate snapshots or policy results? | Domain service |
| Creates or rehydrates an aggregate root? | Factory |
| Converts domain state into an external output shape? | Application projector/read model |
| Touches SDK, CLI, MCP, filesystem, provider, storage, or framework details? | Adapter, application projector, or composition |

## Helper Classification

| File | Current responsibility | Classification | Target bounded context | Safe next action |
|---|---|---|---|---|
| `application/chat-runtime-assembly.ts` | Builds a `ContextAssemblyPlan`, creates runtime execution and context package snapshots, selects capability loads, and materializes handoff package output. | Mixed application orchestration plus domain-service candidates. | Runtime Preparation, Runtime Material, Runtime Capability | Keep in application for now. Extract only well-defined collaborators after `Plan`, `ContextPackage`, and `Configuration` roots are stable. |
| `application/chat-runtime-manifest.ts` | Converts agent/profile/context/handoff/assembly input into a manifest snapshot used by runtime preparation output. | Application read-model projector. | Runtime Observation / public read model | Keep as projector. Do not move to domain unless a manifest lifecycle invariant appears. |
| `application/runtime-tool-projection.ts` | Projects selected skills, MCPs, native tools, approvals, and runtime sandbox mounts into provider-neutral runtime projection, instructions, and environment. | Application projector with Runtime Capability value-object candidates. | Runtime Capability | Keep provider/environment projection outside domain. Consider moving status/grant decisions into `Configuration` only if behavior is reused by non-projection flows. |
| `application/runtime-task-profile-deriver.ts` | Derives a confidence task profile from assembly plan, inspection, verification, and knowledge evidence. | Domain-service candidate. | Decision Gate / Runtime Governance | Keep the port shape stable. Later rename toward a trust or gate evidence preparation service if `Gate` becomes the root consumer. |
| `application/dynamic-workflow-evidence-compiler.ts` | Applies rules to decide which collaboration roles are needed from confidence, route, output contract, inspection, and knowledge evidence. | Policy/domain-service candidate. | Runtime Collaboration | Do not move mechanically. First model whether this returns `CollaborationCreateInput`, `Need`, or `Gate` signals. Current rule classes can stay until `Collaboration` root is introduced. |
| `application/runtime-preparation-trace-projector.ts` | Converts runtime preparation output and handoff evidence gate results into trace items. | Application projector with domain-service dependency. | Runtime Observation | Keep as projector. Ensure handoff evidence gate remains behind an inbound/domain-service contract. |
| `application/runtime-capability-load-planning.ts` | Adapts tool policy, route, handoff, and agent settings into `ToolCapabilityProvisioning` input and runtime load plan snapshots. | Application adapter around domain service/policy. | Runtime Capability | Remove direct default construction later by injecting provisioning from composition if it becomes replaceable. Keep route/application DTO adaptation here. |
| `application/context-load-planning.ts` | Maps assembly input into context package load plan refs. | Application adapter around Runtime Material policy/value creation. | Runtime Material | Keep in application until `ContextPackage` root owns more of the loading collaboration. Avoid adding new sufficiency judgment here. |

## Immediate Refactor Candidates

1. Move replaceable policy construction out of application classes.
   - Example: `DefaultRuntimeDynamicWorkflowPreparer` should receive review escalation behavior instead of constructing `DynamicWorkflowReviewEscalationPolicy`.
   - Composition should choose the concrete implementation.

2. Keep projectors in application.
   - `chat-runtime-manifest.ts`, `runtime-tool-projection.ts`, and `runtime-preparation-trace-projector.ts` should not be moved into domain while they produce external output shapes or environment data.

3. Delay domain moves for `dynamic-workflow-evidence-compiler.ts`.
   - It is a strong Runtime Collaboration candidate, but moving it before a `Collaboration` root exists would only rename procedural policy code.

## Model Review Triggers

Pause implementation before moving code if any of these become true:

- `chat-runtime-assembly.ts` needs to become the owner of multiple aggregate lifecycles.
- `dynamic-workflow-evidence-compiler.ts` cannot be expressed as either policy output, domain service output, or aggregate create input.
- `runtime-tool-projection.ts` needs concrete OpenAI, Strands, CLI, MCP process, filesystem, or environment semantics inside domain code.
- `runtime-task-profile-deriver.ts` becomes the only place where Gate or Clearance decisions are made.

## Current Safe Slice

Completed safe slices:

1. `DefaultRuntimeDynamicWorkflowPreparer` now depends on a review escalation contract.
   `DynamicWorkflowReviewEscalationPolicy` is wired from `composition/runtime-execution-preparation.ts`.
2. `RuntimeCapabilityLoadPlanner` now depends on a capability provisioning contract.
   `ToolCapabilityProvisioning` is wired from `composition/context-assembly.ts`.
3. `createDynamicWorkflowEvidenceCompiler` now requires explicit rule input.
   Default dynamic workflow evidence rules are wired from `composition/dynamic-workflow-planning.ts`.
4. Runtime Collaboration now has a `Collaboration` aggregate root under `domain/runtime-collaboration`.
   `DynamicWorkflowPlanningSession` uses the root instead of `DynamicWorkflowPlanDraft` while preserving the
   existing `DynamicWorkflowPlan` output contract.
5. Runtime Collaboration selector decisions now use `PrimaryCoveragePolicy`, `SpawnBudgetPolicy`, and
   `RegisteredCoveragePolicy` from `domain/runtime-collaboration`.
6. `DynamicWorkflowNodeSelector` has been replaced by `CollaborationPlanning`, a Runtime Collaboration domain service
   that coordinates role needs, coverage, spawn budget, policies, and root transitions.
7. `PlanDynamicWorkflowDependencies` no longer exposes the capability matcher.
   Capability matching is a composition-time collaborator used to build `CollaborationPlanning`, so matcher override is
   accepted only through `PlanDynamicWorkflowCompositionOptions` in `composition/dynamic-workflow-planning.ts`.
8. `DynamicWorkflowPlanProjector` remains an application read-model projector, but `DynamicWorkflowPlanningSession`
   no longer constructs it directly.
   The projector is provided through `PlanDynamicWorkflowDependencies` and wired in composition.
9. Primary participant and step creation moved from `DynamicWorkflowPlanningSession` into
   `CollaborationPlanning`.
   The application now adapts the output contract to a workflow expected-output value and lets the Runtime
   Collaboration domain service apply the primary assignment through the aggregate root.
10. `DefaultRuntimePreparationLifecyclePreparer` moved out of
    `application/use-cases/prepare-runtime-execution-use-case.ts` into
    `application/runtime-preparation-lifecycle.ts`.
    This preserves behavior while keeping the inbound use-case factory focused on orchestration and leaving
    configuration/gate material assembly in a named application collaborator.
11. Runtime preparation lifecycle material assembly now uses smaller application collaborators:
    `DefaultRuntimeConfigurationPreparer` prepares `Configuration` material and `DefaultRuntimeGatePreparer`
    prepares `Gate` material.
    `DefaultRuntimePreparationLifecyclePreparer` coordinates the `RuntimePreparation` root with these collaborators
    instead of owning every preparation detail directly.
12. Runtime configuration material assembly was split again into `DefaultRuntimeGrantPreparer` and
    `DefaultRuntimeApprovalPreparer`.
    `DefaultRuntimeConfigurationPreparer` now adapts assembly output into a `Configuration` root by delegating grant
    and approval material preparation to injectable collaborators.
13. Runtime Capability now owns grant and approval requirement preparation as domain services.
    `DefaultCapabilityGrantPreparation` converts provider-neutral capability source snapshots into `Grant` entities,
    while `DefaultApprovalRequirementPreparation` derives `Approval` entities from grants that require approval.
    `DefaultRuntimeGrantPreparer` remains an application DTO adapter that maps assembly load plans into domain
    capability source snapshots.
14. Runtime Capability now owns contract preparation as a domain service.
    `DefaultContractPreparation` converts provider-neutral contract source snapshots into `Contract` value objects.
    `DefaultRuntimeConfigurationPreparer` now delegates contract, grant, and approval material preparation before
    asking `ConfigurationFactory` to create the aggregate root.
15. Runtime Capability now owns boundary preparation as a domain service.
    `DefaultBoundaryPreparation` converts provider-neutral boundary source snapshots into `Boundary` value objects.
    `DefaultRuntimeConfigurationPreparer` now delegates boundary, contract, grant, and approval material preparation
    before asking `ConfigurationFactory` to create the aggregate root.
16. Runtime Capability now has `DefaultConfigurationMaterialPreparation`.
    This domain service coordinates boundary, contract, grant, and approval preparation and returns
    `ConfigurationCreateInput`.
    `ConfigurationFactory` still creates only the `Configuration` aggregate root, while
    `DefaultRuntimeConfigurationPreparer` remains an application adapter that maps assembly plans into
    provider-neutral configuration material sources.
17. Runtime Governance now has `DefaultGateMaterialPreparation`.
    This domain service converts provider-neutral confidence and guardrail sources into `GateCreateInput`
    containing signals and the initial decision.
    `DefaultRuntimeGatePreparer` now maps runtime preparation DTOs into this source shape and delegates gate material
    interpretation before `GateFactory` creates the aggregate root.
18. Runtime Preparation now has `RuntimePreparationMaterialPlan` and
    `DefaultRuntimePreparationMaterialPreparation`.
    This domain service prepares the ref and clearance material needed by `RuntimePreparation` without owning
    `Configuration`, `Gate`, context package, handoff package, or capability manifest internals.
    `DefaultRuntimePreparationLifecyclePreparer` now uses this material plan before asking the root aggregate to
    attach refs and apply clearance.
19. Runtime Material `ContextPackage` was reviewed against Phase 5.
    The root already exposes `include`, `reject`, `linkContinuation`, `requestReload`, `recordFinding`, and
    `canSupport`, while keeping `HandoffPackage` independent through refs/summaries.
    No code movement was needed for this phase.
20. Execution Confidence recommendation selection is now injectable.
    `ExecutionConfidenceReportBuilder` no longer constructs `ConfidenceRecommendedAgentPolicy` inside `build`.
    `ExecutionConfidenceEvaluator.create(...)` accepts `recommendedAgentSelection` for DIP-friendly composition while
    preserving default behavior.
21. Runtime Capability descriptor pin approval is now injectable.
    `ToolCapabilityProvisioning` depends on the `McpDescriptorPinApproval` role instead of constructing
    `McpDescriptorPinPolicy` internally. `composition/context-assembly.ts` now chooses the concrete
    `McpDescriptorPinPolicy`, and tests cover alternate descriptor pin approval behavior.
22. Execution Confidence evaluator construction was made explicit.
    `ExecutionConfidenceEvaluator` no longer hides concrete collaborator defaults in its constructor.
    The default collaboration graph is now created by `defaultExecutionConfidenceEvaluatorCollaborators(...)`,
    while `ExecutionConfidenceEvaluator.create(...)` preserves the existing convenience path.
23. Runtime preparation assembly projection is now injectable.
    `DefaultRuntimeContextAssemblyPreparer` no longer calls `contextAssemblyManifestProjection(...)` directly.
    It depends on the `RuntimeAssemblyManifestProjector` role, and
    `composition/runtime-execution-preparation.ts` wires `ContextAssemblyManifestProjector`.
24. Tool planning now uses injectable recommendation evidence sources.
    `createAgentToolPlanner(...)` accepts `ToolRecommendationEvidenceSource` collaborators.
    URL-derived recommendations are provided by `MessageUrlToolRecommendationEvidenceSource`, so the planner can
    combine message URL evidence with LightRAG, routing knowledge, runtime policy, or descriptor evidence without
    hard-coding every trigger in the planner body.
25. Runtime Execution surface selection is now represented by a selector object.
    `DefaultAgentExecutionSelector` owns the provider-neutral surface selection rules, while
    `selectAgentExecution(...)` remains a compatibility wrapper. This keeps provider/application DTO handling in
    application code and avoids moving SDK selection concerns into the domain.
26. Runtime Driver session result collection is now represented by an application collaborator.
    `DefaultRuntimeDriverResultCollector` owns stream event collection and empty-output fallback behavior, while
    `collectRuntimeDriverResult(...)` remains a compatibility wrapper for existing drivers.
27. Runtime Driver initial event projection is now represented by an application projector.
    `DefaultRuntimeDriverInitialEventProjector` owns driver-selected, manifest, context assembly, tool projection,
    continuation, and handoff reload event projection. The behavior stays in application because it depends on
    outbound driver event shapes and should not move into domain before a provider-neutral `Timeline` root exists.
28. Runtime Driver output and workflow-client event projection are now represented by application projectors.
    `RuntimeDriverOutputProjector` owns output-contract-to-runtime-output projection, and
    `DefaultWorkflowAIEventRuntimeProjector` owns workflow client stream/trace event normalization.
    Existing helper functions remain compatibility wrappers for current drivers.
29. Concrete Runtime Drivers now depend on runtime-session collaborators directly.
    `LocalCliAgentRuntimeDriver`, `OpenAIAgentsRuntimeDriver`, and `StrandsAgentsRuntimeDriver` now accept/use
    `RuntimeDriverOutputProjector`, `DefaultWorkflowAIEventRuntimeProjector`,
    `DefaultRuntimeDriverInitialEventProjector`, and `DefaultRuntimeDriverResultCollector` collaborators instead
    of calling the compatibility wrapper functions internally. Existing constructor options remain compatible.
30. Runtime Driver tool projection is now represented by an application collaborator.
    `DefaultRuntimeDriverToolProjector` owns provider-neutral runtime tool projection for driver execution input.
    `LocalCliAgentRuntimeDriver`, `OpenAIAgentsRuntimeDriver`, and `StrandsAgentsRuntimeDriver` now accept/use this
    collaborator instead of calling `projectRuntimeDriverTools(...)` internally. The wrapper remains for compatibility.
31. Runtime Driver session collaborator assembly is now exposed at the default driver builder boundary.
    `createDefaultAgentRuntimeDriverBuilder(...)` accepts a `RuntimeDriverSessionCollaborators` graph, and the
    OpenAI Agents SDK, Strands SDK, and local CLI surface builders pass that graph into their concrete drivers.
    Composition can now choose the runtime-session projection and collection collaborators without concrete drivers
    constructing the whole collaboration graph themselves. Tests cover the default builder passing an injected result
    collector into a local CLI driver.
32. Runtime Model composition now owns runtime-session collaborator wiring for driver creation.
    `createDefaultAgentRuntimeDriverFactoryDependencies(...)` accepts the runtime-session graph and workflow client
    factory used to create the default driver builder. `runtimeModelAdapters(...)` can now provide those collaborators
    once at composition time while preserving the existing `runtimeModelAdapters().createAgentRuntimeDriver(...)`
    call shape. Tests cover the public composition function passing an injected result collector through to a local CLI
    runtime driver.
33. Runtime Preparation root now owns prepared material application.
    `RuntimePreparation.acceptMaterialPlan(...)` applies context, optional handoff, configuration, optional capability
    manifest, gate, and clearance material in the aggregate root instead of leaving that sequence in
    `DefaultRuntimePreparationLifecyclePreparer`. The root verifies that the material plan targets the admitted plan,
    preserving the existing public preparation output while reducing procedural application orchestration.
34. Runtime Preparation read decisions now expose a domain value object.
    `RuntimePreparation.runtimePackageReadiness()` returns `RuntimePackageReadiness`, which carries whether a runtime
    package can be prepared and the domain reasons when it cannot. `canPrepareRuntimePackage()` remains as a
    compatibility wrapper around the value object. The responsibility boundary, interface draft, and execution work
    plan now state that reusable Aggregate Root read decisions should be represented as domain-named value objects
    rather than only raw booleans.
35. Runtime grant source preparation now stays as application DTO adaptation.
    `DefaultRuntimeGrantSourcePreparer` no longer re-derives approval from `status === 'requires_approval'`.
    It passes source status and explicit approval flags through, while Runtime Capability's
    `DefaultCapabilityGrantPreparation` remains responsible for interpreting status-based approval requirements.
36. Runtime Capability approval read decisions now expose a domain value object.
    `Configuration.approvalRequirement()` returns `ConfigurationApprovalRequirement`, which carries whether approval is
    required and the domain reasons from the output contract, grants, and open approvals. `requiresApproval()` remains
    as a compatibility wrapper around this value object.
37. Runtime Governance progress read decisions now expose a domain value object.
    `Gate.progress()` returns `GateProgress`, which carries whether the gate can proceed and the domain reasons when it
    is waiting on open blocking requirements or a non-proceeding decision. `canProceed()` remains as a compatibility
    wrapper around this value object.
38. Runtime Material support read decisions now expose a domain value object.
    `ContextPackage.support()` returns `ContextPackageSupport`, which carries whether the current material can support
    execution plus missing required loads, failed required loads, blocking findings, and operator review state.
    `canSupport()` remains as a compatibility wrapper returning the support snapshot.
39. Runtime Collaboration workflow shape read decisions now expose a domain value object.
    `Collaboration.workflowComposition()` returns `WorkflowComposition`, which carries whether the collaboration is
    empty, single-agent, or multi-agent, whether it has the primary step, whether it can prepare a workflow, and any
    blocking reasons. `requiresMultipleAgents()`, `canPrepareWorkflow()`, and `hasPrimaryStep()` remain as
    compatibility wrappers around the value object, and `CollaborationPlanning` now consumes the value object for
    primary-step awareness.
40. `DefaultRuntimeGatePreparer` was reviewed against the Runtime Governance boundary.
    It currently performs application DTO adaptation into `GateMaterialSource` and delegates reusable gate judgment to
    `DefaultGateMaterialPreparation`. No code movement was made because extracting another application helper would
    add structure without moving domain behavior.
41. Handoff package readiness read decisions now expose a domain value object.
    `HandoffPackage.readiness()` returns `HandoffPackageReadiness`, which carries ready, context-needed,
    approval-needed, and blocker information for package status. `needsContext()` and `requiresApproval()` remain as
    compatibility wrappers around the value object.
42. Runtime Session workspace scope read decisions now expose a domain value object.
    `RuntimeExecutionPlan.workspaceRequirement()` returns `RuntimeWorkspaceRequirement`, which carries whether a
    workspace is required, the selected workspace path, and the domain reasons such as workspace edit routing or an
    explicit workspace path. `requiresWorkspace()` remains as a compatibility wrapper around the value object.
43. Runtime Preparation lifecycle now consumes Runtime Governance progress as a value object.
    `DefaultRuntimePreparationLifecyclePreparer` reads `Gate.progress().canProceed()` when preparing clearance
    material, while preserving the existing interruption reason projection from the gate decision summary.
44. Runtime Capability tool access reads now expose a domain value object.
    `ToolCapabilitySet.capabilityAccess()` returns `ToolCapabilityAccess`, which carries selected capabilities,
    blocked tool capabilities, and required approvals in one reusable read result. Existing
    `selectedCapabilities()`, `blockedToolCapabilities()`, and `requiredApprovals()` remain compatibility wrappers.
    `chat-runtime-assembly`, `runtime-capability-load-planning`, `runtime-tool-projection`, and
    `ToolCapabilityProvisioning` now consume the value object.
45. Runtime Material context reviewer escalation now exposes a domain value object.
    `ContextSufficiencyReview.reviewRequirement()` returns `ContextReviewRequirement`, which carries whether an LLM
    context reviewer is required, the inspection status, and the deterministic reasons. `requiresReviewer()` remains
    as a compatibility wrapper, and `evaluate-context-sufficiency` now consumes the value object before calling the
    reviewer port.
46. Runtime Improvement proposal lifecycle now has a `Proposal` aggregate root.
    The public `ImprovementProposal` snapshot type remains compatible, while `Proposal` owns settlement transitions
    such as `accept`, `reject`, and `markRolledBack`. `Proposal.settlement()` returns `ProposalSettlement`, a
    domain-named value object carrying whether the proposal can still settle or can be applied. Existing
    `improvementProposed`, `improvementAccepted`, `improvementRejected`, and `improvementRolledBack` functions remain
    compatibility wrappers over the root aggregate. `apply-improvement-use-case` now rehydrates `Proposal` directly
    and asks the root to accept the proposal before projecting the existing snapshot into `AppliedImprovementPlan`.
47. Runtime Quality workflow profile lifecycle now has a `QualityProfile` root seam over the existing
    `WorkflowQualityProfile` snapshot contract.
    This is not a replacement for the target Runtime Quality `Assessment` root. It is a compatibility root for the
    persisted profile snapshot currently used by repositories and use-cases. It owns observation recording, signal
    assessment, proposal addition, gate addition, and proposal-applied transitions while keeping existing functions
    such as `observationRecorded`, `assessQuality`, `proposeImprovements`, `gateAdded`, and `improvementApplied` as
    wrappers. `QualityProfile.state()` returns `QualityProfileState`, a reusable value object for blocking signal and
    pending improvement reads.
48. Runtime Material/Handoff continuation actionability now exposes a domain value object.
    `HandoffContinuationState.availability()` returns `ContinuationAvailability`, which carries whether a continuation
    state can be reused plus the context freshness, propagation, and reasons used by context ref projection and reuse
    review. `isActionable()` remains a compatibility wrapper around the value object.
49. Execution Confidence consensus candidate projection now exposes a domain value object.
    `ConsensusCandidate.profile()` returns `ConsensusCandidateProfile`, which carries scaffold-only filtering,
    approval requirement, projected content, and risk projection before the candidate is converted into the public
    consensus output shape. `isScaffoldOnly()`, `requiresApproval()`, `content()`, and `risks()` remain compatibility
    wrappers over the value object.
50. Dynamic workflow materialization readiness now exposes a domain value object.
    `MaterializationReadiness` wraps the existing `DynamicWorkflowValidationReport` shape and carries whether a
    validated workflow can be materialized, whether materialization requires approval, the accepted node ids, and the
    materialized workflow status. `DynamicWorkflowPlanMaterialization` now consumes this value object instead of
    directly branching on raw validation status strings while preserving the public validation and materialized
    workflow output contracts.
51. Runtime output contract requirements now expose a domain value object.
    `RuntimeOutputContractModel.requirement()` returns `RuntimeOutputRequirement`, which carries structured-generation,
    human-approval, verification, and workflow-expected-output requirements derived from the contract. Existing
    boolean methods such as `requiresStructuredGeneration()`, `requiresHumanApproval()`, and `requiresVerification()`
    remain compatibility wrappers. `runtime-task-profile-deriver` and `dynamic-workflow-evidence-compiler` now consume
    the value object for reusable verification decisions.
52. Runtime route requirements now expose a domain value object.
    `ChatRuntimeRouteModel.requirement()` returns `ChatRuntimeRouteRequirement`, which carries workspace root,
    workspace edit approval hook, workspace edit output, and route-required capability requirements. Existing route
    boolean methods and `contributesRequiredCapability(...)` remain compatibility wrappers. `context-load-planning`,
    `runtime-capability-load-planning`, `runtime-task-profile-deriver`, `dynamic-workflow-evidence-compiler`, and
    `prepare-dynamic-workflow-execution-use-case` now consume the value object for reusable route requirement reads.
53. Runtime task profile snapshot reads now expose domain value objects.
    `RuntimeTaskProfileModel` wraps the existing `RuntimeTaskProfile` snapshot and provides `RuntimeCapabilityDemand`,
    `RuntimeToolExposure`, `RuntimeContextNeed`, and `RuntimeVerificationNeed`. These value objects preserve the
    public profile shape while letting confidence evaluation and dynamic workflow evidence compilation reuse domain
    meanings instead of repeatedly inspecting nested primitive profile fields. The model also exposes required context
    kinds and knowledge-role evidence reads so dynamic workflow evidence rules can consume profile meaning without
    directly filtering `knowledgeEvidence` snapshots.
54. Workflow routing reads now expose a domain value object.
    `WorkflowRoutingPolicy.decision()` returns `WorkflowRoutingDecision`, which carries the routing strategy and entry
    agent together. Existing `strategy()` and `entryAgentId()` methods remain compatibility wrappers over the decision.
    This keeps workflow routing policy immutable while allowing reusable callers to consume routing meaning without
    coordinating separate primitive reads.
55. Handoff reload plan reads now expose a domain value object.
    `HandoffReloadPlanPolicy.requirement()` returns `HandoffReloadRequirement`, which carries include ids, exclude ids,
    request ids, required context kinds, operator-review need, and whether the plan has reload requests. Existing
    primitive accessors such as `includeIds()`, `requiredContextKinds()`, and `requiresOperatorReview()` remain
    compatibility wrappers. `HandoffPackageSufficiency` now consumes the value object for operator-review decisions.
56. Handoff evidence package reads now expose a domain value object.
    `HandoffEvidencePackageView.coverage()` returns `HandoffEvidenceCoverage`, which carries continuation-state,
    workspace-edit output, reload-review, blocked continuation-match, reload anchor, and missing-review evidence
    decisions in one reusable read result. Existing package view methods such as `hasContinuationState()`,
    `producesWorkspaceEditPlan()`, `requiresReviewBeforeReload()`, `hasBlockedContinuationMatch()`,
    `reloadAnchorRef()`, and `reviewMissingEvidence()` remain compatibility wrappers. Handoff evidence rules now
    consume the value object for reusable reload/review decisions.
57. Agent Definition read decisions now expose domain value objects without changing the public snapshot contract.
    `AgentDefinitionModel.profile()` returns `DefinitionProfile`, which carries personal-override and scope coverage
    reads. `AgentDefinitionModel.instructionResolutionWithBase(...)` returns `InstructionResolution`, which carries
    effective instructions, whether they are inherited from the base agent, and whether the personal definition should
    be updated. Existing helper functions such as `resolvedInstructions(...)`, `isPersonalOverride(...)`, and
    `coversScope(...)` remain compatibility wrappers. `sync-agent-configuration-use-case` now consumes
    `InstructionResolution` instead of re-deriving the same string comparison inline.
58. Runtime Preparation material attachment reads now expose a domain value object.
    `PreparationMaterial.presence(requiredSlots)` returns `PreparationMaterialPresence`, which carries present slots,
    required missing slots, and common material predicates such as plan, configuration, gate, and clearance presence.
    Existing `hasPlan()`, `hasConfiguration()`, `hasGate()`, `hasClearance()`, and `missing(...)` methods remain
    compatibility wrappers. `RuntimePackageReadiness` and preparation policies now consume the value object instead of
    directly checking material snapshot fields or individual primitive predicates.
59. Workflow specification behavior reads now expose a domain value object.
    `WorkflowSpecModel.behavior()` returns `WorkflowSpecBehavior`, which carries approval, full-context pass,
    upstream-completion, dynamic-routing, and auto-routing decisions derived from the trigger/context/autoRoute spec.
    Existing predicate methods such as `requiresApproval()`, `isFullContextPass()`, `requiresUpstreamCompletion()`,
    `prefersDynamicRouting()`, and `allowsAutoRouting()` remain compatibility wrappers. `WorkflowRoutingPolicy` now
    consumes the value object for routing strategy decisions.
60. Runtime Governance decision effect reads now expose a domain value object.
    `Decision.effect()` returns `DecisionEffect`, which carries proceed, block, approval, review, negotiation, and
    revision effects for a gate decision. Existing predicate methods such as `canProceed()`, `blocks()`,
    `requiresApproval()`, `requiresReview()`, `requiresNegotiation()`, and `requiresRevision()` remain compatibility
    wrappers. `Gate`, `GateProgress`, and `DefaultGateProgressPolicy` now consume the value object instead of
    spreading raw decision-kind comparisons.
61. Execution Confidence task posture reads now expose a domain value object.
    `ConfidenceEvaluationContext.taskPosture()` returns `TaskConfidencePosture`, which carries task class,
    simple-answer, security-sensitive, and specialist-review judgments used by multiple confidence dimension
    evaluators and approval policy. Existing context predicates such as `isSimpleAnswer()`, `isSecuritySensitive()`,
    and `requiresSpecialistReview()` remain compatibility wrappers.
62. Runtime Capability approval exposure reads now expose a domain value object.
    `Contract.approvalExposure()`, `Grant.approvalExposure()`, and `Approval.openExposure()` return
    `ApprovalExposure`, which carries whether runtime approval is required and the domain reason for that requirement.
    Existing `requiresApproval()` and `isGranted()` methods remain compatibility wrappers. `ConfigurationApprovalRequirement`
    now consumes approval exposure value objects instead of re-deriving approval reasons from primitive flags.
63. Runtime Material handoff load reads now expose domain value objects.
    `HandoffContextLoadItem.role()` returns `HandoffContextLoadRole`, which carries whether a load item contributes
    initial handoff context. `HandoffContextLoadSet.presence()` returns `HandoffContextLoadPresence`, which carries
    explicit handoff context availability and initial context ref count. Existing `isInitialContext()` and
    `hasExplicitHandoffContext()` methods remain compatibility wrappers, and `HandoffPackageSufficiency` now consumes
    the presence value object for readiness status.
64. Runtime Quality dashboard reads now expose a domain value object without changing the dashboard snapshot contract.
    `HarnessDashboardState.from(dashboard)` carries urgent-signal presence, urgent-signal count, and focused module
    reads for `HarnessQualityDashboard`. Existing `hasUrgentSignals(...)` and `focusedModule(...)` functions remain
    compatibility wrappers over the value object.
65. Runtime Tooling MCP descriptor pin reads now expose a policy decision value object.
    `McpDescriptorPinPolicy.decision(...)` returns `McpDescriptorPinDecision`, which carries changed pin fields,
    approval requirement, and the domain reason for the selected MCP descriptor state. Existing
    `changedPins(...)` and `requiresApproval(...)` methods remain compatibility wrappers. The injected
    `McpDescriptorPinApproval` collaborator keeps `decision(...)` optional so existing composition roles that only
    implement the original methods remain compatible; `ToolCapabilityProvisioning` falls back to the existing methods
    when the richer decision is not provided.
66. Runtime Governance score reads now expose a domain value object.
    `Score.assessment()` returns `ScoreAssessment`, which carries score value, threshold presence, and threshold
    comparison as a reusable read result. Existing `isBelowThreshold()` remains a compatibility wrapper over the
    assessment value object.
67. Runtime Governance requirement reads now expose a domain value object.
    `Requirement.fulfillment()` returns `RequirementFulfillment`, which carries blocking, satisfied, open-blocking,
    and summary reads for a gate requirement. Existing `blocks()` and `isSatisfied()` remain compatibility wrappers.
    `GateProgress` and `DefaultGateProgressPolicy` now consume the value object instead of re-deriving open blocking
    state from primitive requirement fields.
68. Runtime Governance revision evidence reads now expose a domain value object.
    `Revision.evidence()` returns `RevisionEvidence`, which carries the evidence reference and whether the revision
    identifies repair evidence. Existing `hasEvidenceRef()` remains a compatibility wrapper, and `Gate` now consumes
    the value object when enforcing revision evidence invariants.
69. Runtime Material context inspection payload coverage now exposes a domain value object.
    `RuntimeContextPayloadCoverage.inspect(...)` carries loaded instruction payload coverage and the handoff payload
    deficiency decision used by `RuntimeContextInspection`. The public inspection report shape remains unchanged, while
    the handoff missing-context rule now consumes the value object instead of a file-local primitive helper.
70. Runtime Material context package load coverage now exposes a domain value object.
    `ContextPackage.loadCoverage()` returns `ContextPackageLoadCoverage`, which carries load count, required load ids,
    and failed load ids as a reusable read result. Existing `loadCount()`, `requiredLoadIds()`, and `failedLoadIds()`
    remain compatibility wrappers over the value object.
71. Runtime Collaboration agent usage reads now expose a domain value object.
    `Collaboration.agentUsage()` returns `CollaborationAgentUsage`, which carries used registered agent ids and exposes
    inclusion and snapshot reads for collaboration planning. Existing `usedAgentIds()` remains a compatibility wrapper,
    and `DefaultCollaborationPlanning` now consumes the value object instead of asking the root for the raw set directly.
72. Workflow Declaration review escalation now exposes a policy decision value object.
    `DynamicWorkflowReviewEscalationPolicy.decisionFor(...)` returns `DynamicWorkflowReviewEscalationDecision`, which
    carries both the review-planning decision and the domain reason for that decision. Existing `shouldPlanReview(...)`
    remains a compatibility wrapper, and runtime preparation now consumes the richer decision when the collaborator
    provides it while falling back to the boolean wrapper for older implementations.
73. Runtime Improvement auto-apply eligibility now exposes a policy decision value object.
    `autoApplyEligibility(...)` returns `AutoApplyEligibility`, which carries whether a proposal can be auto-applied and
    the domain reason when it cannot. Existing `autoApplyEligible(...)` remains a compatibility wrapper, and
    `AutoApplyImprovementSelection` now uses `Proposal.settlement()` plus the eligibility value object instead of reading
    proposal status and eligibility as primitive booleans.
74. Runtime Session companion context presence now exposes a domain value object.
    `CompanionAgentContextPresence.from(...)` carries whether a companion turn has selected context and renders the
    selected-context message used by `CompanionAgentTurnPreparationPlan`. The companion turn output contract remains
    unchanged, while the missing-context read is now reusable inside the runtime-session domain.
75. Runtime Session negotiation stance now exposes a domain value object.
    `RuntimeNegotiationEvidenceSet.stanceDecision(...)` returns `RuntimeNegotiationStance`, which carries both the
    proposal stance and the domain reason derived from consensus, evidence, output, or policy blocks. Existing
    `stance(...)` remains a compatibility wrapper, and session opening now consumes the richer stance decision while
    preserving the public negotiation proposal snapshot shape.
76. Runtime Observation driver trace classification now exposes a domain value object.
    `RuntimeDriverTraceEventProfile.from(...)` carries the provider-neutral trace classification for source driver
    events, including tool-call name/status or model-trace label. Existing `RuntimeDriverEventProjection.fromTraceEvent(...)`
    keeps returning the same projected runtime event shape while consuming the reusable profile value object.
77. Runtime Material context package handoff state now exposes a domain value object.
    `ContextPackage.handoffState()` returns `ContextPackageHandoffState`, which carries handoff presence, status,
    continuation state, context reference counts, and status-specific decisions such as context or approval needs.
    Existing `handoffStatus()` remains a compatibility wrapper, and `RuntimePreparationTrace.contextAssembly(...)`
    consumes the richer handoff state value object instead of re-reading the raw handoff status.
78. Runtime Material context package reload state now exposes a domain value object.
    `ContextPackage.reloadState()` returns `ContextPackageReloadState`, which carries reload request ids, request count,
    include/exclude counts, and operator-review need as a reusable read result. Existing `reloadRequestIds()` and
    `requiresOperatorReview()` remain compatibility wrappers, and `RuntimePreparationTrace.contextAssembly(...)`
    consumes the richer reload state value object when summarizing context assembly.
79. Runtime Preparation package policy now exposes rejection kind in its decision value object.
    `PreparationPackageDecision` now carries a domain `kind` for accepted, blocked issue, state-not-ready, or missing
    configuration outcomes. Existing `accepted()` remains the compatibility read, while `blockedByIssue()`,
    `stateNotReady()`, and `missingConfiguration()` let module-internal collaborators reuse the policy meaning without
    re-parsing reason text or duplicating primitive condition checks.
80. Runtime Quality profile assessment now exposes a domain-named aggregate read value object.
    `QualityProfile.assessment()` returns `QualityProfileAssessment`, which carries blocking signal ids and pending
    proposal ids as a reusable quality read result. Existing `state()`, `hasBlockingSignals(...)`, and
    `isImprovable(...)` remain compatibility wrappers while module-internal callers can consume the assessment value
    object directly instead of reading primitive state flags.
81. Runtime Governance progress policy now exposes rejection kind in its decision value object.
    `GateProgressDecision` now carries a domain `kind` for accepted, open blocking requirement, or waiting gate
    decision outcomes. Existing `accepted()` and `reasons()` remain compatibility reads, while
    `openBlockingRequirement()` and `decisionWaiting()` let collaborators reuse progress policy meaning without
    inspecting reason text or duplicating gate-progress conditions.
82. Runtime Session output requirement now exposes verification evidence as a domain read.
    `RuntimeOutputRequirement.verificationEvidenceIds()` carries the evidence id emitted when an output contract
    requires verification, and `RuntimeExecutionPlan.outputRequirement()` exposes the same domain value object from
    the execution plan root. Existing output contract boolean helpers remain compatibility wrappers, while dynamic
    workflow evidence compilation can consume the requirement value object instead of re-creating output-contract
    evidence ids beside the verification decision.
83. Runtime Confidence task profile context requirements now expose a domain value object.
    `RuntimeTaskProfileModel.contextRequirement()` returns `RuntimeContextRequirement`, which carries required context
    kinds, count, and fallback selection behavior for collaboration planning. Existing `requiredContextKinds()` remains
    a compatibility wrapper, while domain-complexity workflow evidence now consumes the value object instead of handling
    raw context-kind arrays directly.
84. Runtime Material handoff package plan readiness now exposes the same domain value object as materialized packages.
    `HandoffPackagePlan.readiness()` returns `HandoffPackageReadiness`, which carries ready/context/approval/blocker
    meaning before the plan is materialized. Existing `status()` remains a compatibility wrapper, while runtime assembly
    and runtime tool projection now consume the readiness value object instead of comparing raw handoff status strings
    for approval requirements.
85. Runtime Confidence handoff carryover need now exposes a domain value object.
    `RuntimeTaskProfileDerivation.handoffCarryoverNeed()` returns `HandoffCarryoverNeed`, which carries whether the
    handoff state requires reload/carryover repair before confidence context risk is produced. The public
    `RuntimeTaskProfile.contextRisk.handoffReloadRequired` field remains unchanged, while the status comparison is kept
    behind a reusable confidence-domain read object.
86. Runtime Confidence approval demand now exposes a domain value object.
    `RuntimeTaskProfileDerivation.approvalDemand()` returns `RuntimeApprovalDemand`, which carries approval-required
    capability refs and their count from tool, MCP, and assistant hook material. The public
    `RuntimeToolRiskProfile.approvalRequiredCapabilities` array remains unchanged, while the repeated
    `requires_approval` status interpretation is now kept behind a reusable confidence-domain read object.
87. Runtime Confidence capability demand is now exposed directly from profile derivation.
    `RuntimeTaskProfileDerivation.capabilityDemand()` returns the existing `RuntimeCapabilityDemand` value object before
    a public `RuntimeTaskProfile` snapshot is produced. The public `requiredCapabilities` field remains unchanged, while
    derivation callers can reuse the capability-demand meaning without reconstructing it from the profile snapshot.
88. Runtime Confidence context requirement is now exposed directly from profile derivation.
    `RuntimeTaskProfileDerivation.contextRequirement()` returns the existing `RuntimeContextRequirement` value object
    before a public `RuntimeTaskProfile` snapshot is produced. The public `requiredContextKinds` field remains unchanged,
    while derivation callers can reuse required-context meaning without reconstructing it from the profile snapshot.
89. Runtime Observation handoff trace status now reuses handoff package readiness.
    `RuntimePreparationTrace.handoffPackage(...)` and `RuntimePreparationTrace.handoff(...)` now rehydrate the
    `HandoffPackage` aggregate and consume `HandoffPackageReadiness` instead of re-interpreting package status strings
    directly. Existing trace status semantics are preserved, including the historical continuation trace behavior for
    approval-needed packages.
90. Runtime Observation handoff reload traces now reuse handoff reload requirements.
    `RuntimePreparationTrace.handoffReloadLoaded(...)` and `RuntimePreparationTrace.handoffReloadDeferred(...)` now use
    `HandoffReloadPlanPolicy.requirement()` instead of reading reload plan arrays and operator-review flags directly.
    Existing trace summary and detail shapes are preserved while reload request, include/exclude, required context, and
    operator-review meaning stay behind the handoff-domain value object.
91. Runtime Driver initial handoff reload events now reuse handoff reload requirements.
    `DefaultRuntimeDriverInitialEventProjector` now uses `HandoffReloadPlanPolicy.requirement().hasReloadRequests()`
    before emitting loaded or deferred reload events instead of checking raw `requestIds.length`. The driver event shape
    remains unchanged, while event eligibility now shares the same handoff-domain reload requirement semantics as
    preparation trace projection.
92. Runtime Preparation trace projector now reuses handoff reload requirements.
    `projectRuntimePreparationTrace(...)` now uses `HandoffReloadPlanPolicy.requirement().hasReloadRequests()` before
    adding deferred handoff reload traces. Existing trace projection output is preserved while deferred reload eligibility
    shares the same handoff-domain value object as runtime driver initial events and trace item projection.
93. Workflow Declaration execution preparation now exposes companion run preparation readiness as a domain value object.
    `DynamicWorkflowExecutionPreparationPlan.readiness()` returns `ExecutionPreparationReadiness`, carrying workflow ids,
    materialization state, companion node count, preparation eligibility, and the preserved preparation status. `prepare()`
    now consumes this VO instead of deriving output status directly from raw workflow status and companion plan count,
    while preserving skipped output identifiers for blocked workflows.
94. Runtime Capability access now expresses load status semantics as a domain value object.
    `ToolCapabilityDecision` carries whether a capability participates in selection, blocks a tool capability, or requires
    approval from a `ToolCapabilityDecisionStatus`. `ToolCapabilityAccess` now consumes this VO instead of scattering raw
    status helper functions, while preserving the existing behavior where `blocked` remains selectable but is also reported
    as blocked.
95. Runtime Capability grant preparation now expresses grant source admission as a domain value object.
    `CapabilityGrantSourceDecision` carries whether a provider-neutral capability source can become a `Grant` and whether
    the resulting grant requires approval. `DefaultCapabilityGrantPreparation` now asks this VO for admission and approval
    meaning instead of directly comparing raw status strings, while preserving existing grant preparation output.
96. Runtime Session companion turn preparation now exposes selected context presence through the root.
    `CompanionAgentTurnPreparationPlan.contextPresence()` returns the existing `CompanionAgentContextPresence` value object,
    and `prepare()` consumes the same read instead of constructing it locally. This keeps selected-context presence reusable
    from the preparation root while preserving the companion turn chat input output.
97. Runtime Session execution plan now exposes agent assignment as a domain value object.
    `RuntimeExecutionPlan.agentAssignment()` returns `RuntimeAgentAssignment`, carrying the assigned agent id, cloned agent
    claim, and whether the plan is using the dynamic fallback assignment. Existing `assignedAgentId()` and `agentClaim()`
    remain compatibility wrappers around the VO while preserving the runtime execution snapshot shape.
98. Runtime Session execution plan now exposes model choice as a domain value object.
    `RuntimeExecutionPlan.modelChoice()` returns `RuntimeModelChoice`, carrying provider/model selection and whether each
    value is explicitly present. Existing `modelSelection()` remains a compatibility wrapper around the VO while preserving
    the runtime execution snapshot and public model-selection output shape.
99. Runtime Session execution plan now exposes orchestration scope as a domain value object.
    `RuntimeExecutionPlan.orchestrationScope()` returns `RuntimeOrchestrationScope`, carrying work areas, bound flows,
    primary flow, and whether those scopes are present. `toSnapshot()` now uses the VO for isolated orchestrator projection
    while preserving the public runtime execution snapshot shape.
100. Runtime Session negotiation opening now exposes its opening collaboration as a domain value object.
    `RuntimeNegotiationSessionOpening.openingPlan()` returns `RuntimeNegotiationOpeningPlan`, carrying decision owner,
    recommended action, participant count, proposal count, and an isolated session snapshot. Existing `snapshot()` remains
    a compatibility wrapper around the VO, preserving the negotiation session output while allowing module collaborators
    to reuse opening-plan meaning without rebuilding it from raw snapshot arrays.
101. Agent Definition scope coverage now exposes scope matching as a domain value object.
    `AgentDefinitionModel.scopeCoverage(...)` and `DefinitionProfile.scopeCoverage(...)` return
    `DefinitionScopeCoverage`, carrying the requested scope id, coverage decision, and isolated available scope list.
    Existing `coversScope(...)` methods and helper functions remain compatibility wrappers around the VO, preserving
    current behavior while making agent scope coverage reusable without raw boolean-only reads.
102. Runtime Material context inspection now exposes inspection results as a domain value object.
    `RuntimeContextInspection.inspectionOutcome()` returns `RuntimeContextInspectionOutcome`, carrying inspection status,
    missing/risky/misplaced context counts, exceeded budget kind count, deficiency state, and an isolated report projection.
    Existing `toReport()` remains a compatibility wrapper around the VO, preserving the public inspection report contract
    while allowing module collaborators to reuse inspection outcome meaning without copying report arrays directly.
103. Runtime Material context sufficiency review now exposes reviewer flow as a domain value object.
    `ContextSufficiencyReview.reviewPlan()` returns `ContextSufficiencyReviewPlan`, carrying review requirement,
    deterministic immediate verdict, isolated reviewer request, and reviewed-verdict projection. Existing
    `requiresReviewer()`, `immediateVerdict()`, `reviewerRequest()`, and `reviewedVerdict(...)` remain compatibility
    wrappers around the plan while `evaluateContextSufficiency` consumes the plan directly. `ContextReviewRequirement`
    also supports snapshot rehydration so the plan preserves requirement meaning without reconstructing an inspection
    report only for read projection.
104. Execution Confidence consensus evaluation now exposes its report as a domain value object.
    `ConsensusEvaluation.outcome()` returns `ConsensusEvaluationOutcome`, carrying agreement, quorum, dissent,
    unresolved risk, decision, recommendation, and domain meaning such as approval-gate, context-request, and stop
    decisions. Existing `report()` remains a compatibility wrapper around the outcome projection, and
    `validateAgentConsensus` now consumes the outcome directly before returning the public `ConsensusReport`.
105. Execution Confidence consensus merge now exposes final merge meaning as a domain value object.
    `ConsensusMerge.outcome()` returns `ConsensusMergeOutcome`, carrying the final action, answer, summary, and
    domain decisions for approval gate, stop, and context request. Existing `decision()` remains a compatibility
    wrapper around the outcome projection, and `mergeDynamicWorkflowConsensus` consumes the outcome before returning
    the public merge decision contract.
106. Handoff evidence gate evaluation now exposes report meaning as a domain value object.
    `HandoffEvidenceGateEvaluator.outcome(...)` returns `HandoffEvidenceGateOutcome`, carrying gate status,
    recommended action, reload requests, missing evidence, and domain decisions for pass, context reload, and handoff
    review. Existing `evaluate(...)` remains a compatibility wrapper around the outcome report projection, and the
    `evaluateHandoffEvidenceGate` use-case consumes the outcome before returning the public gate report.
107. Runtime Improvement auto-apply selection now exposes selection results as a domain value object.
    `AutoApplyImprovementSelection.selection()` returns `AutoApplyImprovementSelectionOutcome`, carrying applied and
    skipped proposal ids plus reusable read decisions for whether any proposals were applied or skipped. Existing
    `select()` remains a compatibility wrapper around the outcome snapshot, and `autoApplyImprovement` consumes the
    outcome before returning the public auto-apply result.
108. Runtime Improvement rollback planning now exposes restoration results as a domain value object.
    `AppliedImprovementRollbackPlan.restoration()` returns `AppliedImprovementRollbackOutcome`, carrying workflow
    rollback, agent rollback, and profile update availability plus the existing application projection. Existing
    `restore()` remains a compatibility wrapper around the outcome application projection, and `rollbackImprovement`
    consumes the outcome before persisting restored snapshots.
109. Runtime Session companion turn preparation now exposes prepared turn output as a domain value object.
    `CompanionAgentTurnPreparationPlan.preparedTurn()` returns `CompanionAgentPreparedTurn`, carrying isolated chat
    input, trace summary, and output summary. Existing `prepare()` remains a compatibility wrapper around the prepared
    turn snapshot, and `prepareCompanionAgentTurn` consumes the prepared turn before projecting to the public workflow
    chat input contract.
110. Workflow Declaration dynamic workflow execution preparation now exposes prepared execution as a domain value object.
    `DynamicWorkflowExecutionPreparationPlan.preparedExecution()` returns `DynamicWorkflowPreparedExecution`, carrying
    preparation status, companion run count, isolated companion run plans, and the existing execution preparation
    snapshot projection. Existing `prepare()` remains a compatibility wrapper around the prepared execution snapshot,
    and `prepareDynamicWorkflowExecution` consumes the prepared execution before returning the public preparation
    contract.
111. Runtime Material context inspection use-case now consumes the inspection outcome value object directly.
    `inspectContext` asks `RuntimeContextInspection.inspectionOutcome()` for the reusable domain read result before
    projecting it to the public `ContextInspectionReport`. This keeps the existing inbound output contract unchanged
    while avoiding application-level reliance on the compatibility `toReport()` wrapper.
112. Runtime Governance gate progress now carries the interruption reason used by runtime preparation.
    `GateProgress.primaryReason()` exposes the first domain waiting reason without reopening `Gate.decision()`.
    `DefaultRuntimePreparationLifecyclePreparer` now derives clearance interruption material from `GateProgress`, so
    the application collaborator consumes the reusable governance read value object instead of combining gate
    primitive reads itself.
113. Handoff start readiness now exposes start permission as a domain value object.
    `HandoffPackageStartReadiness.permission()` returns `HandoffPackageStartPermission`, carrying allow/block,
    reason, trace labels, and reusable `allowed()`/`blocked()` decisions. Existing `evaluate()` remains a compatibility
    wrapper around the permission snapshot, and `validateBeforeSubagentStart` now consumes the permission object before
    projecting the runtime policy hook result.
114. Execution Confidence runtime task profile derivation now exposes the derived profile as a domain value object.
    `RuntimeTaskProfileDerivation.taskProfile()` returns `RuntimeTaskProfileModel`, allowing application collaborators
    to reuse profile behavior such as capability demand, context requirement, tool exposure, context need, verification
    need, and knowledge evidence decisions before projecting the public `RuntimeTaskProfile` snapshot. Existing
    `toProfile()` remains a compatibility wrapper around `taskProfile().snapshot()`.
115. Workflow Declaration dynamic workflow validation now exposes validation meaning as a domain value object.
    `DynamicWorkflowPlanValidation.outcome(...)` returns `DynamicWorkflowPlanValidationOutcome`, carrying validation
    status, blocked/warning decisions, finding count, accepted/blocked node ids, materialization readiness, and the
    existing validation report projection. Existing `evaluate(...)` remains a compatibility wrapper around the outcome
    report, and the validation use-case consumes the outcome before returning the public validation report.
116. Handoff package sufficiency now exposes package readiness as a reusable domain value object.
    `HandoffPackageSufficiency.readiness()` returns `HandoffPackageReadiness`, carrying status, blocker list, and
    ready/context/approval decisions. Existing `status` and `blockers` fields remain compatible, while
    `HandoffPackagePlanBuilder` now consumes the readiness object before projecting the public handoff planning summary
    and sufficiency output.
117. Execution Confidence evaluation now exposes confidence meaning as a domain value object.
    `ExecutionConfidenceEvaluator.outcome(...)` returns `ExecutionConfidenceOutcome`, carrying the decision, score,
    threshold, approval/context/spawn/stop decisions, and an isolated report projection. Existing `evaluate(...)`
    remains a compatibility wrapper around `outcome(...).report()`, and the inbound use-case consumes the outcome before
    returning the public `ExecutionConfidenceReport`.
118. Runtime Session output generation selection now consumes the output requirement value object in runtime drivers.
    `LocalCliAgentRuntimeDriver`, `OpenAIAgentsRuntimeDriver`, and `StrandsAgentsRuntimeDriver` ask
    `RuntimeOutputContractModel.requirement()` for `RuntimeOutputRequirement` before choosing structured generation.
    Existing `requiresStructuredGeneration()` remains a compatibility wrapper, while provider adapters now follow the
    domain read-object pattern when projecting execution behavior.
119. Handoff package sufficiency now keeps its internal blocker collection encapsulated.
    `HandoffPackageSufficiency` stores status and blockers in private fields, preserves the existing `status` and
    `blockers` property accessors for compatibility, and returns cloned blocker arrays so callers cannot mutate
    sufficiency state outside the handoff domain object.
120. Dynamic workflow role need models now keep role evidence and requirement arrays encapsulated.
    `DynamicWorkflowRoleNeedModel` clones its input snapshot, returns cloned `requiredContextKinds`, and projects
    `toDto()` as an isolated DTO. This keeps role-purpose behavior reusable while preventing callers from mutating
    evidence ids, required capabilities, or required context kinds through read projections.
121. Handoff package planning now keeps selected context, revision, and reload material isolated across read and
    materialization paths. `HandoffPackagePlan.selectedContext()` returns cloned context buckets, and
    `HandoffPackagePlan.materialize(...)`, `HandoffPackage.fromSnapshot(...)`, and `HandoffPackage.toSnapshot()` clone
    revision and reload plan material. This keeps Runtime Material handoff snapshots safe for reuse by other module
    collaborators without leaking mutable package internals.
122. Handoff continuation state now keeps continuation snapshots and context refs isolated.
    `HandoffContinuationState.from(...)` clones its source state, while `reuseReview()`, `contextRefs()`, and
    `toSnapshot()` return cloned context refs, decisions, blockers, next actions, and revision changes. This keeps
    continuation material reusable across handoff planning, context bucketing, and reload decisions without exposing
    mutable continuation internals.
123. Handoff continuation review now preserves property access while returning isolated read projections.
    `HandoffContinuationReview.review` and `HandoffContinuationReview.refs` are exposed through getters that clone the
    stored review value object and context refs on each access. Existing callers can keep using the same property names,
    while handoff planning and diagnosis no longer share mutable review/ref arrays with external consumers.
124. Runtime Material context support and sufficiency review now isolate reusable read material.
    `ContextPackageSupport` array reads now return cloned collections, and `ContextSufficiencyReview.from(...)` clones
    its source input before deriving review requirements, reviewer requests, and verdicts. This keeps context support
    and review planning reusable without letting external fixture or caller mutations alter the domain read objects.
125. Runtime Collaboration workflow composition now keeps blocking reasons isolated.
    `WorkflowComposition.blockingReasons()` returns a cloned collection while `snapshot()` already preserves an
    isolated projection. This keeps workflow composition decisions reusable by collaboration planning without exposing
    mutable decision reason arrays.
126. Runtime Governance gate aggregate now owns accepted entities instead of sharing caller-owned instances.
    `Gate` clones `Signal`, `Requirement`, `Revision`, and `Decision` inputs during creation and when recording,
    requiring, revising, passing, or blocking. This preserves the Gate aggregate boundary so caller-side mutations to
    accepted requirements cannot satisfy or alter the gate outside root-controlled transitions.
127. Runtime Capability configuration aggregate now owns accepted configuration parts.
    `Configuration` clones `Grant`, `Approval`, `Boundary`, `Contract`, and `CapabilityLink` inputs during creation and
    state transitions. This is especially important for mutable approval entities: caller-side `grant()` calls on an
    approval instance can no longer satisfy approvals inside the configuration aggregate outside root-controlled
    transitions.
128. Runtime Execution plan snapshots now isolate tool policy material.
    `RuntimeExecutionPlan.fromSnapshot(...)` and `toSnapshot()` deep-clone JSON-like `toolPolicy` data while preserving
    the existing generic public contract. This keeps execution planning stable when caller-owned policy objects or
    returned snapshots are mutated in tests, adapters, or application orchestration.
129. Companion agent turn preparation now owns selected context, dynamic-agent descriptors, and runtime option material.
    `CompanionAgentTurnPreparationPlan.from(...)` clones context items, dynamic agent arrays, tool policy, and runtime
    sandbox data, while prepared turn snapshots clone chat input runtime options. This preserves the preparation root's
    boundary before projecting provider-neutral chat input for companion agent execution.
130. Runtime Improvement proposals now own nested target material.
    `Proposal.propose(...)`, `Proposal.rehydrate(...)`, and `Proposal.snapshot()` clone signal ids and improvement
    targets, including nested quality-gate config records. This keeps the proposal aggregate from sharing mutable
    target state with application callers or snapshot consumers.
131. Runtime Quality profiles now own accepted observations, gates, and proposals.
    `QualityProfile` clones observations, signals, gates, and proposals during rehydration, mutation, replacement, and
    snapshot projection. This keeps quality assessment and improvement collaboration stable when observation arrays,
    policy evidence, gate config, or proposal targets are mutated outside the aggregate boundary.
132. Runtime Observation trace projections now isolate evidence detail payloads.
    `RuntimePreparationTrace` clones trace `detail` payloads for context assembly, handoff, guardrail, inspection,
    confidence, and dynamic workflow projections, while `RuntimeDriverEventProjection` clones source event details and
    completed outputs. This keeps observation evidence reusable by governance, quality, and improvement collaborators
    without sharing mutable provider or preparation payloads.
133. Runtime Observation agent execution traces now behave as isolated trace values.
    `appendTraceEvent(...)`, `completeTrace(...)`, and `cloneAgentExecutionTrace(...)` clone trace events and tool-call
    argument payloads, while the in-memory trace repository clones traces on save and find. This preserves the existing
    functional trace API until a future `Timeline` aggregate is introduced, but prevents stored observation evidence
    from sharing mutable event payloads with adapters or callers.
134. Runtime Material handoff evidence views now own package snapshots and trace facts.
    `HandoffEvidenceTraceSet.from(...)` clones trace facts, and `HandoffEvidencePackageView.from(...)` clones the
    handoff package snapshot while keeping existing `snapshot` property access through an isolated getter. This keeps
    evidence coverage and reload/review decisions stable even when caller-owned handoff snapshots or returned package
    view snapshots are mutated outside the evidence gate collaboration.
135. Runtime Capability provisioning plans now isolate nested tool material.
    `ToolCapabilityProvisioning.plan(...)` clones skill and assistant hook policy overlays plus MCP capability
    snapshots, while `capabilitySetSnapshot(...)` returns cloned plan material before deriving access decisions. This
    keeps capability provisioning as a reusable domain-service result without sharing mutable agent artifact refs,
    descriptor capability arrays, or returned snapshot arrays with application callers.
136. Runtime Material handoff readiness values now isolate package snapshots and blocker reads.
    `HandoffPackageStartReadiness.from(...)` clones the provided handoff package snapshot before evaluating start
    permission, and `HandoffPackageReadiness.blockers()` now returns cloned blocker collections. `HandoffPackage`
    rehydration and snapshot projection now share the same package snapshot clone helper, keeping handoff readiness,
    package reads, and start-permission checks stable even when caller-owned package snapshots or returned blocker
    arrays are mutated outside the handoff domain.
137. Runtime Preparation material plans now preserve root targeting and source isolation.
    `RuntimePreparationMaterialPlan.from(...)` clones nested clearance material, and `snapshot()` uses the same clone
    path so returned material plan snapshots cannot mutate the domain value object. `RuntimePreparation.acceptMaterialPlan(...)`
    now verifies that a material plan targets the current preparation root as well as the admitted plan, keeping
    prepared material application behind the aggregate root boundary.
138. Runtime Governance gate material preparation now owns source evidence before decision material is built.
    `DefaultGateMaterialPreparation.prepare(...)` clones confidence evidence arrays and blocking guardrail material before
    producing signals and the initial decision. This keeps gate material preparation stable when caller-owned confidence
    or guardrail DTOs are mutated after preparation, while preserving the `GateFactory` rule that factories only create
    the `Gate` aggregate root from already prepared material.
139. Runtime Collaboration now owns accepted collaboration entities through clone-on-accept.
    `Collaboration` clones accepted participants, steps, links, checkpoints, and rejections before storing them in the
    aggregate root. Snapshot projection remains isolated, and tests now cover that external snapshot mutation cannot
    change agent usage, step context requirements, checkpoint reasons, or rejected-option reasons inside the root.
140. Runtime Improvement applied plans now own proposal, date, target, and rollback material.
    `AppliedImprovementPlan` clones accepted proposals and applied timestamps before deriving application material, and
    `AppliedImprovementRollbackPlan`/`AppliedImprovementRollbackOutcome` now clone rollback records, workflow
    declarations, agent definitions, quality profiles, dates, and nested quality-gate config records. Tests now cover
    that mutating caller-owned proposal/date material or returned applied snapshots cannot change later application or
    rollback projections.
141. Runtime Execution plans now isolate mutable date values inside generic tool policy material.
    `RuntimeExecutionPlan.fromSnapshot(...)` and `toSnapshot()` already deep-cloned JSON-like tool policy structures;
    the clone boundary now also copies `Date` values before storing or projecting the provider-neutral execution plan.
    The runtime execution plan test now mutates source and returned date values to verify later snapshots remain stable.
142. Runtime negotiation opening plans now own source and proposal payload material.
    `RuntimeNegotiationSessionOpening.forRequest(...)` clones trigger, consensus, guardrail, evidence, participant run,
    trace id, and nested run-output payload material before deriving the opening plan. `RuntimeNegotiationOpeningPlan`
    snapshots also clone unknown response and suggested-change payloads, including nested dates. Tests now mutate the
    original opening source and returned proposal payloads to verify later session snapshots remain stable.
143. Runtime driver result collection now owns provider event and output payload material.
    `DefaultRuntimeDriverResultCollector.collect(...)` clones each streamed runtime driver event as it is collected,
    clones `output_created` payloads separately from the event list, and returns isolated output/events in the final
    result. Initial and workflow-AI event projectors also clone projected runtime events before handing them to drivers.
    Tests now mutate yielded structured output payloads and returned event payloads to verify result output remains
    stable, including nested date values.
144. Runtime Preparation trace details now own nested handoff and reload material.
    `RuntimePreparationTrace` now clones handoff continuation details, handoff package/revision summaries, reload-loaded
    details, deferred reload details, and reload-request details before returning trace items. Tests now mutate source
    handoff snapshots, source reload requests, and returned trace detail objects to verify later trace projections remain
    stable. A separate `Timeline` root was not introduced in this slice because that would be a model-level addition.
145. Agent runtime public facade imports are now guarded by root governance fitness.
    `feature-public-import-fitness` now treats `@collab/feature-agent-runtime` and `@collab/feature-conversation`
    package imports as an explicit allowlist: external consumers may use only `inbound`, `read-model`, or `composition`
    subpaths. Root package imports and arbitrary deep imports into application/domain/adapters are rejected, which keeps
    the domain collaboration refactor from leaking internal aggregate, policy, factory, or adapter files across module
    boundaries.
146. Dynamic workflow execution preparation now owns caller-provided workflow and context material.
    `DynamicWorkflowExecutionPreparationPlan.from(...)` clones materialized workflow nodes, edges, validation reports,
    dynamic-agent descriptors, primary-run summaries, and context seeds before deriving readiness or companion run plans.
    This keeps the Runtime Collaboration/Execution preparation root stable when caller-owned workflow material is
    mutated after planning, while preserving the reusable `ExecutionPreparationReadiness` value object as the read model
    for companion-run preparation decisions.
147. Runtime output contracts now isolate schema and structured output material.
    `RuntimeOutputContractModel` clones accepted contract snapshots, structured schemas, runtime DTO schemas, and
    structured output values before storing or projecting them. The reusable `RuntimeOutputRequirement` value object
    remains the domain read result for structured-generation, approval, verification, and expected-output decisions,
    while schema/value projections can no longer be mutated by caller-owned source objects or returned DTO references.
148. Runtime execution plans now expose output decisions through a domain value object.
    `RuntimeExecutionPlan.output()` returns `RuntimeExecutionOutput`, which owns the execution output contract and its
    `RuntimeOutputRequirement` read result. The existing `outputContract()` and `outputRequirement()` methods now act as
    compatibility wrappers over that value object, preserving public snapshots while giving module-internal collaborators
    a domain-named read model for expected-output and verification decisions.
149. Runtime negotiation opening plans now expose opening state through a domain value object.
    `RuntimeNegotiationOpeningPlan.openingSummary()` returns `RuntimeNegotiationOpeningSummary`, which owns the decision
    owner, recommended action, participant count, proposal count, and user-decision requirement for a newly opened
    negotiation. Existing primitive read methods remain compatibility wrappers over this value object, keeping the
    session snapshot unchanged while making negotiation opening status reusable inside the runtime-session domain.
150. Runtime Collaboration spawn budget judgment now returns a policy decision value object.
    `SpawnBudgetPolicy.decisionFor(...)` accepts the `WorkflowComposition` value object and returns
    `CompanionSpawnBudgetDecision`, which owns companion count, step count, limit material, admission status, and
    rejection reason. `DefaultCollaborationPlanning` now uses that decision object instead of reconstructing primitive
    budget facts itself, while `canAddCompanion(...)` remains as a compatibility wrapper for existing callers.
151. Runtime Collaboration primary coverage judgment now returns a policy decision value object.
    `PrimaryCoveragePolicy.decisionFor(...)` returns `PrimaryAgentCoverageDecision`, which owns the primary coverage
    ratio, threshold, admission status, and rejection reason. `DefaultCollaborationPlanning` now asks that decision
    object whether the primary agent covers a role need, while `covers(...)` remains as a compatibility wrapper for
    existing callers.
152. Runtime Collaboration registered-agent selection now returns a policy decision value object.
    `RegisteredCoveragePolicy.decisionFor(...)` returns `RegisteredAgentSelectionDecision`, which owns the registered
    coverage threshold, candidate count, selected agent identity, selected score, and rejection reason. The selection
    candidate is defensively cloned so application collaboration planning cannot mutate policy-owned read material.
    `bestCandidate(...)` remains as a compatibility wrapper, while `DefaultCollaborationPlanning` now consumes the
    decision object directly.
153. Dynamic Workflow planning decisions now return a domain choice value object.
    `DynamicWorkflowDecisionPolicy.choiceFor(...)` returns `DynamicWorkflowPlanningChoice`, which owns the chosen
    workflow decision, domain reason, node count, and rejected-option count. `decide(...)` remains as a compatibility
    wrapper for callers that still need the primitive public decision value, while `DynamicWorkflowPlanningSession`
    now uses the richer choice object before projecting the existing `DynamicWorkflowPlan` output.
154. Runtime dynamic workflow review escalation now requires the domain decision contract.
    `RuntimeDynamicWorkflowReviewEscalation` now requires `decisionFor(...)` and no longer exposes the primitive
    `shouldPlanReview(...)` contract to `DefaultRuntimeDynamicWorkflowPreparer`. The domain
    `DynamicWorkflowReviewEscalationDecision` remains the single application collaboration read object for review
    workflow escalation, while `DynamicWorkflowReviewEscalationPolicy.shouldPlanReview(...)` stays only as a domain
    compatibility wrapper for existing direct callers.
155. Runtime Improvement target resolution now has a reusable domain read value object.
    `AppliedImprovementPlan.targetResolution()` returns `AppliedImprovementTargetResolution`, which owns the workflow
    declaration requirement, agent definition requirement, and target ids needed to apply an accepted proposal. The
    apply-improvement use case now resolves repositories from this value object instead of interpreting the raw
    `targetRequirements()` object directly. `targetRequirements()` remains as a compatibility wrapper for existing
    direct callers.
156. Runtime Preparation material plan clearance now has a reusable domain read value object.
    `RuntimePreparationMaterialPlan.clearanceOutcome()` returns `RuntimePreparationClearance`, which owns the clearance
    proceeding state, interrupted state, and interruption reason before the `RuntimePreparation` aggregate applies the
    material plan. `clearanceInput()` remains as a compatibility wrapper over the value object, while
    `RuntimePreparation.acceptMaterialPlan(...)` now applies clearance from the richer domain read object.
157. Runtime execution plans now expose execution start readiness through a domain value object.
    `RuntimeExecutionPlan.executionReadiness()` returns `RuntimeExecutionReadiness`, which owns the agent assignment,
    model choice, workspace requirement, output requirement, start permission, and readiness issues for a provider-neutral
    runtime request. The existing `requiresWorkspace()` method remains a compatibility wrapper over that value object,
    preserving public behavior while making execution start material reusable inside the runtime-session domain.
158. Handoff continuation state reuse now exposes review material through a domain value object.
    `HandoffContinuationState.reuseReviewOutcome()` returns `ContinuationReuseReview`, which owns the continuation
    reuse status, score, reusable context, rejected context, blockers, and reasons. The existing `reuseReview(...)`
    method and `evaluateContinuationStateReuse(...)` function remain compatibility wrappers that project the value
    object snapshot, preserving handoff package and inbound port contracts while making the continuation reuse result
    reusable inside the handoff domain.
159. Harness quality assessment now exposes assessment material through a domain result value object.
    `HarnessQualityAssessment.assessmentOutcome()` returns `HarnessQualityAssessmentOutcome`, which owns the computed
    heatmap, dashboard, focused module, and critical-signal presence for quality observation. The existing `assess()`
    method remains a compatibility wrapper that projects the outcome snapshot, while `compute-quality-heatmap` now uses
    the outcome object directly before saving the dashboard and returning the heatmap.
160. Tool capability provisioning now exposes capability material through a domain outcome value object.
    `ToolCapabilityProvisioning.provision(...)` returns `ToolCapabilityProvisioningOutcome`, which owns tool, skill,
    MCP, assistant hook, runtime policy hook loads, selected capabilities, and capability set projection for Runtime
    Capability. The existing `plan(...)`, `selectedCapabilities(...)`, and `capabilitySetSnapshot(...)` methods remain
    compatibility wrappers, while `RuntimeCapabilityLoadPlanner` now consumes the outcome object directly.
161. Dynamic workflow prepared execution snapshots now preserve dynamic agent encapsulation.
    `DynamicWorkflowPreparedExecution` already exposed prepared companion runs through a domain value object and kept
    `prepare()` as a compatibility wrapper. The prepared execution clone path now deep-clones dynamic agent arrays inside
    companion run plans and scaffold output data, preventing callers from mutating `allowedTools` or
    `deniedCapabilities` through returned snapshots.
162. Runtime context inspection now owns provided budget material during assessment.
    `RuntimeContextInspection.assess(...)` already returned reusable inspection material through
    `RuntimeContextInspectionOutcome` and kept `toReport()` as a compatibility wrapper. The assessment now clones
    externally provided budget `usedByKind` and `exceededKinds` before storing the report, so caller-owned budget report
    objects cannot mutate the Runtime Material inspection outcome after assessment.
163. Runtime capability boundary checks now expose grant fit through a domain value object.
    `Boundary.grantFit(...)` returns `GrantBoundaryFit`, which owns whether a grant is accepted by the configured
    runtime boundary, the rejected grant kind, and the rejection reasons. The existing `Boundary.allows(...)` method
    remains a compatibility wrapper over that value object, while `Configuration` now uses the richer decision when
    enforcing grant and boundary invariants.
164. Runtime output contract result checks now expose fit through a domain value object.
    `Contract.resultFit(...)` returns `ContractResultFit`, which owns whether a runtime output kind satisfies the
    configured output contract, the expected kind, the actual kind, and rejection reasons. The existing
    `Contract.accepts(...)` method remains a compatibility wrapper, preserving callers while making output contract
    validation material reusable inside Runtime Capability and Runtime Execution collaborators.
165. Applied improvement change descriptions now expose change material through a domain value object.
    `AppliedImprovementPlan.change()` returns `AppliedImprovementChange`, which owns the domain change description and
    target kind for Runtime Improvement. The existing `changeDescription()` method remains a compatibility wrapper,
    while the apply-improvement use case now consumes the value object before projecting the same event payload.
166. Handoff continuation review now stores reuse review material as a domain value object.
    `HandoffContinuationReview` now keeps `ContinuationReuseReview` internally and exposes `reviewOutcome()` for module
    collaborators that need the reusable Handoff read object. The existing `review` property still projects the same
    `ContinuationStateReuseReview` snapshot shape for public compatibility.

Next safe slice:

1. Keep `DynamicWorkflowPlanProjector` in application because it converts `CollaborationSnapshot` into the public
   `DynamicWorkflowPlan` read model.
2. Do not move `DynamicWorkflowEdgePolicy` into `Collaboration` unless links gain lifecycle state beyond projection.
3. Review whether `RuntimePreparationLifecyclePreparer` should remain the application collaborator that coordinates
   the three roots, or whether a future Runtime Preparation domain service should return higher-level root commands.
4. Review whether the convenience `contextAssemblyManifestProjection(...)` function should remain for tests and
   direct callers, or whether public callers should also use `ContextAssemblyManifestProjector` explicitly.
5. `WorkflowRoutingPolicy.from(...)` and `HandoffReloadPlanPolicy.from(...)` now expose reusable read value objects
   while keeping compatibility wrappers. Review them again only if they gain replaceable policy dependencies.
6. Review whether `runtime-driver-session.ts` compatibility wrapper functions are still needed for public callers
   after concrete drivers moved to collaborator dependencies. Keep them for now unless the public facade audit proves
   no external callers rely on them.
7. Review whether `runtime-driver-session.ts` compatibility wrapper functions can be deprecated after a public facade
   audit. Do not remove them until external callers are confirmed.
8. Review whether concrete runtime driver constructors should keep fallback default collaborators for direct adapter
   compatibility, or whether a later public facade audit can require collaborators to come only from composition.
9. Review other aggregate root or domain view boolean read methods next. If a boolean carries reusable domain meaning, introduce a
   domain-named value object read method and keep the boolean only as a compatibility wrapper.
10. Review handoff start readiness and handoff sufficiency naming only if they start leaking into application
    orchestration. They already return structured handoff-domain results and should not be renamed mechanically.
11. Review `AppliedImprovementPlan` read methods next if improvement application/rollback starts requiring a richer
    domain-named value object than the existing `AppliedImprovementApplicationSet` projection.
12. Review whether `RuntimeExecutionReadiness` should later be consumed by execution drivers or preparation use cases.
    Do not wire it into blocking behavior until the readiness policy is explicitly accepted as a model decision.
13. Review whether `ContinuationReuseReview` should later replace raw `ContinuationStateReuseReview` inside
    `HandoffContinuationReview`. Keep the public `review` getter shape until inbound/read-model compatibility is audited.
14. Review whether other domain-service-like assessment classes return raw result DTOs. Prefer adding result value
    objects and keeping existing DTO-returning methods as compatibility wrappers.
15. Review remaining Runtime Capability loaders that still pass raw plan DTOs between collaborators. Prefer outcome
    value objects at domain boundaries and keep DTO plan methods as compatibility wrappers.
16. Continue hardening existing domain value object snapshots before introducing new roots. Prefer fixing clone/isolation
    leaks in current aggregate read objects over adding mechanical wrappers.
17. Continue checking constructor/static factory inputs for caller-owned object references when an existing domain value
    object or aggregate root stores read material.
18. Decide whether a lightweight `Timeline` root is now necessary. If it is needed to own runtime observation lifecycle,
    pause and write a model-change proposal first; if not, continue with a public facade/import audit before moving more
    application orchestration into Runtime Execution or Runtime Observation.
167. Runtime improvement auto-apply selection now expresses proposal selection intent without an `else` branch.
     `AutoApplyImprovementSelection.selection()` keeps policy judgment in `autoApplyEligibility(...)`, but moves
     proposal settlement and eligibility checks behind intention-revealing private methods and uses a guard/continue
     flow. This preserves the existing `AutoApplyImprovementSelectionOutcome` read value object and public `select()`
     compatibility wrapper while aligning the aggregate collaboration draft's single-direction progress rule.
168. Runtime material context package now owns aggregate state instead of being named as a stored snapshot.
     `ContextPackage` still accepts and returns `ContextPackageSnapshot` through `fromSnapshot(...)` and
     `toSnapshot()`, but its private aggregate-owned material is now `state`. This keeps all existing
     context package behavior and compatibility wrappers while making the aggregate root read as an owner of mutable
     domain state rather than a passive DTO holder.
169. Agent definition read model now owns source definition array material before exposing reusable profile reads.
     `AgentDefinitionModel.from(...)` clones scope, skill, and MCP arrays before profile, scope coverage, or
     instruction resolution reads are computed. This preserves the existing compatibility wrappers while preventing
     caller-owned definition DTO mutation from changing later domain read value objects.
170. Runtime execution plan now names its aggregate-owned material as state while preserving snapshot contracts.
     `RuntimeExecutionPlan` still creates from `RuntimeExecutionPlanSnapshot` and projects `toSnapshot()`, but its
     private field is now `state`. Existing reusable read value objects such as agent assignment, model choice,
     orchestration scope, output, workspace requirement, and execution readiness continue to provide the public
     read surface.
171. Runtime negotiation evidence sets now own collected evidence before stance decisions are derived.
     `RuntimeNegotiationEvidenceSet.collect(...)`, `withEvidence(...)`, and `forRunOutput(...)` clone evidence
     material before storing or extending it, and `toArray()` remains an isolated read projection. This keeps
     evidence-derived stance decisions reusable without allowing caller-owned evidence DTO mutation to change later
     negotiation reads.
172. Runtime capability sets now name aggregate-owned capability material as state while preserving snapshot reads.
     `ToolCapabilitySet` still rehydrates from `ToolCapabilitySetSnapshot` and projects `toSnapshot()`, but its
     private field is now `state`. Existing read value objects, including `ToolCapabilityAccess` and
     `ToolCapabilityDecision`, remain the reusable capability decision surface.
173. Runtime task profiles now expose knowledge evidence signals as a reusable domain value object.
     `RuntimeTaskProfileModel.knowledgeSignals()` returns `RuntimeKnowledgeSignals`, which owns risk and verification
     signal counts plus the evidence ids that contributed those signals. The existing `hasKnowledgeRiskSignals()`
     method remains a compatibility wrapper around the value object, preserving behavior while making confidence and
     dynamic workflow collaborators able to reuse knowledge signal material without re-scanning raw evidence arrays.
174. Runtime task profiles now expose role-specific knowledge support as a reusable domain value object.
     `RuntimeTaskProfileModel.knowledgeRoleSupport(...)` returns `RuntimeKnowledgeRoleSupport`, which owns the requested
     dynamic workflow role, minimum confidence, matching evidence ids, match count, and support decision. The existing
     `supportsKnowledgeRole(...)` boolean and `knowledgeEvidenceForRole(...)` list projection remain compatibility reads
     over the same value object decision, preserving behavior while making agent collaboration planning able to reuse
     role-support material directly.
175. Runtime output requirements now expose verification evidence as a reusable domain value object.
     `RuntimeOutputRequirement.verificationEvidence()` returns `RuntimeOutputVerificationEvidence`, which owns whether
     verification is required and the evidence ids that explain the requirement. The existing `verificationEvidenceIds()`
     array read remains a compatibility wrapper, preserving driver and confidence behavior while giving runtime
     preparation, governance, and confidence collaborators a domain object for verification evidence.
176. Dynamic workflow evidence compilation now consumes reusable read value objects instead of compatibility wrappers.
     `VerificationEvidenceRule` now reads `RuntimeOutputRequirement.verificationEvidence()` for output-contract
     verification requirements, and knowledge-role checks use `RuntimeTaskProfileModel.knowledgeRoleSupport(...)`.
     This keeps compiled role needs unchanged while proving the new Runtime Session and Confidence value objects can be
     reused by application collaboration code rather than existing only as parallel read APIs.
177. Risk review evidence compilation now consumes knowledge signal value objects instead of scanning raw evidence arrays.
     `RiskReviewEvidenceRule` now reads `RuntimeTaskProfileModel.knowledgeSignals().riskEvidenceIds()` when building
     risk-review role evidence. This preserves the compiled role need shape while making risk signal ownership live in
     the Confidence domain read object rather than in application-level array filtering.
178. Risk confidence evaluation now consumes knowledge signal value objects instead of compatibility boolean wrappers.
     `RiskConfidenceEvaluator` reads `RuntimeTaskProfileModel.knowledgeSignals().hasRiskSignals()` when applying the
     knowledge-risk score penalty. This keeps the existing confidence report behavior while making the risk dimension
     depend on the reusable Confidence read object rather than the legacy `hasKnowledgeRiskSignals()` wrapper.
179. Runtime capability provisioning outcomes now expose capability access as a reusable domain value object.
     `ToolCapabilityProvisioningOutcome.capabilityAccess(...)` returns `ToolCapabilityAccess`, and the existing
     `selectedCapabilities()`, `blockedToolCapabilities()`, and `requiredApprovals(...)` reads are compatibility
     wrappers over that value object. This preserves provisioning behavior while letting Runtime Capability
     collaborators reuse selected capability, blocked capability, and approval material without re-projecting raw plan
     arrays.
180. Runtime selected capability projection now consumes the provisioning outcome read object.
     `RuntimeSelectedCapabilities.toHandoffSelection()` delegates to `ToolCapabilityProvisioningOutcome.capabilityAccess()`
     instead of rebuilding a `ToolCapabilitySet` directly. This keeps handoff selected capability output unchanged while
     proving the Runtime Capability outcome value object is the reusable module-internal read surface for selected,
     blocked, and approval-requiring capability material.
181. Runtime tool projection now reuses provisioning outcome access for approval material.
     `RuntimeToolProjectionManifest.requiredApprovalsFor(...)` delegates to
     `ToolCapabilityProvisioningOutcome.capabilityAccess(...)` while preserving the projection-specific MCP server name
     normalization. This removes another application-level `ToolCapabilitySet` reconstruction and keeps SDK/CLI
     projection approval output unchanged.
182. Context assembly capability projection now uses the provisioning outcome read surface.
     `ContextAssemblyPlanBuilder` and `ContextAssemblyManifestProjector` now obtain selected, blocked, and
     approval-requiring capability material through `ToolCapabilityProvisioningOutcome.capabilityAccess(...)` instead of
     reconstructing `ToolCapabilitySet` in application code. This keeps assembly and manifest projection output
     unchanged while making Runtime Capability's reusable value object the shared read path for handoff and manifest
     collaboration.
183. Design-review dynamic workflow evidence now consumes role-support value objects directly.
     `DesignReviewKnowledgeRule` reads `RuntimeTaskProfileModel.knowledgeRoleSupport(...)` and uses
     `RuntimeKnowledgeRoleSupport.matchingEvidenceIds()` instead of the legacy `knowledgeEvidenceForRole(...)`
     projection wrapper. This keeps design reviewer role planning unchanged while making Dynamic Workflow collaboration
     reuse the Confidence domain's role-support read object.
184. Runtime verification needs now expose workflow evidence as a reusable value object.
     `RuntimeVerificationNeed.workflowEvidence()` returns `RuntimeVerificationWorkflowEvidence`, which owns whether the
     runtime profile requires verification, whether an output contract exists, whether the output contract is missing,
     and the evidence ids that explain the verification requirement. `VerificationEvidenceRule` now consumes this
     value object instead of assembling `runtime_profile.requires_verification` evidence directly in application code.
185. Runtime context needs now expose workflow evidence as a reusable value object.
     `RuntimeContextNeed.workflowEvidence()` returns `RuntimeContextWorkflowEvidence`, which owns missing context count,
     missing context presence, handoff reload requirement, and the combined context interruption decision. Dynamic
     workflow context-scout evidence and context sufficiency confidence evaluation now consume this value object instead
     of interpreting `RuntimeContextNeed` primitive reads independently.
186. Runtime task profile derivation now consumes output verification evidence value objects.
     `createRuntimeTaskProfileDeriver()` reads `RuntimeOutputRequirement.verificationEvidence().required()` instead of
     the compatibility `requiresVerification()` wrapper when deriving runtime verification material. This keeps task
     profile output unchanged while making Runtime Session's verification evidence object the reusable application read
     surface.
187. Runtime verification needs now expose evidence coverage as a reusable value object.
     `RuntimeVerificationNeed.evidenceCoverage()` returns `RuntimeVerificationEvidenceCoverage`, which owns tests, diff,
     output contract, review criteria, and missing required evidence coverage. `VerifiabilityConfidenceEvaluator` now
     consumes this value object instead of interpreting profile verification wrapper methods directly.
188. Runtime task profiles now expose specialist need as a reusable workflow value object.
     `RuntimeTaskProfileModel.specialistNeed()` returns `RuntimeSpecialistNeed`, which owns required capability count,
     required capability projection, required context projection, and specialist demand. `DomainComplexityEvidenceRule`
     now consumes this value object instead of combining capability demand and context requirement primitive reads in
     application code.
189. Confidence evaluation now reads runtime profile material through the evaluation context.
     `ConfidenceEvaluationContext` caches `RuntimeTaskProfileModel` once and exposes domain-named read methods for
     capability demand, tool exposure, context workflow evidence, verification coverage, and knowledge risk signals.
     Dimension evaluators and approval policy no longer reconstruct runtime task profile models independently.
190. Dynamic workflow evidence rules now share a runtime evidence context.
     `DynamicWorkflowEvidenceContext` caches `RuntimeTaskProfileModel` once for compiler-provided inputs and exposes
     tool exposure, knowledge signals, verification workflow evidence, context workflow evidence, specialist need, and
     role-support reads. Built-in evidence rules use this context while the public `DynamicWorkflowEvidenceRule`
     signature remains compatible for injectable custom rules.
191. Runtime preparation material plans now apply clearance value objects directly.
     `RuntimePreparation.applyClearance(...)` accepts `RuntimePreparationClearance` in addition to the existing raw
     clearance input, and `RuntimePreparation.acceptMaterialPlan(...)` now passes `materialPlan.clearanceOutcome()`
     instead of lowering it to a snapshot. This preserves existing readiness behavior while keeping the root
     collaboration on a domain value object.
192. Runtime confidence preparation now carries the selected primary agent candidate forward.
     `DefaultRuntimeConfidencePreparer` creates `RuntimeConfidencePreparationRequest` once, returns its
     `primaryAgentCandidate()` with the confidence preparation result, and `DefaultRuntimeDynamicWorkflowPreparer` reuses
     that value instead of reconstructing the request model. This keeps dynamic workflow planning behavior unchanged
     while making the use-case flow thinner.
193. Runtime collaboration now exposes rejected options through a root read value object.
     `Collaboration.rejectedOptions()` returns `CollaborationRejectedOptions`, which owns rejected option projection,
     count, and presence reads. Dynamic workflow planning now uses this value object instead of reading
     `collaboration.snapshot().rejections` directly.
194. Decision gate requirement fallback now reads fulfillment instead of snapshots.
     `Gate.decisionFor(...)` uses `Requirement.fulfillment().summary()` when producing a blocked decision for evidence
     or revision requirements, avoiding direct `requirement.snapshot().summary` access inside the aggregate root.
195. Runtime collaboration now exposes workflow node projection through a root read value object.
     `Collaboration.workflowNodes()` returns `CollaborationWorkflowNodes`, which owns participant/step joining,
     node projection, count, and presence reads. Dynamic workflow planning now uses this value object instead of
     reconstructing nodes from `collaboration.snapshot()` in application code.
196. Collaboration capability coverage now lives in the Runtime Collaboration domain.
     `DefaultCollaborationCapabilityMatcher` and `createCollaborationCapabilityMatcher()` moved the former application
     capability matching implementation into `domain/runtime-collaboration/capability-coverage.ts`, where it implements
     the `CollaborationCapabilityCoverage` domain service contract. The old application path remains as a compatibility
     re-export, while composition now depends on the domain service directly.
197. Runtime Quality now exposes improvement proposal selection and creation changes as root read value objects.
     `QualityProfile.proposalSelection(...)` returns `QualityProfileProposalSelection`, and
     `QualityProfile.proposalChangesSince(...)` returns `QualityProfileProposalChanges`. `apply-improvement-use-case.ts`
     no longer searches `profile.proposals` directly to find the selected proposal, and
     `propose-improvement-use-case.ts` no longer diffs proposal arrays in application code. This keeps the public
     improvement outputs unchanged while moving reusable proposal read behavior behind the `QualityProfile` aggregate
     root.
198. Runtime Quality now has a dashboard aggregate root for applied-improvement reads.
     `HarnessDashboard.rehydrate(...)` owns recent improvement recording and exposes
     `appliedImprovementSelection(...)` as `HarnessDashboardImprovementSelection`. `rollback-improvement-use-case.ts`
     no longer reads `dashboard.recentImprovements.find(...)` directly; it asks the dashboard root for the selected
     applied improvement record. Existing dashboard helper functions remain compatibility wrappers around the root.
199. Runtime Quality dashboard history now has a reusable read value object.
     `HarnessDashboard.improvementHistory()` returns `HarnessDashboardImprovementHistory`, which owns recent applied
     improvement record projection and copy isolation. `auto-apply-improvement-use-case.ts` now obtains recent
     improvements from this dashboard root read object instead of reading `dashboard.recentImprovements` directly.
200. Runtime Quality now exposes settleable improvement proposals through the profile root.
     `QualityProfile.settleableProposals()` returns `SettleableImprovementProposals`, which owns pending/settleable
     proposal filtering, id projection, and copy isolation. `AutoApplyImprovementSelection` now iterates this root read
     value object instead of reading `profile.proposals` and checking proposal settlement itself.
201. Applied improvement rollback now delegates proposal state changes to the profile root.
     `QualityProfile.markImprovementRolledBack(...)` owns the proposal rollback transition, and
     `AppliedImprovementRollbackPlan` now locates the containing profile through `QualityProfile.proposalSelection(...)`
     before asking the root to transition. The rollback domain service no longer maps `profile.proposals` directly.
202. Runtime negotiation opening now uses the opening plan read value object at the use-case boundary.
     `run-negotiation-session-use-case.ts` now obtains `RuntimeNegotiationOpeningPlan` through
     `RuntimeNegotiationSessionOpening.openingPlan()` before projecting to the inbound `NegotiationSession` contract.
     The application boundary explicitly preserves the richer inbound `consensus` shape and initial empty responses,
     avoiding the previous direct snapshot cast.
203. Harness metric configuration now uses a catalog root and reusable read/update value objects.
     `HarnessMetricCatalog` owns metric configuration updates and enabled metric reads, returning
     `HarnessMetricConfigurationChanges` for update results. `configure-harness-metrics-use-case.ts` no longer maps
     configs with `updates.find(...)`, and `compute-quality-heatmap-use-case.ts` now reuses
     `HarnessMetricCatalog.enabledMetrics()` instead of filtering raw metric configs in application code.
204. Runtime Observation trace state now has an aggregate root.
     `AgentTrace` owns trace event recording and completion transitions, while `AgentTraceEventLog` and
     `AgentTraceStreamingState` expose reusable read value objects for event and streaming state reads. Existing
     `createTrace`, `appendTraceEvent`, and `completeTrace` functions remain compatibility wrappers around the root,
     preserving repository and inbound behavior.
205. Runtime Quality profile creation now belongs to the profile root.
     `QualityProfile.start(...)` creates an empty profile aggregate, and `record-workflow-observation-use-case.ts`
     now records observations and assesses signals through the root instead of constructing a raw empty
     `WorkflowQualityProfile` snapshot in application code.
206. Runtime Observation trace write paths now use the trace aggregate root directly.
     `record-execution-trace-use-case.ts` starts traces through `AgentTrace.start(...)`, and the in-memory trace
     repository now rehydrates `AgentTrace` before recording events or completing a trace. The public trace snapshot
     contract and compatibility functions remain unchanged.
207. Harness metric enabled reads now expose a selection value object.
     `HarnessMetricCatalog.enabledMetricSelection()` returns `HarnessMetricSelection`, which owns enabled metric
     projection, metric ids, metric count, and copy isolation. `compute-quality-heatmap-use-case.ts` now consumes this
     selection value object instead of deriving ids from raw enabled metric arrays, while `enabledMetrics()` remains a
     compatibility wrapper. `HarnessSignalGateway.fetchSignals(...)` now accepts readonly module and metric id inputs
     to match the domain read model contract.
208. Runtime Quality profile now owns improvement acceptance for apply flows.
     `QualityProfile.acceptImprovement(...)` performs the proposal settlement transition, and
     `QualityProfile.acceptedImprovement(...)` returns an `AcceptedImprovementProposal` value object for reusable
     accepted-proposal reads. `apply-improvement-use-case.ts` no longer rehydrates and mutates the `Proposal` aggregate
     directly; it asks the profile root to accept the proposal before creating the applied improvement plan. Tests cover
     accepted proposal read isolation and preserve the existing apply behavior.
209. Runtime Quality proposal ownership lookup is now a domain collaboration.
     `QualityProfileProposalIndex` searches profile snapshots for a proposal and returns `QualityProfileProposalSearch`,
     a reusable value object that owns found/missing state, selected profile access, proposal access, snapshots, and copy
     isolation. `apply-improvement-use-case.ts` no longer maps and finds profile selections directly in application
     code; it delegates cross-profile proposal ownership lookup to the Quality domain.
210. Runtime Governance gate requirement and revision reads now expose value objects.
     `Gate.requirementReview()` returns `GateRequirements`, which owns requirement projection, requirement count, and
     open blocking requirement reads. `Gate.revisionRequests()` returns `GateRevisions`, which owns revision projection,
     revision count, and evidence-ref count. Existing `requirementsSnapshot()` and `revisionsSnapshot()` remain
     compatibility wrappers, while `Gate.snapshot()` now builds from the reusable read value objects.
211. Runtime Governance gate signal reads now expose a value object.
     `Gate.recordedSignals()` returns `GateSignals`, which owns signal projection, signal count, signal kind projection,
     blocking-signal detection, snapshots, and copy isolation. `signalsSnapshot()` remains a compatibility wrapper, and
     `Gate.snapshot()` now builds signal output from the reusable read value object.
212. Runtime Preparation issue reads now expose a value object.
     `RuntimePreparation.issueReview()` returns `RuntimePreparationIssues`, which owns issue projection, issue count,
     blocking issue count, primary blocking summary, snapshots, and copy isolation. `RuntimePreparation.recordIssues()`
     now uses the issue review to derive blocked state, while `issuesSnapshot()` remains a compatibility wrapper and
     `snapshot()` keeps the existing public shape.
213. Runtime Preparation material presence is now exposed through the root.
     `RuntimePreparation.materialPresence(...)` returns the existing `PreparationMaterialPresence` value object through
     the aggregate root, allowing collaborators to ask the preparation for required material presence without reaching
     into its internal material entity. `materialSnapshot()` remains a compatibility projection and `snapshot()` now
     builds material output through that wrapper.
214. Runtime Capability configuration grant and approval reads now expose value objects.
     `Configuration.grantReview()` returns `ConfigurationGrants`, which owns grant projection, grant count,
     approval-required grant count, grant refs, snapshots, and copy isolation. `Configuration.approvalReview()` returns
     `ConfigurationApprovals`, which owns approval projection, approval count, open approval count, grant refs,
     snapshots, and copy isolation. Existing grants/approvals snapshot shapes are preserved through compatibility
     wrappers, and provider-neutral projection now consumes the reusable read value objects.
215. Runtime Collaboration handoff link and checkpoint reads now expose value objects.
     `Collaboration.handoffLinks()` returns `CollaborationHandoffLinks`, which owns handoff link projection,
     handoff strategy projection, link count, snapshots, and copy isolation. `Collaboration.workflowCheckpoints()`
     returns `CollaborationWorkflowCheckpoints`, which owns checkpoint projection, checkpoint kind projection,
     checkpoint count, snapshots, and copy isolation. Existing `links` and `checkpoints` snapshot shapes are preserved
     through compatibility wrappers, and `Collaboration.snapshot()` now builds those fields from the reusable read
     value objects.
216. Runtime Collaboration aggregate invariants now hide low-level collection searches.
     `Collaboration.ensureParticipantAgentIsNew(...)` delegates duplicate agent checks to `hasAgentParticipant(...)`,
     and `ensureStepIsNotDuplicated(...)` delegates duplicate step checks to `alreadyHasStep(...)`. This preserves
     existing behavior while keeping public transition invariants expressed through intention-revealing aggregate
     methods instead of inline collection predicates.
217. Runtime Capability proposed boundary fit now has a reusable read value object.
     `Configuration.boundaryFit(...)` returns `ConfigurationBoundaryFit`, which owns existing grant compatibility
     against a proposed boundary, rejected grant refs, rejection reasons, individual grant fit projection, snapshots,
     and copy isolation. `Configuration.hasGrantsOutside(...)` now delegates to this value object instead of deriving
     boundary compatibility through an inline collection predicate.
218. Runtime Governance gate open-blocking checks now reuse the requirement review value object.
     `Gate.hasOpenBlockingRequirement()` now delegates to `Gate.requirementReview().hasOpenBlockingRequirement()`,
     keeping pass and satisfy transitions aligned with the aggregate root's reusable requirement read model instead of
     re-deriving open blocking state from raw requirement collection predicates.
219. Runtime Material context findings now expose a reusable read value object.
     `ContextPackage.findingReview()` returns `ContextPackageFindings`, which owns finding projection, finding count,
     finding ids, item ref ids, support-blocking finding ids, snapshots, and copy isolation. `ContextPackage.support()`
     now consumes this root read value object instead of passing the aggregate's raw findings state directly into the
     support assessment, while existing support and snapshot behavior remain unchanged.
220. Runtime Material handoff package summary now exposes a reusable read value object.
     `HandoffPackage.packageSummary()` returns `HandoffPackageSummaryReview`, which owns handoff package status,
     changed files, decisions, blockers, next actions, count projections, snapshots, and copy isolation. `status()` and
     `readiness()` now consume this summary review instead of reading the raw package summary snapshot directly, while
     the existing package snapshot contract remains unchanged.
221. Runtime Quality observation history now exposes a reusable read value object.
     `QualityProfile.observationHistory()` returns `QualityProfileObservationHistory`, which owns observation
     projection, observation count, run id projection, latest run metadata, outcome counts, snapshots, and copy
     isolation. `QualityProfile.snapshot()` now builds observations through `observationsSnapshot()`, preserving the
     existing `WorkflowQualityProfile` contract while giving module collaborators a domain-named read model for
     observation history.
222. Runtime Quality signal reads now expose a reusable read value object.
     `QualityProfile.signalReview()` returns `QualityProfileSignalReview`, which owns signal projection, signal count,
     metric id projection, status-specific metric ids, snapshots, and copy isolation. `QualityProfile.snapshot()` now
     builds signals through `signalsSnapshot()`, preserving the existing `WorkflowQualityProfile` contract while giving
     quality and improvement collaborators a domain-named read model for signal review.
223. Runtime Quality gate reads now expose a reusable read value object.
     `QualityProfile.gateReview()` returns `QualityProfileGateReview`, which owns quality gate projection, gate count,
     gate ids, gate kinds, triggered metric ids, snapshots, and deep copy isolation for gate config. `QualityProfile.snapshot()`
     now builds gates through `gatesSnapshot()`, preserving the existing `WorkflowQualityProfile` contract while giving
     quality collaborators a domain-named read model for gate review.
224. Runtime Quality proposal inventory now exposes a reusable read value object.
     `QualityProfile.proposalInventory()` returns `QualityProfileProposalInventory`, which owns proposal projection,
     proposal count, proposal ids, status-specific proposal ids, snapshots, and copy isolation. `QualityProfile.snapshot()`
     now builds proposals through `proposalsSnapshot()`, preserving the existing `WorkflowQualityProfile` contract while
     giving quality and improvement collaborators a general proposal inventory read model.
225. Runtime Observation trace event log now exposes richer reusable read behavior.
     `AgentTrace.eventLog()` now answers event kinds, participating agent ids, tool-call count, handoff count, latest
     timestamp, snapshots, and copy isolation through `AgentTraceEventLog`. `AgentTrace.snapshot()` now builds events
     through `eventsSnapshot()`, preserving the existing `AgentExecutionTrace` contract while giving observation and
     trace collaborators a domain-named event log read model.
226. Runtime Execution tool policy projection now exposes a reusable read value object.
     `RuntimeExecutionPlan.toolPolicy()` returns `RuntimeExecutionToolPolicy`, which owns generic tool policy projection,
     snapshots, and deep copy isolation. `RuntimeExecutionPlan.toSnapshot()` now builds the `toolPolicy` field through
     `toolPolicySnapshot()`, preserving the existing `RuntimeExecutionPlanSnapshot` contract while giving execution
     collaborators a domain-named read model for provider-neutral tool policy material.
227. Agent Definition runtime assets now expose a reusable read value object.
     `AgentDefinitionModel.runtimeAssets()` returns `DefinitionRuntimeAssets`, which owns skill refs, MCP refs,
     init script material, count projections, snapshots, and copy isolation. The existing `AgentDefinition` shape and
     helper functions remain unchanged while capability collaborators can now read runtime-facing agent material through
     domain language instead of raw definition arrays.
228. Runtime Collaboration companion turn profile now exposes a reusable read value object.
     `CompanionAgentTurnPreparationPlan.profile()` returns `CompanionAgentTurnProfile`, which owns companion run identity,
     instruction, expected output, dynamic agent projection, dynamic-agent instruction text, trace summary, completion
     summary, snapshots, and copy isolation. `preparedTurn()` now derives companion-facing system/user text and summaries
     through this value object while preserving the existing companion turn preparation output contract.
229. Dynamic Workflow companion run plans now expose a reusable read value object.
     `DynamicWorkflowPreparedExecution.companionRuns()` returns `DynamicWorkflowCompanionRunPlanSet`, which owns companion
     run plan projection, companion run count, node id projection, role projection, dynamic agent id projection, snapshots,
     and copy isolation. Existing `companionRunCount()`, `companionRunPlans()`, and `snapshot()` behavior is preserved
     through compatibility wrappers while dynamic workflow collaborators can now read prepared companion runs through a
     domain-named value object.
230. Runtime Capability tool manifest now exposes a reusable read value object.
     `ToolCapabilitySet.manifest(...)` returns `ToolCapabilityManifest`, which owns the capability set projection,
     selected capability access, blocked tool capability access, approval requirements, snapshots, and copy isolation.
     Existing `capabilityAccess(...)`, `selectedCapabilities()`, `blockedToolCapabilities()`, `requiredApprovals(...)`,
     and `toSnapshot()` behavior is preserved through compatibility wrappers while runtime capability collaborators can
     now reuse a domain-named manifest instead of recomputing capability access from raw load decisions.
231. Runtime Capability configuration surface now exposes a reusable read value object.
     `Configuration.runtimeSurface()` returns `ConfigurationRuntimeSurface`, which owns boundary projection, output
     contract projection, approval requirement projection, capability manifest link projection, snapshots, and copy
     isolation. `Configuration.projectFor(...)` and `Configuration.snapshot()` now build boundary/contract/link output
     through this value object while preserving the existing provider-neutral projection and configuration snapshot
     contracts.
232. Runtime Execution profile now exposes a reusable read value object.
     `RuntimeExecutionPlan.executionProfile()` returns `RuntimeExecutionProfile`, which owns request route identity,
     agent assignment, model choice, workspace requirement, output requirement, orchestration scope, snapshots, and copy
     isolation. Existing `modelSelection()`, `outputContract()`, `requiresWorkspace()`, and `toSnapshot()` behavior is
     preserved through compatibility wrappers while runtime execution collaborators can now read execution-facing
     profile material without recomputing it from separate root methods.
233. Runtime Governance posture now exposes a reusable read value object.
     `Gate.posture()` returns `GatePosture`, which owns the current decision, decision effect, gate progress, signal
     count, open blocking requirement count, revision request count, snapshots, and copy isolation. Existing
     `canProceed()` and `snapshot()` behavior is preserved through compatibility wrappers while preparation and
     governance collaborators can now read gate posture without recomputing decision/progress/requirement state from
     separate aggregate methods.
234. Runtime Material package summary now exposes a reusable read value object.
     `ContextPackage.materialSummary()` returns `ContextPackageMaterialSummary`, which owns load coverage, handoff
     state, reload state, finding review, support decision, snapshots, and copy isolation. Existing `canSupport()`,
     `requiredLoadIds()`, `reloadRequestIds()`, and finding/handoff/reload wrappers remain compatible while runtime
     preparation collaborators can now read context material state from one domain-named value object.
235. Runtime Material handoff transfer material now exposes a reusable read value object.
     `HandoffPackage.transferMaterial()` returns `HandoffTransferMaterial`, which owns the receiving agent handoff
     package identity, task, initial context refs, artifact refs, selected capabilities, count projections, snapshots,
     and copy isolation. Existing `HandoffPackage` snapshots and readiness/summary wrappers remain compatible while
     runtime material and collaboration code can now read handoff transfer material without unpacking raw package
     snapshots.
236. Runtime Material handoff start readiness now uses domain read objects internally.
     `HandoffPackageStartReadiness` still accepts the existing handoff package snapshot and returns the same permission
     result contract, but its package status, blockers, package identity, and initial context ref count are now read
     through `HandoffPackageSummaryReview` and `HandoffTransferMaterial`. This keeps the runtime policy hook behavior
     unchanged while removing direct raw package snapshot branching from the start-readiness collaboration.
237. Runtime Collaboration companion preparation now delegates handoff package cloning to the handoff aggregate.
     `DynamicWorkflowExecutionPreparationPlan` keeps the same companion run and prepared output snapshot contracts, but
     its copy-isolation helper now uses `HandoffPackage.fromSnapshot(...).toSnapshot()` for handoff package material
     instead of duplicating handoff internals. This keeps dynamic workflow preparation behavior unchanged while reducing
     structural knowledge of Runtime Material from the Runtime Collaboration cloning path.
238. Runtime Collaboration prepared execution state now exposes a reusable read value object.
     `DynamicWorkflowPreparedExecution.executionState()` returns `DynamicWorkflowPreparedExecutionState`, which owns the
     preparation identity, workflow ids, prepared/skipped status decisions, companion run count, snapshots, and copy
     isolation. Existing `status()`, `prepared()`, `companionRunCount()`, `companionRuns()`, and `snapshot()` contracts
     remain compatible while collaboration code can reuse a domain-named execution state instead of re-reading raw
     status and plan count fields separately.
239. Runtime Collaboration dynamic agent tool allowance now exposes a reusable value object.
     `DynamicAgentToolAllowance` owns selected runtime tool projection, denied capability filtering, workspace edit
     proposal tool inclusion, allowed tool projection, snapshots, and copy isolation for dynamic agent descriptors.
     `DynamicWorkflowPlanMaterialization` now builds dynamic agent descriptor tools through this value object while
     preserving the existing materialized workflow and dynamic agent descriptor contracts.
240. Runtime Collaboration materialized workflow overview now exposes a reusable value object.
     `MaterializedWorkflowOverview` owns materialized workflow identity, workflow plan id, materialized/blocked status
     decisions, node and edge counts, dynamic/registered node counts, validation status, finding count, node id
     projection, dynamic agent id projection, snapshots, and copy isolation. `DynamicWorkflowExecutionPreparationPlan`
     now reads workflow materialization state through this value object while preserving the existing materialized
     workflow and prepared execution contracts.
241. Runtime Improvement proposal profile now exposes a reusable read value object.
     `Proposal.profile()` returns `ProposalProfile`, which owns proposal identity, signal ids, signal count, target
     material, target kind, confidence, status, snapshots, and copy isolation. Existing `Proposal.id()`, `settlement()`,
     `snapshot()`, and compatibility wrapper functions remain compatible while improvement collaborators can read
     proposal material through a domain-named value object instead of unpacking proposal snapshots directly.
242. Runtime Improvement applied plan now reuses proposal profile material.
     `AppliedImprovementPlan.sourceProposal()` returns `ProposalProfile`, and the applied improvement planning flow now
     reads proposal identity, target material, signal ids, and profile-facing proposal data through that value object.
     Existing applied improvement ids, target changes, profile application, rollback snapshots, and public applied
     improvement output contracts remain compatible while reducing direct proposal snapshot unpacking in the applied
     improvement collaboration.
243. Runtime Improvement rollback restoration now exposes a reusable read value object.
     `AppliedImprovementRollbackOutcome.restoration()` returns `RollbackRestoration`, which owns workflow rollback,
     agent rollback, profile update, restored target count, snapshots, and copy stability. Existing rollback outcome
     booleans, snapshot accessors, and application output remain compatible while rollback collaborators can reuse one
     domain-named value object for restoration state instead of reading separate primitive booleans.
244. Runtime Quality accepted improvement proposal reads now reuse proposal profile material.
     `AcceptedImprovementProposal.proposalProfile()` returns `ProposalProfile`, giving accepted-improvement readers
     proposal identity, signal ids, signal count, target kind, confidence, status, snapshots, and copy isolation through
     the same domain-named value object used by Runtime Improvement. Existing `proposal()`, `isAccepted()`, and
     snapshot contracts remain compatible.
245. Runtime Execution identity now exposes a reusable read value object.
     `RuntimeExecutionPlan.ref()` returns `RuntimeExecutionRef`, which owns runtime execution id, request reference id,
     route, snapshots, and copy isolation. `DefaultRuntimeConfigurationPreparer` now reads configuration identity
     through this domain-named value object instead of unpacking `runtimeExecution.id` directly from a snapshot, while
     preserving existing runtime execution snapshots and configuration preparation behavior.
246. Runtime Observation trace state now exposes a reusable observation value object.
     `AgentTrace.observation()` returns `AgentTraceObservation`, which owns the trace event log, streaming state, event
     count, completion status, execution trace projection, snapshots, and copy isolation. Existing `eventLog()`,
     `streamingState()`, `eventsSnapshot()`, `snapshot()`, and pure trace builder helper behavior remains compatible
     while observation collaborators can consume one domain-named trace read object instead of separately composing
     raw events and streaming fields.
247. Runtime Capability projection material now exposes a reusable read value object.
     `Configuration.projectionMaterial()` returns `ConfigurationProjectionMaterial`, which owns grant review,
     approval review, runtime surface material, provider-neutral projection inputs, snapshots, and copy isolation.
     `Configuration.projectFor(...)` now builds SDK/CLI/workflow client projections through this domain-named value
     object while preserving existing projection, runtime surface, and configuration snapshot contracts.
248. Runtime Governance preparation clearance now exposes a reusable read value object.
     `Gate.clearanceReview()` returns `GateClearanceReview`, which owns the gate reference, progress, proceed decision,
     interruption reason, snapshots, and copy isolation for runtime preparation material. `DefaultRuntimePreparationLifecyclePreparer`
     now reads gate clearance material through this domain-named value object instead of separately unpacking `gate.ref()`
     and `gate.progress()`, while preserving existing gate progress, posture, snapshot, and preparation clearance behavior.
249. Runtime Preparation review now exposes a reusable root read value object.
     `RuntimePreparation.preparationReview(...)` returns `RuntimePreparationReview`, which owns preparation state,
     material presence, issue review, runtime package readiness, snapshots, and copy isolation. Existing
     `canPrepareRuntimePackage()`, `runtimePackageReadiness()`, `issueReview()`, `materialPresence(...)`, and
     `snapshot()` behavior remains compatible while preparation collaborators can consume one domain-named review
     object instead of separately composing state, material, issue, and readiness reads.
250. Runtime Material context package trace reads now reuse the material summary value object.
     `ContextPackageMaterialSummary` now exposes load count, handoff status, and reload request count in addition to
     existing support, handoff, reload, and finding reads. `RuntimePreparationTrace.contextAssembly(...)` now projects
     context assembly status and summary through `ContextPackage.materialSummary()` instead of separately composing
     load coverage, handoff state, and reload state. Existing context package snapshots and runtime preparation trace
     output remain compatible.
251. Runtime Material handoff trace reads now reuse a transfer observation value object.
     `HandoffPackage.transferObservation()` returns `HandoffPackageTransferObservation`, which owns package identity,
     agent refs, status, route, initial context count, continuation counts, filtered-context reasons, revision summary,
     reload requirement access, snapshots, and copy isolation. `RuntimePreparationTrace.handoffPackage(...)` and
     `RuntimePreparationTrace.handoff(...)` now project handoff trace summaries and details through that domain-named
     value object instead of unpacking continuation, context bucket, revision, reload plan, and route fields directly
     from the package snapshot. Existing handoff package snapshots and runtime preparation trace output remain compatible.
252. Runtime Driver handoff reload events now reuse handoff transfer observation material.
     `DefaultRuntimeDriverInitialEventProjector` now builds loaded handoff reload events through
     `HandoffPackage.transferObservation()` instead of directly reading `handoffPackage.reloadPlan` and package id.
     The projector remains in application because it emits outbound driver event shapes, while handoff package identity
     and reload requirement checks are read through the Runtime Material aggregate value object. Existing driver event
     contracts and reload event behavior remain compatible.
253. Runtime Preparation material ref assembly now reads aggregate refs through domain value objects.
     `ContextPackage.ref()` and `HandoffPackage.ref()` expose package identity as reusable ref value objects.
     `DefaultRuntimePreparationLifecyclePreparer` now prepares runtime material refs through those aggregate roots
     instead of reading context and handoff package snapshot ids directly. Existing runtime preparation material refs,
     package snapshots, and lifecycle behavior remain compatible.
254. Runtime Material handoff plan reads now expose a reusable plan review value object.
     `HandoffPackagePlan.planReview()` returns `HandoffPackagePlanReview`, which owns workflow declaration identity,
     plan status, readiness, approval requirement, snapshots, and copy isolation before package materialization.
     `ContextAssemblyManifestProjector` and `RuntimeToolProjectionManifest.requiredApprovalsFor(...)` now consume that
     value object instead of directly unpacking handoff plan summary status or re-reading readiness separately.
     Existing context assembly manifest projection, runtime tool projection, and handoff plan contracts remain compatible.
255. Runtime Material handoff plan review is now reused by profile derivation and package materialization.
     `createRuntimeTaskProfileDeriver()` reads handoff status through `HandoffPackagePlan.planReview()` when preparing
     confidence profile input, and `HandoffContextPackageMaterializer` reads workflow declaration identity through the
     same value object before materializing a handoff package id. Remaining application reads of `assemblyPlan.handoff`
     are presence or materialization-entry checks rather than direct summary/id unpacking.
256. Execution Confidence evidence reads now expose a reusable value object.
     `ExecutionConfidenceOutcome.evidence()` returns `ExecutionConfidenceEvidence`, which owns risk, verifiability,
     context sufficiency, domain complexity, required approval, missing context, and evidence-id projection reads over
     an `ExecutionConfidenceReport`. `DynamicWorkflowEvidenceContext`, dynamic workflow evidence rules, and
     `DynamicWorkflowPlanProjector` now use that value object instead of unpacking confidence dimension scores,
     required approvals, or missing context directly. Existing confidence report, dynamic workflow planning, and
     role-need output contracts remain compatible.
257. Runtime Governance gate material adaptation now reuses confidence evidence reads.
     `ExecutionConfidenceEvidence` now also exposes risk material with copy isolation. `DefaultRuntimeGatePreparer`
     uses the value object for missing context and risk source material before calling `GateMaterialPreparation`,
     keeping Gate material preparation focused on signal and decision creation while avoiding direct confidence report
     collection reads in the application adapter. Existing Gate creation, preparation clearance, and confidence report
     contracts remain compatible.
258. Dynamic workflow role-need prioritization moved into a domain value object.
     `DynamicWorkflowRoleNeedPortfolio` now owns the rule that only one need per role is retained and `required`
     evidence replaces weaker priorities for the same role. `createDynamicWorkflowEvidenceCompiler(...)` now collects
     rule output through that domain value object instead of an application-local map helper. Existing role-need DTOs,
     custom evidence rule injection, and dynamic workflow planning behavior remain compatible.
259. Runtime workflow need evidence now combines confidence and task-profile reads in the domain.
     `RuntimeWorkflowNeedEvidence` wraps an execution confidence report and optional runtime task profile, exposing
     confidence evidence, tool exposure, context workflow evidence, verification workflow evidence, specialist need,
     and knowledge-role support through domain value-object reads. `DynamicWorkflowEvidenceContext` remains as the
     application-facing compatibility wrapper for evidence rules, but now delegates those reads to the domain value
     object instead of constructing `RuntimeTaskProfileModel` and `ExecutionConfidenceEvidence` itself. Existing
     dynamic workflow evidence rule contracts and role-need outputs remain compatible.
260. Runtime Collaboration risk-review need judgment now lives in a domain policy.
     `RiskReviewRoleNeedPolicy` evaluates confidence risk score, approval evidence, tool exposure, and knowledge risk
     evidence from `RuntimeWorkflowNeedEvidence`, returning a `DynamicWorkflowRoleNeedPortfolio`. The application
     `RiskReviewEvidenceRule` now delegates to this policy while keeping the existing evidence rule contract and output
     DTO shape. Route/output-specific dynamic workflow rules remain in application until their adapter boundaries are
     modeled separately.
261. Runtime Collaboration design-review need judgment now lives in a domain policy.
     `DesignReviewRoleNeedPolicy` evaluates workflow knowledge support for the `design_reviewer` role from
     `RuntimeWorkflowNeedEvidence` and returns a `DynamicWorkflowRoleNeedPortfolio`. The application
     `DesignReviewKnowledgeRule` now delegates to this policy while preserving the existing evidence rule contract and
     dynamic workflow role-need output shape.
262. Runtime Collaboration domain-specialist need judgment now lives in a domain policy.
     `DomainSpecialistRoleNeedPolicy` evaluates domain complexity evidence and runtime profile specialist demand from
     `RuntimeWorkflowNeedEvidence`, returning a `DynamicWorkflowRoleNeedPortfolio`. The application
     `DomainComplexityEvidenceRule` now delegates to this policy while preserving existing dynamic workflow role-need
     output and threshold behavior.
263. Runtime Collaboration verification and context-scout need judgment now lives in domain policies.
     `VerificationRoleNeedPolicy` evaluates verifiability confidence, output verification evidence, runtime profile
     verification evidence, workspace-edit route requirements, and knowledge support for the `test_planner` role from
     `RuntimeWorkflowNeedEvidence`, returning a `DynamicWorkflowRoleNeedPortfolio`. `ContextScoutRoleNeedPolicy`
     evaluates context sufficiency confidence, inspection insufficiency, missing context evidence, and context workflow
     interruption from the same evidence value object. The application `VerificationEvidenceRule` and
     `ContextSufficiencyEvidenceRule` now only adapt route, output contract, and inspection signals into those policies,
     preserving existing role-need output contracts while reducing procedural workflow judgment in application code.
264. Runtime Material context load planning now has a domain value object for load collections.
     `ContextPackageLoadPlan.fromRuntimeMaterial(...)` returns a `ContextPackageLoadPlanSet`, which owns the ordered
     runtime material load list, required load ids, load count, snapshots, and copy isolation. `RuntimeContextLoadPlanner`
     now adapts route workspace-root requirements and delegates workspace, agent, continuation, and evidence-ref load
     collection assembly to this domain value object, preserving existing `ContextLoadPlanItem` output while reducing
     list-building logic in application code.
265. Runtime Material handoff package planning now has a domain material value object.
     `HandoffPackagePlanningMaterial` owns loaded handoff refs, reload-applied refs, missing reload kinds, selected
     context buckets, diagnosis projection, continuation review reads, sufficiency/readiness, filtered refs, budget
     summary, snapshots, and copy isolation. `HandoffPackagePlanBuilder` now delegates reload/ref/filter/budget
     material assembly to that value object while keeping route/output/task projection in application and preserving
     existing handoff plan, filtered ref, sufficiency, and budget output shapes.
266. Runtime Capability MCP approval exposure now lives in the tooling domain outcome.
     `ToolCapabilityProvisioningOutcome.capabilitySetSnapshot(...)`, `capabilityAccess(...)`, and
     `requiredApprovals(...)` now accept an MCP approval naming policy so runtime projection can request server-name
     based approval ids without rewriting MCP load objects in application code. `RuntimeToolProjectionManifest` now
     delegates MCP approval id normalization to the tooling domain while keeping provider-specific projection,
     environment variables, and instruction rendering in the application projection boundary.
267. Runtime Preparation material plan ref normalization now lives in the runtime-preparation domain.
     `RuntimePreparationMaterialPlan` and `DefaultRuntimePreparationMaterialPreparation` now accept material refs as
     strings, `RuntimePreparationRefSource`, or ref snapshots and normalize them into the stored material plan source.
     `DefaultRuntimePreparationLifecyclePreparer` no longer rehydrates `ContextPackage` or `HandoffPackage` only to
     extract refs, keeping application lifecycle orchestration focused on collaborator preparation while the
     runtime-preparation domain owns material ref validation, normalization, and copy isolation.
268. Runtime Capability grant source assembly now lives in the execution-configuration domain.
     `CapabilityGrantSourceSet.fromRuntimeLoads(...)` owns the ordered conversion from tool, skill, MCP, assistant hook,
     and runtime policy hook loads into `CapabilityGrantSource` material with copy isolation. `DefaultRuntimeGrantSourcePreparer`
     now passes runtime load collections to that domain value object instead of constructing grant source arrays directly
     in application code, preserving existing `ConfigurationMaterialPreparation` and grant/approval preparation behavior.
269. Runtime Collaboration planned handoff link application now lives on the collaboration root.
     `Collaboration.connectPlannedHandoffs(...)` applies planned workflow handoff links through the aggregate root while
     preserving the existing link target invariants. `DynamicWorkflowPlanningSession` no longer loops over generated
     edges and connects each `Link` directly; it delegates the transition to `Collaboration`, and
     `DynamicWorkflowPlanProjector` reads plan edges back from `collaboration.handoffLinks()`, keeping public
     `DynamicWorkflowPlan` output compatible while reducing workflow link orchestration in application code.
270. Runtime Capability projection status judgment now lives in the tooling domain.
     `RuntimeCapabilityProjectionStatus` owns the mapping from runtime decision status plus approval requirement into
     provider-neutral projection status (`enabled`, `requires_approval`, `blocked`). `runtime-tool-projection.ts` keeps
     the existing `RuntimeProjectedStatus` export as a compatibility alias while delegating status interpretation to
     the tooling domain, leaving application projection focused on SDK/CLI environment and instruction rendering.
271. Runtime Capability tool guard judgment now lives in the tooling domain.
     `DefaultToolGuardPolicy` owns public URL validation, private network blocking, prompt-injection marker detection,
     result size capping, and blocked-result material creation. `application/tool-runtime/tool-guard.ts` now preserves
     the existing `validateToolInput`, `validateToolResult`, and `blockedToolResult` API as a thin wrapper over the
     tooling domain policy, keeping runtime policy hook wiring compatible while moving guardrail judgment out of
     application code.
272. Runtime Improvement target resolution invariants now live in the quality domain.
     `AppliedImprovementTargetResolution.ensureResolved(...)` enforces that workflow and agent targets required by an
     accepted proposal are present before `AppliedImprovementPlan.applyToResolvedTargets(...)` can produce application
     material. `createApplyImprovementUseCase(...)` now only loads candidate targets from repositories and delegates
     missing-target validation to the domain plan, preserving existing error messages while reducing application-owned
     improvement lifecycle judgment.
273. Runtime Quality harness signal collection scope now lives in the preset domain.
     `HarnessMetricSelection.signalCollectionScope(...)` returns `HarnessSignalCollectionScope`, which owns the
     provider-neutral signal modules, enabled metric ids, default seven-day lookback window, snapshots, and copy
     isolation. `createComputeQualityHeatmapUseCase(...)` now asks the enabled metric selection for that scope before
     calling the outbound `HarnessSignalGateway`, keeping gateway I/O in application while moving signal collection
     scope judgment out of the use-case.
274. Runtime Improvement proposal use-case now works through the QualityProfile aggregate root directly.
     `createProposeImprovementUseCase(...)` rehydrates `QualityProfile` once, records the proposal transition through
     `qualityProfile.proposeImprovements(...)`, saves the root snapshot, and reads newly created proposals through
     `QualityProfileProposalChanges`. The application use-case no longer calls the snapshot wrapper and then rehydrates
     the updated profile again, while repository orchestration and missing-resource errors remain in application code.
275. Harness metric configuration output now uses the catalog change value object.
     `createConfigureHarnessMetricsUseCase(...)` returns `HarnessMetricConfigurationChanges.updatedCount()` from
     `HarnessMetricCatalog.applyConfiguration(...)` instead of counting requested update DTOs in application code.
     The catalog remains responsible for deciding which configured metrics were actually changed, and the use-case
     remains responsible for repository load/save and inbound output projection.
276. Runtime Preparation material clearance normalization now lives in the runtime-preparation domain.
     `RuntimePreparationMaterialPlan` accepts raw clearance input, `RuntimePreparationClearance`, or any structural
     clearance source that can answer `canProceed()` and `interruptionReason()`. `DefaultRuntimePreparationLifecyclePreparer`
     now passes `GateClearanceReview` directly into material preparation instead of rebuilding a plain clearance DTO in
     application code, preserving existing preparation material snapshots while keeping clearance material adaptation
     behind the Runtime Preparation value object.
277. Runtime Capability tool recommendation selection now lives in the tooling domain.
     `ToolCapabilityRecommendationSet` and `ToolRecommendationSelection` own recommendation confidence filtering,
     public URL target validation, capability filtering, deduplication, snapshots, and copy isolation. The application
     `tool-planner.ts` keeps message URL evidence extraction, injectable recommendation evidence sources, and tool
     policy resolution, then asks the tooling domain value object for selected plan items. Existing
     `ToolCapabilityRecommendationEvidence` exports remain available through the planner compatibility surface.
278. Runtime Preparation gate confidence material now lives in the confidence domain.
     `ExecutionConfidenceGateMaterial` owns the gate-facing projection of an execution confidence report, including
     decision, score, threshold, missing context, risks, snapshots, and copy isolation. `DefaultRuntimeGatePreparer`
     now passes that domain value object snapshot into `GateMaterialPreparation` instead of rebuilding confidence
     material from raw report fields in application code. `Decision Gate` keeps its existing structural material
     source contract, and preparation behavior remains compatible.
279. Dynamic workflow review escalation now depends on confidence posture behavior.
     `ReviewEscalationConfidence` normalizes either a score/threshold source or an object that can answer
     `belowThreshold()`. `DynamicWorkflowReviewEscalationPolicy` no longer directly assumes score field access for
     its threshold posture decision, and `DefaultRuntimeDynamicWorkflowPreparer` now passes
     `ExecutionConfidenceOutcome` into the policy instead of assembling a raw score/threshold DTO in application code.
     Existing score/threshold policy inputs remain compatible.
280. Dynamic workflow trigger selection now depends on confidence posture behavior.
     `DynamicWorkflowTriggerConfidence` normalizes either raw score/threshold/risk material or an object that can
     answer `belowThreshold()` and `hasRisks()`. `DynamicWorkflowTriggerPolicy` now selects low-confidence and risk
     triggers through that value object, while `DynamicWorkflowPlanningSession` passes `ExecutionConfidenceOutcome`
     to the policy instead of the full inbound request. `DynamicWorkflowPlanProjector` also uses
     `ExecutionConfidenceOutcome.requiresApproval()` for approval projection rather than rebuilding confidence
     evidence in application code. Existing raw trigger policy inputs remain compatible.
281. Dynamic workflow planning choice now depends on confidence decision behavior.
     `DynamicWorkflowPlanningConfidenceDecision` normalizes either a raw decision string or an object that can answer
     `decision()`. `DynamicWorkflowDecisionPolicy` now routes stop, context request, and approval wait choices through
     that domain value object, while `DynamicWorkflowPlanningSession` passes the already-created
     `ExecutionConfidenceOutcome` into the policy instead of reading `input.confidence.decision` directly. Existing
     raw decision string inputs remain compatible.
282. Dynamic workflow max parallelism projection now lives on the spawn budget value object.
     `DynamicWorkflowSpawnBudget.parallelismForNodeCount(...)` owns the bounded parallelism calculation for planned
     workflow nodes. `DynamicWorkflowPlanProjector` no longer performs the `Math.max/Math.min` combination directly
     when filling `policy.maxParallelism`, while the existing public `DynamicWorkflowPlan` output shape remains
     unchanged.
283. Runtime gate guardrail material projection now lives in the decision-gate domain.
     `GateGuardrailMaterial` owns the gate-facing projection of a blocking guardrail source, including hook name,
     reason, optional absence, snapshots, and copy isolation. `DefaultRuntimeGatePreparer` now passes that snapshot
     into `GateMaterialPreparation` instead of rebuilding a `{ hookName, reason }` object in application code. Runtime
     policy hook dispatch and the public `blockingGuardrail` output remain in the application boundary.
284. Execution confidence decision-to-trace-status mapping now lives in the confidence domain.
     `ExecutionConfidenceRuntimeStatus` owns the mapping from confidence decisions to provider-neutral runtime trace
     status values. The application `traceStatusForConfidenceDecision(...)` function remains as a compatibility
     wrapper, and `runtime-preparation-trace.ts` now delegates its internal confidence status projection to the same
     value object instead of duplicating decision string checks.
285. Execution confidence transition summary formatting now lives in the confidence domain.
     `ExecutionConfidenceTransitionSummary` owns score/threshold percent rounding, low-confidence action labeling,
     recommended-agent suffix formatting, snapshots, and copy isolation. The application `confidenceTransitionSummary(...)`
     function remains as a compatibility wrapper, and `runtime-preparation-trace.ts` now delegates its internal
     transition summary projection to the same value object instead of duplicating label and string assembly logic.
286. Runtime task class inference now lives in the confidence domain.
     `ExecutionTaskClassInference` owns the mapping from runtime intent and agent scope to `ExecutionTaskClass`, with
     snapshots and copy isolation. The application `inferChatRuntimeTaskClass(...)` function remains as a compatibility
     wrapper over the existing chat runtime input shape, but the confidence domain performs the actual structural
     intent/scope classification without importing application port types.
287. Runtime guardrail blocking selection now lives in the decision-gate domain.
     `GateGuardrailMaterial.firstBlockingSource(...)` owns the structural decision that a guardrail source blocks
     runtime preparation. `DefaultRuntimeGuardrailPreparer` still dispatches runtime policy hooks and returns the
     existing `RuntimePolicyHookResult` as the public `blockingGuardrail`, but it no longer performs the raw
     `decision === 'block'` selection in application code.
288. Dynamic workflow review escalation now reads blocking guardrail posture through the decision-gate value object.
     `DefaultRuntimeDynamicWorkflowPreparer` still passes the existing `hasBlockingGuardrail` compatibility input to
     `DynamicWorkflowReviewEscalationPolicy`, but the boolean is now derived from
     `GateGuardrailMaterial.blocksPreparation()` instead of raw optional hook-result presence. This keeps runtime hook
     dispatch in application code while letting the decision-gate domain own the preparation-blocking meaning.
289. Runtime Preparation capability manifest material requirement now lives in the runtime-preparation domain.
     `RuntimePreparationCapabilityManifestMaterial` owns the rule that a preparation gets a capability manifest ref
     only when capability material exists, including the stable `-capability-manifest` ref naming and non-negative
     capability count invariant. `DefaultRuntimePreparationLifecyclePreparer` now passes the capability card count to
     that value object instead of directly checking `capabilityCards.length > 0` and constructing the ref string in
     application code.
290. Handoff start requirement now lives in the handoff domain.
     `HandoffPackageStartRequirement` owns the structural decision that runtime material requires a handoff package
     before subagent start. `DefaultRuntimeGuardrailPreparer` still dispatches policy hooks from the application
     boundary, but it no longer converts `assemblyPlan.handoff` with a raw `Boolean(...)`; it asks the handoff domain
     value object whether the start requirement is required.
291. Dynamic workflow approval projection now reads planning decision posture through the workflow-declaration value object.
     `DynamicWorkflowPlanProjector` still produces the existing public `policy.requiresApproval` boolean, but it now
     combines `ExecutionConfidenceOutcome.requiresApproval()` with
     `DynamicWorkflowPlanningConfidenceDecision.requestsApproval()` instead of directly checking
     `decision === 'request_approval'` in application projection code.
292. Dynamic workflow plan rationale now lives in the workflow-declaration domain.
     `DynamicWorkflowPlanningRationale` owns the node-count based rationale text and validates node-count input.
     `DynamicWorkflowPlanProjector` still produces the same public `rationale` string, but it no longer performs the
     raw `nodes.length > 1` branch or message formatting in application projection code.
293. Runtime MCP approval descriptor projection now uses the tooling projection status value object.
     `RuntimeMcpProjectionItem` still produces the existing `approvalDescriptor` public shape, but descriptor presence
     is now gated by `RuntimeCapabilityProjectionStatus.requiresApproval()` instead of directly combining
     `mcp.requiresApproval` and `mcp.status === 'requires_approval'` in application projection code.
294. Runtime task profile output-contract presence now lives on the runtime-session output contract model.
     `RuntimeOutputContractModel.declaresOutputContract()` owns the read question used by task profile derivation.
     `createRuntimeTaskProfileDeriver()` still emits the existing `output.hasContract` field, but it no longer builds
     that boolean from `schemaName() ?? outputKindLabel()` in application code.
295. Workspace edit planning need now lives in the runtime-session domain.
     `RuntimeWorkspaceEditPlanningNeed` owns the combined route/output-contract question used by
     `WorkspaceEditPlanningRule`: whether runtime material requires workspace edit planning. The rule still emits the
     same implementation-planner role need, but it no longer directly combines
     `routeRequirement.producesWorkspaceEditPlan()` with `outputContract.workflowExpectedOutput() === 'workspace_edit_plan'`.
296. Context inspection recovery posture now lives on the context-package inspection outcome.
     `RuntimeContextInspectionOutcome.requiresContextRecovery()` owns the meaning that an inspected context package is
     insufficient enough to require recovery before dynamic workflow planning continues. `ContextSufficiencyEvidenceRule`
     still passes the existing `inspectionInsufficient` compatibility input into `ContextScoutRoleNeedPolicy`, but it no
     longer directly compares `input.inspection?.status === 'insufficient'` in application code.
297. Tool guard allow/block posture now lives in the tooling domain.
     `ToolGuardDecisionPosture` owns the reusable meaning of whether a tool guard decision blocks or allows tool use,
     with label copy isolation for trace projection. `dispatchRuntimePolicyHooks(...)` still performs hook dispatch and
     creates the existing blocked tool result at the application boundary, but it no longer compares
     `guard.decision === 'block'` or `guard.decision !== 'block'` directly.
298. Handoff start hook dispatch now uses the handoff permission value object.
     `dispatchRuntimePolicyHooks(...)` no longer derives sub-agent start allowance by scanning hook result decisions.
     It asks `HandoffPackageStartPermission.allowed()` for the domain meaning while preserving the existing
     `validateHandoffPackage` hook result and dispatch summary public shape.
299. Runtime driver stream completion and session output detection now live in the trace domain.
     `RuntimeDriverStreamCompletion` owns whether a workflow AI stream event carries completed text, and
     `RuntimeDriverSessionOutput` owns whether a runtime driver event carries created output. `runtime-driver-session.ts`
     still adapts provider-neutral events into the existing public driver result shape, but it no longer compares
     `input.event.type === 'completed'` or `collectedEvent.type === 'output_created'` directly in application code.
300. Handoff runtime policy hook provisioning now lives in the tooling domain.
     `ToolCapabilityHandoffProvision` owns the structural decision that a handoff flow requires handoff-related runtime
     policy hook provisioning. `RuntimeCapabilityLoadPlanner` still adapts chat assembly input into the existing
     `ToolCapabilityProvisioningInput` shape, but it no longer builds `{ required: true }` from a raw handoff-flow
     presence check directly in application code.
301. Runtime task profile inspection counts now use the context inspection outcome.
     `RuntimeContextInspectionOutcome` already owns missing, risky, and misplaced context counts with copy isolation.
     `createRuntimeTaskProfileDeriver()` now uses that outcome when projecting inspection material into
     `RuntimeTaskProfileDerivation`, instead of directly reading `inspection.missingContext.length`,
     `inspection.riskyContext.length`, and `inspection.misplacedContext.length` in application code.
302. Runtime confidence manifest context count now uses the context material inventory.
     `RuntimeLoadedContextInventory` owns the count of loaded runtime context material with snapshot semantics.
     `DefaultRuntimeConfidencePreparer` still projects the existing `runtimeManifest.loadedContextCount` field for
     confidence evaluation, but it no longer reads `input.manifest.loadedContext?.length ?? 0` directly in application
     code.
303. Runtime Preparation capability manifest material now accepts capability sources directly.
     `RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources(...)` owns the count of dynamic workflow
     capability sources when deriving an optional capability manifest ref. `DefaultRuntimePreparationLifecyclePreparer`
     still passes the existing dynamic workflow capability cards, but it no longer reads
     `input.dynamicWorkflow.capabilityCards.length` directly in application code.
304. Runtime Preparation trace now owns deferred handoff reload trace selection.
     `RuntimePreparationTrace.deferredHandoffReload(...)` combines handoff package presence and handoff reload policy
     material to decide whether a `handoff_reload_deferred` trace item should be emitted. `projectRuntimePreparationTrace`
     still returns the same trace projection shape, but it no longer directly checks `!input.handoffPackage &&
     input.handoffReloadPlan` or reload request presence in application code.
305. Gate guardrail decision posture now drives guardrail trace status.
     `GateGuardrailDecisionPosture` owns the reusable gate meaning of block and warning guardrail decisions.
     `RuntimePreparationTrace.guardrail(...)` still emits the existing guardrail trace item shape, but it no longer
     directly compares raw guardrail decision strings when deriving failed/running/success trace status.
306. Runtime negotiation evidence now reuses gate guardrail decision posture.
     `RuntimeNegotiationEvidenceSet.collect(...)` still emits the existing negotiation evidence shape, but it now asks
     `GateGuardrailDecisionPosture` whether a guardrail blocks preparation or warns before projecting policy-blocking
     and risk evidence. This removes another local `block` / `warn` string comparison from runtime-session evidence
     collection.
307. Runtime context inspection posture now drives confidence and trace status decisions.
     `RuntimeContextInspectionPosture` owns the reusable meaning of context readiness warning and context recovery
     requirements from an inspection status. `RuntimePreparationTrace.contextInspection(...)` and
     `ContextSufficiencyConfidenceEvaluator` preserve their existing public outputs while no longer comparing raw
     inspection status strings directly.
308. Runtime Observation tool-call profile now owns trace source status normalization.
     `RuntimeDriverToolCallProfile` describes the provider-neutral tool call view of tool, terminal, web, and file trace
     source events. `RuntimeDriverTraceEventProfile.from(...)` still emits the existing projected trace event shape, but
     it no longer directly performs terminal blocked-to-failed, web non-failed-to-success, or file action-to-tool-name
     normalization.
309. Runtime Preparation dynamic workflow trace status now lives in a trace value object.
     `RuntimePreparationDynamicWorkflowTraceStatus` owns the failed/running/success posture of dynamic workflow
     preparation traces based on plan status, materialized workflow status, and interruption-like decisions.
     `RuntimePreparationTrace.dynamicWorkflowPlan(...)` preserves the existing trace item shape while no longer
     directly combining those raw status and decision strings.
310. Runtime Preparation low-confidence transition posture now lives in a trace value object.
     `RuntimePreparationLowConfidenceTransition` owns whether a confidence report below threshold should emit a
     transition trace and whether that transition is running or failed. `RuntimePreparationTrace.lowConfidenceTransition`
     preserves the existing handoff trace shape and confidence summary text while no longer directly comparing score
     against threshold or low-confidence action against `stop`.
311. Dynamic Workflow plan execution policy projection now lives in a workflow declaration value object.
     `DynamicWorkflowPlanExecutionPolicy` owns the `DynamicWorkflowPlan.policy` projection meaning for spawn budget,
     approval requirement, and max parallelism. `DynamicWorkflowPlanProjector` preserves the existing public plan output
     shape while no longer directly combining node count, confidence approval, planning decision approval, and spawn
     budget parallelism in application code.
312. Dynamic Workflow plan projection now consumes workflow node count through the collaboration domain read object.
     `DynamicWorkflowPlanningRationale.fromWorkflowNodes(...)` and
     `DynamicWorkflowPlanExecutionPolicy.fromWorkflowNodes(...)` accept a workflow node count source, so
     `DynamicWorkflowPlanProjector` can preserve the same rationale text and policy output without directly reading
     `nodes.length` as business meaning.
313. Dynamic Workflow context sufficiency evidence now uses a context-package recovery evidence value object.
     `RuntimeContextRecoveryEvidence` owns whether an optional context inspection report exists and whether it requires
     context recovery. `ContextSufficiencyEvidenceRule` preserves the existing context scout role need behavior while no
     longer combining optional inspection absence with `requiresContextRecovery()` fallback logic in application code.
314. Runtime Preparation trace projection now delegates dynamic workflow trace eligibility to the trace domain.
     `RuntimePreparationTrace.dynamicWorkflowPreparation(...)` owns whether a dynamic workflow trace can be emitted from
     optional plan and materialized workflow inputs. `projectRuntimePreparationTrace(...)` preserves the existing trace
     output shape while no longer checking `dynamicWorkflowPlan && dynamicWorkflow` in application code.
315. Runtime Preparation hook dispatch trace posture now lives in a trace value object.
     `RuntimePreparationHookDispatchPosture` owns whether a hook dispatch summary should project as failed, running, or
     success from blocked and warning counts. `RuntimePreparationTrace.hookDispatch(...)` preserves the existing
     guardrail trace output and summary text while no longer deriving status inline from primitive count checks.
316. Runtime Confidence task profile derivation now owns missing workflow knowledge evidence normalization.
     `RuntimeTaskProfileDerivation` already normalizes absent `knowledgeEvidence` to an empty evidence set. 
     `createRuntimeTaskProfileDeriver()` now passes the optional evidence through instead of applying `?? []` in
     application code, preserving the public `RuntimeTaskProfile.knowledgeEvidence` shape.
317. Runtime Preparation handoff reload request trace posture now lives in a trace value object.
     `RuntimePreparationHandoffReloadRequestPosture` owns whether a handoff reload request should project as failed,
     running, or success from request severity. `RuntimePreparationTrace.handoffReloadRequested(...)` preserves the
     existing trace output shape while no longer deriving status inline from raw severity strings.
318. Dynamic Workflow agent capability catalog now owns missing candidate normalization.
     `DynamicWorkflowAgentCapabilityCatalog.fromCandidates(...)` accepts absent candidates and returns an empty
     capability catalog. `DefaultRuntimeDynamicWorkflowPreparer` preserves the existing capability card output shape
     while no longer applying `agentCandidates ?? []` before projecting cards.
319. Runtime loaded context inventory now owns inspection input material normalization.
     `RuntimeLoadedContextInventory.loadedItems()` returns a defensive loaded-context read material. 
     `DefaultRuntimeInspectionPreparer` preserves the existing inspect-context input shape while no longer applying
     `manifest.loadedContext ?? []` directly in application code.
320. Workflow knowledge evidence set now owns preparation evidence normalization.
     `WorkflowKnowledgeEvidenceSet` defensively stores workflow knowledge evidence and normalizes missing evidence to an
     empty set. `RuntimeTaskProfileDerivation` and `createPrepareRuntimeExecutionUseCase(...)` preserve the existing
     read-model shape while no longer normalizing optional workflow knowledge evidence in application code.
321. Runtime filesystem mount inventory now owns missing sandbox mount normalization.
     `RuntimeFilesystemMountInventory` represents an absent runtime sandbox policy as an empty mount inventory and
     returns defensive mount snapshots. `RuntimeToolProjectionManifest.environmentFor(...)` preserves the existing
     `COLLAB_RUNTIME_MOUNTS` environment shape while no longer applying `runtimeSandbox?.mounts ?? []` directly.
322. Runtime capability projection access now owns MCP capability exposure.
     `RuntimeCapabilityProjectionAccess` answers allowed tools, blocked tools, resources, and prompts from projection
     status. `RuntimeMcpProjectionItem.fromLoad(...)` preserves the existing MCP projection shape while no longer
     branching on `status.isEnabled()` for each exposed capability collection.
323. Tool capability recommendation set now owns optional recommendation evidence normalization and extension.
     `ToolCapabilityRecommendationSet.from(...)` accepts absent evidence, and `withEvidence(...)` extends a set without
     leaking array merge details to application code. `createAgentToolPlanner(...)` preserves the existing tool plan
     output while no longer applying `request.recommendations ?? []` directly.
324. Tool recommendation request text now owns public URL target extraction.
     `ToolRecommendationRequestText` extracts deduplicated public URL targets from request text, including trailing
     punctuation cleanup. `MessageUrlToolRecommendationEvidenceSource` preserves the existing URL-driven `web.fetch`
     recommendation output while no longer owning regex URL extraction and target normalization.
325. Workflow AI text reply now owns fallback stream event chunking.
     `WorkflowAITextReply` materializes fallback started/text_delta/completed events from generated text. 
     `createGenerateAgentReplyUseCase(...)` preserves the existing stream output shape for non-streaming clients while
     no longer applying regex-based 180-character chunking in application code.
326. Dynamic Workflow agent candidate roster now owns planner candidate normalization.
     `DynamicWorkflowAgentCandidateRoster` normalizes missing candidate input to an empty roster and returns defensive
     candidate snapshots. `DefaultRuntimeDynamicWorkflowPreparer` preserves the required `availableAgents` planner input
     shape while no longer applying `agentCandidates ?? []` directly.
327. Runtime agent manifest assets now own manifest ref fallback.
     `RuntimeAgentManifestAssets` projects personal/team manifest source, explicit skill/MCP/assistant-hook refs,
     shorthand asset fallback, and init script labels. `createChatRuntimeManifestSnapshot(...)` preserves the existing
     manifest output shape while no longer branching on `agent?.skillRefs?.length`, `agent?.mcpRefs?.length`, or
     `agent?.assistantHookRefs?.length` in application code.
328. Harness dashboard recent improvements now own optional history normalization.
     `HarnessDashboardRecentImprovements` represents absent dashboard improvement history as an empty recent improvement
     record set. `createAutoApplyImprovementUseCase(...)` preserves the existing auto-apply selection input shape while
     no longer applying `improvementHistory?.records() ?? []` in application code.
329. Workflow AI chat transcript now owns runtime context append behavior.
     `WorkflowAIChatTranscript` finds the last user message, appends runtime context, and creates a user message when
     no user message exists. `withAgentToolResultContext(...)` preserves the existing message output shape while no
     longer implementing reverse user-message lookup and string append in application code.
330. Tool result context blocks now own local tool result and inventory prompt material.
     `ToolResultContextBlock` and `ToolInventoryContextBlock` materialize Collab local tool result/inventory text.
     `withAgentToolResultContext(...)` preserves the existing prompt context text while no longer assembling tool
     result lines, optional target/content/error lines, visible inventory list, or overflow suffix in application code.
331. Workflow AI chat transcript now owns latest user content lookup.
     `WorkflowAIChatTranscript.latestUserContent()` reads the last user message content from a transcript. 
     `MessageUrlToolRecommendationEvidenceSource` preserves the existing URL recommendation behavior while no longer
     reversing messages and searching for the last user message in application code.
332. Runtime execution surface selection now owns provider/connection/workflow evidence branching.
     `RuntimeExecutionSurfaceSelection` selects the execution surface, framework, fallback surfaces, reasoning effort,
     and reason from preferred surface, connection method, provider kind, dynamic workflow decision, and native runtime
     requirements. `DefaultAgentExecutionSelector` preserves the existing `AgentExecutionSelection` shape while no
     longer branching over those primitive facts in application code.
333. Executable model selection now owns provider credential aliases and model fallback decisions.
     `ExecutionModelProviderAliases` names the credential ids accepted for a provider, and
     `ExecutionModelCandidate` selects the preferred, credential-selected, or default supported model candidate.
     `resolveExecutableModel(...)` preserves the existing model resolution output shape while no longer deriving
     OpenAI/Anthropic/Ollama credential aliases or supported-model fallback directly in application code.
334. Executable model connection material now owns provider-neutral connection materialization.
     `ExecutionModelConnectionMaterial` chooses apiKey, CLI, cloud sign-in, or local HTTP connection material from
     provider and credential facts while receiving the default local base URL from application code. 
     `resolveExecutableModel(...)` preserves the existing `ExecutableModelConnection` output shape while no longer
     deriving connection method fallback or connection snapshots directly in application code.
335. Executable model provider roster now owns preferred provider candidate selection.
     `ExecutionModelProviderRoster` narrows resolution candidates to a configured preferred provider, preserves the
     previous all-provider fallback when the preferred id does not match, and represents missing provider configuration.
     `resolveExecutableModel(...)` preserves existing provider resolution behavior while no longer deriving the provider
     candidate list directly in application code.
336. Workspace edit planning role need material now belongs to the confidence domain.
     `WorkspaceEditPlanningRoleNeedPolicy` returns the reusable implementation planner role need portfolio for workspace
     edit planning. `WorkspaceEditPlanningRule` preserves the existing role need output shape while no longer assembling
     the reason, evidence id, expected output, required capabilities, or required context kinds directly in application
     code.
337. Dynamic workflow agent candidate roster now provides capability card material.
     `DynamicWorkflowAgentCandidateRoster.capabilityCards()` projects capability cards from the same normalized roster
     source that provides planner candidates. `DefaultRuntimeDynamicWorkflowPreparer` preserves the existing dynamic
     workflow preparation output shape while no longer interpreting request agent candidates separately for planner
     input and capability card material.
338. Tool recommendation policy allowance now owns allowed recommendation capability material.
     `ToolRecommendationPolicyAllowance` derives selectable recommendation capabilities from web-search and
     browser-fetch policy material. `createAgentToolPlanner(...)` preserves the existing recommendation output shape
     while no longer branching over `webSearch` and `browserFetch` policy strings to assemble allowed capabilities in
     application code.
339. Tool recommendation request text now owns public URL recommendation evidence material.
     `ToolRecommendationRequestText.publicUrlRecommendationEvidence()` projects public URL targets into reusable
     `web.fetch` recommendation evidence with source, confidence, and reason. `MessageUrlToolRecommendationEvidenceSource`
     preserves the existing evidence output shape while no longer mapping extracted URLs to evidence objects in
     application code.
340. Runtime capability load planning now consumes provisioning outcome read methods.
     `RuntimeCapabilityLoadPlanner` preserves the existing runtime capability load output shape while reading
     `ToolCapabilityProvisioningOutcome.toolLoads()`, `skillLoads()`, `mcpLoads()`, `assistantHookLoads()`, and
     `runtimePolicyHookLoads()` instead of spreading provisioning snapshot fields in application code.
341. Runtime negotiation opening snapshot now models response material explicitly.
     `RuntimeNegotiationResponseSnapshot` gives negotiation session responses the same shape expected by the inbound
     negotiation session contract. `createRunNegotiationSessionUseCase(...)` preserves the existing output shape while
     no longer overwriting domain opening responses with a new empty array; it still preserves the wider inbound
     `ConsensusReport` at the application boundary.
