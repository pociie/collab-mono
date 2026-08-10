# Six-Mode Evidence-Retention Recovery Operating Work Order

## Status, Purpose, And Authority

- Status: `draft_pending_readiness`.
- Document role: compact active-slice recovery work order; it does not replace
  or restate the 2,034-line canonical roadmap.
- Active Run: `run_02819c17c6a6`; coordinator:
  `term_bb8569ba-6327-48f8-9cd0-37c4ecbc77eb`.
- Generation Task: `task_a1b42a5cb2ac`; independent acceptance Task:
  `task_d29489ad845d`.
- Exact generation base: commit
  `1bebc43764f9e2dbc555a046002bd700792ff1b3`, tree
  `56b87a75e01b356f521060fc8fe22741224747fd`.
- Generation write allowlist: this file only. README, roadmap, historical
  delivery/readiness/work orders, contracts, schemas, source, canonical
  database, and `.collab/memory` are read-only.
- Runtime effect, authority effect, schema effect, and activation effect:
  `none`.

This work order recovers the stopped Issue 42 path without treating external
worker completion, a Git commit, a projection, a mode label, or this document
as authority. It selects no implementation base and authorizes no later phase
until the applicable independent review and human-in-the-loop (HITL) gates
below are satisfied.

## Governing Evidence And Precedence

The current user-selected request and this bounded work order take precedence
for the recovery slice. The canonical roadmap remains
`docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop-plan.md`; its
uncommitted parent-overlay revision is evidence, not a publication base. The
six-mode decision and Phase 1F/1G documents remain historical or candidate
inputs as classified below.

The loop-plan-generation and loop-operation skills require one active slice,
an immutable baseline, distinct generation/validation/integration ownership,
bounded retries, canonical evidence, and a post-generation readiness decision.
Accordingly, this draft is not executable until Task `task_d29489ad845d`
reviews its exact commit and the coordinator records `ready` or
`ready_with_warnings`.

### Run and evidence classification

| Evidence                                                                  | Classification                                                                                                                           | Permitted use                                                                                              |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `run_02819c17c6a6`                                                        | active recovery Run                                                                                                                      | sole coordinator-consumed lifecycle for this work order and its validation                                 |
| Audit Tasks `task_440facc185c0`, `task_f8495084f682`, `task_95a7d7831c2e` | recovered read-only findings; task rows are `blocked` because their completion messages were rejected with `dispatch_capability_invalid` | diagnosis and planning evidence only; no readiness, write, integration, or activation authority            |
| `run_b0204055063a`                                                        | concurrent Phase 2/3 correction Run                                                                                                      | overlap/base evidence; its candidate cannot be consumed before independent acceptance and integration      |
| commit `09ecbff974377f095e4aa8fb460c1a0d95c30d37`                         | independently rejected historical parent                                                                                                 | review history only                                                                                        |
| commit `aadcb853cddc2d0a31e3587a8d877abbe0c99a8e`                         | correction attempt 2/2; producer complete, final reviewer ready, integration pending at observation                                      | conditional base only after reviewer `ACCEPTED` and scoped integration                                     |
| `run_d6842b9f6a82`                                                        | historical Phase 1F/1G lifecycle recovery                                                                                                | immutable source and divergence evidence; pending/blocked tasks and gates grant no current authority       |
| commit `5509ea10d6582917d5f1440530224d788cdfcb9b`                         | immutable Phase 1F source with external completion but missing canonical delivery tail                                                   | verification input only until canonical reconciliation and fresh E4                                        |
| `run_414ceefc63e3`                                                        | concurrent session-handoff lane                                                                                                          | conflicting content-retention contract and exclusive artifact ownership; runtime binding remains unsettled |
| commit `44422dca54db45d11bc4b313160d6590b1bd83f8`                         | historical six-mode publication                                                                                                          | semantic history only; blanket persistence prohibition is superseded below                                 |

## Baseline, Dirty Overlay, And Publication Boundary

The dirty integration checkout is
`/Users/judangs/orca/workspaces/collab-mono/implement-issue-42` at commit
`418ff0dda6cb16708e0d782da8874fb805fee25b`, tree
`a91ac7829c9ab83a92ee20358697db934aae995c`. The read-only overlay snapshot at
`2026-08-10T07:08:02Z` contains 38 tracked modifications plus 38 untracked
paths according to `git status --porcelain=v1 --untracked-files=all`. Its
NUL-delimited status manifest was hashed byte-for-byte with
`git status --porcelain=v1 -z --untracked-files=all | shasum -a 256`; the
manifest SHA-256 is
`9c42de3f8067ef00f13d8fbeda69bc2f7cc57769051d28398bcfaa6591494a74`.

