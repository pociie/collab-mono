# Agent Runtime Domain Collaboration Refactor Implementation Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` according to the current domain collaboration design while preserving existing runtime behavior.

It is a working implementation plan for the modeling documents below:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [agent-runtime-domain-collaboration-refactor-execution-roadmap.md](./agent-runtime-domain-collaboration-refactor-execution-roadmap.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is not to rewrite the module.
The goal is to move procedural runtime decisions into reusable domain collaborations through behavior-preserving slices.

## Refactor Position

`agent-runtime` owns the runtime domain for AI agent execution.

It should prepare and govern execution through domain concepts such as:

- plan;
- runtime material;
- runtime capability;
- handoff;
- execution readiness;
- collaboration;
- governance;
- execution;
- observation;
- quality;
- improvement.

It must not own:

- conversation intent classification;
- chat websocket delivery;
- workspace approval UI publication;
- chat-gateway orchestration state;
- provider SDK, CLI, MCP, filesystem, storage, or framework concerns inside domain code.

## Target Bounded Contexts

The twelve collaboration domains from the responsibility boundary document are implemented through the bounded-context roots below.

| Bounded context | Root aggregate | Participating aggregates | Main collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether runtime work can become a prepared execution package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise runtime context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish tool, skill, MCP, hook, sandbox, approval, output contract, and provider projection consistency. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, and multi-agent work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, harness metrics, heatmap, and findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime improvements. |

These names are ownership targets.
They do not require an immediate mechanical file move.

## Non-Negotiable Rules

- Preserve public behavior and current inbound/read-model contracts.
- Stop and explain the model change before modifying public contracts.
- Domain code must not import `conversation`, `chat-gateway`, SDK, CLI, MCP, filesystem, storage, websocket, NestJS, or provider framework types.
- Application use-cases should load inputs, call domain collaborators, persist or project outputs, and avoid making business decisions directly.
- Aggregate roots own state transitions and invariants.
- Entities are mutated only through their aggregate root.
- Cross-aggregate relationships use refs, snapshots, domain events, or domain value objects.
- Policies judge and return decision value objects; they do not mutate state.
- Domain services coordinate aggregate snapshots, policies, and value objects.
- Factories create or rehydrate aggregate roots only.
- Mutating aggregate methods return `void`.
- Non-mutating aggregate methods return domain-named value objects, snapshots, refs, or decision objects.
- Reusable primitive boolean reads should become value objects; old boolean methods may remain as compatibility wrappers.
- Prefer guard clauses over `else` branches.
- Move unreadable collection checks into intention-revealing private methods.

## Stop Conditions

Stop implementation and explain the required model change if any of these occur:

- a factory needs to return a non-aggregate-root object;
- a policy needs to mutate aggregate state;
- a domain service starts owning aggregate lifecycle state;
- an aggregate root becomes a god object that stores another aggregate's internal entities;
- two aggregates require shared mutable state to preserve an invariant;
- public inbound/read-model contracts must change to preserve behavior;
- domain code needs provider, SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types;
- existing behavior cannot be preserved by a compatibility wrapper.

## Implementation Strategy

Refactor through small behavior-preserving slices.

Each slice should follow this loop:

1. Identify one procedural decision or raw reusable read.
2. Classify it as aggregate behavior, entity behavior, value object, policy, domain service, factory, adapter projection, or application projection.
3. Introduce the smallest domain concept that names the behavior.
4. Keep existing helpers as compatibility wrappers if external or internal callers still depend on them.
5. Update the nearest application code to consume the richer domain object.
6. Add focused tests for the new domain concept and wrapper compatibility.
7. Run feature typecheck and tests.
8. Record the slice in the implementation notes.

## Phase 0. Baseline Lock

Before starting a new implementation pass:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Review public compatibility boundaries:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Exit criteria:

- baseline command results are known;
- public contracts are treated as compatibility boundaries;
- failures, if any, are not hidden inside the refactor.

## Phase 1. Classify Remaining Procedural Logic

Inspect application and domain helpers for decisions that are still expressed procedurally.

Primary candidates:

```text
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/chat-runtime-context.ts
features/agent-runtime/application/chat-runtime-manifest.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/runtime-task-profile-deriver.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/*
features/agent-runtime/domain/**/*
```

Classification guide:

| Current behavior | Target |
|---|---|
| Owns lifecycle transition or invariant | Aggregate root method |
| Mutates child object state | Aggregate root method delegating to owned entity |
| Judges sufficiency, compatibility, permission, risk, confidence, trust, quality, or eligibility | Policy |
| Combines multiple aggregate snapshots or policy decisions | Domain service |
| Creates or rehydrates a root | Factory |
| Converts application DTOs into domain input | Application assembler |
| Converts domain state into public output | Application projector/read model |
| Touches SDK, CLI, MCP, filesystem, storage, provider, or framework details | Adapter or composition |

Exit criteria:

- each candidate has a target classification;
- ambiguous candidates are marked as model-review candidates;
- no file is moved only to match a folder name.

## Phase 2. Strengthen Aggregate Root Read Methods

Start with safe, local changes.

Look for public aggregate methods that expose reusable decisions as:

- raw booleans;
- raw status strings;
- repeated collection checks;
- raw arrays used by multiple collaborators;
- raw counts that imply readiness, coverage, sufficiency, or quality.

Preferred pattern:

```ts
const coverage = contextPackage.loadCoverage();

if (!coverage.loadedRequiredMaterial()) {
  return coverage.toFinding();
}
```

Compatibility wrapper pattern:

```ts
loadCount(): number {
  return this.loadCoverage().loadCount();
}
```

Good first targets:

- context package handoff state;
- reload request state;
- runtime preparation trace summaries;
- runtime tool exposure;
- decision gate verification/context/capability reads;
- quality and improvement eligibility reads.

Exit criteria:

- reusable read decisions have domain names;
- existing primitive methods remain only as wrappers;
- trace and application collaborators consume the richer value object where possible.

## Phase 3. Move Local Invariants Into Aggregate Roots

For each aggregate root, identify public methods that contain low-level conditions.

Preferred:

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
  this.events.push(new ContextReloadRequested(this.id, loadRequest));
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

Avoid:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  throw new DomainInvariantViolation('Reload request targets unknown context item.');
}
```

Exit criteria:

- aggregate root public methods read as domain transitions;
- child entities provide small role-specific messages;
- low-level checks are hidden behind private methods named after the invariant.

## Phase 4. Introduce Or Strengthen Policies

Move condition-heavy judgment into policies when the judgment is replaceable or reused.

Policy examples:

- context sufficiency;
- handoff readiness;
- configuration compatibility;
- dynamic workflow review escalation;
- result validation;
- quality gate pass/fail;
- auto-apply eligibility.

Policy rules:

- policy inputs are snapshots, value objects, or refs;
- policy outputs are decision value objects;
- policy does not mutate aggregate state;
- policy does not create aggregate roots.

Exit criteria:

- use-cases no longer contain domain threshold logic directly;
- policy results carry reasons/evidence, not only pass/fail booleans.

## Phase 5. Introduce Or Strengthen Domain Services

Use a domain service only when a collaboration needs several aggregate snapshots or several policy decisions.

Domain service examples:

- execution readiness assessment;
- context recovery preparation;
- continuation assessment;
- capability coverage assessment;
- collaboration planning;
- consensus assessment;
- quality evaluation;
- improvement planning.

Domain service rules:

- return a value object, decision object, domain command, or aggregate creation input;
- do not own aggregate lifecycle state;
- do not mutate aggregate internals;
- do not access adapters or framework services directly.

Exit criteria:

- application use-cases delegate multi-aggregate judgment to domain services;
- aggregate roots remain lifecycle owners.

## Phase 6. Keep Factories Narrow

Factories should create or rehydrate aggregate roots only.

Preferred:

```ts
export interface ClearanceFactory {
  create(input: ClearanceCreateInput): Clearance;
  rehydrate(snapshot: ClearanceSnapshot): Clearance;
}
```

Avoid:

```ts
export interface ClearanceFactory {
  assess(input: ReadinessAssessmentInput): ClearanceDecision;
}
```

If a factory needs to choose between polymorphic internal parts, that selection can be injected into the factory, but the factory's public result must remain the aggregate root.

Exit criteria:

- factories do not expose policy or domain-service operations;
- factories are wired in composition;
- use-cases depend on factory contracts, not concrete constructors.

## Phase 7. Thin Application Use-Cases

Application use-cases should become readable orchestration.

Target shape:

```ts
const plan = planFactory.create(admission.toCreateInput());
const clearanceInput = readinessAssessment.assess({
  plan: plan.snapshot(),
  capability: manifest.snapshot(),
  context: contextPackage.snapshot(),
  configuration: configuration.snapshot(),
  gate: gate.snapshot(),
});

