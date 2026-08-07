# Private Pure-Domain Policy Execution Profile V1

## Identity And Scope

- Profile id: `private-pure-domain-policy-v1`
- Status: `accepted_exercised`
- Contract role: `reusable_execution_profile`
- Applies to: one private, pure TypeScript domain policy with no public,
  runtime-consumer, schema, persistence, Gateway, Conversation, provider/model,
  or activation effect
- Default evidence tier: `E4`
- Default pattern stack: outer `pipeline`, nested `generator_validator`
- Default authority effect: `none`
- Runtime canonical root: `.collab/memory`

This profile centralizes the operational contract shared by bounded private
domain-policy slices. A work order references this profile and supplies only
its slice id, exact owned paths, domain semantics, validation delta, stable
instance ids, and explicit overrides. Repeating this profile in a work order or
readiness decision is contract drift, not extra assurance.

Phase 1E accepted and exercised this profile without an override; see the
[Phase 1E delivery](../delivery/phase-1e-capability-request-derivation-policy-delivery.md).
Its lifecycle status changed, while the operational contract below did not.

The governing source chain, in precedence order, is:

1. `artifacts/loop-architecture/core/agent-composition-governance.md`;
2. `artifacts/loop-architecture/core/runtime-work-session-governance.md`;
3. `artifacts/loop-architecture/core/execution-provenance-governance.md`;
4. `artifacts/loop-architecture/core/slice-delivery-observability-governance.md`;
5. `artifacts/loop-architecture/package/agent-composition-binding-contract.md`;
6. `artifacts/loop-architecture/package/loop-context-contract.md`;
7. `artifacts/loop-architecture/package/context-documentation-governance.md`;
8. `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json`;
9. this profile;
10. the referencing work order's explicit overrides.

A lower-precedence source may narrow but cannot amplify authority. Any conflict,
missing profile version, unaccepted profile change, or unsupported override
returns to readiness.

## Required Slice Parameters

Every referencing work order must provide:

- `sliceId`, work-order ref, readiness ref, and immutable candidate revision;
- exact composition, binding, assignment, capsule, A2A, handoff, claim,
  checkpoint, metric, recovery, and delivery instance prefixes;
- exact generator-owned file paths and shared-path overlap classification;
- role profile refs and any justified profile override;
- domain input/output/error/invariant contract;
- focused validation delta and unchanged baseline refs;
- effect, non-scope, rollback, and stop conditions.

Unspecified fields inherit this profile. Overrides are allowed only for tighter
context budgets, fewer roles, fewer capabilities, stricter stop conditions, or
a lower commit boundary. Adding a writer, correction, delegation, public
effect, schema effect, runtime consumer, new execution pattern, or broader
commit authority requires a different profile and fresh readiness.

## Composition And Binding Contract

The resolved composition is:

```text
accepted independent E4
  -> explicit session resume
  -> context curator
  -> capsule/tool/base/projection/claim checkpoint
  -> bounded generator
  -> independent validator
  -> zero or one correction
  -> validator-to-integration accepted handoff
  -> atomic claim transfer
  -> no-content-edit integration owner
  -> widened validation, commit, delivery, release, projection checkpoint
```

The delivery composition uses `coordination_and_integration`. The orchestrator
is a separate `coordination_only` binding with commit boundary `none`; it may
coordinate, record accepted decisions, and perform atomic claim bookkeeping,
but may not implement, self-validate, stage, or commit source.

| Role key            | Responsibility / authority         | Required profile source                                               | Mutable scope                          | Canonical output destination                            | Delegation envelope                                                  | Commit boundary |
| ------------------- | ---------------------------------- | --------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------- | --------------- |
| `context-curator`   | specialist / advisory              | `artifacts/agents/agent-operation/agents/context-curator.yaml`        | none                                   | assignment output plus one context-capsule manifest ref | `no_child_delegation`; one bounded context request                   | `none`          |
| `generator`         | domain lead / bounded owner        | `artifacts/agents/engineering/agents/bounded-source-implementer.yaml` | exact atomic file-claim bundle         | claimed paths, assignment output, generator handoff     | `no_child_delegation`; one revision plus one correction              | `none`          |
| `validator`         | validator / independent validation | `artifacts/agents/engineering/agents/quality-reviewer.yaml`           | none                                   | assignment verdict and validator handoff                | `no_child_delegation`; one bounded context request; no source writes | `none`          |
| `integration-owner` | integration owner                  | `artifacts/agents/engineering/agents/bounded-integration-owner.yaml`  | transferred accepted claim bundle only | exact commit, delivery response, release events         | `no_child_delegation`; no discovery and no content edits             | `integration`   |

