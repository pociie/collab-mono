# Agent Runtime Collaboration Root Model Change Proposal

## Why This Proposal Exists

The next refactor target is `features/agent-runtime/application/dynamic-workflow-planning.ts`.

The current code contains stateful collaboration behavior in application classes:

- `DynamicWorkflowPlanDraft`
  - owns planned nodes;
  - owns rejected options;
  - tracks used agent ids;
  - creates the primary node;
  - mutates the plan by adding registered or dynamic agents;
  - turns the accumulated state into a `DynamicWorkflowPlan`.
- `DynamicWorkflowNodeSelector`
  - decides whether the primary agent already covers a role need;
  - enforces spawn budget;
  - chooses registered agents;
  - creates dynamic-agent fallback;
  - mutates the draft directly.

This is no longer a simple application projector.
It is Runtime Collaboration state and policy behavior.

Moving this behavior without introducing a `Collaboration` aggregate root would only rename procedural
application code and would not satisfy the bounded-context model in:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)

This document originally paused implementation before deeper changes.
The first implementation slice has now been applied while preserving the public dynamic workflow output contract.

## Proposed Model Change

Introduce Runtime Collaboration as a bounded context with `Collaboration` as the aggregate root.

Target location:

```text
features/agent-runtime/domain/runtime-collaboration/
  index.ts
  collaboration.ts
  collaboration-ref.ts
  collaboration-state.ts
  participant.ts
  step.ts
  link.ts
  checkpoint.ts
  rejection.ts
  collaboration-factory.ts
  collaboration-policies.ts
  collaboration-planning.ts
```

This should be a new domain folder rather than overloading `workflow-declaration`.
`workflow-declaration` can keep workflow specification, materialization, output contract, and legacy
dynamic workflow plan read-model types during migration.

## Aggregate Root

### `Collaboration`

DDD role:

- Aggregate root.

Lifecycle it owns:

- a runtime plan's cooperation topology;
- participants assigned to the work;
- steps assigned to participants;
- links between steps;
- rejected collaboration options;
- checkpoints for review, handoff, consensus, or validation.

Root messages:

```ts
export class Collaboration {
  static open(input: CollaborationOpenInput): Collaboration;

  assignPrimary(participant: Participant, step: Step): void;
  assignRegistered(participant: Participant, step: Step): void;
  assignDynamic(step: Step): void;
  rejectOption(rejection: Rejection): void;
  connect(link: Link): void;
  addCheckpoint(checkpoint: Checkpoint): void;

  requiresMultipleAgents(): boolean;
  canPrepareWorkflow(): boolean;
  snapshot(): CollaborationSnapshot;
  ref(): CollaborationRef;
}
```

Mutation methods return `void`.
Queries return booleans, refs, or snapshots.

## Internal Entities And Value Objects

| Object | DDD role | Responsibility |
|---|---|---|
| `Participant` | Entity | Represents registered, dynamic, personal, team, or primary agent participation. |
| `Step` | Entity | Represents one assigned work unit and expected output. |
| `Link` | Entity or value object | Represents sequencing, parallelization, handoff, or review dependency between steps. |
| `Checkpoint` | Entity | Represents review, consensus, validation, or handoff point. |
| `Rejection` | Value object | Explains why a role need could not become a participant step. |
| `CollaborationState` | Value object | Represents planning, ready, blocked, materialized, or completed collaboration state. |
| `CollaborationRef` | Value object | Identifies the aggregate from other bounded contexts. |

Important invariant examples:

- a `Step` cannot reference an unknown participant;
- a `Link` cannot reference an unknown step;
- a participant cannot be assigned twice to the same role without an explicit policy decision;
- dynamic participant creation cannot exceed spawn budget;
- rejected options must preserve the role and reason that caused the rejection;
- a workflow cannot be prepared unless required steps and links are internally consistent.

## Policies And Domain Services

Policies judge and do not mutate.
Domain services coordinate snapshots and policy results.
Factories create or rehydrate aggregate roots only.

### Policies

