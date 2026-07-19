# Agent Runtime Domain Collaboration Refactor Execution Roadmap

## Purpose

This document is the execution roadmap for refactoring `features/agent-runtime` while preserving current behavior.

It connects the modeling documents below to concrete implementation steps:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is not to rewrite the module.
The goal is to move procedural application logic into reusable domain collaborations without breaking the public runtime API.

## Refactor Intent

`agent-runtime` should remain the runtime domain for AI agent execution.
It should prepare and govern runtime execution through domain objects that express:

- runtime work planning;
- runtime material and context readiness;
- execution configuration;
- decision gates;
- runtime collaboration;
- execution lifecycle;
- observation;
- quality;
- improvement.

Application use-cases should become thin coordinators.
They should load inputs, call factories, policies, domain services, aggregate roots, and ports, then project outputs.

Domain objects should own domain language and invariants.
Adapters and composition should own SDK, CLI, MCP, filesystem, storage, and framework details.

## Current State

The module already contains many target domain areas:

```text
features/agent-runtime/
  inbound.ts
  read-model.ts
  composition/
  application/
  domain/
    agent-definition/
    confidence/
    context-package/
    decision-gate/
    execution-configuration/
    handoff/
    quality/
    runtime-collaboration/
    runtime-preparation/
    runtime-session/
    tooling/
    trace/
    workflow-declaration/
  adapters/
```

The main problem is not missing folders.
The problem is that some application helpers and use-cases still perform domain decisions procedurally.

The refactor should therefore proceed by behavior-preserving slices:

1. identify one procedural decision;
2. move the decision meaning into a domain value object, policy, domain service, or aggregate root method;
3. keep existing primitive helpers as compatibility wrappers when needed;
4. keep public inbound and read-model contracts stable;
5. add or update focused tests;
6. run typecheck and tests.

## Public Compatibility Boundary

These files are public compatibility boundaries and should not be changed casually:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

If a refactor requires changing an inbound contract, read model, or composition entry, stop implementation and explain the model change first.

## Non-Negotiable Rules

- `agent-runtime` must not depend on `conversation` or `chat-gateway` internals.
- Domain code must not import SDK, CLI, MCP, filesystem, storage, websocket, NestJS, or provider framework types.
- Aggregate roots own state transitions and invariants.
- Entities are mutated only through their aggregate root.
- Cross-aggregate relationships use refs, snapshots, domain events, or value objects.
- Policies judge and return decision value objects; they do not mutate aggregate state.
- Domain services coordinate aggregate snapshots, value objects, or policy results.
- Factories create or rehydrate aggregate roots only.
- Mutating aggregate root methods return `void`.
- Public aggregate read methods return domain-named value objects, snapshots, refs, or decision objects.
- Reusable public boolean decisions should be wrapped by a domain value object.
- Existing boolean helpers may remain as compatibility wrappers.
- Avoid `else` when a guard clause can return, throw, or perform a terminal transition.
- Complex collection checks should be extracted to intention-revealing private methods.

## Stop Conditions

Stop the refactor and explain the required model change if any of these occur:

- A factory needs to return something other than an aggregate root.
- A policy needs to mutate aggregate state.
- A domain service starts owning aggregate lifecycle state.
- A root aggregate becomes a god object that owns every participating aggregate's internal data.
- Two aggregates require shared mutable state to preserve an invariant.
- A public inbound/read-model contract must change to preserve behavior.
- Domain code needs provider, SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types.
- A bounded context cannot communicate through refs, snapshots, domain events, or value objects.
- Existing behavior cannot be preserved by a compatibility wrapper.

## Target Bounded Contexts

The responsibility boundary document identifies twelve collaboration domains.
For implementation, they should be expressed through these bounded context roots:

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Decide whether runtime work can become a prepared execution package. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, and revise runtime context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish tool, skill, MCP, hook, sandbox, approval, and output contract consistency. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, and multi-agent work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approval, review, revision, negotiation, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Represent provider-neutral execution lifecycle, result validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, harness metrics, and findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime improvements. |

These are not instructions to move every file immediately.
They are ownership targets used to decide where behavior belongs.

## Implementation Phases

### Phase 0. Baseline Lock

Run the current checks before any code refactor:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Record current failures separately from refactor failures.

Review the public compatibility boundary:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Exit criteria:

- baseline command results are known;
- public contract files are identified;
- no implementation starts by changing external contracts.

### Phase 1. Classify Remaining Procedural Logic

Inspect application helpers and use-cases for procedural domain decisions:

```text
application/chat-runtime-assembly.ts
application/chat-runtime-context.ts
application/chat-runtime-manifest.ts
application/runtime-preparation-lifecycle.ts
application/runtime-tool-projection.ts
application/runtime-capability-load-planning.ts
application/context-load-planning.ts
application/dynamic-workflow-evidence-compiler.ts
application/runtime-task-profile-deriver.ts
application/tool-runtime/*
application/use-cases/*
```

Classify each candidate:

