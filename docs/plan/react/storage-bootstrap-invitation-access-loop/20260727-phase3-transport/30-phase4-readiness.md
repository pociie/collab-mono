# Phase 4 Readiness Audit

## Decision

- Run: `20260727-phase3-transport`
- Audit date: `2026-07-27`
- Result: **not ready for full Phase 4**
- Safe next implementation: **one serial Admin-owned durable bootstrap-operation
  journal slice, after the Phase 3 transport fan-in**
- External provisioning status: **stopped**

The accepted target is still coherent: `@collab/app-admin` owns the durable
cross-runtime process, Team owns first-team/owner/project policy and directory
writes, and Workspace/Board owns workspace-storage provisioning. The repository
does not yet expose the idempotent provisioning contracts needed to compose that
process. The active Phase 3 run is only a transport proof and does not authorize
schema reconciliation or directory writes
(`20260727-phase3-transport/00-execution-contract.md:13-28`,
`:56-68`).

This packet freezes the smallest safe ownership and contract decisions without
claiming that Phase 4 can yet perform external writes.

## Scope And Sources

Reviewed:

- the active plan's accepted decisions, capability ownership, HTTP draft,
  Phase 4 work, stop conditions, and required bootstrap scenarios
  (`storage-bootstrap-invitation-access-loop-plan.md:739-846`,
  `:1029-1178`, `:1534-1578`, `:1988-2000`);
- the accepted Phase 0 control-store, secret-store, auth-mode, and storage
  operation decisions
  (`20260727-phase0-baseline/80-fan-in-report.md:109-195`);
- the accepted Phase 0 storage and auth findings
  (`20260727-phase0-baseline/20-storage-persistence-finding-packet.md:408-465`;
  `20260727-phase0-baseline/10-auth-security-finding-packet.md:198-301`);
- the accepted Phase 1/2 implementation and validation packets
  (`../20260727-phase1-phase2/80-fan-in-report.md:24-115`;
  `../20260727-phase1-phase2/90-implementation-log.md:1-84`;
  `../20260727-phase1-phase2/99-validation-report.md:1-64`);
- the Phase 3 readiness audit and the active bounded transport contract
  (`../20260727-phase1-phase2/30-phase3-obsidian-readiness.md:184-195`,
  `:346-370`, `:421-470`;
  `00-execution-contract.md:1-68`);
- current Admin, Team, Workspace, and Board domain/application/composition/HTTP
  seams listed below.

No live service, configured Vault, Notion workspace, network endpoint, database,
or source test was invoked. The active Phase 3 writer's authorized new transport
files were not present in this worktree at audit time, so this report treats
Phase 3 as in flight rather than accepted.

## Accepted Constraints Carried Forward

1. The browser never coordinates Team and Workspace commits. Admin composition
   owns the cross-runtime process
   (`20260727-phase0-baseline/80-fan-in-report.md:184-195`;
   `storage-bootstrap-invitation-access-loop-plan.md:1056-1064`).
2. External service calls cannot participate in Admin's SQLite transaction.
   Phase 4 therefore needs durable `prepared`, `committed`, and `failed`
   operation state
   (`../20260727-phase1-phase2/80-fan-in-report.md:96-103`).
3. Team and project external writes are idempotent by stable IDs
   (`storage-bootstrap-invitation-access-loop-plan.md:752-763`).
4. Team `owner` and global `storage:manage` remain independent authorities
   (`storage-bootstrap-invitation-access-loop-plan.md:658-663`,
   `:1029-1051`).
5. Setup/session/bootstrap tokens, recovery material, and provider credentials
   are never persisted in plaintext. Only token digests and opaque secret
   references belong in control records
   (`20260727-phase0-baseline/80-fan-in-report.md:135-153`;
   `../20260727-phase1-phase2/80-fan-in-report.md:24-48`).
6. Unknown schema, ambiguous partial success, or an unprovable cleanup fails
   closed. A retry reconciles forward; it does not silently erase an external
   repository
   (`storage-bootstrap-invitation-access-loop-plan.md:1555-1578`).
