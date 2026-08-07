# Phase 1E Capability-Request Derivation Policy Work Order

## Status And Authority

- Status: `candidate_pending_independent_e4`
- Candidate slice: `phase1e-capability-request-derivation-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Candidate readiness decision:
  [Phase 1E Readiness](../readiness/phase-1e-readiness.md)
- Dependency deliveries:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md),
  [Phase 1B Operating-Shape Selection Policy Delivery](../delivery/phase-1b-operating-shape-selection-policy-delivery.md),
  [Phase 1C Purpose And Workstream Derivation Policy Delivery](../delivery/phase-1c-purpose-workstream-derivation-policy-delivery.md),
  and
  [Phase 1D Request-Slice Decomposition Policy Delivery](../delivery/phase-1d-request-slice-decomposition-policy-delivery.md)
- Candidate source base: `109050151b95f9390f65b58d8f437feb289e4ec0`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: `none`

This document freezes a source-controlled candidate for independent review.
It authorizes no source write, claim acquisition, implementation binding,
integration, commit, runtime consumer, public contract, schema, capability,
activation, or human decision. A fresh independent E4 verdict must accept the
exact immutable documentation revision, after which a separate activation
checkpoint must reconcile the session, capsule, toolchain, base digest, claims,
and projections before any implementation assignment exists.

## Outcome Contract

Add one private, provider-neutral, pure-domain policy that derives ordered
`RoutingCapabilityRequest` candidates for one already-bounded request slice.
It consumes only value-safe normalized requested-effect facts, explicit
capability-request hints, and evidence refs. It may request a capability; it
may never allow, deny, degrade, own, approve, or grant one. Every result has
`authorityEffect: none`.

The policy is behavioral rather than type-only: it freezes an exhaustive
effect-to-request table, merges duplicate facts deterministically, makes
`required` stronger than `optional`, preserves additive evidence attribution,
returns an atomic unresolved result when no derivation signal exists, and
fails closed on malformed or authority-bearing material.

## Dependency-Order Decision

The post-Phase-1D readiness audit used a read-only `fan_out_fan_in`
composition at immutable `1090501`:

| Lane            | Task / Dispatch                          | Detailed / completion evidence          | Result                                                        |
| --------------- | ---------------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| plan contract   | `task_02ecbc870494` / `ctx_7f11b5bb4910` | `msg_1addae114fba` / `msg_6628cd652e41` | capability-request derivation is the earliest open dependency |
| source boundary | `task_b30e8ba97fbb` / `ctx_fe1d0fa71d89` | `msg_89cc79eb49cd` / `msg_4a4981329188` | the same private three-path slice fits Agent Runtime          |

Both final reports were produced with lifecycle-valid dispatch capabilities.
The first dispatch attempt for each lane hit a startup/capability race; the
rejected messages remain explicit non-authorizing degradation evidence. Fresh
ready terminals and fresh dispatch capabilities were used for the accepted
audit reports. Because both valid lanes converged, no ordering adjudicator was
required. Canonical decision
`issue42.post1d.readiness.decision.phase1e-successor-candidate-v1` selects only
this documentation candidate.

This slice precedes the alternatives for these reasons:

1. Phase 1D now provides stable bounded slice and outcome identities, but no
   pure policy materializes capability requests for a slice.
2. Capability-owner decisions require capability requests as their input and
   therefore cannot be combined with or precede this slice.
3. Pattern-graph resolution remains downstream of bounded slices, semantic
   candidates, requested capabilities, and owner-policy decisions.
4. Evidence-tier derivation is additive across mode, capability, risk,
   validation, and delivery facts and must not be collapsed into request
   derivation.
5. Effective-envelope assembly requires owner decisions, pattern, surface,
   evidence, gates, accepted composition, bindings, assignments, and claims.
6. Legacy compatibility projection and Phase 2 ports require a more complete
   private target decision and shadow comparison boundary.

## Exact Domain Surface

The new private module exports exactly these named symbols:

- `CAPABILITY_REQUEST_DERIVATION_SIGNALS`;
- `CapabilityRequestDerivationSignal`;
- `CapabilityRequestSignalFact`;
- `CapabilityRequestDerivationInput`;
- `ResolvedCapabilityRequestDerivation`;
- `UnresolvedCapabilityRequestDerivation`;
- `CapabilityRequestDerivation`;
- `CapabilityRequestDerivationErrorReason`;
- `CapabilityRequestDerivationError`;
- `deriveCapabilityRequests`.

The private `domain/execution-routing/index.ts` may re-export those symbols.
No package-root, subpath, public, application, adapter, composition, Gateway,
Conversation, socket, CLI, or UI export is added.

## Exact Input Contract

`deriveCapabilityRequests` accepts one exact value-safe object:

| Field               | Contract                                               |
| ------------------- | ------------------------------------------------------ |
| `sliceRef`          | non-empty stable Phase 1D slice ref; never raw content |
| `boundedOutcomeRef` | non-empty stable bounded-outcome ref                   |
| `signals`           | dense bounded array of exact signal facts              |
| `evidenceRefs`      | non-empty request/slice-level derivation evidence refs |

`CAPABILITY_REQUEST_DERIVATION_SIGNALS` contains exactly
`requested_effect` and `explicit_capability`. Every signal fact contains a
unique `signalRef`, one signal discriminator, and non-empty `evidenceRefs`.
Its remaining shape is discriminator-exact:

- `requested_effect` requires exactly one `effectId` from
  `ROUTING_STANDARD_EFFECT_IDS` and forbids `capabilityId` and `requirement`;
- `explicit_capability` requires exactly one `capabilityId` from
  `ROUTING_CAPABILITY_IDS` and `requirement: required | optional`, and forbids
  `effectId`.

The input carries no mode-owned `supportedCapabilities`, candidate allowlist,
owner decision, evidence tier, pattern, coordinator, execution surface,
provider/model, gate, budget, binding, assignment, claim, token, credential,
raw prompt, legacy route, or effective-envelope field. Mode, purpose, and
workstream may be present only as separately referenced upstream evidence; the
policy input cannot branch on their values.

An empty signal array returns one atomic unresolved result with
`unresolvedOutcome: require_context`, `missingContextKinds:
[capability_request_signals]`, and `capabilityRequests: []`. It never guesses a
request. A non-empty `completion`-only signal set may resolve to an empty
capability list because completion remains an owner-decided effect rather than
an invented capability.

Unknown fields, accessors, getters, setters, symbol keys, polluted/null/custom
prototypes, cyclic material, sparse or non-canonical arrays, extra array-own
properties, unsafe or duplicate refs, unknown enum values, replayable
authority keys, or material beyond the frozen safety bounds fail closed.
Implementation must reuse the established Phase 1 value-safe grammar and
equivalent bounds: refs at most 256 characters, at most 64 signal or ref items,
scan depth at most 32, and at most 4,096 inspected entries. Inspection cannot
execute an accessor or mutate input.

## Exhaustive Effect-To-Request Contract

Requested effects create required capability requests according to this exact
table:

| Standard effect       | Derived capability request |
| --------------------- | -------------------------- |
| `workspace_read`      | `workspace_read`           |
| `artifact_write`      | `artifact_write`           |
| `mutation`            | `workspace_write`          |
| `command_execution`   | `command_execute`          |
| `external_action`     | `external_action`          |
| `dispatch`            | `agent_dispatch`           |
| `commit`              | `commit_create`            |
| `completion`          | none; effect decision only |
| `session_observation` | `session_observe`          |
| `session_control`     | `session_control`          |

This table requests prerequisites only. It is not an allowlist or grant. The
remaining canonical capabilities—`model_inference`, `context_retrieval`,
`network_access`, `mcp_use`, `agent_delegate`, `validation_execute`, and
`pr_integrate`—can enter only through explicit capability facts owned by an
upstream classifier. The policy cannot infer them from mode, purpose,
workstream, pattern, provider/model, personal settings, profile, prompt text,
or the existence of a tool.

## Exact Output And Error Contract

A resolved output contains only:

- `status: resolved`;
- `sliceRef` and `boundedOutcomeRef`;
- `capabilityRequests`, ordered by `ROUTING_CAPABILITY_IDS` rather than input
  order or locale;
- `selectionEvidenceRefs`, the sorted deduplicated top-level plus contributing
  signal evidence union;
- `authorityEffect: none`.

Each request is the existing `RoutingCapabilityRequest` shape. Multiple facts
for the same capability merge into one request. `required` dominates
`optional`; all contributing evidence refs are retained, sorted, and
deduplicated. A requested-effect contribution is always required. Input order,
duplicate semantic facts with different signal refs, and JavaScript locale
cannot change the result.

An unresolved output contains only the same identities,
`status: unresolved`, `capabilityRequests: []`, the applicable sorted evidence,
`missingContextKinds: [capability_request_signals]`,
`unresolvedOutcome: require_context`, and `authorityEffect: none`. Expected
unresolved output is atomic; partial requests are never published.

Malformed material throws `CapabilityRequestDerivationError` with
`wouldBlock: true`. `CapabilityRequestDerivationErrorReason` contains exactly:
`material_invalid`, `ref_invalid`, `duplicate_ref`, `effect_invalid`,
`capability_invalid`, `evidence_empty`, and
`replayable_authority_material`. Unknown or unmapped effect ids fail closed;
`completion` is the only deliberate no-capability mapping. Errors and
unresolved outcomes grant no effect or authority.

Every returned object and nested array is deeply frozen. The input remains
unchanged. Identical facts produce structurally identical results.

## Owned Write Scope

Only these paths may be modified after fresh E4 acceptance and the explicit
activation checkpoint:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-request-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-request-derivation-policy.test.ts
```