The overlay ownership inventory is:

| Owner/lane                                                       | Paths | Rule                                                                                                                                                                                                         |
| ---------------------------------------------------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| runtime-context-discovery                                        |    46 | exclusive; includes Agent Runtime, Gateway, boundary-map, loop package, and context-plan paths                                                                                                               |
| session-handoff (`run_414ceefc63e3`)                             |    14 | exclusive; 11 session-handoff package paths plus two hooks and the handoff contract                                                                                                                          |
| lifecycle reconciliation / six-mode history (`run_d6842b9f6a82`) |    27 | exclusive; session-slice delivery, lifecycle contract/hook, roadmap/index/readiness/work-order paths                                                                                                         |
| shared discoverability                                           |     3 | unresolved overlap: `artifacts/loop-architecture/README.md`, `artifacts/loop-architecture/hooks/README.md`, `artifacts/loop-architecture/registry/loop-artifact-index.md`; one serial integration owner only |

Relevant parent-overlay inputs were read without mutation at these SHA-256
digests:

| Path, relative to dirty integration checkout                                                             | SHA-256                                                            |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop-plan.md`                                | `7c58d6cd060f84260cef6aa9946283736b9ff1abffdc93e4891921fe82d09108` |
| `docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/README.md`                              | `b7f05a3e2a98d48c28a9e3e4bf27509c518af0368152ee74a430728cb54f9a32` |
| `contracts/memory-ledger-v4-design.md` under the loop workspace                                          | `afeecb6167559049a92cd0464906441672d8072f1e458313c7aad384f70ef835` |
| `decisions/six-mode-consistent-escalation-restart.md`                                                    | `73fe380e25b872947e86a4d95079c300bfdf957f18a596e0edf16700ac4b3750` |
| `readiness/phase-1f-readiness.md`                                                                        | `80d6a8bb1f3996b19c1a57b01381ac10cbaa15718e215629bfc32bea05480708` |
| `readiness/phase-1g-readiness.md`                                                                        | `cf0f79ee061b7bf675bd761a7ad54d1a2770765f724adb7cb800cd589679cfa4` |
| `work-orders/phase-1f-capability-owner-hard-safety-decision-policy.md`                                   | `8a4c7512938cf9805df9054cd667bfc2e682ae0fb5d42b7c969ecdce0f80355d` |
| `work-orders/phase-1f-lifecycle-ledger-reconciliation-and-delivery.md`                                   | `64c736fa49a20d8e17c80a2afe941c6ec1544af56d1baf0951564c9a0575531f` |
| `work-orders/phase-1g-execution-mode-reassessment-policy.md`                                             | `25172c82a661ac4446788b8dc3fa1d603b595941c0e0277b5ea34668344cd45f` |
| `artifacts/loop-architecture/package/lifecycle-ledger-reconciliation-contract.md`                        | `48dfc119387a1bace1fbb7ccbc15fbf4408e4882692fe115bdc3c3bd4eccd54f` |
| `artifacts/loop-architecture/hooks/lifecycle-ledger-reconciliation.md`                                   | `caad1715598c95451ba0ec77f25e63c4d2ec5c6077287bb317b548b2b2401253` |
| `artifacts/agent-loop/operation/session-slice-delivery/schemas/canonical-lifecycle-evidence.schema.json` | `99ac33932fa1f48fd95d962705b54aea2d74f355d8057744027aae31c16e5b9e` |
| `artifacts/agent-loop/operation/session-slice-delivery/schemas/session-final-report.schema.json`         | `39e093d29cb0641ffe979ec9b6c0b1af754e50571fb99ffc4bf452c18027de03` |
| `artifacts/agent-loop/operation/session-slice-delivery/schemas/slice-delivery-record.schema.json`        | `74a9907acd8784980f60cb885251ba54f7626ecf7359cb72899a3fc5289fd1fd` |
| `artifacts/loop-architecture/package/session-handoff-resume-contract.md`                                 | `05ede81bb6719e18c25c7bab8f00c98c06134f98a609fbcc30c1261c8b9e3e69` |
| `artifacts/agent-loop/operation/session-handoff-resume/session-handoff-resume-governance-structure.md`   | `f630ebd9f5024b320f4e64ce6743b1872049321f09924ffd94f8331d269eaca9` |
| `artifacts/agent-loop/operation/session-handoff-resume/schemas/session-handoff-capsule.schema.json`      | `26f6197a99b60e39fa1fef6b14900db22008cc9a6e5b348b64f43404ef7de6c7` |

Paths shown without their full loop prefix inherit
`docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/`. Several
inputs are untracked parent-overlay files and therefore do not exist at the
clean generation base. Their absence from child link checks is an expected
overlay-boundary condition, not a broken-link defect; they remain plain
digest-bound evidence references until separately accepted and published.

Publication of this work order is commit-based. The author commits only this
new path in the child. The independent validator reads that immutable commit.
Only a distinct integration owner may verify expected target absence, base
tree, file digest, validation result, and target-branch drift and then
integrate the exact commit. A pre-existing target, changed overlay digest, or
additional staged path stops publication. No direct copy into the dirty parent
and no README/roadmap link edit is permitted.

## Normalized Stall Diagnosis

The recovery sequence groups symptoms by stable fingerprints:

| Fingerprint                                                                                                            | Diagnosis and required response                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lifecycle.external_complete_canonical_tail_missing`                                                                   | Phase 1F external completion/commit exists while the canonical ledger ends at offset 235; reconcile truthfully before successor authority          |
| `privacy.global_no_reasoning_contract_superseded`                                                                      | a blanket content-persistence prohibition conflicts with provider-exposed and explicitly authored evidence; apply the provider-honest split below  |
| `schema3.narrative_decision_required` / `schema3.generic_event_untyped`                                                | schema 3 requires rationale and lacks typed privacy/idempotency boundaries; do not use it for closed recovery facts                                |
| `schema4.digest_only_closed_fact_carrier_missing`                                                                      | schema 4 metadata cannot reconstruct required lifecycle facts; settle the accepted base and add an additive carrier only through a gated migration |
| `port.closed_append_unavailable` / `port.successor_fence_unbound` / `projection.finalization_unproven`                 | required typed ports and trusted projection finalization are not accepted                                                                          |
| `workspace.mixed_dirty_base` / `integration.concurrent_ledger_owner`                                                   | the parent is not a writer base and schema paths overlap `run_b0204055063a`                                                                        |
| `phase23.v3-managed-document-identity-catalog-not-exact` / `phase23.checkpoint-active-claim-reconciliation-incomplete` | corrected only in candidate `aadcb853`; its attempt budget is exhausted and acceptance is pending                                                  |
| `dispatch.agent_startup_failed` / `dispatch.authentication_expired` / `setup.local_vitest_missing`                     | operational failures require an environment change before one replacement; they do not alter the contract blocker                                  |
| `toolchain.node26_npm11_noncompliant`                                                                                  | the observed shell is Node `v26.0.0`, npm `11.12.1`; source-validation evidence requires formal compliant receipts                                 |
| `e4.phase1g_activation_dependency_incomplete`                                                                          | Phase 1G was narrowed by missing Phase 1F lifecycle activation evidence, not rejected six-mode semantics                                           |

