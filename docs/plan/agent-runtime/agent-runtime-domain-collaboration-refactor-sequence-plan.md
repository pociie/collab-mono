# Agent Runtime Domain Collaboration Refactor Sequence Plan

## Purpose

This document defines the next behavior-preserving refactor sequence for
`features/agent-runtime`.

The refactor must keep current runtime behavior and public contracts intact while
moving procedural application logic toward richer domain collaboration.

Reference documents:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-collaboration-refactor-operating-plan.md](./agent-runtime-domain-collaboration-refactor-operating-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)
- [hexagonal-module-design skill](../../skills/hexagonal-module-design/SKILL.md)

## Refactor Goal

`agent-runtime` should expose agent execution capabilities through application
inbound ports while domain objects express reusable runtime collaboration.

The target is not to create more folders or mirror current helper classes.
The target is to let bounded-context roots, value objects, policies, domain
services, and factories carry the domain meaning currently scattered across
application helper functions and use-cases.

Application use-cases should become thin:

1. load state and external material through ports;
2. delegate judgment to policies or domain services;
3. ask aggregate roots to perform state transitions;
4. persist results;
5. project public outputs.

## Non-Negotiable Boundary

`agent-runtime` owns:

- runtime preparation for agent execution;
- runtime material such as context packages and handoff packages;
- runtime capability and execution configuration;
- runtime collaboration and dynamic workflow planning;
- runtime governance through gates, confidence, consensus, and review;
- provider-neutral execution lifecycle concepts;
- observation, quality assessment, and improvement proposal lifecycle.

`agent-runtime` must not own:

- conversation intent classification;
- websocket or UI publication;
- chat service run orchestration;
- workspace approval UI;
- concrete OpenAI, Strands, CLI, MCP, filesystem, NestJS, storage, or websocket
  details inside the domain layer;
- imports from `conversation` or `chat-gateway` internals.

## Public Contract Preservation

The following public surfaces must remain compatible during this refactor:

```text
features/agent-runtime/index.ts
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/runtime-orchestration.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

If a change requires altering these contracts, stop implementation and write a
model-change proposal first.

## Target Bounded Contexts

The current responsibility analysis identifies these collaboration boundaries.
Each boundary has one root entry point for external domain collaboration.

| Bounded context       | Root aggregate       | Participating material                                                           | Collaboration responsibility                                                                |
| --------------------- | -------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Runtime Preparation   | `RuntimePreparation` | `Plan`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether a task can become a runtime package and record preparation state.            |
| Runtime Material      | `ContextPackage`     | `ContextPackage`, `HandoffPackage`                                               | Load, reuse, reload, revise, and continue execution material.                               |
| Runtime Capability    | `Configuration`      | `CapabilityManifest`, tool/skill/MCP/hook/sandbox material                       | Express provider-neutral capability and execution configuration.                            |
| Runtime Collaboration | `Collaboration`      | participants, steps, checkpoints, capability coverage, gates                     | Represent single-agent, companion, and multi-agent workflow collaboration.                  |
| Runtime Governance    | `Gate`               | `Gate`, `Clearance`, confidence, consensus, assessment signals                   | Decide proceed, block, approval, revision, or review outcomes.                              |
| Runtime Execution     | `Run`                | configuration, gate result, execution events                                     | Represent provider-neutral execution lifecycle, validation, failure, retry, and completion. |
| Runtime Observation   | `Timeline`           | normalized runtime events and evidence trail                                     | Normalize execution/preparation events into inspectable observation history.                |
| Runtime Quality       | `Assessment`         | timeline, findings, metrics, gates                                               | Evaluate quality signals, regressions, heatmaps, and harness metrics.                       |
| Runtime Improvement   | `Proposal`           | assessment, observation, affected runtime material                               | Manage proposal, review, apply, reject, observe, and rollback lifecycle.                    |

The refactor should not force all participating objects into one large aggregate.
Cross-aggregate collaboration must use refs, snapshots, domain events, or
domain-named value objects.

## DDD Role Rules

### Aggregate Root

- Owns state transitions and invariants.
- Mutating public methods return `void`.
- Public read methods return domain-named value objects, snapshots, refs, or
  decision objects.
- Does not expose mutable internal entities or collections.
- Does not store or mutate another aggregate's internal entity.
- Uses private intention-revealing methods for collection checks and invariant
  checks.

### Entity

- Belongs to exactly one aggregate root.
- Is mutated only through the owning root.
- Provides small role-based methods that help the root express collaboration.

### Value Object

- Is immutable.
- Carries reusable domain meaning such as readiness, requirement, boundary,
  evidence, score, coverage, expectation, or reference.
- Is preferred over raw booleans or raw strings when a read result is reused
  inside the module.

### Policy

- Judges permission, sufficiency, compatibility, risk, confidence, approval, or
  quality.
- Must not mutate aggregate state.
- Returns a decision value object.
- May vary by preset, workspace, team, runtime option, or execution mode.

### Domain Service

- Coordinates multiple aggregate snapshots, refs, value objects, or policy
  results.
- Does not own lifecycle state.
- Returns a value object, decision object, or aggregate create input.

### Factory

- Creates or rehydrates aggregate roots only.
- Does not provide policy accessors, service accessors, or orchestration
  shortcuts.
- May receive smaller creation helpers for owned entities/value objects.
- Concrete factory wiring belongs in composition.

## Code Pattern Rules

Use guard clauses and one-directional progress.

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

Avoid `else` branches when a guard clause can finish the alternative path.

Move hard-to-read collection checks into private methods.

Preferred:

```ts
class ContextPackage {
  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetIsKnown(loadRequest);
    this.reloadRequests.push(loadRequest);
  }

  private ensureReloadTargetIsKnown(loadRequest: LoadRequest): void {
    if (!this.hasItem(loadRequest.itemRef())) {
      throw new Error('Cannot reload unknown context item.');
    }
  }

  private hasItem(itemRef: ContextItemRef): boolean {
    return this.items.some(item => item.ref().equals(itemRef));
  }
}
```

## Current Refactor Entry Points

The next code review should start with these application files because they
still coordinate runtime business decisions or projection material:

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
features/agent-runtime/application/use-cases/apply-improvement-use-case.ts
features/agent-runtime/application/use-cases/rollback-improvement-use-case.ts
```

