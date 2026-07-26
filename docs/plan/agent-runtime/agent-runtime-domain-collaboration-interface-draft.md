# Agent Runtime Domain Collaboration Interface Draft

## Purpose

This draft refines the domain collaboration model from
[agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
into interface-oriented design guidance.

The goal is not to introduce an interface for every object.
The goal is to identify where polymorphism, domain policy, and domain service contracts are useful while keeping aggregate roots responsible for state transitions and invariants.

This document is intentionally separate from the responsibility boundary document.
It can evolve as current use-case request fields and output fields become clearer.

## Design Position

`agent-runtime` should expose runtime capabilities through application inbound ports, but domain collaboration should be modeled around domain objects.

The design should follow these rules:

- Aggregate roots are concrete domain objects.
- Entities are concrete objects owned and mutated through the aggregate root.
- Value objects are concrete by default and become interfaces only when behavior must be polymorphic.
- Policies express judgment and do not mutate state.
- Domain services coordinate multiple aggregate snapshots, policies, or value objects.
- Factories create or rehydrate aggregate roots only.
- Business judgment stays in policies, domain services, and aggregate roots.
- Cross-domain collaboration uses snapshots, references, or domain events, not another aggregate's internal entity.

## Interface Selection Rules

Use an interface when at least one of these is true:

- Multiple behavior implementations are expected.
- The object expresses a polymorphic role in the responsibility boundary document.
- A policy must be replaceable by runtime option, preset, model, workspace, or team configuration.
- A domain service coordinates multiple aggregate snapshots and should be injected into use cases through a contract.
- The implementation depends on composition-selected collaborators.

Avoid an interface when:

- The object is an aggregate root whose invariants must be protected by concrete behavior.
- The object is a simple value object with no real behavioral variation.
- The interface only mirrors a DTO shape.
- The interface name would describe implementation flow instead of domain language.

## Shared Contract Shape

The following shapes are guidance, not mandatory base interfaces.
Prefer domain-specific names over broad generic interfaces.

```ts
export interface SnapshotSource<TSnapshot> {
  snapshot(): TSnapshot;
}

export interface DomainDecision {
  canProceed(): boolean;
  reasons(): readonly string[];
}
```

Do not force all policies into a generic `Policy<I, O>` contract when a domain-specific name is clearer.

Prefer:

```ts
export interface ReadinessAssessment {
  assess(input: ReadinessAssessmentInput): ClearanceCreateInput;
}
```

over:

```ts
export interface Policy<I, O> {
  decide(input: I): O;
}
```

## Use-Case Field Refinement Method

When a new use-case field is added, classify it before adding it to a large request DTO.

Use this checklist:

| Question | If yes |
|---|---|
| Does it change aggregate state? | Put it behind an aggregate method or entity lifecycle. |
| Is it an immutable descriptor? | Model it as a value object. |
| Does it decide whether something is allowed or sufficient? | Put it in a policy. |
| Does it combine several aggregate snapshots? | Put it in a domain service input. |
| Does it identify another aggregate or external material? | Use a reference or snapshot, not the mutable object. |
| Does it come from SDK, CLI, filesystem, MCP, or storage? | Keep it behind an outbound port or adapter projection. |
| Does it need to be shown outside the module? | Expose a read model or inbound output type, not internal domain objects. |

### Field Inventory Template

Use this template when refining a use-case input.

```md
Field:
Meaning:
Source:
Belongs to:
  - Aggregate Root:
  - Entity:
  - Value Object:
  - Policy input:
  - Domain Service input:
Reference form:
Mutation authority:
Public read model:
```

## Use-Case Control Flow Rule

Use-case examples should prefer guard clauses and single-direction progress.
Do not write `else` blocks when the alternative path can return or complete the domain transition early.

Preferred:

```ts
const validation = resultValidation.validate({
  result,
  contract: configuration.contract(),
});

if (!validation.accepted()) {
  const failure = failureInterpretation.interpret(validation.failure());
  run.fail(failure);
  return run;
}

run.complete(validation.result());
return run;
```

This keeps use cases readable as a sequence of domain decisions and state transitions.
It also prevents deeply nested orchestration logic from hiding which aggregate owns each transition.

## Aggregate Factory Rule

Factory contracts in this document should be interpreted narrowly.
A domain factory creates or rehydrates the aggregate root for its own bounded context candidate.
It should not expose domain service accessors, policy accessors, adapter accessors, or orchestration shortcuts.

The return value of a domain factory should be the aggregate root.

```ts
export interface PlanFactory {
  create(input: PlanCreateInput): Plan;
  rehydrate(snapshot: PlanSnapshot): Plan;
}
```

Avoid this shape:

```ts
export interface PlanFactory {
  admit(input: PlanAdmissionInput): PlanAdmissionResult;
}
```

`PlanAdmissionResult` is not an aggregate root.
It is a value object returned by a domain service.
The domain service result may contain or produce the aggregate creation input, and the factory then creates the aggregate root.

Preferred collaboration:

```ts
const admission = planAdmission.assess(request);

if (!admission.accepted()) {
  return admission.toInterruptionOutput();
}

const plan = planFactory.create(admission.toCreateInput());
```

This separation keeps the model explicit:

- Factory returns aggregate root.
- Domain service returns a result value object or aggregate create input.
- Policy returns a decision value object.
- Aggregate root owns state transitions.
- Use case coordinates the collaboration through contracts.

### Factory Dependency Rule

Factories may receive lower-level creation helpers for polymorphic value objects or entities, but those helpers are not the domain-level factory for the bounded context.

Allowed:

```ts
export class DefaultConfigurationFactory implements ConfigurationFactory {
  constructor(
    private readonly grantFactory: GrantFactory,
    private readonly contractFactory: OutputContractFactory,
    private readonly projectionFactory: ProjectionFactory,
  ) {}

  create(input: ConfigurationCreateInput): Configuration {
    return Configuration.create({
      grants: input.grants.map((grant) => this.grantFactory.create(grant)),
      boundary: Boundary.from(input.boundary),
      contract: this.contractFactory.create(input.contract),
      projection: this.projectionFactory.create(input.projection),
    });
  }

  rehydrate(snapshot: ConfigurationSnapshot): Configuration {
    return Configuration.rehydrate(snapshot);
  }
}
```

Avoid adding methods such as `compatibility()`, `assessment()`, `inspection()`, or `planning()` to aggregate factories.
Those are domain service contracts and should be injected separately into use cases or higher-level collaboration services.

### Domain Service Result Rule

When a domain service coordinates multiple aggregate snapshots, it should normally return one of these:

- a result value object;
- an aggregate create input;
- a domain command object to be applied to an aggregate root.

For example:

```ts
export interface ReadinessAssessment {
  assess(input: ReadinessAssessmentInput): ClearanceCreateInput;
}

export interface ClearanceFactory {
  create(input: ClearanceCreateInput): Clearance;
  rehydrate(snapshot: ClearanceSnapshot): Clearance;
}
```

The assessment decides the readiness meaning.
The factory creates the `Clearance` aggregate root from that decision material.

## Aggregate Root Code Pattern

Aggregate roots should make domain collaboration readable through behavior.
They should not expose internal collections or ask the use case to coordinate entity internals.

Use these code rules:

- Fields are private.
- Mutable entities are owned by the aggregate root.
- Value objects are immutable.
- A method with side effects returns `void`.
- A method without side effects returns a domain-named value object, snapshot, reference, or decision object.
- A reusable read decision should be modeled as a value object instead of a raw boolean.
- Existing boolean read methods may remain only as compatibility wrappers around a domain value object.
- Invariants are expressed through private methods named with domain language.
- Collection searches are hidden behind private `has...`, `find...`, or `already...` methods.
- Entity-to-entity relations inside an aggregate use local references when identity matters.
- Cross-domain relations use snapshots, references, or domain events.

### Side Effect Method Rule

Preferred:

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
  this.events.push(new ContextReloadRequested(this.id, loadRequest));
}
```

Avoid returning status values from methods that mutate aggregate state.
If the method changes the aggregate, it should either complete the transition or throw a domain invariant violation.

### Query Method Rule

Query methods should not mutate state.
They should return domain-named value objects, snapshots, references, or decision objects.
When the result is reused by another module-internal collaborator, prefer a value object over a primitive boolean.

```ts
runtimePackageReadiness(): RuntimePackageReadiness {
  return RuntimePackageReadiness.assess({
    state: this.state,
    material: this.material,
    issues: this.issues,
  });
}