## Superseding Provider-Honest Retention Contract

The old global requirement to persist no reason, rationale, prompt, reasoning
trace, or lifecycle narrative is superseded. The exact-shape six-mode decision
and lifecycle projection remain content-free: they carry only closed codes,
opaque refs, keyed digests, classifications, availability, policy versions,
and timestamps. Content is retained only in the separate managed encrypted
sensitive-content boundary below.

Hidden provider reasoning is never requested, inferred, reconstructed,
summarized into a captured kind, or renamed as a trace. A provider adapter may
retain only bytes that the provider actually exposed and that the adapter can
attest to as a summary or trace. A short-form reason, natural-language
rationale, or model decision narrative is retainable only when explicitly
produced for disclosure. `producerType`, `sourceSystemRef`, `providerRef`,
`modelRef`, `providerExposureRef`, `sourceEventRef`, and
`createdByPrincipalRef` preserve origin and provenance: they distinguish human
from agent rationale and an explicit model explanation without subdividing the
content-kind vocabulary.

### Closed vocabularies

`contentKind` has exactly seven values:

```text
free_form_reason
natural_language_rationale
provider_reasoning_summary
provider_exposed_reasoning_trace
raw_prompt
model_decision_narrative
lifecycle_narrative
```

No `chain_of_thought`, `private_reasoning`, or `hidden_reasoning` content kind
exists. General availability is:

```text
captured
redacted
not_exposed_by_provider
withheld_by_provider
capture_not_supported
unavailable
```

Hidden-reasoning availability has exactly
`not_exposed_by_provider | withheld_by_provider | capture_not_supported |
unavailable`; it is metadata, never a content kind, and forbids `contentRef`,
content digest, length, or excerpt. `captured` requires an exposure/authorship
attestation plus content ref and keyed digest. Every other availability
forbids content ref and digest.

### Canonical metadata and encrypted content boundary

The canonical ledger stores immutable metadata only:

```text
evidenceId, tenantRef, workspaceRef, sessionId, sliceRef, runId,
assignmentRef, contentKind, producerType, sourceSystemRef, providerRef,
modelRef, providerExposureRef, sourceEventRef, availability, classification,
mediaType, byteLength, contentRef, keyedContentDigest, digestAlgorithm,
digestKeyRef, accessPolicyRef, retentionPolicyRef, createdByPrincipalRef,
capturedAt, expiresAt, correlationRef, causationRef, schemaVersion,
policyVersion, supersedesRef, deletionState, legalHoldState
```

Optional fields are absent unless meaningful; non-captured records omit
content metadata. Producer type distinguishes provider, model, agent, human,
lifecycle system, and migration. The ledger never stores plaintext,
ciphertext, nonce, authentication tag, wrapped key, prompt excerpt, provider
payload, or narrative fragment.

The managed Sensitive Content Store uses a random per-object data key,
authenticated encryption such as AES-256-GCM, and AAD binding tenant,
workspace, session, evidence id, content kind, and policy version. It stores
only ciphertext, nonce, tag, and the data key wrapped by a named KMS or OS
keychain master-key version. The ledger uses tenant-keyed HMAC-SHA-256 rather
than a public plaintext hash; a plaintext integrity hash may exist only inside
the encrypted envelope for post-decrypt verification. A content ref never
grants decrypt authority.

Every lifecycle, handoff, Gateway, socket, report, and public read projection
is ref/digest-only. It may expose evidence id, content kind, availability,
classification, opaque source/content refs, keyed digest, policy refs,
timestamps, deletion state, and hold state. Sensitive content is excluded from
FTS, logs, traces, metrics, errors, projections, and full-run socket snapshots.

Typed no-echo failures are:

```text
content_kind_not_allowed
hidden_reasoning_payload_forbidden
provider_exposure_unverified
authorship_unverified
availability_content_conflict
classification_required
access_denied
purpose_not_allowed
retention_policy_missing
legal_hold_active
content_expired
content_deleted
payload_ref_missing
digest_mismatch
decrypt_failed
key_unavailable
capture_not_supported
migration_quarantine_required
```

Errors return only code, evidence/operation ref, retryability, and correlation
ref. They never echo rejected bytes, length, excerpts, model output, provider
payload, filesystem path, key identity, or database location.

Metadata-read and content-decrypt permissions are separate, default-deny, and
purpose-bound. Every allow, deny, decrypt, export, retention, hold, delete, and
key-destruction decision appends an audit event with principal ref, purpose
code, policy version, evidence ref, decision code, correlation ref, and time,
never content. Retention is kind/classification-specific. Legal hold suspends
expiry and purge without granting read access. Deletion progresses
`requested -> approved -> tombstoned -> key_destroyed -> ciphertext_purged ->
verified`; immutable metadata, audit, and deletion facts remain.

Hexagonal placement is fixed: Agent Runtime `domain/` owns evidence,
availability, exposure-attestation, retention, hold, and deletion invariants;
`application/` owns capture/read/hold/delete use cases and metadata-ledger,
content-store, key-provider, authorizer, audit, and clock ports; outbound
adapters own provider normalization, SQLite/blob vault, crypto/keychain, audit,
and migration mechanics; composition wires dormant implementations. Chat
Gateway consumes an explicit inbound/composition surface and owns no evidence,
encryption, retention, or hidden-reasoning policy.

## Exact Future Allowlists And Overlap Gate

No future allowlist below is activated by this document.

The first new-file-only contract/schema/checker lane is limited to:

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

The later dormant source lane is limited to:

