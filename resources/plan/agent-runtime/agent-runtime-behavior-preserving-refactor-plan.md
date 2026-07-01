# Agent Runtime Behavior-Preserving Refactor Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` while preserving the current module behavior and public contracts.

It operationalizes these planning documents:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [agent-runtime-domain-collaboration-refactor-implementation-plan.md](./agent-runtime-domain-collaboration-refactor-implementation-plan.md)

The purpose is not a rewrite.
The purpose is to move procedural application logic into reusable domain collaborations in small, verified slices.

## Refactor Goals

`agent-runtime` should continue to provide the same runtime capabilities:

- prepare an agent runtime execution;
- assemble context, handoff, capability, policy, and output contract material;
- project tool, skill, MCP, hook, and sandbox configuration into runtime capability;
- evaluate execution confidence and governance gates;
- prepare dynamic workflow collaboration when evidence requires it;
- normalize runtime traces and quality signals;
- support improvement proposals without coupling the domain to provider, CLI, SDK, filesystem, or chat orchestration details.

The refactor should improve the implementation by:

- making domain collaborations explicit through aggregate roots, entities, value objects, policies, and domain services;
- keeping application use-cases thin;
- replacing reusable raw boolean or status checks with domain-named value objects;
- preserving compatibility wrappers when callers still need old helpers;
- keeping factories limited to aggregate root creation and rehydration;
- keeping provider/SDK/CLI/framework concerns outside domain code.

## Boundary Rules

`agent-runtime` owns the runtime domain for AI agent execution.

It must not own:

- conversation intent classification;
- websocket or UI delivery;
- workspace approval UI publication;
- `chat-gateway` run orchestration state;
- `conversation` domain or application internals;
- OpenAI Agents SDK, Strands SDK, CLI, MCP, filesystem, storage, or NestJS details in domain code.

External orchestration belongs to `chat-gateway`.
`agent-runtime` should expose capabilities through inbound ports, read models, and composition entry points.

## Public Compatibility Boundary

The following files should be treated as public compatibility boundaries:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Changing these files may still be valid, but it is a model-change event.
If a public contract must change to complete a refactor slice, stop implementation and explain the proposed contract change first.

## Target Collaboration Contexts

The refactor should converge on the bounded context names already established in the responsibility boundary document.

| Context | Root aggregate | Main collaboration |
|---|---|---|
| Runtime Preparation | `RuntimePreparation` | Determine whether runtime work can become a prepared execution package. |
| Runtime Material | `ContextPackage` | Load, inspect, reuse, reload, and revise runtime context and handoff material. |
| Runtime Capability | `Configuration` | Establish capability, tool, skill, MCP, hook, sandbox, provider projection, and output contract consistency. |
| Runtime Collaboration | `Collaboration` | Shape single-agent, companion-agent, and multi-agent work. |
| Runtime Governance | `Gate` | Decide proceed, pause, approval, review, revision, negotiation, or block. |
| Runtime Execution | `Run` | Represent provider-neutral execution lifecycle, result validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | Normalize runtime events, evidence, traces, and explanations. |
| Runtime Quality | `Assessment` | Evaluate engineering quality, regression, harness metrics, heatmap, and findings. |
| Runtime Improvement | `Proposal` | Propose, review, apply, observe, reject, or roll back runtime improvements. |

These names are design targets, not instructions to mechanically move files.
Move or create files only when the current behavior has a clear domain owner and tests can preserve the behavior.

## DDD Implementation Rules

### Aggregate Roots

Aggregate roots own state transitions and invariants.

Rules:

- mutate internal entities only through the aggregate root;
- keep fields private;
- store cross-aggregate relationships as refs, snapshots, events, or value objects;
- do not expose mutable internal collections;
- side-effect methods return `void`;
- read methods return domain-named value objects, snapshots, refs, or decision objects.

Preferred:

```ts
const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return readiness.toInterruption();
}
```

Compatibility wrapper:

```ts
canPrepareRuntimePackage(): boolean {
  return this.runtimePackageReadiness().canPrepareRuntimePackage();
}
```

### Entities

Entities should provide focused behavior for the aggregate root.
They should not become public orchestration surfaces.

Preferred:

```ts
private ensureReloadTargetsLoadedItem(request: LoadRequest): void {
  if (!this.hasLoadedItem(request.itemRef())) {
    throw new DomainInvariantViolation('Reload request targets unknown context item.');
  }
}

private hasLoadedItem(itemRef: ContextItemRef): boolean {
  return this.items.some((item) => item.matches(itemRef));
}
```

Avoid placing unreadable collection checks directly inside public aggregate methods.

### Value Objects

Use value objects for reusable domain meaning.

Good candidates:

- runtime package readiness;
- handoff reload requirement;
- context coverage;
- capability coverage;
- gate progress;
- execution result validation;
- quality finding severity;
- improvement applicability.

Keep raw booleans and status strings as local implementation details or compatibility wrappers.

### Policies

Policies judge.
They must not mutate aggregate state.

Policies should return decision value objects.

Examples:

- context sufficiency policy;
- capability compatibility policy;
- gate progress policy;
- execution result validation policy;
- quality threshold policy;
- improvement acceptance policy.

### Domain Services

Domain services coordinate multiple aggregate snapshots, refs, policy decisions, or value objects.

Use a domain service when a decision does not naturally belong to one aggregate root.

Examples:

- assessing execution readiness from plan, context package, configuration, handoff, and gates;
- interpreting multi-agent collaboration need from capability coverage, context risk, and trust signals;
- building improvement proposal material from timeline, quality assessment, and capability/context findings.

Domain services should return:

- value objects;
- decision objects;
- aggregate create input;
- domain commands to be applied by an aggregate root.

They should not own aggregate lifecycle state.

### Factories

Factories create or rehydrate aggregate roots only.

Allowed:

```ts
export interface ContextPackageFactory {
  create(input: ContextPackageCreateInput): ContextPackage;
  rehydrate(snapshot: ContextPackageSnapshot): ContextPackage;
}
```

Avoid:

```ts
export interface ContextPackageFactory {
  inspect(input: ContextInspectionInput): ContextFinding[];
}
```

Inspection is a policy or domain service concern.
Factory creation is aggregate root lifecycle concern.

## Control Flow Rules

Use guard clauses instead of `else` blocks when a branch can finish the transition early.

Preferred:

```ts
const validation = resultValidation.validate({
  result,
  contract: configuration.outputContract(),
});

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

This keeps application code readable as a sequence of domain decisions and state transitions.

## Stop Conditions

Stop implementation and explain the required model change if any of these occur:

- a factory needs to return a non-aggregate-root object;
- a policy needs to mutate aggregate state;
- a domain service starts owning aggregate lifecycle state;
- an aggregate root must store another aggregate's internal entities;
- two aggregates require shared mutable state to preserve an invariant;
- public inbound or read-model contracts must change;
- domain code needs provider, SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types;
- current behavior cannot be preserved through a compatibility wrapper;
- a root aggregate becomes a procedural god object rather than a lifecycle owner.

## Execution Phases

### Phase 0. Baseline

Run and record the current baseline:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Exit criteria:

- current test status is known;
- failures, if any, are recorded as baseline failures;
- public compatibility files are identified before changes.

### Phase 1. Classify Remaining Procedural Decisions

Inspect application and domain files for:

- raw reusable boolean checks;
- repeated status-string comparisons;
- application-level business decisions;
- helper functions that should become value objects, policies, domain services, or aggregate root behavior;
- domain files that import adapter/provider/framework concerns.

Candidate areas:

```text
features/agent-runtime/application/use-cases/*
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/chat-runtime-context.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/domain/**/*
```

Exit criteria:

- each candidate is classified before editing;
- ambiguous ownership is marked as a model-review item;
- no mechanical folder move is performed without behavior-preserving tests.

### Phase 2. Replace Reusable Primitive Reads

For each reusable primitive read, introduce a domain-named value object and keep existing primitive helpers as wrappers.

Examples:

- `canPrepareRuntimePackage()` wraps `runtimePackageReadiness()`;
- `requiresReload()` wraps `handoffReloadRequirement()`;
- `hasApprovalRequiredCapability()` wraps `approvalDemand()`;
- `status === 'ready'` becomes a readiness value object.

Exit criteria:

- callers that need reusable domain meaning consume the value object;
- existing callers still compile through compatibility wrappers;
- focused tests prove wrapper compatibility.

### Phase 3. Move Local Invariants Into Aggregate Roots

Move lifecycle rules and invariant checks into aggregate roots.

Examples:

- context reload request targets a known item;
- handoff revision request targets a known missing-evidence item;
- run completion requires an accepted output validation;
- improvement rollback requires an applied proposal;
- collaboration checkpoint targets a known step.

Exit criteria:

- application use-cases no longer enforce aggregate-local invariants;
- invariant failures are explicit domain errors or existing compatible failure objects;
- tests cover valid and invalid transitions.

### Phase 4. Extract Policies From Application Branching

Move judgement logic into policies when it does not mutate state.

Candidate judgements:

- whether context is sufficient;
- whether handoff needs reload or revision;
- whether a tool or MCP capability needs approval;
- whether dynamic collaboration is required;
- whether result validation passes output contract;
- whether a quality finding blocks improvement application.

Exit criteria:

- policies return decision value objects;
- policies do not mutate aggregate state;
- application code applies policy results to aggregate roots.

### Phase 5. Extract Domain Services For Cross-Aggregate Decisions

When a use-case combines multiple aggregate snapshots or policy decisions, introduce a domain service.

Candidate collaborations:

- execution readiness from plan, material, capability, handoff, gates, and clearance;
- dynamic collaboration need from capability coverage, context risk, and trust signals;
- quality assessment from timeline, gate results, and execution outcome;
- improvement proposal preparation from quality findings, observation, capability, and context evidence.

Exit criteria:

- domain service inputs are snapshots, refs, or value objects;
- domain service outputs are value objects, decisions, create inputs, or domain commands;
- aggregate roots still own actual state transitions.

### Phase 6. Align Factories With Aggregate Root Creation

Review existing factories and factory-like helpers.

Allowed factory behavior:

- create an aggregate root;
- rehydrate an aggregate root;
- receive polymorphic lower-level value/entity creation helpers when needed.

Not allowed:

- expose policy accessors;
- expose adapter accessors;
- perform business judgment;
- return decisions or DTO projections as the primary factory result.

Exit criteria:

- each factory has a root aggregate return type;
- business judgment has moved to policy or domain service;
- composition wires concrete factory, policy, and domain service implementations.

### Phase 7. Thin Application Use-Cases

Application use-cases should read like orchestration:

1. load or receive input;
2. rehydrate roots through factories;
3. call domain services and policies;
4. apply decisions to aggregate roots;
5. persist or project outputs.

They should not:

- inspect raw aggregate internals;
- compare reusable status strings directly;
- assemble provider-specific runtime behavior in domain terms;
- coordinate child entities manually.

Exit criteria:

- use-case logic is mostly loading, coordination, persistence, and projection;
- business decisions have clear domain owners;
- public outputs remain unchanged.

### Phase 8. Validate Public Behavior

Run:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

For runtime-preparation-adjacent changes, also run focused tests where available:

```sh
npm --prefix features/agent-runtime test -- chat-runtime-context runtime-preparation-trace agent-runtime-driver
```

Exit criteria:

- feature typecheck passes;
- feature tests pass or known baseline failures are unchanged;
- focused tests for touched domains pass;
- implementation notes record the completed slice.

## Slice Template

Use this template for each refactor slice:

```md
### Slice N. <domain concept>

Problem:

- ...

Change:

- ...

Compatibility:

- ...

Tests:

- ...

Stop condition checked:

- ...
```

## First Safe Work Items

Start with changes that preserve public behavior and improve domain readability locally.

Recommended first slices:

1. Replace remaining raw readiness/status checks in workflow execution preparation with a domain value object.
2. Replace repeated handoff reload, handoff readiness, or approval-demand checks with existing domain value objects where possible.
3. Move unreadable collection checks inside aggregate roots into private intention-revealing methods.
4. Add tests for compatibility wrappers before removing or narrowing any helper.
5. Record each completed slice in [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md).

## Review Questions Before Each Slice

- Which runtime use case does this change support?
- Which bounded context owns the behavior?
- Is the change preserving public behavior?
- Is this aggregate behavior, policy judgment, domain service coordination, factory creation, adapter projection, or application projection?
- Does this introduce a public contract change?
- Can the old helper remain as a compatibility wrapper?
- What focused test proves the behavior did not change?

