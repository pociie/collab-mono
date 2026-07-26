# Agent Runtime Bounded Context Collaboration Implementation Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` so that the current behavior is preserved while the domain model becomes richer, more reusable, and less procedural.

It is based on:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is not to split the module into more folders first.
The goal is to identify the bounded contexts that can be formed from the currently identified runtime aggregates, then expose each context through a root aggregate that provides domain collaboration.

If implementation reveals that a public inbound contract, read model, or bounded-context ownership must change, stop implementation and document the model change before continuing.

## Refactor Direction

`agent-runtime` should keep providing AI agent runtime preparation, execution, context, handoff, capability, governance, observation, quality, and improvement behavior.

The refactor should change how that behavior is expressed:

- application use-cases should coordinate;
- root aggregates should own state transitions and invariants;
- entities should collaborate only through their owning aggregate root;
- value objects should carry reusable domain meaning;
- policies should judge and return decision value objects;
- domain services should coordinate snapshots, policy results, or aggregate create input;
- factories should create or rehydrate aggregate roots only;
- adapters and composition should own SDK, CLI, MCP, filesystem, storage, framework, and provider details.

## Target Bounded Contexts

The twelve collaboration domains identified in the responsibility boundary should be implemented through fewer bounded contexts where collaboration pressure is high.

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether runtime work has enough material, authority, capability, and governance approval to become a prepared execution package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish agent, tool, skill, MCP, hook, sandbox, output contract, and provider-neutral execution configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion-agent, or multi-agent cooperation from evidence and capability coverage. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Represent proceed, pause, approval, review, revision, negotiation, or block decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure interpretation, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence trails, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate quality signals, harness metrics, regressions, findings, and heatmap state. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, and roll back runtime improvements. |

These contexts do not require one aggregate to physically contain every participating aggregate.
Cross-aggregate collaboration must use references, snapshots, domain events, or domain value objects.

## Bounded Context Design Notes

### Runtime Preparation

Root aggregate:

- `RuntimePreparation`

Collaboration responsibilities:

- admit a runtime-facing `Plan`;
- attach context material, handoff material, capability material, configuration, and gate evidence;
- ask whether execution can proceed;
- explain why execution cannot proceed;
- prepare a runtime package only when all required material is complete.

Important value objects:

- `PreparationMaterial`
- `PreparationIssue`
- `PackageReadiness`
- `PreparationInterruption`
- `PreparedPackage`

Policies:

- preparation completeness policy;
- material compatibility policy;
- authority sufficiency policy;
- package readiness policy.

Invariants:

- a prepared package cannot be produced before a plan is admitted;
- a prepared package cannot be produced if required context, capability, handoff, configuration, or gate material is missing;
- preparation stores refs or snapshots of participating aggregates, not mutable aggregate internals.

Example collaboration:

```ts
const preparation = runtimePreparationFactory.create(admission.toCreateInput());

preparation.attachMaterial(material.snapshot());
preparation.attachConfiguration(configuration.snapshot());
preparation.applyGate(gate.decisionFor(preparation.ref()));

const readiness = preparation.packageReadiness();

if (!readiness.canPrepare()) {
  return readiness.toInterruption();
}

preparation.preparePackage(readiness.packageInput());
return preparation.packageSnapshot();
```

### Runtime Material

Root aggregate:

- `ContextPackage`

Collaboration responsibilities:

- hold loaded context items;
- track context findings;
- express missing, stale, risky, misplaced, or reusable material;
- request reloads for known context items;
- carry handoff continuation material through refs or snapshots;
- produce revision requests when handoff evidence is incomplete.

Important value objects:

- `ContextFinding`
- `LoadRequest`
- `MaterialReadiness`
- `ReloadPlan`
- `RevisionRequest`
- `ContinuationMaterial`

Policies:

- context sufficiency policy;
- budget policy;
- reload eligibility policy;
- handoff evidence completeness policy.

Invariants:

- reload requests must target known loaded material;
- findings must target known loaded material or explicit missing material;
- handoff material is referenced by handoff package ref or snapshot;
- public read methods must not expose mutable context item arrays.

Example collaboration:

```ts
contextPackage.recordFinding(finding);

const material = contextPackage.materialReadiness();

if (!material.sufficient()) {
  contextPackage.requestReload(material.reloadRequest());
  return material.toInterruption();
}

return contextPackage.loadedMaterialSnapshot();
```

### Runtime Capability

Root aggregate:

- `Configuration`

Collaboration responsibilities:

