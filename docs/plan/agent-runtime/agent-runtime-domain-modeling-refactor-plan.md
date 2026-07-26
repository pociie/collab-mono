# Agent Runtime Domain Modeling Refactor Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` while preserving the current runtime behavior.

The refactor must follow:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to reduce procedural application logic by making domain collaboration explicit through bounded contexts, aggregate roots, entities, value objects, policies, domain services, and factories.

This is not a rewrite. Each step must keep the existing public behavior and tests working.

## Refactor Principles

### Preserve The Current Feature Surface

The current application use cases, adapter contracts, driver contracts, and chat-gateway integration must continue to work.

During refactoring:

- keep compatibility wrappers when a current public method is still used;
- add domain-named value objects before removing primitive wrappers;
- move behavior in small slices;
- run the existing `features/agent-runtime` tests after each slice;
- stop and explain before changing public contracts or bounded-context ownership.

### Start From Runtime Capabilities

Do not map current source objects one-to-one into future domains.

Start from the runtime capabilities the module must provide:

- decide whether work can run;
- prepare a runtime package;
- resolve context deficiencies;
- continue previous work through handoff;
- configure tools, skills, MCP, hooks, sandbox, and output contracts;
- choose single-agent or multi-agent execution;
- prepare dynamic workflow or companion turns;
- evaluate trust, consensus, and approval needs;
- execute provider-neutral runtime requests;
- record runtime observation;
- assess quality;
- propose and manage improvements.

### Keep Application Use Cases Thin

Application use cases should load collaborators, invoke domain behavior, persist results, and return outputs.

They should not:

- inspect raw status strings to decide business meaning;
- rebuild decisions from primitive flags;
- mutate aggregate internals;
- construct complex domain object graphs directly;
- know SDK, CLI, filesystem, MCP, or provider details.

## Target Bounded Contexts

The responsibility boundary currently identifies twelve collaboration domains. For implementation, related aggregates should be grouped into bounded contexts that expose one root collaboration interface.

The first target grouping is:

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether work can become a prepared runtime package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise execution material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Align agent, tool, skill, MCP, hook, sandbox, provider, and output-contract capability. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, multi-agent, companion, checkpoint, and handoff work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Express approval, review, revision, quality, and execution blocking decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Track provider-neutral execution lifecycle, validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events into observable evidence. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Judge engineering quality and regression or metric signals. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline` | Propose, approve, apply, observe, and roll back improvements. |

These contexts are planning boundaries, not immediate mandatory directories.
Directory movement should happen only when the model is stable enough to avoid churn.

## Aggregate Design Rules

### Aggregate Root Responsibilities

Each bounded context must have one aggregate root that exposes the collaboration interface.

The root should:

- own state transitions and invariants;
- accept references, snapshots, value objects, or domain commands from related aggregates;
- coordinate internal entities by role-specific messages;
- emit domain events when a transition matters outside the aggregate;
- expose query methods that return domain-named value objects, snapshots, references, or decision objects.

The root should not:

- expose mutable internal collections;
- return reusable decisions only as raw booleans;
- mutate another aggregate's internal entity;
- directly know SDK, CLI, MCP, filesystem, websocket, NestJS, or storage implementation details.

### Entity Responsibilities

Entities should represent identity-bearing parts inside one aggregate.

They should:

- provide small role-specific methods to the root;
- compare themselves through references or identity value objects;
- enforce local invariants that belong to their own state;
- avoid knowing the application use case that triggered them.

Example roles:

- `ContextItem` answers whether it matches a requested material reference.
- `ContextFinding` records reload or revision relevance for a material item.
- `Participant` represents an agent participant inside a collaboration.
- `Step` references a participant and declares expected output.
- `Checkpoint` references a step and records review or handoff requirements.

### Value Object Responsibilities

Value objects should carry immutable domain meaning.

Use value objects for:

- reusable decisions;
- references;
- immutable descriptors;
- policy inputs or outputs;
- budget, score, severity, confidence, capability, and contract terms;
- module-internal read results.

Prefer value objects over snapshots when the result is reused inside `agent-runtime`.
Use snapshots for persistence, read models, UI delivery, or cross-module boundaries.

### Policy Responsibilities

Policies judge and return decision value objects.

Policies must not mutate aggregate state.

Use policies for:

- readiness thresholds;
- context sufficiency rules;
- handoff evidence rules;
- tool and sandbox approval rules;
- dynamic workflow selection rules;
- consensus and trust thresholds;
- quality gate thresholds;
- improvement eligibility rules.

### Domain Service Responsibilities

Domain services coordinate multiple aggregate snapshots, policy decisions, or value objects when the behavior does not naturally belong to one aggregate.

Domain services may return:

- a result value object;
- a decision value object;
- an aggregate create input;
- a domain command object to be applied by an aggregate root.

Domain services must not mutate aggregate internals directly.

### Factory Responsibilities

Factories create or rehydrate aggregate roots only.

Factory contracts should return aggregate roots:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Do not put policy judgment, domain service accessors, or adapter shortcuts on a factory.

Allowed:

- composition selects concrete policy and helper implementations;
- factory receives helper factories for polymorphic value objects or entities;
- factory creates the aggregate root from create input.

Not allowed:

- `factory.assess(...)`;
- `factory.policy()`;
- `factory.execute(...)`;
- `factory.review(...)`;
- returning a non-root decision object from a domain-level factory.

## Aggregate Code Pattern

### Mutating Methods

Methods with side effects return `void`.

They should either complete the transition or throw a domain invariant violation.

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
  this.record(new ContextReloadRequested(this.id, loadRequest));
}
```