7. Application coordination stays outside controllers and concrete adapters.
   Application ports contain no NestJS, HTTP, SQLite, crypto, environment, or
   provider SDK types (`docs/architecture/module-operating-model.md:19-45`).

## Current Readiness By Module

### Admin control plane

What is ready:

- The transport-neutral model already includes coarse bootstrap state, setup
  sessions, opaque normal sessions, independent permissions, bounded audit
  vocabulary, opaque secret references, and redacted storage configuration
  (`apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts:1-85`).
- The control-store transaction boundary includes bootstrap CAS, session
  persistence/revocation, permission changes, redacted configuration CAS, and
  audit append
  (`apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.ts:15-99`).
- Claiming a bootstrap token is atomic with setup-session insertion in one
  `BEGIN IMMEDIATE` transaction
  (`apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.ts:87-101`,
  `:146-176`).
- Normal session tokens are opaque and only their digests reach persistence;
  `storage:manage` is a separate grant
  (`apps/components/generic-sub-domain/admin/application/security-control/security-control.service.ts:111-139`,
  `:181-215`).
- Schema version 2 contains bootstrap, setup session, normal session,
  permission, audit, encrypted secret, and redacted storage configuration
  tables and fails closed on unsupported versions or integrity/schema errors
  (`apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts:6-16`,
  `:89-116`, `:141-188`, `:200-266`).
- Focused tests already prove restart durability, one-winner claim, bootstrap
  CAS, session expiry/revocation, independent permission, redacted
  configuration CAS, and schema failure
  (`apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.test.ts:48-211`,
  `:211-411`).

What is missing or unsafe:

- No bootstrap-operation model or table records external step receipts,
  idempotency intent, partial success, or `prepared`/`committed`/`failed`
  state. The required table list ends at `storage_configuration`
  (`apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts:6-16`),
  and the control port has no operation methods
  (`apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.ts:69-94`).
- `transitionBootstrap` is a generic revision CAS. It does not enforce
  all-required-steps-succeeded, make `ready` terminal, revoke the setup session,
  grant authority, and persist a completion receipt in one local transaction
  (`apps/components/generic-sub-domain/admin/application/security-control/security-control.service.ts:79-95`).
- Session issue, setup-session revocation, permission grant, storage secret
  replacement, and audit are separate service calls. In particular, secret
  replacement and its audit use separate adapter transactions
  (`apps/components/generic-sub-domain/admin/application/security-control/storage-security-control.service.ts:76-95`);
  the accepted fan-in explicitly forbids presenting that as cross-adapter atomicity
  (`../20260727-phase1-phase2/80-fan-in-report.md:96-103`).
- The security-control capability is intentionally unwired. `AppModule` mounts
  current runtime modules and legacy controllers only
  (`apps/components/generic-sub-domain/admin/app.module.ts:1-12`), and the Admin
  README confirms the control plane is not wired to current auth
  (`apps/components/generic-sub-domain/admin/README.md:63-71`).
- Current auth still uses the literal `collab_user_id` cookie and Team projection
  lookup, not the durable normal-session capability
  (`apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts:16-17`,
  `:54-65`, `:77-113`, `:138-140`).

Conclusion: Admin has the correct durable substrate, but not the Phase 4 process
record or atomic local completion command.

### Team collaboration

What is ready:

- Team owns formation, owner invariants, project enrollment, and asynchronous
  directory language (`apps/components/core-domain/team-collaboration/README.md:11-28`,
  `:50-58`).
- `teamFounded` creates the founder membership as `owner`; a coordinator must
  not call a second owner-enrollment command for the same user
  (`apps/components/core-domain/team-collaboration/domain/team/team.ts:66-81`).
- Phase 2 directory ports define async stable-ID user, team, membership, and
  project upserts (`apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts:5-63`).
