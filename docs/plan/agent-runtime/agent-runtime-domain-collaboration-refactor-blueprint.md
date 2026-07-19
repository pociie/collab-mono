# Agent Runtime Domain Collaboration Refactor Blueprint

## Purpose

This document is the execution blueprint for refactoring `features/agent-runtime` according to:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to preserve current behavior while moving procedural application logic into reusable domain collaborations.

This blueprint is intentionally focused on execution.
It does not replace the responsibility boundary document or the collaboration interface draft.
It explains how to use those documents while refactoring code.

## Refactor Goal

`agent-runtime` should provide the runtime domain for AI agent work.

It should express:

- runtime work planning;
- runtime material preparation;
- runtime capability configuration;
- handoff and continuation;
- execution readiness;
- agent collaboration;
- decision gates;
- runtime execution lifecycle;
- observation;
- quality assessment;
- improvement proposal lifecycle.

It should not become:

- a conversation intent router;
- a chat websocket orchestrator;
- a workspace approval UI owner;
- an SDK-specific implementation layer;
- a storage or filesystem infrastructure module;
- a module that imports `conversation` or `chat-gateway` internals.

## Current Problem

The module already has many domain files, but some important runtime behavior is still expressed through procedural application use-cases.

Typical symptoms:

- application use-cases create too many intermediate objects directly;
- conditionals in use-cases decide business meaning instead of delegating to policies or aggregate roots;
- public read methods sometimes expose raw booleans or snapshots where reusable domain value objects would be clearer;
- factory-like objects sometimes risk becoming judgment services;
- runtime preparation, context, handoff, confidence, workflow, and quality logic can be composed as procedure rather than as named collaboration;
- SDK, CLI, and provider-neutral runtime behavior can become hard to reason about when domain concepts are not explicit enough.

The refactor should not chase folder movement first.
It should first identify the collaboration being expressed, then move behavior into the correct aggregate root, value object, policy, or domain service.

## Non-Negotiable Rules

### Public Contract Preservation

The following public surfaces are compatibility boundaries:

- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`
- `features/agent-runtime/application/ports/inbound/**`

Do not change these contracts unless a model-change pause is explicitly required and approved.

### Domain Isolation

Domain code must not import:

- SDK implementation types;
- CLI runner types;
- MCP client implementation types;
- filesystem adapter types;
- NestJS types;
- websocket types;
- `chat-gateway` internals;
- `conversation` internals.

Provider, storage, filesystem, MCP, and framework details belong in adapters or composition.

### Aggregate Root Rule

Each bounded context exposes behavior through its aggregate root.

Allowed cross-aggregate collaboration forms:

- reference value objects;
- snapshots;
- decision value objects;
- domain events;
- domain service results;
- aggregate create inputs.

Not allowed:

- mutating another aggregate's internal entity;
- exposing mutable internal collections;
- passing an entity owned by one aggregate into another aggregate for mutation.

### Factory Rule

Factories create or rehydrate aggregate roots only.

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
  judgeCapability(input: CapabilityInput): CapabilityDecision;
  selectDriver(input: DriverInput): RuntimeDriver;
}
```

Judgment belongs to policies or domain services.
Runtime implementation selection belongs to composition.

### Policy Rule

Policies judge.
Policies do not mutate aggregate state.

They return domain decision value objects.

```ts
const decision = gatePolicy.judge(input);

if (!decision.permitsProgress()) {
  gate.block(decision);
  return;
}

gate.pass(decision);
```

### Domain Service Rule

Domain services coordinate multiple aggregate snapshots, refs, policies, and value objects.

They may return:

- decision value objects;
- aggregate create input;
- domain command objects to be applied by an aggregate root.

They must not mutate aggregate internals directly.

### Aggregate Method Rule

Mutating aggregate methods return `void`.

Non-mutating aggregate methods return:

- domain-named value object;
- snapshot;
- reference;
- decision object.

Reusable read decisions should not be represented only as primitive booleans.
Compatibility boolean methods may remain only as wrappers around richer value objects.

### Control Flow Rule

Use guard clauses instead of `else` branches when a domain transition can finish the branch.

Preferred:

```ts
const validation = resultValidation.validate(input);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run;
}

run.complete(validation.result());
return run;
```

### Invariant Expression Rule

Do not leave low-level collection predicates inside public aggregate methods.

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

The responsibility boundary document identifies twelve collaboration domains.
For implementation, those domains should be organized around bounded contexts that provide reusable collaboration.

| Bounded context | Root aggregate | Participating concepts | Collaboration provided |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit runtime work, collect material, judge package readiness, produce preparation state. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load context, reuse prior work, request reload, identify missing evidence, prepare continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tool, skill, MCP, hook, sandbox, output contract, and provider-neutral execution constraints. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Decide single-agent, companion, sub-agent, checkpoint, handoff, review, and consensus collaboration shape. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, block, or quality gate outcomes. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, output validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, evidence trail, context loading trace, and decision explanation. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate context engineering, tool use, handoff, workflow, contract adherence, harness metrics, and quality findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, and roll back runtime engineering improvements. |

These contexts should not create unnecessary layers.
They should exist only where they make collaboration and invariants clearer.

## Refactor Method

### 1. Start From A Runtime Use Case

Do not start by moving files.

For each refactor slice, choose one externally meaningful runtime capability, such as:

- determine whether a task can be executed;
- prepare a runtime execution package;
- resolve context deficiency before execution;
- continue previous work across agents or sessions;
- establish runtime capability configuration;
- choose between single-agent and multi-agent execution;
- prepare a dynamic workflow;
- prepare a companion turn;
- evaluate execution trustworthiness;
- judge consensus across agent results;
- identify approval, negotiation, or review requirements;
- execute a prepared runtime request;
- record runtime trace;
- evaluate runtime engineering quality;
- propose, apply, or roll back improvements.

### 2. Identify The Collaboration Owner

For the selected use case, decide which bounded context owns the collaboration.

Examples:

- Runtime package readiness belongs to `RuntimePreparation`.
- Context reload and missing evidence belong to `ContextPackage` or `HandoffPackage`.
- Tool, skill, MCP, hook, sandbox, and output contract fit belong to `Configuration`.
- Review, approval, revision, negotiation, and block outcomes belong to `Gate`.
- Provider-neutral run completion and failure belong to `Run`.
- Trace history belongs to `Timeline`.
- Quality findings and harness signals belong to `Assessment`.
- Improvement lifecycle belongs to `Proposal`.

### 3. Classify Objects Before Writing Code

Use this table for every new or moved object.

| Question | Likely DDD role |
|---|---|
| Owns lifecycle and invariants? | Aggregate root |
| Has identity inside an aggregate? | Entity |
| Is immutable and compared by value? | Value object |
| Judges a rule without mutation? | Policy |
| Coordinates several aggregate snapshots or decisions? | Domain service |
| Creates or rehydrates an aggregate root? | Factory |
| Announces completed domain fact? | Domain event |

Do not create an interface just because a class exists.
Use interfaces for polymorphic behavior, replaceable policy, or composition-selected domain service contracts.

### 4. Refactor One Behavior Slice At A Time

Each slice should:

1. Add or refine the domain object.
2. Preserve old public output shape.
3. Add compatibility wrappers when needed.
4. Move one decision or transition from application code into the domain.
5. Add focused tests.
6. Run typecheck and tests.
7. Record the completed slice in `agent-runtime-application-helper-classification.md`.

Avoid a large folder rewrite that changes many concepts at once.

## Implementation Phases

### Phase 0. Baseline

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Capture existing failures separately from refactor failures.
- Identify current public contracts and preserve them.

Exit criteria:

- Baseline command results are known.
- Public contract boundaries are clear.

### Phase 1. Enrich Existing Aggregate Reads

Goal:

- Replace reusable raw boolean or ad hoc snapshot reads with domain-named value objects.

Targets:

- `ContextPackage`
- `HandoffPackage`
- `Configuration`
- `Gate`
- `Collaboration`
- `Run`
- `Timeline`
- `Assessment`
- `Proposal`

Expected changes:

- Add query methods returning value objects.
- Keep old boolean methods as wrappers if consumed.
- Ensure snapshots clone mutable collections.
- Move inline collection checks into private methods.

Exit criteria:

- Existing behavior unchanged.
- Application code can start depending on richer read objects.

### Phase 2. Move State Transitions Into Aggregate Roots

Goal:

- Remove application-level mutation choreography.

Targets:

- runtime preparation lifecycle;
- context reload request lifecycle;
- handoff revision lifecycle;
- collaboration checkpoint lifecycle;
- gate requirement lifecycle;
- run validation/failure/completion lifecycle;
- quality signal/proposal lifecycle.

Expected changes:

- Mutating methods return `void`.
- Aggregate roots enforce invariants through private methods.
- Internal entities expose small role-specific messages.
- Use cases stop mutating entity-level structures directly.

Exit criteria:

- Use cases read as orchestration, not as domain rule owners.

### Phase 3. Introduce Or Refine Policies

Goal:

- Move judgment out of use-cases and factories.

Policy candidates:

- preparation completeness;
- context sufficiency;
- handoff evidence readiness;
- capability coverage;
- configuration boundary fit;
- gate progression;
- result contract validation;
- quality threshold;
- improvement eligibility.

Exit criteria:

- Policies return decision value objects.
- Policies do not mutate aggregates.
- Factories do not judge.

### Phase 4. Introduce Or Refine Domain Services

Goal:

- Coordinate multiple aggregate snapshots without turning use-cases into procedural scripts.

Domain service candidates:

- execution readiness assessment;
- context recovery planning;
- handoff continuation assessment;
- collaboration need assessment;
- consensus assessment;
- observation normalization;
- quality assessment;
- improvement opportunity assessment.

Exit criteria:

- Domain services return value objects, decisions, aggregate create input, or commands.
- Aggregate roots still own state transitions.

### Phase 5. Tighten Factories And Composition

Goal:

- Ensure factories create or rehydrate aggregate roots only.
- Ensure implementation choice happens in composition.

Tasks:

- Audit factory interfaces.
- Remove factory methods that judge, select adapters, or expose policies.
- Keep concrete implementation wiring in `features/agent-runtime/composition/**`.
- Keep adapters behind outbound ports.

Exit criteria:

- Use cases depend on contracts, not concrete infrastructure.
- Factories return aggregate roots.

### Phase 6. Thread Collaborations Through Application Use Cases

Goal:

- Keep public contracts unchanged while making use-cases thin.

Priority use cases:

1. runtime execution preparation;
2. dynamic workflow planning;
3. handoff evidence gate evaluation;
4. runtime capability projection;
5. run execution and result validation;
6. quality observation and improvement proposal creation.

Exit criteria:

- Use cases load collaborators, call domain services or policies, invoke aggregate roots, persist/project results.
- Use cases no longer own business decisions that belong to domain objects.

### Phase 7. Governance And Fitness

Goal:

- Prevent regression into procedural application logic.

Governance checks to add or keep:

- no `conversation` imports from `features/agent-runtime/domain/**`;
- no `chat-gateway` imports from `features/agent-runtime/domain/**`;
- no SDK, CLI, MCP, filesystem, websocket, NestJS imports from domain;
- factories return aggregate roots only;
- domain policies do not mutate aggregate roots;
- aggregate mutating methods return `void`;
- public aggregate read methods do not expose mutable collections;
- reusable boolean decisions are backed by value objects;
- use-case examples avoid `else` when guard clauses can express the branch.

Exit criteria:

- Automated checks exist where practical.
- Manual review checklist exists for modeling decisions that cannot be automated.

## Stop Conditions

Pause implementation and explain the required model change before continuing if:

- a public inbound or read-model contract must change;
- an aggregate root must own another aggregate's mutable entities;
- `RuntimePreparation` becomes indistinguishable from `Plan`;
- `Configuration` becomes a god object for every tool, MCP, sandbox, SDK, and output behavior;
- `Gate` starts calculating every confidence, quality, approval, negotiation, and revision detail itself;
- `ContextPackage` and `HandoffPackage` require shared mutable state;
- a factory needs to return something other than an aggregate root;
- a policy needs to mutate state;
- domain code needs infrastructure or external feature imports.

## Verification

For every implementation slice:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- <targeted-test-name>
npm --prefix features/agent-runtime test
```

For documentation-only changes:

- confirm links are valid;
- confirm the plan does not conflict with `agent-runtime-responsibility-boundary.md`;
- confirm the plan does not introduce new public contract requirements.

## Slice Log Rule

After each completed code slice, update:

- [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)

The log entry should include:

- slice number;
- bounded context;
- changed object;
- behavior preserved;
- tests run;
- remaining follow-up if any.

## Recommended First Implementation Slices

Start with behavior-preserving read-model enrichment because it is low risk and creates reusable collaboration language.

Suggested order:

1. Complete reusable read value objects for `QualityProfile` proposal inventory.
2. Add or refine `Run` result validation read objects.
3. Add or refine `Timeline` event trail read objects.
4. Add preparation-level value objects around current runtime execution readiness.
5. Thread the new value objects into `prepare-runtime-execution-use-case.ts` without changing output.
6. Extract policy objects only after repeated decisions are visible.
7. Extract domain services only when multiple aggregate snapshots are being coordinated.

This order keeps the refactor incremental and reduces the chance of changing behavior while the model is still being clarified.