| Current behavior | Target |
|---|---|
| Owns lifecycle transition or invariant | Aggregate root method |
| Judges sufficiency, compatibility, permission, risk, trust, quality, or eligibility | Policy |
| Combines multiple aggregate snapshots or policy decisions | Domain service |
| Creates or rehydrates a root | Factory |
| Converts application DTOs into domain input | Application assembler |
| Converts domain state into public output | Application projector/read model |
| Touches SDK, CLI, MCP, filesystem, storage, provider, or framework details | Adapter or composition |

Exit criteria:

- each candidate has a target classification;
- ambiguous candidates are marked as model-review candidates;
- no mechanical file move is performed just to match folders.

### Phase 2. Strengthen Aggregate Root Read Models

Continue with small, safe slices.
Look for public aggregate methods that expose reusable decisions as raw booleans or repeated collection checks.

Preferred pattern:

```ts
const coverage = inspection.payloadCoverage();

if (!coverage.includesInstructionPayload()) {
  return coverage.toFinding();
}
```

Compatibility wrapper pattern:

```ts
hasInstructionPayload(): boolean {
  return this.payloadCoverage().includesInstructionPayload();
}
```

Targets:

- `context-package/runtime-context-inspection.ts`
- `context-package/context-sufficiency-review.ts`
- `handoff/handoff-package-readiness.ts`
- `tooling/tool-capability-provisioning.ts`
- `workflow-declaration/dynamic-workflow-planning-policy.ts`
- `quality/improvement-policy.ts`

Exit criteria:

- reusable primitive decisions are represented by domain-named value objects;
- existing boolean methods remain when other code still uses them;
- tests prove both the new domain object and compatibility wrapper.

### Phase 3. Thin Runtime Preparation Use Case

Target:

```text
application/use-cases/prepare-runtime-execution-use-case.ts
```

Goal:

- preserve `PrepareRuntimeExecution` output;
- make the use-case read as orchestration over domain collaborations;
- avoid moving adapter/provider concerns into the domain.

Target shape:

```ts
const preparation = preparationFactory.create(preparationInput);

materialPolicy.applyTo(preparation, material);
capabilityPolicy.applyTo(preparation, configuration);
gatePolicy.applyTo(preparation, gate);

const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return projector.interruption(preparation, readiness);
}

return projector.prepared(preparation, readiness);
```

The exact method names should use current domain language.
Avoid generic names such as `process`, `resolve`, `handle`, or `run`.

Exit criteria:

- public output shape remains stable;
- business decisions are expressed by domain objects;
- application code mostly loads collaborators, invokes domain behavior, and projects output.

### Phase 4. Separate Runtime Material Collaboration

Goal:

- keep context and handoff collaboration rich;
- avoid making `RuntimePreparation` own all context/handoff internals.

Work areas:

```text
domain/context-package/
domain/handoff/
application/context-load-planning.ts
application/handoff-package-planning.ts
application/use-cases/build-handoff-context-package-use-case.ts
application/use-cases/evaluate-context-sufficiency-use-case.ts
application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

Target collaboration:

```ts
contextPackage.include(item);
contextPackage.recordFinding(finding);
contextPackage.requestReload(loadRequest);

