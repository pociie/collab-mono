# Phase 1D Request-Slice Decomposition Policy Work Order

## Status And Authority

- Status: `candidate_e4_required`
- Candidate slice: `phase1d-request-slice-decomposition-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Candidate readiness decision:
  [Phase 1D Readiness](../readiness/phase-1d-readiness.md)
- Dependency deliveries:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md),
  [Phase 1B Operating-Shape Selection Policy Delivery](../delivery/phase-1b-operating-shape-selection-policy-delivery.md),
  and
  [Phase 1C Purpose And Workstream Derivation Policy Delivery](../delivery/phase-1c-purpose-workstream-derivation-policy-delivery.md)
- Candidate source base: `59242941dedb74e7c941857ccb7c55267a8c5bff`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: none

This is a source-controlled candidate contract only. It may be implemented
only after a fresh independent E4 validator accepts one clean immutable
candidate revision and the accepted activation checkpoint materializes the
bounded context, assignments, claims, and handoffs defined below. Candidate
authoring, audit fan-in, or a mode label grants no source-write, integration,
commit, runtime, capability, or human authority.

## Outcome Contract

Add one private, provider-neutral, pure-domain policy that converts value-safe
normalized outcome-boundary and dependency facts for one request into ordered
bounded candidate slices. It retains alternative outcome relationships and
evidence attribution, fails closed on invalid graphs or replayable authority
material, and always reports `authorityEffect: none`.

The policy does not parse raw prompts or discover boundaries from natural
language. It does not derive purpose, workstream, execution mode, pattern,
capability, evidence policy, execution surface, provider/model, composition,
assignment, claim, or effective envelope. It only turns already normalized
bounded-outcome facts into the upstream slice graph consumed independently by
the completed Phase 1B and Phase 1C policies.

## Dependency-Order Decision

The post-Phase-1C successor audit used a read-only `fan_out_fan_in` composition:

| Lane            | Task / Dispatch                          | Evidence           | Result                                                                       |
| --------------- | ---------------------------------------- | ------------------ | ---------------------------------------------------------------------------- |
| plan contract   | `task_c16a56e4974d` / `ctx_4d4c2050dae8` | `msg_5bd28fb15d82` | request-slice decomposition is the earliest open Phase 1 dependency          |
| source boundary | `task_e97cf9912e0b` / `ctx_40e0ce793cab` | `msg_d858c42f261d` | the same private three-path behavioral slice fits the current owner boundary |

Both reports converged, so no ordering adjudicator is required. Both
`worker_done` messages were rejected by Orca with
`dispatch_capability_invalid` after a startup/input race. Their full read-only
reports are retained as non-authorizing candidate-order evidence, while the
assignments are marked failed for lifecycle accounting. This document must not
describe that run as normal worker completion.

This slice precedes the alternatives for these reasons:

1. Phase 1A can validate a dependency-aware routing-plan representation, but
   no policy derives bounded slices.
2. Phase 1C accepts exactly one already-bounded outcome and returns `rescope`
   for mixed or unbounded material, so mixed work cannot yet enter the
   per-slice policies deterministically.
3. Conversation/legacy translation crosses an explicit compatibility edge and
   must not be smuggled into Agent Runtime domain imports.
4. capability request, owner decision, and additive evidence resolution are
   separately ordered policies and cannot be collapsed into one successor.
5. normalized pattern-graph resolution remains downstream of bounded slices,
   semantic candidates, requested capabilities, and owner-policy decisions.

## Exact Input Contract

`decomposeRequestSlices` accepts one exact value-safe object:

| Field           | Contract                                                              |
| --------------- | --------------------------------------------------------------------- |
| `requestRef`    | non-empty stable request ref; never raw request content               |
| `planRef`       | non-empty stable candidate-plan ref supplied by its owner             |
| `boundaryState` | `single_requested_outcome`, `mixed_bounded_outcomes`, or `unbounded`  |
| `outcomes`      | dense bounded array of the exact normalized outcome facts below       |
| `evidenceRefs`  | non-empty dense bounded array for the request-level boundary decision |

Each outcome fact contains only:

- `sliceRef`: stable proposed slice identity;
- `boundedOutcomeRef`: stable normalized outcome identity;
- `dependencyState`: `root`, `resolved`, or `unknown`;
- `dependsOnOutcomeRefs`: bounded outcome refs that must precede this outcome;
- `alternativeOutcomeRefs`: retained alternatives that must not be activated
  as dependencies;
- `evidenceRefs`: non-empty evidence for boundary, dependency, and alternative
  assertions.

`single_requested_outcome` requires exactly one outcome. It must be a root and
must not depend on another outcome. `mixed_bounded_outcomes` requires at least
two outcomes. `unbounded` requires no candidate outcome material and returns
`rescope`; the policy never guesses a boundary.

An outcome with `dependencyState: unknown` returns `require_context` with
`dependency_shape`. Every dependency and alternative ref must resolve inside
the supplied outcome set. A self-reference, cycle, duplicate identity,
dependency/alternative contradiction, or conflicting slice mapping blocks the
whole result. Alternatives are evidence-bearing retained candidates and are
never silently converted into activated dependencies.

Unknown fields, accessors, getters, setters, symbol keys, polluted/null/custom
prototypes, cyclic material, sparse or non-canonical arrays, extra array-own
properties, unsafe or duplicate refs, replayable authority keys, and material
beyond the declared depth, width, or list bounds fail closed. Inspection must
not execute an accessor or mutate input.

## Exact Output And Error Contract

The deeply immutable result contains only:

- `planRef` and `requestRef`;
- `status`: `resolved` or `unresolved`;
- `slices`, deterministically topologically ordered with a stable lexical
  tie-break;
- optional `missingContextKinds` limited to `bounded_outcomes` and
  `dependency_shape`;
- optional `unresolvedOutcome`: `require_context`, `rescope`, or `block`;
- `authorityEffect: none`.

Each emitted slice contains only:

- `sliceRef` and `boundedOutcomeRef`;
- `boundaryState: single_requested_outcome` for the downstream per-slice
  contract;
- mapped `dependsOnSliceRefs` and retained `alternativeSliceRefs`;
- deterministic unioned `evidenceRefs`;
- `state: candidate`;
- `authorityEffect: none`.

The policy throws `RequestSliceDecompositionError`, with `wouldBlock: true`,
for `material_invalid`, `ref_invalid`, `duplicate_ref`, `dependency_missing`,
`dependency_cycle`, or `replayable_authority_material`. Expected unresolved
business outcomes return result values instead of throwing. No output is an
`ExecutionRoutingPlan`, `RoutingSliceCandidate`, or
`EffectiveRoutingEnvelope`; later policies must fill those independent axes.

## Deterministic Invariants

- Identical value-safe facts always produce structurally identical ordering.
- Input order cannot change dependency order or the lexical tie-break.
- Every emitted dependency points to an earlier emitted slice.
- Every bounded outcome maps to exactly one candidate slice.
- Alternative refs remain alternatives and do not become active dependencies.
- Mixed bounded work is not collapsed into one slice.
- Unbounded or unknown dependency material cannot return `resolved`.
- Evidence is additive and retains request- and item-level attribution.
- No purpose, mode, workstream, pattern, capability, provider/model, surface,
  budget, gate, assignment, claim, effect, or authority is inferred.
- The result is deeply immutable and input material remains unchanged.

## Owned Write Scope

Only these paths may be modified by an accepted generator:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/request-slice-decomposition-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-request-slice-decomposition-policy.test.ts
```

