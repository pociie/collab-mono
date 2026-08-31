# Agent Runtime Domain Collaboration Refactor Work Order

## Purpose

This document is the work order for refactoring `features/agent-runtime` with the
`domain-collaboration-refactor` skill.

The goal is to preserve current behavior while reducing procedural application
logic and moving reusable runtime collaboration into rich domain objects.

This is not a plan to rename files mechanically. It is a plan to identify the
runtime capabilities that external consumers need, then express those
capabilities through bounded contexts, aggregate roots, policies, domain
services, value objects, and factories.

## Required References

Before changing code, read these documents together:

- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)
- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)

If these references conflict, use the skill rules and responsibility boundary as
the higher-level source of truth, then update the plan instead of forcing code to
fit an obsolete detail.

## Module Boundary

`agent-runtime` owns the runtime domain for AI agent execution.

It owns:

- agent runtime definitions and execution-facing profile material
- runtime preparation and execution package readiness
- context package loading, budget, inspection, and sufficiency review
- handoff package, continuation, reload, and revision evidence
- tool, skill, MCP, hook, and sandbox capability modeling
- provider-neutral execution configuration
- dynamic multi-agent collaboration planning
- execution trust, confidence, consensus, and decision gates
- runtime trace normalization and observation
- quality assessment and improvement proposal lifecycle

It must not own:

- conversation intent classification
- chat websocket delivery
- workspace approval UI publication
- chat service run registry orchestration
- `conversation` or `chat-gateway` internal models
- SDK, CLI, MCP process, filesystem, NestJS, websocket, or storage details in
  the domain layer

## Public Contract To Preserve

The first refactor pass must preserve these public surfaces:

```text
features/agent-runtime/index.ts
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Changing these contracts is a model-change event. Stop implementation and write
a proposal before continuing.

## Target Collaboration Contexts

The current domain folders should be reused before introducing a new bounded
context.

The practical collaboration contexts are:

| Context               | Root candidate                               | Participating material                                                          | Main collaboration                                                            |
| --------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Runtime Preparation   | `RuntimePreparation`                         | plan, material, configuration, gate, package readiness                          | decide whether execution can be prepared and produce runtime package material |
| Runtime Material      | `ContextPackage` with `HandoffPackage` refs  | context items, budget, findings, handoff continuation, reload/revision evidence | provide usable context and continuation material                              |
| Runtime Capability    | `Configuration` with capability/tooling refs | model selection, tool grants, MCP/skill/hook exposure, sandbox bounds           | express what execution is allowed to use                                      |
| Runtime Collaboration | `Collaboration`                              | participants, steps, checkpoints, workflow composition, capability coverage     | decide single-agent vs multi-agent work shape                                 |
| Runtime Governance    | `Gate`                                       | signals, requirements, revisions, clearance-like decisions                      | block, approve, request review, request revision                              |
| Runtime Execution     | current runtime session/run material         | execution plan, output contract, provider-neutral lifecycle events              | represent execution lifecycle without provider coupling                       |
| Runtime Observation   | trace/timeline material                      | driver events, preparation trace, evidence trail                                | normalize runtime evidence for inspection                                     |
| Runtime Quality       | assessment/proposal material                 | observations, quality signals, dashboard, improvement proposal                  | judge quality and propose follow-up improvement                               |

If a context needs to merge or split aggregate roots, do not implement it as a
small slice. Stop and write a model-change proposal first.

## Refactoring Method

Each code slice must start from an external runtime capability, not from a file
or helper name.

For each candidate change:

1. Name the external use case being preserved.
2. Identify the current procedural code path.
3. Classify the logic:
   - aggregate lifecycle or invariant
   - policy judgment
   - domain service coordination
   - value object read material
   - application projection
   - adapter/provider detail
4. Move only one judgment, one read material, one lifecycle transition, or one
   helper collaboration at a time.
5. Keep public input/output shapes unchanged.
6. Add or update focused tests.
7. Run focused tests, typecheck, and full agent-runtime tests.
8. Record the completed slice and the next candidate in the operating plan.

## DDD Code Rules

### Aggregate Roots

- Own lifecycle transitions and invariants.
- Expose behavior through domain language.
- Mutating methods return `void`.
- Read methods return domain-named value objects, snapshots, refs, or decisions.
- Do not expose mutable entities, mutable collections, raw reusable status
  strings, or raw reusable booleans.
- Hide collection searches behind intention-revealing private methods.

Example shape:

```ts
class ContextPackage {
  include(item: ContextItem): void {
    this.ensureItemCanBeIncluded(item.ref());
    this.items.push(item);
  }

  reloadReadinessFor(request: LoadRequest): ContextReloadReadiness {
    return ContextReloadReadiness.from({
      knownTarget: this.hasLoadedItem(request.itemRef()),
      staleFindings: this.findingsFor(request.itemRef()),
    });
  }

  private ensureItemCanBeIncluded(itemRef: ContextItemRef): void {
    if (this.hasLoadedItem(itemRef)) {
      throw new Error('Context package already contains this item.');
    }
  }