Every work order instantiates exact binding and assignment refs for all four
roles. The binding records source-layer/profile ref, responsibility,
authority, outcome/output contracts, decision scopes, non-authority,
delegation policy, commit boundary, and escalation triggers. The assignment
records objective, read refs, write scope, claim refs, validation refs, output
destination, context budget, stop conditions, and narrowed fields.

Human gates are empty only while the exact private no-effect classification
holds. Destructive operation, public contract, schema migration, production
release, runtime activation, or authority expansion stops the slice and
requires an owner-specific human gate.

## Context Contract And Budgets

Four role-scoped capsules are required. Each contains exactly:

```text
capsuleRef
profileRef + profileDigest
sliceRef + assignmentRef
sourceRevision + worktreeRef
objective + outputContract
includedRefs + excludedRefs + inclusionRationale
resourceDigests + freshness
ownedScope + readOnlyScope + nonScope
evidenceRefs + unresolvedRequests
handoffPolicyRefs + stopConditions
budgetReport
```

Default hard budgets are:

| Role              | Maximum refs | Maximum tokens | Context requests | Maximum added refs |
| ----------------- | ------------ | -------------- | ---------------- | ------------------ |
| context curator   | 12           | 12,000         | 1                | 4                  |
| generator         | 16           | 24,000         | 1                | 4                  |
| validator         | 16           | 24,000         | 1                | 4                  |
| integration owner | 10           | 12,000         | 0                | 0                  |

The full roadmap, later phases, unrelated packages, raw prompts, Gateway
implementation, and persistence design are excluded by default. Missing or
stale material produces `context_request`; no assignment widens context
silently. The integration owner must return `needs_context` or `blocked` rather
than discover new material.

## Exact A2A Response Schemas

A2A policy is `a2a_policy_controlled`. Methods must exist in the canonical
communication vocabulary. Every response is an exact plain value object: no
extra fields, accessors, replayable authority, or executable material.

```text
ContextCapsuleResponse {
  status: ready | needs_context | blocked
  capsuleRef: string
  sourceRevision: string
  includedRefs: string[]
  excludedRefs: string[]
  resourceDigests: Record<string, string>
  freshness: fresh | stale | unresolved
  budgetReport: { selectedRefs, estimatedTokens, remainingRefs, remainingTokens }
  unresolvedRequests: string[]
  evidenceRefs: string[]
  correlationId: string
  causationId: string
  interruptionRef?: string
  resumeContract: { requiredRefs: string[], resumeAt: context_curator_output }
}

HandoffReadinessResponse {
  status: ready | needs_context | blocked
  capsuleRef: string
  capsuleDigest: string
  acceptedRefs: string[]
  staleRefs: string[]
  evidenceRefs: string[]
  correlationId: string
  causationId: string
  interruptionRef?: string
  resumeContract: { requiredRefs: string[], resumeAt: generator_activation }
}

ValidationRequestResponse {
  status: ready | needs_context | blocked
  outputRef: string
  sourceRevision: string
  fileDigests: Record<string, string>
  checks: { checkRef: string, status: passed | failed | not_run }[]
  rejectedApproaches: string[]
  unresolvedFailures: string[]
  claimRefs: string[]
  evidenceRefs: string[]
  correlationId: string
  causationId: string
  interruptionRef?: string
  resumeContract: { requiredRefs: string[], resumeAt: validator_activation }
}

CorrectionResponse {
  status: narrowed | blocked
  failureIds: string[]
  correctionScope: string[]
  invalidatedChecks: string[]
  resumeRefs: string[]
  evidenceRefs: string[]
  correctionNumber: 1
  correlationId: string
  causationId: string
  interruptionRef: string
  resumeContract: { requiredRefs: string[], resumeAt: generator }
}

AcceptedValidationResponse {
  status: accepted
  outputRef: string
  sourceRevision: string
  fileDigests: Record<string, string>
  validationRefs: string[]
  evidenceRefs: string[]
  openDefects: []
  claimRefs: string[]
  correlationId: string
  causationId: string
  interruptionRef?: string
  resumeContract: { requiredRefs: string[], resumeAt: integration_claim_transfer }
}

ContextRequestResponse {
  status: supplied | denied | blocked
  requestedRefs: string[]
  suppliedRefs: string[]
  deniedRefs: string[]
  reason: string
  freshnessNeed: current | immutable_revision
  interruptionRef: string
  resumeContract: { requiredRefs: string[], resumeAt: string }
  evidenceRefs: string[]
  correlationId: string
  causationId: string
}

DeliveryResponse {
  status: delivered | blocked
  acceptedRefs: string[]
  rejectedRefs: string[]
  deferredRefs: string[]
  provenanceRefs: string[]
  claimEvents: string[]
  validationRefs: string[]
  fileDigests: Record<string, string>
  commitRef?: string
  deliveryRef?: string
  residualRisks: string[]
  nextGate: string
  correlationId: string
  causationId: string
  interruptionRef?: string
  resumeContract: { requiredRefs: string[], resumeAt: delivery_checkpoint }
}
```

