# Agent Runtime Bounded Context Domain Collaboration Plan

## Purpose

This plan turns the responsibility and interface draft in:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)

into an implementation-oriented refactor plan for `features/agent-runtime`.

The goal is to preserve current behavior while moving procedural application logic into richer domain collaboration.
The refactor should not create one aggregate per helper class.
It should identify bounded contexts from the twelve runtime collaboration domains and expose each context through a clear aggregate root.

If a slice requires changing a public inbound contract, read model, or bounded context ownership, pause implementation and document the model change before continuing.

## Design Direction

The current twelve collaboration domains are useful as analysis units, but they should not automatically become twelve isolated bounded contexts.
Related aggregates should be grouped when they protect related invariants or repeatedly collaborate to satisfy the same use case.

Preferred bounded context roots:

| Bounded context | Root aggregate | Participating aggregates | Main responsibility |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether runtime work can be prepared and package execution material without exposing internal coordination. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish executable tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection constraints. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion-agent, or multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Express proceed, pause, approve, review, revise, negotiate, or block decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure, and retry state. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, evidence trails, and explanation data. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, metric, heatmap, and findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

## Non-Negotiable Rules

- Factories create or rehydrate aggregate roots only.
- Factory return values are aggregate roots.
- Policies judge and return decision value objects.
- Domain services coordinate aggregate snapshots, refs, policy results, or value objects.
- Aggregate roots own state transitions and invariants.
- Entities are mutated only through their aggregate root.
- Cross-aggregate relationships use refs, snapshots, domain events, or value objects.
- Mutating aggregate methods return `void`.
- Non-mutating aggregate methods return domain-named value objects, snapshots, refs, or decision objects.
- Public reusable boolean decisions should be promoted into value objects; existing boolean methods may remain as compatibility wrappers.
- Use guard clauses instead of `else` blocks when an early return expresses the alternate path.
- Do not pass SDK, CLI, MCP, filesystem, framework, storage, websocket, `conversation`, or `chat-gateway` internals into domain objects.

## Aggregate Code Pattern

Aggregate roots should expose collaboration through business messages.
They should not expose mutable collections, raw entity arrays, or low-level status flags as the main collaboration API.

Preferred shape:

```ts
export class ContextPackage {
  private constructor(
    private readonly id: ContextPackageId,
    private readonly items: ContextItem[],
    private readonly findings: ContextFinding[],
    private readonly reloadRequests: LoadRequest[],
    private readonly events: DomainEvent[],
  ) {}

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
    this.reloadRequests.push(loadRequest);
    this.events.push(new ContextReloadRequested(this.id, loadRequest.ref()));
  }

  acceptFinding(finding: ContextFinding): void {
    if (this.alreadyTracksFinding(finding)) {
      return;
    }

    this.ensureFindingTargetsLoadedItem(finding);
    this.findings.push(finding);
  }

  materialReadiness(): MaterialReadiness {
    return MaterialReadiness.from({
      loadedItemCount: this.items.length,
      findingCount: this.findings.length,
      reloadRequestCount: this.reloadRequests.length,
    });
  }

  canProvideRuntimeMaterial(): boolean {
    return this.materialReadiness().canProvideRuntimeMaterial();
  }

  snapshot(): ContextPackageSnapshot {
    return {
      id: this.id.value(),
      items: this.items.map((item) => item.snapshot()),
      findings: this.findings.map((finding) => finding.snapshot()),
      reloadRequests: this.reloadRequests.map((request) => request.snapshot()),
    };
  }

  private markRelatedFindingAsReloadRequested(loadRequest: LoadRequest): void {
    const finding = this.findFindingFor(loadRequest.itemRef());

    if (finding === undefined) {
      return;
    }

    finding.markReloadRequested(loadRequest);
  }

  private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
    if (!this.hasLoadedItem(loadRequest.itemRef())) {
      throw new DomainInvariantViolation('Reload request targets unknown context item.');
    }
  }

  private ensureFindingTargetsLoadedItem(finding: ContextFinding): void {
    if (!this.hasLoadedItem(finding.itemRef())) {
      throw new DomainInvariantViolation('Finding targets unknown context item.');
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

Key points:

- Public methods say what the domain does: `requestReload`, `acceptFinding`, `materialReadiness`.
- Low-level collection checks are hidden behind intention-revealing private methods.
- Entity collaboration remains inside the root.
- Mutating methods return `void`.
- Reusable read decisions return domain value objects.

## Entity Collaboration Pattern

Internal entities should have focused behavior that helps the aggregate root protect invariants.
They should not become independently mutable from application use cases.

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

    this.reloadRequestValue = loadRequest;
  }

  affects(itemRef: ContextItemRef): boolean {
    return this.itemRefValue.equals(itemRef);
  }

  sameAs(other: ContextFinding): boolean {
    return this.refValue.equals(other.ref());
  }
}
```

