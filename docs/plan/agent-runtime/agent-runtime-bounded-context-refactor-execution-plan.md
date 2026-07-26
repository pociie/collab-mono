# Agent Runtime Bounded Context Refactor Execution Plan

## Purpose

This plan describes how to refactor `features/agent-runtime` toward the bounded-context and aggregate-root model defined in:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)

The refactor must preserve the current feature behavior and public contracts while moving procedural application logic into richer domain collaborations.

If the implementation requires changing the domain model, public inbound contract, or bounded context ownership described below, stop the implementation and document the proposed model change before continuing.

## Current State

`agent-runtime` already has a mostly hexagonal structure:

- `inbound.ts`
  - public inbound use-case contracts
- `read-model.ts`
  - public immutable output and read contracts
- `composition/`
  - concrete use-case and policy wiring
- `application/ports/inbound/`
  - use-case contracts
- `application/use-cases/`
  - use-case factories and orchestration
- `domain/`
  - current domain objects for runtime session, context package, handoff, tooling, workflow declaration, confidence, trace, quality, and presets
- `adapters/`
  - concrete SDK, CLI, MCP, session store, and framework integrations

The main issue is not absence of structure.
The issue is that several runtime collaborations are still expressed as procedural application orchestration rather than domain-root collaboration.

The most visible example is `prepare-runtime-execution-use-case.ts`, which currently coordinates:

- context assembly
- guardrail preparation
- manifest projection
- context inspection
- confidence preparation
- dynamic workflow planning
- trace projection

This behavior should stay intact, but the collaboration should be represented through bounded context roots such as `RuntimePreparation`, `ContextPackage`, `Configuration`, and `Gate`.

## Target Bounded Contexts

The refactor follows the bounded context map from the responsibility boundary document.

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, assemble execution readiness material, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, reload, or request revision for context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, or multi-agent cooperation. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approve, review, revise, negotiate, or block. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Execute a prepared runtime request, validate result, represent failure, and drive retry state. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, explanations, evidence trails, and trace history. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, harness metrics, heatmap, and actionable findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back improvements. |

## Non-Negotiable Refactor Rules

- Preserve existing public inbound and read-model contracts unless a model-change pause is explicitly triggered.
- Keep external consumers on `@collab/feature-agent-runtime/inbound`, `@collab/feature-agent-runtime/read-model`, and `@collab/feature-agent-runtime/composition`.
- Keep SDK, CLI, MCP, filesystem, websocket, storage, and framework details out of domain code.
- Do not introduce imports from `conversation` or `chat-gateway` into `agent-runtime/domain`.
- Factories create or rehydrate aggregate roots only.
- Policies judge and do not mutate aggregate state.
- Domain services coordinate multiple snapshots, policy results, or value objects.
- Aggregate roots own mutable state transitions and invariants.
- Cross-aggregate relationships are represented as refs, snapshots, domain events, policy results, or domain service results.
- Mutating aggregate methods return `void`.
- Query methods return domain-named value objects, snapshots, refs, or decision objects.
- Reusable aggregate read decisions should be value objects; boolean read methods may remain only as compatibility wrappers.
- Use guard clauses rather than nested `else` branches in use-case examples and implementation.

## Stop Conditions

Stop implementation and explain the required model change if any of these happen:

- `RuntimePreparation` becomes indistinguishable from `Plan`.
- `Configuration` becomes a god aggregate that owns all capability, tool, sandbox, contract, and provider behavior directly.
- `Gate` starts calculating confidence, quality, approval, negotiation, and revision itself instead of recording signals and applying policy results.
- `ContextPackage` and `HandoffPackage` must share mutable state to preserve an invariant.
- Existing `RuntimeExecutionPreparation` output cannot be preserved without public contract changes.
- Domain code needs to import SDK, CLI, MCP, filesystem, storage, or framework types.
- Domain code needs to import `conversation` or `chat-gateway` internals.
- A factory needs to return anything other than an aggregate root.
- A policy needs to mutate an aggregate to produce its result.

## Phase 0. Baseline Lock

Before refactoring code, record the current behavior.

Tasks:

- Run `npm --prefix features/agent-runtime run typecheck`.
- Run `npm --prefix features/agent-runtime test`.
- Identify existing failing tests, if any.
- Treat existing failures as baseline issues and do not hide them inside the refactor.
- Capture the current public surface:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- Capture the current runtime preparation output shape from `application/ports/inbound/prepare-runtime-execution.ts`.

Exit criteria:

- Baseline command results are known.
- Public contract files are identified as compatibility boundaries.
- Any existing failures are separated from refactor-induced failures.

## Phase 1. Introduce Runtime Preparation Domain

Start with `RuntimePreparation` because it provides the safest first seam.
It can sit behind the existing `prepareRuntimeExecution` use case without changing external output.

Target location:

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

Objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `RuntimePreparation` | Aggregate root | Owns the runtime preparation lifecycle and exposes whether a runtime package can be prepared. |
| `PreparationMaterial` | Entity | Records participating aggregate references attached to preparation. |
| `ReadinessRecord` | Entity | Records applied gate and clearance references. |
| `PreparationState` | Value object | Represents admitted, waiting, ready, interrupted, or blocked state. |
| `PreparationIssue` | Value object | Represents missing material, incompatible configuration, failed gate, or blocked clearance. |
| `PreparationCompletenessPolicy` | Policy | Judges whether required material is present. |
| `PreparationPackagePolicy` | Policy | Judges whether a preparation may produce a runtime execution package. |
| `RuntimePreparationFactory` | Factory | Creates or rehydrates `RuntimePreparation`. |

Required root messages:

- `admit(plan)`
- `attachCapabilityManifest(manifest)`
- `attachContextPackage(contextPackage)`
- `attachHandoffPackage(handoffPackage)`
- `attachConfiguration(configuration)`
- `applyGate(gate)`
- `applyClearance(clearance)`
- `recordIssues(issues)`
- `canPrepareRuntimePackage()`
- `snapshot()`

Implementation constraints:

- Store only participating aggregate refs.
- Do not depend on current application DTOs directly.
- Add minimal adapter methods if existing objects do not yet expose `ref()`.
- Prefer small reference value objects over raw string fields where feasible.
- Keep current `RuntimeExecutionPreparation` output unchanged.

Tests:

- Cannot become ready before a plan is admitted.
- Ready preparation requires configuration.
- Blocked clearance prevents package preparation.
- Gate reference is recorded without mutating gate internals.
- Snapshot clones internal mutable collections.

## Phase 2. Thread Runtime Preparation Through Existing Use Case

Target file:

- `features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`

Goal:

- Keep `PrepareRuntimeExecution.conduct(input)` output exactly compatible.
- Use `RuntimePreparation` internally to represent the preparation lifecycle.

Current orchestration:

```text
assembly -> guardrail -> manifest -> inspection -> confidence -> dynamic workflow -> trace
```

Target orchestration:

```text
existing preparation data creation
-> RuntimePreparation root records material and decisions
-> existing RuntimeExecutionPreparation output projection
```

Implementation approach:

- Keep existing preparer interfaces during the first pass.
- Add a `RuntimePreparationRootPreparer` or equivalent application collaborator only if it remains thin.
- Let domain root record state.
- Let existing manifest, inspection, confidence, dynamic workflow, and trace projection remain application-level until their domain roots are introduced.

Exit criteria:

- Existing tests still pass.
- `RuntimePreparation` is used by `prepareRuntimeExecution`.
- No public output shape changes.
- Application use-case reads more like domain collaboration and less like business decision logic.

## Phase 3. Introduce Runtime Capability Configuration

Target location:

```text
features/agent-runtime/domain/execution-configuration/
  index.ts
  configuration.ts
  grant.ts
  approval.ts
  boundary.ts
  contract.ts
  projection.ts
  configuration-policies.ts
  configuration-factory.ts
```

Root:

- `Configuration`

Participating aggregate:

- `CapabilityManifest`

Initial integration candidates:

- `domain/tooling/tool-capability-set.ts`
- `domain/tooling/runtime-filesystem-sandbox.ts`
- `domain/tooling/tool-capability-provisioning.ts`
- `domain/runtime-session/runtime-output-contract.ts`
- `application/runtime-tool-projection.ts`

Important caution:

- Do not move every tooling object at once.
- Start by making `Configuration` a domain facade over grants, approval needs, boundaries, output contract, and provider-neutral projection.
- Keep provider-specific SDK/CLI projection in application or adapters.

Required root messages:

- `acceptCapabilityManifest(manifest)`
- `allow(grant)`
- `requireApproval(approval)`
- `constrainTo(boundary)`
- `expect(contract)`
- `projectFor(surface)`
- `snapshot()`

Stop if:

- `Configuration` needs to know concrete OpenAI, Strands, CLI, MCP server, filesystem, or environment details.
- Existing `ToolCapabilitySet` semantics cannot be represented as grants without losing behavior.

## Phase 4. Introduce Runtime Governance Gate

Target location:

```text
features/agent-runtime/domain/decision-gate/
  index.ts
  gate.ts
  signal.ts
  requirement.ts
  revision.ts
  decision.ts
  score.ts
  gate-policies.ts
  gate-factory.ts
```

Root:

- `Gate`

Participating aggregates:

- `Clearance`
- `Assessment`

Initial integration candidates:

- `domain/confidence/*`
- `domain/quality/quality-gate.ts`
- `domain/handoff/handoff-evidence-gate.ts`
- `application/execution-confidence-evaluation.ts`
- `application/use-cases/evaluate-handoff-evidence-gate-use-case.ts`

Required root messages:

- `record(signal)`
- `require(requirement)`
- `requestRevision(revision)`
- `satisfy(requirementRef)`
- `pass(decision)`
- `block(decision)`
- `canProceed()`
- `snapshot()`

Important split:

