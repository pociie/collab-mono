# Phase 0 Storage And Persistence Finding Packet

## execution_provenance

- `execution_mode`: `orca_orchestration`
- `executor`: dispatched storage-and-persistence reviewer,
  `term_dd14ab65-754b-43b3-8fc1-8cf702897d98`
- `task_or_agent_ref`: task `task_9c2ff855bb58`, dispatch
  `ctx_595b2c8af170`
- `started_at`: `2026-07-27T11:02:54+09:00`
- `completed_at`: `2026-07-27T11:13:19+09:00`
- `files_written`:
  `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/20-storage-persistence-finding-packet.md`
- `provenance_check`: `orca orchestration dispatch-show --task
task_9c2ff855bb58 --json` returned dispatch `ctx_595b2c8af170`,
  assignee `term_dd14ab65-754b-43b3-8fc1-8cf702897d98`, status
  `dispatched`, and `failure_count: 0`.

This was a review-only lane. No product source, test, fixture, package
configuration, roadmap, external Notion workspace, or Obsidian Vault was
modified.

## evidence_inspected

### Governing evidence

- `AGENTS.md`
- `docs/operations/agent-workflow.md:1`
- `docs/architecture/module-operating-model.md:1`
- `config/project-structure/module-boundary-map.mjs:141-158`,
  `config/project-structure/module-boundary-map.mjs:254-268`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:635-665`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:696-725`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:869-938`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:966-1008`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:1342-1531`
- `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:1751-1797`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/00-shared-evidence.md:1`

### Runtime configuration and composition

- `apps/components/generic-sub-domain/admin/adapters/outbound/storage/runtime-config/storage-config.service.ts:23-110`
- `apps/components/generic-sub-domain/board/adapters/outbound/storage/runtime-config/workspace-storage-config.service.ts:9-91`
- `apps/components/generic-sub-domain/admin/composition/runtime/team-runtime.options.ts:26-41`
- `apps/components/generic-sub-domain/board/composition/runtime/workspace-runtime.options.ts:28-44`
- `apps/components/generic-sub-domain/admin/composition/runtime/team-runtime.bootstrapper.ts:9-21`
- `apps/components/generic-sub-domain/board/composition/runtime/workspace-runtime.bootstrapper.ts:9-21`
- `apps/components/generic-sub-domain/admin/composition/team-storage/team-storage.providers.ts:26-63`
- `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.providers.ts:34-88`
- `apps/components/generic-sub-domain/admin/adapters/outbound/storage/team-storage-session.ts:8-91`
- `apps/components/generic-sub-domain/board/adapters/outbound/storage/workspace-storage-session.ts:35-116`

### HTTP, application, and Web credential flow

- `apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts:23-106`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts:39-175`
- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-storage.ts:17-27`
- `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts:43-54`
- `apps/components/core-domain/team-collaboration/application/use-cases/storage-endpoint/test-team-storage-use-case.ts:21-54`
- `apps/components/core-domain/workspace/application/use-cases/test-workspace-storage-use-case.ts:41-158`
- `apps/web/react/src/application/workflows/save-storage-settings.ts:52-177`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx:109-169`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx:174-303`
- `apps/web/react/src/pages/preset/store/storage-store.ts:6-27`
- `apps/web/react/src/pages/preset/panels/storage/MaskedTokenField.tsx:3-27`
- `apps/web/react/src/pages/preset/panels/storage/NotionSetupForm.tsx:29-78`
- `apps/web/react/src/pages/preset/panels/storage/ObsidianSetupForm.tsx:30-89`

### Repositories, adapters, provisioning, writers, and conflicts