## A2A Edge And Interruption Contract

Every response carries `resumeContract`. A ready, accepted, supplied, or
delivered response uses an empty `requiredRefs` array and names the next causal
checkpoint. An interrupted response includes `interruptionRef` and the exact
fresh refs required to retry that same checkpoint. `blocked` cannot resume
without a new causal event; a stale accepted response is discarded rather than
patched in place.

| Edge key                | Source -> target                  | Method                    | Response                     | Budget and interrupt trigger                                   | Required resume material -> point                                            | Stop condition                                                        |
| ----------------------- | --------------------------------- | ------------------------- | ---------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `curate`                | orchestrator -> curator           | `orchestrator_delegation` | `ContextCapsuleResponse`     | curator budget; stale source/projection or budget overflow     | fresh source/projection/budget refs -> `context_curator_output`              | anything except `ready`                                               |
| `curator-generator`     | curator -> generator              | `direct_handoff`          | `HandoffReadinessResponse`   | zero discovery; stale capsule/digest or rejected accepted refs | fresh capsule/digest/accepted refs -> `generator_activation`                 | stale digest, rejected ref, or non-ready status                       |
| `generator-validator`   | generator -> validator            | `direct_handoff`          | `ValidationRequestResponse`  | one initial plus one correction; missing output/check evidence | immutable output/file/check/claim refs -> `validator_activation`             | missing digest/evidence, open failure, scope/claim mismatch           |
| `validator-correction`  | validator -> generator            | `evaluator_feedback`      | `CorrectionResponse`         | correction exactly 1; rejected criterion or invalidated check  | failure ids/scope/invalidated checks -> `generator`                          | second correction, widened path, or unsupported invalidation          |
| `validator-integration` | validator -> integration owner    | `direct_handoff`          | `AcceptedValidationResponse` | zero discovery; digest, claim, or defect drift                 | accepted verdict/digests/complete claim refs -> `integration_claim_transfer` | non-accepted verdict, open defect, stale digest, partial claim bundle |
| `context-request`       | assignment -> curator/coordinator | `context_request`         | `ContextRequestResponse`     | one request in remaining budget; missing/denied/stale ref      | supplied refs plus freshness -> named interrupted checkpoint                 | budget overflow, denied required ref, or silent widening              |
| `delivery`              | integration owner -> phase output | `final_synthesis`         | `DeliveryResponse`           | zero discovery/edits; stage/check/release/digest/commit drift  | accepted digest/check/claim/commit refs -> `delivery_checkpoint`             | failed check, missing release, stage pollution, or digest drift       |

Every work order prefixes these edge keys with its slice instance id. Message
delivery, worker completion, handoff publication, target acceptance,
validation acceptance, claim transfer, integration, commit, delivery, and
completion remain separate events and imply none of the others.

## Handoff And Ownership State Machine

Required handoffs are curator→generator, generator→validator, optional single
validator correction→generator, accepted validator→integration owner, and
integration owner→delivery. Every handoff freezes source/target assignment,
profile and candidate revisions, capsule/output/resource digests, claim set,
validation state, unresolved failures, next action, correlation/causation, and
stop state.

The ownership sequence is exact:

```text
zero-overlap audit
  -> atomic generator write-claim acquisition
  -> candidate publication
  -> independent validation acceptance
  -> target handoff acceptance
  -> atomic release/transfer of the complete generator bundle
  -> atomic integration-only claim acquisition against accepted digests
  -> explicit staging of accepted paths
  -> commit intent
  -> commit finalization
  -> delivery checkpoint
  -> atomic release of the complete integration bundle
```

Partial acquisition, partial transfer, expired lease reuse, unaccepted handoff,
or content modification by the integration owner stops the slice. Peer output
is read-only until its target accepts the handoff and the canonical claim
transaction completes.

## Delivery Adapter Contract

The nested leaf uses `loop-adapter:generator-validator:v1`.

- contributions: `implementation_candidate`, `validation_verdict`, and optional
  `correction`;