`routing-domain-contract.ts`, `routing-vocabulary.ts`, all completed Phase
1A/1B/1C policies and tests, package exports, and runtime consumers are
read-only. Any need for a fourth path or a shared-contract change returns to
readiness.

## Explicit Non-Scope And Effect Boundary

- no raw prompt, Conversation, Gateway, or legacy-route translation;
- no purpose/workstream, operating-shape, pattern-graph, capability, evidence,
  model/provider, owner-policy, or effective-envelope resolution;
- no application, adapter, composition, public/package export, schema,
  persistence, projection, managed-document, session, UI, transport, or source
  control automation change;
- no runtime consumption, activation, dispatch, delegation, tool invocation,
  filesystem/network effect, external action, authority grant, integration,
  commit, or completion effect.

Public API, runtime behavior, schema, Gateway, and Conversation compatibility
are all classified `unchanged`. The private execution-routing barrel is the
only overlapping-file risk; no concurrent routing-policy writer may claim it.

## Proposed Agent Composition

After independent E4 acceptance only, use an outer `pipeline` with one nested
`generator_validator`:

```text
accepted readiness
  -> read-only context curator
  -> explicit session-resume and capsule-freshness checkpoint
  -> atomic three-claim acquisition
  -> runtime-domain-lead generator
  -> independent contract-validator
  -> one bounded correction or stop
  -> accepted digest handoff and atomic claim transfer
  -> no-content-edit integration owner
  -> validation, commit, delivery, release, and projection checkpoint
```