- `apps/components/core-domain/team-collaboration/application/ports/outbound/repositories.ts:5-21`
- `apps/components/core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-team-repository.ts:4-23`
- `apps/components/core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-project-repository.ts:4-17`
- `apps/components/core-domain/team-collaboration/application/use-cases/team-founding/found-team-use-case.ts:9-40`
- `apps/components/core-domain/team-collaboration/application/use-cases/team-membership/enroll-member-use-case.ts:13-24`
- `apps/components/generic-sub-domain/admin/composition/cqrs/team-cqrs.module.ts:1-14`
- `apps/components/generic-sub-domain/admin/adapters/outbound/read-model/team-projection.reader.ts:18-52`
- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts:27-74`
- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts:78-126`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts:88-152`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts:304-306`
- `apps/components/core-domain/workspace/adapters/outbound/obsidian/workspace-obsidian.adapter.ts:135-278`
- `apps/components/core-domain/workspace/adapters/outbound/obsidian/obsidian-api-client.ts:92-177`
- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts:197-347`
- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts:421-472`
- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts:486-624`
- `apps/components/core-domain/workspace/application/use-cases/workspace-storage-writer-use-cases.ts:54-168`

### Secret-related adjacent persistence and reusable local-store evidence

- `apps/components/core-domain/team-collaboration/domain/personal-settings/personal-settings-read-model.ts:15-31`
- `apps/components/core-domain/team-collaboration/adapters/outbound/storage/team-contracts.ts:55-64`
- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/local-personal-settings.adapter.ts:44-107`
- `apps/components/generic-sub-domain/admin/adapters/outbound/personal-settings/personal-settings.service.ts:123-163`
- `apps/components/core-domain/team-collaboration/adapters/outbound/agent-runtime/agent-runtime-profile-artifact.adapter.ts:284-312`
- `package.json:6-8`
- `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/sqlite-session-store.ts:132-149`

### Tests

- `apps/components/core-domain/team-collaboration/test/inbound-contract.test.ts:1-24`
- `apps/components/core-domain/workspace/test/inbound-contract.test.ts:1-25`
- `apps/components/generic-sub-domain/admin/adapters/inbound/cqrs/personal-workspace-settings/query-handlers.test.ts:1-37`
- `e2e/tests/workspace/workspace-coordination-projection.test.ts:1-119`

Repository-wide test discovery found no test that directly exercises either
runtime configuration service, either storage session, either storage HTTP
controller, any Notion/Obsidian storage adapter, restart durability,
credential redaction, provisioning reconciliation, or concurrent-write
conflict behavior.

## current_behavior

### Control persistence and restart behavior

1. There is no bootstrap/session/invitation/permission control-store port or
   adapter in `@collab/app-admin`. Its package dependencies are Nest, CQRS,
   RxJS, Zod, and owned collaboration packages only
   (`apps/components/generic-sub-domain/admin/package.json:29-39`).
2. Team and workspace configuration are separate Nest singleton objects.
   Selected adapter, tokens, database IDs, API URL, and API key are ordinary
   private string fields
   (`storage-config.service.ts:23-30`,
   `workspace-storage-config.service.ts:9-16`). `configure` only assigns those
   fields (`storage-config.service.ts:71-83`,
   `workspace-storage-config.service.ts:60-72`).
3. Getters fall back directly to process environment values for the Notion
   token/IDs and Obsidian URL/key
   (`storage-config.service.ts:55-69`,
   `workspace-storage-config.service.ts:35-54`). The startup adapter comes from
   `STORAGE_ADAPTER` (`team-runtime.options.ts:26-40`,
   `workspace-runtime.options.ts:28-43`).
4. Both services reload a storage projection during `onModuleInit`
   (`team-runtime.bootstrapper.ts:18-20`,
   `workspace-runtime.bootstrapper.ts:18-20`). A process restart therefore
   reconstructs only environment/default configuration. Values submitted to
   `/storage/configure`, including adapter selection and discovered database
   IDs, disappear on restart.
5. The Web save workflow sends the same plaintext credential to the two
   services with `Promise.all`, then switches the adapters with a second
   `Promise.all` (`save-storage-settings.ts:76-101`,
   `save-storage-settings.ts:127-164`). There is no prepare/commit record or
   rollback if one service succeeds and the other fails.

### Secret lifetime and redaction

