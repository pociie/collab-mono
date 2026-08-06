# Phase 1C Purpose And Workstream Derivation Policy Work Order

## Status And Authority

- Status: `candidate_awaiting_independent_e4`
- Candidate slice: `phase1c-purpose-workstream-derivation-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Candidate readiness decision:
  [Phase 1C Readiness](../readiness/phase-1c-readiness.md)
- Dependency deliveries:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md)
  and
  [Phase 1B Operating-Shape Selection Policy Delivery](../delivery/phase-1b-operating-shape-selection-policy-delivery.md)
- Candidate source base:
  `7d82d721c834a5b4c1831c5acb755292cf02b438`
- Accepted immutable candidate revision: none
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: none

This document is a source-controlled candidate only. It freezes a reviewable
contract for a fresh independent E4 decision. It does not authorize source
implementation, write-claim acquisition, generator dispatch, integration,
commit, activation, or any successor slice.

## Outcome Contract

Add one private, provider-neutral, pure-domain policy that converts value-safe
normalized facts for exactly one already-bounded requested outcome into ordered
`RoutingPurposeRequirement` and `RoutingWorkstreamRequirement` candidates. The
result retains per-item evidence, reports ambiguous or unbounded material
explicitly, and always has `authorityEffect: none`.

The policy does not interpret raw prompt text. It does not translate public
Conversation or Gateway values, select an execution mode or architecture
pattern, derive a capability or authority decision, bind an agent, choose a
provider/model, construct an effective envelope, or change current runtime
behavior.

## Dependency-Order Decision

The post-Phase-1B read-only audit used `fan_out_fan_in`. One lane proposed this
semantic policy and one proposed a pattern-graph policy. Because those proposals
diverged, an independent dependency-order adjudicator compared only those two
options. The fan-in selected this slice first for these reasons:

1. the plan resolves translated work-purpose and workstream candidates before
   deterministic owner decisions and normalized pattern graphs;
2. Agent Runtime already owns work-purpose and workstream classification,
   whereas pattern graphs belong to pre-route workflow resolution;
3. Phase 1A represents both candidate shapes and Phase 1B selects operating
   shape independently, but neither derives purpose or workstream facts;
4. selecting a graph now would require an unfrozen post-owner-policy input and
   could smuggle responsibility, capability, or composition decisions into a
   pattern signal.

`phase1c-pattern-graph-candidate-policy` remains deferred. A later readiness
audit must first freeze its owner/source boundary, post-owner-policy input, and
report-only versus resolved-graph distinction. `supervisor` and
`hierarchical_delegation` remain non-executable.

## Exact Input Contract

The policy accepts one object with these fields only:

| Field                      | Contract                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `sliceRef`                 | value-safe ref for the already proposed routing slice                                                    |
| `boundedOutcomeRef`        | value-safe ref for the normalized requested outcome                                                      |
| `boundaryState`            | `single_requested_outcome`, `mixed_requested_outcomes`, or `unbounded`                                   |
| `outcomeState`             | `classified`, `ambiguous`, or `missing`                                                                  |
| `purposeSignals`           | bounded dense array of the exact normalized purpose signals below, each with non-empty evidence refs     |
| `specialtyState`           | `classified`, `ambiguous`, or `missing`                                                                  |
| `workstreamSignals`        | bounded dense array of exact common-workstream signals, responsibility refs, and non-empty evidence refs |
| `qualifiedWorkstreamHints` | bounded dense array of namespace, specialty id, responsibility refs, and non-empty evidence refs         |
| `continuation`             | `none`, accepted inheritance, or unresolved/stale inheritance as defined below                           |

`boundaryState` is an upstream normalized assertion, not an authority fact.
`mixed_requested_outcomes` and `unbounded` return `rescope`; the policy must not
merge explanation, change, validation, and delivery into one effective purpose.

### Purpose signals

The input signal vocabulary and output mapping are exact:

| Normalized signal                 | Candidate purpose |
| --------------------------------- | ----------------- |
| `explain_material`                | `explain`         |
| `gather_fresh_evidence`           | `research`        |
| `identify_root_cause`             | `diagnose`        |
| `produce_plan`                    | `plan`            |
| `produce_design`                  | `design`          |
| `implement_behavior_change`       | `implement`       |
| `restructure_preserving_behavior` | `refactor`        |
| `assess_against_criteria`         | `validate`        |
| `combine_accepted_outputs`        | `integrate`       |
| `observe_state`                   | `monitor`         |
| `restore_state`                   | `recover`         |
| `package_accepted_delivery`       | `deliver`         |

Signals are candidates for one bounded outcome, not permission to execute it.
They are deduplicated and emitted in `ROUTING_WORK_PURPOSES` order. Evidence for
duplicate signals is unioned deterministically without losing attribution.

### Workstream signals

The common signal vocabulary maps independently to all fourteen registered
common workstreams:

| Normalized signal                        | Candidate workstream      |
| ---------------------------------------- | ------------------------- |
| `planning_responsibility`                | `planning`                |
| `design_responsibility`                  | `design`                  |
| `implementation_responsibility`          | `implementation`          |
| `review_responsibility`                  | `review`                  |
| `validation_testing_responsibility`      | `validation_testing`      |
| `security_responsibility`                | `security`                |
| `data_migration_responsibility`          | `data_migration`          |
| `integration_responsibility`             | `integration`             |
| `delivery_responsibility`                | `delivery`                |
| `operations_responsibility`              | `operations`              |
| `documentation_responsibility`           | `documentation`           |
| `frontend_implementation_responsibility` | `frontend_implementation` |
| `backend_implementation_responsibility`  | `backend_implementation`  |
| `performance_responsibility`             | `performance`             |

Common workstreams are emitted in `ROUTING_COMMON_WORKSTREAMS` order and retain
deduplicated responsibility and evidence refs. Qualified hints remain
`resolution: unresolved_registry`, follow common candidates in deterministic
namespace/id order, and make the overall result unresolved. They never fall
back to `implementation`.

### Continuation facts

`continuation` is one of:

- `{ kind: 'none' }`;
- `{ kind: 'accepted', acceptedPurpose, acceptedPurposeRef,
acceptedRevision, evidenceRefs }`;
- `{ kind: 'unresolved', reason: 'accepted_purpose_missing' |
'accepted_purpose_stale', evidenceRefs }`.

Only the accepted form may inherit a purpose. Its refs, revision, and evidence
are mandatory, and any supplied outcome signal must agree with the inherited
purpose. Unresolved or stale inheritance returns `require_context` and never
defaults to `implement`.

Unknown fields, accessors, getters, setters, symbol keys, polluted/null/custom
prototypes, cyclic material, sparse or non-canonical arrays, extra array-own
properties, unsafe or duplicate refs, unknown ids, replayable authority keys,
and material beyond the declared depth, width, or list bounds fail closed as a
typed policy error. Inspection must not execute an accessor.

## Exact Output Contract

The deeply immutable result contains only:

- `status`: `resolved` or `unresolved`;
- ordered `purposeCandidates: readonly RoutingPurposeRequirement[]`;
- ordered `workstreamCandidates: readonly RoutingWorkstreamRequirement[]`;
- `missingContextKinds` when unresolved;
- `unresolvedOutcome`: `require_context`, `rescope`, or `block` when
  unresolved;
- `authorityEffect: none`.

The missing-context vocabulary is limited to `bounded_outcome`,
`outcome_classification`, `workstream_classification`,
`accepted_continuation_purpose`, `accepted_continuation_revision`,
`qualified_workstream_registry`, and `responsibility_requirement`.

The result never includes selected mode, coordinator mode, pattern graph,
execution surface, capability/effect decision, evidence-tier decision, gate,
budget, workspace, binding, assignment, claim, provider/model/reasoning choice,
session mutation, completion claim, or source-control authority.

## Deterministic Invariants

- Purpose and workstream are independent output axes; neither derives the
  other.
- The policy covers all twelve purposes and fourteen common workstreams without
  a generic implementation fallback.
- Canonical ordering and evidence union are stable regardless of input order.
- A mixed or unbounded boundary cannot return `resolved`.
- Ambiguous or missing outcome/workstream classification cannot return a guessed
  candidate.
- A qualified workstream remains unresolved until a later accepted registry
  owner resolves it.
- Continuation inheritance requires an accepted purpose ref and revision.
- Workspace/edit intent alone never implies `implement`.
- Purpose/workstream candidates cannot select or narrow any of the six modes or
  six architecture patterns.
- The policy cannot instantiate `RuntimeModePolicyCatalog`, construct an
  `EffectiveRoutingEnvelope`, dispatch work, or persist a session.

## Owned Write Scope

Only these paths may be modified by an accepted generator:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/purpose-workstream-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-purpose-workstream-derivation-policy.test.ts
```

