# Agent Runtime Domain Collaboration Refactor Work Plan

## Purpose

This document turns the current `agent-runtime` domain collaboration design into a concrete refactoring work plan.

Use this plan together with:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [agent-runtime-domain-collaboration-implementation-plan.md](./agent-runtime-domain-collaboration-implementation-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to preserve current behavior while moving procedural application orchestration into reusable domain collaborations.

If a required change cannot be made without changing the current domain model, public inbound contract, or bounded context ownership, stop implementation and write a model-change explanation before continuing.

## Refactor Intent

`features/agent-runtime` should provide runtime capabilities for AI agent execution.

It should own:

- runtime work preparation;
- agent capability interpretation;
- context package and handoff material;
- execution configuration;
- execution readiness;
- agent collaboration planning;
- decision gates;
- provider-neutral runtime execution lifecycle;
- observation, quality, and improvement loops.

It should not own:

- conversation intent classification;
- chat websocket publication;
- workspace approval UI;
- chat service orchestration;
- concrete OpenAI, Strands, CLI, MCP, filesystem, storage, or NestJS concerns inside the domain layer;
- imports from `conversation` or `chat-gateway` internals.

## Target Design Shape

Application use cases should become thin coordinators.

They may:

- load inputs through inbound ports or repositories;
- call domain services, policies, and aggregate roots;
- ask factories to create or rehydrate aggregate roots;
- project domain state into public read models;
- call outbound ports or adapters.

They should not:

- own business invariants;
- decide context sufficiency, readiness, quality, confidence, approval, or collaboration need through inline branching;
- instantiate concrete policies or domain services directly;
- mutate entities that belong to an aggregate root;
- pass SDK, CLI, MCP, filesystem, storage, provider, or framework objects into domain code.

## Bounded Context Targets

The current design identifies these bounded-context candidates.

| Bounded context | Root aggregate | Participating aggregates | Refactor purpose |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Prepare executable runtime material without turning the use case into procedural orchestration. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Handle context loading, reuse, gaps, reloads, and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Represent safe tools, skills, MCP, hooks, sandbox, approval, output contract, and provider-neutral projection. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Express single-agent, companion, and multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle and result meaning. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, explanations, and evidence trails. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate context engineering, tool use, handoff, dynamic workflow, output contract, and harness quality. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

These contexts are design targets, not a command to move files mechanically.
Move behavior only when ownership, invariants, and public compatibility are clear.

## Aggregate And Collaboration Rules

### Aggregate Root

An aggregate root is the only object external code may use to mutate the aggregate.

Rules:

- fields are private;
- entities are owned by the root;
- public mutating methods return `void`;
- query methods return domain-named value objects, snapshots, refs, or decision objects;
- reusable aggregate read decisions are modeled as value objects instead of raw booleans;
- boolean read methods may remain only as compatibility wrappers around the value object read method;
- root methods use business language;
- root methods protect invariants through private intention-revealing methods;
- root methods may inspect another aggregate only through public behavior, refs, snapshots, or value objects.

Avoid low-level checks in public methods.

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
  throw new Error('...');
}
```

### Entity

An entity inside an aggregate may have identity and focused behavior, but it should not be directly mutated by application use cases.

Entity responsibilities should be small and role-oriented:

- `ContextItem.matches(ref)`;
- `ContextFinding.affects(itemRef)`;
- `Step.matches(stepRef)`;
- `Participant.canServe(role)`;
- `Application.observe(effect)`.

### Value Object

A value object should be immutable and express a domain meaning.

Examples:

- `Goal`;
- `Authority`;
- `Budget`;
- `Coverage`;
- `Boundary`;
- `Contract`;
- `Decision`;
- `Signal`;
- `Failure`;
- `Metric`;
- `Effect`.

Use polymorphism for value objects only when behavior truly varies, such as output contracts, capability grants, evidence kinds, decision kinds, or runtime results.

### Policy

A policy judges.
It does not mutate aggregate state.

Policies should return decision value objects.

Examples:

- context sufficiency policy;
- capability coverage policy;
- configuration compatibility policy;
- readiness priority policy;
- gate decision policy;
- result validation policy;
- quality threshold policy;
- improvement eligibility policy.

### Domain Service

A domain service coordinates multiple aggregate snapshots, policy decisions, or value objects.

It should return:

- a value object;
- an aggregate create input;
- a domain command object that a root aggregate can apply.

It should not own lifecycle state.

### Factory

A factory creates or rehydrates an aggregate root.

Allowed:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Not allowed:

```ts
export interface ConfigurationFactory {
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
  policy(): ConfigurationPolicy;
}
```

Judgment belongs to policies and domain services.
Factory return values should be aggregate roots.

## Cross-Aggregate Dependency Rules

Allowed:

- root-to-root public behavior inspection;
- refs;
- snapshots;
- immutable value objects;
- domain events;
- domain service results;
- aggregate create input.

Forbidden:

- storing another aggregate's entity;
- mutating another aggregate's internal entity;
- exposing mutable collections;
- importing application DTOs into domain roots as primary state;
- importing SDK, CLI, MCP, filesystem, storage, provider, or framework types into domain;
- using factories as policy or domain service shortcuts.

## Use-Case Flow Rules

Use cases should read as a sequence of domain decisions and root transitions.

Prefer guard clauses.
Do not use `else` when the first branch can terminate through `return`, `throw`, or a terminal transition.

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

Avoid:

```ts
if (validation.accepted()) {
  run.complete(validation.result());
} else {
  run.fail(failureInterpretation.interpret(validation.failure()));
}
```

## Refactor Sequence

### Phase 0. Baseline Lock

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Record existing failures separately from refactor failures.
- Capture current public surfaces:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
  - `features/agent-runtime/application/ports/inbound/*`

Exit criteria:

- baseline is known;
- public compatibility boundaries are known;
- no code movement starts from an unknown test state.

### Phase 1. Classify Application Logic

Classify existing helpers before moving behavior.

Review:

- `application/use-cases/prepare-runtime-execution-use-case.ts`;
- `application/runtime-preparation-lifecycle.ts`;
- `application/chat-runtime-assembly.ts`;
- `application/runtime-tool-projection.ts`;
- `application/runtime-capability-load-planning.ts`;
- `application/context-load-planning.ts`;
- `application/dynamic-workflow-evidence-compiler.ts`;
- `application/runtime-task-profile-deriver.ts`;
- `application/tool-runtime/*`;
- `application/model-execution/*`.

Classification table:

| Current behavior | Target |
|---|---|
| owns lifecycle transition or invariant | aggregate root method |
| judges sufficiency, compatibility, permission, trust, quality, or eligibility | policy |
| coordinates several aggregate snapshots or policy results | domain service |
| creates or rehydrates a root | factory |
| adapts inbound DTOs into domain input | application collaborator |
| converts domain state into public output | application projector or read model |
| touches SDK, CLI, MCP, filesystem, provider, storage, or framework details | adapter or composition |

Exit criteria:

- every reviewed helper has a target classification;
- ambiguous helpers are marked as model-review candidates;
- no ambiguous helper is moved before its model role is clear.

### Phase 2. Strengthen Runtime Preparation First

Start with `RuntimePreparation` because it can sit behind the existing `PrepareRuntimeExecution` flow without changing public output.

Tasks:

- make `RuntimePreparation` the lifecycle owner for preparation state;
- store participating aggregate refs instead of nested mutable objects;
- keep output projection in application;
- keep existing `RuntimeExecutionPreparation` output shape unchanged;
- add tests for readiness, missing material, blocked clearance, and snapshot immutability.

Exit criteria:

- `PrepareRuntimeExecution` still returns the same public shape;
- preparation lifecycle rules are no longer inline application branching;
- existing tests pass.

### Phase 3. Separate Runtime Material

Tasks:

- keep context and handoff material outside `RuntimePreparation` internals;
- strengthen `ContextPackage` behavior for findings, gaps, reload requests, and budget;
- strengthen `HandoffPackage` behavior for continuation, evidence gaps, reload plans, and revision requests;
- use refs, snapshots, and value objects between context and handoff;
- keep artifact readers, filesystem, retrieval, and session recall outside domain.

Exit criteria:

- context and handoff decisions are expressed as domain behavior;
- reload-oriented continuation can be represented without prompt-summary repair logic;
- application code no longer owns context/handoff invariants.

### Phase 4. Separate Runtime Capability

Tasks:

- keep `Configuration` focused on safe execution configuration;
- keep `CapabilityManifest` focused on what agents and runtime capabilities can offer;
- move compatibility decisions into policy or domain service;
- keep SDK/CLI projection provider-neutral in domain and concrete in adapters/composition.

Exit criteria:

- tool, skill, MCP, hook, sandbox, approval, output contract, and provider projection constraints are represented as domain concepts;
- provider implementation details are not in domain;
- factories still only create roots.

### Phase 5. Move Collaboration Need Into Domain

Tasks:

- represent single-agent, companion, and multi-agent cooperation through `Collaboration`;
- move evidence-based collaboration need away from keyword or string-trigger decisions;
- use `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, and `Gate` snapshots as inputs to collaboration planning services;
- let the `Collaboration` root own participants, steps, links, and checkpoints.

Exit criteria:

- dynamic workflow planning reads as domain collaboration;
- participants and steps are not directly wired by application use cases;
- collaboration output remains compatible with existing public runtime preparation outputs.

### Phase 6. Move Governance Decisions Into Gate And Clearance

Tasks:

- make `Gate` represent decision signals and final decision state;
- make `Clearance` represent whether the runtime may proceed or must pause/request/block;
- keep confidence, consensus, quality, approval, revision, and negotiation judgment in policies or domain services;
- avoid turning `Gate` into a god object.

Exit criteria:

- application no longer manually combines confidence/context/approval/review branches;
- decision evidence can be observed and explained;
- gate and clearance transitions are testable.

### Phase 7. Normalize Runtime Execution

Tasks:

- keep `Run` provider-neutral;
- keep SDK/CLI drivers in adapters;
- move result acceptance, contract violation, failure meaning, retry eligibility, and completion lifecycle into `Run`, policy, or domain service;
- preserve current runtime driver contracts.

Exit criteria:

- provider events are normalized before entering domain concepts;
- run lifecycle is represented by aggregate behavior;
- concrete driver details remain adapter concerns.

### Phase 8. Strengthen Observation, Quality, And Improvement

Tasks:

- use `Timeline` for normalized events and evidence trails;
- use `Assessment` for quality findings, metrics, heatmaps, and regression;
- use `Proposal` as the improvement aggregate root;
- keep proposal review, apply, observe, reject, and rollback as proposal lifecycle behavior;
- keep concrete file changes, storage, and external tools outside domain.

Exit criteria:

- quality and improvement flows are reusable across harness, observer, and runtime feedback;
- improvement decisions are not buried inside application use cases;
- proposal lifecycle is testable through aggregate methods.

## Public Contract Preservation

Do not change public contracts unless a model-change pause is explicitly accepted.

Compatibility surfaces:

- `features/agent-runtime/inbound.ts`;
- `features/agent-runtime/read-model.ts`;
- `features/agent-runtime/composition/index.ts`;
- `features/agent-runtime/application/ports/inbound/*`;
- existing test fixtures and e2e contracts that consume runtime preparation, dynamic workflow, handoff, or quality output.

When internal domain objects are introduced, project them back into current public output types.

## Composition And DIP

Composition may choose concrete implementations.

Domain and application contracts should depend on upper-level concepts:

- root factories;
- policies;
- domain services;
- outbound ports;
- projectors.

Composition should wire:

- concrete factories;
- concrete policies;
- concrete domain services;
- adapters;
- provider-specific drivers;
- option-selected behavior.

Application use cases should receive collaborators through factory functions or DI.
They should not instantiate replaceable implementations directly.

## Governance To Add Or Maintain

Architecture fitness checks should eventually verify:

- external modules import `agent-runtime` only through public facade files;
- `agent-runtime/domain/**` does not import adapters, SDKs, CLI, MCP, filesystem, storage, websocket, NestJS, `conversation`, or `chat-gateway`;
- factories return aggregate roots;
- policies do not mutate aggregate roots;
- application use cases do not directly instantiate concrete domain services or policies;
- aggregate folders export their root, factory contract, domain service contracts, value objects, and domain events through `domain/<concept>/index.ts`;
- entities are not imported from outside their aggregate boundary unless intentionally exposed as immutable snapshots or refs.

Manual review should verify:

- each new object has a clear role and responsibility;
- polymorphism is introduced only for behavior variation;
- bounded context roots expose collaboration methods, not data setters;
- no context becomes a god aggregate.

## Verification

Run at minimum after each meaningful slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Add focused tests for:

- aggregate invariants;
- factory return type behavior;
- policy decisions;
- domain service coordination;
- public output compatibility;
- provider-neutral execution behavior;
- context/handoff reload and revision states;
- quality and improvement lifecycle transitions.

## First Safe Implementation Slices

1. Re-run baseline tests.
2. Classify the remaining application helpers.
3. Strengthen or introduce missing tests around `PrepareRuntimeExecution`.
4. Move only preparation lifecycle state into `RuntimePreparation`.
5. Keep public output projection unchanged.
6. Repeat the pattern for material, capability, collaboration, governance, execution, observation, quality, and improvement.

Each slice should be small enough to preserve behavior and make rollback unnecessary.

## Completion Criteria

This refactor plan is complete when:

- application use cases mostly load, delegate, project, and persist;
- bounded-context roots own their lifecycle transitions and invariants;
- policies and domain services carry judgment and cross-aggregate coordination;
- factories only create or rehydrate aggregate roots;
- provider and framework details are outside domain code;
- public inbound and read-model contracts remain compatible;
- tests cover new aggregate behavior and old public behavior;
- future contributors can extend runtime behavior by adding domain collaboration rather than procedural application branching.