The aggregate root coordinates.
Entities answer small domain questions.
The use case does not wire entity relationships manually.

## Domain Service And Policy Pattern

Policies should decide one domain question and never mutate state.
Domain services may combine several aggregate snapshots or policy decisions when a collaboration cannot belong to one aggregate root.

```ts
export interface MaterialInspectionPolicy {
  inspect(input: MaterialInspectionInput): MaterialFindings;
}

export interface ReadinessAssessment {
  assess(input: ReadinessAssessmentInput): ClearanceCreateInput;
}

export interface ClearanceFactory {
  create(input: ClearanceCreateInput): Clearance;
  rehydrate(snapshot: ClearanceSnapshot): Clearance;
}
```

The service returns a result value object or aggregate create input.
The factory creates the aggregate root.
The aggregate root applies the state transition.

Preferred use-case flow:

```ts
const clearanceInput = readinessAssessment.assess({
  plan: plan.snapshot(),
  manifest: manifest.snapshot(),
  material: contextPackage.materialReadiness().snapshot(),
  configuration: configuration.snapshot(),
  gate: gate.snapshot(),
});

const clearance = clearanceFactory.create(clearanceInput);
preparation.applyClearance(clearance);

if (!preparation.runtimePackageReadiness().canPrepareRuntimePackage()) {
  return interruptionPresenter.present(preparation.runtimePackageReadiness());
}

return runtimePackagePresenter.present(preparation);
```

No factory performs the readiness judgment.
No domain service mutates `preparation`.
No use case reads another aggregate's internal entity.

## Bounded Context Details

### 1. Runtime Preparation

Root aggregate: `RuntimePreparation`

Collaboration:

- Admits a `Plan`.
- Attaches refs or snapshots for `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, and `Clearance`.
- Answers whether a runtime package can be prepared.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `RuntimePreparation` | Aggregate root | Own preparation lifecycle and expose package readiness. |
| `PreparationMaterial` | Entity | Track participating aggregate refs needed to prepare a run. |
| `ReadinessRecord` | Entity | Track applied gate and clearance refs. |
| `PreparationState` | Value object | Represent admitted, waiting, ready, interrupted, or blocked state. |
| `PreparationIssue` | Value object | Describe missing material, incompatible configuration, failed gate, or blocked clearance. |
| `PreparationCompletenessPolicy` | Policy | Judge whether required material is present. |
| `PreparationPackagePolicy` | Policy | Judge whether readiness is enough to prepare the execution package. |
| `RuntimePreparationFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- A preparation cannot be ready before a plan is admitted.
- A preparation cannot produce a runtime package without configuration.
- A blocked clearance prevents package preparation.
- Participating aggregates are referenced by ref or snapshot, not owned as mutable children.

### 2. Runtime Material

Root aggregate: `ContextPackage`

Collaboration:

