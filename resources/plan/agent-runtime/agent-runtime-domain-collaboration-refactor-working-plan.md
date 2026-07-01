# Agent Runtime Domain Collaboration Refactor Working Plan

## Purpose

This document is the working plan for refactoring `features/agent-runtime` while preserving current runtime behavior.

It applies the modeling direction from:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to move procedural application logic into rich domain collaborations without breaking the existing public contracts used by `chat-gateway`, tests, SDK drivers, CLI drivers, or runtime quality observers.

## Refactor Position

`agent-runtime` should remain the runtime domain for AI agent execution.

It should not become:

- a conversation intent router;
- a chat websocket service;
- a workspace approval UI owner;
- a NestJS orchestration module;
- an SDK-specific execution implementation;
- a storage, filesystem, or MCP infrastructure module.

The module should expose runtime capabilities through inbound/application contracts while the domain layer owns runtime collaboration language, invariants, policies, and state transitions.

## Non-Negotiable Rules

### Behavior Preservation

Every refactor slice must preserve currently supported behavior.

Allowed:

- add domain value objects;
- add aggregate root methods;
- add compatibility wrappers;
- move conditional logic from use-cases into policies or domain services;
- move state transitions into aggregate roots;
- replace primitive reusable read decisions with domain-named value objects.

Not allowed without stopping and explaining the model change first:

- changing public inbound port contracts;
- changing externally consumed snapshots or read models;
- changing SDK/CLI driver behavior;
- changing `chat-gateway` orchestration expectations;
- removing compatibility wrappers before all consumers are migrated;
- merging or splitting aggregate roots in a way that changes ownership semantics.

### Aggregate Root Access

Each bounded context exposes collaboration through one root aggregate.

External code inside the module may use the root aggregate, references, snapshots, value objects, decisions, or domain events.
It must not mutate another aggregate's internal entities.

### Factory Scope

Factories create or rehydrate aggregate roots only.

They may receive lower-level creation helpers for polymorphic value objects or entities, but they must not become domain services, policies, adapter registries, or orchestration shortcuts.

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
  assessToolPolicy(input: ToolPolicyInput): ToolPolicyDecision;
  selectDriver(input: DriverSelectionInput): RuntimeDriver;
}
```

Judgment belongs to policies or domain services.
Runtime implementation selection belongs to composition or adapters.

### Policy Scope

Policies judge and return decision value objects.
Policies do not mutate aggregate state.

Preferred:

```ts
const decision = gatePolicy.judge({
  signals: gate.signals(),
  requirements: gate.requirements(),
});

if (!decision.permitsProgress()) {
  gate.block(decision);
  return gate;
}

gate.pass(decision);
return gate;
```

### Domain Service Scope

Domain services coordinate multiple aggregate snapshots, references, policy results, or value objects.

They may produce:

- value objects;
- decision objects;
- aggregate create input;
- domain command objects that an aggregate root can apply.

They must not mutate aggregate internals directly.

### Aggregate Method Return Rule

Aggregate methods with side effects return `void`.

Aggregate methods without side effects return one of:

- domain-named value object;
- snapshot;
- reference;
- decision object.

Reusable read decisions should not be represented only as raw booleans.
Compatibility booleans may remain as wrappers around domain value objects.

Preferred:

```ts
const readiness = preparation.packageReadiness();

if (!readiness.canPreparePackage()) {
  return readiness.toInterruption();
}
```

Compatibility wrapper:

```ts
canPrepareRuntimePackage(): boolean {
  return this.packageReadiness().canPreparePackage();
}
```

### Control Flow Rule

Use guard clauses instead of `else` branches when the alternative path can return after a domain transition.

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

### Invariant Expression Rule

Do not leave low-level collection checks inside public aggregate methods.
Move them into intention-revealing private methods.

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
  throw new Error('Reload request targets unknown context item.');
}
```

## Target Bounded Contexts