1. Notion tokens and Obsidian keys are accepted as plaintext HTTP body fields
   in both services (`admin.controller.ts:27-40`,
   `board/admin.controller.ts:46-60`), cross the feature inbound contracts as
   plaintext strings (`team-storage.ts:17-27`,
   `workspace-storage.ts:43-54`), and remain in process memory until replaced
   or the process exits.
2. Status responses omit token/key fields and expose only configured booleans
   plus non-secret details such as Obsidian API URL and a Notion database URL
   (`team-storage.providers.ts:39-56`,
   `workspace-storage.providers.ts:48-68`). This is omission, not a secret-store
   or redaction boundary.
3. Adapter exceptions are copied verbatim into status and test diagnostics
   (`team-storage-session.ts:77-79`,
   `workspace-storage-session.ts:102-104`,
   `test-team-storage-use-case.ts:40-51`,
   `test-workspace-storage-use-case.ts:51-62`). No server-side redaction or
   structured safe-error policy was found.
4. After a successful browser test, the full token/key is retained in a
   non-persisted Zustand store (`storage-store.ts:6-27`) and reused by the save
   workflow (`StoragePanel.tsx:274-300`). It is cleared by a page reload, not by
   closing the form or saving. The masked component still reveals up to the
   first ten characters of the verified secret (`MaskedTokenField.tsx:3-7`).
5. A separate current credential leak crosses this roadmap's stated
   non-responsibility: `ModelAuthEntry` contains `apiKey`
   (`personal-settings-read-model.ts:15-23`), personal settings persist
   `modelAuth` (`team-contracts.ts:55-64`), and the Obsidian adapter serializes
   the complete settings object into
   `collab/settings/personal-settings.collab.yaml`
   (`local-personal-settings.adapter.ts:80-107`). The derived runtime profile
   deliberately omits the key (`agent-runtime-profile-artifact.adapter.ts:302-311`),
   but the canonical Vault record does not.

### Obsidian reads, provisioning, and writers

1. Team loading tries normalized files, a root legacy roster, and per-team
   rosters. If all produce no teams, the read path scaffolds six empty settings
   files (`team-obsidian.adapter.ts:44-74`). `Promise.allSettled` discards
   individual write failures, so an incomplete scaffold can still be reported
   as an empty valid result.
2. The team adapter reads normalized team/user/membership/project/work-area
   files but catches all normalized parsing/read failures and returns an empty
   list (`team-obsidian.adapter.ts:104-126`). Malformed, inaccessible, and
   genuinely empty storage are therefore not reliably distinguishable.
3. Existing team-side writes are limited to agent settings
   (`team-obsidian.adapter.ts:90-101`) and personal settings
   (`local-personal-settings.adapter.ts:50-58`). There are no team, user,
   membership, project, work-area, or invitation upsert/delete methods.
4. The workspace test can initialize external state: when the settings marker
   is missing and `areaIds` are supplied, it calls
   `initializeVaultStructure` (`test-workspace-storage-use-case.ts:68-101`).
   That initializer creates only `teams.collab.yaml` and area `.keep` files
   (`workspace-obsidian.adapter.ts:144-167`), not the roadmap's seven-file
   canonical directory.
5. Workspace writing supports Obsidian document creation, mission deploy
   records, extraction records, and mission-status sidecar updates
   (`workspace-obsidian.adapter.ts:169-258`). The transport exposes GET and PUT
   but no DELETE, response revision, ETag, conditional write, or sentinel
   cleanup (`obsidian-api-client.ts:92-177`).
6. Extraction and mission-status writes are unguarded read-modify-write
   sequences (`workspace-obsidian.adapter.ts:214-256`). Slug allocation checks
   existence and writes later (`workspace-obsidian.adapter.ts:266-277`), so two
   writers can select the same slug. No conflict diagnostic is emitted.

### Notion reads, provisioning, and writers

1. Team Notion storage discovers exact database titles for five normalized
   read models and queries pages (`team-notion.adapter.ts:98-152`). Its public
   behavior ends at `loadTeams` (`team-notion.adapter.ts:304-306`); it has no
   directory provisioning, schema reconciliation, or entity writer.