### Query Methods

Methods without side effects return domain-named value objects, snapshots, references, or decision objects.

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
```

Boolean wrappers may remain temporarily for compatibility, but reusable collaborators should use the value object.

### Invariant Methods

Avoid embedding low-level collection expressions in public aggregate methods.

Prefer intention-revealing private methods.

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

### Control Flow

Use guard clauses.
Do not write `else` blocks when a branch can return after a domain transition.

```ts
const validation = resultValidation.validate({
  result,
  contract: configuration.contract(),
});

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run;
}

run.complete(validation.result());
return run;
```

## Cross-Aggregate Collaboration

Aggregates may cooperate through:

- references;
- immutable snapshots;
- value object decisions;
- domain events;
- domain commands applied by the receiving root.

Aggregates must not:

- hold mutable child entities from another aggregate;
- mutate another aggregate's internal entity;
- expose internal arrays for another aggregate or use case to wire;
- share provider, adapter, or framework types as domain collaboration material.

Example:

```ts
const contextMaterial = contextPackage.materialFor(plan.ref());
const gateDecision = gatePolicy.decide({
  plan: plan.snapshot(),
  material: contextMaterial,
  configuration: configuration.snapshot(),
});

gate.recordDecision(gateDecision);
preparation.applyGate(gate.ref(), gateDecision);
```

The root aggregates keep their own state.
The collaboration passes domain material, not internal entities.

## Implementation Sequence

### Phase 1. Preserve And Inventory

1. Run the current agent-runtime test suite.
2. Identify public imports used outside `features/agent-runtime`.
3. Classify current helpers:
   - aggregate behavior;
   - policy judgment;
   - domain service coordination;
   - projection/read-model mapping;
   - adapter/framework concern;
   - compatibility wrapper.
4. Do not move code until classification is clear.

### Phase 2. Add Domain Value Objects Around Primitive Decisions

Start with small behavior-preserving slices.

Good candidates:

- readiness decisions;
- material clearance results;
- dynamic workflow planning choices;
- capability coverage decisions;
- handoff evidence outcomes;
- quality and improvement eligibility decisions.

For each slice:

1. add a domain-named value object;
2. keep the existing primitive wrapper;
3. update application code to use the value object;
4. add focused tests;
5. run typecheck and tests.

### Phase 3. Move Repeated Judgment Into Policies

When a decision is re-derived in more than one use case, move the judgment into a policy.

The policy should return a decision value object.
The policy should not create aggregate roots or mutate state.

### Phase 4. Extract Domain Services For Cross-Aggregate Coordination

When a use case combines multiple snapshots or decision objects, introduce a domain service.

The domain service should return either:

- a decision/result value object;
- aggregate create input;
- a command object that the aggregate root can apply.

### Phase 5. Introduce Or Strengthen Aggregate Roots

When application code is still coordinating entity internals, move that collaboration behind the aggregate root.

Use the current root if the lifecycle is already clear.
Introduce a new root only when the collaboration itself must be stored, inspected, retried, or observed.

Stop before implementation if a new root changes bounded-context ownership.

### Phase 6. Add Factories Only For Root Creation

After roots are stable, add or refine factories for aggregate creation and rehydration.

Composition may select concrete helper factories, policies, and services.
The domain factory still returns only the aggregate root.

### Phase 7. Thin Application Use Cases

After the domain behavior exists:

- remove repeated conditionals;
- replace primitive status branching with domain decisions;
- keep provider-specific projection in adapters or application mapping;
- keep use-case flow as load, call domain collaboration, persist, return.

### Phase 8. Governance And Fitness

Add checks only after the target pattern exists in code.

Candidate checks:

- factories do not return non-root decisions;
- domain aggregate roots do not expose mutable arrays;
- application code does not import adapter concrete SDK types;
- cross-feature imports use root public facades;
- domain folders export aggregate root, factory, domain service, value objects, and events through their own `index.ts`;
- forbidden `else` can be linted only where the team agrees it is not too noisy.

## Stop Conditions

Stop and explain before continuing when:

- a current public contract must change;
- a bounded context root must be renamed or merged;
- an aggregate needs to own state currently owned by another module;
- `conversation` or `chat-gateway` behavior would need to move into `agent-runtime`;
- an SDK or CLI technical mechanism appears to require domain-level provider knowledge;
- tests require changing expected behavior rather than adapting to equivalent domain expression.

## Validation

After each implementation slice, run:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

When a slice touches integration boundaries, also run the relevant e2e or chat-gateway tests before continuing.

## First Safe Refactor Targets

Start from behavior-preserving domain read objects and policies, not from large directory moves.

Recommended first targets:

1. primitive readiness or clearance decisions still returned directly from roots;
2. repeated dynamic workflow or collaboration judgments in application use cases;
3. context or handoff evidence decisions that are currently plain booleans or status strings;
4. quality or improvement target resolution that leaks arrays or primitive flags;
5. application helper classes that are really policies or domain services.

Directory restructuring should come after these behavior slices make the intended model visible in code.
