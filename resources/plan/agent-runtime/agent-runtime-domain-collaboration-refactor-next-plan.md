# Agent Runtime Domain Collaboration Refactor Next Plan

## Purpose

This plan describes the next refactoring pass for `features/agent-runtime`.

It should be used together with:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to keep the current `agent-runtime` behavior intact while moving procedural application logic into reusable domain collaborations.

If the implementation requires changing the responsibility boundary, public inbound contracts, or aggregate ownership model, stop the code change and write a short model-change proposal before continuing.

This is an execution plan, not a redesign permission slip.
The current runtime behavior must remain available while the code moves toward richer domain collaboration.

## Refactor Objective

The immediate objective is to refactor `features/agent-runtime` so that:

- current public functionality is preserved;
- application use cases stop carrying reusable business rules;
- aggregate roots expose clear collaboration behavior;
- policies make replaceable judgments without mutating state;
- domain services coordinate multiple aggregate snapshots or policy decisions;
- factories create or rehydrate aggregate roots only;
- provider-specific details remain in adapters and composition;
- `chat-gateway` can keep using `agent-runtime` through public inbound/read/composition surfaces.

The work should proceed in small behavior-preserving slices.
A slice is acceptable only when it strengthens an existing domain collaboration without changing the module's external meaning.

## Current Direction

`agent-runtime` should provide runtime capabilities for AI agent execution.

It should not become:

- a conversation intent classifier;
- a chat service orchestrator;
- a websocket publisher;
- a workspace approval UI owner;
- a concrete SDK, CLI, MCP, filesystem, or provider-specific domain.

The module should expose behavior through its public facade:

- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/`

Internal application use cases can orchestrate dependencies, but reusable business collaboration should move into domain roots, policies, domain services, and value objects.

## Refactor Principles

### Aggregate Roots

Aggregate roots own lifecycle transitions and invariants.

Rules:

- public mutating methods return `void`;
- public non-mutating methods return domain-named value objects, snapshots, references, or decision objects;
- reusable decisions should not be represented only as primitive booleans;
- compatibility boolean wrappers may remain, but they should delegate to the richer domain value object;
- aggregate roots do not expose mutable internal collections or entities;
- collection searches inside aggregate roots should be hidden behind intention-revealing private methods.

Example direction:

```ts
const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return readiness.toInterruption();
}

preparation.acceptMaterialPlan(materialPlan);
```

### Policies

Policies judge and do not mutate state.

They should return decision value objects that explain:

- the decision;
- the reasons;
- the evidence used;
- the action expected from the caller.

Policy examples:

- preparation completeness;
- configuration compatibility;
- capability coverage;
- descriptor pin approval;
- context sufficiency;
- handoff evidence readiness;
- gate progress;
- quality threshold;
- improvement auto-apply eligibility.

### Domain Services

Domain services coordinate multiple aggregate snapshots, policy results, or value objects.

They should not own aggregate lifecycle state.

They may return:

- a domain result value object;
- aggregate create input;
- aggregate command material;
- a revision or recovery request value object.

### Factories

Factories create or rehydrate aggregate roots only.

Allowed:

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

Judgment belongs to a policy or domain service.
The factory receives already prepared creation material and returns the aggregate root.

### Use Cases

Application use cases should become thin.

Their responsibility is:

1. load current snapshots or adapter data;
2. call domain services and policies;
3. ask aggregate roots to perform state transitions;
4. persist or project the result;
5. return the existing inbound output shape.

Use cases should prefer guard clauses over nested `else` blocks.

```ts
const validation = resultValidation.validate(input);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run.snapshot();
}