```text
apps/components/core-domain/agent-runtime/domain/reasoning-evidence-retention/index.ts
apps/components/core-domain/agent-runtime/domain/reasoning-evidence-retention/reasoning-evidence.ts
apps/components/core-domain/agent-runtime/domain/reasoning-evidence-retention/reasoning-evidence-policy.ts
apps/components/core-domain/agent-runtime/application/ports/inbound/plan-reasoning-evidence-retention.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/reasoning-evidence-metadata-ledger.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/sensitive-content-store.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/reasoning-evidence-access-audit.ts
apps/components/core-domain/agent-runtime/application/use-cases/plan-reasoning-evidence-retention-use-case.ts
apps/components/core-domain/agent-runtime/adapters/outbound/reasoning-evidence/reasoning-evidence-schema-v6.ts
apps/components/core-domain/agent-runtime/adapters/outbound/reasoning-evidence/encrypted-sensitive-content-store.ts
apps/components/core-domain/agent-runtime/test/reasoning-evidence-retention-policy.test.ts
apps/components/core-domain/agent-runtime/test/reasoning-evidence-sensitive-content-store.test.ts
apps/components/core-domain/agent-runtime/test/reasoning-evidence-migration.test.ts
```

It excludes Phase 2/3 work-history-ledger files, session-handoff artifacts,
dirty public barrels/composition, Gateway, current session-store schema/store,
lifecycle schema/checkers, README, and boundary-map paths. A later discoverability
commit is serial and may claim the three shared index paths only after both
artifact contributions are independently accepted.

The existing schema-5 reconciliation allowlist overlaps the Phase 2/3 union in
`atomic-runtime-session-projection.ts`, `runtime-ledger-schema.ts`,
`sqlite-runtime-ledger-inspector.ts`, `sqlite-work-history-ledger.ts`,
`work-history-ledger-projection.test.ts`, and
`work-history-ledger-schema.test.ts`; `aadcb853` specifically overlaps the
schema, SQLite ledger, and schema test. Therefore no schema-5 or later carrier
starts until HITL chooses an accepted integrated descendant or explicitly
rescoping away from those paths.

## Non-Scope And Context Budget

Non-scope is every edit or operation outside this one-file generation slice,
including implementation, contract/schema publication, README/roadmap update,
source integration, provider capture, key creation, database inspection or
mutation, Gateway activation, public API change, and dirty-parent cleanup. The
A-K phases below are executable contracts for later separately activated
slices, not authority granted to this worker.

Each future assignment receives a bounded context capsule containing only its
accepted phase contract, exact base/tree, owned and read-only paths, governing
contract digests, dependency receipts, output contract, validation, retry
budget, stop conditions, and handoff target. The full roadmap and raw audit
transcripts remain coordinator-held. The advisory budget is 12,000 tokens for
contract/schema or source generators, 8,000 for validators, and 6,000 for
integration owners; a bounded context request is required before expansion.
Sensitive content is never added to a capsule.

## A-K Executable Recovery DAG

The active path is ordered by dependencies, not by worker availability:

```text
A -> B -> C -> D -> E -> F -> G -> H -> I -> J -> K
          \---------------> G
```

The D-to-G edge permits contract and migration-test preparation to inform
report-only classification, but F remains mandatory before any canonical
write, E4, or activation.