`routing-domain-contract.ts`, `routing-vocabulary.ts`, all Phase 1A–1D policy
sources and tests, package exports, catalogs, fixtures, and runtime consumers
are read-only. A fourth implementation path or shared-contract edit returns to
readiness.

## Explicit Non-Scope And Effect Boundary

- no capability owner decision, allow, deny, degrade, grant, or hard-safety
  policy;
- no evidence-tier/minimum-kind derivation;
- no pattern graph, responsibility, coordinator, composition, binding,
  assignment, claim, surface, budget, gate, provider/model, or effective
  envelope resolution;
- no raw prompt, Conversation, Gateway, legacy route, or compatibility
  projection;
- no catalog JSON import, filesystem, network, SQLite, projection, manifest,
  schema, application port, adapter, composition, or managed-document change;
- no runtime consumer, activation, dispatch, delegation, tool execution,
  external action, integration automation, commit automation, or completion
  effect.

Public API, runtime behavior, schema, Gateway, Conversation, and all six mode
and six pattern outcomes are classified `unchanged`. The private barrel is the
only overlapping-file risk.

## Resolved Agent Composition

After independent E4 acceptance only, use an outer `pipeline` with one nested
`generator_validator`:

```text
accepted E4
  -> explicit session resume and read-only context curator
  -> capsule freshness, toolchain, base digest, projection, and claim audit
  -> atomic three-claim acquisition
  -> runtime-domain-lead generator
  -> independent contract-validator
  -> one bounded correction or stop
  -> accepted digest handoff and atomic claim transfer
  -> no-content-edit integration owner
  -> widened validation, commit, delivery, release, and projection checkpoint
```

