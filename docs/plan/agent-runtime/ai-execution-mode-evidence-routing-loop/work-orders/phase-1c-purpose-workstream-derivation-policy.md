# Phase 1C Purpose And Workstream Derivation Policy Work Order

## Status And Authority

- Status: `completed`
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
- Superseded pre-change candidate revision:
  `616db76775bef94225df5ee70ec7eb8220e6db39`
- Accepted immutable candidate revision:
  `ec63afde4e6664350c2bc27e2e9d3cd4b2576cc9`
- Implementation revision:
  `eb21c45c2d67daee39ff5c7f09a2cafdc60214ff`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: exact bounded Phase 1C only after the
  source-controlled promotion, explicit session-resume/capsule checkpoint, and
  atomic three-claim acquisition

Fresh independent E4 review accepted this exact contract at immutable revision
`ec63afd`, and the bounded activation sequence completed in implementation
revision `eb21c45`. The named assignments are complete, the accepted digest
matrix is committed, all transferred claims are released, and no successor or
runtime-activation authority follows from this completed status.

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
accepted readiness
  -> conditional read-only context-curator capsule manifest
  -> explicit session-resume and capsule-freshness checkpoint
  -> atomic generator claim checkpoint
  -> runtime-domain-lead generator
  -> independent contract-validator
  -> bounded correction or stop
  -> accepted digest handoff and atomic claim transfer
  -> named integration-owner package/architecture checks and commit
  -> delivery checkpoint