- Provides execution context material and continuation material.
- Cooperates with `HandoffPackage` through refs, reload requests, evidence requirements, and revision requests.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `ContextPackage` | Aggregate root | Own loaded context, findings, budget, reload requests, and material readiness. |
| `ContextItem` | Entity | Represent one loaded material item. |
| `ContextFinding` | Entity | Represent missing, stale, risky, misplaced, or unnecessary context signals. |
| `Budget` | Value object | Represent context budget limits and usage. |
| `LoadRequest` | Value object | Describe context material that must be loaded or reloaded. |
| `MaterialReadiness` | Value object | Answer whether material is sufficient for execution preparation. |
| `ContextInspectionPolicy` | Policy | Judge context quality and produce findings. |
| `ContextPackageFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- Findings must target known context items or explicit missing material.
- Reload requests must target known loaded items or missing material references.
- Budget calculation must not mutate loaded context.

### 3. Runtime Capability

Root aggregate: `Configuration`

Collaboration:

- Establishes executable capability configuration from agent capabilities, tools, skills, MCP, hooks, sandbox, output contract, and provider projection constraints.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Configuration` | Aggregate root | Own runtime-safe execution configuration. |
| `CapabilityManifest` | Participating aggregate | Describe agent, skill, MCP, hook, and tool capabilities. |
| `Grant` | Entity | Represent a granted capability boundary. |
| `Boundary` | Value object | Represent sandbox and workspace limits. |
| `OutputContract` | Value object | Represent text, structured, workflow, or review result expectations. |
| `ProviderProjection` | Value object | Represent SDK or CLI projection without leaking provider objects. |
| `ConfigurationCompatibilityPolicy` | Policy | Judge whether required capability and configuration are compatible. |
| `ConfigurationFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- Provider projection cannot widen the domain-approved boundary.
- Tool or MCP capability must be represented by domain capability, not provider-specific runtime objects.
- Output contract must be known before execution starts.

### 4. Runtime Collaboration

Root aggregate: `Collaboration`

Collaboration:

- Decides and records how agents cooperate for a plan.
- Supports single-agent execution, companion turns, dynamic workflows, checkpoints, review points, and handoff edges.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Collaboration` | Aggregate root | Own collaboration topology and lifecycle. |
| `Participant` | Entity | Represent primary, companion, reviewer, specialist, or dynamic agent participant. |
| `Step` | Entity | Represent delegated work scope and expected output. |
| `Checkpoint` | Entity | Represent review, consensus, handoff, or pause point. |
| `Edge` | Entity | Represent handoff or dependency between steps. |
| `CollaborationShape` | Value object | Describe single-agent, companion, parallel, or sequential workflow shape. |
| `CollaborationPlanningPolicy` | Policy | Judge which cooperation shape is needed from evidence. |
| `CollaborationFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- A step cannot reference an unknown participant.
- A checkpoint cannot target an unknown step.
- Handoff edges must connect known steps and preserve required evidence.

### 5. Runtime Governance

Root aggregate: `Gate`

Collaboration:

- Represents proceed, pause, approval, review, revision, negotiation, or block decisions.
- Receives policy decisions and records the decision trail.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Gate` | Aggregate root | Own decision trail and current governance posture. |
| `Signal` | Entity | Represent confidence, consensus, approval, evidence, risk, or quality signal. |
| `Decision` | Value object | Represent proceed, pause, revise, approve, negotiate, review, or block. |
| `Reason` | Value object | Explain why the decision exists. |
| `Clearance` | Participating aggregate | Represent execution readiness clearance. |
| `GateEvaluationPolicy` | Policy | Judge which decision follows from signals. |
| `GateFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- A gate records decisions; it does not calculate all domain evidence itself.
- A blocked gate cannot be presented as executable readiness.
- Revision requests must include actionable missing evidence or material targets.

### 6. Runtime Execution

Root aggregate: `Run`

Collaboration:

- Owns provider-neutral execution lifecycle after preparation.
- Represents result acceptance, failure, retry, and completion.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Run` | Aggregate root | Own execution lifecycle and result state. |
| `Attempt` | Entity | Represent one execution attempt. |
| `Result` | Entity or value object | Represent accepted model or workflow output. |
| `Failure` | Value object | Represent contract failure, runtime failure, or provider failure meaning. |
| `RetryPlan` | Value object | Represent allowed retry path. |
| `ResultValidationPolicy` | Policy | Judge whether result satisfies output contract. |
| `RunFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- A run cannot complete before it starts.
- A failed result must have failure meaning.
- Contract validation cannot be skipped for structured output.

### 7. Runtime Observation

Root aggregate: `Timeline`

Collaboration:

- Records normalized runtime events and explanation data.
- Avoids provider-specific event shapes as domain concepts.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Timeline` | Aggregate root | Own ordered runtime explanation records. |
| `EventRecord` | Entity | Represent normalized preparation, execution, tool, handoff, gate, or quality event. |
| `EvidenceTrail` | Entity | Connect observed events to evidence refs. |
| `TraceSummary` | Value object | Summarize event counts, actors, tool calls, handoffs, and latest timestamp. |
| `ObservationNormalizationPolicy` | Policy | Judge how adapter events become domain events. |
| `TimelineFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- Events must be append-only.
- Provider-specific event payloads must be normalized before entering the domain.
- Evidence trails store refs or snapshots, not mutable aggregate objects.

### 8. Runtime Quality

Root aggregate: `Assessment`

Collaboration:

- Evaluates runtime engineering behavior using observations, gates, and harness metrics.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Assessment` | Aggregate root | Own quality findings, scores, regression state, and metric interpretation. |
| `Finding` | Entity | Represent actionable quality issue. |
| `Metric` | Entity or value object | Represent measured context, tool, handoff, workflow, or output quality signal. |
| `Heatmap` | Value object | Summarize quality concentration and risk areas. |
| `QualityProfile` | Value object | Represent reusable quality posture. |
| `QualityEvaluationPolicy` | Policy | Judge quality from observation and gate evidence. |
| `AssessmentFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- Findings must carry actionable evidence or references.
- Quality score changes must be explainable from metrics or findings.
- Regression requires before/after evidence.

### 9. Runtime Improvement

Root aggregate: `Proposal`

Collaboration:

- Starts improvement lifecycle from an observed quality issue.
- Tracks review, rejection, application, observation, and rollback.

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Proposal` | Aggregate root | Own improvement lifecycle from proposal to apply, reject, observe, or rollback. |
| `Change` | Entity | Represent proposed runtime engineering change. |
| `Application` | Entity | Represent applied change state. |
| `Effect` | Entity or value object | Represent observed effect after application. |
| `Rollback` | Entity | Represent rollback capability and state. |
| `Eligibility` | Value object | Represent auto-apply or review-required eligibility. |
| `ImprovementSelectionPolicy` | Policy | Judge which proposal should be applied, reviewed, or rejected. |
| `ProposalFactory` | Factory | Create or rehydrate the root. |

