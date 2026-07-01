# Agent Runtime Behavior-Preserving Domain Refactor Plan

## Purpose

This document defines a behavior-preserving refactor plan for
`features/agent-runtime`.

The goal is to keep the current runtime behavior and public contracts working
while moving procedural application logic into reusable domain collaborations.

Use this plan with:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-aggregate-collaboration-refactor-plan.md](./agent-runtime-aggregate-collaboration-refactor-plan.md)
- [agent-runtime-domain-collaboration-refactor-work-plan.md](./agent-runtime-domain-collaboration-refactor-work-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

If implementation shows that the current model is insufficient, stop the code
change and explain the required model change before continuing.

## Refactor Position

`agent-runtime` owns the runtime domain for AI agent execution.

It should provide capabilities such as:

- preparing runtime work;
- evaluating runtime capability, material, and governance;
- preparing context and handoff material;
- preparing single-agent, companion-agent, or multi-agent collaboration;
- configuring tools, skills, MCP, hooks, sandbox, and output contracts;
- executing prepared runtime requests through provider-neutral contracts;
- observing runtime traces and quality signals;
- proposing, applying, rejecting, or rolling back runtime improvements.

It should not own:

- conversation intent classification;
- websocket or chat client publication;
- workspace approval UI;
- chat service orchestration;
- concrete OpenAI, Strands, CLI, MCP, filesystem, storage, or NestJS details
  inside domain objects;
- imports from `conversation` or `chat-gateway` internals.

`chat-gateway` should orchestrate feature modules.
`conversation` and `agent-runtime` should not depend on each other directly.

## Non-Negotiable Rules

### Preserve Behavior

- Keep public inbound contracts and read model shapes stable unless a model
  change is explicitly reviewed first.
- Keep existing tests passing.
- Add new tests for newly introduced value objects, aggregate seams, policies,
  or domain services.
- Prefer compatibility wrappers when replacing raw booleans or procedural
  helper functions.

### Keep Application Use Cases Thin

Application use cases may:

- load input through inbound ports, repositories, or adapter contracts;
- call factories to create or rehydrate aggregate roots;
- call policies and domain services;
- ask aggregate roots to transition;
- project domain state into output DTOs or read models;
- call outbound ports.

Application use cases should not:

- directly own domain invariants;
- decide readiness, sufficiency, approval, confidence, quality, or collaboration
  need through inline branching;
- directly instantiate concrete policies or domain services;
- mutate entities that belong to an aggregate root;
- pass provider-specific SDK, CLI, MCP, filesystem, storage, or framework
  objects into domain objects.

### Keep Factories Narrow

Factory contracts create or rehydrate aggregate roots only.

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
  policy(): ConfigurationPolicy;
}
```

Judgment belongs to policies or domain services.
Factories receive already-decided creation material and return aggregate roots.

### Keep Policies Pure

Policies judge and return value objects.
Policies must not mutate aggregate state.

Examples:

- context sufficiency policy;
- capability coverage policy;
- configuration compatibility policy;
- readiness policy;
- gate decision policy;
- result validation policy;
- quality threshold policy;
- improvement eligibility policy.

### Keep Aggregate Roots Responsible For Transitions

Aggregate roots own state transitions and invariants.

Rules:

- fields are private;
- mutable entities are owned by the root;
- mutating public methods return `void`;
- query methods return domain-named value objects, snapshots, refs, or decision
  objects;
- reusable public boolean reads should become value objects, with the old boolean
  method kept only as a compatibility wrapper when needed;
- internal collection checks should be hidden behind intention-revealing private
  methods;
- one aggregate must not mutate another aggregate's internal entity.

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
  throw new Error('Reload request targets unknown context item.');
}
```

### Prefer Guard Clauses

Use cases and domain services should express single-direction progress.
Avoid `else` when the alternative path can return early.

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

## Target Collaboration Contexts

The following bounded contexts are design targets.
They are not a command to move files mechanically.
Move behavior only when ownership and invariants are clear.

| Bounded context | Root aggregate | Participating material | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Prepare executable runtime material and decide whether runtime execution can be packaged. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, recover, reload, and revise context or continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tools, skills, MCP, hooks, sandbox, output contract, approval, and provider-neutral projection. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Express single-agent, companion-agent, or multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approve, review, revise, negotiate, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result, failure, retry, and contract validation. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, explanation data, evidence trails, and trace history. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, harness metrics, heatmaps, and findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