```

The orchestrator owns coordination and evidence routing, not implementation or
self-approval. The generator owns exactly the three claimed paths. The validator
has validate-only scope and cannot edit or integrate. The named integration
owner stages only accepted paths and owns the implementation commit.
Coordinator mode may be `coordination_and_integration` only when that
integration-owner binding is materialized separately.

The context curator is a conditional, read-only preceding stage. It produces
only bounded capsule ids, digests, freshness and include/exclude rationale. It
has no source claim, implementation, validation, integration, commit,
activation, readiness-decision, or child-delegation authority.

## Proposed Assignments And Claims

- composition:
  `issue42.phase1c.composition.pipeline-generator-validator-v1`;
- context-curator binding and assignment:
  `issue42.phase1c.binding.context-curator` and
  `issue42.phase1c.assignment.context-curator`;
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
before generator dispatch. The generator retains them through narrowed
correction. After validator acceptance, the frozen three-path digest matrix is
handed to the integration owner and the same claim bundle is transferred
atomically before staging. The integration owner may stage, validate, and
commit but must not edit content. A needed content correction rejects the
transfer and returns the whole bundle to the generator. Release all three
claims together after accepted delivery or recorded rollback; lease expiry
never permits stealing.

## Context Capsule And Revision Budget

| Capsule id                                               | Owner and bounded contents                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `issue42.phase1c.context-capsule.context-curator.v1`     | Candidate SHA; active-slice/readiness, session/projection, Phase 1A/1B delivery, governing context/A2A/handoff/checkpoint/provenance refs; downstream assignments; forbidden effects; budget; output capsule manifest with digests, freshness, include/exclude rationale, and unresolved requests.                                                                               |
| `issue42.phase1c.context-capsule.runtime-domain-lead.v1` | Accepted work-order/readiness revision; targeted Target State, Phase 1, Context Capsule, Slice Rules, Stop Conditions, and validation excerpts; workspace index; Phase 1A/1B deliveries; private routing contract/vocabulary/index and focused tests; corpus/parity refs; exact claims, objective/output, no-consumer/no-authority non-scope, validation, and validator handoff. |
| `issue42.phase1c.context-capsule.contract-validator.v1`  | Accepted candidate SHA and E4 rubric; generator capsule and output handoff; exact three-file digests/diff; unchanged dependency contracts/tests; all-purpose/all-workstream, mode/pattern independence, continuation, ambiguity, value-safety, immutability, scope/effect/claim checks; exact verdict contract.                                                                  |
| `issue42.phase1c.context-capsule.integration-owner.v1`   | Accepted candidate SHA; accepted validator handoff and digest matrix; claim-transfer decision; exact stageable paths; widened checks; commit/delivery contract and prior delivery exemplars; stage, validation, commit/no-commit, checkpoint, release, residual-risk output.                                                                                                     |

The generator capsule has a maximum of fourteen documents or equivalent
targeted excerpts, one initial revision plus at most two validator-requested
corrections, three atomic write claims, and no child delegation. The full
roadmap, Gateway implementation, persistence design, and later activation
phases are excluded. Missing or stale context produces `context_request`; no
worker may widen its capsule silently.

Until an accepted managed-document schema implements these record families,
the capsule ids are logical run-local refs carried only through existing
schema-supported assignment, decision, event, and projection ports. Do not add
an alternate runtime root, hand-edit `.collab/memory`, or introduce a schema
migration in this slice.

## A2A Communication Contract

Use `a2a_policy_controlled` because generator/validator independence and
evidence-preserving ownership handoff are required. Execution remains a
serialized `pipeline(generator_validator)`, not fan-out. Every edge resolves
its method through the canonical
[Phase Communication Policy Vocabulary](../../../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json)
and records source/target binding, phase, purpose, evidence, expected response,
correlation/causation, budget or revision, interruption, and stop conditions.

| Edge                                          | Method                    | Expected response                                                                                                                            |
| --------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| orchestrator -> context curator               | `orchestrator_delegation` | capsule ids/digests, source revision, include/exclude refs, freshness, budget, unresolved requests                                           |
| context curator -> generator                  | `direct_handoff`          | `ready`, `needs_context`, or `blocked`; capsule id/digest and accepted/stale refs                                                            |
| generator -> validator                        | `direct_handoff`          | verdict contract, exact file/digest matrix, checks, rejected approaches, unresolved failures, and claim state                                |
| validator -> generator, narrowed only         | `evaluator_feedback`      | numbered failures, bounded correction scope, invalidated checks, and resume material; maximum two corrections                                |
| validator -> integration owner, accepted only | `direct_handoff`          | immutable accepted digest matrix, full evidence, zero open scope/effect defects, and no-content-edit eligibility                             |
| active role -> curator/orchestrator           | `context_request`         | requested include/exclude refs, freshness/digests, interruption and resume material; no silent expansion                                     |
| integration owner -> phase output             | `final_synthesis`         | accepted/rejected/deferred contributions, provenance, claim transfer/release, validation, commit/delivery refs, residual risk, and next gate |

A message coordinates work only. It does not publish or accept a handoff,
release a claim, transfer ownership, accept validation, integrate content,
create a commit, or complete the session.

## Handoff And Ownership-Transfer Gates

Required handoff refs are:

- `issue42.phase1c.handoff.context-curator-to-runtime-domain-lead.v1`;
- `issue42.phase1c.handoff.runtime-domain-lead-to-contract-validator.r1`, then
  `r2` or `r3` only for bounded correction;
- `issue42.phase1c.handoff.contract-validator-to-runtime-domain-lead.correction-1`
  or `correction-2`;
- `issue42.phase1c.handoff.contract-validator-to-integration-owner.accepted-v1`;
- `issue42.phase1c.handoff.integration-owner-to-delivery.v1`.

Publication and acceptance require source/target assignments, candidate SHA,
capsule id/digest, output/evidence refs, changed-resource/current digests,
completed and rejected approaches, validation, unresolved failures, next
action, stop condition, and `fresh`/`ready`. Missing, stale, or mismatched
evidence yields `needs_context` or `blocked`. Integration additionally requires
an `accepted` validator verdict, exact three-path digest equality, zero open
corrections, and no scope/effect ambiguity.

After acceptance, the transfer owner records a distinct atomic transfer
decision, old-lease release, and new-lease acquisition for all three claims
against the accepted digests. Publication, acceptance, validation, transfer,
release, and acquisition remain separate causal events.

## Session, Checkpoint, Backpressure, And Provenance

After fresh E4 acceptance, explicitly resume
`issue42-phase0r-f93d8b5`; never use implicit active-session fallback. The
resume checkpoint records the selected immutable candidate SHA, canonical event
offset/projection revision, capsule digests/freshness, heartbeat and base
digests, and a workspace-wide claim audit. If the session is closed,
superseded, or cannot reconcile its canonical event offset, stop and create a
new opaque session instead of mutating a projection.

Checkpoint boundaries are: corrected documentation candidate; fresh E4
verdict/promotion; explicit resume and capsule audit; atomic generator claim
acquisition; generator publication; every validation/correction; accepted
validator fan-in and pre/post claim transfer; pre-commit digest/stage/checks;
and commit/delivery, release, and final projection reconciliation.

Capacity is one source writer, one independent validator, and one outstanding
review item. Pause new dispatch on a pending context/approval request, review
depth of one, stale capsule/digest/heartbeat, claim conflict, projection lag,
hard budget cap, or repeated failure fingerprint. Resume only after the queue
is drained and the causal projection reconciles.

Provenance includes execution surface, composition/binding/responsibility,
profile/authority/coordinator refs, executor, Orca task and dispatch, work
session and assignment, times, correlation/causation, read refs, claims,
checkpoints, handoff publication/acceptance/transfer, output materialization,
files written, validation, and dispatch verification.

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
node artifacts/agent-loop/document/plan-execution-readiness/scripts/check_readiness_contract.cjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-routing-acceptance-corpus.mjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-runtime-gateway-parity-fixtures.mjs
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

Run targeted Prettier and diff checks over accepted paths. Root typecheck and
`npm run fitness` run only at an accepted final or cross-module boundary.

## E4 Acceptance And Commit Contract

A pre-change independent E4 review accepted only immutable revision
`616db76775bef94225df5ee70ec7eb8220e6db39` through
`task_d7de3ea3cbbf` / `ctx_1c973b7b714d` / `msg_5e3c906cba57`.
Human decision
`issue42.phase1c.readiness.decision.reopened-for-context-a2a-handoff`
supersedes that verdict for implementation authorization. The verdict remains
historical evidence for the package reviewed at that revision and cannot
materialize a Phase 1C binding, assignment, claim, dispatch, source write,
integration, commit, or activation.

A fresh independent validator reviews one clean immutable candidate revision
and returns `accepted`, `narrowed`, or `rejected`. Only `accepted` may promote
this document and the readiness decision to implementation authority. A
`narrowed` verdict grants no authority and requires a corrected commit plus a
fresh validator. A `rejected` verdict leaves implementation disabled.

That gate is satisfied for exact immutable `ec63afd`: Task
`task_df4fbe5f8310`, Dispatch `ctx_9baface86f88`, full verdict
`msg_0493e6d87582`, and completion `msg_4933c70e2813` returned `ACCEPTED`.
Decision `issue42.phase1c.readiness.decision.e4-accepted-ec63afd` is recorded in
the canonical session. That decision authorized the explicit resume and
pre-dispatch checkpoint, not implementation by itself.

The resulting operation passed that checkpoint, independent implementation
validation, accepted digest handoff, atomic claim transfer, no-content-edit
integration, widened verification, commit, and bundle release. The named
integration owner created `eb21c45`, recorded it in `.collab/memory`, and
promoted the separate delivery summary. Public/runtime/schema/Gateway effects
remain `none`.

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
- missing/stale capsule evidence, unresolved A2A method or response contract,
  missing correlation/causation, or checkpoint/projection mismatch;
- handoff acceptance without exact fresh digests, inferred ownership transfer,
  partial claim-bundle transfer, or integration-owner content edits;
- review-capacity overflow until its queue-drain target and resume conditions
  are satisfied;
- overlapping claims, validator dependence, scope widening, absent fan-in, or
  failed focused/package/architecture validation after bounded correction.
