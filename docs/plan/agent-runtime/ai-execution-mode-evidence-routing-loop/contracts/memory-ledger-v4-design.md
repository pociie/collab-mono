# Memory Ledger V4 Design Contract

## Status And Scope

- Document role: `reusable_design_contract`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Active work order:
  [Phase 0R Reconciliation](../work-orders/phase-0r-reconciliation.md)
- Design version: `collab-memory-ledger-v4-design-2`
- Current canonical schema: `3`
- Target canonical schema: `4`
- Runtime effect: `report_only`
- Schema effect: `none`
- Activation effect: `none`
- Design owner: `persistence-builder` responsibility, executed by the Phase 0R
  integration coordinator
- Independent E4: accepted by Orca Task `task_1431e27a8368`, Dispatch
  `ctx_1362e6dd34ef`, message `msg_819ad55bf8f3`
- Integration acceptance: pending the scoped Phase 0R contract-package commit

This contract freezes the first migration-ready design for managed runtime
documents and atomic execution facts under `.collab/memory`. It does not
authorize schema migration, a new session root, Gateway persistence, routing
activation, or direct projection writes.

## Non-Negotiable Invariants

1. `<workspace>/.collab/memory/session.db` is the only canonical runtime
   session store. JSON and Markdown files below the same root are replaceable
   projections.
2. Domain and application code own provider-neutral facts, invariants, ports,
   and outcomes. SQLite, filesystem paths, hashing implementations, and
   projection mechanics remain adapter/composition responsibilities.
3. A mode, prompt candidate, model, provider, worker label, projection, or
   source-controlled document never grants authority.
4. Every mutation uses an explicit session, slice, owner binding, principal,
   expected session revision, and idempotency identity. `runId` and
   `assignmentId` are additionally mandatory for run- or assignment-owned
   documents and worker output, and prohibited when the declared document role
   has no run/assignment owner. Missing or contradictory identity fails before
   a transaction starts.
5. Canonical writes never degrade to a no-op. Initialization, migration,
   append, conflict, busy, redaction, and projection failures are visible typed
   outcomes.
6. Projection failure cannot roll back an already committed canonical fact and
   cannot be reported as a fully successful projection. It marks the affected
   cursor stale and schedules or requires a rebuild.
7. Credentials, secret values, private reasoning, raw tool output, replayable
   authority, and unredacted personal data are never general document or
   evidence content.
8. Schema 3 remains readable until migration acceptance. A store newer than the
   maximum supported schema fails closed and is never modified.

## Canonical V4 Record Model

V4 extends the existing session, composition, binding, assignment, claim,
decision, event, trace, manifest, message, and run facts. It does not rename or
reinterpret them.

| Record                        | Identity and immutable fields                                                                                                                                                        | Mutable/convergent fields                                           | Purpose                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `runtime_schema_state`        | singleton id, version, migration id, applied digest                                                                                                                                  | migration status and failure code during an owned migration         | exactly one current schema fact; replaces multi-row version ambiguity              |
| `managed_document`            | `(session_id, document_id)`, slice, role, media type, owner binding, output contract, classification, durability                                                                     | status, current revision id, accepted revision id, projection state | stable logical identity and lifecycle head                                         |
| `managed_document_revision`   | revision id, document identity, ordinal, content mode, optional payload id/source ref, SHA-256 digest, source/evidence refs, correlation, causation, author assignment, created time | none                                                                | immutable content identity or external-source revision                             |
| `managed_document_payload`    | payload id, revision id, retained safe-byte digest, encryption/encoding metadata, created time                                                                                       | expiry state and expired time through an authorized retention event | retention-scoped bytes separated from immutable revision identity                  |
| `managed_document_link`       | link id, from revision, relation, target kind/id, created time                                                                                                                       | none                                                                | inputs, validation, evidence, supersession, handoff, delivery, and promotion edges |
| `managed_document_validation` | validation id, revision id, validator binding/assignment, contract/check refs, outcome, findings digest, created time                                                                | none                                                                | independent validation fact                                                        |
| `managed_document_acceptance` | acceptance id, revision id, authority binding, decision outcome, rationale, validation refs, created time                                                                            | none                                                                | acceptance separated from validation and worker completion                         |
| `source_promotion`            | promotion id, accepted revision, target path, expected digest, integration-owner binding, commit policy                                                                              | materialized digest, commit ref, reconciliation outcome             | explicit runtime-to-source-control promotion                                       |
| `projection_cursor`           | projection name and session id                                                                                                                                                       | canonical event offset, generation, state, last error, updated time | rebuild and stale/orphan visibility                                                |
| `operation_receipt`           | operation/idempotency id, session, operation kind, request digest                                                                                                                    | final typed outcome and committed revision/event refs               | retry convergence and visible persistence results                                  |
| `composition_revision`        | session-scoped revision id, composition logical id, source digest, full resolved snapshot, created time                                                                              | none                                                                | immutable replacement for schema-3 composition upserts                             |
| `binding_revision`            | session-scoped revision id, binding logical id, composition revision, authority/output contracts, created time                                                                       | none                                                                | immutable replacement for globally keyed binding upserts                           |
| `assignment_revision`         | session-scoped revision id, assignment logical id, binding revision, worker/output/scope snapshot, created time                                                                      | none                                                                | immutable assignment history instead of status overwrite                           |
| `ownership_claim_event`       | event id, session, claim logical id, assignment revision, scope, transition, created time                                                                                            | none                                                                | append-only claim acquire/release/transfer/conflict history                        |

