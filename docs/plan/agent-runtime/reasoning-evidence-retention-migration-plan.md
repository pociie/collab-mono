# Reasoning Evidence Retention Migration Plan

## Purpose And Status

- Document role: specialized behavior-preserving migration plan for the
  accepted Issue 42 evidence-retention recovery loop.
- Status: `generated_pending_independent_validation`.
- Accepted base: `c63e9d4010748f5af848c1a7e28f3d8eafc29f02`.
- Contract Acceptance Gate: `gate_ff4e37039916`.
- Gate resolution: `policy_refs_only_activation_off`, authorized by
  `msg_8465f962d083`.
- Current active slice: nine-file dormant contract/schema/checker generation.
- Runtime, provider capture, database mutation, public API, and activation
  effect: `none`.

This plan supersedes a blanket prohibition on private-content persistence
without rewriting historical evidence. It provides a repeatable path to retain
only provider-exposed or explicitly authored content in a managed encrypted
boundary while keeping canonical metadata, lifecycle records, Gateway output,
and public projections ref-only.

The plan is not implementation or acceptance authority. The current generator
may create and validate only the nine new files named below. An independent
contract/schema validator follows; later source, migration, database, and
activation phases require new assignments and gates.

## Source Documents And Skills

- [accepted six-mode recovery work order](./ai-execution-mode-evidence-routing-loop/work-orders/six-mode-evidence-retention-recovery-operating-plan.md)
- [reasoning evidence retention contract](../../../artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md)
- [reasoning evidence operation package](../../../artifacts/agent-loop/operation/reasoning-evidence-retention/reasoning-evidence-retention-governance-structure.md)
- [runtime evidence policy catalog](../../../artifacts/loop-architecture/package/runtime-evidence-policy-catalog.json)
- [project structure](../../architecture/project-structure.md)
- [module operating model](../../architecture/module-operating-model.md)
- [agent workflow](../../operations/agent-workflow.md)
- loop-plan-generation and loop-operation skills
- domain-collaboration-refactor and hexagonal-project-structure guidance

## Module Role

Agent Runtime owns the domain capability to classify, retain, authorize,
expire, hold, delete, and audit reasoning evidence. It owns the invariants that
distinguish provider exposure, explicit authorship, content availability,
retention state, legal hold, and deletion state.

External capabilities are:

1. classify an evidence observation without reconstructing hidden reasoning;
2. capture authorized provider-exposed or explicitly authored content;
3. publish immutable ref-only metadata;
4. authorize metadata reads separately from content decrypts;
5. apply retention, legal hold, deletion, and key-destruction decisions;
6. audit every access and lifecycle decision without content;
7. project safe evidence refs into lifecycle and six-mode observations;
8. quarantine legacy material whose provenance cannot be proved.

## Non-Responsibilities

Agent Runtime does not own provider hidden reasoning, provider disclosure
policy, organization legal policy, KMS/keychain custody, production retention
duration, legal-hold authority, deletion approval, database operation approval,
Gateway transport behavior, session-handoff ownership, or activation.

Chat Gateway may normalize an inbound request and consume explicit Agent
Runtime inbound/composition contracts. It must not decide content kinds,
reconstruct provider reasoning, decrypt content, select retention, or emit
content into logs, sockets, reports, errors, metrics, or FTS.

## Accepted Contract Boundary

The exact `contentKind` vocabulary is:

```text
free_form_reason
natural_language_rationale
provider_reasoning_summary
provider_exposed_reasoning_trace
raw_prompt
model_decision_narrative
lifecycle_narrative
```

General availability is exactly:

```text
captured
redacted
not_exposed_by_provider
withheld_by_provider
capture_not_supported
unavailable
```

Hidden-reasoning availability is exactly:

```text
not_exposed_by_provider
withheld_by_provider
capture_not_supported
unavailable
```

It is metadata only and never carries a content ref, digest, length, media type,
or excerpt. Hidden provider reasoning is never requested, inferred,
reconstructed, summarized into a captured kind, or renamed as a trace.

Classification reuses the exact catalog values:

```text
public
workspace_internal
restricted
secret_prohibited
```

`secret_prohibited` never permits stored plaintext or ciphertext. Captured
sensitive content is normally `restricted`; a narrower classification requires
a separately supplied policy.

## Contract Placement And Ownership

Future product source follows this hexagonal boundary; this slice writes none
of it.

