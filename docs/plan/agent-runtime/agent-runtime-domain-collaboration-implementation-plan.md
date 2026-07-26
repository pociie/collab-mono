# Agent Runtime Domain Collaboration Implementation Plan

## Purpose

This plan turns the domain collaboration modeling in
[agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md) and
[agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
into an implementation sequence for `features/agent-runtime`.

The refactor must preserve current behavior while making the domain model richer and reducing
procedural application orchestration.

If implementation reveals that the current bounded context model, aggregate ownership, or public
contract cannot support the required behavior, stop the code change and document the model change
before continuing.

## Refactor Intent

`agent-runtime` owns runtime preparation and governance for AI agent execution.
It should not become a conversation router, chat service orchestrator, SDK wrapper, filesystem
adapter, or UI publisher.

The implementation should move toward this shape:

- application use cases orchestrate by loading inputs, invoking domain collaborations, projecting
  outputs, and calling ports;
- domain aggregate roots own state transitions and invariants;
- domain services coordinate aggregate snapshots, policy results, and value objects;
- policies judge permission, sufficiency, compatibility, readiness, trust, quality, and improvement
  eligibility;
- factories create or rehydrate aggregate roots only;
- composition wires concrete factories, policies, domain services, adapters, and provider choices;
- adapters handle SDK, CLI, MCP, filesystem, storage, and framework details.

## Source Documents

Use these documents as the active design source:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
  - responsibility boundary;
  - public runtime use cases;
  - twelve collaboration domains;
  - bounded context candidates;
  - policy needs;
  - aggregate and root candidates.
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
  - interface selection rules;
  - aggregate code pattern;
  - factory return rules;
  - side-effect and query method rules;
  - no-`else` use-case flow rule;
  - examples for entity collaboration inside aggregate roots.
- [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)
  - current safe slices already completed;
  - helper classification;
  - remaining hidden collaborator review.

## Bounded Context Targets

The current twelve collaboration domains should be implemented through these bounded context roots.
The root aggregate is the collaboration entry point for its context.

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Determine whether work can become a prepared runtime package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, reload, and request revision for context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe agent, tool, skill, MCP, hook, sandbox, output contract, approval, and provider-neutral configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, and multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime event and evidence trails. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate context engineering, handoff, tool use, workflow, output contract, and harness quality. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

These bounded contexts are implementation targets, not a command to move every existing file at once.
Move behavior only when its ownership and invariants are clear.

## Non-Negotiable Design Rules

- Preserve public inbound and read-model contracts unless a model-change pause is triggered.
- Keep external consumers on the public facade:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- Do not import `conversation` or `chat-gateway` internals from `agent-runtime`.
- Do not import SDK, CLI, MCP, filesystem, storage, websocket, NestJS, or provider framework types into domain code.
- Store cross-aggregate relationships as refs, snapshots, domain events, or value objects.
- Do not let one aggregate mutate another aggregate's internal entities.
- Factories create or rehydrate aggregate roots only.
- Policies return decision value objects and do not mutate state.
- Domain services return value objects, aggregate create input, or domain commands to be applied by a root.
- Mutating aggregate methods return `void`.
- Query methods return value objects, snapshots, refs, booleans, or immutable read results.
- Prefer guard clauses over nested branching.
- Do not write `else` when the first branch can complete through `return`, `throw`, or a terminal transition.

## Stop Conditions

Stop implementation and explain the model change if any of these occur:

- a factory needs to return something other than an aggregate root;
- a policy needs to mutate an aggregate to produce its result;
- a domain service starts owning aggregate lifecycle state;
- `RuntimePreparation` becomes a generic god object that owns all context, capability, gate, and collaboration internals;
- `Configuration` starts calculating workflow, context, confidence, or quality decisions;
- `Gate` starts calculating all confidence, consensus, approval, quality, and revision logic internally;
- `ContextPackage` and `HandoffPackage` require shared mutable state to preserve an invariant;
- application use-case output cannot be preserved without changing inbound/read-model contracts;
- domain code needs provider, SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types;
- two bounded contexts cannot communicate through refs, snapshots, events, or value objects.

## Implementation Sequence

### Phase 0. Baseline Lock

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Record existing failures separately from refactor failures.
- Inspect the public surface:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
  - `features/agent-runtime/application/ports/inbound/*`

Exit criteria:

- baseline result is known;
- public compatibility boundaries are known;
- no refactor is blamed for pre-existing failures.

### Phase 1. Classify Remaining Procedural Logic

Classify remaining procedural helpers before moving behavior.

Review:

- `application/use-cases/prepare-runtime-execution-use-case.ts`
- `application/runtime-preparation-lifecycle.ts`
- `application/chat-runtime-assembly.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-capability-load-planning.ts`
- `application/context-load-planning.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/tool-runtime/*`
- `application/model-execution/*`

Classification targets:

| Current behavior | Target |
|---|---|
| owns lifecycle transition or invariant | aggregate root method |
| judges sufficiency, compatibility, permission, trust, quality, or eligibility | policy |
| combines several aggregate snapshots or policy decisions | domain service |
| creates or rehydrates a root | factory |
| adapts app DTOs into domain input | application adapter/collaborator |
| converts domain state into public output | application projector/read model |
| touches SDK, CLI, MCP, filesystem, storage, provider, or framework details | adapter or composition |

Exit criteria:

- each reviewed helper has an explicit target classification;
- ambiguous helpers are marked as model-review candidates;
- no mechanical move is done just to match folders.

### Phase 2. Strengthen Runtime Preparation Root

Goal:

- make `RuntimePreparation` the collaboration entry point for preparing a runtime package;
- keep existing `PrepareRuntimeExecution` output unchanged.

Actions:

- Keep `RuntimePreparation` independent from external application DTOs.
- Ensure it only stores refs to `Plan`, `ContextPackage`, `HandoffPackage`, `Configuration`,
  `CapabilityManifest`, `Gate`, and `Clearance`.
- Move preparation lifecycle invariants into the root when they are not merely DTO adaptation.
- Keep app-level projectors and output assembly outside the domain.

Root messages should remain business-oriented:

- `admit(plan): void`
- `attachContextPackage(contextPackage): void`
- `attachHandoffPackage(handoffPackage): void`
- `attachConfiguration(configuration): void`
- `attachCapabilityManifest(manifest): void`
- `applyGate(gate): void`
- `applyClearance(clearance): void`
- `canPrepareRuntimePackage(): boolean`
- `snapshot()`

Do not add generic methods such as `setData`, `resolve`, `process`, or `handle`.

### Phase 3. Separate Runtime Material Collaboration

Goal:

- keep context and handoff material rich enough to support reload-oriented continuation;
- avoid making `RuntimePreparation` own all context/handoff details.

Actions:

- Review `ContextPackage` root methods for context loading, reuse, findings, reload, and sufficiency behavior.
- Keep `HandoffPackage` independent and connected through refs, summaries, and evidence value objects.
- Move only context/handoff rules that protect context material invariants into domain roots.
- Keep filesystem, artifact reader, and session-store details in adapters/application.

Expected root style:

```ts
contextPackage.include(item);
contextPackage.recordFinding(finding);
contextPackage.requestReload(loadRequest);
contextPackage.linkContinuation(handoffPackage.summary());
```

The root should hide low-level collection checks:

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

### Phase 4. Strengthen Runtime Capability Configuration

Goal:

- make `Configuration` the root for safe runtime capability configuration;
- keep SDK and CLI projection outside the domain.

Actions:

- Keep grant, boundary, contract, approval, and provider-neutral capability material as domain concepts.
- Keep environment variables, process execution flags, provider-specific tool registration, and native SDK
  details in application/adapters.
- Ensure domain services prepare `ConfigurationCreateInput`; factories create the `Configuration` root.
- Review hidden collaborator construction in capability services and push replaceable collaborators to
  composition where public compatibility allows it.

Allowed pattern:

```ts
const material = configurationMaterialPreparation.prepare(source);
const configuration = configurationFactory.create(material.toCreateInput());
```

Avoid:

```ts
const configuration = configurationFactory.assessAndCreate(source);
```

### Phase 5. Strengthen Runtime Governance

Goal:

- make `Gate` and `Clearance` express runtime proceed/pause/review/revision/approval decisions without
  swallowing all judgment logic.

Actions:

- Keep signal creation in policy/domain-service collaborators.
- Let `Gate` record signals and gate decisions.
- Let `Clearance` represent execution availability.
- Keep approval UI, websocket publishing, and negotiation session opening outside `agent-runtime`.

Expected collaboration:

```ts
const gateMaterial = gateMaterialPreparation.prepare(signalSource);
const gate = gateFactory.create(gateMaterial);

const clearanceInput = readinessAssessment.assess({
  plan: plan.snapshot(),
  context: contextPackage.snapshot(),
  configuration: configuration.snapshot(),
  gate: gate.snapshot(),
});

const clearance = clearanceFactory.create(clearanceInput);
preparation.applyGate(gate);
preparation.applyClearance(clearance);
```

### Phase 6. Strengthen Runtime Collaboration

Goal:

- make `Collaboration` the root for single-agent, companion, and multi-agent cooperation.

Actions:

- Keep keyword or route-specific branching out of the collaboration root.
- Let evidence policies and services identify role needs.
- Let the root own participant, step, checkpoint, and handoff edge invariants.
- Keep public `DynamicWorkflowPlan` projection in application/read model.

Expected root style:

```ts
collaboration.assignPrimary(participant);
collaboration.assignStep(step);
collaboration.addCheckpoint(checkpoint);
collaboration.requireHandoff(edge);
```

The use case should not manually wire entity references.
The aggregate root should validate that steps reference known participants and checkpoints reference known steps.

### Phase 7. Introduce Runtime Execution Root When Needed

Goal:

- represent provider-neutral execution lifecycle separately from provider drivers.

Actions:

- Identify execution lifecycle state currently scattered through model execution, tool runtime, and driver sessions.
- Add `Run` only when lifecycle invariants are clear.
- Keep OpenAI Agents SDK, Strands SDK, CLI, MCP, filesystem, and process execution in adapters.
- Keep result normalization and contract failure meaning in domain only when provider-neutral.

Expected flow:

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

### Phase 8. Introduce Observation, Quality, And Improvement Roots

Goal:

- keep trace, quality, and improvement decisions reusable without pushing UI or harness implementation into domain.

Actions:

- Use `Timeline` for normalized runtime explanation history.
- Use `Assessment` for quality judgment.
- Use `Proposal` as the root for improvement lifecycle because not every improvement is applied.
- Keep observer UI, harness runner, storage, and dashboard shape outside domain.

Expected improvement lifecycle:

```ts
proposal.markApplicable(decision);
proposal.apply(application);
proposal.observe(effect);
proposal.rollbackWith(rollback);
```

The root owns lifecycle rules.
Application use cases call ports for storage, publishing, or external execution.

### Phase 9. Composition And DIP Cleanup

Goal:

- make replaceable collaborators explicit in composition;
- avoid hidden `new` for policy/service collaborators inside application/domain classes when behavior varies.

Actions:

- Review constructors in `domain/**` and `application/**` for hidden replaceable collaborators.
- Keep compatibility defaults only when required by current public contracts.
- Prefer composition wiring for concrete policies and services.
- Keep factories focused on aggregate root creation and rehydration.

Review commands:

```sh
rg -n "new [A-Z][A-Za-z0-9_]*(Policy|Service|Preparation|Evaluator|Planner|Projector|Factory)\\(" features/agent-runtime/domain features/agent-runtime/application
rg -n "from ['\\\"].*(conversation|chat-gateway)" features/agent-runtime
```

Exit criteria:

- replaceable collaborators are injectable through contracts;
- composition owns concrete implementation choice;
- public facade remains stable.

### Phase 10. Governance And Fitness Follow-Up

Goal:

- make the refactor repeatable and enforceable.

Add or update fitness checks for:

- domain cannot import application/adapters/framework/provider code;
- `agent-runtime` cannot import `conversation` or `chat-gateway` internals;
- factories in domain return aggregate roots only;
- domain services do not live in adapters/application folders;
- domain roots do not expose mutable collections;
- public consumers import through facade files rather than deep domain paths where possible;
- no provider SDK, CLI, MCP, filesystem, NestJS, websocket, or storage types in domain.

These checks can live under the project-level `fitness/` directory when the governance layer is ready.

## Code Pattern Guidance

### Aggregate Root Method Shape

Use concrete aggregate roots with private fields and intention-revealing methods.

```ts
export class ContextPackage {
  private constructor(
    private readonly id: ContextPackageId,
    private readonly items: ContextItem[],
    private readonly findings: ContextFinding[],
    private readonly events: DomainEvent[],
  ) {}

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
    this.events.push(new ContextReloadRequested(this.id, loadRequest));
  }

  gaps(): readonly ContextGap[] {
    return this.findings
      .map((finding) => finding.toGap())
      .filter((gap): gap is ContextGap => gap !== undefined);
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

### Entity Collaboration Shape

Internal entities provide focused behavior.
The root coordinates transitions.

```ts
export class Collaboration {
  assignStep(step: Step): void {
    this.ensureStepParticipantExists(step);
    this.ensureStepIsNotDuplicated(step);
    this.steps.push(step);
  }

  private ensureStepParticipantExists(step: Step): void {
    if (!this.hasParticipant(step.participantRef())) {
      throw new DomainInvariantViolation('Step references unknown participant.');
    }
  }

  private hasParticipant(ref: ParticipantRef): boolean {
    return this.participants.some((participant) => participant.matches(ref));
  }
}
```

### Use-Case Flow Shape

Use cases should read as a sequence of domain collaboration calls.

```ts
const material = configurationMaterialPreparation.prepare(source);
const configuration = configurationFactory.create(material.toCreateInput());

const gateInput = gateMaterialPreparation.prepare(signalSource);
const gate = gateFactory.create(gateInput);

preparation.attachConfiguration(configuration);
preparation.applyGate(gate);

if (!preparation.canPrepareRuntimePackage()) {
  return preparationProjector.interruption(preparation.snapshot());
}

return preparationProjector.package(preparation.snapshot());
```

Avoid mixing DTO adaptation, domain judgment, provider projection, and state transition inside the same method.

## Verification

Run after each safe slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Add focused tests for each moved rule:

- aggregate invariant tests;
- policy decision tests;
- domain service result tests;
- composition wiring tests when collaborators become injectable;
- public output compatibility tests when application use cases are touched.

## Current First Implementation Candidates

Based on the latest state, start with small behavior-preserving slices:

1. Review remaining hidden collaborator construction in `domain/**` and `application/**`.
2. Prefer explicit composition wiring where behavior varies.
3. Keep compatibility defaults only when removing them would change public API.
4. Keep projectors in application when they only convert domain snapshots to public read models.
5. Avoid moving `DynamicWorkflowPlanProjector` into domain.
6. Avoid moving provider/environment projection in `runtime-tool-projection.ts` into domain.
7. Inspect `tooling` and `handoff` policies for hidden default policy construction before changing public facade exports.

## Completion Criteria

This refactor track is complete when:

- runtime preparation, material, capability, collaboration, governance, execution, observation, quality,
  and improvement behavior is expressed through bounded context roots or explicit domain services/policies;
- application use cases no longer contain reusable business judgment that belongs in domain;
- composition owns concrete collaborator choice;
- factories return only aggregate roots;
- public inbound/read-model contracts remain compatible;
- provider, SDK, CLI, MCP, filesystem, storage, websocket, and framework details remain outside domain;
- `features/agent-runtime` does not depend on `features/conversation` or `apps/services/chat-gateway` internals;
- typecheck and tests pass.
