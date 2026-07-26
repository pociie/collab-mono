# Agent Runtime Domain Collaboration Refactor Execution Checklist

## Purpose

This document turns the current `agent-runtime` responsibility and domain-collaboration planning into an executable refactor checklist.

It is based on:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-bounded-context-refactor-execution-plan.md](./agent-runtime-bounded-context-refactor-execution-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The goal is to preserve the current `features/agent-runtime` behavior while making domain collaboration explicit through bounded contexts, aggregate roots, entities, value objects, policies, domain services, and factories.

This plan should be used before changing code in `features/agent-runtime` when the work may affect runtime preparation, context engineering, handoff, capability configuration, governance, execution, observation, quality, or improvement behavior.

## Refactor Boundary

`features/agent-runtime` owns AI agent runtime preparation and execution-facing domain behavior.

It owns:

- runtime-facing work planning;
- agent capability and runtime profile material;
- context package and context sufficiency material;
- handoff and continuation material;
- tool, skill, MCP, hook, sandbox, and output-contract capability;
- dynamic agent collaboration preparation;
- decision gates, clearance, trust, consensus, approval, revision, and review signals;
- provider-neutral run lifecycle;
- observation, trace, quality, and improvement lifecycle.

It does not own:

- conversation intent classification;
- websocket delivery;
- workspace approval UI publication;
- chat service orchestration state;
- concrete OpenAI, Strands, CLI, MCP, filesystem, storage, or NestJS behavior inside domain code;
- imports from `features/conversation` or `apps/services/chat-gateway` internals.

## Non-Negotiable Rules

- Preserve existing public inbound and read-model contracts unless a model-change pause is explicitly accepted.
- Keep external consumers on `features/agent-runtime/inbound.ts`, `features/agent-runtime/read-model.ts`, and `features/agent-runtime/composition/index.ts`.
- Do not start with broad directory moves.
- Add domain meaning first; move files only after the collaboration shape is stable.
- Aggregate roots own state transitions and invariants.
- Entities are concrete objects owned by one aggregate root.
- Value objects are immutable and carry domain meaning.
- Policies judge and do not mutate state.
- Domain services coordinate aggregate snapshots, refs, value objects, and policy decisions.
- Factories create or rehydrate aggregate roots only.
- Cross-aggregate relationships use refs, snapshots, value objects, domain commands, or domain events.
- Mutating aggregate methods return `void`.
- Non-mutating aggregate methods return domain-named value objects, snapshots, refs, or decision objects.
- Reusable read decisions should not be exposed only as raw booleans.
- Compatibility boolean wrappers may remain while existing consumers migrate.
- Use guard clauses instead of `else` branches.
- Move unreadable collection predicates into private intention-revealing methods.

## Stop Conditions

Stop implementation and explain the required model change before continuing if any of these occur:

- a public inbound port or read model must change;
- an aggregate root candidate cannot preserve current behavior;
- a factory needs to return a decision object instead of an aggregate root;
- a policy needs to mutate state;
- a domain service needs to mutate aggregate internals directly;
- one aggregate must hold or mutate another aggregate's internal entity;
- `RuntimePreparation`, `ContextPackage`, `Configuration`, `Gate`, or another root candidate becomes a god object;
- domain code needs SDK, CLI, MCP, filesystem, NestJS, websocket, storage, `conversation`, or `chat-gateway` implementation types;
- the current runtime execution output cannot be preserved without changing module ownership.

## Target Bounded Contexts

The twelve responsibility domains from the responsibility boundary should be implemented through fewer bounded contexts where collaboration pressure is high.

| Bounded context | Root aggregate | Participating aggregates | Collaboration offered |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, attach runtime material, apply governance, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, inspect, reuse, reload, revise, and continue runtime material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Align agent capability, tools, skills, MCP, hooks, sandbox, output contract, and provider-neutral projection. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion-agent, multi-agent, checkpoint, review, and handoff work. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Express approval, review, revision, consensus, quality, and execution-blocking decisions. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Track provider-neutral execution lifecycle, validation, failure, retry, and completion. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Normalize runtime events, evidence trails, trace records, and explanations. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate quality signals, harness metrics, regressions, findings, and heatmap state. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, and roll back runtime improvements. |

These are refactor targets, not a command to immediately create all directories.
Each context should be introduced only when an existing behavior can be moved behind that context without changing public behavior.

## Aggregate Code Pattern

Aggregate roots should express collaboration through behavior, not by exposing data structures.

Preferred shape:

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

  reloadReadiness(): ReloadReadiness {
    return ReloadReadiness.from({
      packageId: this.id,
      findings: this.findings.map((finding) => finding.snapshot()),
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

  private markRelatedFindingAsReloadRequested(loadRequest: LoadRequest): void {
    const finding = this.findFindingFor(loadRequest.itemRef());

    if (finding === undefined) {
      return;
    }

    finding.markReloadRequested(loadRequest);
  }

  private findFindingFor(itemRef: ContextItemRef): ContextFinding | undefined {
    return this.findings.find((finding) => finding.affects(itemRef));
  }
}
```

Avoid:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  throw new Error('...');
}
```

Also avoid:

```ts
if (validation.accepted()) {
  run.complete(validation.result());
} else {
  run.fail(validation.failure());
}
```

Prefer:

```ts
if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run;
}

run.complete(validation.result());
return run;
```

## Factory, Policy, And Domain Service Pattern

### Factory

Factories create or rehydrate aggregate roots only.

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Do not put judgment on factories:

```ts
export interface ConfigurationFactory {
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
}
```

### Policy

Policies judge one domain decision and return a decision value object.

Examples:

- `PreparationCompletenessPolicy`
- `ContextSufficiencyPolicy`
- `HandoffEvidencePolicy`
- `CapabilityCoveragePolicy`
- `ConfigurationCompatibilityPolicy`
- `CollaborationNeedPolicy`
- `GateDecisionPolicy`
- `ResultValidationPolicy`
- `QualityRegressionPolicy`
- `ImprovementEligibilityPolicy`

### Domain Service

Domain services coordinate multiple aggregate snapshots, refs, policy decisions, or value objects when the behavior does not naturally belong to one aggregate.

They may return:

- a value object;
- a decision object;
- an aggregate create input;
- a command object that an aggregate root can apply.

They must not mutate aggregate internals directly.

## Execution Sequence

### Phase 0. Baseline And Inventory

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Inventory public surfaces:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- Inventory application use cases that still make business decisions directly.
- Inventory domain roots that expose raw reusable booleans, mutable collections, or raw status strings.
- Inventory factories or helpers that return decisions instead of aggregate roots.

Exit criteria:

- Baseline behavior is known.
- Refactor targets are listed without changing code.

### Phase 1. Preserve Current Aggregates And Strengthen Encapsulation

Tasks:

- Rename private storage fields away from generic `snapshot` when they represent owned state.
- Clone mutable input arrays and mutable returned snapshots.
- Replace public reusable booleans with domain-named decision value objects plus compatibility wrappers.
- Move low-level collection checks into private invariant methods.
- Add tests for mutation isolation and decision object behavior.

Candidate areas:

- agent definitions;
- context packages;
- handoff packages;
- tool capability manifests;
- execution configuration;
- runtime sessions;
- quality and improvement objects.

Exit criteria:

- No public behavior changes.
- Existing tests pass.
- Each touched root owns its internal state more clearly.

### Phase 2. Introduce Or Clarify Runtime Preparation

Tasks:

- Identify the existing preparation behavior inside `prepare-runtime-execution-use-case.ts`.
- Introduce or refine `RuntimePreparation` only around behavior already present.
- Store participating aggregate references or snapshots, not mutable aggregates.
- Add readiness query methods that return domain-named value objects.
- Keep current `RuntimeExecutionPreparation` output unchanged.

Root collaboration should read like:

```ts
preparation.admit(plan);
preparation.attachContextPackage(contextPackage);
preparation.attachConfiguration(configuration);
preparation.applyGate(gate);
preparation.applyClearance(clearance);

const readiness = preparation.runtimePackageReadiness();
```

Exit criteria:

- Application use case still orchestrates loading and ports, but business readiness language is visible in domain code.
- No SDK or gateway terms leak into domain code.

### Phase 3. Refine Runtime Material

Tasks:

- Treat `ContextPackage` as the main root for context material.
- Keep handoff material connected through refs, snapshots, or domain commands.
- Move reload, sufficiency, missing evidence, and revision request meaning into value objects or policy decisions.
- Ensure continuation is reload-oriented rather than summary-repair oriented.

Exit criteria:

- Context and handoff material can be reused by preparation, collaboration, governance, observation, and quality without re-deriving primitive flags.

### Phase 4. Refine Runtime Capability

Tasks:

- Treat `Configuration` as the root for executable runtime boundaries.
- Keep `CapabilityManifest` comparable but separate from provider-specific setup.
- Express tool, skill, MCP, hook, sandbox, approval, descriptor pin, and output-contract compatibility through policies or value objects.
- Keep SDK/CLI projection in adapters or application projection, not in domain entities.

Exit criteria:

- Configuration can answer domain questions without knowing OpenAI, Strands, CLI, or MCP implementation details.

### Phase 5. Refine Runtime Governance

Tasks:

- Treat `Gate` as the root for decision signals.
- Keep `Clearance` as execution readiness material, not a transport status.
- Express review, approval, revision, consensus, negotiation, block, and quality gate states as domain value objects.
- Ensure gate policies judge without mutating gate state.

Exit criteria:

- Use cases no longer manually combine raw confidence, evidence, and approval flags to decide next steps.

### Phase 6. Refine Runtime Collaboration

Tasks:

- Treat `Collaboration` as the root for single-agent, companion-agent, and multi-agent work shape.
- Use capability coverage, context sufficiency, handoff evidence, and gate results as inputs.
- Avoid keyword-based reviewer or specialist selection.
- Express step, participant, checkpoint, handoff edge, and review point relationships through internal entities and refs.

Exit criteria:

- Dynamic workflow planning can reuse collaboration behavior without duplicating reviewer, context collector, or specialist-selection logic.

### Phase 7. Refine Runtime Execution

Tasks:

- Treat `Run` as the provider-neutral execution lifecycle root.
- Keep concrete runtime drivers behind outbound ports and adapters.
- Let result validation and failure interpretation be policy/domain-service responsibilities.
- Let `Run` own lifecycle transitions such as start, complete, fail, retry, and cancel.

Exit criteria:

- CLI, OpenAI Agents SDK, and Strands SDK results can be normalized into the same run lifecycle without domain-level provider conditionals.

### Phase 8. Refine Observation, Quality, And Improvement

Tasks:

- Treat `Timeline` as the observation root.
- Treat `Assessment` as the quality root.
- Treat `Proposal` as the improvement root.
- Keep observation records provider-neutral.
- Let quality evaluation produce assessment create input or decision value objects.
- Let proposals own review, apply, observe, reject, and rollback lifecycle.

Exit criteria:

- Harness and observer behavior can inspect trace, quality, and improvement evidence without parsing provider-specific or use-case-local data.

### Phase 9. Public Facade And Composition Cleanup

Tasks:

- Keep only intended public exports in:
  - `features/agent-runtime/index.ts`
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- Keep domain internals inside domain concept directories.
- Expose aggregate roots, necessary value objects, domain events, policies, services, and factories from `domain/<concept>/index.ts` only when they are intended for module-internal collaboration.
- Keep concrete adapter wiring inside composition.

Exit criteria:

- External modules do not import domain internals directly.
- Composition wires factories, policies, services, and adapters through stable contracts.

## Slice Selection Rule

Each implementation slice should satisfy all of the following:

- touches one bounded context or one existing aggregate root;
- preserves current public output;
- adds or updates tests around the domain behavior;
- does not require broad directory movement;
- can be verified by targeted tests, typecheck, and eventually full `agent-runtime` tests.

Preferred first slices:

1. strengthen encapsulation and mutation ownership in existing aggregates;
2. promote reusable boolean decisions into value objects;
3. move repeated low-level conditions into private invariant methods;
4. introduce policy decision objects where judgment is repeated;
5. only then introduce new bounded-context roots.

## Validation

Run after each slice:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- <target-test-file>
```

Run before closing a larger phase:

```bash
npm --prefix features/agent-runtime test
```

Manual review questions:

- Did the application use case become thinner?
- Does the aggregate root own the state transition?
- Did a read method return a domain object instead of a raw reusable primitive?
- Did a factory return only an aggregate root?
- Did a policy avoid mutation?
- Did a domain service avoid mutating aggregate internals?
- Did the slice avoid SDK, CLI, MCP, filesystem, NestJS, websocket, storage, `conversation`, and `chat-gateway` leakage into domain code?
- Is the change behavior-preserving?

## Documentation Updates

Update these when a phase stabilizes:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)
- [agent-runtime-domain-factory-di-map.svg](./agent-runtime-domain-factory-di-map.svg)

Do not update diagrams before the code model is validated unless the diagram is explicitly being used as a proposal.