| Concept                                                                                        | Future owner                                                                     | Rule                                                                                    |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| evidence, availability, exposure attestation, retention, hold, deletion values and transitions | `apps/components/core-domain/agent-runtime/domain/reasoning-evidence-retention/` | pure TypeScript invariants; no SDK, storage, crypto, transport, or clock implementation |
| capture/read/hold/delete commands and results                                                  | `application/ports/inbound/`                                                     | stable use-case contracts exposed through an intentional inbound surface                |
| metadata ledger, sensitive-content store, key provider, authorizer, audit, clock               | `application/ports/outbound/`                                                    | adapter collaboration contracts split by capability                                     |
| use-case coordination                                                                          | `application/use-cases/`                                                         | thin orchestration; no reusable business judgment or concrete adapter construction      |
| provider normalization, SQLite/blob vault, crypto/keychain, audit, migration                   | `adapters/outbound/`                                                             | technology mechanics implementing application ports                                     |
| dormant wiring and runtime selection                                                           | `composition/`                                                                   | concrete implementation assembly; no new domain judgment                                |
| external immutable evidence views                                                              | `read-model` surface                                                             | refs/digests only; no mutable domain objects or sensitive bytes                         |

Cross-aggregate collaboration uses refs, snapshots, decisions, and domain
events. Aggregate roots own state transitions. Policies judge without mutation.
Factories only create or rehydrate roots. No neutral contract warehouse,
adapter export from the root facade, or deep import by Gateway is permitted.

## Current Nine-File Slice

The current generator owns exactly:

```text
docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md
artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md
artifacts/agent-loop/operation/reasoning-evidence-retention/reasoning-evidence-retention-governance-structure.md
artifacts/agent-loop/operation/reasoning-evidence-retention/schemas/reasoning-evidence-metadata.schema.json
artifacts/agent-loop/operation/reasoning-evidence-retention/schemas/sensitive-content-envelope.schema.json
artifacts/agent-loop/operation/reasoning-evidence-retention/schemas/reasoning-evidence-audit-event.schema.json
artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/check_reasoning_evidence.py
artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence.py
artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence_schemas.cjs
```

README, index, registry, hook, shared lifecycle, session-handoff, work-history,
source, Gateway, and database paths are read-only. A registry warning caused by
the no-registry-edit lane is reported for a later serial discoverability owner.

## Policy-Ref-Only Gate Selection

Schemas require opaque non-empty `accessPolicyRef`, `retentionPolicyRef`, and
either `processingBasisRef` or `consentRef`. The encrypted envelope requires
opaque `encryptionKeyRef` and `encryptionKeyVersionRef`. `digestKeyRef` is
required whenever canonical metadata publishes a keyed digest. Missing or
invalid refs fail closed with typed no-echo errors. A `contentRef` never grants
decrypt authority.

“Opaque” is machine-enforced, not a synonym for non-empty. Every ref must match
`^[a-z][a-z0-9-]{1,15}:v[1-9][0-9]?:[a-z][a-z0-9-]{1,31}:[0-9a-f]{32}$`.
Schemas, semantic checks, envelope/AAD bindings, audit facts, failures, and
projections share that grammar. Plaintext-shaped, path-shaped, and malformed
refs fail closed; unvalidated caller refs are never echoed or projected.

The following are deliberately deferred and must not be inferred: concrete ref
values, retention duration or expiry default, key provider/custodian,
legal-hold authority, deletion approver/authority, database identity, provider
capture, production algorithm allowlist, and activation flags.

## Migration Order

The order is invariant even when later work can be prepared in parallel:

1. Freeze retention writers and inventory plaintext prompt/instruction/FTS,
   reasoning-stream/socket, trace, document, lifecycle, and handoff carriers
   without copying content into reports.
2. Independently accept the provider-honest contract and schemas in report-only
   mode.
3. Settle Phase 2/3 acceptance, integration, overlap, and schema-version
   ownership. Use a later additive version—currently candidate v6—not in-flight
   v4/v5.
4. Add dormant domain/application contracts and content-store, key,
   authorization, audit, retention, hold, deletion, and exposure-attestation
   adapters.
5. Shadow-classify provider events. Never capture generic `reasoning_delta`.
6. Dual-write proven captured content to encrypted storage plus ledger refs;
   legacy reads remain authoritative and public activation remains off.
7. Backfill by proven source kind. Unproven generic reasoning or lifecycle
   prose becomes availability-only metadata or
   `migration_quarantine_required`, never captured content.
8. Verify cardinality, tenant-keyed digests, authenticated-encryption/AAD,
   decrypt authorization, audit, expiry, hold, deletion failpoints, ref-only
   projections, and idempotency.
9. Switch authorized reads only after accepted evidence; disable plaintext
   prompt/instruction writes, raw FTS indexing, generic reasoning accumulation,
   and whole-run socket emission.
10. After retention and legal-hold gates, tombstone legacy rows, rebuild safe
    FTS, destroy eligible keys, purge ciphertext, verify deletion, and only then
    retire compatibility carriers.

Historical records remain historical. The migration must not rewrite them to
fit a new kind or fabricate provider exposure/authorship provenance.

