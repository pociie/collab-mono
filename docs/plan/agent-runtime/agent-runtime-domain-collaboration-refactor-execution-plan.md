# Agent Runtime Domain Collaboration Refactor Execution Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` toward richer domain collaboration while preserving the current feature surface.

It turns the modeling work from:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-modeling-refactor-plan.md](./agent-runtime-domain-modeling-refactor-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

into an execution plan that can be followed in small, behavior-preserving slices.

The goal is not to rewrite the module or move directories first.
The goal is to make the existing runtime behavior more explicit through aggregate roots, entities, value objects, policies, domain services, factories, and bounded-context collaboration interfaces.

## Non-Negotiable Constraints

### Preserve Current Behavior

Every refactor slice must keep the current public behavior intact.

Do not remove or change:

- existing application inbound behavior;
- current runtime driver behavior;
- current model, CLI, SDK, MCP, filesystem, or sandbox adapter behavior;
- existing chat-gateway integration behavior;
- current tests unless the test only asserts an implementation detail that has been replaced by an equivalent domain expression.

Compatibility wrappers are allowed when an old method is still used.
For example, a boolean method may remain as a wrapper around a domain-named value object until all consumers migrate.

### Stop Before Model Ownership Changes

Stop and explain before continuing when a change requires:

- changing a public contract;
- moving a responsibility from `chat-gateway` or `conversation` into `agent-runtime`;
- moving an `agent-runtime` responsibility into another feature;
- merging or renaming a bounded context root;
- changing aggregate ownership;
- introducing provider, SDK, CLI, filesystem, NestJS, websocket, or storage knowledge into domain code;
- changing expected behavior rather than preserving it.

### Domain Before Structure

Do not begin with large directory moves.

First make the domain collaboration visible in code:

1. value objects around primitive decisions;
2. policies around repeated judgment;
3. domain services around cross-aggregate coordination;
4. aggregate root methods around state transitions;
5. factories around aggregate root creation and rehydration.

Only after the model stabilizes should files be moved into stricter bounded-context directories.

## Target Bounded Contexts

The responsibility boundary identifies twelve reusable collaboration domains.
For implementation planning, these should be grouped into bounded contexts with one root aggregate entry point.

| Bounded context | Root aggregate | Participating aggregates | Collaboration provided |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether work can become a prepared runtime package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise context and handoff material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Align agent, tool, skill, MCP, hook, sandbox, provider projection, and output contract capability. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, multi-agent, companion, checkpoint, review, and handoff work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Express approval, review, revision, consensus, quality, and execution blocking decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Track provider-neutral lifecycle, validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events into observable evidence. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Judge runtime engineering quality, regression, finding, and metric signals. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline` | Propose, approve, apply, observe, reject, and roll back improvements. |

These roots are planning targets.
If implementation reveals that a root is the wrong owner, stop and propose the model change before coding that slice.

## Aggregate Collaboration Rules

### Aggregate Root

An aggregate root owns state transitions and invariants for its bounded context.

It may:

- accept value objects, refs, snapshots, or domain commands from related aggregates;
- apply policy or domain-service decisions through domain methods;
- coordinate internal entities by role-specific messages;
- emit domain events for transitions that matter outside the aggregate;
- expose read methods that return domain-named value objects, snapshots, refs, or decision objects.

It must not:

- expose mutable internal collections;
- return reusable collaboration decisions only as raw booleans;
- mutate another aggregate's internal entity;
- hold another aggregate's entity instance as internal state;
- know SDK, CLI, MCP, filesystem, NestJS, websocket, or storage implementation types.

### Entity

An entity is owned by one aggregate root.

It should provide small role-specific behavior to the root.
The use case should not coordinate entity-to-entity behavior directly.

Examples:

- a context item can answer whether it matches a material reference;
- a finding can answer whether it affects a context item;
- a collaboration step can answer whether it targets a participant;
- an execution attempt can record provider-neutral completion or failure detail.

### Value Object

A value object carries immutable domain meaning.

Use value objects for:

- reusable read decisions;
- references;
- immutable descriptors;
- budget, score, severity, risk, confidence, contract, or capability terms;
- policy inputs and outputs;
- module-internal collaboration material.

Prefer value objects over snapshots when a result is reused inside `agent-runtime`.
Use snapshots for persistence, read models, UI delivery, cross-module output, and adapter boundaries.

### Policy

A policy judges.

Policies must:

- not mutate aggregate state;
- return a decision value object;
- be replaceable when thresholds or runtime presets vary;
- express one domain judgment clearly.

Examples:

- context sufficiency policy;
- handoff evidence policy;
- capability coverage policy;
- sandbox approval policy;
- consensus policy;
- quality gate policy;
- improvement eligibility policy.

### Domain Service

A domain service coordinates multiple aggregate snapshots, refs, policy decisions, or value objects when the behavior does not naturally belong to one aggregate.

It may return:

- a result value object;
- a decision value object;
- an aggregate create input;
- a command object that an aggregate root can apply.

It must not mutate aggregate internals directly.

### Factory

A factory creates or rehydrates aggregate roots only.

Factory contracts should return aggregate roots:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Do not place judgment or execution on factories:

- no `factory.assess(...)`;
- no `factory.review(...)`;
- no `factory.execute(...)`;
- no `factory.policy()`;
- no factory method returning a decision object instead of the aggregate root.

If a decision is needed before creating a root, use a policy or domain service first, then pass create input into the factory.

## Code Pattern Rules

### Side-Effect Methods Return `void`

Methods that mutate aggregate state should return `void`.
They should either complete the transition or throw a domain invariant violation.

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
  this.record(new ContextReloadRequested(this.id, loadRequest));
}
```

### Read Methods Return Domain Objects

Methods that do not mutate state should answer domain questions.
They should return domain-named value objects, snapshots, refs, or decision objects.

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

The boolean method is a compatibility wrapper.
The reusable collaboration object is `RuntimePackageReadiness`.

### Hide Low-Level Collection Checks

Do not leave low-level collection expressions in public aggregate methods.

Prefer:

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

### Prefer Guard Clauses Over `else`

Use cases and domain services should read as a sequence of decisions and transitions.
Do not use `else` when the first branch can return or finish the transition.

Preferred:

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

### Cross-Aggregate Collaboration

Aggregates collaborate through:

- refs;
- snapshots;
- domain-named value objects;
- decision value objects;
- domain events;
- domain commands applied by the receiving root.

Allowed:

```ts
const material = contextPackage.materialFor(plan.ref());
const decision = gatePolicy.decide({
  plan: plan.snapshot(),
  material,
  configuration: configuration.snapshot(),
});

gate.recordDecision(decision);
preparation.applyGate(gate.ref(), decision);
```

Forbidden:

- `preparation.items.push(contextPackage.items[0])`;
- `preparation.mutateContextItem(contextPackage.items[0])`;
- passing SDK, CLI, filesystem, or provider runtime objects into domain methods.

## Refactor Execution Phases

### Phase 0. Baseline And Inventory

Before each implementation cycle:

1. Run the current `agent-runtime` tests.
2. Identify the application use case or domain object being changed.
3. Classify the logic involved:
   - aggregate transition;
   - entity behavior;
   - value object decision;
   - policy judgment;
   - domain service coordination;
   - factory creation;
   - adapter projection;
   - compatibility wrapper.
4. Confirm the change can be behavior-preserving.

### Phase 1. Add Domain Value Objects Around Primitive Decisions

Start with safe slices where behavior already exists but is represented as primitive flags, status strings, arrays, or raw DTOs.

Good candidates:

- execution readiness;
- context sufficiency;
- handoff reuse or revision outcome;
- capability provisioning;
- configuration compatibility;
- dynamic workflow preparation;
- quality assessment;
- improvement eligibility.

Implementation pattern:

1. add a domain-named value object;
2. keep the existing primitive method as wrapper;
3. move application code to use the value object where possible;
4. add focused tests for immutability and decision meaning;
5. run typecheck and tests.

### Phase 2. Move Repeated Judgment Into Policies

When the same judgment is re-derived across use cases, introduce a policy.

The policy should:

- receive immutable input;
- return a decision value object;
- not create aggregate roots;
- not mutate state.

Application code should stop branching on raw flags once the policy decision exists.

### Phase 3. Extract Domain Services For Cross-Aggregate Coordination

When an application use case coordinates multiple aggregate snapshots, introduce a domain service.

The domain service should express the collaboration in domain language.

Example targets:

- preparation material readiness;
- capability and configuration alignment;
- handoff evidence repair request;
- collaboration need assessment;
- execution result interpretation;
- quality-to-improvement proposal material.

### Phase 4. Strengthen Aggregate Roots

When application code still coordinates internal entity behavior, move that collaboration behind the aggregate root.

The root should expose methods that match domain collaboration:

- `includeMaterial(...)`;
- `requestReload(...)`;
- `acceptGateDecision(...)`;
- `prepareCompanionTurn(...)`;
- `recordProviderEvent(...)`;
- `markAssessmentFinding(...)`;
- `applyProposal(...)`;

The exact names should be refined per bounded context.
Avoid names that describe generic plumbing rather than the domain.

### Phase 5. Add Or Refine Factories

Only after the root behavior is clear, introduce or refine factories.

Factory scope:

- create aggregate root from create input;
- rehydrate aggregate root from snapshot;
- receive helper factories for polymorphic entities or value objects when necessary.

Factory non-scope:

- no policy judgment;
- no domain service coordination;
- no adapter execution;
- no use-case orchestration.

### Phase 6. Thin Application Use Cases

After domain collaboration exists:

- replace raw status branching with domain decisions;
- remove duplicated helper logic;
- keep use cases as load, call domain collaboration, persist, return;
- keep driver, SDK, CLI, filesystem, MCP, and provider projection outside the domain;
- keep cross-feature orchestration in `chat-gateway`.

### Phase 7. Governance And Directory Alignment

Only after the model is stable:

- align directories around bounded contexts and aggregate roots;
- expose each domain concept through its local `index.ts`;
- keep module public exports limited to agreed public facades;
- add import-boundary and factory-governance fitness checks where practical.

## First Implementation Slices

The first slices should be small enough to preserve behavior and validate the modeling rules.

### Slice 1. Runtime Preparation Readiness

Goal:

- find remaining primitive readiness or clearance decisions;
- wrap them in domain-named value objects;
- keep current wrappers;
- update nearby application code to consume the value object.

Expected result:

- readiness can explain why execution can proceed or pause without exposing raw flags.

### Slice 2. Runtime Material Review

Goal:

- inspect `context-package` and `handoff` for public methods exposing primitive decisions or mutable material;
- add value objects for reload, reuse, revision, and sufficiency outcomes;
- ensure snapshots are cloned at boundaries.

Expected result:

- material reuse and handoff continuation can be reused by preparation, collaboration, governance, and quality without re-deriving meaning.

### Slice 3. Runtime Capability And Configuration

Goal:

- inspect `tooling` and `execution-configuration`;
- ensure capability manifest and configuration compatibility are expressed as domain decisions;
- prevent adapter/provider details from entering domain objects;
- harden input and snapshot ownership.

Expected result:

- capability and configuration can be used by runtime preparation, collaboration, and execution without exposing implementation-specific details.

### Slice 4. Runtime Governance

Goal:

- inspect gate, confidence, consensus, approval, and quality gate logic;
- move repeated threshold judgment into policies;
- express gate outcomes as decision value objects;
- keep human/UI publication in `chat-gateway`.

Expected result:

- approval, review, revision, and blocking are domain decisions, not application-layer flag combinations.

### Slice 5. Runtime Collaboration

Goal:

- inspect dynamic workflow and companion preparation use cases;
- identify application logic that decides single-agent vs multi-agent collaboration;
- move repeated collaboration judgment into domain services or policies;
- keep aggregate roots responsible for workflow shape and handoff references.

Expected result:

- multi-agent planning is evidence-based and reusable, not keyword-driven or use-case-specific.

### Slice 6. Runtime Execution And Observation

Goal:

- inspect run lifecycle and trace normalization;
- keep provider-specific event conversion in adapters/application mapping;
- let domain objects represent provider-neutral lifecycle and timeline evidence.

Expected result:

- OpenAI Agents SDK, Strands SDK, and CLI execution can remain behind common driver contracts while domain state stays provider-neutral.

### Slice 7. Runtime Quality And Improvement

Goal:

- inspect harness quality, heatmap, assessment, and improvement proposal lifecycle;
- keep `Proposal` as the improvement root unless current code proves application lifecycle must be root;
- express apply, observe, reject, and rollback as root transitions.

Expected result:

- improvement is modeled as a lifecycle, not as scattered helper functions or post-processing DTOs.

## Validation Plan

After every slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

When a slice changes integration contracts or public exports, also run the relevant chat-gateway or e2e tests before continuing.

Add focused tests for:

- aggregate invariants;
- value object immutability;
- snapshot cloning;
- policy decision meaning;
- compatibility wrappers;
- use-case behavior preservation.

## Review Checklist

Before considering a slice complete, answer:

- Does the application use case still make a business decision that should belong to a policy, domain service, or aggregate root?
- Does a public aggregate method expose a primitive decision that is reused elsewhere?
- Does a mutating method return something other than `void`?
- Does any aggregate expose mutable internal arrays or entities?
- Does any aggregate mutate another aggregate's entity?
- Does a factory return anything other than its aggregate root?
- Does domain code know SDK, CLI, MCP, filesystem, NestJS, websocket, or storage types?
- Is an `else` block hiding a guard-clause flow?
- Did tests prove behavior is preserved?

## Expected End State

The final module should still provide the same runtime capabilities, but the code should read differently:

- bounded contexts expose root aggregate collaboration methods;
- entities participate through role-specific messages;
- value objects carry reusable decisions;
- policies judge;
- domain services coordinate cross-aggregate material;
- factories create or rehydrate roots;
- application use cases orchestrate without owning business meaning;
- adapters and composition own technical implementation choices.

The refactor is complete only when current behavior remains intact and future runtime features can be added by extending domain collaboration instead of adding more procedural application branching.