canPrepareRuntimePackage(): boolean {
  return this.runtimePackageReadiness().canPrepareRuntimePackage();
}

snapshot(): ContextPackageSnapshot {
  return {
    id: this.id,
    items: this.items.map((item) => item.snapshot()),
    findings: this.findings.map((finding) => finding.snapshot()),
    budget: this.budgetValue,
  };
}
```

In this example, `canPrepareRuntimePackage()` is a compatibility wrapper.
The reusable read result is `RuntimePackageReadiness`.

### Internal Invariant Method Rule

Do not leave low-level conditions in public aggregate methods.
Name private methods after the domain rule they protect.

Preferred:

```ts
private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
  if (!this.hasLoadedItem(loadRequest.itemRef())) {
    throw new DomainInvariantViolation('Reload request targets unknown context item.');
  }
}

private hasLoadedItem(itemRef: ContextItemRef): boolean {
  return this.items.some((item) => item.matches(itemRef));
}
```

Avoid:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  throw new DomainInvariantViolation('Reload request targets unknown context item.');
}
```

The invariant method explains the rule.
The search method explains how the aggregate checks its internal collection.

### Entity Collaboration Example: Context Package

```ts
export class ContextPackage {
  private constructor(
    private readonly id: ContextPackageId,
    private readonly items: ContextItem[],
    private readonly findings: ContextFinding[],
    private readonly budgetValue: Budget,
    private readonly events: DomainEvent[],
  ) {}

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
    this.events.push(new ContextReloadRequested(this.id, loadRequest));
  }

  acceptFinding(finding: ContextFinding): void {
    if (this.alreadyTracksFinding(finding)) {
      return;
    }

    this.ensureFindingTargetsLoadedItem(finding);
    this.findings.push(finding);
  }

  private markRelatedFindingAsReloadRequested(loadRequest: LoadRequest): void {
    const finding = this.findFindingFor(loadRequest.itemRef());

    if (finding === undefined) {
      return;
    }

    finding.markReloadRequested(loadRequest);
  }

  private ensureFindingTargetsLoadedItem(finding: ContextFinding): void {
    if (!this.hasLoadedItem(finding.itemRef())) {
      throw new DomainInvariantViolation('Finding targets unknown context item.');
    }
  }

  private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
    if (!this.hasLoadedItem(loadRequest.itemRef())) {
      throw new DomainInvariantViolation('Reload request targets unknown context item.');
    }
  }

  private hasLoadedItem(itemRef: ContextItemRef): boolean {
    return this.items.some((item) => item.matches(itemRef));
  }

  private alreadyTracksFinding(finding: ContextFinding): boolean {
    return this.findings.some((tracked) => tracked.sameAs(finding));
  }

  private findFindingFor(itemRef: ContextItemRef): ContextFinding | undefined {
    return this.findings.find((finding) => finding.affects(itemRef));
  }
}
```

The aggregate root owns the transition.
`ContextItem` and `ContextFinding` provide small role-specific messages.

```ts
class ContextItem {
  matches(ref: ContextItemRef): boolean {
    return this.refValue.equals(ref);
  }
}

class ContextFinding {
  markReloadRequested(loadRequest: LoadRequest): void {
    if (!this.affects(loadRequest.itemRef())) {
      throw new DomainInvariantViolation('Reload request does not match finding target.');
    }

    this.reloadRequest = loadRequest;
  }

  affects(itemRef: ContextItemRef): boolean {
    return this.itemRefValue.equals(itemRef);
  }

  sameAs(other: ContextFinding): boolean {
    return this.refValue.equals(other.ref());
  }
}
```

### Entity Collaboration Example: Agent Collaboration

```ts
export class Collaboration {
  assignStep(step: Step): void {
    this.ensureStepParticipantExists(step);
    this.ensureStepIsNotDuplicated(step);
    this.steps.push(step);
  }

  addCheckpoint(checkpoint: Checkpoint): void {
    this.ensureCheckpointTargetsKnownStep(checkpoint);
    this.checkpoints.push(checkpoint);
  }

  private ensureStepParticipantExists(step: Step): void {
    if (!this.hasParticipant(step.participantRef())) {
      throw new DomainInvariantViolation('Step references unknown participant.');
    }
  }

  private ensureStepIsNotDuplicated(step: Step): void {
    if (this.steps.some((existing) => existing.sameAs(step))) {
      throw new DomainInvariantViolation('Step already exists.');
    }
  }

  private ensureCheckpointTargetsKnownStep(checkpoint: Checkpoint): void {
    if (!this.hasStep(checkpoint.stepRef())) {
      throw new DomainInvariantViolation('Checkpoint references unknown step.');
    }
  }

  private hasParticipant(ref: ParticipantRef): boolean {
    return this.participants.some((participant) => participant.matches(ref));
  }

  private hasStep(ref: StepRef): boolean {
    return this.steps.some((step) => step.matches(ref));
  }
}
```

`Step` references `Participant` through `ParticipantRef`.
`Checkpoint` references `Step` through `StepRef`.
The use case should not wire these entity references directly.

### Entity Collaboration Example: Improvement Proposal

```ts
export class Proposal {
  markApplied(application: Application): void {
    this.ensureProposalCanBeApplied();
    this.ensureApplicationTargetsThisProposal(application);

    this.applicationValue = application;
    this.events.push(new ImprovementApplied(this.id));
  }

  rollbackWith(rollback: Rollback): void {
    this.ensureApplicationExists();
    this.ensureRollbackTargetsApplication(rollback);
    this.ensureRollbackIsAvailable(rollback);

    this.rollbackValue = rollback;
    this.events.push(new ImprovementRolledBack(this.id));
  }

  observe(effect: Effect): void {
    this.ensureApplicationExists();
    this.applicationValue.observe(effect);
    this.events.push(new ImprovementObserved(this.id, effect));
  }

  private ensureProposalCanBeApplied(): void {
    if (this.rejected()) {
      throw new DomainInvariantViolation('Rejected proposal cannot be applied.');
    }
  }

  private ensureApplicationTargetsThisProposal(application: Application): void {
    if (!application.targets(this.id)) {
      throw new DomainInvariantViolation('Application targets a different proposal.');
    }
  }

  private ensureApplicationExists(): void {
    if (this.applicationValue === undefined) {
      throw new DomainInvariantViolation('Proposal has not been applied.');
    }
  }

  private ensureRollbackTargetsApplication(rollback: Rollback): void {
    if (!rollback.targets(this.applicationValue.ref())) {
      throw new DomainInvariantViolation('Rollback targets unknown application.');
    }
  }

  private ensureRollbackIsAvailable(rollback: Rollback): void {
    if (!rollback.isAvailable()) {
      throw new DomainInvariantViolation('Rollback is not available.');
    }
  }
}
```

This pattern keeps the aggregate root in charge of lifecycle transitions while allowing internal entities to provide focused behavior such as `targets`, `observe`, or `isAvailable`.

## Domain Factory Contracts

The following contracts refine the twelve collaboration domains from
[agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md).
Each factory returns only its aggregate root.

### 1. Plan Factory