`routing-vocabulary.ts`, `routing-domain-contract.ts`, the Phase 1A and Phase 1B
tests, and every existing runtime consumer are read-only. Any need for a fourth
path or contract change returns to readiness.

## Explicit Non-Scope

- no raw prompt or natural-language classifier;
- no Conversation purpose or legacy route-hint translation;
- no pattern-graph, composition, responsibility binding, or execution-surface
  resolution;
- no `RuntimeModePolicyCatalog`, transition, compatibility projection, or
  application use-case change;
- no capability, evidence, gate, budget, owner-policy, model, or provider
  derivation;
- no catalog port, JSON catalog, public export, package manifest, Gateway,
  socket, UI, schema, SQLite, projection, managed-document, or source-control
  automation change;
- no runtime activation, session control, continuation mutation, dispatch,
  delegation, tool invocation, filesystem/network effect, commit, or
  integration effect.

## Proposed Agent Composition

After independent E4 acceptance only, use an outer `pipeline` with one nested
`generator_validator`:

```text
accepted readiness and atomic claim checkpoint
  -> runtime-domain-lead generator
  -> independent contract-validator
  -> bounded correction or stop
  -> accepted fan-in and package/architecture checks
  -> named integration-owner commit
  -> delivery checkpoint
```

The orchestrator owns coordination and evidence routing, not implementation or
self-approval. The generator owns exactly the three claimed paths. The validator
has validate-only scope and cannot edit or integrate. The named integration
owner stages only accepted paths and owns the implementation commit.
Coordinator mode may be `coordination_and_integration` only when that
integration-owner binding is materialized separately.

