# Agent Runtime Domain Collaboration Refactor Continuation Plan

## Purpose

This document is the next implementation-facing plan for refactoring
`features/agent-runtime` while preserving current behavior.

It translates the current domain modeling documents into a concrete working
sequence that can be followed slice by slice.

Primary references:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is not a rewrite.
The goal is to keep the current public runtime behavior stable while moving
procedural application decisions into reusable domain collaboration.

## Current Working Assumption

`agent-runtime` owns the runtime domain for AI agent execution.

It prepares and governs:

- runtime work planning;
- runtime material and context package handling;
- handoff continuation;
- capability and execution configuration;
- execution readiness;
- agent collaboration;
- decision gates;
- provider-neutral execution;
- observation;
- quality assessment;
- improvement lifecycle.

It must not own:

- conversation intent classification;
- chat websocket delivery;
- workspace approval UI publication;
- chat-gateway orchestration state;
- concrete SDK, CLI, MCP, filesystem, storage, provider, or NestJS behavior inside domain code;
- imports from `features/conversation` or `apps/services/chat-gateway` internals.

## Compatibility Boundary

The refactor must preserve these public surfaces unless a model-change pause is
explicitly triggered:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Compatibility wrappers are allowed.

For example, an existing method returning a primitive boolean may remain as a
wrapper while the reusable internal behavior moves to a domain-named value
object.

## Bounded Context Targets

The current responsibility boundary identifies twelve reusable domains.
For implementation, these are grouped into bounded-context roots:

| Bounded context | Root aggregate | Primary collaboration |
|---|---|---|
| Runtime Preparation | `RuntimePreparation` | Admit work, attach material/configuration/governance, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | Load, inspect, reuse, reload, revise, and continue runtime material. |
| Runtime Capability | `Configuration` | Align agent/tool/skill/MCP/hook/sandbox/output/provider-neutral constraints. |
| Runtime Collaboration | `Collaboration` | Shape single-agent, companion-agent, and multi-agent workflow cooperation. |
| Runtime Governance | `Gate` | Express approval, review, revision, consensus, negotiation, and blocking decisions. |
| Runtime Execution | `Run` | Track provider-neutral execution lifecycle, validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | Normalize runtime events, evidence trails, trace records, and explanations. |
| Runtime Quality | `Assessment` | Evaluate quality signals, harness metrics, regressions, findings, and heatmap state. |
| Runtime Improvement | `Proposal` | Propose, review, apply, observe, reject, and roll back runtime improvements. |

These targets describe ownership.
They do not require immediate physical directory moves.

## Refactor Principles

### Aggregate Roots

Aggregate roots own state transitions and invariants.

Rules:

- fields are private;
- owned entities are mutated only through the aggregate root;
- mutating methods return `void`;
- query methods return domain-named value objects, snapshots, refs, or decision objects;
- reusable read decisions should not be represented only as primitive booleans;
- existing primitive methods may remain as compatibility wrappers;
- public methods should read as domain behavior, not as data manipulation;
- low-level collection checks belong in private intention-revealing methods.

Preferred:

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
}

private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
  if (!this.hasLoadedItem(loadRequest.itemRef())) {
    throw new DomainInvariantViolation('Reload request targets unknown context item.');
  }
}