```ts
export interface PlanAdmission {
  assess(input: PlanAdmissionInput): PlanAdmissionResult;
}

export interface PlanFactory {
  create(input: PlanCreateInput): Plan;
  rehydrate(snapshot: PlanSnapshot): Plan;
}
```

`PlanAdmissionResult` is a value object.
It can expose `accepted()`, `reasons()`, and `toCreateInput()`, but it should not be treated as the factory result.

### 2. Agent Capability Factory

```ts
export interface CapabilityManifestFactory {
  create(input: CapabilityManifestCreateInput): CapabilityManifest;
  rehydrate(snapshot: CapabilityManifestSnapshot): CapabilityManifest;
}

export interface CoverageAssessment {
  assess(input: CoverageAssessmentInput): Coverage;
}

export interface CandidateSelection {
  select(input: CandidateSelectionInput): CandidateSelectionDecision;
}
```

`CoverageAssessment` and `CandidateSelection` are domain services.
They do not hang off the factory.

### 3. Runtime Context Factory

```ts
export interface ContextPackageFactory {
  create(input: ContextPackageCreateInput): ContextPackage;
  rehydrate(snapshot: ContextPackageSnapshot): ContextPackage;
}

export interface ContextInspection {
  inspect(input: ContextInspectionInput): readonly ContextFinding[];
}

export interface ContextRecovery {
  prepare(input: ContextRecoveryInput): readonly LoadRequest[];
}
```

`ContextInspection` produces findings.
The aggregate root records or resolves findings through its own methods.

### 4. Handoff Factory

```ts
export interface HandoffPackageFactory {
  create(input: HandoffPackageCreateInput): HandoffPackage;
  rehydrate(snapshot: HandoffPackageSnapshot): HandoffPackage;
}

export interface ContinuationAssessment {
  assess(input: ContinuationAssessmentInput): ContinuationDecision;
}

export interface HandoffRepair {
  requestRevision(input: HandoffRepairInput): RevisionRequest;
}
```

The handoff factory returns the package root.
Continuation and repair decisions remain domain service work.

### 5. Execution Configuration Factory

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}

export interface ConfigurationCompatibility {
  check(input: ConfigurationCompatibilityInput): ConfigurationCompatibilityDecision;
}

export interface ProviderProjectionPreparation {
  prepare(input: ProviderProjectionPreparationInput): ProviderProjection;
}
```

The factory creates provider-neutral configuration.
Concrete SDK or CLI wiring remains outside the domain.

### 6. Execution Readiness Factory

```ts
export interface ClearanceFactory {
  create(input: ClearanceCreateInput): Clearance;
  rehydrate(snapshot: ClearanceSnapshot): Clearance;
}

export interface ReadinessAssessment {
  assess(input: ReadinessAssessmentInput): ClearanceCreateInput;
}
```

`ReadinessAssessment` coordinates snapshots from Plan, Capability, Context, Handoff, Configuration, and Gate.
`ClearanceFactory` creates the `Clearance` aggregate root from the assessed input.

### 7. Agent Collaboration Factory

```ts
export interface CollaborationFactory {
  create(input: CollaborationCreateInput): Collaboration;
  rehydrate(snapshot: CollaborationSnapshot): Collaboration;
}

export interface CollaborationPlanning {
  plan(input: CollaborationPlanningInput): CollaborationCreateInput;
}

export interface CompanionTurnPreparation {
  prepare(input: CompanionTurnPreparationInput): CompanionTurn;
}
```

If `CompanionTurn` later gains an independent lifecycle, it should be reconsidered as an aggregate root with its own factory.
Until then, it remains collaboration output or part of the collaboration boundary.

### 8. Decision Gate Factory

```ts
export interface GateFactory {
  create(input: GateCreateInput): Gate;
  rehydrate(snapshot: GateSnapshot): Gate;
}

export interface GateAssessment {
  assess(input: GateAssessmentInput): GateCreateInput;
}

export interface ConsensusAssessment {
  assess(input: ConsensusAssessmentInput): ConsensusDecision;
}
```

`ConsensusAssessment` can produce signals, requirements, or revision material.
`GateFactory` alone creates the `Gate` aggregate root.

### 9. Runtime Execution Factory

```ts
export interface RunFactory {
  create(input: RunCreateInput): Run;
  rehydrate(snapshot: RunSnapshot): Run;
}

export interface ResultValidation {
  validate(input: ResultValidationInput): ResultValidationDecision;
}

export interface FailureInterpretation {
  interpret(failure: ExecutionFailure): FailureDecision;
}
```

The run factory creates provider-neutral execution lifecycle state.
Runtime drivers stay behind outbound ports and adapters.

### 10. Observation Factory

```ts
export interface TimelineFactory {
  create(input: TimelineCreateInput): Timeline;
  rehydrate(snapshot: TimelineSnapshot): Timeline;
}

export interface EventProjection {
  project(input: EventProjectionInput): RuntimeEvent;
}

export interface ExplanationPreparation {
  explain(input: ExplanationPreparationInput): Explanation;
}

export interface RedactionReview {
  redact(input: RedactionReviewInput): RuntimeEvent;
}
```

Event creation may use lower-level polymorphic helpers, but the domain-level factory returns `Timeline`.

### 11. Quality Factory

```ts
export interface AssessmentFactory {
  create(input: AssessmentCreateInput): Assessment;
  rehydrate(snapshot: AssessmentSnapshot): Assessment;
}

export interface QualityEvaluation {
  evaluate(input: QualityEvaluationInput): AssessmentCreateInput;
}

export interface HeatmapComputation {
  compute(input: HeatmapComputationInput): Heatmap;
}

export interface RegressionDetection {
  detect(input: RegressionDetectionInput): readonly Regression[];
}
```

Quality evaluation creates assessment material.
The factory creates the `Assessment` aggregate root.

### 12. Improvement Factory

```ts
export interface ProposalFactory {
  create(input: ProposalCreateInput): Proposal;
  rehydrate(snapshot: ProposalSnapshot): Proposal;
}

export interface ImprovementPlanning {
  propose(input: ImprovementPlanningInput): readonly ProposalCreateInput[];
}

export interface ApplyDecision {
  decide(proposal: ProposalSnapshot): ProposalDecision;
}

export interface EffectAssessment {
  assess(input: EffectAssessmentInput): Effect;
}
```

`ImprovementPlanning` produces proposal creation inputs.
`ProposalFactory` creates the `Proposal` aggregate root.

## 1. Plan

### Aggregate

`Plan` should remain a concrete aggregate root.
It owns runtime-facing work identity, goal, authority, constraints, expected outcome, and evidence references.

Recommended aggregate messages:

```ts
export class Plan {
  requiresApproval(): boolean;
  requiresContext(): boolean;
  expectedOutcome(): Outcome;
  authority(): Authority;
  constraints(): readonly Constraint[];
  evidenceRefs(): readonly EvidenceRef[];
  snapshot(): PlanSnapshot;
}
```

### Polymorphic Roles

`Outcome` should be an interface because text, structured output, workflow, and review outcomes accept different contracts.

```ts
export interface Outcome {
  accepts(contract: OutputContractSnapshot): boolean;
  expectation(): OutcomeExpectation;
  kind(): OutcomeKind;
}