2. Workspace Notion `findOrCreateDatabase` accepts the first database returned
   from a broad `Collab` search without verifying the exact title
   (`workspace-notion.adapter.ts:230-241`). If none is found, it creates under
   the first accessible page (`workspace-notion.adapter.ts:244-269`).
3. `ensureSchema` detects type mismatches but still patches missing properties
   and work-area options, returning mismatches only after mutation
   (`workspace-notion.adapter.ts:276-316`). It does not enforce the roadmap's
   stop-before-destructive-mismatch rule.
4. The workspace “test” path calls `findOrCreateDatabase`, persists a discovered
   database ID into process-local configuration, and calls `ensureSchema`
   (`test-workspace-storage-use-case.ts:111-150`). It is a provisioning
   operation, not a read-only connectivity test.
5. Workspace reads also schedule an asynchronous manifest upload whenever a
   page lacks one (`workspace-notion.adapter.ts:421-427`). Read failures are
   swallowed, and read/reconciliation side effects are not surfaced to the
   caller.
6. Notion writing is limited to schema/database creation and manifest
   attachment/synchronization (`workspace-notion.adapter.ts:451-624`).
   Application-level document creation explicitly rejects every active adapter
   except Obsidian (`workspace-storage-writer-use-cases.ts:70-103`). There is no
   Notion team-directory writer and no Notion workspace-document create port.

### Repository ports and composition gaps

1. `TeamRepository` and `ProjectRepository` are synchronous and expose
   synchronous `find`/`save` methods (`repositories.ts:5-16`). Their concrete
   implementations are process-local maps
   (`in-memory-team-repository.ts:4-23`,
   `in-memory-project-repository.ts:4-17`).
2. Team founding and membership enrollment depend on those synchronous ports
   (`found-team-use-case.ts:9-29`, `enroll-member-use-case.ts:13-22`), but the
   admin runtime CQRS module only composes storage/read-model/personal-settings
   handlers (`team-cqrs.module.ts:1-14`). No provider composes founding or
   enrollment against Notion or Obsidian.
3. Runtime team reads use the `TeamStorageSession` projection directly
   (`team-projection.reader.ts:18-52`). This is not a durable writer repository
   and cannot atomically coordinate invitation redemption with user/member
   upserts.
4. Workspace has explicit writer use cases, but only Obsidian document writes
   and Notion manifest sync are represented
   (`workspace-storage-writer-use-cases.ts:54-168`). That contract cannot be
   reused as the missing team-directory writer without crossing owner
   boundaries.

### Restart, reconciliation, and conflict summary

- Restart preserves only values supplied by environment/default runtime
  options; it loses all UI-submitted adapter, credential, and discovered-ID
  state.
- No durable bootstrap status, storage-authority grant, session, invitation
  claim, audit record, secret reference, or storage configuration record
  exists.
- Team and workspace configuration can diverge because they are separate
  in-memory stores and separate HTTP commits.
- Obsidian initialization is partial and failure-tolerant, not a
  schema-versioned reconciliation.
- Obsidian read-modify-write operations have no expected revision or
  conditional write.
- Notion discovery can bind an unrelated database or parent; schema mutation
  does not stop on type conflicts.
- Notion manifest comparison avoids unchanged uploads but is not a
  compare-and-set against page revision and can overwrite a concurrent update.
- No stuck-operation record or reconciliation job exists for partial
  configuration, provisioning, or external writes.

## accepted_findings

### SP-01 — No durable control plane

Accepted. Current configuration and all proposed security control state lack a
durable owner. Environment fallback is startup configuration, not persistence,
and UI configuration cannot survive restart.

### SP-02 — No secret-store boundary

Accepted. Storage secrets are plaintext request/contract strings held in
browser memory, service memory, or environment variables. Responses happen not
to return the storage token/key, but no opaque reference, encryption-at-rest,
redactor, safe-error, or audit contract exists.

### SP-03 — Plaintext model credentials already reach Obsidian