Do not rewrite these files wholesale.
Each slice should move one judgment, one repeated read material, or one lifecycle
transition into the domain.

## Refactor Sequence

### Phase 0. Baseline

Run and record the current state:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

If failures already exist, record them before changing code.

### Phase 1. Classify Application Decisions

For each target file, mark decisions as one of:

- adapter projection: keep in application/adapters;
- public output projection: keep in application;
- invariant/state transition: move to aggregate root;
- sufficiency/permission/risk/quality judgment: move to policy;
- multi-aggregate judgment: move to domain service;
- reusable read result: move to value object or root read method.

Write the classification before changing code when the slice is not obvious.

### Phase 2. Runtime Material Slice

Start with context and handoff material because they influence preparation,
collaboration, governance, and quality.

Target improvements:

- context budget/readiness/recovery material comes from `ContextPackage`;
- handoff reload/revision/carryover material comes from `HandoffPackage`;
- application code projects material instead of re-deriving it from raw fields;
- missing evidence becomes a revision or reload material object, not just a
  warning string.

Stop if context and handoff need to become one aggregate.
That is a model-change discussion, not a small slice.

### Phase 3. Runtime Capability Slice

Move provider-neutral capability judgments into `Configuration` or tooling
domain value objects.

Keep these outside domain:

- SDK tool registration payloads;
- CLI flags;
- MCP process descriptors;
- filesystem access implementation;
- NestJS provider tokens.

Target improvements:

- tool approval material is exposed as domain-named value objects;
- sandbox boundaries are expressed as provider-neutral domain values;
- output contracts are interpreted by configuration/domain values before
  application projects them to provider-specific execution input.

### Phase 4. Runtime Preparation Slice

Reduce `prepare-runtime-execution-use-case.ts` so that it delegates to
`RuntimePreparation` and its related policies/services.

Target improvements:

- preparation readiness is read through a domain value object;
- gate/clearance outcomes are applied through root methods;
- application output is a projection of preparation state;
- public output shape remains unchanged.

### Phase 5. Runtime Collaboration Slice

Strengthen `Collaboration` as the root for dynamic workflow collaboration.

Target improvements:

- participants, steps, checkpoints, links, and rejection reasons are protected
  by root invariants;
- dynamic workflow planning receives domain decisions rather than keyword or
  route-specific shortcuts;
- capability coverage and context need are represented by value objects;
- application projectors convert collaboration read material to existing public
  workflow plan outputs.

### Phase 6. Runtime Governance Slice

Consolidate confidence, consensus, review, approval, revision, and quality gate
decisions around `Gate` and decision value objects.

Target improvements:

- policies return domain decisions;
- aggregate roots record gate progress or clearance state;
- revision requests identify what material must be reloaded or corrected;
- warning-only outcomes are replaced with actionable gate material when the
  business meaning requires action.

### Phase 7. Execution, Observation, Quality, Improvement Slice

Move execution lifecycle and improvement lifecycle behavior into roots without
letting provider-specific details enter domain.

Target improvements:

- `Run` owns completion/failure/retry transitions;
- `Timeline` owns normalized event ordering and evidence trail concepts;
- `Assessment` owns quality judgment material;
- `Proposal` owns proposal review/apply/reject/rollback lifecycle;
- application use-cases call the roots and persist/project results.

## Slice Completion Criteria

A slice is complete only when:

- public behavior is preserved;
- public inbound/read-model/composition contracts are unchanged;
- domain imports no SDK/CLI/MCP/filesystem/NestJS/websocket/storage types;
- no aggregate mutates another aggregate's internal entities;
- factory changes still return aggregate roots only;
- focused tests cover the new domain behavior or preserved projection;
- `npm --prefix features/agent-runtime run typecheck` passes;
- `npm --prefix features/agent-runtime test` passes, or existing failures are
  documented separately.

## Stop Conditions

Stop implementation and explain the model change before coding if:

- a public contract must change;
- a bounded context root is wrong or must be merged/split;
- a factory would need to return a non-root decision/result;
- a policy must mutate state;
- a domain service must own lifecycle state;
- domain code would need provider/framework/infrastructure types;
- current behavior cannot be preserved with compatibility wrappers;
- application logic cannot be made thinner without changing the domain model.

## Review Questions Before Each Slice

- Which external runtime capability does this slice preserve?
- Which bounded context owns the business meaning?
- Is the current conditional a domain judgment or just adapter projection?
- Can the aggregate root answer this through a domain-named value object?
- Is a policy needed because judgment varies by runtime option or preset?
- Is a domain service needed because several aggregate snapshots must be
  coordinated?
- Does the use-case remain load/delegate/persist/project after the change?
- What focused test proves behavior did not change?