Important invariants:

- A rejected proposal cannot be applied.
- Rollback requires an applied proposal.
- Observed effect must target the current application.

## Implementation Phases

### Phase 1. Inventory Current Procedural Collaboration

Target files:

- `features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
- `features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts`
- `features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts`
- `features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts`
- `features/agent-runtime/application/tool-runtime/*`

Work:

- Mark which bounded context each conditional or helper belongs to.
- Identify raw boolean read methods that are reused across collaborators.
- Identify application helpers that should become policies, domain services, or aggregate methods.
- Do not move code yet.

Exit criteria:

- Each candidate refactor slice has a target bounded context and root aggregate.
- Any required public contract change is listed as a stop condition.

### Phase 2. Add Domain Value Objects Before Moving Orchestration

Work:

- For existing aggregate read methods that return raw arrays, primitive booleans, or ad hoc objects, add domain-named value objects.
- Keep existing methods as wrappers where compatibility requires it.
- Add tests for copy isolation, domain decision behavior, and snapshot compatibility.

Examples:

- `materialReadiness()`
- `capabilityCoverage()`
- `packageReadiness()`
- `decisionTrail()`
- `traceSummary()`
- `proposalInventory()`

Exit criteria:

- Existing behavior is unchanged.
- New value objects are reusable by application use cases or future domain services.

### Phase 3. Introduce Bounded Context Roots Incrementally

Start order:

1. Runtime Material via `ContextPackage`
2. Runtime Capability via `Configuration`
3. Runtime Governance via `Gate`
4. Runtime Preparation via `RuntimePreparation`
5. Runtime Collaboration via `Collaboration`
6. Runtime Execution via `Run`
7. Runtime Observation via `Timeline`
8. Runtime Quality via `Assessment`
9. Runtime Improvement via `Proposal`

Why this order:

- Material, capability, and governance produce the evidence needed by preparation.
- Preparation can then become a thin coordination target without absorbing all responsibility.
- Collaboration, execution, observation, quality, and improvement can be moved after preparation remains stable.

Exit criteria per root:

- Root has private fields.
- Root owns its entity mutations.
- Root exposes domain collaboration methods.
- Root read methods return domain value objects, snapshots, refs, or decisions.
- Factory creates or rehydrates only that root.
- Policy and domain service responsibilities are separate.

### Phase 4. Thin Application Use Cases

Work:

- Replace procedural branching with domain services, policies, and root aggregate messages.
- Use guard clauses for interruption paths.
- Keep application use cases responsible for:
  - loading snapshots or input;
  - invoking policies and domain services;
  - creating or rehydrating roots through factories;
  - asking root aggregates to transition;
  - persisting or presenting outputs.

Avoid:

- application use cases checking internal aggregate arrays;
- application use cases mutating entities directly;
- application use cases constructing provider-specific domain objects;
- factories deciding business meaning.

### Phase 5. Add Governance Checks

Candidate checks:

- domain layer must not import SDK, CLI, MCP, filesystem, framework, storage, websocket, `conversation`, or `chat-gateway`;
- factories return aggregate roots only;
- public aggregate methods must not expose mutable entity arrays;
- mutating aggregate methods should return `void`;
- root directory public facade remains `inbound.ts`, `read-model.ts`, and `composition/index.ts`;
- bounded context internals are imported through their `domain/<concept>/index.ts` inside the module.

Some checks may require AST-based fitness functions rather than simple grep.
Start with documentation and targeted tests, then automate rules with high signal.

## Verification

Each refactor slice must run:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

For behavior-sensitive slices, also run targeted tests for the touched domain or use-case.

Each completed slice should record:

- changed bounded context;
- new or changed aggregate root method;
- new value object, policy, domain service, or factory;
- compatibility wrapper retained or removed;
- commands run and results;
- remaining follow-up.

## Stop And Discuss Conditions

Pause and explain the model change before continuing if:

- two bounded context roots must share mutable entity state;
- a factory needs to return a decision or policy result instead of an aggregate root;
- a root aggregate becomes a god object that absorbs all participating aggregate behavior;
- an application use case cannot preserve current output without changing public contract;
- a provider-specific SDK, CLI, MCP, filesystem, or framework object appears necessary in domain code;
- `agent-runtime` needs to import `conversation` or `chat-gateway` internals to preserve behavior.

