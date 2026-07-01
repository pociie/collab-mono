# Agent Runtime Bounded Context Aggregate Refactor Plan

## Purpose

This plan turns the current `agent-runtime` responsibility and collaboration design into an implementation-oriented refactor plan.

It is based on:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to preserve the current runtime behavior while making domain collaboration clearer.
Application use cases should become thin coordinators, and domain aggregate roots should express the reusable collaborations.

If a refactor requires changing a public inbound contract, read model contract, or bounded-context ownership, stop implementation and document the model change before continuing.

## Refactor Position

`features/agent-runtime` owns the runtime domain for AI agent execution.

It should express:

- runtime work planning;
- runtime preparation;
- runtime material loading and continuation;
- runtime capability and execution configuration;
- dynamic agent collaboration;
- runtime governance and decision gates;
- provider-neutral execution lifecycle;
- observation and trace normalization;
- quality assessment;
- improvement proposal lifecycle.

It must not own:

- conversation intent classification;
- chat websocket delivery;
- workspace approval UI publication;
- chat-gateway orchestration state;
- provider SDK, CLI, MCP, filesystem, storage, or framework behavior inside domain code.

## Current Problem

The module already contains many useful domain objects, but some collaboration is still too procedural.

Common symptoms:

- application use cases assemble several domain concepts by hand;
- root aggregates expose raw booleans or status strings that other collaborators reuse as decisions;
- factories sometimes risk becoming "decision makers" instead of root creators;
- policies, services, and aggregate roots are not always separated by responsibility;
- some bounded contexts are visible as folders, but their collaboration interface is not yet explicit;
- context, handoff, confidence, governance, quality, and improvement decisions can be re-derived in multiple places.

The refactor should not mechanically move files.
It should first identify which collaboration owns the behavior, then make that collaboration visible through a root aggregate, value object, policy, domain service, or factory.

## Target Bounded Contexts

The earlier twelve responsibility areas should be implemented through fewer bounded contexts where collaboration pressure is high.
Each bounded context has one root aggregate entry point.

| Bounded context | Root aggregate | Participating aggregates | Collaboration offered by the root |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, attach preparation material, apply readiness/governance results, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load material, inspect sufficiency, request reload, carry continuation material, and express handoff revision needs. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish agent/tool/skill/MCP/hook/sandbox/output-contract/provider-neutral execution capability. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion-agent, or multi-agent work from evidence and capability coverage. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Apply decision signals, approval requirements, revision requests, review needs, and blocking decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure interpretation, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence trails, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate quality signals, harness metrics, regressions, findings, and heatmap state. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, and roll back runtime improvements. |

These roots are target collaboration entry points.
They do not require every participating aggregate to be stored inside the root.
Cross-aggregate relationships should use refs, snapshots, events, or value objects.

## Aggregate Collaboration Rules

### Root Ownership

- A bounded context exposes one root aggregate as the collaboration entry point.
- External use cases should not mutate entities directly.
- Entities are owned by their aggregate root.
- A root may inspect another aggregate through public behavior or store its ref.
- A root must not store or mutate another aggregate's internal entity.

### Method Return Rules

- Mutating aggregate methods return `void`.
- Non-mutating aggregate methods return a domain-named value object, snapshot, reference, or decision object.
- Reusable decisions should not be exposed only as booleans.
- Existing boolean methods may remain as compatibility wrappers.
- Public read methods should answer domain questions, not expose internal data structures.

Preferred:

```ts
const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return readiness.toInterruption();
}

preparation.preparePackage();
```

Compatibility wrapper:

```ts
canPrepareRuntimePackage(): boolean {
  return this.runtimePackageReadiness().canPrepareRuntimePackage();
}
```

### Branching Rule

Use guard clauses instead of `else`.

Preferred:

```ts
const validation = runResultValidation.validate(result);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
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

### Invariant Rule

Do not leave low-level collection checks in public aggregate methods.
Express them as private methods with domain language.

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

## Factory, Policy, And Domain Service Rules

### Factory

Factories create or rehydrate aggregate roots only.
They may receive lower-level creation helpers for entities or value objects, but the public factory contract should return the root aggregate.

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

Compatibility judgment belongs to a policy or domain service.

### Policy

Policies judge one decision and do not mutate state.
They return decision value objects.

Examples:

- `PreparationCompletenessPolicy`
- `ContextSufficiencyPolicy`
- `CapabilityCompatibilityPolicy`
- `CollaborationNeedPolicy`
- `GateDecisionPolicy`
- `ResultValidationPolicy`
- `QualityRegressionPolicy`
- `ImprovementEligibilityPolicy`

### Domain Service

Domain services coordinate multiple aggregate snapshots, policy decisions, or value objects.
They return:

- a domain value object;
- an aggregate create input;
- a command object that can be applied to an aggregate root.

They should not own aggregate lifecycle state.

Examples:

- execution readiness assessment;
- context recovery planning;
- handoff revision interpretation;
- collaboration shape assessment;
- quality assessment preparation;
- improvement candidate preparation.

## Context-Specific Design Notes

### Runtime Preparation

Root: `RuntimePreparation`

Key responsibilities:

- admit a `Plan`;
- attach material refs for capability, context, handoff, configuration, gate, and clearance;
- record preparation issues;
- expose readiness as a domain value object;
- prepare a runtime package only when policy results allow it.

Important policies:

- required material policy;
- readiness policy;
- package preparation policy.

Important invariants:

- a preparation cannot be ready without admitted work;
- configuration must exist before package preparation;
- blocked clearance prevents package preparation;
- gate results are recorded by ref or value object, not by mutating gate internals.

### Runtime Material

Root: `ContextPackage`

Key responsibilities:

- include loaded context items;
- record context findings;
- request reload for known material;
- connect continuation and handoff material through refs or snapshots;
- expose sufficiency, coverage, and reload needs as value objects.

Important policies:

- context budget policy;
- sufficiency policy;
- stale or risky material policy;
- handoff reload/revision policy.

Important invariants:

- reload requests target known material;
- findings target known material;
- handoff continuation uses snapshots or refs, not another aggregate's mutable internals.

### Runtime Capability

Root: `Configuration`

Key responsibilities:

- accept capability manifest material;
- represent grants, approvals, boundaries, output contract, and provider-neutral projection;
- expose approval requirement and provider projection as domain value objects;
- keep SDK/CLI specific projection outside the domain.

Important policies:

- capability compatibility policy;
- approval exposure policy;
- sandbox boundary policy;
- output contract compatibility policy.

Important invariants:

- execution configuration cannot grant a capability not present in the manifest;
- write authority must be constrained by runtime boundary;
- provider-specific settings must not leak into domain objects.

### Runtime Collaboration

Root: `Collaboration`

Key responsibilities:

- register participants;
- assign steps;
- add checkpoints;
- link handoff or review obligations by ref;
- expose workflow composition and agent usage as value objects.

Important policies:

- collaboration need policy;
- registered coverage policy;
- companion or multi-agent policy;
- checkpoint gate policy.

Important invariants:

- steps reference known participants;
- checkpoints reference known steps;
- handoff links reference known collaboration points;
- root does not mutate capability, context, handoff, or gate internals.

### Runtime Governance

Root: `Gate`

Key responsibilities:

- record signals;
- record clearance or revision decisions;
- expose gate progress as a decision value object;
- preserve why execution proceeds, pauses, revises, negotiates, or blocks.

Important policies:

- signal acceptance policy;
- revision request policy;
- clearance policy;
- approval or review escalation policy.

Important invariants:

- gate cannot settle without required signals;
- contradictory decisions must be rejected or represented explicitly;
- gate records policy decisions but does not calculate unrelated confidence or quality itself.

### Runtime Execution

Root: `Run`

Key responsibilities:

- start execution from prepared material;
- record provider-neutral lifecycle;
- validate result against the configuration contract;
- fail, retry, complete, or cancel;
- publish execution events for observation.

Important policies:

- result validation policy;
- retry policy;
- failure interpretation policy;
- cancellation policy.

Important invariants:

- a run cannot complete before it starts;
- result validation failure causes failure or retry before completion;
- provider-native events are normalized before entering the root.

### Runtime Observation

Root: `Timeline`

Key responsibilities:

- record normalized events;
- connect events to run, gate, context, and handoff refs;
- expose evidence trail and trace summary as value objects;
- preserve ordering and correlation.

Important policies:

- event normalization policy;
- evidence correlation policy;
- trace retention policy.

Important invariants:

- timeline entries are append-only;
- entries must carry a correlation ref;
- provider-native event payloads are not domain state.

### Runtime Quality

Root: `Assessment`

Key responsibilities:

- evaluate observations;
- record quality signals;
- calculate harness metrics and heatmap state;
- expose findings and regression decisions.

Important policies:

- quality gate policy;
- regression policy;
- harness metric policy;
- finding severity policy.

Important invariants:

- assessment is based on observation snapshots, not mutable timeline internals;
- metric calculations preserve their input evidence;
- quality findings use domain language and are not raw log strings.

### Runtime Improvement

Root: `Proposal`

Key responsibilities:

- propose an improvement from quality and observation evidence;
- review or reject the proposal;
- apply an accepted proposal;
- observe post-apply effect;
- roll back an applied proposal when needed.

Important policies:

- improvement eligibility policy;
- auto-apply policy;
- rollback availability policy;
- post-apply observation policy.

Important invariants:

- rejected proposals cannot be applied;
- rollback targets a known applied improvement;
- proposal lifecycle is preserved even if no application happens.

## Implementation Phases

### Phase 0. Baseline

Run and record:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Confirm compatibility boundaries:

- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`
- `features/agent-runtime/application/ports/inbound/*`