All foreign keys are declared and enabled. IDs are opaque values; they do not
contain credentials or absolute projection paths. Document, composition,
binding, assignment, and claim logical ids are unique only with their explicit
session identity; immutable revision/event ids are globally collision-resistant
and checked against that parent session. Schema-3 tables with global primary
keys and `ON CONFLICT ... DO UPDATE` remain compatibility inputs only. V4
transactions never use those mutable rows as accepted execution history.

### Document lifecycle

```text
declared -> materialized -> validated -> accepted -> promoted
                            |            |          -> archived
                            |            -> superseded
                            -> rejected
```

The state machine rejects skipped transitions. A later immutable revision can
supersede an earlier revision, but never overwrites its bytes, digest, links,
validation, acceptance, or promotion history. `current_revision_id` may move
only to the next ordinal through compare-and-swap on the session and document
revision. `accepted_revision_id` moves only through an accepted authority
decision linked to successful required validation.

### Content modes and immutable-retention boundary

- `inline_value_safe`: canonical UTF-8 Markdown or canonical JSON retained in a
  separately identified payload row after the application allowlist and
  redaction policy pass.
- `source_ref`: a URI-like opaque ref plus digest and media metadata; raw tool
  or provider output is not copied into the ledger.
- `metadata_only`: lifecycle and evidence links without content.

Canonical JSON uses stable key ordering and normalized UTF-8 before hashing.
Markdown is hashed as normalized UTF-8 bytes after value-safety filtering. The
revision digest always describes the accepted safe representation, not rejected
raw input. The immutable revision records only that digest and the payload
identity; retained bytes live in `managed_document_payload`. Expiry is an
append-only retention event that makes the payload unreadable and may remove or
cryptographically erase only those retained bytes. It never mutates or deletes
the revision row, its digest, links, validation, acceptance, or the audit fact
that expiry occurred.

## Current V3 Gap Inventory

The migration implementation must start by removing these current behaviors
from canonical operation paths; the design is not permission to work around
them:

- `createSqliteSessionStore` executes the entire inline schema string before it
  can inspect version rows, so it can write schema-3 DDL into an unsupported or
  newer store;
- composition, binding, assignment, claim, and status methods use mutable
  upserts/updates and several globally keyed ids, so they cannot prove immutable
  session-scoped execution history;
- initialization can return a no-op store and projection operations swallow
  failures;
- `RunSessionPersistenceService` launches unawaited writes and catches every
  failure without an observable receipt;
- `LocalSessionPersistenceResolverService` reads `index.json` directly to pick
  a resumable session, making a replaceable projection an execution input.

V4 ports and adapters must not be wired into Gateway until all five behaviors
are replaced by typed Agent Runtime health/read operations and observable write
receipts. The pure-domain Phase 1A slice may proceed because it touches none of
these paths; no persistence or Gateway slice may use that exception.

## Application Port Contract

The Agent Runtime application layer owns separate ports rather than extending
the recall API with storage-specific methods.

| Port                           | Required operations                                                                                               | Required outcome                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `RuntimeSessionLedgerPort`     | initialize/inspect schema; create or resume session; update session refs; commit accepted pre-dispatch checkpoint | `committed`, `idempotent_replay`, `revision_conflict`, `busy`, `rejected`, `failed`                   |
| `ManagedDocumentPort`          | declare document; append immutable revision; add link; validate; accept/reject; supersede; record promotion       | typed receipt containing operation id, session revision, document/revision refs, and projection state |
| `RuntimeEvidencePort`          | append classified evidence metadata and links; verify/expire; query accepted coverage                             | never returns unsafe content through the value-safe read surface                                      |
| `RuntimeSessionProjectionPort` | inspect cursor; rebuild selected session/projection; report stale/orphan files                                    | canonical cursor and rebuild receipt; never imports file state                                        |
| `RuntimeLedgerHealthPort`      | report schema support, canonical write readiness, migration/rebuild state, busy/degraded/failure reason           | explicit readiness used by pre-route resolution                                                       |