  private hasLoadedItem(itemRef: ContextItemRef): boolean {
    return this.items.some(item => item.ref().equals(itemRef));
  }
}
```

### Policies

- Judge only.
- Do not mutate aggregate state.
- Return decision value objects.
- Do not create aggregate roots.

### Domain Services

- Coordinate several aggregate snapshots, refs, value objects, or policy
  decisions.
- Return a value object, a decision object, an aggregate create input, or a
  domain command to be applied by an aggregate root.
- Do not reach into another aggregate's internal entities.

### Factories

- Create or rehydrate aggregate roots only.
- Do not return policies, domain services, decisions, or adapter objects.
- Concrete implementation selection happens in composition.

### Application Use Cases

- Load dependencies and snapshots.
- Delegate judgment to policies/domain services.
- Ask aggregate roots to transition.
- Persist aggregate roots.
- Project public outputs.
- Prefer guard clauses. Do not add avoidable `else` branches.

Preferred shape:

```ts
const validation = resultValidation.validate(input);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run.snapshot();
}

run.complete(validation.result());
return run.snapshot();
```

## First Classification Surface

Classify these files before starting behavior changes:

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-preparation-trace-projector.ts
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

For each file, record whether the logic is:

- pure projection that should stay in application;
- provider detail that belongs in adapter/application boundary;
- policy judgment that belongs in domain;
- aggregate transition that belongs to a root;
- multi-aggregate coordination that belongs in a domain service;
- read material that should become a value object or root read method.

## Execution Phases

### Phase 0. Baseline And Inventory

- Run baseline typecheck and tests.
- Record existing failures separately from refactor failures.
- Inventory current procedural decisions in the classification surface.
- Do not move code in this phase.

### Phase 1. Runtime Material

Focus on `ContextPackage` and `HandoffPackage`.

Move reusable context and handoff decisions from application helpers into domain
read material:

- missing context categories
- stale or insufficient context
- reload readiness
- revision request material
- handoff evidence sufficiency

Keep UI/public output shape unchanged.

### Phase 2. Runtime Capability

Focus on `Configuration` and `tooling`.

Move provider-neutral capability judgments into domain:

- whether a capability can be exposed
- whether a tool requires approval
- whether skill/MCP/hook material is selectable
- whether sandbox material permits runtime exposure

Keep SDK/CLI env, native tool descriptors, MCP process arguments, and provider
strings outside the domain.

### Phase 3. Runtime Preparation

Focus on `RuntimePreparation`.

Move execution readiness and package preparation decisions out of application
orchestration:

- package readiness
- material completeness
- configuration compatibility
- gate interruption material
- output contract readiness

The use case should become load, delegate, persist, project.

### Phase 4. Runtime Collaboration

Focus on `Collaboration`.

Move dynamic workflow judgments away from keywords and ad hoc application
conditions:

- single-agent vs multi-agent need
- candidate role need
- checkpoint and handoff need
- registered capability coverage
- review/test/context-collector participation

Judgment should be evidence-based and use existing context, capability, gate,
and confidence material.

### Phase 5. Runtime Governance

Focus on `Gate`.

Move block/approval/revision/review decisions into gate policies and decision
objects:

- approval required
- revision requested
- evidence missing
- policy hook dispatch
- consensus gate result

Gate decisions must be reusable by preparation, collaboration, execution, and
quality without re-deriving raw conditions.

### Phase 6. Observation, Quality, Improvement

Focus on trace and quality contexts.

Move recurring interpretation of runtime events and quality signals into domain
objects:

- provider-neutral trace entries
- evidence trail sections
- quality assessment
- dashboard recent improvement material
- improvement proposal and rollback lifecycle

## Stop Conditions

Stop implementation and explain the required model change when any slice needs:

- public inbound/read-model/composition export changes;
- use-case input/output shape changes;
- a new bounded context or root aggregate;
- factory methods that return non-root objects;
- domain imports from SDK, CLI, MCP process, filesystem, NestJS, websocket,
  storage, `conversation`, or `chat-gateway`;
- one aggregate to mutate another aggregate's internal entity;
- removal of compatibility wrappers that external consumers still need;
- behavior change that cannot be proven with existing or focused tests.

## Validation

Each slice must run:

```sh
npm --prefix features/agent-runtime test -- <focused-test-file>
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

If a command cannot be run, record why and do not mark the slice complete.

## Initial Recommended Slice

Start with a classification-only pass over:

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
```

Then choose the smallest behavior-preserving slice from one of these categories:

1. a repeated raw boolean/status decision that can become a value object;
2. a provider-neutral capability decision that can move to `tooling` or
   `execution-configuration`;
3. a context/handoff recovery decision that can move to `ContextPackage` or
   `HandoffPackage`;
4. a dynamic collaboration evidence selection that can move to
   `runtime-collaboration` without changing public plan output.

Do not start with a folder restructure.
Do not introduce a new bounded context in the first pass.
