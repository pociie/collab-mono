# Phase 4B Workspace And Board Readiness

## Execution Provenance

| Field            | Value                                                               |
| ---------------- | ------------------------------------------------------------------- |
| `execution_mode` | `orca_orchestration_read_only_review`                               |
| Executor         | dispatched Codex worker `term_2c2e2dec-3dbd-4bc8-8870-a9162b99b1f2` |
| Coordinator      | `term_df31f0ae-b52d-49ce-b3a1-7b98f4b810f9`                         |
| Task             | `task_de0b5ac8a624`                                                 |
| Dispatch         | `ctx_8540a4113f01`                                                  |
| Started          | `2026-07-27T20:34:20+09:00`                                         |
| Ended            | `2026-07-27T20:44:00+09:00`                                         |
| Files written    | `10-workspace-board-readiness.md` only                              |

The shared worktree already contained unrelated modified and untracked Team,
Admin, Web, and plan files. This lane did not edit, revert, stage, or format
those files. Workspace and Board production source remained read-only.

## Decision

**Workspace/Board is not ready to satisfy the Admin `workspace-storage` journal
step with its current contracts.**

A bounded provider-neutral provisioning port, deterministic safe receipt, fake
adapter tests, and Board application/CQRS mapping are implementable without
resolving the Obsidian missing-file decision. External composition remains
stopped until all of the following are true:

1. the selected provider can reconcile an exact stable resource without
   overwriting unknown state;
2. Board has an explicitly protected Admin-to-Board invocation boundary;
3. the durable Admin configuration and transient secret handoff can reconstruct
   the Workspace runtime after restart;
4. the provider returns the same bounded receipt for the same Admin operation
   and converged external state;
5. the Obsidian branch returns a bounded stopped result while atomic
   create-if-absent remains unproven.

The current `/admin/storage/test` must not be counted as verification,
provisioning, or a successful Admin journal receipt. It performs external
mutations, returns unbounded diagnostics/discovery, has no operation identity or
revision contract, and is mounted without an authorization guard.

## Ownership And Package Contract

| Concern                                                                        | Current owner                     | Phase 4B boundary                                                                    |
| ------------------------------------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------ |
| Workspace storage business language and provider-neutral application contracts | `@collab/feature-workspace-model` | Own the provisioning request/result, safe receipt, and failure vocabulary.           |
| Provider implementations                                                       | Workspace outbound adapters       | Inspect, reconcile, and re-read provider state; never own the cross-runtime journal. |
| Runtime wiring and transport                                                   | `@collab/app-board`               | Map a protected internal transport to the Workspace inbound capability.              |
| Durable `prepared`/`committed`/`failed` process and step CAS                   | `@collab/app-admin`               | Persist only the accepted `receiptId` on the `workspace-storage` step.               |
| Setup-session and `storage:manage` decisions                                   | `@collab/app-admin`               | Authorize the front-door operation before invoking Board.                            |
| First user/team/owner/project directory                                        | Team collaboration                | Remains the separate `first-directory` journal step.                                 |

The boundary map identifies Workspace as
`@collab/feature-workspace-model` and Board as `@collab/app-board`
(`config/project-structure/module-boundary-map.mjs:151-158`,
`:262-268`). Workspace already has the explicit `./inbound`,
`./read-model`, and `./composition` public surfaces
(`apps/components/core-domain/workspace/package.json:7-33`). The new
provider-neutral vocabulary can therefore use the existing `./inbound` and
`./composition` subpaths; no package-root export, package rename, root
workspace edit, TypeScript-reference edit, or boundary exception is required.

Board already depends on Admin and Workspace
(`apps/components/generic-sub-domain/board/package.json:29-39`). Admin must not
import Board in return, because that would create an app dependency cycle. An
Admin-owned outbound provisioning port and HTTP adapter may use the
Workspace-owned transport-neutral types after a direct feature dependency is
selected; it must not import Board controllers, CQRS classes, or concrete
provider adapters.

## Exact Current Source Evidence

### Workspace inbound and application behavior

- The existing input includes raw Notion and Obsidian credential fields, while
  status permits `details?: Record<string, unknown>` and test results permit
  `discovered?: Record<string, string>`
  (`apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts:31-69`).