- align capability requirements with agent, tool, skill, MCP, hook, sandbox, and output-contract settings;
- represent what can be used by execution without leaking SDK or CLI implementation details;
- expose provider-neutral configuration that adapters can project into native runtime settings.

Important value objects:

- `CapabilityManifest`
- `CapabilityRequirement`
- `CapabilityCoverage`
- `RuntimeGrant`
- `SandboxBoundary`
- `OutputContract`
- `ProviderProjection`

Policies:

- capability compatibility policy;
- approval requirement policy;
- sandbox boundary policy;
- output contract policy;
- descriptor pin policy.

Invariants:

- a configuration cannot grant a tool, skill, MCP, or filesystem capability that the manifest does not cover;
- provider projection is read-only from the domain perspective;
- provider-specific SDK or CLI flags stay outside the domain.

Example collaboration:

```ts
const coverage = coverageAssessment.assess({
  manifest: capabilityManifest.snapshot(),
  requirements: plan.requirements(),
});

if (!coverage.satisfied()) {
  return coverage.toCapabilityInterruption();
}

const configuration = configurationFactory.create(coverage.toConfigurationInput());
return configuration.runtimeProjection();
```

### Runtime Collaboration

Root aggregate:

- `Collaboration`

Collaboration responsibilities:

- decide whether work remains single-agent, companion-agent, or multi-agent;
- describe participants, steps, checkpoints, reviews, and handoff edges;
- keep workflow structure tied to capability, context, handoff, and governance evidence;
- prevent keyword-only workflow construction.

Important value objects:

- `Participant`
- `Step`
- `Checkpoint`
- `HandoffEdge`
- `ReviewPoint`
- `CollaborationNeed`
- `WorkflowShape`

Policies:

- collaboration need policy;
- role coverage policy;
- checkpoint policy;
- handoff edge policy;
- spawn budget policy.

Invariants:

- a step must reference an existing participant;
- a checkpoint must reference an existing step;
- a handoff edge must connect known participants or steps;
- dynamic participants must be justified by capability gaps or evidence, not by keyword matching.

Example collaboration:

```ts
const need = collaborationNeedAssessment.assess({
  plan: plan.snapshot(),
  coverage: capabilityCoverage.snapshot(),
  material: contextPackage.materialSnapshot(),
  gates: gate.snapshot(),
});

if (need.singleAgentIsEnough()) {
  return Collaboration.singleAgent(need.toSingleAgentInput());
}

const collaboration = collaborationFactory.create(need.toWorkflowInput());
collaboration.addCheckpoint(need.requiredCheckpoint());
return collaboration.workflowSnapshot();
```

### Runtime Governance

Root aggregate:

- `Gate`

Collaboration responsibilities:

- collect decision signals;
- determine whether execution may proceed, pause, request approval, request review, request revision, negotiate, or block;
- preserve the reason and evidence for each decision;
- provide gate decisions to preparation, collaboration, execution, quality, and improvement.

Important value objects:

- `Signal`
- `GateDecision`
- `Clearance`
- `ApprovalRequirement`
- `RevisionRequirement`
- `ReviewRequirement`
- `NegotiationRequirement`

Policies:

- confidence threshold policy;
- evidence gate policy;
- approval policy;
- revision request policy;
- negotiation policy;
- block policy.

Invariants:

- a gate decision must include supporting evidence or an explicit reason for missing evidence;
- a blocked gate cannot produce clearance;
- approval, review, revision, and negotiation requirements must be distinguishable.

Example collaboration:

```ts
gate.recordSignal(signal);

const decision = gate.currentDecision();

if (decision.requiresRevision()) {
  gate.requestRevision(decision.revisionRequirement());
  return decision.toInterruption();
}

if (!decision.canProceed()) {
  return decision.toInterruption();
}

gate.grantClearance(decision.toClearanceInput());
return gate.clearanceSnapshot();
```

### Runtime Execution

Root aggregate:

- `Run`

Collaboration responsibilities:

- represent provider-neutral runtime execution state;
- accept prepared runtime input;
- record started, streamed, completed, failed, retried, or cancelled state;
- validate output contract satisfaction;
- express provider failures as domain failure reasons.

Important value objects:

- `RunRequest`
- `RunResult`
- `RunFailure`
- `RetryPlan`
- `ContractValidation`
- `ExecutionOutcome`

Policies:

- result validation policy;
- retry eligibility policy;
- failure interpretation policy;
- timeout policy.

Invariants:

- a run cannot complete before it starts;
- a completed run cannot fail later;
- failed runs can retry only through retry eligibility;
- provider event details are normalized before entering the domain.

Example collaboration:

```ts
run.start(request);

const validation = resultValidation.validate({
  result,
  contract: configuration.outputContract(),
});

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run.snapshot();
}

run.complete(validation.result());
return run.snapshot();
```

### Runtime Observation

Root aggregate:

- `Timeline`

Collaboration responsibilities:

- record runtime preparation, execution, context, handoff, gate, tool, and quality events;
- normalize provider-specific events into module-owned observation records;
- preserve evidence trails for later quality and improvement work.

Important value objects:

- `TraceRecord`
- `EvidenceTrail`
- `EventExplanation`
- `ToolObservation`
- `ContextObservation`
- `GateObservation`

Policies:

- event normalization policy;
- trace redaction policy;
- evidence retention policy.

Invariants:

- provider-specific raw events cannot become domain concepts;
- sensitive material must be redacted before public projection;
- observation order must remain stable for inspection and replay.

Example collaboration:

```ts
const record = eventNormalizer.normalize(driverEvent);

timeline.record(record);

const explanation = timeline.explanationFor(record.ref());

if (explanation.requiresRedaction()) {
  return explanation.redacted();
}

return explanation.snapshot();
```

### Runtime Quality

Root aggregate:

- `Assessment`

Collaboration responsibilities:

- evaluate whether runtime engineering behaved well;
- calculate context, handoff, dynamic workflow, tool, output contract, and evidence quality;
- produce findings and heatmap-ready signals;
- feed improvement proposals.

Important value objects:

- `Finding`
- `Metric`
- `Regression`
- `HeatmapSignal`
- `AssessmentSummary`

Policies:

- metric threshold policy;
- regression policy;
- evidence coverage policy;
- output adherence policy;
- harness scenario policy.

Invariants:

- findings must reference observed evidence;
- regression must compare against a known baseline or explicitly state that no baseline exists;
- quality output should remain provider-neutral.

Example collaboration:

```ts
assessment.acceptObservation(timeline.snapshot());

const summary = assessment.summary();

if (summary.hasRegression()) {
  assessment.recordRegression(summary.regression());
  return summary.toQualityInterruption();
}

return summary.toQualityReport();
```

### Runtime Improvement

Root aggregate:

- `Proposal`

Collaboration responsibilities:

- create improvement proposals from quality and observation evidence;
- decide whether a proposal can be applied, rejected, observed, or rolled back;
- track application and rollback lifecycle;
- keep improvement intent separate from concrete file, SDK, or adapter operations.

Important value objects:

- `Improvement`
- `Application`
- `Effect`
- `Rollback`
- `Eligibility`
- `ProposalReview`

Policies:

- improvement eligibility policy;
- auto-apply policy;
- rollback availability policy;
- harm detection policy.

Invariants:

- rejected proposals cannot be applied;
- rollback requires an applied proposal;
- observed effects must target the applied proposal;
- improvement decisions must be based on quality or observation evidence.

Example collaboration:

```ts
const eligibility = improvementEligibility.assess({
  assessment: assessment.snapshot(),
  timeline: timeline.snapshot(),
});

if (!eligibility.canPropose()) {
  return eligibility.toNoopResult();
}

const proposal = proposalFactory.create(eligibility.toProposalInput());
proposal.review(eligibility.review());

if (!proposal.canApplyAutomatically()) {
  return proposal.snapshot();
}

proposal.markApplied(application);
return proposal.snapshot();
```

## Factory And Composition Rules

### Factory Scope

Factory contracts must return aggregate roots.

Preferred:

```ts
export interface ContextPackageFactory {
  create(input: ContextPackageCreateInput): ContextPackage;
  rehydrate(snapshot: ContextPackageSnapshot): ContextPackage;
}
```

Avoid:

```ts
export interface ContextPackageFactory {
  inspect(input: ContextInspectionInput): ContextFinding[];
  sufficiency(input: ContextSufficiencyInput): ContextSufficiency;
}
```

Inspection and sufficiency are policy or domain-service responsibilities.

### Factory Construction

Standalone factory implementations are assembled in `composition/**`.
Aggregate-local factory methods such as `ContextPackage.create(...)` or `ContextPackage.rehydrate(...)` are allowed inside the aggregate implementation.

Rules:

- application use-cases depend on factory interfaces or composition-provided collaborators;
- factories may depend on lower-level entity or value-object creation helpers;
- factories must not expose policy, service, adapter, or orchestration shortcuts;
- factories must not decide whether context is sufficient, approval is required, or collaboration is needed.