run.complete(validation.result());
return run.snapshot();
```

### Aggregate Code Pattern

Aggregate roots should express collaboration through domain behavior rather than exposing internal entity orchestration to application code.

Rules:

- private fields protect all mutable state;
- owned entities are mutated only through their aggregate root;
- value objects are immutable or treated as immutable through defensive copies;
- side-effect methods return `void`;
- query methods return domain-named value objects, snapshots, references, or decision objects;
- raw reusable boolean decisions should be wrapped by domain value objects;
- compatibility boolean methods may remain as wrappers;
- low-level collection checks should be hidden behind private methods with domain names;
- cross-aggregate relationships use refs, snapshots, events, or value objects.

Preferred shape:

```ts
class ContextPackage {
  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
    this.events.push(new ContextReloadRequested(this.id, loadRequest));
  }

  reloadReadiness(): ReloadReadiness {
    return ReloadReadiness.from({
      packageId: this.id,
      findings: this.findingSnapshots(),
      loadedItems: this.loadedItemRefs(),
    });
  }

  private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
    if (!this.hasLoadedItem(loadRequest.itemRef())) {
      throw new DomainInvariantViolation('Reload request targets unknown context item.');
    }
  }

  private hasLoadedItem(itemRef: ContextItemRef): boolean {
    return this.items.some((item) => item.matches(itemRef));
  }
}
```

Avoid:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  ...
}
```

The preferred shape makes the business rule visible before the collection mechanics.

### Model Change Rule

Implementation should stop and report before continuing when a required change is not behavior-preserving.

Stop examples:

- an existing inbound output shape must change;
- a bounded context root must own another aggregate's mutable entity;
- a factory must return a decision or service instead of an aggregate root;
- a public method must be renamed in a way that breaks external consumers;
- a new aggregate root is needed because the current root cannot express the collaboration cleanly;
- a current domain concept must be merged or split to preserve invariants;
- current tests encode a behavior that conflicts with the proposed domain rule.

When this happens, write a short model-change note that explains:

1. current model limitation;
2. proposed model change;
3. affected public contracts;
4. migration path;
5. test impact.

## Bounded Context Target Map

The current twelve collaboration domains should be implemented through these bounded contexts.

| Bounded context | Root aggregate | Related aggregates | Main responsibility |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit runtime work, collect preparation material, and expose runtime package readiness. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, reload, and repair context or continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tool, skill, MCP, hook, sandbox, contract, approval, and provider-neutral projection configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, or multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, or block states. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure, and retry. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, explanations, evidence trails, and trace history. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate context engineering, handoff, workflow, tool use, output contract, and harness quality. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, apply, observe, reject, or roll back runtime engineering improvements. |

The target map does not require every context to be completed in one pass.
Each slice should improve one bounded context while preserving public behavior.

## Current Refactor Work Plan

Use this sequence for the next implementation pass.

### Slice A. Baseline Public Contract Check

Goal:

- verify the current public behavior before modifying domain internals.

Work:

- inspect `features/agent-runtime/inbound.ts`;
- inspect `features/agent-runtime/read-model.ts`;
- inspect `features/agent-runtime/composition/`;
- list the application use cases currently consumed by `chat-gateway`;
- identify outputs that must remain compatible.

Validation:

- run focused agent-runtime tests when available;
- run `npm --prefix features/agent-runtime run typecheck`;
- run `npm --prefix features/agent-runtime test`.

### Slice B. Domain Ownership And Snapshot Isolation

Goal:

- make current aggregate roots safer before moving more behavior into them.

Work:

- review aggregate roots in `domain/context-package`, `domain/handoff`, `domain/execution-configuration`, `domain/decision-gate`, `domain/runtime-preparation`, `domain/runtime-collaboration`, `domain/tooling`, `domain/quality`, and `domain/trace`;
- ensure snapshots clone nested arrays, records, dates, and mutable target objects;
- ensure read methods do not expose mutable internal entities;
- add tests where a caller mutates returned snapshots and the aggregate remains unchanged.

Validation:

- focused tests for each changed domain;
- full agent-runtime typecheck and test run.

### Slice C. Existing Aggregate Collaboration Methods

Goal:

- replace application-level collection checks and lifecycle branching with root methods.

Work:

- find public use-case code that reads raw status, raw reasons, raw arrays, or primitive flags and then makes a domain decision;
- introduce domain-named value objects for reusable decisions;
- keep existing boolean helpers only as compatibility wrappers;
- move invariant checks into private aggregate methods.