| Phase                                           | Work and exit evidence                                                                                                                                                                                                                                                                           | Generator                                      | Independent validator                                 | Integration/decision owner                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| A — freeze and audit                            | Bind `run_02819c17c6a6`; retain audit digests, overlay owners, Run status, stalls, and zero writes. Exit: this immutable one-file commit.                                                                                                                                                        | plan author                                    | Task `task_d29489ad845d`                              | recovery coordinator, commit integration only after acceptance    |
| B — contract acceptance                         | Freeze the seven content kinds, availability, encrypted-store boundary, no-echo failures, controls, and migration policy. Exit: privacy/security/schema validation.                                                                                                                              | contract owner in new-file lane                | distinct privacy/security and schema reviewers        | HITL Contract Acceptance Gate                                     |
| C — base and overlap settlement                 | Re-read `run_b0204055063a`; accept `aadcb853` only after final review and scoped integration; settle session-handoff and shared-index owners; choose exact descendant/base tree and disjoint claims. Exit: immutable base/allowlist receipt.                                                     | context curator                                | read-only overlap reviewer                            | HITL Accepted-Base/Overlap Gate plus one integration owner        |
| D — dormant contracts and schemas               | Build only the nine-file contract/schema/checker lane; keep report-only and activation-off. Exit: schema/checker fixtures including forbidden hidden reasoning and no-echo cases.                                                                                                                | bounded artifact generator                     | independent contract/schema validator                 | no-content-edit artifact integration owner                        |
| E — dormant source and encrypted store          | Build only the 13-file Agent Runtime lane with domain/application purity, encrypted store, provider-exposure attestations, audit/retention/hold/delete behavior. Exit: focused adversarial tests under compliant toolchain.                                                                      | bounded source generator                       | independent Agent Runtime/security validator          | bounded source integration owner                                  |
| F — migration safety and reconciliation carrier | From the accepted Phase 2/3 descendant, add the separately approved typed carrier/ports and legacy quarantine/backfill mechanics. Exit: schema fingerprints, failpoints, idempotency, rollback, projection, and no-plaintext/FTS proofs.                                                         | migration generator                            | independent migration/recovery validator              | database-source integration owner; no data mutation               |
| G — provider and Gateway shadow                 | Split provider summary, exposed trace, explicit explanation, authored rationale, and unavailable hidden reasoning; shadow-classify legacy material; compare all six modes while legacy routing remains authoritative. Exit: report-only parity and false/missing-escalation evaluation receipts. | adapter/Gateway generator with disjoint claims | provider-semantics and Gateway validators             | cross-module integration owner; activation `none`                 |
| H — canonical recovery operation                | Dry-run, then reconcile Phase 1F immutable output, current verification claims, typed events, release, and projection through accepted ports. Exit: exact canonical DB receipt below.                                                                                                            | supervised operation owner                     | trusted canonical-reader and backup/rollback verifier | HITL Canonical DB Mutation Gate; named database operator          |
| I — reconciliation and fresh E4                 | Publish accepted Phase 1F delivery evidence, reconcile refs/digests, and run fresh E4 against the exact new immutable revision. Exit: `ACCEPTED`; `NARROWED`/`REJECTED` remains fenced.                                                                                                          | evidence/delivery generator                    | fresh independent E4 validator                        | coordinator fan-in; no implicit source activation                 |
| J — staged six-mode activation                  | Activate read-only modes first, then adjacent primary promotions, bounded task/loop, orchestration, and explicit session-control entry/resume. Exit per step: capability/budget decisions, shadow parity, rollback proof, and HITL activation approval.                                          | activation generator per bounded flag          | independent mode/security/compatibility validator     | HITL Activation Gate plus release owner                           |
| K — observe, rollback, and retire legacy        | Monitor canonical evidence, access/audit/retention/deletion/hold, rebuild, and mismatch thresholds; disable flags on breach; retire plaintext/FTS/socket carriers only after verified deletion and legal-hold checks. Exit: post-activation or rollback receipt and residual-risk decision.      | operations owner                               | independent audit/rollback verifier                   | release/retention authority; one serial legacy-cleanup integrator |

Every generated contribution is private until its validator accepts exact
digests. Integration owners have no content-edit authority; corrections return
to the generator. No generator validates or integrates its own output.

### Migration order used by D-K

1. Freeze retention writers; inventory plaintext prompt/instruction/FTS,
   reasoning-stream/socket, trace, document, lifecycle, and handoff carriers
   without copying content into reports.
2. Accept the provider-honest contract and schemas report-only.
3. Settle Phase 2/3 acceptance/integration and schema-version ownership; use a
   later additive version, currently candidate v6, not in-flight v4/v5.
4. Add dormant metadata, content-store, key, authorization, audit, retention,
   hold, deletion, and exposure-attestation ports/adapters.
5. Shadow-classify provider events; never capture generic `reasoning_delta`.
6. Dual-write captured content to encrypted storage plus ledger refs, with
   legacy reads authoritative and public activation off.
7. Backfill by source kind. Unproven generic reasoning or lifecycle prose is
   availability metadata or `migration_quarantine_required`, never content.
8. Verify cardinality, keyed digests, AEAD/AAD, decrypt authorization, audit,
   expiry/hold/delete failpoints, ref-only projections, and idempotency.
9. Switch authorized reads; disable plaintext prompt/instruction writes, raw
   FTS indexing, generic reasoning accumulation, and whole-run socket emission.
10. After hold/retention gates, tombstone legacy rows, rebuild safe FTS,
    destroy eligible keys, purge ciphertext, verify deletion, and only then
    retire compatibility carriers.

## Six-Mode Recovery And Comparison Contract

The exact modes remain:

```text
communication
investigation
single_task
loop
orchestration
session_control
```