The refactor should use the bounded context candidates identified in the responsibility boundary document.
The target is not to create unnecessary layers.
The target is to make collaboration boundaries explicit.

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, attach execution material, apply gate and clearance evidence, decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, reload, or request revision for context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, or multi-agent cooperation with steps, checkpoints, handoff edges, and review points. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approve, review, revise, negotiate, or block based on decision signals. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Execute a prepared runtime request, validate output, represent failure, and drive retry state. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, evidence trails, explanations, and traceable decisions. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime quality, regression, harness metrics, heatmap, and findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

## Refactor Phases

### Phase 0. Baseline And Safety Net

Before changing a slice:

1. Identify the current public contract touched by the slice.
2. Identify current tests that lock the behavior.
3. Add a targeted behavior test if the behavior is not already covered.
4. Record whether the slice is pure internal refactor or a model change candidate.

Required verification after each slice:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- <targeted-suite>
npm --prefix features/agent-runtime test
```

### Phase 1. Public Boundary Stabilization

Clarify what `agent-runtime` exposes to external consumers.

Actions:

- keep external consumers on module public surfaces;
- avoid direct imports from internal domain entities when a facade or inbound contract exists;
- keep SDK, CLI, filesystem, MCP, and storage details out of domain objects;
- keep `conversation` and `agent-runtime` independent;
- let `chat-gateway` orchestrate across feature modules.

Expected result:

- consumers use inbound/application contracts and read models;
- domain internals can be refactored without forcing cross-module rewrites.

### Phase 2. Aggregate Root Read Model Hardening

For each aggregate root, find public read methods that return raw primitives or arrays used by other collaborators.

Refactor them into domain-named value objects while preserving compatibility wrappers.

Examples:

- `Configuration.capabilityAccess()` returns a value object for grants, approvals, and blocked capabilities.
- `Gate.requirements()` returns a value object for requirement inspection instead of exposing raw requirement entities.
- `RuntimePreparation.materialPresence(...)` returns a domain value object for material readiness.
- `Collaboration.workflowComposition()` returns a value object for multi-agent need, primary step, and preparation blockers.

Rules:

- raw `snapshot()` remains for persistence/projection compatibility;
- reusable module-internal reads become value objects;
- boolean compatibility methods delegate to value objects.

### Phase 3. Aggregate State Transition Hardening

For each aggregate root, move state-changing business rules into methods on the root.

Actions:

- make mutating methods return `void`;
- move collection checks into private intention-revealing methods;
- let owned entities answer focused messages such as `matches`, `targets`, `sameAs`, `affects`, or `canTransitionTo`;
- publish or record domain events only through aggregate root transitions;
- keep cross-aggregate references as refs, snapshots, or domain events.

Example direction:

```ts
collaboration.addCheckpoint(checkpoint);
collaboration.requireCheckpointGate(checkpoint.ref(), gate);
```

The use-case should not manually check whether the checkpoint belongs to a known step.
That invariant belongs to `Collaboration`.

### Phase 4. Policy And Domain Service Extraction

Find application use-case conditionals that make runtime business judgments.

Move them into:

- policy objects when judging one aggregate or value-object family;
- domain services when coordinating multiple aggregate snapshots or policy results.

Candidates:

- execution readiness;
- context sufficiency and reload need;
- tool capability compatibility;
- handoff evidence revision request;
- dynamic workflow need;
- consensus and confidence gate decision;
- output validation and retry eligibility;
- quality assessment and improvement eligibility.

Rules:

- policies return decision value objects;
- domain services return decision value objects, aggregate create input, or domain command objects;
- factories still create only aggregate roots.

### Phase 5. Factory And Composition Alignment

Introduce or refine factories where aggregate construction currently leaks into use-cases or adapters.

Actions:

- create factory contracts per aggregate root when construction is non-trivial;
- keep rehydration in factories when snapshots are involved;
- keep dynamic implementation selection in composition;
- do not put policy decisions inside factories;
- do not expose adapter, SDK, CLI, storage, or registry details through domain factories.

Expected pattern:

```ts
const admission = planAdmission.assess(request);