Accepted as an adjacent security finding. The current personal-settings
contract can serialize `ModelAuthEntry.apiKey` into the Vault. This contradicts
the plan statement that Notion and Obsidian must not become plaintext
credential stores and must be classified before Phase 1 can claim general
secret-store compliance.

### SP-04 — “Test” is a mutation

Accepted. Obsidian testing can scaffold files and Notion testing can create a
database, change schema, and update process configuration. The current endpoint
name and UI language understate the operation's authority and recovery needs.

### SP-05 — Team-directory persistence is read-only/incomplete

Accepted. Both team external adapters can read directory projections, but
neither implements the async, idempotent user/team/membership/project/work-area
writer required for bootstrap or invitation redemption. The domain use cases
remain coupled to synchronous in-memory repositories and are not runtime
composed.

### SP-06 — Reconciliation and conflict guarantees are absent

Accepted. Neither Obsidian nor Notion has the required schema-version stop
policy, expected-revision/CAS write contract, recoverable operation record, or
conflict diagnostics. Existing best-effort and compare-content behavior does
not meet those guarantees.

### SP-07 — Adapter parity is not present

Accepted. Workspace Obsidian supports document writes while Workspace Notion
supports database/schema/manifest operations. Team Obsidian has narrow settings
writes, and Team Notion has no writes. A shared “configured” boolean does not
mean equivalent capability.

### SP-08 — Storage durability and adapter behavior are untested

Accepted. Current direct tests cover generic inbound validation and an
unrelated personal-settings CQRS fallback. No focused adapter, configuration,
restart, redaction, provisioning, malformed-data, partial-failure, or conflict
test was found.

## rejected_or_non_applicable_findings

- Rejected: “`configured: true` proves durable credential storage.” It proves
  only that the current getter sees in-memory or environment strings.
- Rejected: “connection test is read-only.” Both workspace adapter branches
  have external or process-state mutation paths.
- Rejected: “Obsidian empty-file scaffolding is complete provisioning.” It
  creates different incomplete subsets in the team and workspace adapters,
  ignores some failures, and has no schema compatibility check.
- Rejected: “Notion discovery confirms the correct database and parent.”
  Workspace discovery accepts the first broad search result and creation uses
  the first accessible page.
- Rejected: “content comparison is conflict control.” The Notion manifest
  comparison and Obsidian existence/read checks do not make the later write
  conditional on the revision that was read.
- Rejected: “the existing synchronous repositories can directly back external
  storage.” Their contract and use cases are synchronous; Notion and Obsidian
  operations are asynchronous and require idempotent partial-failure handling.
- Non-applicable: the existing agent-runtime SQLite session store is not a
  control-store implementation and must not be imported across module
  boundaries. It is evidence that the repository's Node 22 runtime can use
  `node:sqlite`; its silent no-op fallback
  (`sqlite-session-store.ts:137-149`) is not acceptable for bootstrap,
  authorization, session, invitation, or audit security state.
- Non-applicable: `e2e/tests/workspace/workspace-coordination-projection.test.ts`
  validates view-model projection, not storage persistence or restart
  behavior.

## unresolved_or_stop_findings

### US-01 — Control-store adapter lock remains coordinator-owned

The evidence supports a strict local `node:sqlite` adapter owned by
`@collab/app-admin`: the repository requires Node 22 (`package.json:6-8`) and
already uses `node:sqlite` elsewhere. Fan-in must still lock the DB location,
file permissions, schema/migration policy, transaction boundaries, backup
expectation, and fail-closed startup behavior. Do not reuse the unrelated
agent-runtime adapter or its no-op fallback.

### US-02 — Secret-store key provenance is unresolved

The smallest viable local strategy is encrypted secret records addressed by
opaque IDs, with ciphertext metadata in the control DB and the encryption root
key supplied outside that DB (environment/OS secret facility for the local
release). Fan-in must select key source, rotation/versioning, missing-key
behavior, and whether a production secret manager remains a later adapter.
Storing the root key beside ciphertext or writing plaintext into
Notion/Obsidian is a stop.

### US-03 — Existing personal model API keys conflict with the target