The delivery composition may use `coordination_and_integration` because a
separately bound integration owner may stage and commit after validation. The
orchestrator remains `coordination_only`, owns no implementation path, cannot
self-approve, and has commit boundary `none`. All assignments use
`no_child_delegation`. Human gates are empty only while the exact private
no-effect scope holds; public, schema, destructive, production, authority, or
runtime effects stop and require a new owner-specific gate.

Proposed canonical ids are:

- composition:
  `issue42.phase1e.composition.pipeline-generator-validator-v1`;
- assignments: `issue42.phase1e.assignment.context-curator`,
  `issue42.phase1e.assignment.runtime-domain-lead`,
  `issue42.phase1e.assignment.contract-validator`, and
  `issue42.phase1e.assignment.integration-owner`;
- claims: `issue42.phase1e.claim.capability-request-derivation-policy`,
  `issue42.phase1e.claim.execution-routing-index`, and
  `issue42.phase1e.claim.capability-request-derivation-policy-test`.

These ids are proposals until the post-E4 checkpoint materializes them.
Claims are acquired, transferred, and released atomically as one bundle.

### Binding And Assignment Matrix

| Role              | Profile / authority                                     | Mutable ownership                                            | Output and stop boundary                                                                                   |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| context curator   | context-curator; advisory/read-only                     | none                                                         | fresh bounded capsule; stop on stale revision, projection mismatch, unresolved exclusion, or budget        |
| generator         | source-driven runtime-domain-lead; bounded owner        | exact three-file claim bundle                                | implementation candidate and digests; stop on fourth path, overlap, stale capsule, or effect widening      |
| validator         | quality-reviewer; independent validation                | none                                                         | exact verdict/handoff; stop on missing criterion, digest drift, write need, or second correction           |
| integration owner | loop-local no-content-edit owner; integration authority | transferred three-file bundle only after accepted validation | one exact commit and delivery; stop on stage pollution, content-edit need, failed check, or claim mismatch |