### Phase 1. Inventory Current Use-Case Fields

For each public use case, classify request and output fields:

- aggregate root input;
- entity input;
- value object input;
- policy input;
- domain service input;
- factory create input;
- adapter projection;
- public read-model projection.

Do not add fields to a large DTO before deciding which collaboration owns them.

### Phase 2. Stabilize Root Read Contracts

Find root methods that expose reusable decisions as raw primitives.

Refactor them into value objects while keeping wrappers.

Examples:

- `canPrepareRuntimePackage()` wraps `runtimePackageReadiness()`;
- `requiresApproval()` wraps `approvalRequirement()`;
- `hasSuccessfulEvidence()` wraps an evidence coverage value object;
- `canApply()` wraps a proposal lifecycle value object.

### Phase 3. Move Invariants Into Roots

For each aggregate root:

- make fields private;
- move collection checks into private methods;
- require mutating methods to return `void`;
- ensure public entity mutation happens only through the root.

### Phase 4. Extract Policies

Move reusable judgments out of application use cases and factories.

Target judgment categories:

- context sufficiency;
- handoff revision need;
- capability compatibility;
- dynamic collaboration need;
- gate progress;
- execution result validation;
- quality regression;
- improvement eligibility.

### Phase 5. Extract Domain Services

Create domain services only when a collaboration needs multiple aggregate snapshots or policy results.

Good candidates:

- execution readiness assessment;
- context recovery planning;
- collaboration shape assessment;
- quality assessment preparation;
- improvement candidate preparation.

### Phase 6. Keep Factories Narrow

For each bounded context root, define a factory that only creates or rehydrates that root.

Do not let factories:

- judge sufficiency;
- select policies;
- call adapters;
- expose service shortcuts;
- return decision objects instead of aggregate roots.

Composition may wire concrete factories, policies, and services.
Domain factory contracts should remain stable and domain-named.

### Phase 7. Thin Application Use Cases

Refactor application use cases toward this shape:

```ts
const plan = planFactory.create(planInput);
const configuration = configurationFactory.create(configurationInput);
const contextPackage = contextPackageFactory.create(contextInput);

const readiness = readinessAssessment.assess({
  plan: plan.snapshot(),
  configuration: configuration.snapshot(),
  contextPackage: contextPackage.snapshot(),
});

if (!readiness.accepted()) {
  return readiness.toInterruptionOutput();
}

const preparation = preparationFactory.create(readiness.toPreparationInput());
preparation.preparePackage();

return runtimePreparationProjection.toOutput(preparation);
```

The use case may coordinate collaborators, but it should not reimplement the policy decisions.

### Phase 8. Add Governance Checks

Add or update fitness checks when practical:

- domain must not import SDK, CLI, MCP, filesystem, storage, NestJS, `conversation`, or `chat-gateway`;
- factories return aggregate roots only;
- mutating root methods return `void`;
- root public read methods do not expose mutable arrays or internal entities;
- application use cases do not instantiate concrete domain service implementations directly;
- composition is the place for concrete policy/service/factory wiring.

## Stop Conditions

Pause and explain before continuing if:

- a public inbound/read-model contract must change;
- a bounded context root cannot preserve current behavior;
- two aggregates need shared mutable state;
- a factory needs to return a non-root object;
- a policy needs to mutate aggregate state;
- a domain service starts storing lifecycle state;
- domain code needs adapter/framework/provider imports;
- a root becomes a god object that owns every participating aggregate's internals.

## Validation

For each refactor slice:

1. Add or update focused domain tests.
2. Keep compatibility wrapper tests when wrappers remain.
3. Run targeted tests for the changed context.
4. Run:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

5. Record what moved from application logic into domain collaboration.
6. Record any remaining procedural logic that needs a later slice.

## Expected Outcome

After the refactor:

- `agent-runtime` keeps its existing public behavior;
- use cases coordinate rather than own business judgment;
- bounded context roots expose domain collaboration methods;
- factories create or rehydrate roots only;
- policies and domain services carry reusable judgment;
- aggregate reads return domain-named objects instead of reusable primitive decisions;
- SDK/CLI/MCP/filesystem/provider concerns remain in adapters or composition;
- future runtime features can be added by extending collaboration objects rather than growing procedural use cases.