export class ChatRuntimeRouteRequirement {
  requiresWorkspaceRoot(): boolean;
  requiresWorkspaceEditApprovalHook(): boolean;
  producesWorkspaceEditPlan(): boolean;
  requiredCapabilities(): readonly string[];
  snapshot(): ChatRuntimeRouteRequirementSnapshot;
}
```

`Evidence` should usually be represented outside `Plan` as `EvidenceRef` or immutable evidence value.
If behavior differs by source, use a role interface.

```ts
export interface Evidence {
  source(): EvidenceSource;
  supports(goal: Goal): boolean;
  toReference(): EvidenceRef;
}
```

### Domain Service

`PlanAdmission` decides whether an external request may become a runtime plan.

```ts
export interface PlanAdmission {
  assess(input: PlanAdmissionInput): PlanAdmissionResult;
}
```

### Use-Case Field Refinement

Fields such as `instruction`, `route`, `workspaceAuthority`, `expectedOutput`, `risk`, and `sourceEvidence` should not all remain flat input fields.

- `instruction` becomes `Goal` or supporting `Evidence`.
- `workspaceAuthority` becomes `Authority`.
- workspace scope reads become `RuntimeWorkspaceRequirement` instead of a reusable raw boolean.
- route scope and capability reads become `ChatRuntimeRouteRequirement` instead of repeated `requiresWorkspaceRoot`, `requiresWorkspaceEditApprovalHook`, `producesWorkspaceEditPlan`, or capability mutation calls.

Preferred:

```ts
const routeRequirement = chatRuntimeRouteOf(route).requirement();

const capabilityNeeds = routeRequirement.requiredCapabilities();
const requiresWorkspaceRoot = routeRequirement.requiresWorkspaceRoot();
```

Compatibility wrappers may remain on route models, but application collaborators should prefer the value object when several route requirements are reused across context loading, capability planning, workflow evidence, or execution preparation.
- `expectedOutput` becomes `Outcome`.
- `risk` becomes policy input, not Plan state unless it becomes evidence.
- `sourceEvidence` becomes `EvidenceRef`.

## 2. Agent Capability

### Aggregate

`CapabilityManifest` should be a concrete aggregate root.
It presents registered, dynamic, personal, and team capabilities in a comparable runtime form.

Recommended aggregate messages:

```ts
export class CapabilityManifest {
  candidates(): readonly CandidateSnapshot[];
  requirements(): readonly Requirement[];
  coverageFor(requirement: Requirement): Coverage;
  gaps(): readonly GapSnapshot[];
  snapshot(): CapabilityManifestSnapshot;
}
```

### Polymorphic Roles

`Capability` should be an interface because skill, MCP, review, implementation, and context collection capabilities satisfy requirements differently.

```ts
export interface Capability {
  kind(): CapabilityKind;
  satisfies(requirement: Requirement): boolean;
  descriptor(): CapabilityDescriptor;
}
```

`Candidate` can be a concrete entity inside the aggregate, but runtime selection should depend on snapshots or candidate role contracts.

```ts
export interface CandidateProfile {
  ref(): CandidateRef;
  offers(): readonly Capability[];
  canServe(requirement: Requirement): boolean;
}
```

### Domain Services

```ts
export interface CoverageAssessment {
  assess(input: CoverageAssessmentInput): Coverage;
}

export interface CandidateSelection {
  select(input: CandidateSelectionInput): CandidateSelectionDecision;
}
```

### Use-Case Field Refinement

Fields such as `agentId`, `teamAgents`, `personalAgents`, `skills`, `mcpServers`, `dynamicAgentAllowed`, and `specialistHint` should be refined into:

- `CandidateRef`
- `Capability`
- `Requirement`
- `Coverage`
- policy input for dynamic eligibility

## 3. Runtime Context

### Aggregate

Use a concrete `ContextPackage` root in implementation to avoid ambiguity with handoff package.

```ts
export class ContextPackage {
  support(): ContextPackageSupport;
  acceptFinding(finding: ContextFinding): void;
  requestReload(loadRequest: LoadRequest): void;
  snapshot(): ContextPackageSnapshot;
}

export class ContextSufficiencyReview {
  reviewRequirement(): ContextReviewRequirement;
  immediateVerdict(): ContextSufficiencyVerdict | undefined;
  reviewerRequest(): ContextSufficiencyReviewerRequest;
  reviewedVerdict(verdict: ContextSufficiencyReviewerVerdict): ContextSufficiencyVerdict;
}

export class ContextReviewRequirement {
  required(): boolean;
  inspectionStatus(): RuntimeContextInspectionStatus;
  reasons(): readonly string[];
  snapshot(): ContextReviewRequirementSnapshot;
}
```

### Polymorphic Roles

```ts
export interface ContextItem {
  ref(): ContextItemRef;
  kind(): ContextItemKind;
  isReusableFor(plan: PlanSnapshot): boolean;
  estimateCost(): ContextCost;
}

export interface ContextFinding {
  ref(): FindingRef;
  severity(): FindingSeverity;
  affects(item: ContextItemRef): boolean;
  toGap(): ContextGap | undefined;
}
```

### Domain Services

```ts
export interface ContextInspection {
  inspect(input: ContextInspectionInput): readonly ContextFinding[];
}

export interface ContextRecovery {
  prepare(input: ContextRecoveryInput): readonly LoadRequest[];
}
```

### Use-Case Field Refinement

Fields such as `attachments`, `artifactPaths`, `loadedFiles`, `retrievedKnowledge`, `tokenBudget`, `sessionRecall`, and `missingContext` should be refined into:

- `ContextItem`
- `Budget`
- `Finding`
- `Gap`
- `LoadRequest`

External file or retrieval details should stay outside the domain and enter as item snapshots or references.

## 4. Handoff

### Aggregate

Use a concrete `HandoffPackage` root in implementation.

```ts
export class HandoffPackage {
  readiness(): HandoffPackageReadiness;
  missingEvidence(): readonly HandoffGap[];
  reloadPlan(): ReloadPlan;
  requestRevision(request: RevisionRequest): void;
  snapshot(): HandoffPackageSnapshot;
}

export class HandoffPackageReadiness {
  ready(): boolean;
  needsContext(): boolean;
  requiresApproval(): boolean;
  blockers(): readonly string[];
  snapshot(): HandoffPackageReadinessSnapshot;
}

export class HandoffReloadRequirement {
  includeIds(): readonly string[];
  excludeIds(): readonly string[];
  requestIds(): readonly string[];
  requiredContextKinds(): readonly HandoffContextKind[];
  requiresOperatorReview(): boolean;
  hasReloadRequests(): boolean;
  snapshot(): HandoffReloadRequirementSnapshot;
}

export class HandoffContinuationState {
  availability(): ContinuationAvailability;
  reuseReview(input: ContinuationReuseInput): ContinuationStateReuseReview;
  contextRefs(): readonly HandoffContextRef[];
  snapshot(): SessionContinuationState;
}

export class ContinuationAvailability {
  canContinue(): boolean;
  contextFreshness(): HandoffContextFreshness;
  contextPropagation(): HandoffContextPropagation;
  reasons(): readonly string[];
  snapshot(): ContinuationAvailabilitySnapshot;
}
```

Reload plan reads should go through `HandoffReloadRequirement` when include, exclude, requested context kinds, and operator review are consumed together.
Existing primitive accessor methods may remain as compatibility wrappers on the reload policy.

`HandoffContinuationState.isActionable()` may remain as a compatibility wrapper, but reusable continuation reads should use `availability()`.
This keeps context reuse, projected freshness, propagation, and review reasons together as one handoff-domain value object.

### Polymorphic Roles

```ts
export interface HandoffEvidence {
  ref(): HandoffEvidenceRef;
  kind(): HandoffEvidenceKind;
  supports(goal: HandoffGoal): boolean;
  requiresReload(): boolean;
}
```

### Domain Services

```ts
export interface ContinuationAssessment {
  assess(input: ContinuationAssessmentInput): ContinuationDecision;
}