Examples:

- runtime package readiness;
- context reload readiness;
- handoff evidence readiness;
- gate progress;
- capability provisioning readiness;
- quality proposal settlement readiness.

Validation:

- existing use-case outputs remain unchanged;
- new tests cover the domain value object, not only primitive wrappers.

### Slice D. Policy And Domain Service Extraction

Goal:

- move reusable judgments out of application use cases without creating unnecessary layers.

Work:

- extract policies only where behavior can vary or the judgment is reused;
- extract domain services only when multiple aggregate snapshots or policy results must be coordinated;
- keep policies mutation-free;
- keep domain services free of persistence, SDK, CLI, MCP, filesystem, and NestJS details.

Candidate decisions:

- context sufficiency;
- handoff revision need;
- tool capability coverage;
- configuration compatibility;
- gate interruption;
- execution confidence;
- collaboration need;
- quality threshold;
- improvement eligibility.

Validation:

- policies return decision value objects;
- domain services return value objects, aggregate create input, or domain command material;
- aggregate roots still own state transitions.

### Slice E. Factory Contract Cleanup

Goal:

- align factories with the aggregate-root creation rule.

Work:

- inspect factories under each domain;
- remove or avoid judgment methods from factories;
- keep `create(...)` and `rehydrate(...)` style methods that return aggregate roots;
- move concrete collaborator choice to `composition/`;
- allow lower-level helper factories only for polymorphic value objects or entities used during root construction.

Validation:

- no factory is used as a policy or domain service;
- use cases depend on policy/service contracts for judgment and factory contracts for root creation.

### Slice F. Thin Use Case Refactor

Goal:

- make application use cases read as orchestration rather than business-rule implementation.

Work:

- refactor one use case at a time;
- keep DTO adaptation and persistence orchestration in application;
- replace procedural domain branching with domain service calls and aggregate root transitions;
- prefer guard clauses and avoid `else` when early return is clearer;
- keep current output DTOs stable.

Priority use cases:

1. `prepare-runtime-execution-use-case.ts`
2. `plan-dynamic-workflow-use-case.ts`
3. `prepare-dynamic-workflow-execution-use-case.ts`
4. `prepare-companion-agent-turn-use-case.ts`
5. `evaluate-execution-confidence-use-case.ts`
6. `evaluate-handoff-evidence-gate-use-case.ts`
7. `record-execution-trace-use-case.ts`
8. `propose-improvement-use-case.ts`
9. `apply-improvement-use-case.ts`
10. `rollback-improvement-use-case.ts`

Validation:

- public outputs remain identical or intentionally compatible;
- tests cover both the moved domain behavior and the use-case orchestration.

### Slice G. Composition And Public Facade Alignment

Goal:

- make dependency selection explicit without leaking internals.

Work:

- keep external consumers on:
  - `features/agent-runtime/inbound.ts`;
  - `features/agent-runtime/read-model.ts`;
  - `features/agent-runtime/composition/index.ts`;
- keep SDK, CLI, MCP, filesystem, env, and provider-specific wiring in adapters or composition;
- ensure domain code imports no adapters or framework types;
- ensure `chat-gateway` receives use cases through public composition, not internal paths.

Validation:

- inspect imports from `apps/services/chat-gateway`;
- inspect imports from `features/conversation`;
- ensure `agent-runtime` and `conversation` do not depend on each other.

## Slice Execution Protocol

For each implementation slice:

1. Read the relevant responsibility and interface draft sections.
2. Inspect current code before changing it.
3. Identify whether the change is behavior-preserving.
4. If behavior-preserving, write or update focused tests.
5. Refactor the smallest domain/application area.
6. Run focused tests.
7. Run agent-runtime typecheck.
8. Run full agent-runtime tests.
9. Record any remaining risk or model change candidate.

Do not batch unrelated bounded contexts in one edit.
Do not move adapter or framework details into domain code while extracting policies or services.

## Implementation Phases

