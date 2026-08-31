# Phase 1D Request-Slice Decomposition Policy Work Order

## Status And Authority

- Status: `completed`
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
- Narrowed immutable candidate revision:
  `aae48704974d1855a043ab83b5b684f218c843ed`
- Narrowed E4 evidence: Task `task_24ba443af910`, Dispatch
  `ctx_06b742d3452c`, verdict `msg_42ff1d2b0bff`
- Accepted immutable candidate revision:
  `cae21ab641a356526428903f303644bc010dfb80`
- Promoted execution base:
  `a5e375a9b0f5f4b25d7a5de96036d77db0d524ea`
- Implementation revision:
  `2767db44836484a6b2047c184263d7dacd19c003`
- Fresh accepted E4 evidence: Task `task_dac27e5f535a`, Dispatch
  `ctx_9480328744da`, heartbeats `msg_d400ef0f7cbb` and
  `msg_16f4fee1114b`, verdict `msg_809d33118d3f`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: exact bounded Phase 1D only after explicit
  session-resume, capsule-freshness, canonical projection/event-offset,
  capability heartbeat, base-digest, workspace claim-audit, and atomic
  three-claim acquisition checks

Fresh independent E4 accepted this exact contract at immutable `cae21ab`, and
the bounded activation sequence completed in implementation revision
`2767db4`. The named assignments are settled, the accepted digest matrix is
committed, all transferred source claims are released, and no successor or
runtime-activation authority follows from this completed status.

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

## Selected Execution Slice And Preflight Baseline

The selected execution slice was exactly
`phase1d-request-slice-decomposition-policy`. Fresh E4 acceptance and the
explicit activation checkpoint preceded all source work, and the slice is now
complete in `2767db4`. No later Phase 1 item was part of this work order.

The immutable `aae4870` preflight baseline proved a clean four-document
candidate, 94 unchanged focused Phase 1A/1B/1C tests, Agent Runtime typecheck
and 1,184 package tests, 31 routing fixtures, six modes, six patterns, strict
links and loop architecture, readiness v2, AI execution and composition
checker tests, parity with ten retained blockers and zero issues, and
repository fitness. Fresh activation preflight must reproduce the accepted
candidate SHA, clean worktree, Node/npm baseline, zero active implementation
claims, canonical session/projection reconciliation, and tool-capability smoke
before dispatch.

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

`dependencyState` is consistent only under these exact rules:

- `root` requires an empty `dependsOnOutcomeRefs`;
- `resolved` requires at least one item in `dependsOnOutcomeRefs` and every ref must
  resolve inside the supplied outcome set;
- `unknown` requires an empty `dependsOnOutcomeRefs` and causes the whole
  request to return `require_context` with `dependency_shape`.

`single_requested_outcome` requires exactly one root outcome and no dependency
or alternative refs. `mixed_bounded_outcomes` requires two through thirty-two
outcomes. `unbounded` requires an empty outcome array and returns `rescope`
with no slices; the policy never guesses a boundary. Any expected unresolved
result is atomic and returns `slices: []`; partial candidate graphs are never
published.

Every alternative ref must also resolve inside the supplied outcome set. A
self dependency or dependency cycle is malformed graph material and throws.
A ref present in both dependency and alternative arrays is a structurally valid
but contradictory routing assertion and returns `block` with no slices.
Alternatives are evidence-bearing retained candidates and never become active
dependencies.

`sliceRef` values and `boundedOutcomeRef` values are each unique. Reusing a ref
in either identity namespace throws `duplicate_ref`; mapping one outcome to
multiple slices or one slice to multiple outcomes is therefore impossible.

Unknown fields, accessors, getters, setters, symbol keys, polluted/null/custom
prototypes, cyclic material, sparse or non-canonical arrays, extra array-own
properties, unsafe or duplicate refs, replayable authority keys, and material
beyond the following bounds fail closed: value-safe refs use the existing
ASCII material grammar and are at most 256 characters; `outcomes` has at most
32 items; every ref array has at most 64 items; inspection depth is at most 32;
and the whole material scan visits at most 4,096 entries. Inspection must not
execute an accessor or mutate input.

## Exact Output And Error Contract

The deeply immutable result contains only:

- `planRef` and `requestRef`;
- `status`: `resolved` or `unresolved`;
- `slices`, deterministically topologically ordered; simultaneously ready
  nodes use ascending ASCII code-unit order of `sliceRef` as the sole tie-break;
- optional `missingContextKinds` limited to `bounded_outcomes` and
  `dependency_shape`;
- optional `unresolvedOutcome`: `require_context`, `rescope`, or `block`;
- `authorityEffect: none`.

Each emitted slice contains only:

- `sliceRef` and `boundedOutcomeRef`;
- `boundaryState: single_requested_outcome` for the downstream per-slice
  contract;