private hasLoadedItem(itemRef: ContextItemRef): boolean {
  return this.items.some((item) => item.matches(itemRef));
}
```

Avoid embedding the low-level search directly in the public method.

### Entities

Entities provide focused role behavior inside one aggregate.

The application layer should not coordinate internal entities directly.

Preferred:

```ts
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
}
```

The root decides when this entity method is called.
The entity protects its local invariant.

### Value Objects

Use value objects for reusable module-internal meanings:

- readiness;
- coverage;
- sufficiency;
- trust;
- verification;
- approval requirement;
- quality signal;
- improvement eligibility;
- runtime package material;
- restoration or rollback state.

Use snapshots for persistence, adapter projection, read-model projection, or
cross-module delivery.

### Policies

Policies judge and do not mutate.

Policies should return decision value objects with:

- accepted/proceeding state;
- reasons;
- evidence;
- recommended next action when relevant.

Examples:

- context sufficiency policy;
- handoff evidence policy;
- configuration compatibility policy;
- output contract validation policy;
- quality threshold policy;
- improvement eligibility policy.

### Domain Services

Domain services coordinate multiple aggregate snapshots, refs, value objects, or
policy decisions when the behavior does not naturally belong to one aggregate.

They may return:

- a value object;
- a decision object;
- an aggregate create input;
- a domain command object to apply to a root.

They must not mutate aggregate internals.

Examples:

- execution readiness assessment;
- capability coverage assessment;
- continuation assessment;
- context recovery preparation;
- collaboration need assessment;
- consensus assessment;
- quality evaluation;
- improvement planning.

### Factories

Factories create or rehydrate aggregate roots only.

Preferred:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Avoid:

```ts
export interface ConfigurationFactory {
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
}
```

Judgment belongs to policies or domain services.
Composition may inject helper factories for polymorphic owned parts, but the
domain factory contract must still return the aggregate root.

### Use-Case Control Flow

Application use cases should read as:

1. load input;
2. rehydrate or create aggregate roots;
3. call policies or domain services;
4. ask aggregate roots to transition;
5. persist or project output.

Use guard clauses.
Avoid `else` when the alternative path can return after a domain transition.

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

## Implementation Sequence

### Phase 0. Baseline Lock

Before each implementation pass:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

If failures already exist, record them separately from refactor-induced failures.

### Phase 1. Inspect The Current Use-Case Path

Start from a current runtime behavior path, not from a desired folder structure.

Good first inspection targets:

```text
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/domain/**/*
```

For each candidate, classify the behavior before editing:

| Symptom | Target |
|---|---|
| Owns lifecycle transition or invariant | Aggregate root method |
| Mutates child object state | Aggregate root method delegating to owned entity |
| Judges sufficiency, compatibility, permission, risk, confidence, quality, or eligibility | Policy |
| Combines several aggregate snapshots or policy decisions | Domain service |
| Creates or rehydrates a root | Factory |
| Converts application DTOs into domain input | Application assembler |
| Converts domain state into public output | Application projector |
| Touches SDK, CLI, MCP, filesystem, storage, provider, or framework details | Adapter or composition |

### Phase 2. Prefer Safe Read-Model Enrichment

The first code slices should be behavior-preserving and local.

Look for:

- raw booleans reused across callers;
- raw counts used to imply a domain decision;
- status strings interpreted outside a root;
- snapshot arrays filtered or searched in multiple places;
- repeated `some`, `filter`, or `map` logic with domain meaning;
- helper functions that can become value objects or root read methods.

Refactor pattern:

1. add a domain-named value object;
2. add an aggregate read method that returns it;
3. keep the old primitive read as a compatibility wrapper;
4. update the nearest consumer;
5. add focused tests.

### Phase 3. Move Invariants Into Aggregate Roots

After safe read enrichment, move local invariants behind aggregate root methods.

Examples:

- context item and finding lifecycle;
- handoff package reload and revision lifecycle;
- capability manifest requirement coverage;
- configuration grant and contract compatibility;
- collaboration participant, step, checkpoint, and handoff edge consistency;
- run attempt validation and completion;
- proposal apply, observe, reject, and rollback transitions.

The application layer should no longer coordinate internal entities directly.

### Phase 4. Extract Policies Only When Judgment Repeats Or Varies

Introduce a policy when a judgment:

- appears in more than one use-case path;
- depends on preset, workspace, team, provider, or runtime option;
- has thresholds, evidence, or reasons that need to be inspected;
- may need multiple implementations.

Do not create a policy just to wrap one private aggregate method.

### Phase 5. Extract Domain Services Only For Cross-Aggregate Collaboration

Introduce a domain service when a decision needs multiple aggregates or several
policy results.

Examples:

- `ExecutionReadinessAssessment` receives plan, context, handoff, capability, configuration, and gate material.
- `CapabilityCoverageAssessment` compares plan requirements with a capability manifest.
- `ContinuationAssessment` compares previous work, context package, handoff package, and evidence gate results.
- `CollaborationNeedAssessment` decides whether single-agent execution is sufficient.
- `ImprovementPlanning` combines quality assessment, observation timeline, configuration, and proposal eligibility.

### Phase 6. Thin Application Use-Cases

Once richer domain behavior exists, use cases should only orchestrate:

```ts
const plan = planFactory.create(admission.toCreateInput());
const manifest = capabilityManifestFactory.create(capabilityInput);
const contextPackage = contextPackageFactory.create(contextInput);
const configuration = configurationFactory.create(configurationInput);