- The only storage capabilities are status, configure, test, switch, and reload;
  there is no inspect, write-sentinel, provision/reconcile, expected-revision,
  operation-ID, retry, or receipt port
  (`apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts:79-97`).
- The test use case catches any thrown value and publishes its text in a
  diagnostic (`application/use-cases/test-workspace-storage-use-case.ts:41-64`).
  That is not a safe operation error boundary.
- Obsidian “test” pings, checks initialization, conditionally calls
  `initializeVaultStructure`, lists folders, and loads a snapshot. It returns
  `ok: true` even when initialization is still required but no area IDs were
  supplied (`test-workspace-storage-use-case.ts:68-108`).
- Notion “test” calls `findOrCreateDatabase`, persists a discovered database ID,
  calls `ensureSchema`, and loads a snapshot
  (`test-workspace-storage-use-case.ts:111-157`). Connectivity success is
  therefore mixed with provider creation, schema mutation, process-local
  configuration mutation, and projection reload.
- The composition descriptor exposes only the five legacy operations. Configure
  mutates configuration, reloads, and then returns status; reload optionally
  runs Notion manifest synchronization
  (`composition/workspace/workspace-storage-composition.ts:50-123`).
- Workspace publicly exports the current storage input types through the
  explicit inbound surface (`apps/components/core-domain/workspace/inbound.ts:1-10`)
  and composition through the explicit composition surface
  (`apps/components/core-domain/workspace/composition/index.ts:1-5`).

### Current provider mutation semantics

- Workspace Obsidian initialization uses `fileExists` followed by unconditional
  `writeFile` for `teams.collab.yaml` and `.keep` paths
  (`adapters/outbound/obsidian/workspace-obsidian.adapter.ts:140-167`).
  The underlying client exposes GET and unconditional PUT only
  (`adapters/outbound/obsidian/obsidian-api-client.ts:105-137`,
  `:166-176`). A concurrent writer can win after the existence check; there is
  no accepted atomic create receipt.
- The Workspace Obsidian initializer also writes the Team-owned canonical
  settings filename. It is incompatible with treating the Workspace step as a
  separately owned safe receipt while Team missing-file creation remains
  stopped.
- Workspace Obsidian document creation writes the markdown body and sidecar
  sequentially and returns only after both calls
  (`workspace-obsidian.adapter.ts:169-195`). The use case then reloads the
  projection (`application/use-cases/workspace-storage-writer-use-cases.ts:70-103`).
  There is no partial receipt, stable retry cursor, or cleanup proof.
- Workspace Notion discovery accepts the first database object returned from a
  broad `Collab` search and otherwise selects the first accessible page as a
  parent before creation
  (`adapters/outbound/notion/workspace-notion.adapter.ts:214-270`). Exact parent
  selection, exact existing-resource identity, and concurrent creation safety
  are not proven by the current source.
- Notion `ensureSchema` computes type mismatches but still builds and submits an
  update for missing properties and WorkArea options
  (`workspace-notion.adapter.ts:272-317`). The test use case does not inspect
  `typeMismatches` at all. An incompatible type can therefore coexist with an
  `ok: true` test result.

### Board persistence, runtime, CQRS, and HTTP behavior

- `WorkspaceStorageConfigService` stores the selected adapter and supplied
  credentials in process fields, with environment-variable fallback
  (`apps/components/generic-sub-domain/board/adapters/outbound/storage/runtime-config/workspace-storage-config.service.ts:10-25`,
  `:31-71`). There is no durable Admin configuration resolver and no restart
  contract.
- “Configured” means only that the expected strings are non-empty
  (`workspace-storage-config.service.ts:81-91`). It does not prove credentials,
  write access, schema, or projection readiness.
- `WorkspaceStorageSession` keeps the projection, load timestamp, in-flight
  promise, and last error in memory. Reload converts thrown values to a stored
  error string and normally swallows them
  (`adapters/outbound/storage/workspace-storage-session.ts:35-49`,
  `:90-116`).
- Configure mutates the process fields before reload. Because normal reload does
  not propagate failure, a failed configure can still return HTTP 200 with the
  mutated in-memory configuration and an error-bearing status
  (`composition/workspace-storage/workspace-storage.providers.ts:47-82`;
  `composition/workspace/workspace-storage-composition.ts:76-82`).