handoffPackage.recordContinuation(continuation);
handoffPackage.acceptContextSummary(contextPackage.summary());
```

Rules:

- `ContextPackage` owns loaded context, inspection, sufficiency, findings, and reload requests.
- `HandoffPackage` owns continuation, handoff evidence, reload intent, and missing evidence.
- They communicate through summaries, refs, or evidence value objects.
- Neither root mutates the other root's internal entities.

Exit criteria:

- reload/revision decisions are domain named;
- evidence gate logic does not become a warning-only metric;
- missing handoff evidence can produce a revision-oriented domain result.

### Phase 5. Separate Runtime Capability Collaboration

Goal:

- make `Configuration` the root for safe execution configuration;
- preserve SDK/CLI native tooling integration in adapters/composition.

Work areas:

```text
domain/execution-configuration/
domain/tooling/
application/runtime-tool-projection.ts
application/runtime-capability-load-planning.ts
application/runtime-filesystem-sandbox.ts
adapters/outbound/model-execution/
adapters/outbound/framework/
```

Rules:

- `Configuration` owns approval, grants, output contract, boundaries, and provider-neutral projection decisions.
- `CapabilityManifest` owns available tool, skill, MCP, hook, and sandbox capability declarations.
- Provider-specific flags, tool registration, SDK native tool choices, and CLI command constraints stay outside the domain.
- The domain may describe what is allowed; adapters decide how to project it into OpenAI Agents SDK, Strands SDK, or CLI.

Exit criteria:

- tool, MCP, skill, hook, sandbox decisions are represented as domain decisions;
- SDK/CLI-specific execution details are not imported by domain code;
- tests cover approval and projection compatibility.

### Phase 6. Separate Runtime Collaboration Planning

Goal:

- avoid fixed phrase-based agent spawning;
- express single-agent, companion-agent, and multi-agent decisions as evidence-based collaboration.

Work areas:

```text
domain/runtime-collaboration/
domain/workflow-declaration/
application/dynamic-workflow-evidence-compiler.ts
application/dynamic-workflow-planning.ts
application/use-cases/plan-dynamic-workflow-use-case.ts
application/use-cases/prepare-dynamic-workflow-execution-use-case.ts
```

Rules:

- `Collaboration` owns participants, steps, checkpoints, handoff links, and collaboration state.
- `workflow-declaration` can continue representing workflow specs and materialization.
- Evidence inputs should be value objects, not current-route string checks.
- Registered agent coverage, context sufficiency, risk, verifiability, and domain complexity should contribute to collaboration needs.

Exit criteria:

- dynamic workflow planning does not rely on narrow phrase checks;
- collaboration decisions can express single-agent sufficiency and multi-agent need;
- existing workflow preparation outputs remain compatible.

### Phase 7. Separate Governance, Observation, Quality, And Improvement

Goal:

- keep gates, trace, quality assessment, and improvement proposals reusable;
- prevent one god object from judging every quality and runtime condition.

Work areas:

```text
domain/decision-gate/
domain/trace/
domain/quality/
application/use-cases/record-execution-trace-use-case.ts
application/use-cases/record-workflow-observation-use-case.ts
application/use-cases/compute-quality-heatmap-use-case.ts
application/use-cases/propose-improvement-use-case.ts
application/use-cases/apply-improvement-use-case.ts
application/use-cases/rollback-improvement-use-case.ts
```

Rules:

- `Gate` records signals, requirements, revisions, scores, and decisions.
- `Timeline` records normalized runtime observations and evidence trails.
- `Assessment` judges quality from timeline and gate evidence.
- `Proposal` is the root for improvement lifecycle because not every improvement is applied.
- Improvement application and rollback remain explicit lifecycle transitions.

Exit criteria:

- quality and improvement logic is not hidden in application use-cases;
- domain services coordinate snapshots instead of mutating multiple roots;
- proposal lifecycle remains inspectable.

### Phase 8. Composition And Factory Wiring

Goal:

- keep object construction and implementation selection outside use-cases;
- keep factory contracts narrow.

Rules:

- Domain factories return aggregate roots only.
- Composition wires factory implementations, policies, and domain services.
- A factory may receive entity or value-object creation helpers, but it must not expose policy, service, or adapter shortcuts.
- Use-cases depend on contracts, not concrete classes.

Expected composition shape:

```ts
export const createPrepareRuntimeExecutionUseCase = ({
  runtimePreparationFactory,
  materialAssessment,
  capabilityAssessment,
  gateAssessment,
  runtimePreparationProjector,
  // outbound ports
}: Dependencies): PrepareRuntimeExecution => {
  return new PrepareRuntimeExecutionUseCase({
    runtimePreparationFactory,
    materialAssessment,
    capabilityAssessment,
    gateAssessment,
    runtimePreparationProjector,
    // outbound ports
  });
};
```

Exit criteria:

- use-cases do not instantiate domain services, policies, or aggregate roots directly except through injected factories;
- composition owns concrete implementation choices;
- provider selection remains outside the domain.

### Phase 9. Facade And Governance Cleanup

Goal:

- keep module encapsulation stable;
- make only the intended public surface importable by consumers.

Rules:

- External modules should use:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
  - root `features/agent-runtime/index.ts` if it re-exports those surfaces.
- Domain internals are for module-internal use unless intentionally exported through a domain concept index.
- Avoid direct external imports from deep `domain/*`, `application/use-cases/*`, or `adapters/*`.

Fitness candidates:

- forbid `conversation` and `chat-gateway` imports inside `features/agent-runtime/domain/**`;
- forbid provider/framework imports inside `features/agent-runtime/domain/**`;
- flag external imports from `features/agent-runtime/application/use-cases/**`;
- flag factories returning non-root objects;
- flag policies that mutate aggregates.

Exit criteria:

- public facade is documented;
- deep-import violations are known or eliminated;
- fitness checks are planned or implemented.

## Immediate Work Order

The safest next implementation order is:

1. run baseline typecheck and tests;
2. inspect `context-package/runtime-context-inspection.ts`;
3. introduce a domain-named read value object if reusable primitive decisions are still exposed;
4. keep existing helper methods as wrappers;
5. add focused tests;
6. run typecheck and tests;
7. repeat for the next smallest procedural decision.

This keeps the refactor reversible and avoids large model changes before the current behavior is protected.

## Verification

After each safe slice:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

When touching public contracts or composition:

```sh
npm run typecheck
```

If broader integration is affected, run the relevant e2e or chat-gateway checks before continuing.

## Review Questions

Use these questions before merging each slice:

- Did the public inbound or read-model contract change?
- Did an aggregate root gain behavior that belongs to a policy or domain service?
- Did a factory return something other than an aggregate root?
- Did a policy mutate state?
- Did application code still make a domain decision that now has a domain object?
- Did domain code import provider, SDK, CLI, MCP, filesystem, storage, framework, `conversation`, or `chat-gateway` types?
- Did the refactor introduce a god aggregate?
- Are existing primitive helpers compatibility wrappers rather than the source of truth?
- Are tests covering both preserved behavior and the new domain object?