- The in-memory contract test proves replace-by-stable-ID behavior, but only for
  the in-memory adapter
  (`apps/components/core-domain/team-collaboration/test/team-directory.test.ts:8-65`).

What is missing or unsafe:

- Existing `FoundTeam` is synchronous and returns a domain aggregate
  (`application/ports/inbound/found-team.ts:5-27`). Its use case performs two
  independent legacy repository saves and optional event publication, with no
  expected revision, operation ID, existing-record equivalence check, or
  partial receipt (`application/use-cases/team-founding/found-team-use-case.ts:9-40`).
- Existing project enrollment is also a synchronous unconditional save
  (`application/ports/inbound/enroll-project.ts:3-11`;
  `application/use-cases/project-enrollment/enroll-project-use-case.ts:6-21`).
  The legacy repository contract exposes `save` but no create-if-absent or CAS
  (`application/ports/outbound/repositories.ts:5-21`).
- The Team composition descriptor exposes storage and read-model capabilities,
  not a first-directory initializer
  (`composition/team/team-read-composition.ts:16-29`, `:58-70`).
- No accepted concrete Notion or Obsidian adapter implements the Phase 2
  directory ports. The current Phase 3 run proves transport only, while
  reconciliation and directory upserts remain explicitly excluded
  (`../20260727-phase1-phase2/80-fan-in-report.md:130-152`;
  `00-execution-contract.md:13-28`).

Conclusion: domain policy and stable-ID vocabulary exist, but there is no
callable, async, idempotent “initialize first user/team/owner/project” inbound
capability. Reusing the legacy synchronous use cases would violate restart and
partial-failure requirements.

### Workspace model and Board runtime

What is ready:

- Workspace owns storage inbound contracts and composition; Board owns the
  runtime HTTP/CQRS/storage adapters
  (`apps/components/core-domain/workspace/README.md:11-26`, `:37-53`;
  `apps/components/generic-sub-domain/board/README.md:11-24`).
- Workspace exposes configure, test, switch, reload, and status use cases
  (`apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts:79-97`),
  and Board composes those operations
  (`apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.providers.ts:34-119`).

What is missing or unsafe:

- The current workspace “test” is not a pure verification contract. Obsidian
  test may initialize Vault structure, and Notion test calls
  `findOrCreateDatabase`, ensures schema, and persists a discovered database ID
  (`apps/components/core-domain/workspace/application/use-cases/test-workspace-storage-use-case.ts:68-108`,
  `:111-157`).
- The workspace storage DTO admits `details?: Record<string, unknown>` and test
  discovery admits `Record<string, string>`
  (`application/ports/inbound/workspace-storage.ts:31-41`, `:63-69`). Those
  unbounded shapes are not acceptable as durable Admin operation records and
  cannot carry credentials or arbitrary provider responses across the boundary.
- Workspace composition exposes no explicit read-only verification,
  write-sentinel, provision/reconcile, idempotency key, expected revision, or
  structured partial receipt
  (`composition/workspace/workspace-storage-composition.ts:50-67`,
  `:69-123`).
- Board's `/admin/storage/test` forwards credential-bearing request fields to
  the existing ambiguous test use case, and `/admin/storage/configure` is a
  separate mutation
  (`apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts:46-61`,
  `:114-175`).
- Workspace's existing Obsidian document writer is evidence of unsafe
  compensation: create/reload are sequential
  (`apps/components/core-domain/workspace/application/use-cases/workspace-storage-writer-use-cases.ts:70-103`).
  The accepted Phase 3 audit found that a sidecar failure can leave an orphan
  and a retry can select a new slug
  (`../20260727-phase1-phase2/30-phase3-obsidian-readiness.md:194-195`).

Conclusion: Board/Workspace has callable storage endpoints but no Phase 4-safe
provisioning collaboration. The current test endpoint must not be relabeled as
verification or provision.

## Exact Ownership And Contract Lock