The current `SessionRecallPort` remains a compatibility collaboration for
messages, recall, traces, and existing schema-3 session materialization. It may
delegate to the new ports in composition after parity, but it is not the target
document/evidence contract.

Every mutating command contains:

- `operationId`, `requestDigest`, `sessionId`, `expectedSessionRevision`;
- `sliceRef`; `runId` and `assignmentId` exactly when required by the declared
  document role, owner binding, or output contract;
- `principalRef`, authority/decision refs, and the relevant binding/output
  contract refs;
- safe payload plus classification, durability, and retention policy;
- correlation and causation refs.

An identical `operationId` and request digest returns the original durable
receipt when the operation reached a canonical transaction. Reusing the id
with a different digest is a hard conflict. Failures before a transaction can
inspect or insert the operation identity, including bounded-busy exhaustion,
return a retryable transport/initialization result and are not receipts.
Rejected commands, revision conflicts, and committed success are durable
terminal receipts only after their operation identity and outcome commit.
Adapter interruption with an unknown commit outcome returns `outcome_unknown`
and requires lookup by operation identity before retry. Ports never return
success without a committed fact or a proven idempotent replay.

## Atomic Transaction Boundaries

### Accepted pre-dispatch checkpoint

One `BEGIN IMMEDIATE` transaction records, validates, and commits:

1. expected session revision and active-slice identity;
2. candidate and effective envelope refs plus owner decisions;
3. resolved composition, bindings, assignments, and non-overlapping claims;
4. evidence requirements, human gates, requested/allowed effects, and degraded
   or unresolved outcomes;
5. the pre-dispatch checkpoint event and operation receipt;
6. session revision increment and canonical projection cursor invalidation.

Dispatch occurs only after the committed receipt is returned. Projection
generation happens after commit and is never a dispatch prerequisite unless a
selected execution surface explicitly requires a fresh value-safe read model.

### Document revision

One transaction validates the output contract, expected revisions,
classification, content mode, digest, and idempotency key; inserts the immutable
revision and links; advances the document/session heads; appends a session
event; writes the receipt; and marks the document/session projection cursors
stale. Validation, acceptance, and promotion are separate transactions because
they have different authorities.

### Failure semantics

Constraint, authority, redaction, unknown-id, and stale-revision failures roll
back the whole transaction. `SQLITE_BUSY` uses a bounded adapter retry and then
returns retryable `busy` with no claim that a receipt was persisted; it is never
hidden as a no-op. Before retry, operation-status lookup returns an existing
durable receipt or proves the operation absent. A process interruption before
operation identity insertion likewise produces no receipt and is retryable. An
interruption after that point returns `outcome_unknown` when the adapter cannot
prove commit state; lookup by operation identity then converges to the durable
receipt or proves the operation absent before retry.

## Bootstrap, Inspection, And Migration From Schema 3

Bootstrap and migration are adapter-owned, ordered, and tested against empty,
virgin, populated, damaged, and newer-schema fixtures. A read-only inspector
opens the file before `CHAT_SESSION_SCHEMA` or any other bootstrap DDL is
evaluated. It reads `sqlite_master`, `PRAGMA user_version`, and, only when
present, the version tables in a query-only connection. The inspector returns
exactly one of `virgin_database`, `supported_schema_3`, `supported_schema_4`,
`empty_or_missing_version`, `contradictory_version`, `unsupported_newer`, or
`inspection_failed`; the last four outcomes fail closed without writes.

A virgin file has no application tables and no schema/version marker. Only that
outcome may enter the adapter-owned v4 bootstrap transaction. It creates the
complete v4 shape and initial schema state atomically; it never runs schema-3
DDL first. A supported schema-4 store opens without migration. A supported
schema-3 store opens with foreign keys enabled, a bounded busy timeout, and an
exclusive migration lease, then performs the ordered migration below.

1. Recheck under the migration lease that every `runtime_schema_version` row
   and table fingerprint still match the inspected supported schema-3 shape;
   reject drift without writing any v4 fact.
2. Begin one immediate transaction and create `runtime_schema_state` plus all
   v4 tables, indexes, constraints, and migration checkpoint facts.
3. Backfill the current `work_session.plan_ref`, `readiness_ref`, and
   `active_slice_ref` when present. For absent fields, recover only refs carried
   by accepted schema-3 manifests/events/decisions; otherwise preserve an
   explicit unresolved link instead of inventing a value.