export interface HandoffRepair {
  requestRevision(input: HandoffRepairInput): RevisionRequest;
}
```

### Use-Case Field Refinement

Fields such as `previousSessionId`, `priorDecision`, `remainingWork`, `handoffSummary`, `missingEvidence`, and `reloadHints` should be refined into:

- `Decision`
- `RemainingWork`
- `HandoffEvidence`
- `HandoffGap`
- `ReloadPlan`
- `HandoffReloadRequirement`
- `RevisionRequest`

The domain should prefer reload-oriented continuation over summary repair.

## 5. Execution Configuration

### Aggregate

`Configuration` is a concrete aggregate root for safe runtime capability.

```ts
export class Configuration {
  allows(grant: CapabilityGrant): boolean;
  requiresApproval(): boolean;
  within(boundary: Boundary): boolean;
  contract(): OutputContract;
  snapshot(): ConfigurationSnapshot;
}
```

### Polymorphic Roles

```ts
export interface CapabilityGrant {
  ref(): GrantRef;
  capability(): RuntimeCapability;
  within(boundary: Boundary): boolean;
  requiresApproval(): boolean;
}

export class ToolCapabilityAccess {
  selectedCapabilities(): SelectedToolCapabilities;
  blockedToolCapabilities(): readonly string[];
  requiredApprovals(): readonly string[];
  snapshot(): ToolCapabilityAccessSnapshot;
}

export interface OutputContract {
  requirement(): RuntimeOutputRequirement;
  accepts(resultShape: ResultShape): boolean;
  violationFor(resultShape: ResultShape): ContractViolation | undefined;
}

export class RuntimeOutputRequirement {
  requiresStructuredGeneration(): boolean;
  requiresHumanApproval(): boolean;
  requiresVerification(): boolean;
  workflowExpectedOutput(): RuntimeWorkflowExpectedOutput;
  snapshot(): RuntimeOutputRequirementSnapshot;
}

export interface ProviderProjection {
  kind(): ProviderProjectionKind;
  describe(): ProviderNeutralProjection;
}
```

### Domain Services

```ts
export interface ConfigurationCompatibility {
  check(input: ConfigurationCompatibilityInput): ConfigurationCompatibilityDecision;
}

export interface ProviderProjectionPreparation {
  prepare(input: ProviderProjectionPreparationInput): ProviderProjection;
}
```

### Use-Case Field Refinement

Fields such as `tools`, `skills`, `mcp`, `sandbox`, `outputFormat`, `approvalPolicy`, `provider`, and `driverMode` should become:

- `Grant`
- `Boundary`
- `Contract`
- `Approval`
- provider-neutral `Projection`

Concrete OpenAI, Strands, CLI, filesystem, or MCP details must not enter domain objects.

Output contract booleans such as `requiresVerification()` may remain as compatibility wrappers, but application collaborators should prefer `RuntimeOutputRequirement` when the same contract requirement must be reused by confidence, workflow evidence, execution, or adapter preparation.

## 6. Execution Readiness

### Aggregate

`Clearance` is a concrete aggregate root for readiness outcome.
It is not a super-aggregate that owns plan, context, handoff, configuration, and gate.

```ts
export class Clearance {
  canProceed(): boolean;
  interruption(): Interruption | undefined;
  obstacles(): readonly ObstacleSnapshot[];
  recoveryPath(): RecoveryPath | undefined;
  snapshot(): ClearanceSnapshot;
}
```

### Polymorphic Roles

```ts
export interface Obstacle {
  ref(): ObstacleRef;
  priority(): Priority;
  requiresHumanAction(): boolean;
  recoveryPath(): RecoveryPath;
}

export interface Interruption {
  kind(): InterruptionKind;
  visibleReason(): string;
  recoveryPath(): RecoveryPath;
}
```

### Domain Service

```ts
export interface ReadinessAssessment {
  assess(input: ReadinessAssessmentInput): ClearanceCreateInput;
}
```

### Use-Case Field Refinement

Fields such as `contextSufficiency`, `handoffReady`, `approvalRequired`, `confidence`, `capabilityCoverage`, and `configurationCompatibility` should become obstacle evidence inputs.

`ReadinessAssessment` should receive snapshots and return `ClearanceCreateInput`.
`ClearanceFactory` should create the `Clearance` aggregate root.

## 7. Agent Collaboration

### Aggregate

`Collaboration` is a concrete aggregate root for cooperation topology.

```ts
export class Collaboration {
  workflowComposition(): WorkflowComposition;
  snapshot(): CollaborationSnapshot;
}

export class WorkflowComposition {
  requiresMultipleAgents(): boolean;
  canPrepareWorkflow(): boolean;
  hasPrimaryStep(): boolean;
  blockingReasons(): readonly string[];
  snapshot(): WorkflowCompositionSnapshot;
}

export class WorkflowRoutingDecision {
  strategy(): RoutingStrategy;
  entryAgentId(): string | undefined;
  usesDynamicRouting(): boolean;
  requiresSequentialRouting(): boolean;
  snapshot(): WorkflowRoutingDecisionSnapshot;
}

export class MaterializationReadiness {
  canMaterialize(): boolean;
  requiresApproval(): boolean;
  acceptedNodeIds(): readonly string[];
  materializedStatus(): 'materialized' | 'blocked';
  snapshot(): MaterializationReadinessSnapshot;
}
```

`MaterializationReadiness` is a value object over workflow validation output.
It should not become an aggregate root or factory result.
It prevents materialization code from re-reading raw validation status strings and finding codes whenever it needs to answer whether the workflow can become executable material.

### Polymorphic Roles

```ts
export interface CollaborationRole {
  responsibility(): RoleResponsibility;
  expectedEvidence(): readonly EvidenceRequirement[];
}

export interface CollaborationLink {
  kind(): LinkKind;
  from(): StepRef;
  to(): StepRef;
  requiresHandoff(): boolean;
}
```

### Domain Services

```ts
export interface CollaborationPlanning {
  plan(input: CollaborationPlanningInput): CollaborationCreateInput;
}

export interface CompanionTurnPreparation {
  prepare(input: CompanionTurnPreparationInput): CompanionTurn;
}
```

### Use-Case Field Refinement

Fields such as `spawnAgents`, `reviewerNeeded`, `parallelizable`, `handoffEdges`, `companionScope`, and `workflowSteps` should not remain ad hoc booleans.

They should become:

- `Need`
- `Role`
- `Participant`
- `Step`
- `Link`
- `Checkpoint`

Workflow declaration routing should be read as a domain decision instead of separate primitive reads when strategy and entry agent are consumed together.

Preferred:

```ts
const routing = WorkflowRoutingPolicy.from(declarations, agents).decision();

if (routing.usesDynamicRouting()) {
  return routing.snapshot();
}
```

Compatibility wrappers such as `strategy()` and `entryAgentId()` may remain on `WorkflowRoutingPolicy`, but reusable callers should prefer `WorkflowRoutingDecision`.

Validation output fields such as `status`, `acceptedNodeIds`, `blockedNodeIds`, and `approval_required` findings should be read through a domain value object such as `MaterializationReadiness` before materialized workflow output is produced.

Preferred:

```ts
const readiness = MaterializationReadiness.from(validation);
const acceptedNodeIds = new Set(readiness.acceptedNodeIds());

return {
  status: readiness.materializedStatus(),
  nodes: nodes.filter(node => acceptedNodeIds.has(node.nodeId)),
};
```

Avoid:

```ts
const acceptedNodeIds = new Set(validation.acceptedNodeIds);

return {
  status: validation.status === 'blocked' ? 'blocked' : 'materialized',
  nodes: nodes.filter(node => acceptedNodeIds.has(node.nodeId)),
};
```

The collaboration decision should be evidence-based.

## 8. Decision Gate

### Aggregate

`Gate` is a concrete aggregate root only when the decision has lifecycle.
Simple confidence scoring may remain policy output.

```ts
export class Gate {
  decision(): GateDecision;
  canProceed(): boolean;
  requirements(): readonly RequirementSnapshot[];
  revisions(): readonly RevisionSnapshot[];
  snapshot(): GateSnapshot;
}
```

### Polymorphic Roles

```ts
export interface DecisionSignal {
  kind(): SignalKind;
  score(): Score | undefined;
  evidenceRefs(): readonly EvidenceRef[];
}