| Concern                                              | Sole owner                                               | Required contract                                                                                                                                                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durable operation state                              | Admin application/control store                          | Explicit `BootstrapOperation` plus transactional prepare, CAS update, read-by-ID/key, fail, resume, and final commit operations.                                                                                                   |
| Idempotency key                                      | Admin coordinator                                        | High-entropy request key is digested before persistence and bound to a canonical request fingerprint and one setup session. Same key/same intent returns the same operation; same key/different intent is a conflict.              |
| First principal, team, owner membership, and project | Team collaboration                                       | One async inbound `InitializeFirstTeam` capability using stable IDs. It returns bounded per-entity receipts and treats an exact existing record as success; an existing stable ID with different immutable identity is a conflict. |
| Team storage reconcile                               | Team collaboration                                       | Phase 3 reconciliation capability returns bounded schema/revision/entity receipts. It never persists Admin operation state.                                                                                                        |
| Workspace storage reconcile                          | Workspace model, composed by Board                       | Explicit verification, sentinel, and provision/reconcile inbound capabilities with operation ID, expected revision, safe status codes, and bounded receipts.                                                                       |
| Cross-runtime sequencing                             | Admin composition                                        | Calls Team and Workspace ports outside any SQLite transaction and journals each result with revision CAS.                                                                                                                          |
| `storage:manage` grant                               | Admin control store                                      | Granted to the first principal only in the atomic local commit; it is never inferred from Team owner.                                                                                                                              |
| Setup endpoint shutdown                              | Admin bootstrap application policy                       | Every setup mutation checks setup session plus non-ready bootstrap state. Atomic commit makes `ready` terminal and revokes or demotes setup authority. Controllers only map this decision.                                         |
| Normal session                                       | Admin security-control application                       | Opaque session issue/lookup/revoke remains Admin-owned. Completion must define a retry-safe exchange without persisting plaintext tokens.                                                                                          |
| Recovery material                                    | Admin security-control application                       | Versioned high-entropy recovery credential, returned only at issue/reissue; digest, status, timestamps, and revision only in the control store. Exact retry/rotation behavior must be frozen before full completion wiring.        |
| Compensation/reconciliation                          | Admin coordinator, executed through owning service ports | Forward-reconcile the same stable IDs and keep visible partial receipts. Never delete an externally created team/project/repository merely to simulate rollback.                                                                   |

Board does not own the first project: project enrollment is Team domain language
(`apps/components/core-domain/team-collaboration/domain/project/project.ts:5-17`,
`:44-62`). Workspace provisioning prepares storage for that stable project ID.

## Durable Bootstrap Operation Contract

### Required record

Admin should add one bounded record with explicit fields, not a JSON metadata
blob:

```ts
type BootstrapOperationState = 'prepared' | 'committed' | 'failed';
type BootstrapStepState = 'pending' | 'succeeded' | 'failed';

interface BootstrapOperation {
  operationId: string;
  setupSessionId: string;
  idempotencyKeyDigest: string;
  requestFingerprint: string;
  state: BootstrapOperationState;
  revision: number;

  principalId: string;
  principalDisplayName: string;
  teamId: string;
  teamName: string;
  teamHandle: string;
  projectId: string;
  projectName: string;
  storageConfigurationRevision: number;
  storageSecretId: string;

  teamStorage: BootstrapStepState;
  workspaceStorage: BootstrapStepState;
  firstDirectory: BootstrapStepState;
  teamReceiptId?: string;
  workspaceReceiptId?: string;
  failureStep?: 'team-storage' | 'workspace-storage' | 'first-directory' | 'local-commit';
  failureCode?: string;
  retryable?: boolean;
  reconciliationRequired: boolean;

  createdAt: string;
  updatedAt: string;
  committedAt?: string;
}
```

All strings require bounded formats/lengths. Receipt IDs are opaque, safe
identifiers. `failureCode` is a closed vocabulary; provider exception messages,
headers, response bodies, credentials, session tokens, recovery material,
bootstrap tokens, and arbitrary metadata are forbidden.