- Switch loads before changing the configured adapter
  (`workspace-storage-session.ts:51-54`), but a pre-existing `reloadPromise`
  causes a concurrent request for another adapter to join the old reload
  (`:90-115`). The caller can then set a new adapter without proof that the
  returned snapshot came from it.
- Runtime bootstrap defaults to enabled and performs only a swallowed reload
  (`composition/runtime/workspace-runtime.options.ts:28-44`;
  `composition/runtime/workspace-runtime.bootstrapper.ts:18-21`).
- Board application use cases are pass-through mappers around the Workspace
  legacy operations. Test copies the unbounded discovery and diagnostics into
  an Admin-shaped DTO
  (`application/use-cases/workspace-storage/workspace-storage.use-cases.ts:28-93`).
- Board defines a storage DTO in its own domain
  (`domain/storage-endpoint/storage.ts:1-62`) but the application use case and
  controller import the parallel DTO from `@collab/app-admin`
  (`workspace-storage.use-cases.ts:1-6`;
  `adapters/inbound/http/admin.controller.ts:14-18`). A Phase 4B receipt must not
  create a third copy.
- CQRS commands contain raw credential fields and handlers forward them without
  authorization or policy
  (`adapters/inbound/cqrs/workspace-storage/commands.ts:1-32`;
  `command-handlers.ts:20-61`).
- Board mounts GET status and POST switch/configure/test/reload under
  `/admin/storage*` (`adapters/inbound/http/admin.controller.ts:114-175`).
  `AppModule` registers the controller without a guard
  (`apps/components/generic-sub-domain/board/app.module.ts:1-10`), and the
  process enables wildcard CORS (`apps/components/generic-sub-domain/board/main.ts:5-10`).
  No `UseGuards`, `APP_GUARD`, session, service-identity, setup-session, or
  `storage:manage` check exists in the Board package.
- Status currently exposes endpoint URLs and raw load error text through
  `details` and `error`
  (`composition/workspace-storage/workspace-storage.providers.ts:47-68`).
  That response is not the active plan's coarse public health projection.

### Current callers and coordination

- React reads Team and Workspace storage status directly and merges the results
  in the browser
  (`apps/web/react/src/application/resources/storage-status-resource.ts:13-48`).
  The query has no session/capability enablement condition and retries once
  (`application/queries/use-storage-status-query.ts:4-15`).
- React tests both services with credential-bearing parallel browser requests
  and merges arbitrary diagnostic text/discovery
  (`pages/preset/panels/storage/StoragePanel.tsx:44-169`).
- React saves configuration and switches both services with `Promise.all`, then
  runs authenticated project/session refresh effects
  (`application/workflows/save-storage-settings.ts:52-115`,
  `:118-179`). This is the browser coordinating two external capabilities and
  also assumes a project/session scope that does not exist during initial
  bootstrap.
- The Vite development proxy rewrites `/workspace-admin` directly to Board
  `/admin` (`apps/web/react/vite.config.ts:69-79`). The prefix is routing only;
  it is not authorization.
- Board's public workspace client invokes `/admin/storage/reload` without a
  service credential (`adapters/outbound/http-client/workspace-service-client.ts:213-230`).
- The MCP preset reader directly queries both open status endpoints
  (`apps/agent/collab-agent-mcp/src/tools/preset-tools.ts:57-74`).

### Current tests and validation surface

- Workspace currently has four test files and none mention the storage test use
  case, Workspace storage adapters, or storage composition. The package test run
  passed **4 files / 9 tests**, but it provides no storage provision, retry, or
  receipt evidence.
- Workspace has package-local `test`, `typecheck`, `lint`, and `format:check`
  scripts (`apps/components/core-domain/workspace/package.json:35-43`).
- Board has no test/spec files and no package-local test script; it exposes only
  build, typecheck, lint, and format checks
  (`apps/components/generic-sub-domain/board/package.json:18-27`).

## Current Test, Provision, Persistence, And Retry Semantics