export class RuntimeTaskProfileModel {
  capabilityDemand(): RuntimeCapabilityDemand;
  toolExposure(): RuntimeToolExposure;
  contextNeed(): RuntimeContextNeed;
  verificationNeed(): RuntimeVerificationNeed;
}

export class RuntimeVerificationNeed {
  requiresVerification(): boolean;
  lacksRequiredEvidence(): boolean;
  snapshot(): RuntimeVerificationNeedSnapshot;
}

export interface GateDecision {
  canProceed(): boolean;
  requiresApproval(): boolean;
  requiresReview(): boolean;
  requiredEvidence(): readonly EvidenceRequirement[];
}
```

### Domain Services

```ts
export interface GateAssessment {
  assess(input: GateAssessmentInput): GateCreateInput;
}

export interface ConsensusAssessment {
  assess(input: ConsensusAssessmentInput): ConsensusDecision;
}
```

### Use-Case Field Refinement

Fields such as `riskScore`, `confidenceScore`, `approvalRequired`, `reviewRequired`, `negotiationRequired`, `conflicts`, and `missingEvidence` should become:

- `Signal`
- `Score`
- `Decision`
- `Requirement`
- `Revision`

Runtime task profile data may remain a public snapshot, but confidence and workflow evidence collaborators should not repeatedly inspect nested primitive fields.
Use `RuntimeTaskProfileModel` to expose domain value-object reads such as `RuntimeCapabilityDemand`, `RuntimeToolExposure`, `RuntimeContextNeed`, and `RuntimeVerificationNeed`.

Preferred:

```ts
const profile = RuntimeTaskProfileModel.from(runtimeTaskProfile);
const verificationNeed = profile.verificationNeed();

if (verificationNeed.lacksRequiredEvidence()) {
  reasons.push('검증이 필요한 출력이지만 테스트 또는 리뷰 기준이 부족합니다.');
}
```

Avoid:

```ts
if (runtimeTaskProfile.verification.requiresVerification &&
    !runtimeTaskProfile.verification.hasTests &&
    !runtimeTaskProfile.verification.hasReviewCriteria) {
  reasons.push('검증이 필요한 출력이지만 테스트 또는 리뷰 기준이 부족합니다.');
}
```

## 9. Runtime Execution

### Aggregate

`Run` is a concrete aggregate root for provider-neutral execution lifecycle.

```ts
export class Run {
  start(): void;
  complete(result: ExecutionResult): void;
  fail(failure: ExecutionFailure): void;
  requiresRetry(): boolean;
  snapshot(): RunSnapshot;
}
```

### Polymorphic Roles

```ts
export interface ExecutionResult {
  kind(): ResultKind;
  satisfies(contract: OutputContract): boolean;
  toObservationEvent(): RuntimeEventDraft;
}

export interface ExecutionFailure {
  kind(): FailureKind;
  canRetry(): boolean;
  retryReason(): RetryReason | undefined;
}
```

### Domain Services

```ts
export interface ResultValidation {
  validate(input: ResultValidationInput): ResultValidationDecision;
}

export interface FailureInterpretation {
  interpret(failure: ExecutionFailure): FailureDecision;
}
```

### Use-Case Field Refinement

Fields such as `provider`, `model`, `rawOutput`, `toolError`, `timeout`, `structuredOutput`, and `retry` should be refined into:

- `Request`
- `State`
- `Result`
- `Failure`
- `RetryPlan`

Provider raw payloads should be normalized before entering the domain.

## 10. Observation

### Aggregate

`Timeline` is a concrete aggregate root for ordered observation.

```ts
export class Timeline {
  record(event: RuntimeEvent): void;
  explainFor(audience: ExplanationAudience): Explanation;
  evidenceTrail(): EvidenceTrailSnapshot;
  snapshot(): TimelineSnapshot;
}
```

### Polymorphic Roles

```ts
export interface RuntimeEvent {
  ref(): EventRef;
  occurredAt(): Date;
  toQualityEvidence(): QualitySignal | undefined;
}

export interface ObservationRedaction {
  apply(event: RuntimeEvent): RuntimeEvent;
}
```

### Domain Services

```ts
export interface EventProjection {
  project(input: EventProjectionInput): RuntimeEvent;
}

export interface ExplanationPreparation {
  explain(input: ExplanationPreparationInput): Explanation;
}

export interface RedactionReview {
  redact(input: RedactionReviewInput): RuntimeEvent;
}
```

### Use-Case Field Refinement

Fields such as `driverEvents`, `toolCalls`, `contextLoads`, `gateTrace`, `handoffTrace`, and `qualityTrace` should become:

- `Event`
- `EvidenceTrail`
- `Explanation`
- `Redaction`

## 11. Quality

### Aggregate

`Assessment` is a concrete aggregate root for quality judgment results.

```ts
export class Assessment {
  qualityState(): AssessmentState;
  snapshot(): AssessmentSnapshot;
}
```

Current compatibility seam:

```ts
export class QualityProfile {
  recordObservation(observation: WorkflowObservation): void;
  assess(metrics: readonly HarnessMetricConfig[]): void;
  proposeImprovements(declaration: WorkflowDeclaration): void;
  addGate(gate: QualityGate): void;
  markImprovementApplied(proposalId: string): void;
  state(): QualityProfileState;
  snapshot(): WorkflowQualityProfile;
}
```

`QualityProfile` preserves the existing `WorkflowQualityProfile` snapshot contract used by repositories and use-cases.
It is not the long-term bounded context root if `Assessment` later owns findings, regressions, metric results, and heatmap lifecycle.
Its read state is represented as `QualityProfileState`, so blocking signal and pending improvement checks are reusable domain value objects rather than raw public booleans.

### Polymorphic Roles

```ts
export interface QualitySignal {
  affects(area: QualityArea): boolean;
  severity(): QualitySeverity;
  evidenceRefs(): readonly EvidenceRef[];
}

export interface QualityMetric {
  evaluate(signals: readonly QualitySignal[]): MetricResult;
}
```

### Domain Services

```ts
export interface QualityEvaluation {
  evaluate(input: QualityEvaluationInput): AssessmentCreateInput;
}

export interface HeatmapComputation {
  compute(input: HeatmapComputationInput): Heatmap;
}

export interface RegressionDetection {
  detect(input: RegressionDetectionInput): readonly Regression[];
}
```

### Use-Case Field Refinement

Fields such as `metricScores`, `harnessResults`, `heatmap`, `qualityGate`, `regressionBaseline`, and `qualityFindings` should become:

- `Signal`
- `Metric`
- `Heatmap`
- `Finding`
- `Regression`

## 12. Improvement

### Aggregate

`Proposal` is the preferred aggregate root.
`Application` remains an entity inside the proposal boundary until applied-change lifecycle becomes independently complex.

```ts
export class Proposal {
  reviewRequirement(): ProposalReviewRequirement;
  applicationEligibility(): ProposalApplicationEligibility;
  settlement(): ProposalSettlement;
  approve(): void;
  reject(reason: RejectionReason): void;
  markApplied(application: Application): void;
  observe(effect: Effect): void;
  snapshot(): ProposalSnapshot;
}
```

Existing public proposal snapshots may stay as compatibility read models.
When introducing the root aggregate into an existing code path, keep functions such as `improvementAccepted(...)` as wrappers over `Proposal.rehydrate(snapshot)`, root transition, and `proposal.snapshot()`.
Reusable read decisions should be value objects such as `ProposalSettlement`, not standalone public booleans.

### Polymorphic Roles

```ts
export interface ImprovementTarget {
  kind(): ImprovementTargetKind;
  affectedArea(): QualityArea;
}