Initial selection may choose the smallest sufficient mode directly. Active
primary reassessment is adjacent only:
`communication -> investigation -> single_task -> loop -> orchestration`.
Weaker evidence does not demote an active run. `session_control` is an explicit
existing-session branch with revision, principal, action, and lifecycle facts;
entry/resume is never rank promotion.

Every checkpoint records the current and observed target mode, adjacent next
mode when applicable, closed policy code, evidence refs, capability-decision
refs, budget-decision refs, and authority/runtime effects. Capability and
budget deltas are independently owner-decided and may block or defer but never
rewrite the observed mode. Provider/model/reasoning effort, topology, workspace
state, agent profile, and prompt text never grant a mode or capability.

False escalation and missing escalation are offline comparisons against an
accepted labeled fixture or later outcome. Live Gateway shadow output must not
assert either label. Gateway remains no-throw, report-only, immediately
disableable, and legacy-authoritative; it records candidate/effective refs,
closed mismatch/status codes, policy version, safe keyed input digest,
capability/budget delta refs, and persistence health only. It never records
request/model content or becomes an execution gate.

Canonical evidence consists of typed append-only ledger facts and immutable
metadata/content refs. Projections, Gateway observations, task rows,
`worker_done`, terminal state, Git commits, and external Run state are evidence
to reconcile, not canonical acceptance. Fresh E4 reviews the exact reconciled
revision and cannot reuse the narrowed Phase 1G verdict. Activation is staged
per mode/edge, with a flag, legacy fallback, observation window, stop
thresholds, and tested immediate rollback at every step.

## HITL Gates And Canonical Database Prohibition

1. **Contract Acceptance Gate:** accept the seven content kinds, provider
   exposure/authorship rules, classifications, access, retention, deletion,
   legal-hold, key custody, and legacy quarantine treatment after independent
   privacy/security/schema review.
2. **Accepted-Base/Overlap Gate:** after the final Phase 2/3 review, choose the
   exact accepted integrated commit/tree and settlement of lifecycle,
   session-handoff, shared discoverability, and runtime-context-discovery
   paths. A rejected or merely producer-complete commit is not selectable.
3. **Canonical DB Mutation Gate:** source/migration acceptance does not grant a
   data operation. Mutation remains forbidden until a human reviews one exact
   receipt containing: database identity and safe locator ref; database digest;
   session/workspace/run refs; backup identity, digest, location class, restore
   verification and time; current and target schema versions plus full shape
   fingerprints; accepted source base commit/tree; pre-operation ledger digest,
   min/max offsets and target offset; session and projection revisions,
   projection generation/pointer/manifest digests; claim and fence state;
   operation/divergence/idempotency refs; dry-run command/input/result digest
   and zero-write attestation; planned typed appends; expected post-state;
   rollback binary/version, steps, trigger, owner, and rehearsed receipt; toolchain
   fingerprint; operator/validator identities; and explicit authorization.
   Direct SQL, projection editing, hand-written snapshots, or an unverified
   backup is prohibited.
4. **Activation Gate:** after fresh E4 `ACCEPTED`, approve only the named
   mode/edge flag with capability/budget owners, observation thresholds,
   fallback, rollback receipt, and public-compatibility evidence. E4 alone does
   not activate.

If a gate is unanswered, resume the same durable gate/thread. Do not create a
duplicate question or infer approval.

## Toolchain, Validation, Retry, And Stop Policy

### Tool readiness

Before any source-writing dispatch, smoke one bounded read-only task through
the selected execution surface and prove task/Dispatch binding, heartbeat,
completion capability, bounded transcript/provenance lookup, cancellation,
and worker release. Smoke the SQLite inspector and content-store crypto/key
adapter only against disposable fixtures. A missing dependency, invalid
Dispatch capability, expired authentication, unsupported toolchain, or
unavailable key adapter is an environment blocker and cannot be relabeled as a
source failure or silently degraded success.

Source, schema, migration, Gateway, E4, and activation evidence requires a
formal receipt proving Node `22.x`, npm `10.x`, and exact package manager
`npm@10.9.2`. The receipt records `node --version`, `npm --version`, repository
`engines`, `packageManager`, lockfile digest, install command/result, OS/runtime
fingerprint, worktree/base/tree, command/config/input digests, start/end time,
exit status, and output artifact digest. Node 26/npm 11 documentation checks
are labeled generation-only and cannot be reused as source proof.

### Validation ladder

1. **Focused:** exact contract/schema checker or changed policy/store/migration
   tests, including negative hidden-reasoning, no-echo, failpoint, hold/delete,
   and rollback cases.
