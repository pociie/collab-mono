# Agent Runtime Domain Collaboration Refactor Plan

## Purpose

This document turns the domain modeling work in
[agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md) and
[agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
into a practical refactoring plan for `features/agent-runtime`.

The refactor must preserve existing runtime behavior and public contracts while reducing procedural
application logic and moving reusable business collaboration into domain objects.

If implementation shows that the current model is insufficient, stop the code change and describe the
required model change before continuing.

## Refactor Goal

`agent-runtime` should provide runtime execution capabilities through stable inbound ports while the
domain layer expresses the business collaboration needed for agent execution.

The target structure is:

- application use cases load inputs, call domain collaboration, and project outputs;
- aggregate roots own lifecycle transitions and invariants;
- policies decide permission, sufficiency, compatibility, risk, trust, or quality;
- domain services coordinate multiple aggregate snapshots or policy results;
- factories create or rehydrate aggregate roots only;
- composition wires concrete policies, domain services, factories, and adapters;
- SDK, CLI, MCP, filesystem, storage, and framework details remain outside domain code.

## Current Refactor Pressure

The module already has useful hexagonal boundaries, but several application files still behave like
procedural coordinators.

High-pressure areas:

- `application/use-cases/prepare-runtime-execution-use-case.ts`
  - currently coordinates context assembly, guardrail preparation, manifest projection, confidence,
    dynamic workflow, and trace projection in one flow;
- `application/chat-runtime-assembly.ts`
  - likely mixes runtime material assembly, capability projection, and output packaging;
- `application/runtime-tool-projection.ts`
  - may contain provider projection and capability policy concerns together;
- `application/dynamic-workflow-evidence-compiler.ts`
  - should be checked for workflow collaboration policy versus application projection;
- `application/runtime-preparation-trace-projector.ts`
  - should remain a projector if it only converts domain state to a trace read model;
- `application/context-load-planning.ts`
  - should be checked for context package policy or domain service behavior;
- `application/runtime-capability-load-planning.ts`
  - should be checked for capability manifest policy or configuration service behavior.

The first task is not to move every file.
The first task is to classify what each helper is actually doing.

## Planning Source

This plan must be used with the local skill:

- [domain-collaboration-refactor](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

The skill establishes the working order:

1. start from externally visible use cases;
2. identify reusable collaboration domains;
3. choose bounded contexts and root aggregates;
4. assign DDD roles to objects;
5. move only one behavior-preserving decision at a time;
6. keep application use cases thin;
7. validate every slice with focused tests and feature tests.

The plan below is therefore not a folder-moving plan.
It is a behavior-preserving migration plan from procedural application helpers into domain collaboration.

## Target Bounded Contexts

The twelve collaboration domains from the responsibility boundary document are organized into these
bounded context targets.

| Bounded context       | Root aggregate       | Participating aggregates                                                                                                         | Collaboration it should expose                                                                                    |
| --------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Runtime Preparation   | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance`                           | Admit work, gather execution material, and decide whether a runtime package can be prepared.                      |
| Runtime Material      | `ContextPackage`     | `ContextPackage`, `HandoffPackage`                                                                                               | Load, reuse, inspect, reload, and request revision for context and continuation material.                         |
| Runtime Capability    | `Configuration`      | `CapabilityManifest`, `Configuration`                                                                                            | Establish safe tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection configuration. |
| Runtime Collaboration | `Collaboration`      | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate`                                                | Decide and describe single-agent, companion, or multi-agent cooperation.                                          |
| Runtime Governance    | `Gate`               | `Gate`, `Clearance`, `Assessment`                                                                                                | Decide proceed, pause, approve, review, revise, negotiate, or block.                                              |
| Runtime Execution     | `Run`                | `Run`, `Configuration`, `Gate`, `Timeline`                                                                                       | Execute a prepared runtime request and represent provider-neutral lifecycle, result, failure, and retry state.    |
| Runtime Observation   | `Timeline`           | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage`                                                                    | Record normalized runtime events, explanations, evidence trails, and trace history.                               |
| Runtime Quality       | `Assessment`         | `Assessment`, `Timeline`, `Gate`                                                                                                 | Evaluate runtime engineering quality, regression, harness metrics, heatmap, and actionable findings.              |
| Runtime Improvement   | `Proposal`           | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements.                           |

## Aggregate Collaboration Rules

Use these rules while refactoring code.

- One bounded context exposes one root aggregate as its primary collaboration entry point.
- Aggregate roots expose business messages, not data-setting methods.
- Aggregate roots may inspect another aggregate only through public behavior or snapshots.
- Cross-aggregate relationships are stored as refs, snapshots, events, or value objects.
- An aggregate root must not store or mutate another aggregate's internal entity.
- Mutating aggregate methods return `void`.
- Query methods return value objects, snapshots, refs, or booleans.
- Private fields protect aggregate state.
- Public aggregate methods should delegate low-level collection checks to intention-revealing private methods.
- Use guard clauses rather than nested `else` blocks.

Example style:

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

Avoid:

```ts
if (validation.accepted()) {
  run.complete(validation.result());
} else {
  run.fail(failureInterpretation.interpret(validation.failure()));
}
```

## Factory And DIP Rules

Factories are used to create or rehydrate aggregate roots.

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
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
  policy(): ConfigurationPolicy;
}
```

Judgment belongs to policies or domain services.
Concrete policies, services, and factories are wired in `composition`.

Application use cases should depend on contracts such as:

- aggregate factories;
- domain services;
- policies;
- outbound ports;
- projectors.

They should not instantiate replaceable policy or service implementations directly.

## Application Helper Classification

Before moving code, classify each helper.

| Question                                                                                  | Target                                         |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Does it mutate domain state?                                                              | Aggregate root method                          |
| Does it decide permission, sufficiency, compatibility, risk, trust, quality, or approval? | Policy                                         |
| Does it combine multiple aggregate snapshots or policy results?                           | Domain service                                 |
| Does it create or rehydrate an aggregate root?                                            | Factory                                        |
| Does it convert domain state into an external output shape?                               | Application projector/read model               |
| Does it touch SDK, CLI, MCP, filesystem, provider, storage, or framework details?         | Adapter, application projector, or composition |

Do not move an ambiguous helper before writing its classification.
If the classification requires changing the model, pause and describe the model change first.

### Current Helper Classification Candidates

The currently visible application helpers should be treated as classification targets before code changes.

| File                                                | Current pressure                                                                                                        | Likely target                                                         | Notes                                                                                                                              |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `application/dynamic-workflow-planning.ts`          | Creates collaboration, compiles role needs, connects handoffs, decides trigger/choice, then projects an inbound output. | Runtime Collaboration domain service plus application projector.      | Keep output shape from `PlanDynamicWorkflowInput` ports stable. `DynamicWorkflowPlanningSession` should become a thin coordinator. |
| `application/dynamic-workflow-evidence-compiler.ts` | Applies role-need rules from route, confidence, context inspection, output contract, and task profile.                  | Decision Gate and Runtime Collaboration policies/domain service.      | Preserve evidence-based behavior. Move only one rule family at a time if implementation proceeds.                                  |
| `application/dynamic-workflow-expected-output.ts`   | Translates runtime route/output expectations into workflow expected output terms.                                       | Plan or Runtime Collaboration value object/projector.                 | If it only maps public output, it may stay application-side. If it judges expected work, move to domain.                           |
| `application/context-load-planning.ts`              | Decides context load plan from route requirement, workspace path, agent source, continuation, and context refs.         | Runtime Material domain service or `ContextPackage` read decision.    | Must not pull route/application DTOs directly into context aggregate. Use value objects or create input.                           |
| `application/chat-runtime-policy.ts`                | Exposes chat runtime route policy from runtime-session domain.                                                          | Compatibility/application facade.                                     | Avoid expanding this into a domain dumping ground. Route-specific policy should stay provider-neutral.                             |
| `application/runtime-tool-projection.ts`            | Projects skill/MCP/tool/hook/sandbox capability into runtime surface.                                                   | Runtime Capability domain service plus adapter projection.            | Domain may express capability meaning, but SDK/CLI-specific projection remains outside domain.                                     |
| `application/runtime-capability-load-planning.ts`   | Likely decides capability material loading and capability readiness.                                                    | Runtime Capability policy/domain service.                             | Stop if implementation requires provider-specific capability details in domain.                                                    |
| `application/runtime-preparation-lifecycle.ts`      | Tracks preparation phases, blockers, transitions, and trace events.                                                     | Runtime Preparation aggregate root and Runtime Observation projector. | Root owns lifecycle; trace projector only exposes read model.                                                                      |
| `application/chat-runtime-assembly.ts`              | Combines plan, context, manifest, tools, policy, and output package.                                                    | Runtime Preparation application coordinator.                          | Do not turn `RuntimePreparation` into a god object. Store refs/snapshots/material decisions only.                                  |
| `application/chat-runtime-context.ts`               | Handles context package/context inspection compatibility.                                                               | Runtime Material value objects and application projector.             | Reusable context decisions should become domain value objects; public DTO shape remains stable.                                    |

This table is a starting point.
Each row still needs a small slice-level confirmation before editing code.

## Implementation Phases

### Phase 0. Baseline And Public Surface

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Record existing failures separately from refactor failures.
- Treat these files as compatibility boundaries:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
  - `features/agent-runtime/application/ports/inbound/*`

Exit criteria:

- Current behavior is known.
- Public contract files are identified.
- No refactor starts from a failing baseline without noting the failure.

### Phase 0.5. Slice Ledger

Create or maintain a short implementation ledger before changing code.

For each slice, record:

```md
Slice:
Externally visible behavior preserved:
Source file:
Current procedural decision:
Target DDD element:
Public contract impact:
Stop-condition check:
Focused tests:
Feature validation:
```

Recommended ledger:

- [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)

The ledger prevents broad rewrites from being hidden as "refactor cleanup".

### Phase 1. Classify Application Helpers

Create or update a classification note for:

- `application/chat-runtime-assembly.ts`
- `application/chat-runtime-manifest.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-preparation-trace-projector.ts`
- `application/runtime-capability-load-planning.ts`
- `application/context-load-planning.ts`

Exit criteria:

- Each file has a proposed target: aggregate method, policy, domain service, factory, projector, adapter, or stay-in-place.
- Ambiguous files are explicitly marked as requiring model review.
- No code move happens before this classification exists.

### Phase 1.5. Preserve Domain Language Before Naming Code

Before introducing a new object, answer these questions in the slice note:

- What collaboration does the object support?
- Is this object an aggregate root, entity, value object, policy, domain service, factory, event, or projector?
- Which aggregate root owns its lifecycle?
- Does the name describe a domain concept rather than a technical step?
- Does a public read method return a domain-named value object instead of a reusable primitive?
- Does a mutating method return `void` and protect invariants internally?

Avoid names that only repeat implementation steps such as `...Resolver`, `...Handler`, `...Processor`, or `...Progress`
unless the module already uses that name as stable domain language.

Prefer names that describe runtime domain meaning:

- `RuntimePreparation`
- `ContextPackage`
- `Configuration`
- `Gate`
- `Collaboration`
- `Run`
- `Timeline`
- `Assessment`
- `Proposal`

### Phase 2. Runtime Preparation Seam

Introduce or strengthen `RuntimePreparation` as the first root because it can be used internally without
changing the public output of `PrepareRuntimeExecution`.

Target:

```text
features/agent-runtime/domain/runtime-preparation/
  index.ts
  runtime-preparation.ts
  preparation-material.ts
  preparation-state.ts
  preparation-issue.ts
  preparation-policies.ts
  runtime-preparation-factory.ts
```

Required behavior:

- admit a `Plan` or plan reference;
- attach capability, context, handoff, configuration, gate, and clearance references;
- record preparation issues;
- expose whether a runtime package can be prepared;
- snapshot internal state without exposing mutable collections.

Exit criteria:

- `prepare-runtime-execution-use-case.ts` uses the root internally.
- `RuntimeExecutionPreparation` output remains unchanged.
- Invariant tests cover missing plan, missing configuration, blocked gate or clearance, and snapshot cloning.

Suggested first slices:

1. Move low-confidence, blocked, approval-required, or review-required state checks into domain value objects if still duplicated in application code.
2. Let `RuntimePreparation` record material refs and issues rather than exposing raw mutable lists.
3. Keep `runtime-preparation-trace-projector.ts` as a projector unless it is judging runtime behavior.

### Phase 3. Runtime Capability Configuration

Introduce or strengthen `Configuration` as the root for runtime capability configuration.

Responsibilities:

- represent tool, skill, MCP, hook, sandbox, output contract, approval, and provider-neutral projection constraints;
- accept or reference a `CapabilityManifest`;
- answer whether grants are allowed;
- answer whether approval is required;
- expose provider-neutral projection only.

Stop if:

- configuration needs to know concrete OpenAI, Strands, CLI, MCP server, filesystem, environment, or NestJS details;
- configuration becomes a god aggregate that owns every capability object directly.

Suggested first slices:

1. Separate capability meaning from provider projection.
2. Model capability grant, approval requirement, output contract, and sandbox boundary as domain value objects.
3. Leave SDK/CLI-native tool registration and environment projection in adapters or composition.

### Phase 4. Runtime Governance Gate

Introduce or strengthen `Gate` as the root for runtime governance decisions.

Responsibilities:

- record decision signals;
- record requirements;
- record revision requests;
- pass or block through decision value objects;
- expose whether execution can proceed.

Policies and domain services should decide confidence, consensus, approval, review, negotiation, revision,
and quality meaning.
`Gate` records and transitions governance state.

Exit criteria:

- gate tests cover proceed, block, requirement satisfaction, revision request, and snapshot cloning.
- gate does not calculate every trust or quality dimension itself.

Suggested first slices:

1. Promote repeated guardrail, confidence, consensus, and evidence-gate postures into decision value objects.
2. Keep policies responsible for judging thresholds and evidence.
3. Let `Gate` record resulting requirements, revisions, and proceed/block state.

### Phase 5. Runtime Material

Strengthen `ContextPackage` without merging it with `HandoffPackage`.

Responsibilities:

- include context items;
- reject or mark problematic items through findings;
- link continuation through handoff refs or snapshots;
- request reload for known context material;
- record findings;
- answer whether the package can support a plan or plan snapshot.

Exit criteria:

- hard-to-read collection checks are hidden behind private methods;
- handoff remains independent;
- context package tests cover duplicate items, reload target validation, continuation linking, and findings.

Suggested first slices:

1. Move context load coverage and missing-context posture into `ContextPackage` value objects.
2. Keep `HandoffPackage` independent and linked through refs/snapshots.
3. Represent reload or revision requests as domain objects, not prompt repair strings.

### Phase 5.5. Runtime Collaboration

Strengthen `Collaboration` without making it a workflow executor.

Responsibilities:

- represent participants, steps, checkpoints, handoff links, rejected options, and role needs;
- apply planning decisions from policies/domain services;
- expose workflow nodes and handoff links through domain-named read value objects;
- protect participant-step-checkpoint invariants.

Suggested first slices:

1. Keep `DynamicWorkflowPlanningSession` as a coordinator and move only collaboration-specific decisions into domain collaborators.
2. Replace repeated node-count, spawn-budget, approval, and handoff-link calculations with domain value objects where reused.
3. Keep inbound `DynamicWorkflowPlan` projection in application code.

Exit criteria:

- `PlanDynamicWorkflowInput` and output contracts remain stable;
- collaboration aggregate owns step/link invariants;
- application planning no longer needs to inspect internal collaboration entities.

### Phase 5.6. Runtime Observation, Quality, And Improvement

These contexts should be strengthened after preparation/capability/governance/material decisions are stable.

Observation responsibilities:

- normalize runtime event meaning;
- provide timeline/evidence trail read models;
- avoid provider-specific event shapes in domain objects.

Quality responsibilities:

- evaluate runtime engineering quality from observation, gate, context, workflow, and output evidence;
- keep harness metric interpretation provider-neutral.

Improvement responsibilities:

- use `Proposal` as the first improvement aggregate root;
- represent review, auto-apply, rejection, application, observation, and rollback as proposal lifecycle concepts.

Exit criteria:

- quality and improvement decisions reuse domain value objects rather than re-reading raw trace strings;
- applying or rolling back an improvement is represented as an aggregate transition;
- adapter/provider-specific improvement application remains outside domain.

### Phase 6. Move Concrete Policy Construction To Composition

Search for replaceable policy or domain service construction inside application classes.

Examples:

- `new DynamicWorkflowReviewEscalationPolicy()`
- direct construction of confidence, gate, handoff, quality, or workflow policies in use cases.

Target:

- composition creates concrete implementations;
- use cases receive contracts;
- domain roots receive decision objects, snapshots, or refs.

Exit criteria:

- application use cases no longer instantiate replaceable policies directly;
- composition contains the explicit implementation choice.

Composition rule:

- composition wires concrete factories, policies, domain services, repositories, ports, and adapters;
- factories still return aggregate roots only;
- policies and domain services are injected separately when a use case needs their contracts;
- domain constructors should not receive SDK/CLI/provider/framework objects.

### Phase 7. Public Facade Review

Review:

- `features/agent-runtime/index.ts`
- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`

Rules:

- `inbound.ts` exposes use-case contracts.
- `read-model.ts` exposes immutable output/read contracts.
- `composition/index.ts` exposes composition entry points.
- root `index.ts` re-exports only the public facade.
- internal domain objects are not exported to consumers unless explicitly part of the agreed read model or inbound contract.

Exit criteria:

- no accidental public leakage of internal aggregate entities;
- existing consumers keep working through stable facade files.

### Phase 8. Validation And Fitness

Run after every implementation slice:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Future fitness checks:

- domain cannot import adapters, composition, SDK, CLI, MCP, filesystem, or framework modules;
- domain cannot import `conversation` or `chat-gateway`;
- factories return aggregate roots;
- application use cases do not instantiate replaceable policies directly;
- cross-aggregate links use refs, snapshots, events, or value objects.

## Stop Conditions

Pause implementation and explain the model issue if any of these occur:

- preserving `RuntimeExecutionPreparation` output requires changing public contracts;
- a root aggregate needs to own another aggregate's mutable entities;
- a factory needs to return a policy result or service result instead of an aggregate root;
- a policy needs to mutate state;
- domain code needs SDK, CLI, MCP, filesystem, storage, NestJS, or provider types;
- `agent-runtime` needs to import `conversation` or `chat-gateway` internals;
- `RuntimePreparation`, `Configuration`, or `Gate` becomes too broad to protect a clear invariant.

## Recommended First Work Slice

Start with a small slice:

1. Run baseline typecheck and tests.
2. Write the application helper classification.
3. Pick one low-risk helper whose classification is clear.
4. Move only the decision or construction responsibility that violates the rules.
5. Preserve all public outputs.
6. Run typecheck and tests.
7. Report the next slice before continuing.

The first code change should be small enough that a behavior regression is easy to locate.

Recommended first pass for the current module state:

1. Run baseline typecheck and tests.
2. Update the slice ledger for the currently open application files.
3. Pick one local decision in `dynamic-workflow-evidence-compiler.ts`, `context-load-planning.ts`, or `chat-runtime-policy.ts`.
4. Confirm that the decision can move into an existing domain object without changing inbound/read-model contracts.
5. Add or strengthen one value object, policy, or domain service.
6. Keep current exported functions/classes as wrappers when required by callers.
7. Run focused tests, then full `features/agent-runtime` typecheck and tests.

Do not start with provider execution selection.
`application/model-execution/agent-execution-selection.ts` contains concrete execution surface choices such as local CLI, OpenAI Agents SDK, Strands SDK, provider kind, or connection method.
Moving that directly into domain would leak execution technology into the domain.
If that area must be refactored, first propose a provider-neutral `Execution Configuration` model change and pause implementation.