- mapped `dependsOnSliceRefs` and retained `alternativeSliceRefs`;
- sorted, deduplicated `evidenceRefs`, formed by request evidence union outcome
  evidence in ascending ASCII code-unit order;
- `evidenceAttribution`, containing separately sorted and deduplicated
  `requestEvidenceRefs` and `outcomeEvidenceRefs` so unioning does not erase
  provenance;
- `state: candidate`;
- `authorityEffect: none`.

The policy throws `RequestSliceDecompositionError`, with `wouldBlock: true`,
for `material_invalid`, `ref_invalid`, `duplicate_ref`, `dependency_missing`,
`dependency_cycle`, or `replayable_authority_material`. Missing refs,
self-dependencies, and cycles are typed graph errors. Unbounded boundaries,
unknown dependency shape, and dependency/alternative contradictions are
expected unresolved business outcomes and return respectively `rescope`,
`require_context`, or `block`, always with `slices: []`. No output is an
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

## Resolved Agent Composition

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

Coordinator mode is `coordination_and_integration` only because the separately
bound integration owner may stage and commit after independent acceptance. The
orchestrator binding itself remains `coordination_only`, cannot implement or
self-approve, and has commit boundary `none`. Human gates are empty for this
private, non-runtime, non-schema slice; any destructive operation, public
contract, schema migration, production release, or authority expansion stops
the slice and requires a new owner-specific human gate.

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

### Binding and assignment matrix

| Role              | Binding / assignment                                                                             | Profile and authority                                                                                  | Owned / read-only boundary                                                                        | Output destination                                                                                          | Discovery, stop, and advisory budget                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| context curator   | `issue42.phase1d.binding.context-curator` / `issue42.phase1d.assignment.context-curator`         | `artifacts/agents/agent-operation/agents/context-curator.yaml`; advisory, read-only                    | owns no source; reads accepted docs, session/projection state, exact source/test refs             | canonical ledger output `assignment:issue42.phase1d.assignment.context-curator:output` and capsule ref only | 12 refs / 12,000 tokens; one request adding at most 4 refs; stop on stale revision, unresolved exclusion, projection mismatch, or budget                |
| generator         | `issue42.phase1d.binding.runtime-domain-lead` / `issue42.phase1d.assignment.runtime-domain-lead` | `artifacts/agents/engineering/skill/source-driven-development/agents/openai.yaml`; bounded owner       | owns exactly the atomic three-file claim bundle; all other files read-only                        | three claimed working-tree paths plus canonical output/handoff facts                                        | 16 refs / 24,000 tokens; one context request; one initial revision plus one correction; stop on fourth path, stale capsule, overlap, or effect widening |
| validator         | `issue42.phase1d.binding.contract-validator` / `issue42.phase1d.assignment.contract-validator`   | `artifacts/agents/engineering/agents/quality-reviewer.yaml`; independent validation                    | owns no source or claim; reads exact diff/digests, dependencies, tests, and checks                | canonical ledger verdict and validator handoff only                                                         | 16 refs / 24,000 tokens; one context request; stop on dirty digest, missing criterion, write need, or second correction                                 |
| integration owner | `issue42.phase1d.binding.integration-owner` / `issue42.phase1d.assignment.integration-owner`     | `loop-local:inline-profile:phase1d-no-content-edit-integration-owner-v1`; coordination and integration | owns transferred three-file bundle only after accepted validation; every other resource read-only | one exact implementation commit, delivery record, release and projection events                             | 10 refs / 12,000 tokens; no discovery widening; stop on digest drift, content-edit need, stage pollution, failed widened check, or claim mismatch       |

All assignments use `no_child_delegation`. Artifact destinations are logical
canonical-ledger refs or the three claimed source paths; no alternate runtime
filesystem root is permitted.

## Context Capsule Contract

| Capsule                                                  | Bounded contents                                                                                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `issue42.phase1d.context-capsule.context-curator.v1`     | immutable candidate, session/projection state, governing collaboration contracts, downstream assignments, forbidden effects, freshness and include/exclude rationale            |
| `issue42.phase1d.context-capsule.runtime-domain-lead.v1` | accepted work order/readiness, targeted Phase 1 and slice rules, Phase 1A/1B/1C deliveries, private routing sources/tests, corpus/parity refs, exact claims and output contract |
| `issue42.phase1d.context-capsule.contract-validator.v1`  | accepted candidate SHA, generator capsule/handoff, three-path diff/digests, focused invariants, unchanged dependency suites, scope/effect checks, exact verdict contract        |
| `issue42.phase1d.context-capsule.integration-owner.v1`   | accepted validator handoff/digests, claim-transfer decision, stageable paths, widened checks, commit/delivery/release contract                                                  |