4. Backfill immutable session-scoped composition, binding, assignment, and
   claim revisions from the latest schema-3 snapshot plus ordered event/trace
   history. A reused global child id in different sessions is namespaced by its
   source session and linked to the original id. Collision, dangling-parent,
   ambiguous-owner, and impossible-status-history cases become explicit
   unresolved migration findings and block acceptance instead of being silently
   deduplicated.
5. Map the ten Phase 0R logical document ids from supported schema-3 run, trace,
   manifest, decision, event, and metric carriers. Existing free-form values are
   reclassified through the v4 value-safety policy. Unsafe or unverifiable
   content becomes `metadata_only` with its original recorded digest and a
   redaction or quarantine finding; raw legacy bytes are never copied to a v4
   payload or FTS.
6. Preserve original ids, timestamps, correlation/causation, source refs, and
   recorded digests. Generate a new digest only for a newly materialized safe
   canonical representation and record its derivation.
7. Verify counts, foreign keys, ordinal uniqueness, idempotency identities,
   required document roles, child-history continuity, collision/dangling
   findings, and recomputed digests.
8. Replace ambiguous version rows with exactly one accepted schema-state fact,
   append a migration receipt/event, and commit.
9. Rebuild projections from canonical v4 facts into a staging generation,
   verify the projection manifest/digests, publish it, and mark cursors fresh.

Failpoints before and after every numbered database stage must prove complete
rollback or an idempotently resumable committed state. Projection failure after
database commit leaves schema 4 canonical and the cursor visibly stale; opening
the store must request/resume rebuild rather than rerun the migration.

The migration never deletes the schema-3 fact tables in its first accepted
release. They become read-only compatibility evidence until a later separately
gated compaction proves no consumers depend on them. A rollback-capable release
is a v4-aware binary that disables v4 writers and can emit schema-3-compatible
read models from preserved facts. An old schema-3 binary is never a supported
rollback target because the pre-inspection defect could modify a v4 database.

## Projection Rebuild And Orphan Handling

The projection adapter derives one manifest from a canonical read transaction:
session revision, last event offset, document/revision ids, relative projection
paths, content digests, and generation id. It writes only under
`.collab/memory/sessions/<encoded-session-id>/generations/<generation-id>/` and
rejects decoded path separators, traversal, absolute paths, collisions, and
symlink escapes.

Rebuild writes a sibling staging generation, `fsync`s and verifies every
expected file and digest, and closes its immutable manifest. It then atomically
replaces the single session-local `current-generation.json` pointer containing
generation id, manifest digest, session revision, and event offset. Only after
pointer publication does a canonical transaction compare-and-swap
`projection_cursor` to that exact generation and mark it fresh. Readers require
pointer/cursor equality; disagreement is `stale` and triggers canonical rebuild.
A crash therefore exposes either the old complete generation or a stale
unpublished generation, never a mixed session view.

Schema-3-compatible `current.json`, `events.jsonl`, and root indexes may be
emitted as replaceable mirrors after generation publication. They are never
read to choose or resume a canonical session and never satisfy readiness,
dispatch, acceptance, or completion. Projector rollback never republishes an
older data generation as fresh because that would conceal newer canonical
facts. It disables the faulty projector, leaves the last verified generation
explicitly stale/read-only for diagnosis, and uses a v4-aware prior projector
to build a new generation from the current canonical revision before atomically
publishing it. Garbage collection removes only unreferenced generations after
a retention window and an orphan-review receipt.

Files absent from the canonical manifest are reported as orphans. The adapter
does not import or silently delete them. An explicit cleanup operation may move
known generated orphans to a quarantine below the same memory root after
recording a receipt. Unknown files and symlink targets fail cleanup for human
review.

Rollback disables v4 writers and routing activation while retaining the v4
canonical store. It can rebuild schema-3-compatible projections/read models
from preserved facts, but it never performs a destructive schema downgrade.

## Classification, Redaction, And Retention

| Classification | Inline content                                          | Projection/read access                                   | Minimum handling                               |
| -------------- | ------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------- |
| `public`       | allowed after validation                                | value-safe public read model when separately exposed     | digest and source provenance                   |
| `internal`     | allowed after validation                                | authenticated session owner/approved collaborators       | workspace/session isolation and expiry         |
| `restricted`   | metadata or encrypted/reference-only by approved policy | explicit scoped reader; excluded from general recall/FTS | redaction proof, short retention, access audit |
| `secret`       | prohibited                                              | none                                                     | reject and emit metadata-only failure evidence |