The operation may use a normalized child table for step receipts instead of
columns, but it must retain the same closed step/type vocabulary and uniqueness.
Do not use `details`, `metadata`, or serialized provider response blobs.

### Required control-store operations

The transport-neutral `ControlTransaction` contract should add:

1. `prepareBootstrapOperation(input)`:
   - requires bootstrap `configuring` and a live matching setup session;
   - creates one record with all stable IDs and explicit normalized intent;
   - enforces unique operation, unique idempotency-key digest, and request
     fingerprint match;
   - returns created, exact-existing, or intent-conflict.
2. `readBootstrapOperation(operationId)` and
   `findBootstrapOperationByIdempotencyKey(digest)`.
3. `compareAndSetBootstrapOperation(input)`:
   - requires expected revision;
   - updates only closed step states, safe receipts, and failure classification;
   - never accepts an arbitrary patch.
4. `resumeBootstrapOperation(input)`:
   - permits `failed` to `prepared` only when `retryable` and uses the same
     operation and stable IDs.
5. `commitBootstrapOperation(input)`:
   - requires all mandatory steps `succeeded`, matching operation revision,
     bootstrap still `configuring`, and matching setup session;
   - in one SQLite transaction marks the operation `committed`, marks bootstrap
     `ready`, grants `storage:manage`, completes setup-session authority, and
     appends safe audits;
   - permits no transition away from `ready` or `committed`.

External async calls never execute inside `ControlStore.transaction`, whose
current contract is deliberately synchronous
(`apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.ts:87-99`).

### Transition rules

```text
absent --prepare once--> prepared
prepared --step CAS----> prepared
prepared --safe error--> failed(retryable true|false, receipts preserved)
failed(retryable) --resume CAS--> prepared
prepared(all succeeded) --atomic local commit--> committed + bootstrap ready
committed --read/replay--> committed
```

Forbidden transitions:

- a second operation for the bootstrap singleton;
- a new operation on retry;
- key reuse with a different request fingerprint;
- `committed -> failed|prepared`;
- `ready -> configuring`;
- clearing a succeeded external receipt without an explicit reconciliation
  result.

## Requested Phase 4 Semantics

### Idempotency and resume

The HTTP adapter may accept `Idempotency-Key`, but the application contract owns
its validation. Require at least 128 bits of entropy, digest it before storage,
and bind it to the setup session and canonical intent. The coordinator allocates
`principalId`, `teamId`, `projectId`, and `operationId` at prepare time and
persists them before any external mutation.

A retry reads the operation, verifies the request fingerprint, skips steps with
accepted success receipts, re-verifies ambiguous outcomes by stable ID, and
executes only pending/failed retryable steps. A process restart follows the same
path; no in-memory cursor is authoritative.

### First owner, team, and project

Add a Team-owned async inbound contract, conceptually:

```ts
interface InitializeFirstTeam {
  conduct(input: {
    operationId: string;
    principal: { userId: string; displayName: string };
    team: { teamId: string; name: string; handle: string };
    project: { projectId: string; teamId: string; name: string };
  }): Promise<{
    receiptId: string;
    user: 'created' | 'matched';
    team: 'created' | 'matched';
    ownerMembership: 'created' | 'matched';
    project: 'created' | 'matched';
  }>;
}
```

It should use the Team domain constructor once: founding already includes the
owner membership. Adapter operations must upsert user, team, membership, and
project by the prepared stable IDs. Exact matches are idempotent success;
immutable identity mismatch is a non-retryable conflict. The operation ID is a
diagnostic/idempotency correlation, not a Team-owned transaction journal.

### Storage verification and provisioning

Team and Workspace each need separate contracts for:

1. credential-free status;
2. read-only verification;
3. uniquely owned write-sentinel verification with cleanup proof;
4. provision/reconcile with stable IDs and expected revision;
5. projection reload/read.