const readinessInput = readinessAssessment.assess({
  plan: plan.snapshot(),
  manifest: manifest.snapshot(),
  context: contextPackage.snapshot(),
  configuration: configuration.snapshot(),
});

const clearance = clearanceFactory.create(readinessInput.toClearanceInput());
preparation.applyClearance(clearance);

if (!preparation.runtimePackageReadiness().canPrepareRuntimePackage()) {
  return presenter.interrupted(preparation.snapshot());
}

return presenter.prepared(preparation.snapshot());
```

This is still orchestration, but the business meaning lives in domain objects.

### Phase 7. Move Directories Only After Behavior Stabilizes

Do not start with directory moves.

Move files only after the collaboration is clear and tests cover behavior.

When moving:

- keep `domain/<concept>/index.ts` as the aggregate-level export boundary;
- export aggregate root, needed value objects, domain events, policies, domain services, and factory contracts for module-internal use;
- avoid exposing internal entities directly outside the concept boundary unless the root collaboration requires it;
- preserve public `inbound.ts`, `read-model.ts`, and `composition/index.ts` surfaces.

## Immediate Refactor Candidates

The next safe implementation candidates are:

1. Runtime Execution `Run` read surface.
   - Find primitive state reads or result/failure checks used by application code.
   - Introduce a domain-named value object for reusable lifecycle meaning.

2. Runtime Observation `Timeline` trace summaries.
   - Find raw event arrays or provider-neutral trace summaries being filtered outside the root.
   - Add a value object for the summary currently being reconstructed.

3. Runtime Capability `Configuration` and capability exposure.
   - Find repeated projection of tool/skill/MCP/sandbox grants.
   - Add a capability or configuration read value object while keeping existing snapshots.

4. Runtime Governance `Gate` and `Clearance` decisions.
   - Find raw boolean or status reads used by readiness, quality, or execution.
   - Add a decision value object and keep compatibility wrappers.

5. Runtime Material `ContextPackage` and `HandoffPackage` lifecycle reads.
   - Continue reducing raw state exposure around reload, revision, transfer, and continuation material.

Each candidate must be completed as a small slice with focused tests.

## Stop Conditions

Stop implementation and explain the proposed model change before editing further
if any of these are discovered:

- a public inbound or read-model contract must change;
- a bounded-context root is wrong for the invariant being protected;
- an aggregate must mutate another aggregate's internal entity;
- two aggregates require shared mutable state;
- a factory needs to return something other than an aggregate root;
- a policy needs to mutate aggregate state;
- a domain service starts owning aggregate lifecycle state;
- the intended domain name only describes an application workflow step;
- domain code needs SDK, CLI, MCP, filesystem, storage, provider, NestJS, websocket, `conversation`, or `chat-gateway` implementation types.

When this happens, write a short model-change proposal covering:

- current model assumption;
- behavior or invariant that contradicts it;
- proposed root, policy, service, or context change;
- compatibility impact;
- smallest migration slice.

## Validation

For every code slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Add targeted tests for:

- aggregate invariant enforcement;
- value object immutability or snapshot cloning;
- compatibility wrappers;
- policy decision reasons;
- domain service coordination;
- public output compatibility.

Record completed slices in:

```text
resources/plan/agent-runtime/agent-runtime-application-helper-classification.md
```

## Completion Criteria

This refactor stream is complete when:

- application use cases primarily load, delegate, persist, and project;
- aggregate roots own transitions and invariants;
- internal entities are not coordinated by application code;
- policies carry reusable judgment without mutation;
- domain services coordinate cross-aggregate decisions without owning state;
- factories only create or rehydrate aggregate roots;
- public inbound/read-model contracts remain compatible;
- provider/framework details stay outside domain code;
- future runtime features can be added by extending domain collaboration instead of adding procedural application branching.