| Capability             | Current behavior                                                                                                                                          | Phase 4B classification                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Credential-free status | Reads process configuration and in-memory snapshot; includes raw error/details fields.                                                                    | Not a safe public or journal projection.                                     |
| “Test” Obsidian        | Pings, may create Team settings and Workspace `.keep` paths, then reloads. A no-area missing scaffold is still `ok: true`.                                | Mutating legacy compatibility operation; reject as verification and receipt. |
| “Test” Notion          | May discover/create a database, mutate schema/options, persist an in-memory ID, and reload. Type mismatches do not force failure.                         | Mutating legacy compatibility operation; reject as verification and receipt. |
| Configure              | Stores credential strings and adapter in Board memory, then reloads; normal reload failure is swallowed.                                                  | Not durable and not suitable for Admin final commit.                         |
| Switch                 | Loads then changes adapter, subject to the shared in-flight reload race.                                                                                  | Not operation-bound or receipt-bearing.                                      |
| Reload                 | Reuses current process config; Notion may also synchronize manifests.                                                                                     | Not a pure read and not a provisioning receipt.                              |
| Persistence            | Provider writes plus process memory/environment fallback.                                                                                                 | Admin secret/configuration is not bound to Board restart.                    |
| Retry                  | Caller repeats the whole legacy request. There is no operation ID, expected revision, exact-match check, accepted-step skip, or bounded ambiguity result. | Unsafe for the Admin journal.                                                |
| Receipt                | Boolean `ok`, item count, arbitrary discovery map, arbitrary diagnostics, and sometimes raw error text.                                                   | Does not meet the Admin `receiptId` contract.                                |
| Authorization          | Browser-callable unguarded routes; wildcard CORS.                                                                                                         | Must not be reused for setup or post-ready management.                       |

## Contradictions Against The Active Plan

| Plan decision                                                                                                              | Current contradiction                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Server coordinates Team and Workspace storage test/provision (`storage-bootstrap-invitation-access-loop-plan.md:795-799`). | React coordinates both services in parallel and merges results.                                                 |
| Storage configuration is durable and secret-backed (`:739-743`, `:793-796`).                                               | Board keeps supplied credentials and selection in process fields/environment fallback.                          |
| Setup uses separate test and provision stages (`:808-823`, `:1178-1186`).                                                  | Workspace “test” performs initialization, creation, schema updates, and ID persistence.                         |
| Workspace storage is an Admin-journaled external step (`:1570-1601` and accepted Phase 4A).                                | Workspace/Board returns no receipt ID, operation binding, retryability, reconciliation flag, or revision proof. |
| Setup mutations require a setup session; post-ready mutation requires `storage:manage` (`:1067-1089`).                     | Board has no setup-session, normal-session, permission, or internal-service guard.                              |
| Browser is not the authority and may not refresh project state before it exists (`:700-707`, Phase 5 risk).                | Current save workflow depends on current project/session scope and browser-side sequencing.                     |
| Notion parent/resource selection is explicit (`:754-763`).                                                                 | Workspace picks the first database search result or first accessible page.                                      |
| Unknown or incompatible provider state fails closed.                                                                       | Notion type mismatches do not prevent an `ok: true` test result.                                                |

## Smallest Safe Phase 4B Contract

### Contract separation

Keep the existing legacy operations for identified callers, but do not change
their meaning or count them as bootstrap evidence. Add three explicit
transport-neutral capabilities:

1. `InspectWorkspaceStorage`: read-only identity/schema/access inspection;
2. `VerifyWorkspaceStorageWriteAccess`: a uniquely owned write sentinel with
   proven cleanup, never provider initialization;
3. `ProvisionWorkspaceStorage`: stable-ID reconcile and projection re-read,
   returning a bounded deterministic receipt.

If the first implementation wave must be smaller, implement the types,
provider-neutral provision use case, fake adapters, and Board mapping first.
Provider adapters may remain explicit stopped implementations until their
provider-specific contracts are proven.

### Proposed inbound DTOs

The Workspace inbound surface should own the following shape. Names are
illustrative, but field bounds and union closure are required.