This separation is already locked by Phase 0
(`20260727-phase0-baseline/80-fan-in-report.md:184-195`). A boolean `ok`, an
item count, or an unbounded `discovered` map is not a provisioning receipt.

Secrets may be used in request scope for both capability checks. Only after
both validate may the encrypted secret adapter persist the credential, and the
operation stores only its opaque reference. If secret persistence succeeds but
prepare or external provisioning fails, the journal must expose an inactive
orphan reference for safe reconciliation; it may remove it only after proving
that no operation/configuration references it.

### Atomic local completion, setup shutdown, and authority

The final local transition must be one control-store transaction, not a sequence
of current service methods. It verifies all external receipts and atomically:

- commits the operation;
- sets bootstrap `ready` exactly once;
- grants `storage:manage` to the prepared principal;
- records the completion/session-recovery issuance state;
- removes setup mutation authority;
- appends safe operation, permission, and bootstrap audit events.

Every `/bootstrap/*` mutation checks both the setup session and current bootstrap
state in the application layer. Once `ready`, setup storage/team/invitation/
complete routes return the selected non-enumerating disabled response even if a
previous setup token has not expired. `GET /bootstrap/status` remains public and
coarse.

The current legacy `/admin/storage*` controllers are not evidence of this gate:
they are unguarded and use separate compatibility configuration
(`apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts:59-106`;
`apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts:123-175`).
Phase 4 must not route the new durable secret/configuration through those open
handlers. Broad compatibility-route authorization remains a later guarded
migration, but a new setup route may not bypass the ready-state gate.

### Session and recovery issuance

The repository has no recovery-credential record or application port. Also,
an idempotent completion response cannot replay a lost plaintext normal-session
token or recovery code when only digests are persisted. Full Phase 4 must freeze
one safe completion exchange before HTTP wiring.

Minimum acceptable contract:

- local commit records `completion-exchange-pending` without storing plaintext;
- setup mutation privileges are disabled immediately by `ready`;
- a narrowly scoped, short-lived completion exchange can issue/reissue an
  opaque owner session and versioned recovery material for the committed
  principal;
- reissue rotates/revokes prior material and records only digests;
- the exchange cannot alter storage, team, project, permission, or operation
  intent and expires with a bounded terminal state.

If the implementation instead revokes setup authority and issues tokens in the
same response, it must prove recovery from a committed-but-response-lost case
without persisting plaintext or creating a second administrator. Until one of
these protocols has contract tests, session/recovery completion is a stop
condition, not an implementation detail.

### Compensation and reconciliation

Compensation is forward reconciliation:

- retain the operation and every accepted external receipt;
- re-read by stable IDs after timeout/ambiguous response;
- exact existing state becomes `succeeded`;
- divergent state becomes explicit conflict/reconciliation-required;
- retry only the missing records or schema steps;
- never delete the first user/team/owner/project or external repository merely
  to emulate rollback;
- never activate redacted configuration as normal runtime authority until the
  operation commits;
- expose only safe step/failure codes to setup-session or `storage:manage`
  callers.

The plan's required `team succeeds and workspace fails` scenario must end in a
durable failed operation with Team success preserved, Workspace pending/failed,
and `reconciliationRequired: true`, not bootstrap `ready`
(`storage-bootstrap-invitation-access-loop-plan.md:1988-2000`).

## Dependency Direction And Transaction Ownership

1. **Do not add `@collab/app-admin -> @collab/app-board`.** Board already
   depends on Admin
   (`apps/components/generic-sub-domain/board/package.json:29-33`); the reverse
   dependency would create an app cycle. Admin application should define a
   capability-named outbound provisioning port, while a Board inbound adapter
   implements a stable internal transport. Shared storage-domain language may
   live in `@collab/feature-workspace-model/inbound`, not in either app's
   concrete adapter.
2. **Do not put the journal in Team, Workspace, or Board.** Those owners return
   local receipts; only Admin persists the cross-runtime process. This is
   already locked by the Phase 3 readiness packet
   (`../20260727-phase1-phase2/30-phase3-obsidian-readiness.md:346-370`).