### Policy And Domain Service Injection

Policies and domain services are injected separately from factories.

Example:

```ts
export interface MaterialSufficiency {
  assess(input: MaterialSufficiencyInput): MaterialReadiness;
}

export interface ContextPackageFactory {
  create(input: ContextPackageCreateInput): ContextPackage;
  rehydrate(snapshot: ContextPackageSnapshot): ContextPackage;
}
```

Application or composition may receive both:

```ts
const readiness = materialSufficiency.assess(input);

if (!readiness.sufficient()) {
  return readiness.toInterruption();
}

const contextPackage = contextPackageFactory.create(readiness.toCreateInput());
```

## Aggregate Code Pattern

Aggregate roots should expose behavior, not raw data.

Rules:

- fields are private;
- mutable collections are not exposed;
- mutating methods return `void`;
- non-mutating methods return domain-named value objects, snapshots, references, or decision objects;
- reusable decisions are value objects, not raw booleans;
- boolean wrappers are allowed only for compatibility;
- invariant checks are private methods named in domain language;
- collection searches are hidden behind private `has...`, `find...`, `already...`, or `ensure...` methods;
- use guard clauses instead of `else` when a path can return, throw, or complete a terminal transition.

Example:

```ts
export class ContextPackage {
  private constructor(
    private readonly id: ContextPackageId,
    private readonly items: ContextItem[],
    private readonly findings: ContextFinding[],
    private readonly reloadRequests: LoadRequest[],
  ) {}

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.ensureReloadHasNotBeenRequested(loadRequest);
    this.reloadRequests.push(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
  }

  materialReadiness(): MaterialReadiness {
    return MaterialReadiness.from({
      packageRef: this.ref(),
      findings: this.findings.map((finding) => finding.snapshot()),
      reloadRequests: this.reloadRequests.map((request) => request.snapshot()),
    });
  }

  private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
    if (!this.hasLoadedItem(loadRequest.itemRef())) {
      throw new DomainInvariantViolation('Reload request targets unknown context item.');
    }
  }

  private ensureReloadHasNotBeenRequested(loadRequest: LoadRequest): void {
    if (this.alreadyRequestedReload(loadRequest)) {
      throw new DomainInvariantViolation('Reload has already been requested.');
    }
  }

  private hasLoadedItem(itemRef: ContextItemRef): boolean {
    return this.items.some((item) => item.matches(itemRef));
  }

  private alreadyRequestedReload(loadRequest: LoadRequest): boolean {
    return this.reloadRequests.some((request) => request.sameAs(loadRequest));
  }

  private markRelatedFindingAsReloadRequested(loadRequest: LoadRequest): void {
    const finding = this.findFindingFor(loadRequest.itemRef());

    if (finding === undefined) {
      return;
    }

    finding.markReloadRequested(loadRequest);
  }

  private findFindingFor(itemRef: ContextItemRef): ContextFinding | undefined {
    return this.findings.find((finding) => finding.affects(itemRef));
  }
}
```

## Application Use-Case Pattern

Application use-cases should remain thin.
They may load snapshots, call policies or domain services, create roots through factories, ask roots to transition, persist roots, and project outputs.

Preferred shape:

```ts
const plan = planFactory.create(input.toPlanCreateInput());
const manifest = capabilityManifestFactory.rehydrate(input.capabilityManifest);
const contextPackage = contextPackageFactory.rehydrate(input.contextPackage);
const configuration = configurationFactory.create(input.toConfigurationCreateInput());

const material = materialSufficiency.assess({
  plan: plan.snapshot(),
  context: contextPackage.snapshot(),
});

if (!material.sufficient()) {
  return material.toInterruptionOutput();
}

const preparation = runtimePreparationFactory.create({
  plan: plan.ref(),
  material: material.snapshot(),
});

preparation.attachConfiguration(configuration.snapshot());

const readiness = preparation.packageReadiness();

if (!readiness.canPrepare()) {
  return readiness.toInterruptionOutput();
}

preparation.preparePackage(readiness.packageInput());

await preparations.save(preparation);
return runtimePreparationPresenter.present(preparation.snapshot());
```

Avoid:

- calculating readiness by checking several primitive booleans in the use-case;
- mutating entities directly from application code;
- constructing provider-specific SDK or CLI settings in the domain;
- returning raw internal aggregate state as application output.

## Implementation Phases

### Phase 0. Baseline And Contract Check