```ts
export type WorkspaceProvisionFailureCode =
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export type WorkspaceProvisionPhase = 'inspect' | 'write-sentinel' | 'reconcile' | 'reload';

export type WorkspaceProvisionDiagnosticCode =
  | 'endpoint-unreachable'
  | 'authentication-rejected'
  | 'write-verification-failed'
  | 'sentinel-cleanup-unproven'
  | 'resource-not-found'
  | 'resource-conflict'
  | 'schema-unknown'
  | 'schema-invalid'
  | 'provider-read-only'
  | 'projection-reload-failed'
  | 'obsidian-create-if-absent-unproven';

export interface ProvisionWorkspaceStorageInput {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: 'notion' | 'obsidian';
  readonly teamId: string;
  readonly projectId: string;
  readonly workAreaIds: readonly string[];
  readonly expectedResourceRevision?: string;
  readonly access:
    | {
        readonly provider: 'notion';
        readonly token: string;
        readonly parentPageId: string;
        readonly documentsDatabaseId?: string;
      }
    | {
        readonly provider: 'obsidian';
        readonly endpointOrigin: string;
        readonly apiKey: string;
      };
}

export interface WorkspaceStorageProvisionReceipt {
  readonly version: 1;
  readonly receiptId: string;
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: 'notion' | 'obsidian';
  readonly resourceKind: 'notion-database' | 'obsidian-vault';
  readonly resourceFingerprint: string;
  readonly schemaRevision: string;
  readonly projectionRevision: string;
  readonly disposition: 'matched' | 'created' | 'reconciled';
}

export type WorkspaceStorageProvisionResult =
  | {
      readonly ok: true;
      readonly receipt: WorkspaceStorageProvisionReceipt;
      readonly diagnostics: readonly WorkspaceProvisionDiagnosticCode[];
    }
  | {
      readonly ok: false;
      readonly phase: WorkspaceProvisionPhase;
      readonly failureCode: WorkspaceProvisionFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly receiptId?: string;
      readonly diagnostics: readonly WorkspaceProvisionDiagnosticCode[];
    };

export interface ProvisionWorkspaceStorage {
  conduct(input: ProvisionWorkspaceStorageInput): Promise<WorkspaceStorageProvisionResult>;
}
```

The `access` object is transient request-scope input resolved by the Admin
secret owner. It must never be stored in Board configuration fields, the
receipt, diagnostics, exceptions, audit, query cache, or operation row.
Provider SDK response types and response bodies do not cross the application
port.

### Receipt construction and Admin compatibility

`receiptId` must be deterministic and opaque, for example:

```text
workspace-receipt-v1-<sha256(canonical safe receipt fields)>
```

The canonical digest input includes only:

- `version`;
- `operationId`;
- `configurationRevision`;
- provider and resource kind;
- a one-way fingerprint of the selected stable provider resource;
- verified schema revision;
- reloaded projection revision;
- disposition.

It excludes timestamps, counts, credentials, secret references, setup/session
tokens, idempotency keys, provider bodies, URLs with credentials, exception
text, and mutable display labels. The same Admin operation and converged
external state therefore return the same `receiptId` after timeout or restart.
Board does not store a receipt journal.

On success, the Admin coordinator records exactly:

```ts
recordStep({
  operationId,
  expectedRevision: adminOperation.revision,
  step: 'workspace-storage',
  state: 'succeeded',
  receiptId: result.receipt.receiptId,
});
```

This matches the accepted Phase 4A contract
(`apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts:28-45`,
`:90-123`) and its closed mandatory step vocabulary
(`admin/domain/security-control/security-control.ts:39-86`). It neither changes
the Team `team-storage` receipt nor claims the later `first-directory` step.

On failure, Board returns only the closed failure code, retryability,
reconciliation flag, bounded phase, optional safe receipt ID, and closed
diagnostic codes. Admin maps the identical failure-code values directly to its
step failure. No exception text is persisted.

### Required retry algorithm

1. Admin allocates and persists the operation, stable team/project IDs,
   configuration revision, secret reference, and request fingerprint before
   calling Board.
2. Board inspects the exact configured resource and supplied expected revision.
3. Exact existing identity and compatible schema converge as `matched`.
4. Divergent stable identity or incompatible schema returns non-retryable
   `conflict` or `invalid-schema` with
   `reconciliationRequired: true`.
5. An absent resource may be created only through a provider operation proven
   not to overwrite a concurrent creator.
6. After an ambiguous response, retry inspects by stable identity before any
   second write. It never blindly creates a new database, Vault path, or
   project resource.
7. Schema reconcile uses provider-appropriate revision/CAS protection and does
   not delete or replace unknown properties/options/files.
8. A write-sentinel succeeds only after both the write and cleanup are proven.
   Unknown cleanup returns `cleanup-required`.
9. Board reloads the selected provider and binds its projection revision into
   the receipt.