The per-role table is the authoritative advisory and hard budget. The full
roadmap, later phases, Gateway implementation, and persistence design are
excluded. The curator records discovery attempts, included/excluded refs,
digests, freshness, and unresolved requests. The integration owner receives no
new discovery budget and must return `needs_context` or `blocked` on stale or
missing input. Missing or stale material produces `context_request`; no worker
may widen context silently.

Logical capsule, finding, validation, handoff, and checkpoint ids remain
canonical session facts carried through supported `.collab/memory` APIs and
projections. Do not hand-edit runtime files, introduce another memory root, or
add a schema migration for this slice.

## A2A Communication Contract

Use `a2a_policy_controlled`. Methods resolve through the canonical
[Phase Communication Policy Vocabulary](../../../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json).

| Policy ref / phase                                                     | Source -> target                          | Method                    | Purpose / evidence                                                                  | Structured response                                                                                                                                                   | Correlation / budget or interruption                                                    | Stop                                                                 |
| ---------------------------------------------------------------------- | ----------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `issue42.phase1d.a2a.curate.v1` / context                              | orchestrator -> context curator           | `orchestrator_delegation` | build fresh bounded capsule from candidate, session, ownership, and governing refs  | `ContextCapsuleResponse { status, capsuleRef, sourceRevision, includedRefs, excludedRefs, digests, freshness, budgetReport, unresolvedRequests }`                     | session/run/assignment correlation; 12 refs, 12k tokens, one 4-ref discovery            | stale revision, projection mismatch, unresolved exclusion, or budget |
| `issue42.phase1d.a2a.curator-generator.v1` / context-to-build          | context curator -> generator              | `direct_handoff`          | supply accepted fresh capsule and no-effect/claim contract                          | `HandoffReadinessResponse { status: ready_or_needs_context_or_blocked, capsuleRef, digest, acceptedRefs, staleRefs, evidenceRefs }`                                   | handoff correlation and curator event causation; interruption on stale/missing material | anything except exact `ready`                                        |
| `issue42.phase1d.a2a.generator-validator.v1` / build-to-validate       | generator -> validator                    | `direct_handoff`          | publish candidate digests, checks, rejected approaches, failures, claim state       | `ValidationRequestResponse { status, outputRef, fileDigests, evidenceRefs, checks, rejectedApproaches, unresolvedFailures, claimRefs }`                               | revision/correction correlation; one initial plus one correction                        | missing digest/evidence, scope widening, open generator failure      |
| `issue42.phase1d.a2a.validator-correction.v1` / correction             | validator -> generator                    | `evaluator_feedback`      | return numbered defects and invalidated checks                                      | `CorrectionResponse { status: narrowed_or_blocked, failureIds, correctionScope, invalidatedChecks, resumeRefs, evidenceRefs }`                                        | original validation causation; maximum one correction and review depth one              | second correction or widened scope                                   |
| `issue42.phase1d.a2a.validator-integration.v1` / validate-to-integrate | validator -> integration owner            | `direct_handoff`          | publish accepted exact digest set and zero open defects                             | `AcceptedValidationResponse { status: accepted, outputRef, fileDigests, validationRefs, evidenceRefs, openDefects: [] }`                                              | validator verdict causation; interruption on digest drift                               | non-accepted verdict, open defect, or mismatch                       |
| `issue42.phase1d.a2a.context-request.v1` / any-active                  | active assignment -> curator/orchestrator | `context_request`         | request only named missing/stale refs                                               | `ContextRequestResponse { status, requestedRefs, reason, freshnessNeed, interruptionRef, resumeContract, evidenceRefs }`                                              | assignment/capsule correlation; role discovery budget applies                           | budget overflow or silent scope expansion                            |
| `issue42.phase1d.a2a.delivery.v1` / integrate-to-deliver               | integration owner -> phase output         | `final_synthesis`         | report contribution disposition, provenance, checks, commit, transfer/release, risk | `DeliveryResponse { status, acceptedRefs, rejectedRefs, deferredRefs, provenanceRefs, claimEvents, validationRefs, commitRef, deliveryRef, residualRisks, nextGate }` | integration/commit/delivery causation; no discovery or content-edit budget              | stage pollution, failed check, missing release, or digest drift      |

Messages coordinate work only. They do not publish or accept a handoff,
transfer a claim, accept validation, integrate content, create a commit, or
complete the session.

## Delivery Architecture

- Pattern stack: outer `pipeline`, nested `generator_validator`.
- Registered adapters:
  `loop-adapter:generator-validator:v1` and `loop-adapter:pipeline:v1`.
- Leaf adapter `issue42.phase1d.delivery.generator-validator.v1` aggregates one
  generator candidate plus one independent verdict; only an accepted revision
  contributes upward, partial or narrowed output blocks commit, recovery
  returns to the single invalid revision, and metrics are correction count,
  verdict, validation duration, and rejected-approach count.