| Policy | Responsibility |
|---|---|
| `PrimaryCoveragePolicy` | Decide whether the primary agent already covers a role need. |
| `SpawnBudgetPolicy` | Decide whether another companion or dynamic step may be added. |
| `RegisteredCoveragePolicy` | Decide whether a registered candidate is good enough for a role need. |
| `TopologyPolicy` | Decide handoff/link strategy between steps. |
| `CollaborationDecisionPolicy` | Decide whether the final topology means single agent, registered agents, dynamic agents, request context, request approval, or stop. |

### Domain services

| Domain service | Responsibility |
|---|---|
| `CollaborationPlanning` | Coordinate role needs, capability coverage, spawn budget, and policies to produce `CollaborationCreateInput` or commands to apply to a `Collaboration`. |
| `CompanionTurnPreparation` | Prepare a focused companion/sub-agent turn from a collaboration snapshot. |

## Factory

`CollaborationFactory` creates or rehydrates only the aggregate root.

```ts
export interface CollaborationFactory {
  create(input: CollaborationCreateInput): Collaboration;
  rehydrate(snapshot: CollaborationSnapshot): Collaboration;
}
```

It must not expose policy accessors or run planning decisions.

## Application Flow After The Model Change

The `PlanDynamicWorkflow` use case can keep its public output contract.
Internally, the flow should become:

```ts
const needs = evidenceCompiler.compile(...);

const planning = collaborationPlanning.plan({
  request: input,
  needs,
  availableAgents: input.availableAgents,
  primaryAgent: input.primaryAgent,
  spawnBudget,
});

const collaboration = collaborationFactory.create(planning.toCreateInput());

const workflowPlan = dynamicWorkflowPlanProjector.project({
  collaboration,
  trigger: triggerPolicy.triggerFor(input),
  decision: decisionPolicy.decide(collaboration.snapshot()),
});
```

`DynamicWorkflowPlan` remains a read model / output DTO for compatibility.
The domain state should be owned by `Collaboration`.

## Compatibility Strategy

No public inbound contract should change in the first implementation slice.

Keep:

- `PlanDynamicWorkflow.conduct(input): DynamicWorkflowPlan`;
- existing `DynamicWorkflowPlan`, `DynamicWorkflowNode`, `DynamicWorkflowEdge`, and `DynamicWorkflowRejectedOption` read-model shapes;
- existing tests that assert dynamic workflow planning output.

Add:

- `Collaboration` aggregate tests;
- `CollaborationFactory` tests;
- application compatibility tests showing the same dynamic workflow output as before.

## First Implementation Slice After Approval

Completed:

1. Added `domain/runtime-collaboration`.
2. Implemented `Collaboration`, `Participant`, `Step`, `Link`, `Checkpoint`, and `Rejection`.
3. Added invariant tests for participant, step, link, checkpoint, rejection, and rehydration behavior.
4. Added `CollaborationFactory`.
5. Added `DynamicWorkflowPlanProjector` in application to convert `CollaborationSnapshot` into the existing `DynamicWorkflowPlan`.
6. Replaced `DynamicWorkflowPlanDraft` with `Collaboration` inside `DynamicWorkflowPlanningSession`.
7. Split the core selector decisions into `PrimaryCoveragePolicy`, `SpawnBudgetPolicy`, and
   `RegisteredCoveragePolicy`.
8. Replaced `DynamicWorkflowNodeSelector` with the `CollaborationPlanning` domain service.
9. Moved the capability matcher override out of `PlanDynamicWorkflowDependencies`.
   The matcher is now a composition-only option used to construct `DefaultCollaborationPlanning`.

Remaining:

1. Keep `DynamicWorkflowPlanProjector` in application because it projects `CollaborationSnapshot` into the public
   `DynamicWorkflowPlan` read model.
2. Do not move `DynamicWorkflowEdgePolicy` into `Collaboration` unless links gain lifecycle state beyond projection.
3. Review whether primary participant assignment should stay in application as DTO adaptation or move behind a
   Runtime Collaboration domain-service result before the aggregate root receives it.

## Stop Conditions

Stop again if:

- `Collaboration` needs to own `ContextPackage`, `HandoffPackage`, `Gate`, or `CapabilityManifest` mutable entities;
- existing `DynamicWorkflowPlan` output cannot be preserved;
- planning requires SDK, CLI, MCP, filesystem, framework, or provider types in the domain;
- `CollaborationFactory` needs to return anything other than a `Collaboration` root;
- policy decisions require mutating `Collaboration` directly.