10. Admin skips an already succeeded `workspace-storage` step. A failed step
    resumes only when the Admin journal says it is retryable.

The Obsidian provider returns
`obsidian-create-if-absent-unproven` and no success receipt whenever required
state is physically absent. It must not call the legacy initializer or
unconditional PUT in this branch.

## Authorization Boundary

### Initial bootstrap

1. Browser calls an Admin-owned `/bootstrap/storage/*` endpoint.
2. Admin validates the claimed setup session, confirms bootstrap is not
   `ready`, validates the Admin operation/revision, and resolves the secret only
   for the call.
3. Admin invokes a capability-named Workspace provisioning port through an
   authenticated internal adapter.
4. Board validates an exact Admin service identity and intended audience before
   invoking the Workspace use case.
5. Board returns the bounded result; Admin alone records the journal step.

Board must not accept a client-provided principal, role, permission, setup
session, or `storage:manage` claim as authority. The browser setup cookie should
not be forwarded as Board authorization.

### Post-ready storage management

Admin validates the normal session and `storage:manage` before the same internal
capability is invoked. Team ownership alone is insufficient. Read-only members
may receive an Admin-projected redacted health DTO, but they may not call Board
status or diagnostics directly.

### Compatibility routes

The current Board `/admin/storage*` routes are legacy compatibility surfaces.
They are not aliases for bootstrap routes and cannot write the durable Admin
configuration. Before production use they need explicit guards and bounded
responses, but that wider caller migration must be selected with the Admin HTTP
lane. A URL prefix, Vite proxy, CORS origin, or presence of credential fields is
not authorization.

## Exact Likely Implementation Files And Tests

### Provider-neutral Workspace contract slice

| Action | File                                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------- |
| Modify | `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts`                |
| Add    | `apps/components/core-domain/workspace/application/use-cases/provision-workspace-storage-use-case.ts` |
| Modify | `apps/components/core-domain/workspace/composition/workspace/workspace-storage-composition.ts`        |
| Modify | `apps/components/core-domain/workspace/composition/workspace/workspace-read-composition.ts`           |
| Add    | `apps/components/core-domain/workspace/test/workspace-storage-provisioning.test.ts`                   |

If the contract is split into a new inbound file instead of extending the
existing one, also modify
`apps/components/core-domain/workspace/inbound.ts`. Existing
`composition/index.ts` already exports the storage composition file.

Required fake-adapter tests:

- exact existing resource produces `matched`;
- safe creation and reconcile produce a receipt only after re-read;
- the same operation and state produce the same receipt after retry;
- receipt changes when the operation, configuration revision, resource
  fingerprint, or verified revision changes;
- timeout after write re-inspects and does not create a second resource;
- conflict, read-only, unknown schema, invalid schema, and cleanup-unproven
  never become success;
- partial write returns bounded failure and reconciliation state;
- Obsidian absent-resource result performs zero PUT/PATCH;
- diagnostic and serialized result snapshots contain no credential, secret
  reference, setup/session token, idempotency key, provider body, URL credential,
  or exception text.

### Board application and internal transport slice

| Action | File                                                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Modify | `apps/components/generic-sub-domain/board/application/ports/outbound/workspace-storage-operations.ts`                           |
| Add    | `apps/components/generic-sub-domain/board/application/ports/inbound/provision-workspace-storage.ts`                             |
| Add    | `apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.ts`      |
| Modify | `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-storage/commands.ts`                                  |
| Modify | `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-storage/command-handlers.ts`                          |
| Add    | `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-storage.controller.ts`                       |
| Modify | `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.tokens.ts`                            |
| Modify | `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.providers.ts`                         |
| Modify | `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.module.ts`                            |
| Modify | `apps/components/generic-sub-domain/board/app.module.ts` only after the internal guard is present                               |
| Add    | `apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.test.ts` |
| Add    | `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-storage.controller.test.ts`                  |

The internal controller must not be added to `AppModule` before its exact
service-identity guard and safe exception mapper are selected. The Admin HTTP
lane owns the matching caller/identity decision.

Board tests must prove:

- unauthenticated, wrong-service, wrong-audience, and browser-session-only calls
  are rejected;
- the controller cannot authorize a body-provided role or principal;
- credentials reach the application invocation but never the result, logs, or
  mapped errors;