- Root adapter `issue42.phase1d.delivery.pipeline.v1` aggregates context,
  accepted implementation, validation, claim-transfer, integration, and
  delivery facts in stage order. Decision and commit authority belong only to
  the named integration owner after validator acceptance. Commit policy is
  `automatic_after_validation`; partial completion is recorded but cannot be
  relabeled success. Recovery resumes at the earliest invalid stage and never
  reuses stale digests.
- Contribution kinds: `context_capsule`, `implementation_candidate`,
  `validation_verdict`, `claim_transfer`, `integration_commit`, and
  `delivery_checkpoint`.
- Metric aggregation refs:
  `issue42.phase1d.metric.review-depth`, `correction-count`,
  `validation-status`, `claim-state`, `handoff-latency`, and
  `checkpoint-projection-lag`.

## Runtime Session, Ownership, And Tool Readiness

- Canonical root and ledger: `.collab/memory` and
  `.collab/memory/session.db`; generated views are
  `.collab/memory/index.json` and
  `.collab/memory/sessions/issue42-phase0r-f93d8b5/current.json`.
- Mode: explicit resume of `issue42-phase0r-f93d8b5`; workspace revision and
  worktree ref must match the accepted immutable candidate.
- Ownership conflict policy: `reject_overlapping_write`; peer outputs remain
  read-only until accepted handoff and atomic transfer by the orchestrator.
- The assignment matrix is authoritative for claims, mutable resources,
  private canonical output refs, published outputs, and stop conditions.
- Tool smoke before source dispatch: `orca status --json`, a pre-started agent
  terminal that reaches `tui-idle`, supervised dispatch `input_accepted`, and a
  capability-valid heartbeat/check. On failure, stop the exact worker and retry
  once with a fresh pre-started terminal. There is no local-coordinator
  implementation fallback because independent validation is mandatory.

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
release, and final projection reconciliation. Checkpoint policy ref is
`issue42.phase1d.checkpoint-policy.v1`; event trace ref is
`issue42.phase1d.event-trace-policy.v1`; transfer policy ref is
`issue42.phase1d.ownership-transfer-policy.v1`; recovery ref is
`issue42.phase1d.recovery-policy.v1`.

Capacity is at most two concurrent active assignments but never two writers:
one source writer, one independent validator, one unreviewed output, one
pending human decision, and one correction. Oldest unreviewed age is one
coordinator checkpoint interval. Pause dispatch on a pending context/approval request, stale
capsule/digest/heartbeat, claim conflict, projection lag, hard budget, or a
repeated failure fingerprint. Resume only after queue drain and causal
reconciliation to review depth zero, no pending human decision, fresh digests,
and zero conflicting claims.

Provenance records execution surface, composition and bindings, assignments,
Orca task/dispatch, session and event offsets, times, correlation/causation,
read refs, claims, output materialization, handoff publication/acceptance and
transfer, files, validation, commit, release, and dispatch verification. A
rejected lifecycle message remains explicit degradation evidence. Every
checkpoint projection records canonical `eventOffset`, projection revision,
generated-at, correlation and causation ids, assignments, claims, output,
publication, acceptance, transfer, validation, decisions, blockers,
review-depth, oldest-unreviewed age, and pending-human-decision count. A
projection mismatch never mutates the view directly; rebuild from SQLite or
stop and create a new opaque session.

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

### Retry policy

After the one permitted correction, rerun only the failed or invalidated
focused test first. Then rerun the full four-file focused suite and typecheck.
Escalate to the package suite and governance checks when the barrel, shared
fixture, catalog snapshot, or architecture boundary was invalidated. A repeated
failure fingerprint, second correction request, or scope expansion stops rather
than retries. Integration reruns the full accepted ladder exactly once against
the frozen digest set before commit.

## E4 And Commit Contract

A fresh independent validate-only E4 reviewer inspected the immutable
documentation candidate. Its `accepted` verdict permitted only the explicit
resume/capsule/claim activation checkpoint; that verdict did not itself grant
implementation authority.

After accepted implementation validation, the generator published exact
digests and the whole claim bundle transferred atomically to the named
integration owner. That owner staged the three accepted paths without content
edits, created `2767db4`, published the delivery handoff, and all three linked
integration claims were released together after the accepted checkpoint.

## Completion Criteria

Phase 1D is complete only when one fresh E4 accepts an immutable documentation
candidate; the session/capsule/tool/claim activation checkpoint passes; exactly
the three source paths are implemented; focused, package, corpus/parity,
readiness, architecture, and fitness checks pass; an independent validator
accepts exact digests; the complete claim bundle transfers to the named
integration owner; one clean implementation commit and delivery checkpoint are
recorded; all claims are released; canonical event offset and generated views
reconcile; and residual blockers plus the next readiness gate are published.
Any missing condition leaves the slice active, narrowed, blocked, or rolled
back and forbids a completion claim.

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
