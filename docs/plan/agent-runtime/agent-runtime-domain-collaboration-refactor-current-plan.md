# Agent Runtime Domain Collaboration Refactor Current Plan

## Purpose

This document is the current working plan for refactoring `features/agent-runtime`.

It connects the responsibility boundary, bounded-context model, collaboration interface draft, and the `domain-collaboration-refactor` skill into an implementation path that can be followed without changing current feature behavior.

Use this plan before starting code changes in `features/agent-runtime`.

## Source Material

This plan depends on:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-collaboration-refactor-work-plan.md](./agent-runtime-domain-collaboration-refactor-work-plan.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [agent-runtime-domain-collaboration-refactor-execution-checklist.md](./agent-runtime-domain-collaboration-refactor-execution-checklist.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The plan follows the same extraction sequence:

1. Confirm the module responsibility boundary.
2. List external runtime capabilities as use cases.
3. Derive reusable collaboration domains.
4. Identify aggregate roots, entities, value objects, policies, domain services, factories, and events.
5. Compose bounded contexts around collaboration pressure.
6. Expose collaboration through root aggregate methods.
7. Keep application use cases thin.
8. Validate behavior and architecture boundaries after every slice.

## Current Refactor Objective

Refactor `features/agent-runtime` so that existing runtime behavior remains available while procedural application logic is gradually moved into reusable domain collaboration.

The module should continue to provide:

- runtime preparation;
- agent definition and capability interpretation;
- context package and handoff material handling;
- execution configuration;
- execution readiness and governance;
- dynamic agent collaboration planning;
- provider-neutral execution lifecycle;
- observation, quality, and improvement loops.

The module must not take ownership of:

- conversation intent classification;
- websocket delivery;
- workspace approval UI publication;
- chat service orchestration state;
- concrete SDK, CLI, MCP, filesystem, storage, provider, or NestJS behavior inside domain code;
- imports from `features/conversation` or `apps/services/chat-gateway` internals.

## Compatibility Boundary

Current public behavior must be preserved through:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

If a required change cannot preserve these public contracts, stop implementation and write a model-change proposal before continuing.

Compatibility wrappers are allowed.
For example, an existing boolean method may remain as a wrapper around a domain-named value object until all internal callers migrate.

## Target Bounded Contexts

The current bounded-context targets are:

| Bounded context | Root aggregate | Participating aggregates | Collaboration offered |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, attach runtime material, apply governance, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, revise, and continue runtime material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Align agent capability, tools, skills, MCP, hooks, sandbox, output contract, and provider-neutral projection. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion-agent, multi-agent, checkpoint, review, and handoff work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Express approval, review, revision, consensus, quality, and execution-blocking decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Track provider-neutral execution lifecycle, validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence trails, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate quality signals, harness metrics, regressions, findings, and heatmap state. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, and roll back runtime improvements. |

These targets do not require immediate directory moves.
They describe ownership boundaries for future code changes.

## Domain Modeling Rules

### Aggregate Root

An aggregate root owns lifecycle transitions and invariants.

Rules:

- fields are private;
- owned entities are mutated only through the root;
- mutating public methods return `void`;
- non-mutating public methods return domain-named value objects, snapshots, refs, or decision objects;
- reusable read decisions should not be exposed only as primitive booleans;
- compatibility booleans may remain as wrappers around richer domain reads;
- private invariant methods should use intention-revealing domain language;
- low-level collection checks should be hidden behind private methods such as `has...`, `find...`, or `already...`;
- cross-aggregate relationships use refs, snapshots, value objects, domain events, or domain service results.

### Entity

An entity belongs to exactly one aggregate.

It should provide focused role behavior to the aggregate root.
Application use cases should not coordinate entity behavior directly.

### Value Object

A value object is immutable and carries domain meaning.

Use value objects for:

- reusable decisions;
- references;
- immutable descriptors;
- budget, coverage, score, severity, confidence, contract, boundary, and effect concepts;
- policy inputs and outputs;
- module-internal collaboration material.

Use snapshots for persistence, read-model projection, cross-module output, or adapter boundaries.

### Policy

A policy judges and does not mutate state.

It should return a domain decision value object that explains:

- the decision;
- reasons;
- evidence;
- expected next action when relevant.

### Domain Service

A domain service coordinates multiple aggregate snapshots, refs, value objects, or policy decisions when the behavior does not belong naturally to one aggregate.

It may return:

- a value object;
- an aggregate create input;
- a domain command object that a root can apply.

It must not mutate aggregate internals directly.

### Factory

A factory creates or rehydrates aggregate roots only.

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

Judgment belongs to policies or domain services.
Factories may receive lower-level helper factories for polymorphic owned objects, but their own public contract should still return the aggregate root.

## Use-Case Flow Rule

Application use cases should read as a sequence of domain decisions and root transitions.

Prefer guard clauses over `else` branches.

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

## Implementation Workflow

Every code slice should follow this loop:

1. Select one procedural decision, primitive read, or scattered collaboration.
2. Classify it as aggregate behavior, entity behavior, value object, policy, domain service, factory, adapter projection, or application projection.
3. Introduce the smallest domain concept that names the behavior.
4. Keep compatibility wrappers when existing callers depend on the old method.
5. Move the nearest application code to the richer domain object only when behavior is preserved.
6. Add focused tests.
7. Run `agent-runtime` typecheck and tests.
8. Record the slice in the related implementation notes or checklist.

## Behavior-Preserving Refactor Strategy

The first implementation pass should not redesign public use cases.
It should improve the internal domain collaboration model while preserving the existing observable behavior.

Use this strategy for each slice:

1. Start from an existing use-case path, not from a desired folder structure.
2. Identify the application-level decision that is currently procedural.
3. Name the domain question that the code is really asking.
4. Decide whether the answer belongs to an aggregate root, entity, value object, policy, domain service, or adapter projection.
5. Add the smallest domain object that can carry that meaning.
6. Keep old public methods or output shapes as compatibility wrappers.
7. Update only the nearest consumer first.
8. Add a focused domain or use-case test that proves old behavior still works.

Do not move files only to make the directory tree look closer to the bounded-context model.
Structure changes should come after the domain collaboration has become clear in code.

## First Refactor Pass

Begin with low-risk slices that reduce procedural application logic without changing public contracts.

### 1. Runtime Preparation Reads

Target symptoms:

- application code inspects runtime preparation snapshots directly;
- readiness, clearance, or material decisions are reconstructed outside the root;
- primitive booleans or arrays are reused as if they were domain concepts.

Expected direction:

- add root read methods that return domain-named value objects;
- keep existing snapshot output for persistence, projection, and compatibility;
- let application code ask `RuntimePreparation` for the domain answer instead of rebuilding it.

### 2. Runtime Collaboration Projection

Target symptoms:

- dynamic workflow planning reconstructs collaboration nodes, rejected options, or companion workflow shape from raw snapshots;
- application code knows too much about collaboration internals.

Expected direction:

- move reusable collaboration read behavior behind `Collaboration`;
- return value objects such as workflow node collections, rejected options, and coverage descriptions;
- let projection code translate those value objects into public read models only at the edge.

### 3. Runtime Capability Coverage

Target symptoms:

- capability matching and coverage decisions live in application helpers;
- matching logic depends on string aliases or procedural scoring outside the domain.

Expected direction:

- express coverage as a runtime collaboration or capability domain service;
- return domain value objects describing covered, missing, and partial capability evidence;
- keep composition responsible for selecting concrete implementation variants.

### 4. Runtime Governance Decisions

Target symptoms:

- gate, clearance, confidence, or quality decisions are interpreted from raw snapshots;
- application code reads requirement summaries or finding arrays to decide the next action.

Expected direction:

- let `Gate`, `Clearance`, or `Assessment` answer domain questions through value objects;
- policies return decision value objects and never mutate;
- use cases apply decisions to aggregate roots through explicit transition methods.

### 5. Runtime Improvement Lifecycle

Target symptoms:

- proposal lookup, apply, reject, rollback, or observation decisions are scattered across use cases;
- quality profile internals are searched directly in application code;
- improvement state transitions are not owned by a root aggregate.

Expected direction:

- keep `Proposal` as the initial root for improvement lifecycle unless current behavior proves that another root owns the invariant better;
- expose proposal selection and lifecycle decisions through root methods or domain services;
- use guard clauses instead of `else` when applying success/failure transitions.

## Model-Change Pause Rule

Stop implementation and explain the required model change before continuing if a slice reveals that:

- a bounded-context root is wrong for the invariant being protected;
- an aggregate must mutate another aggregate's internal entity;
- a factory would need to return something other than its aggregate root;
- a public inbound contract, read model, or composition facade must change;
- preserving behavior would require duplicating incompatible domain concepts;
- the intended domain name hides an application workflow term instead of expressing business meaning;
- the change would couple domain code to SDK, CLI, MCP, filesystem, NestJS, websocket, `conversation`, or `chat-gateway` implementation details.

When this happens, write a short model-change proposal before editing code.
The proposal should explain:

- the current model assumption;
- the behavior or invariant that contradicts it;
- the new aggregate root or domain service boundary;
- compatibility impact;
- the migration slice that keeps behavior stable.

## Immediate Work Plan

### Step 1. Baseline

Run:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Existing failures must be recorded separately from refactor failures.

### Step 2. Classify Remaining Application Logic

Inspect these areas first:

```text
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/domain/**/*
```

Classify each candidate before editing it.

### Step 3. Prefer Behavior-Preserving Domain Reads

Start with safe changes:

- primitive booleans that are reused;
- raw arrays returned from domain objects;
- status strings interpreted in application code;
- repeated `filter`, `some`, or `map` logic that has domain meaning;
- helper functions that can become value objects or root read methods.

Pattern:

1. add a domain-named value object;
2. add an aggregate read method returning that object;
3. keep the old method as a wrapper;
4. update one nearby consumer;
5. add tests.

### Step 4. Move Repeated Judgment Into Policies

If the same judgment appears in multiple places, introduce a policy.

Examples:

- context sufficiency;
- handoff evidence readiness;
- capability coverage;
- configuration compatibility;
- gate progress;
- result validation;
- quality threshold;
- improvement eligibility.

### Step 5. Extract Domain Services Only For Cross-Aggregate Coordination

Use domain services when the collaboration needs multiple aggregate snapshots or policy decisions.

Do not create a domain service just to wrap a single method call.

### Step 6. Strengthen Aggregate Roots

Move entity coordination behind aggregate root methods when application logic is still coordinating internal entities.

Examples:

- context reload and finding lifecycle;
- handoff continuation and revision lifecycle;
- capability provisioning and configuration alignment;
- collaboration steps and checkpoints;
- run attempts and provider-neutral lifecycle;
- assessment findings and improvement proposals.

### Step 7. Move Structure After Behavior Stabilizes

Only after the collaboration shape is stable:

- move files into clearer bounded-context directories;
- update `domain/<concept>/index.ts` exports;
- add or update architecture fitness checks.

## Stop Conditions

Stop implementation and explain the required model change if:

- a public inbound or read-model contract must change;
- a factory needs to return a non-root object;
- a policy needs to mutate aggregate state;
- a domain service needs to own aggregate lifecycle state;
- one aggregate needs to store or mutate another aggregate's internal entity;
- a root aggregate becomes a god object;
- domain code needs SDK, CLI, MCP, filesystem, storage, provider, NestJS, websocket, `conversation`, or `chat-gateway` implementation types;
- current behavior cannot be preserved by a compatibility wrapper.

## Validation

Run after each meaningful slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Add focused tests for:

- aggregate invariants;
- value object immutability;
- snapshot cloning;
- compatibility wrappers;
- policy decision meaning;
- domain service coordination;
- public output compatibility.

## Completion Criteria

This plan is complete when:

- application use cases mostly load, delegate, project, and persist;
- bounded-context roots own their lifecycle transitions and invariants;
- policies and domain services carry reusable judgment and coordination;
- factories only create or rehydrate aggregate roots;
- provider and framework details remain outside domain code;
- public inbound and read-model contracts remain compatible;
- tests prove old behavior and new domain behavior;
- future runtime features can be added by extending domain collaboration instead of adding procedural application branching.