- CQRS/application mapping preserves operation ID, configuration revision,
  receipt, retryability, and reconciliation without an unbounded metadata map;
- repeated internal requests return the same Workspace result;
- legacy `/admin/storage/test` is not invoked by the new path.

### Provider adapter slices

Notion implementation likely touches:

- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts`;
- a new focused
  `apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts`.

It remains conditional on the Notion lane proving explicit parent selection,
exact existing database identity, safe schema reconciliation, and concurrent
creation behavior.

Obsidian implementation is **not authorized** while atomic missing-file
creation is unresolved. Do not modify the Workspace Obsidian initializer or
client merely to make the receipt tests pass. Provider-neutral tests should use
a stopped fake result.

### Admin integration outside this lane

The later Admin writer owns:

- a capability-named Workspace provisioning outbound port;
- a service-identity HTTP adapter to Board;
- setup-session and `storage:manage` front-door guards;
- secret resolution for request scope;
- `recordStep('workspace-storage', ...)` mapping and failure-at-every-boundary
  tests.

Admin must not import `@collab/app-board`, and Board must not persist another
operation journal.

## Validation Commands For The Likely Slice

Run focused proofs first:

```sh
npx vitest run \
  apps/components/core-domain/workspace/test/workspace-storage-provisioning.test.ts
npx vitest run \
  apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.test.ts \
  apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-storage.controller.test.ts
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix apps/components/core-domain/workspace run test
npm --prefix apps/components/core-domain/workspace run lint
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
```

Because the contract crosses module boundaries and existing public subpaths:

```sh
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
npm run typecheck
npm run fitness
```

Once Admin composition and HTTP are selected, also run the focused Admin
coordinator/HTTP tests and:

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
```

## Compatibility And Migration Impact

1. Existing Workspace storage DTOs and Board `/admin/storage*` responses remain
   source-compatible during the first contract slice.
2. The new receipt is additive through Workspace `./inbound` and
   `./composition`; consumers do not need a new package-root import.
3. Existing browser, RSC, Board client, and MCP callers continue using legacy
   routes until the Admin protected DTO fan-in selects their migration.
4. The browser's direct Team/Workspace fan-out must later move behind the
   Admin-owned server coordinator. That is a behavior migration, not a receipt
   compatibility adapter.
5. Board process-local credentials cannot be promoted to durable bootstrap
   state. Existing environment fallback may remain a local-development
   compatibility mode, explicitly isolated from production bootstrap.
6. Board/Admin duplicate storage DTO ownership should not be expanded. The
   protected HTTP fan-in should select one stable runtime projection and map
   legacy callers deliberately.
7. No existing provider state is deleted or overwritten as migration. Unknown
   state returns a stop result and remains operator-visible.

## Stop Conditions And Residual Risks

Stop external composition and return an unresolved finding when:

- any success path returns only a boolean, item count, raw message, unbounded
  map, or provider response;
- a retry can allocate a different Notion database, Vault path, project
  resource, or receipt for the same converged operation;
- absent state requires unconditional PUT, search-then-create without a proven
  conflict boundary, or overwrite of unknown properties/options/files;
- the write sentinel cannot prove cleanup;
- Board must persist credentials or a second operation journal;
- Board cannot rebuild the selected runtime from Admin-owned durable
  configuration after restart;
- the internal endpoint cannot distinguish Admin service identity from a
  browser or another service;
- existing open mutation endpoints are reused as bootstrap aliases;
- raw errors, provider bodies, resource URLs containing credentials, or secrets
  can enter status, diagnostics, receipts, logs, audits, or tests;
- the proposed contract requires Admin to import Board, a package-root export,
  a dependency cycle, root configuration, or a governance exception;
- the Notion lane and source evidence disagree about creation/reconciliation
  safety;
- the Obsidian missing-file decision remains unresolved and the requested
  operation needs creation.

Residual risks:

- Admin currently persists only a receipt ID, so deterministic re-derivation is
  mandatory; there is no Board receipt registry to query.
- The exact transient secret handoff and Board restart configuration resolver
  require fan-in with the Admin HTTP/session lane.
- Exact Notion creation and conflict semantics require the separate Notion
  source/official-documentation lane.
- Existing legacy storage routes, wildcard CORS, browser coordination, raw
  status errors, and process-local configuration remain insecure compatibility
  debt even after provider-neutral receipt types are added.