const clearance = clearanceFactory.create(clearanceInput);

if (!clearance.canProceed()) {
  return interruptionPresenter.present(clearance.interruption());
}

preparation.applyClearance(clearance);
return preparationPresenter.present(preparation);
```

Use-cases may:

- load data through ports;
- call factories, policies, domain services, and aggregate roots;
- persist or publish results;
- project domain state to read models.

Use-cases should not:

- decide runtime sufficiency from primitive flags;
- inspect child entity internals;
- mutate entities directly;
- depend on SDK, CLI, MCP, filesystem, storage, or framework details;
- import other feature internals.

Exit criteria:

- use-case control flow is mostly load, collaborate, persist, project;
- business conditions are named in domain objects.

## Phase 8. Composition And DIP

Composition is where concrete policies, domain services, factories, and adapters are wired.

Composition may choose concrete implementations based on:

- runtime provider;
- workspace policy;
- team or personal agent settings;
- quality preset;
- execution mode;
- feature flag;
- test harness mode.

Composition should not become a business decision engine.
It chooses implementations and passes configured policies/services into use-case factories.

Exit criteria:

- domain objects depend on abstractions where behavior varies;
- concrete implementation selection happens in composition;
- domain code remains framework-neutral.

## Phase 9. Validation And Governance

Validation commands:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

For each slice, prefer focused tests first, then full feature tests.

Review checklist:

- Does every new factory return an aggregate root?
- Does every new policy return a decision value object?
- Does every new domain service avoid owning aggregate lifecycle state?
- Does any public aggregate read expose a reusable raw primitive?
- Does any aggregate expose mutable child collections?
- Does any use-case contain a business decision that belongs in policy, domain service, or aggregate behavior?
- Does any domain file import SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types?
- Can the current public contract still be consumed without changes?

## First Implementation Candidates

The next safe slices should prioritize already identified raw reads and procedural decisions:

1. `ContextPackage` handoff state as a domain value object.
2. `ContextPackage` reload state as a domain value object if reused beyond a single presenter.
3. Runtime preparation trace consumption of context package read value objects.
4. Decision gate reads that still expose reusable primitive booleans.
5. Tool/runtime capability exposure summaries used by both preparation and quality.
6. Quality or improvement eligibility reads that still repeat threshold logic.

Each candidate should preserve existing wrappers and tests.

## Expected Outcome

After this plan is applied incrementally:

- current runtime features keep working;
- public inbound/read-model contracts remain stable;
- application use-cases become thinner;
- domain concepts carry more behavior and invariant protection;
- aggregate roots expose collaboration methods rather than internal state;
- policies, domain services, and factories have separate responsibilities;
- future SDK, CLI, MCP, context, handoff, and quality changes can be added without leaking implementation details into domain code.