The orchestrator coordinates and routes evidence but cannot implement or
self-approve. The generator owns exactly the three claimed paths. The validator
has validate-only scope. The integration owner may stage and commit only the
accepted digest set and cannot edit content. No role may delegate children in
this slice.

Proposed runtime ids are:

- composition:
  `issue42.phase1d.composition.pipeline-generator-validator-v1`;
- assignments: `issue42.phase1d.assignment.context-curator`,
  `issue42.phase1d.assignment.runtime-domain-lead`,
  `issue42.phase1d.assignment.contract-validator`, and
  `issue42.phase1d.assignment.integration-owner`;
- claims: `issue42.phase1d.claim.request-slice-decomposition-policy`,
  `issue42.phase1d.claim.execution-routing-index`, and
  `issue42.phase1d.claim.request-slice-decomposition-policy-test`.

These ids are proposals, not live facts. Claims must be acquired, transferred,
and released atomically as one bundle after accepted checkpoints.

## Context Capsule Contract

| Capsule                                                  | Bounded contents                                                                                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `issue42.phase1d.context-capsule.context-curator.v1`     | immutable candidate, session/projection state, governing collaboration contracts, downstream assignments, forbidden effects, freshness and include/exclude rationale            |
| `issue42.phase1d.context-capsule.runtime-domain-lead.v1` | accepted work order/readiness, targeted Phase 1 and slice rules, Phase 1A/1B/1C deliveries, private routing sources/tests, corpus/parity refs, exact claims and output contract |
| `issue42.phase1d.context-capsule.contract-validator.v1`  | accepted candidate SHA, generator capsule/handoff, three-path diff/digests, focused invariants, unchanged dependency suites, scope/effect checks, exact verdict contract        |
| `issue42.phase1d.context-capsule.integration-owner.v1`   | accepted validator handoff/digests, claim-transfer decision, stageable paths, widened checks, commit/delivery/release contract                                                  |

Each generator or validator capsule is limited to sixteen source refs or
equivalent targeted excerpts and 24,000 input tokens. The implementation has
one initial revision and at most one validator-requested correction. The full
roadmap, later phases, Gateway implementation, and persistence design are
excluded. Missing or stale material produces `context_request`; no worker may
widen context silently.

Logical capsule, finding, validation, handoff, and checkpoint ids remain
canonical session facts carried through supported `.collab/memory` APIs and
projections. Do not hand-edit runtime files, introduce another memory root, or
add a schema migration for this slice.

## A2A Communication Contract

Use `a2a_policy_controlled`. Methods resolve through the canonical
[Phase Communication Policy Vocabulary](../../../../../artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json).

| Edge                                | Method                    | Required response                                                                                      |
| ----------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| orchestrator -> context curator     | `orchestrator_delegation` | capsule refs/digests, freshness, include/exclude, budget, unresolved requests                          |
| context curator -> generator        | `direct_handoff`          | `ready`, `needs_context`, or `blocked` with exact capsule evidence                                     |
| generator -> validator              | `direct_handoff`          | three-path digest matrix, test evidence, rejected approaches, unresolved failures, claim state         |
| validator -> generator              | `evaluator_feedback`      | numbered failures, exact correction scope, invalidated checks, resume material; maximum one correction |
| validator -> integration owner      | `direct_handoff`          | accepted immutable digests, full validation, zero open scope/effect defects                            |
| active role -> curator/orchestrator | `context_request`         | bounded requested refs, freshness, interruption and resume contract                                    |
| integration owner -> delivery       | `final_synthesis`         | contribution disposition, provenance, transfer/release, checks, commit/delivery refs, residual risk    |