## Proposed Assignments And Claims

- composition:
  `issue42.phase1c.composition.pipeline-generator-validator-v1`;
- generator assignment:
  `issue42.phase1c.assignment.runtime-domain-lead`;
- validator assignment:
  `issue42.phase1c.assignment.contract-validator`;
- integration assignment:
  `issue42.phase1c.assignment.integration-owner`;
- policy claim:
  `issue42.phase1c.claim.purpose-workstream-derivation-policy`;
- private barrel claim:
  `issue42.phase1c.claim.execution-routing-index`;
- focused test claim:
  `issue42.phase1c.claim.purpose-workstream-derivation-policy-test`.

These ids are proposals, not live runtime facts. No binding, assignment, or
claim may be materialized until an independent E4 decision accepts one immutable
candidate revision. If accepted, all three write claims are acquired atomically
before generator dispatch and released together after accepted integration or
rollback.

## Context Capsule And Revision Budget

The generator may receive only this accepted work order/readiness revision, the
plan's target-state order and Phase 1 section, Phase 1A/1B private execution
routing files and focused tests, frozen corpus/parity contracts, exact owned
paths, checks, and stop conditions. Do not send the full roadmap, Gateway
implementation, persistence design, or later activation phases.

Advisory budget: fourteen source documents or equivalent targeted excerpts, one
generator revision plus at most two bounded validator-requested corrections,
three atomic write claims, and no delegated child.

## Verification Ladder

Focused:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- test/execution-routing-purpose-workstream-derivation-policy.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test -- test/execution-routing-domain-contract.test.ts test/execution-routing-operating-shape-selection-policy.test.ts
```

The new focused suite must cover every purpose and common workstream, canonical
ordering, deduplication, evidence attribution, continuation, qualified and
ambiguous specialty behavior, mixed/unbounded guards, immutability,
repeatability, input non-mutation, and adversarial value-safety. It must pair
the outputs with external fixtures for all six execution modes and all six
architecture patterns and prove that neither axis changes the result; mode or
pattern fields passed into the policy itself must be rejected.

Package and integration:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-routing-acceptance-corpus.mjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-runtime-gateway-parity-fixtures.mjs
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

Run targeted Prettier and diff checks over accepted paths. Root typecheck and
`npm run fitness` run only at an accepted final or cross-module boundary.

## E4 Acceptance And Commit Contract

A fresh independent validator reviews one clean immutable candidate revision
and returns `accepted`, `narrowed`, or `rejected`. Only `accepted` may promote
this document and the readiness decision to implementation authority. A
`narrowed` verdict grants no authority and requires a corrected commit plus a
fresh validator. A `rejected` verdict leaves implementation disabled.

After accepted implementation validation, the named integration owner stages
exactly the three claimed paths, reruns the widened ladder, creates one
implementation commit, records its SHA in `.collab/memory`, releases all
claims, and promotes a separate delivery summary. Public/runtime/schema/Gateway
effects remain `none`.

## Stop Conditions

Stop and return to readiness on:

- raw prompt, Conversation, Gateway, legacy-route, application, adapter,
  composition, public, schema, persistence, or runtime-consumer dependency;
- a fourth file or change to `routing-domain-contract.ts` or
  `routing-vocabulary.ts`;
- mixed/unbounded work resolving successfully, continuation without an accepted
  purpose ref, or silent fallback to implementation;
- any purpose/workstream inference of mode, pattern, capability, topology,
  provider/model, agent, binding, workspace, or authority;
- qualified or ambiguous workstream defaulting to a common workstream;
- accessor execution, unsafe material acceptance, input mutation, or mutable
  output;
- overlapping claims, validator dependence, scope widening, absent fan-in, or
  failed focused/package/architecture validation after bounded correction.