## Phase Plan

### Phase 1. Dormant contract and schema generation

Intent: materialize this nine-file package with no runtime effect.

Exit evidence: exact allowlist/diff, schema tests, semantic adversarial tests,
format/link/loop checks, immutable commit and file digests.

Owner boundary: generator writes; independent privacy/security/schema reviewer
accepts or returns corrections; integration owner may integrate accepted bytes
without content edits.

### Phase 2. Dormant Agent Runtime source

Intent: implement the domain and application collaboration plus encrypted
store behind activation-off composition.

Prerequisites: independent Phase 1 acceptance, exact accepted base/overlap gate,
formal Node 22/npm 10/npm@10.9.2 receipt, and a new source allowlist.

Validation: focused policy/store/migration tests, package typecheck/tests,
hexagonal import checks, then repository fitness when boundaries cross.

### Phase 3. Migration safety and shadow classification

Intent: add separately approved typed carriers, quarantine/backfill mechanics,
and provider/Gateway shadow comparison without changing authority.

Prerequisites: settled schema ownership and accepted source. No database
mutation. Legacy routing and reads remain authoritative.

### Phase 4. Canonical operation and reconciliation

Intent: run a zero-write dry run, then mutate only through accepted ports after
the Canonical DB Mutation Gate and named operator authorization.

Prerequisites include a verified backup/restore receipt, database and schema
digests, exact base/tree, ledger offsets/digest, projection digests, claim/fence
state, idempotency identity, dry-run digest and zero-write attestation, planned
typed appends, rollback rehearsal, toolchain fingerprint, and operator/validator
identities. Direct SQL and projection editing remain prohibited.

### Phase 5. Fresh E4 and staged activation

Intent: reconcile canonical/projected state, obtain fresh E4 `ACCEPTED`, and
activate only one named flag or mode edge per HITL decision.

The six modes remain exactly:

```text
communication
investigation
single_task
loop
orchestration
session_control
```

Primary reassessment remains adjacent from communication through
orchestration. `session_control` remains an explicit existing-session branch,
not rank promotion. Every activation step requires legacy fallback,
observation thresholds, rollback proof, capability/budget owners, public
compatibility evidence, and a distinct Activation Gate. Current activation is
`none`.

## Adversarial Validation Contract

Fake-only fixtures must prove:

- hidden payload and prohibited hidden content kinds are rejected;
- digest mismatch returns only `digest_mismatch` and safe refs;
- tenant/workspace/session/evidence/AAD mismatch returns only `decrypt_failed`;
- access and purpose denial are separate and default-deny;
- no failure, audit event, or projection echoes bytes, excerpts, paths, keys,
  provider output, or database locators;
- plaintext-shaped or malformed refs are rejected and cannot appear in typed
  failures or projections;
- active legal hold suspends expiry and fences tombstone, key destruction, and
  purge without granting read access or overriding purpose denial;
- deletion is monotonic and deleted content cannot be read;
- projections remain within the ref/digest-only allowlist;
- provider summaries and provider-exposed traces are never interchangeable;
- missing policy, basis, encryption-key, key-version, or digest-key refs fail
  closed.

Production evidence, credentials, provider payloads, databases, and projections
must never be used as fixtures.

## Execution Readiness Controls

### Explicit non-scope

The current slice does not include product source, package exports, README,
index, registry, hooks, shared lifecycle, session-handoff, work-history,
Gateway, provider capture, production key creation, database inspection or
mutation, projection writes, E4, activation, push, or pull-request operations.

### Preflight baseline

Generation starts only from a clean isolated child whose `HEAD` is the full
accepted base SHA. The preflight records branch, worktree path, clean status,
base ancestry, tool versions, and exact allowlist. Any dirty or unexpected path
stops delivery. Later source or migration workers must receive a new immutable
base/tree and overlap receipt.

### Context capsule and budget

Each later assignment receives only its accepted phase contract, immutable
base/tree, owned and read-only paths, contract digests, dependency receipts,
output contract, validation, retry policy, stop conditions, and handoff target.
The accepted work order's advisory context budget remains 12,000 tokens for a
contract/schema or source generator, 8,000 for a validator, and 6,000 for an
integration owner. Sensitive content is never included in a context capsule.

### Validation ladder

1. Focused validation: Python semantic adversarial tests, Ajv schema fixtures,
   format, and diff checks for the nine files.
2. Package validation: operation-package links and contract/migration-plan
   links.
3. Integration validation: loop inventory, report-only readiness analysis, and
   registry/loop fitness without registry mutation.
4. Final validation: exact path allowlist, file digests, immutable commit, and
   independent privacy/security/schema review.

Later source work adds Agent Runtime package tests/typecheck and hexagonal
checks; later cross-module work adds root typecheck/fitness and formal
toolchain receipts.