if (!admission.accepted()) {
  return admission.toInterruptionOutput();
}

const plan = planFactory.create(admission.toCreateInput());
```

### Phase 6. Use-Case Thinning

Application use-cases should become orchestration over domain collaborations.

They should:

1. load aggregate roots or snapshots;
2. call policies or domain services;
3. call aggregate root transition methods;
4. persist aggregate roots;
5. publish read models or events.

They should not:

- inspect raw aggregate internals;
- mutate owned entities directly;
- branch on raw status strings where a domain value object should decide;
- construct SDK/CLI-specific payloads inside domain decisions;
- mix runtime quality, context, handoff, and execution decisions in one procedural block.

### Phase 7. Bounded Context Slices

Refactor in small slices by bounded context.

Recommended order:

1. Runtime Material
   - context package read value objects;
   - handoff link and reload/revision invariants.
2. Runtime Capability
   - configuration grants, approvals, contracts, sandbox boundaries, and capability access.
3. Runtime Governance
   - gate requirements, revisions, signals, and decision objects.
4. Runtime Preparation
   - preparation material presence, readiness records, and package readiness.
5. Runtime Collaboration
   - participants, steps, links, checkpoints, workflow composition, and handoff edges.
6. Runtime Execution
   - run lifecycle, result validation, failure meaning, retry planning.
7. Runtime Observation
   - timeline events, evidence trails, explanations, and redaction.
8. Runtime Quality
   - assessment findings, metrics, heatmap, regression, and quality profile migration.
9. Runtime Improvement
   - proposal lifecycle, application, rollback, effects, and settlement.

Each slice should include:

- one domain behavior improvement;
- one targeted test;
- no unrelated formatting churn;
- compatibility wrappers when external consumers still rely on old methods;
- a short implementation log entry.

### Phase 8. Governance And Fitness Checks

After enough slices stabilize the shape, add project governance checks.

Candidate checks:

- domain code must not import adapters;
- domain code must not import SDK, CLI, filesystem, websocket, or NestJS types;
- factories return aggregate roots;
- policies do not mutate aggregate roots;
- aggregate public mutating methods return `void`;
- aggregate public reusable read methods do not expose mutable collections;
- root-level `snapshot()` is allowed for persistence/projection;
- compatibility boolean wrappers must delegate to a domain value object.

Manual review questions:

- Is this use-case still making a business decision that belongs in a policy or domain service?
- Is this aggregate root exposing data, or is it exposing collaboration behavior?
- Does this method name express domain language or implementation plumbing?
- Is another aggregate's internal entity being stored or mutated?
- Is a raw primitive being reused where a value object should carry meaning?

## Design Change Stop Conditions

Stop implementation and explain a model change before continuing when:

- an aggregate root must be renamed, merged, or split;
- a bounded context root cannot satisfy the needed collaboration;
- a public snapshot shape must change;
- a feature module dependency direction must change;
- `chat-gateway` orchestration contract must change;
- SDK/CLI driver input or output behavior must change;
- a compatibility wrapper cannot safely preserve behavior.

The explanation should include:

- current model limitation;
- proposed model change;
- affected public contracts;
- migration path;
- tests required before continuing.

## Working Slice Template

Use this template before each implementation slice.

```md
## Slice

Target context:
Target aggregate root:
Current procedural smell:
Behavior to preserve:
Domain object or value object to introduce:
Compatibility wrapper needed:
Targeted tests:
Verification commands:
Stop condition:
```

## Immediate Next Work

The next implementation work should continue from small behavior-preserving slices rather than broad folder reshaping.

Suggested candidates:

1. Continue replacing raw aggregate read projections with domain value objects.
2. Move remaining low-level collection checks into private invariant methods.
3. Thin application use-cases only after the corresponding aggregate root can express the collaboration.
4. Add governance checks after the pattern appears in enough contexts to avoid overfitting to one aggregate.

This keeps the refactor incremental while still moving toward the bounded-context model described in the responsibility boundary document.