The loop must decide whether personal model credentials are in Phase 1 scope or
a separately owned security migration. Until that decision exists, “no
plaintext credentials in project storage” cannot be claimed. The current Vault
write should not be silently grandfathered.

### US-04 — Obsidian conflict detection capability is unproven

The current client does not expose revision metadata or conditional writes.
Phase 3 must stop if the Local REST API cannot provide a usable ETag/revision or
if a bounded lock/compare protocol cannot reliably detect concurrent changes.
No live mutation was attempted in this review.

### US-05 — Notion parent/database identity must be explicit

The current arbitrary first-result behavior contradicts the accepted target.
Phase 8 provisioning must remain unavailable until an explicit confirmed
parent/database-ID contract and destructive-schema stop behavior are frozen.

### US-06 — Read and provision semantics must be separated

Team empty reads, Workspace Notion reads, and both workspace test branches can
write. Before bootstrap composition, the coordinator must freeze separate
capabilities for read-only connection verification, write-capability sentinel
verification, provision/reconcile, and normal projection read. Otherwise
route authorization and retry semantics remain ambiguous.

### US-07 — Cross-service partial commit has no recovery owner

Team and workspace settings are written and activated through four independent
HTTP calls. Phase 4 will need a server-side prepare/commit/fail record in the
control store. Phase 1 should persist configuration intent and secret
references, but must not claim cross-service bootstrap completion.

## recommended_next_slice

### Control-store and secret-store requirement lock

Fan-in should accept the following evidence-backed requirements:

| Concern    | Minimum requirement                                                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durability | Bootstrap state, selected adapter, non-secret IDs/URLs, grants, sessions, invitation-security state, secret references, and audit events survive process restart.            |
| Atomicity  | Transactional bootstrap claim and invitation compare-and-set; uniqueness for one bootstrap completion and one successful invitation redemption.                              |
| Migration  | Versioned schema with explicit forward migration or startup stop; no silent reset/no-op fallback.                                                                            |
| Secrets    | Opaque secret IDs in control records; authenticated encryption at rest; root key outside the control DB and outside Notion/Obsidian; plaintext bounded to request/use scope. |
| Redaction  | Credential-free status/read DTOs, structured safe diagnostics, explicit log/error redactor, and tests that reject token/key/hash leakage.                                    |
| Audit      | Append-only setup, storage-authority, secret replacement, provisioning, invitation, and session events without plaintext secrets.                                            |
| Recovery   | Durable prepared/committed/failed operation state so team/workspace partial success and external-write retries can reconcile idempotently.                                   |

Recommended adapter decision: a new, strict `node:sqlite` control adapter in
`@collab/app-admin`, plus an admin-owned encrypted local secret adapter backed
by opaque references. This uses the existing Node 22 platform without editing
root workspaces or importing another module's concrete adapter. Production
secret-manager replacement remains behind the same secret port.

### Smallest Phase 1 slice

Owner: `@collab/app-admin`.

1. Define application ports for control transactions, secret put/resolve/
   replace, durable storage configuration metadata, audit append, and safe
   redaction. Keep concrete SQLite/crypto types out of application contracts.
2. Implement a strict local `node:sqlite` control adapter with a versioned
   schema and an encrypted local secret adapter. Startup must fail closed when
   the DB/schema/key is unusable.
3. Characterize restart, atomic bootstrap claim, invitation-style CAS,
   secret-reference resolution, key/version mismatch, redacted DTO/error, and
   transaction rollback. Do not yet remove current routes or compose external
   team writes.
4. Preserve current runtime configuration behind compatibility composition
   until a later bounded slice reads the durable record; do not make team and
   workspace adapters independently own secrets.

Stop if this requires a root workspace/TypeScript/governance edit, concrete DB
types in public contracts, plaintext fixtures/snapshots, or a fail-open
fallback.

### Smallest Phase 2 slice

Owner: `@collab/feature-team-collaboration`.

1. Add storage-neutral asynchronous directory ports for stable-ID reads and
   idempotent upserts of user, team, membership, project, work area, and
   invitation projection data.