Context budgets are 12 refs/12,000 tokens for the curator, 16/24,000 for the
generator, 16/24,000 for the validator, and 10/12,000 for the integration
owner. Only curator, generator, and validator may issue one bounded
`context_request` adding at most four named refs. The full roadmap, later
phases, Gateway implementation, persistence design, raw prompts, and unrelated
packages are excluded from all capsules.

## Context, A2A, And Handoff Contract

Canonical capsule refs are
`issue42.phase1e.context-capsule.{context-curator,runtime-domain-lead,contract-validator,integration-owner}.v1`.
Each freezes source revision, freshness, included and excluded refs, digests,
budget, objective, owned/read-only scope, evidence, non-scope, handoff contract,
and stop conditions. Missing or stale material yields a structured
`context_request`; no worker widens context silently.

A2A is `a2a_policy_controlled` and uses only the canonical communication
vocabulary. Stable policy refs and response contracts are:

| Policy ref / phase                                                  | Source -> target                  | Method                    | Required response and stop condition                                                                     |
| ------------------------------------------------------------------- | --------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `issue42.phase1e.a2a.curate.v1` / context                           | orchestrator -> curator           | `orchestrator_delegation` | `ContextCapsuleResponse`; stop on stale/projection/budget/unresolved exclusion                           |
| `issue42.phase1e.a2a.curator-generator.v1` / context-to-build       | curator -> generator              | `direct_handoff`          | `HandoffReadinessResponse`; only exact `ready` proceeds                                                  |
| `issue42.phase1e.a2a.generator-validator.v1` / build-to-validate    | generator -> validator            | `direct_handoff`          | `ValidationRequestResponse`; requires exact paths, digests, checks, claims, and zero unresolved failures |
| `issue42.phase1e.a2a.validator-correction.v1` / correction          | validator -> generator            | `evaluator_feedback`      | `CorrectionResponse`; one correction maximum, no widened scope                                           |
| `issue42.phase1e.a2a.validator-integration.v1` / validate-integrate | validator -> integration owner    | `direct_handoff`          | `AcceptedValidationResponse`; exact accepted digests and zero defects                                    |
| `issue42.phase1e.a2a.context-request.v1` / active assignment        | assignment -> curator/coordinator | `context_request`         | `ContextRequestResponse`; named refs only within the role budget                                         |
| `issue42.phase1e.a2a.delivery.v1` / integrate-to-deliver            | integration owner -> phase output | `final_synthesis`         | `DeliveryResponse`; commit, checks, provenance, claims, risk, next gate                                  |

Message delivery, worker completion, handoff publication, target
acceptance, validation acceptance, claim transfer, integration, commit, and
completion are separate causal facts and imply none of the others.

## Delivery, Session, Ownership, And Backpressure

- Delivery stack: outer `pipeline`, nested `generator_validator`, registered
  adapters `loop-adapter:pipeline:v1` and
  `loop-adapter:generator-validator:v1`.
- Canonical root: `.collab/memory`; SQLite
  `.collab/memory/session.db` is authoritative and JSON files are generated
  projections that are rebuilt rather than hand-edited.
- Session: explicitly resume `issue42-phase0r-f93d8b5` only after E4. Create a
  new opaque session if it is closed/superseded or event offset and projection
  revision cannot reconcile.