Actions:

- run `npm --prefix features/agent-runtime run typecheck`;
- run `npm --prefix features/agent-runtime test`;
- identify public contract files:
  - `features/agent-runtime/inbound.ts`;
  - `features/agent-runtime/read-model.ts`;
  - `features/agent-runtime/composition/index.ts`;
  - `features/agent-runtime/application/ports/inbound/*`.

Exit criteria:

- baseline status is known;
- existing public contracts are not changed accidentally.

### Phase 1. Procedural Logic Inventory

Actions:

- inspect application use-cases and helpers for domain decisions;
- classify each decision as aggregate method, policy, domain service, factory, adapter projection, or presenter;
- update the inventory before moving code.

Priority files:

- `application/use-cases/*`;
- `application/runtime-preparation-lifecycle.ts`;
- `application/runtime-tool-projection.ts`;
- `application/context-load-planning.ts`;
- `application/dynamic-workflow-evidence-compiler.ts`;
- `application/runtime-task-profile-deriver.ts`;
- `application/tool-runtime/*`.

Exit criteria:

- each candidate decision has a target owner;
- ambiguous ownership is documented before implementation.

### Phase 2. Strengthen Existing Aggregates

Actions:

- replace reusable public boolean decisions with domain value objects;
- keep existing booleans as compatibility wrappers;
- hide exposed mutable arrays behind cloned snapshots or value objects;
- extract low-level collection checks into private invariant methods;
- keep mutating aggregate methods returning `void`.

Exit criteria:

- tests prove behavior is unchanged;
- mutation isolation tests cover newly encapsulated collections.

### Phase 3. Introduce Missing Root Collaborations

Actions:

- introduce root aggregate collaboration methods where application use-cases currently coordinate internal entities;
- start with high-pressure contexts:
  - Runtime Preparation;
  - Runtime Material;
  - Runtime Governance;
  - Runtime Collaboration.

Exit criteria:

- use-cases call root collaboration methods instead of directly coordinating entities;
- roots keep cross-aggregate relationships as refs, snapshots, events, or value objects.

### Phase 4. Separate Policies And Domain Services

Actions:

- move judgment logic into policies;
- move multi-aggregate coordination into domain services;
- ensure policies return decision value objects;
- ensure domain services return value objects, aggregate create input, or domain commands;
- ensure factories continue to return aggregate roots only.

Exit criteria:

- factories do not expose policy or service behavior;
- use-cases no longer recompute the same decisions through primitives.

### Phase 5. Composition Alignment

Actions:

- assemble concrete factory, policy, and domain service implementations in `composition/**`;
- keep SDK, CLI, MCP, filesystem, storage, framework, and provider details in adapters or composition;
- expose only module public facades from root public entry points.

Exit criteria:

- domain code imports no provider/framework details;
- application code depends on contracts instead of concrete infrastructure;
- public compatibility boundary is stable.

### Phase 6. Verification

Actions:

- run focused tests for touched domains;
- run full `agent-runtime` typecheck and test suite;
- add regression tests for:
  - aggregate invariant enforcement;
  - mutation isolation;
  - value-object decisions;
  - compatibility wrappers;
  - use-case output shape stability.

Commands:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Exit criteria:

- full test suite passes;
- public behavior is preserved;
- any intentional model change is documented before implementation continues.

## Stop Conditions

Stop implementation and explain the required model change if:

- a factory needs to return something other than an aggregate root;
- a root aggregate needs to own another aggregate's mutable internals;
- two aggregates need shared mutable state to preserve an invariant;
- a policy needs to mutate state;
- a domain service starts owning lifecycle state;
- a public inbound or read-model contract must change;
- domain code needs to import SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types;
- the bounded context cannot communicate through refs, snapshots, domain events, or value objects;
- behavior cannot be preserved through a compatibility wrapper.

## Review Checklist

Use this checklist before each implementation slice:

- Which external use-case capability does this refactor support?
- Which bounded context owns the behavior?
- Which root aggregate exposes the collaboration?
- Which entities are internal to that root?
- Which value objects carry reusable decisions?
- Which policies judge without mutating?
- Which domain services coordinate multiple snapshots or decisions?
- Which factory creates or rehydrates the root?
- Are cross-aggregate relationships refs, snapshots, events, or value objects?
- Are mutating methods returning `void`?
- Are read methods returning domain-named objects instead of raw mutable data?
- Is application logic thinner after the change?
- Are public contracts unchanged?
- Are tests updated to preserve behavior?