3. **Do not let Admin duplicate Team policy.** First-owner invariants and
   project identity stay behind the Team inbound capability.
4. **Do not let controllers sequence external calls.** HTTP maps setup session,
   idempotency key, body, outcome, and cookie; the Admin application coordinator
   owns sequencing and retry.
5. **Do not claim a distributed transaction.** Admin's SQLite transaction owns
   only journal and local security state. Team and Workspace own their adapter
   CAS/reconciliation. Durable receipts bridge the boundaries.
6. **Do not reuse `StorageSecurityControlService.replaceSecret` as the
   bootstrap transaction.** It deliberately crosses separate secret and audit
   transactions
   (`apps/components/generic-sub-domain/admin/application/security-control/storage-security-control.service.ts:76-95`).
   The Phase 4 journal must make interruption visible and resumable.

## Smallest Serial Implementation Slice

### Phase 4A: Admin durable operation journal only

Start only after the current Phase 3 transport run is accepted or stopped and
its packet is materialized. Use one writer. Do not wire HTTP, Team, Workspace,
Board, cookies, or external adapters in this slice.

Exact files:

1. Modify
   `apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts`
   for the bounded operation/step/failure vocabulary.
2. Modify
   `apps/components/generic-sub-domain/admin/domain/security-control/index.ts`.
3. Modify
   `apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.ts`
   for prepare/read/CAS/resume/commit transactions.
4. Add
   `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts`
   for transport-neutral prepare/update/resume/local-commit decisions.
5. Modify
   `apps/components/generic-sub-domain/admin/application/security-control/index.ts`.
6. Modify
   `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts`
   with one forward schema migration and strict table/column validation.
7. Modify
   `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.ts`.
8. Extend
   `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.test.ts`.
9. Add
   `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.test.ts`
   only if the service scenarios would make the adapter test unfocused.

Required focused tests:

- restart restores every explicit operation field and step receipt;
- one idempotency key plus one bootstrap singleton creates one operation;
- same key/same fingerprint returns the same operation;
- same key/different fingerprint is a safe conflict;
- operation revision CAS has one winner;
- partial Team success plus Workspace failure survives restart;
- retry resumes the same operation and stable IDs;
- non-retryable failure cannot resume;
- commit is rejected until all required steps succeed;
- one local commit atomically marks operation committed/bootstrap ready, grants
  `storage:manage`, disables setup mutation authority, and appends safe audits;
- failure injection rolls back the entire local commit;
- committed and ready states are terminal;
- schema upgrade/unknown version/corruption fail closed;
- database bytes, serialized records, errors, and audit contain no bootstrap
  token, setup token, session token, recovery material, provider credential, or
  arbitrary provider response.

This slice establishes the process owner and local atomic boundary but makes no
claim about external provisioning or session/recovery HTTP.

### Required later serial gates before full coordinator wiring

These are not authorized by Phase 4A:

1. **Team reconciliation gate:** accept the contingent Phase 3 schema/directory
   slice, then add a Team inbound initializer near
   `application/ports/inbound/found-team.ts`, its use case under
   `application/use-cases/team-founding/`, its composition export, and focused
   stable-ID mismatch/partial-retry tests.
2. **Workspace provisioning gate:** add explicit verification/sentinel/
   provision contracts near
   `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts`,
   use cases under `application/use-cases/`, composition exposure in
   `composition/workspace/workspace-storage-composition.ts`, and fake-adapter
   conflict/restart-receipt tests.
3. **Board internal transport gate:** map the Workspace capability through a
   bounded internal controller/CQRS adapter under
   `apps/components/generic-sub-domain/board/adapters/inbound/` and
   `composition/`, with service-identity and safe DTO tests. Do not reuse the
   browser-facing open `/admin/storage/test`.