- `Gate` records and transitions governance state.
- `ConfidencePolicy`, `ConsensusPolicy`, `ApprovalPolicy`, `ReviewPolicy`, `NegotiationPolicy`, and `QualityGatePolicy` decide what the gate should do.
- `GateAssessment` or similar domain service may coordinate multiple snapshots and produce `GateCreateInput`.

Stop if:

- `Gate` starts calculating every confidence or quality dimension itself.
- Gate requirements need to mutate `Clearance` or `Assessment` internals.

## Phase 5. Strengthen Runtime Material Through ContextPackage

Target existing location:

```text
features/agent-runtime/domain/context-package/
```

Root:

- `ContextPackage`

Participating aggregate:

- `HandoffPackage`

Focus:

- Preserve current context package behavior.
- Replace hard-to-read collection checks with intention-revealing methods.
- Add explicit continuation links to handoff package refs where needed.
- Keep `HandoffPackage` independent.

Potential root messages:

- `include(item)`
- `reject(itemRef, finding)`
- `linkContinuation(handoffPackage)`
- `requestReload(loadRequest)`
- `recordFinding(finding)`
- `support()`

Stop if:

- `ContextPackage` must own handoff decisions or remaining work directly.
- Handoff evidence gate behavior cannot remain in `handoff`.

## Phase 6. Reclassify Existing Application Helpers

Review these files and classify them under the new model:

- `application/chat-runtime-assembly.ts`
- `application/chat-runtime-manifest.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-preparation-trace-projector.ts`
- `application/runtime-capability-load-planning.ts`
- `application/context-load-planning.ts`

Classification rules:

- If it mutates domain state, move behavior behind an aggregate root.
- If it judges permission, sufficiency, compatibility, or risk, make it a policy.
- If it coordinates multiple aggregate snapshots, make it a domain service.
- If it converts domain state to external output, keep it as an application projector/presenter.
- If it touches SDK/CLI/MCP/filesystem/provider details, keep it in application, adapter, or composition.

Exit criteria:

- A written classification exists before moving code.
- Ambiguous objects are paused for model review before implementation.

## Phase 7. Move Concrete Policy Construction Into Composition

Current issue:

- Some application classes construct policies directly.

Example:

```ts
new DynamicWorkflowReviewEscalationPolicy()
```

Target:

- Composition creates concrete policies.
- Application use-cases depend on policy/domain service interfaces.
- Domain roots receive decisions, not concrete infrastructure.

Affected areas:

- `composition/runtime-execution-preparation.ts`
- `application/use-cases/prepare-runtime-execution-use-case.ts`
- `composition/dynamic-workflow-planning.ts`
- `composition/handoff-evidence-gate.ts`
- `composition/negotiation-session.ts`

Exit criteria:

- Policy defaults are wired from composition or domain factory creation inputs.
- Application classes no longer instantiate replaceable policies directly.

## Phase 8. Public Facade And Read Model Review

Review:

- `features/agent-runtime/index.ts`
- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`

Goal:

- Keep public facade stable while reducing leakage of internal domain implementation details.
- Do not break existing consumers during early phases.
- Introduce stable read-model aliases before removing direct domain type re-exports.

Rules:

- `inbound.ts` exposes use-case contracts only.
- `read-model.ts` exposes immutable snapshots/read contracts only.
- `composition/index.ts` exposes composition entry points only.
- Root `index.ts` stays small and does not become a grab-bag barrel.

Stop if:

- Removing a direct domain export breaks consumers and no stable read-model alias exists yet.

## Phase 9. Validation And Fitness

Run after each implementation phase:

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Add or update tests for:

- `RuntimePreparation` invariants
- `Configuration` grant/boundary/approval invariants
- `Gate` requirement/revision/proceed invariants
- `ContextPackage` continuation and reload invariants
- `prepareRuntimeExecution` output compatibility
- composition wiring for policy injection

Future fitness checks:

- domain must not import adapters, composition, SDK, CLI, MCP, filesystem, or framework modules;
- domain must not import `conversation` or `chat-gateway`;
- factories must return aggregate roots;
- application use-cases must not instantiate replaceable policies directly;
- cross-aggregate links must use refs, snapshots, events, or value objects.

## Recommended First Implementation Slice

Start with `RuntimePreparation`.

Reasons:

- It matches the highest-pressure use case: runtime execution preparation.
- It can be introduced without changing public output contracts.
- It provides a root for existing procedural preparation flow.
- It creates a clean seam for later `Configuration` and `Gate` work.

First slice:

1. Add `domain/runtime-preparation`.
2. Implement `RuntimePreparation`, `PreparationMaterial`, `PreparationState`, `PreparationIssue`, policies, and factory.
3. Add invariant tests.
4. Thread the root into `prepare-runtime-execution-use-case.ts`.
5. Preserve `RuntimeExecutionPreparation` output.
6. Run typecheck and tests.
7. Report whether the next safe slice is `Configuration`, `Gate`, or `ContextPackage`.