- aggregation: one generator revision joins one independent verdict by
  revision and exact file digests;
- decision authority: validator for acceptance, orchestrator only for recording
  the accepted decision;
- commit authority: none;
- partial completion: candidate or narrowed verdict is recorded but cannot
  contribute success upward;
- recovery: resume at the single invalid generator revision with fresh digests;
- metrics: correction count, review depth, verdict, validation duration,
  rejected-approach count, and digest mismatch count.

The root uses `loop-adapter:pipeline:v1`.

- ordered contributions: `context_capsule`, `implementation_candidate`,
  `validation_verdict`, `handoff_acceptance`, `claim_transfer`,
  `integration_commit`, `delivery_checkpoint`, and `claim_release`;
- aggregation: each stage requires the immediately preceding accepted causal
  ref and the same profile/candidate/source digest chain;
- decision authority: the named stage owner; no coordinator self-approval;
- commit authority: named integration owner only, after accepted validation and
  complete claim transfer;
- commit policy: `automatic_after_validation` for exactly the accepted paths;
- partial completion: retained as evidence but never relabeled delivered or
  complete;
- recovery: restart at the earliest invalid stage and invalidate all later
  digests/acceptances; stale evidence is not reused;
- metrics: stage latency, handoff latency, validation status, review depth,
  claim state, projection lag, checkpoint retry, delivery status, and release
  status.

## Session, Checkpoint, Backpressure, And Provenance

Resume the selected open work session only after E4 acceptance. Create a new
opaque session if it is closed/superseded or if the canonical SQLite event
offset and generated projection revision cannot reconcile. SQLite is canonical;
JSON projections are rebuilt, never hand-edited.

Required checkpoints are E4, session resume, capsule/profile freshness,
toolchain/capability, base and worktree digest, zero-overlap claim audit,
atomic acquisition, candidate publication, validation or correction, target
handoff acceptance, atomic transfer, pre-commit stage/digest/checks, commit,
delivery, release, and final projection reconciliation.

Capacity is at most two active assignments, never two writers, one unreviewed
candidate, one pending human decision, and one correction. Pause on pending
context/approval, stale capsule/profile/digest/heartbeat, claim conflict,
projection lag, hard budget, stage pollution, or repeated failure fingerprint.
Resume only after queue drain, fresh causal refs, review depth zero, no pending
human decision, and zero conflicting claims.

Provenance records execution surface, profile/digest, composition/bindings,
assignments, task/dispatch capability, session/event offsets, time,
correlation/causation, contexts, claims, file/output materialization, handoff
publication and acceptance, validation, transfer, stage/commit, delivery,
release, retry/degradation, review depth, age, pending-human count, and
projection lag. A rejected lifecycle message remains degradation evidence and
never becomes authority.

## Tool, Retry, And Commit Policy

Before dispatch: repository-compatible Node/npm, clean immutable base, ready
Orca runtime, pre-started worker at `tui-idle`, accepted dispatch input, and a
capability-valid heartbeat/check. Retry one fresh terminal once after a startup
or capability failure. Independent validation forbids a coordinator-only
implementation fallback.

One bounded correction is permitted. Rerun the invalidated focused check, then
the complete focused suite and typecheck. The integration owner runs the full
accepted ladder once against frozen digests. Repeated failure, second
correction, scope expansion, or content-edit requirement stops the slice.

Every accepted slice produces an implementation commit, a separate
source-controlled delivery commit when delivery documentation changes, claim
release, canonical reconciliation, and a user-facing summary. A commit is not
completion; completion additionally requires delivery, release, and projection
checkpoints.

## Compact Document Contract

This profile is the canonical source for the shared operational fields above.
Referencing documents use these default advisory budgets:

| Document           | Default budget | Required content                                              |
| ------------------ | -------------- | ------------------------------------------------------------- |
| slice work order   | 250 lines      | domain delta, exact paths/ids, overrides, validation, stops   |
| readiness decision | 150 lines      | revision, profile digest, evidence matrix, verdict, next gate |
| delivery report    | 150 lines      | commits, digests, checks, claim/release, residual risk        |

Exceeding a budget is a `shared_profile_extraction` or explicit exception
signal, not permission to repeat this profile. Work orders must not restate the
A2A schemas, role defaults, delivery aggregation, ownership state machine, or
provenance inventory. Readiness validates the profile ref/digest plus slice
delta. Runtime IDs, message bodies, event timelines, heartbeats, and live claim
state remain in `.collab/memory`; source-controlled documents retain only the
stable refs required for audit and delivery.