### Phase 0. Baseline And Contract Lock

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Record any existing failure before editing.
- Treat `inbound.ts`, `read-model.ts`, and `composition/` as public compatibility boundaries.
- Identify the use-case output contracts affected by the current slice.

Exit criteria:

- Baseline is known.
- The current slice has a clear public contract to preserve.

### Phase 1. Procedural Hotspot Inventory

Inspect application files and classify logic with the domain collaboration rules.

Primary targets:

- `application/use-cases/prepare-runtime-execution-use-case.ts`
- `application/chat-runtime-assembly.ts`
- `application/runtime-capability-load-planning.ts`
- `application/runtime-tool-projection.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/runtime-preparation-lifecycle.ts`
- `application/tool-runtime/tool-planner.ts`
- runtime driver session collaborators under `application/runtime-driver-session.ts` and `application/model-execution/`

Classification questions:

| Question | Target |
|---|---|
| Does it mutate runtime lifecycle state? | Aggregate root method |
| Does it decide permission, sufficiency, compatibility, risk, trust, approval, or quality? | Policy |
| Does it combine several aggregate snapshots or policy results? | Domain service |
| Does it create or rehydrate an aggregate root? | Factory |
| Does it convert domain state into external output? | Application projector/read model |
| Does it touch SDK, CLI, MCP, filesystem, env, storage, or framework details? | Adapter, projection, or composition |

Exit criteria:

- Each hotspot has a target bounded context.
- Each candidate move has a behavior-preserving slice.
- Anything requiring a model change is recorded before implementation.

### Phase 2. Harden Existing Aggregate Contracts

Before moving more logic, harden current aggregate roots and value objects.

Targets:

- `domain/runtime-preparation`
- `domain/execution-configuration`
- `domain/decision-gate`
- `domain/context-package`
- `domain/handoff`
- `domain/runtime-collaboration`
- `domain/tooling`
- `domain/trace`
- `domain/quality`

Tasks:

- Add or verify domain-named read value objects for reusable decisions.
- Keep primitive boolean methods only as compatibility wrappers.
- Ensure snapshots clone mutable arrays and nested objects.
- Replace public low-level collection checks with private intention-revealing methods.
- Ensure mutating methods return `void`.
- Ensure aggregate roots only mutate their own entities.

Exit criteria:

- New code follows aggregate code pattern from the interface draft.
- Existing tests pass.
- Focused tests cover snapshot isolation and read decision objects.

### Phase 3. Make Factories Root-Only

Inspect factory contracts and implementations.

Targets:

- `domain/runtime-preparation/*factory*`
- `domain/execution-configuration/*factory*`
- `domain/decision-gate/*factory*`
- `domain/runtime-collaboration/*factory*`
- future factories for `Run`, `Timeline`, `Assessment`, and `Proposal`

Tasks:

- Keep factory return values as aggregate roots.
- Move judgment methods out of factories into policies or domain services.
- Keep lower-level entity or value-object creation helpers private to the implementation unless polymorphism requires an explicit role.
- Wire concrete factory implementations from `composition/`.

Exit criteria:

- Factory interfaces expose only `create` and `rehydrate` style behavior.
- No use case depends on a factory to make business judgments.

### Phase 4. Move Decision Logic Into Policies And Domain Services

Work by bounded context, not by file.

Recommended order:

1. Runtime Capability
   - descriptor pin approval;
   - grant and approval material preparation;
   - output contract compatibility;
   - sandbox and provider-neutral projection compatibility.
2. Runtime Material
   - context support;
   - context inspection;
   - reload and revision request material.
3. Runtime Governance
   - gate progress;
   - clearance material;
   - revision, approval, review, and negotiation decisions.
4. Runtime Collaboration
   - single-agent versus multi-agent decision;
   - companion turn material;
   - checkpoint and handoff requirements.
5. Runtime Quality and Improvement
   - quality assessment;
   - heatmap material;
   - improvement proposal and rollback eligibility.

Tasks:

- Move reusable decision rules into domain policies.
- Move multi-aggregate coordination into domain services.
- Return domain value objects, create input, or command material.
- Leave adapters and external projection in application or adapters.