4. **Admin coordinator gate:** add capability-named Team/Workspace outbound
   ports, adapters, application coordinator tests with failure at every
   boundary, and only then composition.
5. **Session/recovery gate:** freeze and test the response-loss/reissue protocol
   before adding bootstrap/auth HTTP routes.

## Stop Conditions

Stop Phase 4 external composition if any of these remains true:

1. Phase 3 transport is not accepted, or schema reconciliation/directory writer
   remains unauthorized.
2. Team or Workspace provisioning returns only boolean success, item count,
   exception text, or an unbounded details/discovery map.
3. A provider cannot distinguish exact-existing success from conflicting state
   by stable ID and revision.
4. The Admin store cannot distinguish `prepared`, `committed`, and `failed` or
   cannot preserve partial step receipts across restart.
5. Retry allocates a new principal, team, project, operation, database, Vault
   path, or workspace resource.
6. A second transaction owner is introduced in Team, Workspace, or Board.
7. External calls are attempted inside SQLite transactions.
8. Local commit cannot atomically make `ready` terminal, grant
   `storage:manage`, disable setup mutation authority, and commit the operation.
9. A committed-but-response-lost completion cannot recover session/recovery
   issuance without plaintext persistence or duplicate administrator creation.
10. Workspace provision can fail after Team success without a durable,
    visible reconciliation-required state.
11. An unknown schema version, conflict, read-only provider, or unverified
    sentinel cleanup is treated as success.
12. Provider credentials, bootstrap/setup/session tokens, recovery material, or
    provider response bodies enter operation/audit/status/error records.
13. Admin must import Board, an app dependency cycle appears, or concrete
    NestJS/HTTP/SQLite/crypto/provider types enter domain/application contracts.
14. New setup routes become callable after `ready`, including through a
    compatibility alias to the durable configuration.

## Residual Risks And Unresolved Decisions

- Phase 3 transport outcome and its exact safe receipt types are not yet known.
  This audit intentionally does not invent them.
- Notion first-parent/database selection and complete idempotent provisioning
  remain later adapter work; the existing first-accessible-parent behavior is
  not accepted (`20260727-phase0-baseline/20-storage-persistence-finding-packet.md:402-406`).
- Workspace has no accepted revision-safe provisioning adapter. Team transport
  success would not remove that independent stop.
- The completion session/recovery response-loss protocol is not selected. It
  must be decided before HTTP contract freeze.
- Optional initial invitations should be a post-core step using the accepted
  invitation capability. They must not prevent the first administrator from
  reaching committed state unless the product explicitly classifies them as
  mandatory.
- Phase 1's encrypted secret store and control store use separate connections.
  The operation journal can make interruption recoverable, but cannot make
  secret and external writes physically atomic.
- Existing auth, Admin storage, Board storage, team identity selectors, wildcard
  CORS, and internal service identity remain insecure compatibility surfaces.
  This packet does not claim the later Phase 7 authorization migration is done
  (`20260727-phase0-baseline/10-auth-security-finding-packet.md:198-276`).
- Existing personal model credentials remain a separately required migration
  before overall credential-safety completion can be claimed
  (`20260727-phase0-baseline/80-fan-in-report.md:171-182`).

## Validation And Commands

This was a read-only discovery audit except for this report. Commands used:

```sh
orca status --json
orca orchestration dispatch-show --task task_28c9418a6d3f --json
git status --short
find docs/plan/react/storage-bootstrap-invitation-access-loop -maxdepth 2 -type f
rg --files apps/components/{core-domain,generic-sub-domain}
rg -n "<phase, bootstrap, session, storage, idempotency, and reconciliation terms>" \
  docs apps config
nl -ba <selected plan, packet, source, test, package, README, and boundary files>
sed -n '<selected ranges>' <selected plan and packet files>
orca orchestration check --terminal term_b8be3aed-9644-4661-aef4-50779a896d65
```

No source test, typecheck, lint, build, database, server, or external service
command was required for this documentation-only readiness audit.