2. Adapt only founding, project enrollment, and membership enrollment behind
   compatibility composition; keep existing synchronous repositories until
   each caller migrates.
3. Add contract tests using an in-memory async fake for duplicate retry,
   partial failure/resume, sole-owner invariants, and stable-ID idempotency.
   Hashing, sessions, secrets, and concrete adapter SDK types remain outside
   this phase.

Stop if the migration requires a public root-facade break or if invitation
domain behavior becomes coupled to control-store hashing/session details.

### Smallest Phase 3 slice

Owner: `@collab/feature-team-collaboration` Obsidian outbound adapter, with
`@collab/app-admin` composition only after adapter contracts pass.

1. Extend the Obsidian transport behind a port with delete/sentinel and
   revision-or-conditional-write evidence.
2. Implement schema-version inspection and non-destructive reconciliation for
   all canonical team-directory files, including `agents.collab.yaml`.
3. Implement stable-ID, read-modify-write upserts for team/user/membership/
   project/work-area records with expected-revision conflict diagnostics and
   recoverable partial-operation reporting.
4. Add fake-transport contract cases for empty, existing, malformed, unknown
   version, concurrent conflict, read-only, mid-write failure/retry, and
   sentinel cleanup. Keep Notion writer work deferred to Phase 8.

Stop if unknown versions would be overwritten, concurrent changes cannot be
detected, or sentinel cleanup cannot be guaranteed.

## validation_refs

Read-only discovery performed:

```sh
git status --short
find docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline \
  -maxdepth 1 -type f -print
rg --files apps/components apps/web/react e2e
rg -n "notionToken|obsidianApiKey|StorageConfigService|WorkspaceStorageConfigService" \
  apps/components apps/web/react e2e
rg -n "writeFile|findOrCreate|ensureSchema|revision|conflict|delete" \
  apps/components/core-domain/team-collaboration \
  apps/components/core-domain/workspace
rg -n "TeamRepository|ProjectRepository|FoundTeam|EnrollMember" \
  apps/components/core-domain/team-collaboration \
  apps/components/generic-sub-domain/admin
rg -l "\\bdescribe\\(" \
  apps/components/core-domain/team-collaboration \
  apps/components/core-domain/workspace \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board \
  apps/web/react e2e
orca orchestration dispatch-show --task task_9c2ff855bb58 --json
```

All source inspection used `rg`, `find`, `sed`, `nl`, `wc`, `git status`, or
the read-only dispatch query. No package test, typecheck, build, server,
database, external API, Notion, or Obsidian command was run because the worker
contract allowed only read-only discovery and forbade external mutation.

The relevant current test inventory is itself a finding:

- Team and Workspace inbound tests validate one generic input-binding example,
  not storage (`team-collaboration/test/inbound-contract.test.ts:9-24`,
  `workspace/test/inbound-contract.test.ts:9-25`).
- The admin CQRS test validates default personal agent settings only
  (`query-handlers.test.ts:6-37`).
- The discovered E2E workspace test validates coordination view models, not
  storage (`workspace-coordination-projection.test.ts:16-119`).

## residual_risk

- This was static review. Actual Local REST API conditional-write metadata,
  Notion SDK/API conflict semantics, filesystem permissions, and restart
  behavior remain unexecuted.
- Raw third-party error messages may or may not contain secret material; the
  absence of a redactor means safety cannot be inferred from the inspected
  examples.
- Environment-provided credentials can survive process restart but their
  deployment source, access controls, rotation, and logging behavior were
  outside this lane.
- Team and workspace services are separate processes. A local control DB owner
  does not by itself solve service-to-service coordination; Phase 4 still needs
  a protected coordinator and durable operation state.
- Existing best-effort read paths can mutate external storage before the new
  control plane exists. Authorization and route visibility are covered by the
  auth/security lane, but storage Phase 1 must assume those paths are currently
  sensitive.
- The plaintext personal model-key finding may expand ownership beyond storage
  bootstrap. It must be explicitly accepted, deferred with containment, or
  stopped by fan-in rather than omitted from the Phase 0 decision record.