2. **Package:** Agent Runtime typecheck/full tests and, when touched, scoped
   lint/format; Gateway typecheck/full tests for provider/shadow work.
3. **Integration:** catalog/runtime/Gateway parity, schema migration/rebuild,
   content-store/key/audit authorization, socket/FTS exclusion, canonical
   reader/projection reconciliation, and activation fallback fixtures.
4. **Final:** root typecheck, fitness, repository CI, exact diff/allowlist,
   formal toolchain receipts, fresh E4, and the applicable HITL gate.

Documentation generation runs Markdown formatting, `git diff --check`, the
loop inventory, and the report-only plan-readiness analyzer. Missing links to
digest-bound untracked parent-overlay inputs are classified as overlay
publication dependencies; a missing committed-base link is a real defect.

Retry budgets are fingerprint-based:

- semantic correction: at most two attempts; recurrence on attempt 2 stops for
  materially new evidence or a changed governing decision. The Phase 2/3
  identity/claim fingerprints are already at attempt 2/2;
- startup, authentication, dependency, or toolchain: one replacement only
  after the environment fingerprint changes; recurrence stops and escalates;
- E4: never retry the same immutable revision/evidence set; require a new
  accepted revision or newly reconciled canonical evidence;
- canonical operation: resume the same operation/idempotency identity or
  explicitly supersede it; never duplicate completion, release, or projection
  events;
- validation correction: rerun the smallest invalidated level, widening only
  for shared contracts, schema, fixtures, composition, or final delivery.

Stop on changed base/digest, path overlap, unaccepted Phase 2/3 candidate,
schema owner ambiguity, missing provider exposure/authorship attestation,
hidden-reasoning reconstruction, plaintext/FTS/socket leakage, unavailable key
or retention/hold authority, noncompliant toolchain, failed focused check,
untrusted canonical reader, missing backup/rollback/dry run, projection/cursor
divergence, direct database/projection write, stale E4, unresolved HITL gate,
public-contract change without a new model gate, or an activation lacking
immediate fallback.

## Fan-In, Worker Release, And Completion

The coordinator is the only Run consumer. Fan-in for this draft requires all
three recovered audit results, this exact commit and digest, and independent
Task `task_d29489ad845d`. A recovered lifecycle-rejected audit may inform a
finding but cannot satisfy acceptance. Disagreement is unresolved unless a
separate adjudicator or HITL gate selects one evidence-backed outcome.

After every valid settled `worker_done`, the coordinator must either reuse the
same exact terminal for an immediate successor Dispatch or release it before
acknowledging/waiting again; a retained worker needs an explicit retention
record. Worker release is resource cleanup, not canonical claim release.
Canonical ownership, handoff acceptance, integration, commit, projection,
delivery, and completion require their own facts.

This work order is generation-complete only when it is the sole diff, Markdown
format/diff checks pass, the report-only readiness analyzer has run, and the
one-file commit and digest are reported. It becomes active only after
independent acceptance and the coordinator's readiness decision. The recovery
completes only after Phases A-K produce their exit evidence, all claims and
workers are separately settled, canonical and projected state reconcile, fresh
E4 and activation gates are recorded, and rollback or post-activation
observation is accepted.

## Plan Generation And Execution Readiness

- Generation evidence: the three recovered audit Task results; current
  `run_02819c17c6a6` and `run_b0204055063a` task state; the digest-bound parent
  overlay; repository architecture/agent workflow; loop-plan-generation,
  loop-operation, shared-worktree, and Orca orchestration governance.
- Document validation: pending generation checks.
- Review path: `full`, because the recovery is cross-boundary,
  privacy/security-sensitive, migration-heavy, parallel, and activation-gated.
- Revision cycle: `1`.
- Latest readiness review: pending Task `task_d29489ad845d` against the exact
  immutable generation commit.
- Accepted active slice: none.
- Re-review trigger: any material change to the contract vocabulary, overlay
  manifests, Phase 2/3 acceptance, base/tree, allowlists, database preflight,
  six-mode semantics, or activation boundary.

## Completion Criteria

The active one-file slice completes when its commit is based on the exact tree,
touches only the allowlisted path, has a reported SHA-256 digest, passes all
valid child formatting/diff/readiness checks, classifies setup-dependent and
parent-overlay link limitations precisely, and receives independent Task
`task_d29489ad845d` acceptance. No A-K implementation phase, database write,
E4 result, or activation may be claimed by satisfying these document criteria.