Allowlisted structured payloads include opaque ids, enum values, counts,
digests, relative source paths, validation codes, bounded summaries, and
timestamps. Free-form content passes explicit secret/PII/private-reasoning/raw
tool-output filters and size limits. FTS indexes only separately approved
value-safe excerpts. Rejected input is not echoed into errors, traces, events,
receipts, or projections.

Retention and expiry never erase acceptance provenance. Content may be replaced
by a tombstone containing the original digest, classification, expiry decision,
and evidence links through a separately authorized lifecycle operation.

## Concurrency And Recovery

- SQLite uses WAL where supported, `foreign_keys=ON`, a bounded busy timeout,
  and explicit immediate write transactions.
- Optimistic concurrency compares `expectedSessionRevision`; document writes
  also compare the expected document ordinal/head.
- Unique operation ids, revision ids, document ordinals, event ids, and
  promotion target/accepted-revision pairs make retries convergent.
- Two connections racing the same operation converge to one receipt. Two
  different operations at the same expected revision yield one commit and one
  `revision_conflict` after bounded busy handling.
- A migration lease is scoped to the database identity and expires only through
  a provable owner/heartbeat policy; process death recovery inspects canonical
  checkpoints before takeover.
- Session close, claim release, worker completion, document acceptance,
  promotion, Git commit, and projection freshness remain separate facts.

## Adapter And Composition Failure Policy

The SQLite loader can return only `ready`, `virgin_database`,
`empty_or_missing_version`, `contradictory_version`, `unsupported_runtime`,
`unsupported_schema`, `migration_required`, `migration_failed`, or
`canonical_store_failed`. Production composition does not substitute the
current no-op store for any canonical session/document operation.

Recall-only compatibility may use a named in-memory degraded adapter when the
caller explicitly accepts degraded recall and no canonical mutation is
requested. Its result contains `durability: none` and cannot satisfy a work
session, evidence, document, readiness, dispatch, completion, or delivery
contract.

Projection operations return `fresh`, `stale`, `rebuild_required`,
`rebuild_failed`, or `orphan_review_required`. The store health/readiness view
surfaces these states to pre-route resolution and observation.

Gateway session resolution uses an Agent Runtime value-safe read port backed by
the canonical SQLite ledger. `LocalSessionPersistenceResolverService` must not
read `index.json` or another projection to select a resumable session. Every
`RunSessionPersistenceService` write returns or publishes a typed operation
receipt; detached promises and blanket `catch`/`ignore` paths are prohibited for
canonical writes. Gateway wiring remains disabled until tests prove canonical
resolution, observable initialization/write/projection failures,
operation-status lookup after `outcome_unknown`, and no
projection-to-control-flow path.

## Required Verification Before Migration Code

Independent E4 review must evaluate this contract against the Phase 0R exit
criteria and current code, and produce an accepted/narrowed/rejected decision.
Implementation remains disabled unless every item below has an owned test
contract:

- virgin v4 bootstrap and populated schema-3 exact one-way migration;
- pre-DDL unsupported-newer/empty/contradictory version rejection;
- failpoint rollback/resume at every migration and transaction stage;
- immutable revision and state-machine transition tests;
- durable/retryable/unknown receipt, idempotent replay, and id-conflict tests;
- expected-revision and two-connection concurrency tests;
- foreign-key, cross-session legacy-id collision, dangling-row, path traversal,
  symlink, and orphan handling tests;
- legacy and new value-safe allowlist, redaction, secret rejection, quarantine,
  FTS exclusion, payload expiry, and immutable-revision tests;
- atomic projection pointer, stale/rebuild/generation/digest reconciliation,
  rollback selection, and generation-GC tests;
- canonical success with projection failure and visible recovery tests;
- runtime-without-SQLite and initialization failure tests proving no no-op
  success;
- canonical Gateway resume, observable write failure, no detached write, and no
  projection-to-control-flow tests;
- v3 compatibility read and v4-aware activation-off rollback tests.

## Implementation Slices And Stop Conditions

This design does not make schema migration the next implementation slice. The
first source-writing slice selected by Phase 0R must remain pure Agent Runtime
domain/application vocabulary and policy ports. A later persistence slice may
implement v4 only after domain types, port outcomes, migration fixtures, and an
independent storage validator binding are accepted.

Stop or return to readiness review if implementation would:

- change schema 3 during Phase 0R or the first pure-domain slice;
- make projections canonical or introduce another session root;
- retain the no-op fallback for canonical operations;
- expose raw document/evidence content through public or recall surfaces;
- combine validation, acceptance, promotion, commit, or completion authority;
- activate Gateway routing, binding seeds, continuation, or cancellation;
- require a public package-shape change without a separately accepted E4 gate.