## Public Surface Boundaries

The following surfaces should be treated as compatibility boundaries:

- `features/agent-runtime/index.ts`
- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`
- `features/agent-runtime/application/ports/inbound/*`

Internal refactors should not require `chat-gateway` to import deeper
`agent-runtime` internals.

If `chat-gateway` needs a new behavior, expose it through an inbound port or
public read model, not through domain/application internals.

## Work Protocol

Each refactor slice should follow this loop:

1. Confirm the relevant public behavior and tests.
2. Identify the current application helper, domain function, or procedural
   branch to refactor.
3. Classify the behavior:
   - aggregate root transition;
   - entity behavior;
   - value object;
   - policy;
   - domain service;
   - factory;
   - projector/read model;
   - adapter/composition concern.
4. If classification is ambiguous, stop and write a model-change explanation.
5. Introduce the smallest domain seam that preserves existing outputs.
6. Keep old function names as compatibility wrappers when public or widely used.
7. Add focused tests for the new domain behavior.
8. Run verification.
9. Record the completed slice in the relevant plan or classification note.

## Implementation Phases

### Phase 0. Baseline And Inventory

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Record existing failures before making changes.
- List application helpers and current public exports.

Key files to classify first:

- `application/use-cases/prepare-runtime-execution-use-case.ts`
- `application/chat-runtime-assembly.ts`
- `application/chat-runtime-manifest.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-preparation-trace-projector.ts`
- `application/runtime-capability-load-planning.ts`
- `application/context-load-planning.ts`
- `application/runtime-driver-session.ts`

Exit criteria:

- Baseline behavior is known.
- Current helper responsibilities are classified.
- No code move happens before classification.

### Phase 1. Safe Value Object Seams

Start with existing aggregate roots and domain objects that expose raw reusable
decisions.

Tasks:

- Find public methods such as `can...`, `has...`, `needs...`, `requires...`, or
  `is...`.
- Decide whether the result is a local private helper or reusable domain meaning.
- For reusable meaning, introduce a domain-named value object.
- Keep old boolean methods as compatibility wrappers.
- Update internal consumers to prefer the value object when practical.

Examples already aligned with this direction:

- `ContinuationAvailability`;
- `ConsensusCandidateProfile`;
- `ProposalSettlement`;
- `QualityProfileState`.

Exit criteria:

- Domain meaning becomes reusable without changing external behavior.
- Tests cover the value object behavior.

### Phase 2. Runtime Preparation Root Strengthening

Refactor preparation-related procedural logic into a root-centered
collaboration.

The root should not own every participating aggregate.
It should keep refs, snapshots, and value object decisions.

Tasks:

- Identify preparation material currently assembled in application code.
- Introduce or strengthen `RuntimePreparation` methods that express:
  - admitting a plan;
  - attaching material;
  - attaching configuration;
  - applying gate and clearance decisions;
  - reporting runtime package readiness.
- Move only behavior whose invariants clearly belong to preparation.

Exit criteria:

- `PrepareRuntimeExecution` reads as orchestration:
  load material, call domain services/policies, ask root to transition, project
  output.
- Public output remains compatible.

### Phase 3. Runtime Material

Focus on `ContextPackage` and `HandoffPackage`.

Tasks:

- Separate context sufficiency, reload, recovery, and revision decisions into
  value objects and policies.
- Ensure handoff evidence gate results lead to reload/revision-oriented domain
  material instead of warning-only output.
- Keep continuation reload-oriented rather than summary-patch-oriented.

Exit criteria:

- Context deficiency and handoff deficiency are expressed as domain material
  decisions.
- Application code does not inspect context/handoff internal collections.

### Phase 4. Runtime Capability

Focus on `CapabilityManifest` and `Configuration`.

Tasks:

- Keep candidate capabilities in `CapabilityManifest`.
- Keep execution permissions and output contract constraints in `Configuration`.
- Move compatibility and authorization decisions into policies or domain
  services.
- Keep SDK/CLI projection outside domain objects.

Exit criteria:

- Domain uses provider-neutral capability/configuration concepts.
- OpenAI Agents SDK, Strands SDK, CLI, MCP, filesystem, and sandbox mechanics
  remain in adapters/composition.

### Phase 5. Runtime Collaboration

Focus on dynamic workflow, companion turns, and sub-agent cooperation.

Tasks:

- Replace keyword-oriented role decisions with evidence-oriented collaboration
  decisions.
- Model participants, steps, checkpoints, and handoff edges as entities or refs
  owned by the collaboration root.
- Keep workflow materialization output compatible.
- Stop and explain if current dynamic workflow model cannot express the needed
  lifecycle without new root semantics.

Exit criteria:

- Application code no longer wires workflow internals through ad hoc branching.
- Single-agent, companion-agent, and multi-agent decisions share collaboration
  language.

### Phase 6. Runtime Governance

Focus on gates, clearance, approval, revision, review, negotiation, and blocking.

Tasks:

- Express gate progress and clearance through domain decision objects.
- Move raw string/status branching out of application use cases where possible.
- Ensure policies judge and roots transition.
- Keep approval UI and publication outside `agent-runtime`.

Exit criteria:

- Runtime governance can explain why execution proceeds, pauses, reviews,
  revises, negotiates, or blocks.
- Application code consumes decision value objects instead of re-deriving
  reasons from primitive flags.

### Phase 7. Runtime Execution And Observation

Do not introduce `Run` or `Timeline` as heavy roots unless the current behavior
requires stored lifecycle state.

Tasks:

- Inspect driver session and event normalization code.
- Classify execution lifecycle behavior versus projection behavior.
- Keep provider-specific event shapes out of domain.
- Introduce roots only if lifecycle invariants are actually being protected.

Stop condition:

- If a new provider-neutral lifecycle is required, write a model-change
  proposal before implementation.

Exit criteria:

- Execution and observation responsibilities are separated.
- Projection-only code remains projection code.

### Phase 8. Runtime Quality And Improvement

Focus on `Assessment` and `Proposal`.

Tasks:

- Keep `Proposal` as the improvement lifecycle root.
- Treat quality evaluation as `Assessment`-centered.
- Keep compatibility seams only where needed.
- Ensure auto-apply decisions are policy outputs.
- Ensure apply/reject/rollback are root transitions.

Exit criteria:

- Improvement lifecycle is explicit and testable.
- Quality findings and improvement decisions are not scattered through
  application helpers.

### Phase 9. Facade, Composition, And Governance

Tasks:

- Ensure external modules consume public facade files only.
- Move concrete assembly to composition.
- Keep domain factories, policies, and domain services injected through
  application/composition contracts.
- Add or update fitness checks when import or construction rules can be
  automated.

Exit criteria:

- `chat-gateway` consumes `agent-runtime` through public inbound/read-model/
  composition surfaces.
- `conversation` and `agent-runtime` do not directly depend on each other.
- Domain internals are not imported by external modules.

## Stop Conditions

Stop implementation and explain the required model change when:

- a new aggregate root is required but its lifecycle cannot be validated by
  current tests or use cases;
- an existing public output contract must change;
- a helper cannot be classified as aggregate behavior, policy, domain service,
  factory, projector, adapter, or composition concern;
- one root starts to become a god aggregate that owns all participating objects;
- provider-specific SDK/CLI concepts appear necessary inside domain objects;
- `agent-runtime` would need to import `conversation` or `chat-gateway` internals;
- a required decision is conversation intent or chat-service orchestration rather
  than runtime domain behavior.

## Validation

Run after each safe slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

For targeted slices, run focused tests first, then the full module suite.

Review questions:

- Did behavior stay compatible?
- Is the application use case thinner?
- Does a root aggregate own the state transition?
- Is a policy judging without mutating?
- Is a domain service coordinating multiple snapshots or policy results rather
  than owning lifecycle state?
- Does a factory return an aggregate root only?
- Do public read methods return domain value objects, snapshots, refs, or
  decisions instead of reusable raw primitives?
- Are cross-aggregate relationships expressed through refs, snapshots, events,
  or value objects?
- Did provider/framework details stay out of domain code?

## First Concrete Work Slice

Start with a no-risk inspection slice:

1. Run baseline verification.
2. Classify the listed application helpers.
3. Identify the next raw reusable decision method in `domain/**`.
4. Introduce a value object seam only if it preserves behavior.
5. Add focused tests.
6. Run full `agent-runtime` verification.
7. Update the classification note with the completed slice.

Do not start by moving entire directories.
The first implementation should be small enough to revert mentally and verify
quickly.