- Workspace has no current storage-focused tests, and Board has no test
  harness/script. Passing current package checks is not provisioning evidence.

## Finding Classification

### Accepted

| ID       | Finding                                                                                                                             | Consequence                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `WB-A01` | Workspace owns the provider-neutral provision/result/receipt vocabulary; Board composes transport; Admin owns the journal.          | No second journal and no app dependency cycle.                 |
| `WB-A02` | The existing explicit Workspace `./inbound` and `./composition` surfaces can carry an additive contract.                            | No root export or root configuration change.                   |
| `WB-A03` | A deterministic opaque receipt derived from operation-bound safe evidence is compatible with Admin's existing `receiptId` step CAS. | Retry and restart can converge without Board persistence.      |
| `WB-A04` | The provider-neutral contract/use case, fake tests, and Board mapping can be implemented before provider creation is authorized.    | A bounded first writer slice is available.                     |
| `WB-A05` | Existing legacy status/configure/test/switch/reload may remain temporarily for identified callers.                                  | They must be explicitly excluded from bootstrap evidence.      |
| `WB-A06` | Obsidian can return a bounded stopped result without resolving missing-file creation.                                               | Phase 4B contract work does not weaken the accepted Team stop. |

### Rejected Or Non-Applicable

| ID       | Finding                                                                  | Reason                                                                         |
| -------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `WB-R01` | Treat current `/admin/storage/test` as provision.                        | It mutates providers and process config and has no receipt/retry boundary.     |
| `WB-R02` | Store the Workspace receipt journal in Board.                            | Admin is the sole cross-runtime transaction owner.                             |
| `WB-R03` | Persist credentials in Board runtime config for restart.                 | Admin owns secret storage; Board fields are process-local compatibility state. |
| `WB-R04` | Use unconditional Obsidian PUT after existence check.                    | Concurrent overwrite and accepted missing-file stop.                           |
| `WB-R05` | Use first Notion search result/first accessible page as stable identity. | It is not an explicit, conflict-safe target contract.                          |
| `WB-R06` | Let React coordinate Team and Workspace bootstrap.                       | The active plan assigns sequencing and journal updates to Admin.               |
| `WB-R07` | Authorize by `/admin` prefix, CORS, team owner, or body-provided role.   | None proves setup session, service identity, or `storage:manage`.              |
| `WB-R08` | Import Board from Admin or add another root export.                      | It creates a cycle or violates the selected public-surface boundary.           |

### Unresolved

| ID       | Finding                                                                                                            | Owner / required resolution                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `WB-U01` | Exact Notion parent/database create-if-absent and schema CAS semantics.                                            | Notion readiness lane plus coordinator fan-in.                      |
| `WB-U02` | Obsidian atomic create-if-absent.                                                                                  | Existing model-change gate; remain stopped.                         |
| `WB-U03` | Exact Admin-to-Board service identity and internal HTTP error envelope.                                            | Admin HTTP/session lane plus coordinator.                           |
| `WB-U04` | Durable Admin configuration to Board restart/runtime binding without secret duplication.                           | Admin composition and Board runtime contract fan-in.                |
| `WB-U05` | Migration/guard schedule for current browser, RSC, MCP, and Board-client callers.                                  | Protected HTTP/read-model fan-in.                                   |
| `WB-U06` | Whether the bounded receipt object beyond `receiptId` is retained transiently or added to a safe Admin read model. | Coordinator; Admin journal schema must not be guessed by this lane. |

## Validation Performed

| Command                                                                                   | Result                                                 |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `npm --prefix apps/components/core-domain/workspace run test`                             | Passed: 4 files, 9 tests; no storage-focused coverage. |
| `npm --prefix apps/components/core-domain/workspace run typecheck`                        | Passed.                                                |
| `npm --prefix apps/components/generic-sub-domain/board run typecheck`                     | Passed.                                                |
| Read-only `rg`, `nl`, `sed`, package/boundary inspection, and Orca dispatch/status checks | Completed.                                             |

No live Notion workspace, Obsidian Vault, HTTP server, database, browser,
provider mutation, source test modification, build, E2E, root typecheck, or
fitness command was run. Those would not prove the missing receipt and
authorization contracts, and live provider writes are outside this read-only
lane.