export interface ImprovementChange {
  target(): ImprovementTarget;
  risk(): ChangeRisk;
  describe(): ChangeDescription;
}
```

### Domain Services

```ts
export interface ImprovementPlanning {
  propose(input: ImprovementPlanningInput): readonly ProposalCreateInput[];
}

export interface ApplyDecision {
  decide(proposal: ProposalSnapshot): ProposalDecision;
}

export interface EffectAssessment {
  assess(input: EffectAssessmentInput): Effect;
}
```

### Use-Case Field Refinement

Fields such as `improvementTarget`, `patch`, `autoApply`, `rollback`, `observedEffect`, and `proposalReason` should become:

- `Target`
- `Change`
- `Application`
- `Effect`
- `Rollback`

## Bounded Context Root Implementation Examples

The responsibility boundary document identifies bounded context candidates whose roots expose reusable collaborations.
The examples below show how implementation should look when those roots are introduced.

These examples follow the same rules as the rest of this draft:

- aggregate roots are concrete objects;
- factories return aggregate roots only;
- policies and domain services make decisions;
- aggregate roots own state transitions and invariants;
- other aggregates are used through root methods and stored as references or snapshots;
- use-case flow uses guard clauses instead of `else` blocks.

### Runtime Preparation Root

`RuntimePreparation` is the root aggregate for the runtime preparation context.
It does not replace `Plan`, `ContextPackage`, `Configuration`, `Gate`, or `Clearance`.
It records which participating aggregates were accepted into the preparation and whether the preparation can produce a runtime package.

```ts
export interface RuntimePreparationFactory {
  create(input: RuntimePreparationCreateInput): RuntimePreparation;
  rehydrate(snapshot: RuntimePreparationSnapshot): RuntimePreparation;
}

export interface PreparationCompletenessPolicy {
  inspect(input: PreparationCompletenessInput): PreparationIssue[];
}

export interface PreparationPackagePolicy {
  accept(input: PreparationPackageInput): PreparationPackageDecision;
}

export class RuntimePreparation {
  private readonly material = new PreparationMaterial();
  private readonly issues: PreparationIssue[] = [];
  private state: PreparationState = PreparationState.waiting();

  private constructor(private readonly id: RuntimePreparationId) {}

  static create(input: RuntimePreparationCreateInput): RuntimePreparation {
    const preparation = new RuntimePreparation(input.id);
    preparation.admit(input.plan);
    return preparation;
  }

  admit(plan: Plan): void {
    this.ensureNotReady();
    this.material.acceptPlan(plan.ref());
    this.state = PreparationState.admitted();
  }

  attachCapabilityManifest(manifest: CapabilityManifest): void {
    this.ensureAdmitted();
    this.material.acceptCapabilityManifest(manifest.ref());
  }

  attachContextPackage(contextPackage: ContextPackage): void {
    this.ensureAdmitted();
    this.material.acceptContextPackage(contextPackage.ref());
  }

  attachHandoffPackage(handoffPackage: HandoffPackage): void {
    this.ensureAdmitted();
    this.material.acceptHandoffPackage(handoffPackage.ref());
  }

  attachConfiguration(configuration: Configuration): void {
    this.ensureAdmitted();
    this.material.acceptConfiguration(configuration.ref());
  }

  applyGate(gate: Gate): void {
    this.ensureAdmitted();
    this.material.acceptGate(gate.ref());
  }

  applyClearance(clearance: Clearance): void {
    this.ensureAdmitted();
    this.material.acceptClearance(clearance.ref());

    if (!clearance.canProceed()) {
      this.state = PreparationState.interrupted(clearance.interruption());
      return;
    }

    this.state = PreparationState.ready();
  }

  recordIssues(issues: readonly PreparationIssue[]): void {
    this.issues.push(...issues);

    if (this.issues.some((issue) => issue.blocksPreparation())) {
      this.state = PreparationState.blocked(this.issues);
      return;
    }
  }

  canPrepareRuntimePackage(): boolean {
    return this.state.isReady() && this.material.hasConfiguration();
  }

  snapshot(): RuntimePreparationSnapshot {
    return {
      id: this.id.value(),
      state: this.state.snapshot(),
      material: this.material.snapshot(),
      issues: this.issues.map((issue) => issue.snapshot()),
    };
  }

  private ensureAdmitted(): void {
    if (!this.material.hasPlan()) {
      throw new Error('Runtime preparation must admit a plan before material can be attached.');
    }
  }

  private ensureNotReady(): void {
    if (this.state.isReady()) {
      throw new Error('Runtime preparation cannot accept a new plan after it is ready.');
    }
  }
}
```

Use-case orchestration should remain thin.
The use case asks domain services and policies for decisions, then gives the root aggregate the state transition.

```ts
const preparation = runtimePreparationFactory.create({
  id: runtimePreparationIdFactory.next(),
  plan,
});

preparation.attachCapabilityManifest(capabilityManifest);
preparation.attachContextPackage(contextPackage);
preparation.attachConfiguration(configuration);

const issues = preparationCompletenessPolicy.inspect({
  preparation: preparation.snapshot(),
  plan: plan.snapshot(),
});

preparation.recordIssues(issues);

if (!preparation.canPrepareRuntimePackage()) {
  return preparationOutput.from(preparation.snapshot());
}

const gateInput = gateAssessment.assess({
  plan: plan.snapshot(),
  context: contextPackage.snapshot(),
  configuration: configuration.snapshot(),
});

const gate = gateFactory.create(gateInput);
preparation.applyGate(gate);

const clearanceInput = readinessAssessment.assess({
  preparation: preparation.snapshot(),
  gate: gate.snapshot(),
});

const clearance = clearanceFactory.create(clearanceInput);
preparation.applyClearance(clearance);

return preparationOutput.from(preparation.snapshot());
```

### Runtime Material Root

`ContextPackage` is the root aggregate for runtime material.
It may collaborate with `HandoffPackage`, but it stores a continuation reference rather than owning handoff internals.

```ts
export class ContextPackage {
  private readonly items: ContextItem[] = [];
  private readonly findings: ContextFinding[] = [];
  private readonly reloadRequests: LoadRequest[] = [];
  private continuation?: ContinuationLink;

  include(item: ContextItem): void {
    this.ensureItemIsNew(item.ref());
    this.items.push(item);
  }

  linkContinuation(handoffPackage: HandoffPackage): void {
    this.continuation = ContinuationLink.to(handoffPackage.ref());
  }

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetIsKnown(loadRequest);
    this.reloadRequests.push(loadRequest);
  }

  recordFinding(finding: ContextFinding): void {
    this.findings.push(finding);
  }

  support(): ContextPackageSupport {
    return ContextPackageSupport.from({
      acceptedItems: this.acceptedItemRefs(),
      findings: this.findings.map((finding) => finding.snapshot()),
      continuation: this.continuation?.snapshot(),
    });
  }

  private ensureItemIsNew(itemRef: ContextItemRef): void {
    if (this.hasItem(itemRef)) {
      throw new Error('Context package already contains this item.');
    }
  }

  private ensureReloadTargetIsKnown(loadRequest: LoadRequest): void {
    if (!this.hasItem(loadRequest.itemRef()) && !this.hasFindingFor(loadRequest.itemRef())) {
      throw new Error('Context reload request must target known material or a recorded finding.');
    }
  }

  private hasItem(itemRef: ContextItemRef): boolean {
    return this.items.some((item) => item.ref().equals(itemRef));
  }

  private hasFindingFor(itemRef: ContextItemRef): boolean {
    return this.findings.some((finding) => finding.concerns(itemRef));
  }

  private acceptedItemRefs(): ContextItemRef[] {
    return this.items
      .filter((item) => item.isAccepted())
      .map((item) => item.ref());
  }
}
```

### Runtime Capability Root

`Configuration` is the root aggregate for runtime capability.
It accepts evidence from `CapabilityManifest`, but the configuration owns grants, approval requirements, boundaries, contracts, and provider-neutral projection.

```ts
export class Configuration {
  private readonly grants: Grant[] = [];
  private readonly approvals: Approval[] = [];
  private capabilityLink?: CapabilityLink;
  private boundary: Boundary = Boundary.default();
  private contract: Contract = Contract.text();