- Ownership policy: `reject_overlapping_write`; one writer maximum. The
  generator bundle transfers atomically to the integration owner only after an
  accepted digest handoff; partial transfer is forbidden.
- Capacity: at most two active assignments, one unreviewed output, one pending
  human decision, one correction, and never two writers.
- Pause on a pending context/approval request, stale capsule/digest/heartbeat,
  claim conflict, projection lag, hard budget, or repeated failure
  fingerprint. Resume only after causal reconciliation and queue drain.
- Tool readiness: repository-compatible Node 22/npm 10, `orca status --json`,
  a pre-started terminal at `tui-idle`, dispatch `input_accepted`, and a
  capability-valid heartbeat/check. Retry one fresh terminal once; there is no
  coordinator-only implementation fallback because validation is independent.

Checkpoint and provenance records include source revision, execution surface,
composition/bindings/assignments, task/dispatch capability, session/event
offsets, correlation/causation, capsules, read refs, claims, file/digest
materialization, handoff publication and acceptance, validation, transfer,
stage/commit, delivery, release, projection lag, lifecycle degradation,
review depth, oldest-unreviewed age, and pending-human count.

## Verification Ladder

Focused:

```sh
npm --prefix apps/components/core-domain/agent-runtime exec vitest run test/execution-routing-domain-contract.test.ts test/execution-routing-operating-shape-selection-policy.test.ts test/execution-routing-purpose-workstream-derivation-policy.test.ts test/execution-routing-request-slice-decomposition-policy.test.ts test/execution-routing-capability-request-derivation-policy.test.ts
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
npm run typecheck
npm run fitness
```

Run every command with Node `22.23.1` and npm `10.9.8`. Focused tests must
cover all 16 capability ids and 10 standard effect ids; exact mapping including
completion-only; explicit required/optional facts; required dominance;
canonical ordering and evidence union; empty, unknown, ambiguous, and
adversarial material; all six modes and six patterns remaining irrelevant;
replayable authority/accessor/sparse/extra-property rejection; atomic
unresolved behavior; deep freeze; repeatability; and input non-mutation. The
existing 113 Phase 1A–1D focused tests must remain green.

After one permitted correction, rerun the invalidated focused check first,
then the full focused suite and typecheck. A repeated fingerprint, second
correction, scope expansion, or authority/effect ambiguity stops the slice.
The integration owner reruns the full accepted ladder once against frozen
digests before commit.

## E4, Commit, And Completion Contract

A fresh independent validate-only E4 reviewer must inspect the exact immutable
documentation candidate and return `ACCEPTED`, `NARROWED`, or `REJECTED`.
Acceptance authorizes only the explicit session/capsule/tool/base/claim
checkpoint. It does not implicitly start implementation.

After implementation, the independent validator must accept exact file
digests. The complete claim bundle then transfers atomically to the named
integration owner, who may stage only those paths and cannot edit their
content. One clean implementation commit, delivery handoff, claim release,
canonical offset, and projection reconciliation are required before Phase 1E
can be marked complete. Every completed slice receives its own source and
documentation commits plus a user-facing summary.

## Stop Conditions

Stop and return to readiness on:

- mode, purpose, workstream, pattern, profile, model, provider, prompt, or
  `supportedCapabilities` being used as capability authority;
- capability allow/deny/degrade/grant, owner decision, evidence-tier,
  effective-envelope, runtime consumer, legacy compatibility, or catalog-port
  behavior entering the slice;
- ambiguous or incomplete effect mapping, especially invented capability for
  `completion`;
- any fourth source path, shared vocabulary/contract edit, public export,
  Conversation/Gateway, schema, SQLite, projection, adapter, or composition
  change;
- partial request output, non-canonical ordering, lost evidence, mutable output,
  input mutation, accessor execution, or unsafe material acceptance;
- overlapping claims, stale capsule/digest/capability, missing causal handoff,
  partial transfer, validator dependence, integration-owner content edits, or
  capacity overflow;
- failed focused, package, readiness, corpus/parity, architecture, typecheck,
  or fitness validation after the single bounded correction.
