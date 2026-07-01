# Agent Runtime Domain Collaboration Refactor Action Plan

## Purpose

This plan turns the design work in
[agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md) and
[agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
into a behavior-preserving refactoring sequence for `features/agent-runtime`.

The refactor should keep the currently provided public features working while moving procedural application logic into richer domain collaborations.

The plan follows the `domain-collaboration-refactor` skill:

- start from externally visible use cases;
- keep application use cases thin;
- let aggregate roots own transitions and invariants;
- let policies judge without mutation;
- let domain services coordinate snapshots, policy results, and value objects;
- let factories create or rehydrate aggregate roots only;
- keep SDK, CLI, filesystem, storage, and framework details outside the domain.

## Current Refactor Intent

`agent-runtime` should remain the runtime domain for AI agent execution.
It should not become a conversation intent classifier or a chat service orchestrator.

The module should provide runtime capabilities such as:

- preparing runtime execution material;
- determining whether a task can proceed;
- preparing context and handoff material;
- projecting tool, skill, MCP, hook, sandbox, and output contract capabilities;
- planning single-agent or multi-agent collaboration;
- evaluating trust, consensus, approval, and revision gates;
- normalizing runtime execution and trace events;
- evaluating quality and proposing improvements.

The current code already contains many useful domain objects.
The remaining issue is that several application helpers still coordinate domain details procedurally.
The refactor should move reusable collaboration behavior into aggregate roots, policies, domain services, and value objects without changing external behavior.

## Hard Stop Conditions

Stop implementation and explain the model change before continuing when any of these is discovered:

- an existing public inbound port shape must change;
- a public `features/agent-runtime` facade export must be removed or renamed;
- a persisted snapshot shape must change incompatibly;
- a runtime driver contract must change across CLI, OpenAI Agents SDK, or Strands SDK;
- a bounded context root needs to be replaced rather than incrementally wrapped;
- a compatibility wrapper would hide a domain contradiction instead of preserving behavior;
- a test failure reveals that the current behavior and the proposed domain model disagree.

## Non-Goals

This plan does not introduce new runtime features.
It does not move orchestration into `agent-runtime`.
It does not make `agent-runtime` depend on `conversation` or `chat-gateway`.
It does not expose concrete OpenAI, Strands, CLI, MCP, filesystem, or websocket concepts to domain objects.
It does not force every current helper into a class if a value object, policy, or domain service is the better expression.

## Target Collaboration Contexts

The responsibility document identifies twelve reusable collaboration domains.
For implementation, refactoring should proceed through bounded-context candidates rather than one folder per concept.

| Bounded context candidate | Root aggregate | Participating concepts | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether runtime material is complete and prepare execution material. |
| Runtime Material | `ContextPackage` | runtime context, handoff evidence, reload requests, context findings | Load, inspect, reuse, and repair context and handoff material. |
| Runtime Capability | `Configuration` | capability manifest, tool grants, skill grants, MCP grants, sandbox, output contract | Establish safe executable capability. |
| Runtime Governance | `Gate` | decision signal, clearance, confidence, consensus, approval, revision | Decide proceed, pause, approve, revise, negotiate, or block. |
| Runtime Collaboration | `Collaboration` | participants, roles, steps, links, checkpoints, expected outputs | Decide and prepare single-agent or multi-agent cooperation. |
| Runtime Execution | `Run` | request, lifecycle state, result, failure, retry plan | Own provider-neutral execution lifecycle. |
| Runtime Observation | `Timeline` | normalized runtime events, explanations, evidence trail | Make runtime behavior inspectable. |
| Runtime Quality | `Assessment` | quality signals, metrics, heatmap, findings, regressions | Judge engineering quality from observations. |
| Runtime Improvement | `Proposal` | target, change, application, effect, rollback | Propose, apply, observe, and roll back runtime engineering changes. |

These names are planning guides.
Do not rename source folders simply to match this table until the current public API and tests are protected.

## Code Pattern Rules

### Aggregate Root Rules

- Aggregate fields are private.
- Mutable entities are owned by the aggregate root.
- Mutating methods return `void`.
- Non-mutating public methods return domain-named value objects, snapshots, refs, or decision objects.
- Reusable decisions should not be raw booleans.
- Existing boolean methods may remain only as compatibility wrappers.
- Collection checks should be hidden behind intention-revealing private methods.
- Cross-aggregate relationships use refs, snapshots, domain events, or value objects.

### Policy Rules

- Policies judge only.
- Policies do not mutate aggregate state.
- Policies return decision value objects.
- Policy thresholds and rule variants may be selected by composition.

### Domain Service Rules

- Domain services coordinate multiple aggregate snapshots, policy decisions, or value objects.
- Domain services return value objects, decisions, aggregate create input, or domain commands to be applied by an aggregate root.
- Domain services must not mutate another aggregate's internal entities.

### Factory Rules

- Domain factories create or rehydrate aggregate roots only.
- Factories may receive lower-level helpers for polymorphic entity or value-object construction.
- Factories must not expose policy, assessment, adapter, inspection, planning, or orchestration shortcuts.
- Composition chooses concrete factory, policy, and domain service implementations.

### Use-Case Rules

- Use cases load dependencies, call domain services or policies, ask aggregate roots to transition, then persist or project output.
- Use cases should use guard clauses instead of `else` blocks.
- Use cases should not contain repeated reusable business decisions.
- Use cases may assemble inbound and outbound port data, but they should not reinterpret domain state from primitive flags.

## Current Hotspots

The following application files should be reviewed first because they still express reusable domain collaboration at the application level:

- `application/dynamic-workflow-planning.ts`
  - already uses `Collaboration`, `CollaborationFactory`, and `CollaborationPlanning`;
  - still coordinates evidence, spawn budget, trigger, decision, edge planning, and projection in one session object.
- `application/dynamic-workflow-evidence-compiler.ts`
  - contains rule orchestration and runtime evidence context creation;
  - should remain a domain service or be split into policy/domain-service pieces when the collaboration boundary is clear.
- `application/context-load-planning.ts`
  - turns route requirements and runtime material into context load plan items;
  - should rely on `ContextPackage` or runtime material value objects for reusable decisions.
- `application/runtime-preparation-lifecycle.ts`
  - should continue moving material refs, readiness reads, and transition decisions into `RuntimePreparation`.
- `application/runtime-tool-projection.ts`
  - should keep provider projection details out of domain while moving reusable skill/tool projection decisions into domain value objects.
- `application/runtime-driver-session.ts`
  - should keep concrete driver event shapes normalized through `Timeline` or trace-domain projections.
- `application/use-cases/prepare-runtime-execution-use-case.ts`
  - should become an orchestration shell around runtime preparation, material, capability, governance, and observation collaborations.

## Execution Phases

### Phase 0. Baseline And Public Contract Freeze

Goal:

- capture the current public behavior before structural changes.

Work:

- list public exports from `features/agent-runtime/index.ts`, `inbound.ts`, `read-model.ts`, and `composition/index.ts`;
- list application inbound ports under `application/ports/inbound`;
- confirm no `conversation` or `chat-gateway` imports exist inside domain/application core;
- run the baseline tests.

Validation:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Stop if:

- the baseline does not pass before refactoring;
- a public facade is already inconsistent with the expected module boundary.

### Phase 1. Runtime Material Defensive Domain Reads

Goal:

- strengthen value-object and aggregate read behavior without changing use-case outputs.

Work:

- make context, handoff, and trace material reads return defensive domain values or snapshots;
- keep compatibility boolean/read wrappers where callers still use them;
- avoid exposing mutable arrays, mutable DTO references, or entity internals;
- add focused tests around source mutation and read-result mutation.

Candidate targets:

- `domain/context-package/runtime-context-inspection.ts`;
- `domain/handoff/*`;
- `domain/trace/runtime-driver-event-projection.ts`.

Expected result:

- application code can pass loaded context, handoff, and trace material around without owning defensive-copy logic.

### Phase 2. Runtime Preparation As Collaboration Root

Goal:

- make `RuntimePreparation` the collaboration root for preparing runtime material.

Work:

- move material ref derivation, material completeness, and readiness reads into `domain/runtime-preparation`;
- keep application lifecycle classes as thin coordinators;
- convert repeated primitive checks into `RuntimePackageReadiness`, `PreparationMaterialPlan`, or equivalent domain value objects;
- keep snapshot output compatible.

Candidate targets:

- `application/runtime-preparation-lifecycle.ts`;
- `application/use-cases/prepare-runtime-execution-use-case.ts`;
- `domain/runtime-preparation/*`.

Stop if:

- preparation needs to own another aggregate's mutable state.
  In that case, redesign the relation as a ref, snapshot, event, or value object first.

### Phase 3. Runtime Capability And Execution Configuration

Goal:

- make executable capability and provider-neutral configuration explicit.

Work:

- move route-required capability, tool access, skill projection, MCP projection, hook projection, sandbox, and output contract reads into `Configuration` or capability-domain value objects;
- keep concrete SDK/CLI adapter data in adapters and composition;
- keep provider-native projection behind provider-neutral value objects;
- keep compatibility wrappers for existing callers.

Candidate targets:

- `application/runtime-tool-projection.ts`;
- `application/runtime-capability-load-planning.ts`;
- `application/runtime-output-contract.ts`;
- `domain/execution-configuration/*`;
- `domain/tooling/*`;
- `domain/runtime-session/*`.

Validation:

- focused tests for execution configuration and tool capability behavior;
- full agent-runtime typecheck.

### Phase 4. Runtime Governance And Clearance

Goal:

- make proceed, review, approval, revision, negotiation, and blocked decisions reusable.

Work:

- move repeated confidence, consensus, approval, and revision decisions into `Gate`, `Clearance`, policy, and decision value objects;
- make evidence-gate missing state produce actionable revision or reload requirements rather than warnings;
- keep use-cases responsible only for invoking the right collaboration and returning the existing output contract.

Candidate targets:

- `application/execution-confidence-evaluation.ts`;
- `application/chat-runtime-confidence.ts`;
- `application/use-cases/evaluate-execution-confidence-use-case.ts`;
- `application/use-cases/evaluate-handoff-evidence-gate-use-case.ts`;
- `domain/decision-gate/*`;
- `domain/confidence/*`.

Stop if:

- a decision depends on conversation intent internals or chat-gateway UI concerns.
  That decision belongs in the orchestrator or must enter as evidence/snapshot.

### Phase 5. Agent Collaboration And Dynamic Workflow

Goal:

- express dynamic workflow planning as `Collaboration` behavior plus domain services, not application-owned procedural branching.

Work:

- keep `CollaborationFactory` returning `Collaboration` only;
- keep `CollaborationPlanning` as the service that coordinates needs, candidates, expected output, spawn budget, and policy;
- move workflow composition, handoff link planning, materialization readiness, and rejected option meaning into collaboration-domain value objects;
- keep the external `DynamicWorkflowPlan` output shape stable through a projector.

Candidate targets:

- `application/dynamic-workflow-planning.ts`;
- `application/dynamic-workflow-evidence-compiler.ts`;
- `application/use-cases/plan-dynamic-workflow-use-case.ts`;
- `application/use-cases/materialize-dynamic-workflow-use-case.ts`;
- `domain/runtime-collaboration/*`;
- `domain/workflow-declaration/*`.

Implementation direction:

```ts
const collaboration = collaborationFactory.create(admission.toCreateInput());

const planning = collaborationPlanning.plan({
  collaboration,
  needs,
  availableAgents,
  primaryAgent,
  expectedOutput,
  spawnBudget,
  policy,
});

if (!planning.accepted()) {
  return planProjector.rejected(input, planning);
}

collaboration.acceptPlan(planning.toPlan());
return planProjector.planned(input, collaboration);
```

The exact method names may differ, but the application should not manually reconstruct collaboration meaning from primitive collections.

### Phase 6. Runtime Execution And Provider-Neutral Run Lifecycle

Goal:

- keep SDK/CLI driver differences behind outbound ports while `Run` owns provider-neutral execution lifecycle.

Work:

- ensure `RunFactory` creates or rehydrates `Run`;
- keep result validation and failure interpretation as policy/domain-service contracts;
- normalize provider events through trace/observation domain objects;
- avoid provider-specific strings in domain state transitions.

Candidate targets:

- `application/runtime-driver-session.ts`;
- `application/use-cases/generate-agent-reply-use-case.ts`;
- `application/use-cases/generate-structured-output-use-case.ts`;
- `application/use-cases/execute-workflow-use-case.ts`;
- `application/ports/outbound/agent-runtime-driver.ts`;
- `adapters/outbound/model-execution/*`;
- `domain/trace/*`.

### Phase 7. Observation, Quality, And Improvement Loop

Goal:

- represent runtime observation, quality assessment, and improvement lifecycle as domain collaboration.

Work:

- keep `Timeline` as the observation root candidate;
- keep `Assessment` as the quality root candidate;
- keep `Proposal` as the improvement root candidate;
- move quality signal grouping, heatmap calculation, regression detection, auto-apply decisions, and rollback lifecycle into domain objects, policies, or services;
- keep dashboard/read-model projection outside aggregate internals.

Candidate targets:

- `application/use-cases/record-workflow-observation-use-case.ts`;
- `application/use-cases/compute-quality-heatmap-use-case.ts`;
- `application/use-cases/propose-improvement-use-case.ts`;
- `application/use-cases/auto-apply-improvement-use-case.ts`;
- `application/use-cases/apply-improvement-use-case.ts`;
- `application/use-cases/rollback-improvement-use-case.ts`;
- `domain/quality/*`;
- `domain/trace/*`.

### Phase 8. Composition And Factory Wiring

Goal:

- make DIP explicit without leaking concrete collaborators into application use cases.

Work:

- expose only public inbound/read/composition facades from module root;
- keep factory, policy, and domain service implementation wiring in `composition`;
- ensure factories return aggregate roots only;
- ensure domain service and policy contracts are injected separately;
- keep SDK/CLI implementations in outbound adapters and selected by composition.

Candidate targets:

- `features/agent-runtime/index.ts`;
- `features/agent-runtime/inbound.ts`;
- `features/agent-runtime/read-model.ts`;
- `features/agent-runtime/composition/*`.

Stop if:

- a composition change requires `chat-gateway` to import internal domain/application files directly.
  The public facade should be adjusted first.

### Phase 9. Governance And Fitness Checks

Goal:

- prevent the same procedural and boundary problems from returning.

Work:

- add or update fitness checks for forbidden cross-feature imports;
- add checks that external modules import only public facades;
- add checks that factories are only used for aggregate root creation/rehydration;
- add checks for forbidden domain dependencies on adapters, SDKs, CLI, filesystem, websocket, or NestJS;
- add manual review checklist entries where static checks are too brittle.

Candidate checks:

- domain must not import `application`, `adapters`, SDK, CLI, NestJS, or websocket modules;
- `features/conversation` and `features/agent-runtime` must not import each other internally;
- `chat-gateway` should consume feature modules through public facade/composition contracts;
- public aggregate mutation methods should not return status DTOs;
- reusable application decisions should be backed by domain value objects or policy decisions.

## Slice Execution Protocol

Each implementation slice should follow this order:

1. Identify the external behavior being preserved.
2. Identify the application decision or duplicated primitive read being moved.
3. Add or strengthen the domain value object, policy, service, or aggregate method.
4. Keep compatibility wrappers when existing callers need them.
5. Move one application caller to the new domain collaboration.
6. Add focused tests around the moved behavior.
7. Run focused tests.
8. Run `typecheck`.
9. Run full `features/agent-runtime` tests when the slice touches shared contracts.
10. Update this plan or the operating checklist with the completed slice.

Do not combine unrelated slices.
Prefer one domain collaboration improvement per slice.

## Validation Commands

Use these commands as the default verification suite:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm --prefix features/agent-runtime run lint
```

Use focused tests before full runs when changing a narrow area.

Examples:

```sh
npm --prefix features/agent-runtime test -- context-package.test.ts
npm --prefix features/agent-runtime test -- decision-gate.test.ts
npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts
```

## First Recommended Slices

### Slice A. Loaded Context Inventory Defensive Material

Move nested loaded-context material isolation into `RuntimeLoadedContextInventory`.
This is a low-risk domain value-object improvement that keeps application behavior unchanged.

Expected tests:

- source mutation after inventory creation does not affect inventory reads;
- read-result mutation does not affect later inventory reads.

### Slice B. Dynamic Workflow Evidence Portfolio Boundary

Review `DynamicWorkflowEvidenceContext` and `createDynamicWorkflowEvidenceCompiler`.
If the compiler is acting as a domain service, keep it as such and make the portfolio/result value object clearer.
If it is only an application helper, move reusable evidence grouping into confidence or collaboration domain objects.

Stop if:

- the evidence model requires changing `PlanDynamicWorkflowInput`.

### Slice C. Collaboration Planning Session Thinning

Thin `DynamicWorkflowPlanningSession` by moving reusable trigger, decision, edge, and rejected-option meaning into collaboration-domain value objects or policies.

Keep:

- `DynamicWorkflowPlanProjector` as an output projection boundary;
- existing `DynamicWorkflowPlan` output contract.

### Slice D. Runtime Preparation Use-Case Thinning

Move remaining material completeness and preparation readiness reconstruction from `prepare-runtime-execution-use-case.ts` into runtime-preparation, material, capability, and governance domain collaborators.

Stop if:

- `PrepareRuntimeExecutionInput` must be changed.

## Review Checklist

Before each slice is considered complete, answer:

- Did the public inbound port remain compatible?
- Did the aggregate root own the transition?
- Did a policy judge without mutation?
- Did a factory return only an aggregate root?
- Did a domain service return a value object, decision, create input, or domain command?
- Did the use case become thinner?
- Did the refactor avoid `conversation` and `chat-gateway` dependencies?
- Did the domain stay free of SDK, CLI, filesystem, storage, websocket, and NestJS details?
- Were tests added or updated around the preserved behavior?