  acceptCapabilityManifest(manifest: CapabilityManifest): void {
    this.capabilityLink = CapabilityLink.from(manifest.ref(), manifest.coverageSummary());
  }

  allow(grant: Grant): void {
    this.ensureGrantFitsBoundary(grant);
    this.grants.push(grant);
  }

  requireApproval(approval: Approval): void {
    this.ensureApprovalTargetsKnownGrant(approval);
    this.approvals.push(approval);
  }

  constrainTo(boundary: Boundary): void {
    this.ensureBoundaryDoesNotInvalidateProjection(boundary);
    this.boundary = boundary;
  }

  expect(contract: Contract): void {
    this.contract = contract;
  }

  projectFor(surface: ExecutionSurface): Projection {
    return Projection.from({
      surface,
      grants: this.grants.map((grant) => grant.snapshot()),
      approvals: this.approvals.map((approval) => approval.snapshot()),
      boundary: this.boundary.snapshot(),
      contract: this.contract.snapshot(),
    });
  }

  private ensureGrantFitsBoundary(grant: Grant): void {
    if (!grant.within(this.boundary)) {
      throw new Error('Grant exceeds configured runtime boundary.');
    }
  }

  private ensureApprovalTargetsKnownGrant(approval: Approval): void {
    if (!this.hasGrant(approval.grantRef())) {
      throw new Error('Approval must target a known runtime grant.');
    }
  }

  private ensureBoundaryDoesNotInvalidateProjection(boundary: Boundary): void {
    if (this.grants.some((grant) => !grant.within(boundary))) {
      throw new Error('Boundary cannot invalidate existing grants silently.');
    }
  }

  private hasGrant(grantRef: GrantRef): boolean {
    return this.grants.some((grant) => grant.ref().equals(grantRef));
  }
}
```

### Runtime Governance Root

`Gate` is the root aggregate for runtime governance.
It owns signals, requirements, revisions, and the current decision state.
`Clearance` and `Assessment` can inform the gate, but the gate stores their references and decision evidence.

```ts
export class Gate {
  private readonly signals: Signal[] = [];
  private readonly requirements: Requirement[] = [];
  private readonly revisions: Revision[] = [];
  private decision: Decision = Decision.pending();

  record(signal: Signal): void {
    this.signals.push(signal);
  }

  require(requirement: Requirement): void {
    this.ensureRequirementIsNew(requirement.ref());
    this.requirements.push(requirement);
    this.decision = Decision.waitingFor(requirement.ref());
  }

  requestRevision(revision: Revision): void {
    this.ensureRevisionHasEvidence(revision);
    this.revisions.push(revision);
    this.decision = Decision.needsRevision(revision.ref());
  }

  satisfy(requirementRef: RequirementRef): void {
    const requirement = this.findRequirement(requirementRef);
    requirement.satisfy();

    if (this.hasOpenBlockingRequirement()) {
      return;
    }

    this.decision = Decision.ready();
  }

  pass(decision: Decision): void {
    this.ensureNoBlockingRequirement();
    this.decision = decision;
  }

  block(decision: Decision): void {
    this.ensureDecisionHasEvidence(decision);
    this.decision = decision;
  }

  canProceed(): boolean {
    return this.decision.canProceed() && !this.hasOpenBlockingRequirement();
  }

  private ensureRequirementIsNew(requirementRef: RequirementRef): void {
    if (this.requirements.some((requirement) => requirement.ref().equals(requirementRef))) {
      throw new Error('Gate already contains this requirement.');
    }
  }

  private ensureRevisionHasEvidence(revision: Revision): void {
    if (!revision.hasEvidenceRef()) {
      throw new Error('Gate revision must identify the evidence that needs repair.');
    }
  }

  private ensureNoBlockingRequirement(): void {
    if (this.hasOpenBlockingRequirement()) {
      throw new Error('Gate cannot pass while blocking requirements are open.');
    }
  }

  private ensureDecisionHasEvidence(decision: Decision): void {
    if (decision.blocks() && this.signals.length === 0 && this.requirements.length === 0) {
      throw new Error('Blocking gate decision must include signal or requirement evidence.');
    }
  }

  private hasOpenBlockingRequirement(): boolean {
    return this.requirements.some((requirement) => requirement.blocks() && !requirement.isSatisfied());
  }

  private findRequirement(requirementRef: RequirementRef): Requirement {
    const requirement = this.requirements.find((candidate) => candidate.ref().equals(requirementRef));

    if (!requirement) {
      throw new Error('Gate requirement does not exist.');
    }

    return requirement;
  }
}
```

### Cross-Aggregate Collaboration Rule

When a bounded context root uses another aggregate object, it may inspect its public behavior or store its reference.
It must not mutate the other aggregate's internal entities.

Allowed:

```ts
collaboration.requireCheckpointGate(checkpointRef, gate);
collaboration.bindContext(stepRef, contextPackage);
configuration.acceptCapabilityManifest(capabilityManifest);
preparation.applyClearance(clearance);
```

The receiving root should store refs:

```ts
private attachGateToCheckpoint(checkpointRef: CheckpointRef, gate: Gate): void {
  const checkpoint = this.findCheckpoint(checkpointRef);
  checkpoint.requireGate(gate.ref());
}
```

Avoid:

```ts
checkpoint.requireGate(gate.requirements()[0]);
configuration.allow(manifest.candidates()[0].internalGrant());
```

Those examples leak another aggregate's internals into the receiving aggregate.

## Collaboration Example

Use cases should read as collaboration orchestration, not procedural business logic.

```ts
const admission = planAdmission.assess(input);

if (!admission.accepted()) {
  return admission.toRejectedOutput();
}

const plan = planFactory.create(admission.toCreateInput());

const coverage = coverageAssessment.assess({
  manifest: capabilityManifest.snapshot(),
  requirement: plan.requirement(),
});

const findings = contextInspection.inspect({
  plan: plan.snapshot(),
  context: contextPackage.snapshot(),
});

const gateInput = gateAssessment.assess({
  plan: plan.snapshot(),
  signals: [
    ...coverage.toSignals(),
    ...findings.map((finding) => finding.toSignal()),
  ],
});

const gate = gateFactory.create(gateInput);

const clearanceInput = readinessAssessment.assess({
  plan: plan.snapshot(),
  capability: capabilityManifest.snapshot(),
  context: contextPackage.snapshot(),
  configuration: configuration.snapshot(),
  gate: gate.snapshot(),
});

const clearance = clearanceFactory.create(clearanceInput);
```

The important point is that `Plan`, `ContextPackage`, `CapabilityManifest`, `Configuration`, and `Gate` do not own each other.
They cooperate through snapshots, references, policies, and domain services.

## Draft Review Checklist

Use this checklist before adding or changing a use-case field:

- Does the field belong to a domain concept already listed in the responsibility boundary?
- Is the field mutable domain state or immutable evidence?
- Which aggregate root owns the state transition?
- Is a policy better than an if/switch in the use case?
- Is a domain service needed because multiple aggregate snapshots are involved?
- Does the field accidentally expose SDK, CLI, filesystem, MCP, or storage detail?
- Should the external output be a read model instead of a domain object?
- Does the design add polymorphism only where behavior actually varies?