Exit criteria:

- Use cases no longer re-derive business decisions from raw flags.
- Domain services do not mutate aggregate roots directly.
- Policies do not mutate aggregate roots.

### Phase 5. Thin Application Use Cases

Refactor use cases after the domain objects exist.

Targets:

- `prepare-runtime-execution-use-case.ts`
- `plan-dynamic-workflow-use-case.ts`
- `prepare-dynamic-workflow-execution-use-case.ts`
- `prepare-companion-agent-turn-use-case.ts`
- `evaluate-execution-confidence-use-case.ts`
- `evaluate-handoff-evidence-gate-use-case.ts`
- `run-negotiation-session-use-case.ts`
- `record-execution-trace-use-case.ts`
- `propose-improvement-use-case.ts`
- `apply-improvement-use-case.ts`
- `rollback-improvement-use-case.ts`

Tasks:

- Replace procedural branches with named domain service calls and aggregate root transitions.
- Keep guard clauses.
- Avoid `else` when a branch can return early.
- Keep DTO adaptation in application.
- Keep public output unchanged.

Exit criteria:

- Use case reads as orchestration, not business rule implementation.
- Behavior remains compatible.

### Phase 6. Composition And DIP Wiring

Move concrete collaborator selection to `features/agent-runtime/composition/`.

Tasks:

- Wire policies, domain services, factories, and application projectors in composition.
- Ensure use cases depend on contracts rather than concrete classes when behavior varies.
- Ensure concrete SDK, CLI, MCP, filesystem, and provider wiring remains outside domain.
- Keep public composition exports behind `composition/index.ts`.

Exit criteria:

- Concrete behavior selection is visible in composition.
- Domain and application code do not hide replaceable concrete construction.
- No domain code imports adapters.

### Phase 7. Public Facade And Governance Check

Tasks:

- Ensure external consumers use only:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- Avoid exporting internal entities from the module root.
- Keep domain concept indexes scoped to module-internal use unless intentionally exposed.
- Add or update tests around public compatibility contracts.

Exit criteria:

- Public facade remains stable.
- Internal domain refactors do not leak through external imports.

## Stop Conditions

Stop and explain before continuing if:

- a bounded context root must own another aggregate's mutable entity;
- a factory needs to return a decision, policy, domain service, or adapter;
- a policy must mutate an aggregate to express its decision;
- `agent-runtime/domain` needs to import `conversation`, `chat-gateway`, NestJS, SDK, CLI, MCP, filesystem, or storage types;
- an existing inbound contract must change;
- the current root aggregate names no longer match the responsibility boundary;
- a use case cannot preserve behavior without changing public output;
- an aggregate starts becoming a generic data holder with no lifecycle or invariant.

## Validation

Each implementation slice should include:

- focused tests for the changed domain object or use case;
- snapshot isolation tests for aggregate snapshots and nested value objects;
- compatibility tests for existing wrapper methods when wrappers remain;
- `npm --prefix features/agent-runtime run typecheck`;
- `npm --prefix features/agent-runtime test`.

When a slice touches composition or public facades, also inspect downstream imports from:

- `apps/services/chat-gateway`
- `features/conversation`
- `e2e`

## First Recommended Slice

Start with a small behavior-preserving slice in Runtime Capability or Runtime Material.

Recommended first candidates:

1. `ToolCapabilityProvisioning`
   - verify returned provisioning plans do not expose mutable caller-owned arrays or nested capability snapshots;
   - ensure selected capabilities are read through a domain value object or cloned plan view;
   - add tests for snapshot isolation.

2. `ContextPackage` and `HandoffPackage`
   - verify support/readiness decisions return reusable domain value objects;
   - keep boolean wrappers as compatibility methods;
   - add tests around reload/revision invariants.

3. `RuntimePreparation`
   - verify `RuntimePreparation.acceptMaterialPlan(...)` is the only path that applies prepared material;
   - keep application lifecycle preparer as DTO adaptation and collaborator invocation only.

This order reduces risk because it strengthens existing domain objects before moving more application behavior.