Messages coordinate work only. They do not publish or accept a handoff,
transfer a claim, accept validation, integrate content, create a commit, or
complete the session.

## Handoff, Checkpoint, Backpressure, And Provenance

Required handoff refs are curator-to-generator, generator-to-validator,
validator-correction-to-generator, accepted-validator-to-integration, and
integration-to-delivery under `issue42.phase1d.handoff.*.v1`. Publication,
target acceptance, validation acceptance, ownership transfer, integration,
commit, and completion are separate causal events. Every handoff freezes
source/target assignments, candidate SHA, capsule and output digests, current
resource digests, validation, unresolved failures, next action, and stop state.

Explicitly resume `issue42-phase0r-f93d8b5` only after E4 acceptance. Stop and
create a new opaque session if it is closed/superseded or if canonical event
offset and projection revision cannot reconcile. Checkpoints cover E4,
resume/capsule freshness, atomic acquisition, publication, validation or
correction, accepted transfer, pre-commit stage/digests/checks, delivery,
release, and final projection reconciliation.

Capacity is one source writer, one independent validator, and one outstanding
review item. Pause dispatch on a pending context/approval request, stale
capsule/digest/heartbeat, claim conflict, projection lag, hard budget, or a
repeated failure fingerprint. Resume only after queue drain and causal
reconciliation.

Provenance records execution surface, composition and bindings, assignments,
Orca task/dispatch, session and event offsets, times, correlation/causation,
read refs, claims, output materialization, handoff publication/acceptance and
transfer, files, validation, commit, release, and dispatch verification. A
rejected lifecycle message remains explicit degradation evidence.

## Verification Ladder

Focused:

```sh
npm --prefix apps/components/core-domain/agent-runtime exec vitest run test/execution-routing-domain-contract.test.ts test/execution-routing-operating-shape-selection-policy.test.ts test/execution-routing-purpose-workstream-derivation-policy.test.ts test/execution-routing-request-slice-decomposition-policy.test.ts
```

Package and governance:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node artifacts/agent-loop/document/plan-execution-readiness/scripts/check_readiness_contract.cjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-routing-acceptance-corpus.mjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-runtime-gateway-parity-fixtures.mjs
npm run fitness
```

Focused tests must cover single and mixed roots, ordered dependencies,
alternatives, evidence union, canonical tie-breaks, downstream Phase 1C bridge,
unbounded/context/block outcomes, missing/self/cyclic dependencies, duplicate
refs, adversarial material, immutability, input non-mutation, repeatability,
and independence from every mode and pattern.

## E4 And Commit Contract

A fresh independent validate-only E4 reviewer must inspect one clean immutable
candidate revision. `accepted` permits only the explicit resume/capsule/claim
activation checkpoint. `narrowed` or `rejected` grants no implementation
authority and requires a corrected source-controlled candidate plus fresh
review.

After accepted implementation validation, the generator publishes exact
digests and the whole claim bundle transfers atomically to the named
integration owner. Only that owner may stage the three accepted paths and
create one implementation commit. A content change returns the complete bundle
to the generator. Release the bundle after accepted delivery or rollback.

## Stop Conditions

Stop and return to readiness on:

- raw prompt parsing, semantic-boundary discovery, Conversation/Gateway import,
  or public/package/runtime/schema/persistence change;
- any fourth source path or change to `routing-domain-contract.ts` or
  `routing-vocabulary.ts`;
- unstable slice identity, missing dependency evidence, cycle acceptance,
  mixed collapse, or alternative activation;
- inferred purpose, mode, workstream, pattern, capability, evidence, model,
  surface, effect, owner, binding, claim, or authority;
- accessor execution, unsafe material acceptance, input mutation, or mutable
  output;
- overlapping claims, stale context/digest, missing causal handoff facts,
  partial transfer, validator dependence, integration-owner content edits, or
  review-capacity overflow;
- failed focused, package, corpus/parity, readiness, or fitness validation after
  the single bounded correction.