### Retry policy

After correction, rerun the smallest invalidated validation level. Widen when
shared schemas, fixtures, contracts, or final delivery evidence changed.
Semantic correction has at most two attempts for one fingerprint. A repeated
startup, dependency, authentication, or toolchain fingerprint receives one
replacement only after the environment changes. The independent validator,
not this generator, decides acceptance.

### Evidence strategy

Canonical evidence remains the typed append-only ledger plus immutable
metadata/content refs. Test output, Git commits, worker completion, Gateway
observations, and readiness-analyzer output are supporting evidence only. This
slice reports command results, exact commit, and per-file digests once; later
views reference those facts instead of rewriting them.

### Tool readiness

The current tool smoke requires Python execution, a JSON Schema validator,
Prettier, link/readiness/registry scripts, Git diff/allowlist inspection, and a
live Orca Dispatch capable of heartbeat and `worker_done`. Missing local
dependencies are reported with the exact read-only fallback used. If this
isolated child has no local Ajv install, schema fixtures may resolve Ajv through
`NODE_PATH` pointing at an existing sibling worktree's read-only `node_modules`;
the receipt must name that path and must not install or mutate dependencies.
Node/npm outside the formal Node 22/npm 10/npm@10.9.2 envelope are
generation-only and cannot support source, migration, database, E4, or
activation claims.

## Stop Conditions

Stop on changed base/digest, write-path overlap, vocabulary drift, missing
provider exposure/authorship provenance, hidden-reasoning reconstruction,
plaintext/FTS/socket leakage, missing or invalid policy/key refs, subject or
digest mismatch, authorization ambiguity, legal-hold bypass, schema-owner
ambiguity, unaccepted Phase 2/3 base, noncompliant source toolchain, failed
focused checks, direct database/projection write, stale E4, or activation
without its exact later HITL approval and immediate fallback.

No public contract or package export changes are authorized by this plan. If a
future source slice cannot preserve the explicit inbound/read-model/composition
boundary, stop for a model-change gate.

## Validation Commands

Current generation ladder:

```sh
python3 artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence.py
node artifacts/agent-loop/operation/reasoning-evidence-retention/scripts/test_reasoning_evidence_schemas.cjs
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/agent-loop/operation/reasoning-evidence-retention
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md
python3 artifacts/loop-architecture/skill/loop-operation/scripts/loop_inventory.py docs/plan/agent-runtime
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agent-loop/operation/reasoning-evidence-retention
npm run format:check -- --ignore-unknown \
  artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md \
  artifacts/agent-loop/operation/reasoning-evidence-retention \
  docs/plan/agent-runtime/reasoning-evidence-retention-migration-plan.md
git diff --check
```

The exact available formatter invocation may differ; record the command
actually run. Product source tests, root typecheck, and database smoke are not
current-slice evidence because no product source or database changes.

## Plan Generation And Execution Readiness

- Plan status: `generated_pending_independent_validation`.
- Document role: specialized migration plan.
- Generation evidence: accepted base, resolved Contract Acceptance Gate,
  accepted work order, runtime evidence classification catalog, repository
  architecture and workflow rules, and the four named loop/refactor skills.
- Document-validation refs: pending generation command receipts and commit
  digests.
- Review path: full independent privacy/security/schema review.
- Revision cycle: 1.
- Prior readiness review: none for this new plan.
- Latest readiness review: pending independent worker against the immutable
  generation commit.
- Accepted active slice: nine-file dormant artifact generation only.
- Activation: `none`.
- Re-review trigger: any contract vocabulary, schema conditional, policy-ref
  requirement, base/tree, allowlist, migration order, or activation-boundary
  change.

The report-only readiness analyzer is generation evidence, not acceptance. The
generator does not change this status to `ready` or validate its own contract
acceptance.

## Source Control And Delivery

- Source-control mode: isolated clean child at the exact accepted base.
- Branch: `judangs/issue42-reasoning-evidence-contract`.
- Commit boundary: exactly the nine allowlisted new files.
- Integration: independent validation first; then a distinct no-content-edit
  integration owner.
- Prohibited delivery effects: direct dirty-parent copy, registry/index/README
  edit, source edit, database mutation, push/force operation, or activation.

Any unexpected tracked or untracked path stops the commit.

## Completion Criteria

This generation slice is complete when all nine paths exist, exact vocabularies
and gate-selected fail-closed refs are preserved, fake-only adversarial checks
pass, format/link/loop/registry/diff checks are recorded truthfully, only the
nine paths are committed, file digests and commit are reported, and the
independent validator is explicitly left as the next owner.

The recovery or migration is not complete when this document is written. Later
source, data, reconciliation, E4, activation, observation, rollback, and legacy
retirement phases remain separately gated.
