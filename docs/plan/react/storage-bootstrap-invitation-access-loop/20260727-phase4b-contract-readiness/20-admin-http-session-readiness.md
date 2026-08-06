# Phase 4B Admin HTTP And Session Readiness

## Decision

The Admin security-control foundation is ready to support a bounded HTTP and
session implementation, but the current runtime is not ready to expose or
enforce that contract.

The smallest safe next implementation is an Admin-owned public bootstrap
status, setup-session projection, opaque normal-session projection, and
capability-gated storage facade. It must compose the existing durable control
store and bootstrap journal, keep the browser from owning setup progress or
authority, and return no credential, setup-token, session-token, recovery
material, secret reference, provider body, or raw exception in a DTO.

Two findings still stop a full Phase 4 completion claim:

1. initial-owner recovery material has no domain, persistence, issuance, or
   delivery contract; and
2. the accepted `COLLAB_AUTH_MODE` and control-key environment inputs are not
   passed by the current strict Turbo environment, so startup wiring needs a
   separately selected root-configuration slice.

This is a read-only readiness result. It does not authorize source
implementation or claim that Phase 4, Phase 5, Phase 6, or Phase 7 is complete.

## Execution Provenance

| Field            | Value                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `execution_mode` | tracked read-only Orca review lane                                                                                                     |
| `executor`       | Codex worker terminal `term_212a35c2-777e-4908-a7ef-1ac70ab03bee`                                                                      |
| `task_ref`       | `task_1102ac78e8b4`                                                                                                                    |
| `dispatch_ref`   | `ctx_8e302d7b77da`                                                                                                                     |
| `started_at`     | `2026-07-27T20:34:20+09:00`                                                                                                            |
| `completed_at`   | `2026-07-27T20:46:00+09:00`                                                                                                            |
| `files_written`  | `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase4b-contract-readiness/20-admin-http-session-readiness.md` only |

The dispatch was verified with
`orca orchestration dispatch-show --task task_1102ac78e8b4 --json` before the
review. No source, test, package, root configuration, generated artifact, or
other report was changed.

## Governing Contract

- The active plan makes coarse `GET /bootstrap/status` public, requires a
  short-lived claimed setup session for bootstrap mutations, keeps team owner
  and `storage:manage` distinct, stores credentials only behind server secret
  adapters, and derives protected actors from normal sessions
  (`storage-bootstrap-invitation-access-loop-plan.md:783-802`).
- Phase 4 requires protected server orchestration, exact-once completion,
  normal-session issuance, recovery material, setup shutdown, and resumable
  pre-completion failure (`storage-bootstrap-invitation-access-loop-plan.md:1570-1615`).
- Phase 5 must not begin routing implementation until status, setup,
  capability, completion, and error DTOs are frozen. Browser state cannot be
  the source of durable setup progress
  (`storage-bootstrap-invitation-access-loop-plan.md:1617-1687`).
- Phase 6 adds invitation redemption and administration only after the Phase 4
  contract lock; it must not leak invitation plaintext
  (`storage-bootstrap-invitation-access-loop-plan.md:1689-1735`).
- Phase 7 later applies the same actor, capability, CSRF/origin, and
  service-identity contract across the wider Admin, Team, Board, RSC, and Web
  caller graph. It rejects URL-prefix bypasses and inconsistent `401`/`403`
  behavior (`storage-bootstrap-invitation-access-loop-plan.md:1737-1790`).
- The accepted Phase 4A result owns one Admin journal with
  `prepared`/`committed`/`failed`, three mandatory steps, bounded receipts,
  revision CAS, and a locally atomic final commit. It explicitly does not
  compose HTTP, Team/Workspace calls, normal sessions, or recovery
  (`../20260727-phase3-reconciliation-phase4a/80-fan-in-report.md`).

## Exact Current Source Evidence

### Route, authentication, and authority evidence

| Current surface     | Exact evidence                                           | Current behavior and authority owner                                                                                                                                        | Plan contradiction                                                                                                |
| ------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `GET /auth/users`   | `admin/adapters/inbound/http/auth.controller.ts:68-75`   | Public controller enumerates users from the Team storage projection.                                                                                                        | Picker enumeration must exist only in explicit `dev-picker` mode.                                                 |
| `GET /auth/session` | `auth.controller.ts:77-86`                               | Reads a browser-supplied `collab_user_id` cookie, then treats a matching Team user as authenticated. Team storage, not the Admin control store, is the effective authority. | A literal user ID is forgeable and is not an opaque, revocable normal session.                                    |
| `POST /auth/login`  | `auth.controller.ts:88-106`                              | Browser selects `userId`; controller writes that ID directly to an HttpOnly cookie for 30 days.                                                                             | The server must derive the actor from an opaque session.                                                          |
| `POST /auth/logout` | `auth.controller.ts:108-113`                             | Clears only the literal-ID cookie; no server session is revoked.                                                                                                            | Logout must revoke the durable normal session before clearing the cookie.                                         |
| Team storage routes | `admin/adapters/inbound/http/admin.controller.ts:50-106` | `GET/POST /admin/storage`, configure, test, and reload have no session, setup-session, permission, origin, or CSRF check.                                                   | Setup mutations need a setup session; ready-state mutations need `storage:manage`.                                |
| Team routes         | `admin/adapters/inbound/http/team.controller.ts:47-214`  | Effective users and teams are accepted from query/body fields, and controllers have no actor guard.                                                                         | Actor identity must come from the session; target IDs remain explicit only where they identify a target resource. |
| App mounting        | `admin/app.module.ts:3-12`                               | Auth, Admin, Team, and local-tools controllers are mounted globally; no security-control module or guard is imported.                                                       | The implemented security-control capability is not on any HTTP path.                                              |
| HTTP startup        | `admin/main.ts:5-10`                                     | CORS allows `origin: '*'`; the server listens directly on `TEAM_PORT` or `3003`.                                                                                            | Credential-changing requests need a selected trusted-origin policy and production cookie policy.                  |

No `/bootstrap/*` controller or route exists. No route reads
`storage:manage`, a setup session, or a durable normal session.

### Durable control, session, and capability evidence

- `BootstrapControlState` already models `uninitialized`, `configuring`,
  `ready`, and `storage-error` with `resumable`/`retryable`
  (`domain/security-control/security-control.ts:5-13`).
- Setup and normal sessions are transport-neutral domain values; normal
  sessions bind an opaque session record to a principal and expiry
  (`security-control.ts:15-29`).
- `storage:manage` is the sole modeled system permission and is not a Team role
  (`security-control.ts:1-3`, `:31-37`).
- `SecurityControlService` can initialize and atomically claim bootstrap,
  look up/revoke setup sessions, issue/look up/revoke/rotate normal sessions,
  and grant/revoke/check `storage:manage`
  (`application/security-control/security-control.service.ts:34-215`).
- SQLite stores only session-token digests, filters revoked/expired setup and
  normal sessions, and stores `storage:manage` independently
  (`adapters/outbound/control-store/sqlite-control-store.ts:251-363`).
- Restart, one-winner claim, session rotation/revocation/expiry, and independent
  storage permission are covered in
  `sqlite-control-store.test.ts:132-294`.

These capabilities are internal only. `application/security-control/index.ts`
exports them inside the source tree, but `admin/inbound.ts`,
`admin/read-model.ts`, the package exports, and composition do not expose or
wire them.

### Bootstrap coordination evidence

- The operation owns a singleton, setup-session binding, digested retry key,
  request fingerprint, stable principal/team/project intent, storage revision
  and secret ID, three mandatory steps, bounded failure state, and safe receipt
  IDs (`domain/security-control/security-control.ts:39-86`).
- Preparation verifies an unexpired setup session and `configuring` state and
  converges only on the same setup session, digest, and fingerprint
  (`sqlite-control-store.ts:418-485`).
- Step writes use revision CAS, preserve an accepted success receipt, and make
  partial success reconciliation-visible (`sqlite-control-store.ts:507-565`).
- Final commit requires all three safe receipts and the same live setup
  session, then atomically marks the operation committed, marks bootstrap
  ready, revokes setup authority, grants `storage:manage`, and appends safe
  audits (`sqlite-control-store.ts:586-673`).
- Generic bootstrap transition is deliberately unable to set `ready`
  (`sqlite-control-store.ts:227-249`).
- Focused tests prove restart preservation, one-winner CAS, retry-only resume,
  premature-commit refusal, local atomic completion/rollback, and no persisted
  raw retry material or provider bodies
  (`sqlite-control-store.test.ts:455-762`).

The journal record is not a Web DTO. It contains internal digests,
fingerprints, setup-session and secret identifiers, revisions, and receipt
identifiers that must remain behind the application boundary.

### Control and secret store evidence

- Schema version 3 owns `bootstrap_control`, setup and normal sessions, system
  permissions, safe audits, encrypted secrets, redacted storage
  configuration, and the bootstrap operation
  (`sqlite-control-database.ts:6-17`).
- The default database location is
  `.collab.artifact/control/admin-control.db`; opening enforces migrations,
  integrity and required-column checks, owner-only permissions, and fail-closed
  errors (`sqlite-control-database.ts:214-296`).
- Encrypted secrets use AES-256-GCM, versioned external keys, opaque IDs, and
  safe metadata; environment configuration requires
  `COLLAB_CONTROL_SECRET_KEY_V<version>`
  (`encrypted-local-secret-store.ts:11-101`).
- Secret values are available only through the `SecretStore` application port;
  status-facing code receives safe metadata, while plaintext reads remain
  bounded to application/request use
  (`application/security-control/ports/secret-store.ts:1-20`).
- `StorageSecurityControlService` persists only a bounded origin/resource and
  opaque secret reference, with revision CAS and safe audit
  (`storage-security-control.service.ts:13-95`).

The accepted adapters are not instantiated anywhere in current production
composition. A repository search finds their constructors only in their own
implementations and tests.

### Current composition and startup evidence

- `TeamRuntimeModule` composes only runtime options, Team storage, personal
  settings, Team read models, and CQRS
  (`composition/runtime/team-runtime.module.ts:14-29`).
- Startup reloads only the current Team storage session
  (`team-runtime.bootstrapper.ts:9-21`).
- `TEAM_STORAGE_PROVIDERS` wires the legacy mutable storage configuration and
  Team storage use cases, not the Admin control store
  (`composition/team-storage/team-storage.providers.ts:26-99`).
- `StorageConfigService` retains provider tokens/keys in process fields with
  environment fallbacks (`storage-config.service.ts:23-83`).
- The current status can include an endpoint URL and `TeamStorageSession`
  stores a raw exception message as `lastError`
  (`storage-config.service.ts:102-109`;
  `team-storage-session.ts:42-80`).
- Root Turbo uses strict environment mode, but its allowlists do not contain
  `COLLAB_AUTH_MODE` or `COLLAB_CONTROL_SECRET_KEY_V1`
  (`turbo.json:1-46`). Direct `start:admin` may receive process environment,
  while the normal Turbo `serve`/`serve:backend` path cannot currently rely on
  those values.

### Current CQRS and DTO evidence

- CQRS handles only legacy Team storage switch/configure/test/reload and
  status query commands (`adapters/inbound/cqrs/team-storage/commands.ts:7-19`,
  `queries.ts:1`, and `command-handlers.ts:20-68`).
- The public `StorageEndpointStatusDto` permits `error?: string` and arbitrary
  `details?: Record<string, unknown>`. Test results permit arbitrary diagnostic
  codes, messages, targets, and discovered maps
  (`domain/storage-endpoint/storage.ts:7-61`).
- `AuthSessionDto` is controller-local and carries only
  `authenticated` plus `userId`, display name, and active Team IDs
  (`auth.controller.ts:29-39`). Web duplicates that type rather than importing
  a frozen Admin read model
  (`apps/web/react/src/application/queries/use-session-query.ts:4-14`).
- `admin/index.ts` re-exports the legacy inbound/read-model/client facade, but
  `package.json` exposes only the package root and `./composition`. There are
  no explicit `./inbound` or `./read-model` package exports
  (`admin/index.ts:1-3`; `admin/package.json:6-17`).

The legacy storage DTOs are useful characterization evidence, not acceptable
bootstrap/session/capability DTOs. Arbitrary detail, discovered, error, or
message fields could relay a provider body or raw exception.

### Web and internal caller evidence

- React always calls `/auth/session`; an unauthenticated response mounts the
  picker, which immediately calls `/auth/users` and can post `/auth/login`
  (`use-session-query.ts:19-77`; `App.tsx:83-154`, `:391-406`).
- The session DTO has no membership roles, selected authorized scope, system
  capability, setup state, or storage-recovery capability. The authenticated
  app therefore cannot distinguish Team owner from `storage:manage`.
- Web reads two separate storage statuses and combines them in the browser
  (`storage-status-resource.ts:13-48`).
- Web sends the same plaintext provider credential to Team and Workspace,
  coordinates both mutations with browser `Promise.all`, and performs
  project-scoped refreshes afterward
  (`save-storage-settings.ts:52-113`, `:116-176`).
- `verifiedNotionToken` and `verifiedObsidianKey` are raw strings in a
  process-wide Zustand store (`pages/preset/store/storage-store.ts:6-27`).
  `StoragePanel` writes successful test values into that store
  (`StoragePanel.tsx:174-182`, `:274-300`).
- Vite routes `/auth` and `/admin` to Admin, while `/team-admin` and
  `/workspace-admin` expose the two legacy storage controllers
  (`apps/web/react/vite.config.ts:58-93`).
- Team RSC reads Admin storage status and its client component posts adapter
  changes directly to Team and Workspace without session or service identity
  (`admin/adapters/inbound/rsc/server/team-rsc.route.tsx:24-65`;
  `rsc/react/storage-selector.tsx:43-69`).
- Board RSC, Plugin Catalog, and Chat Gateway also call Team HTTP using
  caller-supplied target IDs and no service identity
  (`board/composition/rsc/workspace-rsc.composition.ts:16-39`;
  `plugin-catalog/adapters/outbound/http/team-http-activation-reader.ts:9-24`;
  `chat-gateway/adapters/outbound/team-settings/team-settings-client.ts:44-72`).

The wider service caller migration belongs to the serial Phase 7 identity
contract. The Phase 4B storage facade must not create a broad internal-prefix
bypass in the meantime.

### E2E evidence

`rg` over `e2e` source, excluding generated/search knowledge artifacts, finds
no current bootstrap-status, setup-session, durable normal-session,
`storage:manage`, or storage-recovery test. `e2e/package.json:6-17` provides P0
and P1 Vitest commands, but the required bootstrap and authorization matrix has
not been materialized.

## Current Route Compatibility Matrix

| Current route/caller                            | Current contract                                             | Phase 4B disposition                                                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `GET /auth/session`                             | Literal-ID cookie; minimal duplicated DTO                    | Preserve response intent, replace backing authority with opaque durable session, and add server-projected memberships/capabilities. |
| `POST /auth/logout`                             | Clears cookie only                                           | Preserve idempotent response intent; revoke the normal session first, then expire the cookie.                                       |
| `GET /auth/users`                               | Globally enumerates Team users                               | Keep only in explicit local `dev-picker`; session mode returns non-enumerating `404`.                                               |
| `POST /auth/login`                              | Browser selects actor ID                                     | Keep only in explicit local `dev-picker`; it must not be a production fallback.                                                     |
| `GET /admin/storage`                            | Open Team endpoint with arbitrary detail/error               | Do not use as the new browser status contract. Retain temporarily only behind an explicit compatibility adapter while callers move. |
| `POST /admin/storage` and configure/test/reload | Open Team mutations                                          | All browser-accessible mutations must become setup-session or `storage:manage` guarded. No owner-only shortcut.                     |
| Web `/team-admin/*` plus `/workspace-admin/*`   | Browser coordinates two services and sends credentials twice | Replace with one Admin facade; browser receives one safe result and never coordinates durable steps.                                |
| Team RSC storage selector                       | Directly reads/mutates both services                         | Remove the mutation surface or route through an authenticated capability projection before guards are enabled.                      |
| Team/Board RSC and service clients              | No service/on-behalf-of identity                             | Do not grant a prefix exemption. Migrate separately before Phase 7 guards cover their routes.                                       |

## Smallest Safe Public Contract Proposal

### Contract placement

Add transport-neutral inbound types to `admin/inbound.ts` and immutable
projections to `admin/read-model.ts`, then expose explicit
`@collab/app-admin/inbound` and `@collab/app-admin/read-model` subpaths.

Do not expose concrete NestJS, cookie, SQLite, crypto, secret-store, Team
adapter, Workspace client, or operation-journal types. Do not require a new
package-root export. The existing root facade may keep its compatibility
re-exports, but new Web and service consumers should use the explicit
subpaths.

### Public bootstrap status

```ts
export type BootstrapStatusDto =
  | { readonly state: 'uninitialized' }
  | { readonly state: 'configuring'; readonly resumable: boolean }
  | { readonly state: 'ready' }
  | { readonly state: 'storage-error'; readonly retryable: boolean };
```

This is the only public bootstrap read. It contains no revision, timestamp,
operation identifier, receipt, provider resource, principal, secret reference,
diagnostic, or exception text.

### Setup-session projection

```ts
export type SetupRouteDto = 'storage' | 'team' | 'members' | 'review';

export type SetupStepStateDto = 'not-started' | 'pending' | 'succeeded' | 'failed';

export type SafeBootstrapFailureCodeDto =
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export interface SetupFailureDto {
  readonly step: 'team-storage' | 'workspace-storage' | 'first-directory';
  readonly code: SafeBootstrapFailureCodeDto;
  readonly retryable: boolean;
  readonly reconciliationRequired: boolean;
  readonly correlationId: string;
}

export interface SetupProgressDto {
  readonly state: 'configuring';
  readonly route: SetupRouteDto;
  readonly storage: {
    readonly provider?: 'notion' | 'obsidian';
    readonly configured: boolean;
    readonly test: SetupStepStateDto;
    readonly capabilities?: {
      readonly read: boolean;
      readonly write: boolean;
      readonly directoryList: boolean;
      readonly delete: boolean;
    };
    readonly provision: SetupStepStateDto;
  };
  readonly directory: SetupStepStateDto;
  readonly review?: {
    readonly principal: { readonly principalId: string; readonly displayName: string };
    readonly team: { readonly teamId: string; readonly name: string; readonly handle: string };
    readonly project: { readonly projectId: string; readonly name: string };
    readonly provider: 'notion' | 'obsidian';
    readonly invitationCount: number;
  };
  readonly failure?: SetupFailureDto;
}
```

The application projection derives `route` from durable server state. It does
not serialize `BootstrapOperation`. Accepted receipt existence may select a
state, but receipt identifiers, digests, fingerprints, revisions, setup
session IDs, storage secret IDs, and provider bodies remain internal.

The `members` route is present in the frozen DTO so Phase 5 routing remains
stable. Until Phase 6A invitation issuance is implemented, the server skips it
or projects zero optional invitation rows; it must not accept or return
invitation plaintext.

### Normal-session and capability projection

```ts
export type TeamRoleDto = 'owner' | 'member' | 'observer';
export type SystemCapabilityDto = 'storage:manage';
export type TeamCapabilityDto = 'team:members:manage' | 'team:invitations:manage';

export type AuthSessionDto =
  | { readonly authenticated: false }
  | {
      readonly authenticated: true;
      readonly user: {
        readonly userId: string;
        readonly displayName: string;
        readonly activeTeamIds: readonly string[];
      };
      readonly memberships: readonly {
        readonly teamId: string;
        readonly role: TeamRoleDto;
        readonly projectIds: readonly string[];
      }[];
      readonly selectedContext?: {
        readonly teamId: string;
        readonly projectId: string;
      };
      readonly capabilities: {
        readonly system: readonly SystemCapabilityDto[];
        readonly teams: readonly {
          readonly teamId: string;
          readonly values: readonly TeamCapabilityDto[];
        }[];
      };
      readonly expiresAt: string;
    };
```

`owner` remains a Team membership role. It can project Team member/invitation
capabilities for that Team, but it never inserts `storage:manage`.
`storage:manage` comes only from the Admin system-permission store. A storage
administrator without owner role can manage storage and cannot manage Team
members; an owner without `storage:manage` receives `403` from protected
storage operations.

No session ID, session token, setup token, cookie value, secret reference, or
recovery material appears in this DTO.

### Safe storage and error projections

```ts
export interface StorageHealthDto {
  readonly state: 'healthy' | 'degraded' | 'unavailable';
  readonly provider?: 'notion' | 'obsidian';
  readonly configured: boolean;
  readonly retryable?: boolean;
}

export interface StorageAdministrationDto extends StorageHealthDto {
  readonly configurationRevision?: number;
  readonly resource?: {
    readonly kind: 'notion-parent' | 'notion-database' | 'obsidian-vault';
    readonly resourceId: string;
  };
  readonly credentialStored: boolean;
}

export interface SafeOperationResultDto {
  readonly accepted: boolean;
  readonly state: 'succeeded' | 'failed';
  readonly retryable: boolean;
  readonly reconciliationRequired: boolean;
  readonly correlationId: string;
  readonly error?: SafeErrorDto;
}

export interface SafeErrorDto {
  readonly code:
    | 'request.invalid'
    | 'auth.unauthenticated'
    | 'auth.forbidden'
    | 'bootstrap.token-rejected'
    | 'bootstrap.setup-expired'
    | 'bootstrap.phase-conflict'
    | 'bootstrap.revision-conflict'
    | 'storage.unavailable'
    | 'storage.conflict'
    | 'storage.read-only'
    | 'storage.invalid-schema'
    | 'storage.cleanup-required'
    | 'internal.unavailable';
  readonly retryable: boolean;
  readonly correlationId: string;
}
```

`StorageAdministrationDto` deliberately replaces `secretReference` with
`credentialStored`. `SafeErrorDto` has no arbitrary message or details bag.
Localized UI copy maps from bounded codes. Protected server logs may use the
correlation ID, but must separately redact request secrets, provider bodies,
and raw exceptions.

### Exact route, authority, and response contract

| Route                                | Authority and request rule                                                                                                                         | Success                                                                                               | Safe failure                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /bootstrap/status`              | Public, credential-free, rate-limited as needed                                                                                                    | `200 BootstrapStatusDto`                                                                              | `503 SafeErrorDto`; no diagnostics                                                |
| `POST /bootstrap/unlock`             | Public one-time token in request body; exact allowed Origin/Host; rate limited                                                                     | Sets short-lived setup cookie; `200 SetupProgressDto`                                                 | Generic `403 bootstrap.token-rejected` or `409 bootstrap.phase-conflict`          |
| `GET /bootstrap/setup`               | Valid unexpired setup cookie and pre-ready bootstrap                                                                                               | `200 SetupProgressDto`                                                                                | `401 bootstrap.setup-expired` or `409 bootstrap.phase-conflict`                   |
| `POST /bootstrap/storage/test`       | Setup cookie, projected `storage` route, same-origin mutation                                                                                      | `200 SetupProgressDto` with bounded capability booleans; no credential echo or persistence on failure | Bounded storage error                                                             |
| `POST /bootstrap/team`               | Setup cookie and projected `team` route; server assigns stable IDs and persists the safe intent                                                    | `200 SetupProgressDto`                                                                                | `400` validation or `409` conflict                                                |
| `POST /bootstrap/storage/provision`  | Setup cookie, projected `review` route, complete server-held configuration and intent; server coordinates Team/Workspace and records journal steps | `200 SetupProgressDto`                                                                                | Bounded retry/reconciliation state from the journal                               |
| `POST /bootstrap/complete`           | Setup cookie, review route, all mandatory safe receipts; one in-flight request                                                                     | Revokes setup cookie, sets opaque normal-session cookie, returns `204`                                | `409` projected incomplete state; never creates a second first principal          |
| `GET /auth/session`                  | Public introspection; optional valid normal-session cookie                                                                                         | `200 AuthSessionDto`                                                                                  | Network/server error only; invalid cookie projects unauthenticated and is cleared |
| `POST /auth/logout`                  | Optional normal-session cookie; same-origin mutation                                                                                               | Server revokes session, clears cookie, returns `200 { authenticated: false }`                         | Remains idempotent                                                                |
| `GET /admin/storage/status`          | Authenticated membership; redacted health only                                                                                                     | `200 StorageHealthDto`                                                                                | `401`; never returns protected diagnostics                                        |
| `GET /admin/storage/diagnostics`     | Normal session plus `storage:manage`                                                                                                               | `200 StorageAdministrationDto`                                                                        | `401` or `403`                                                                    |
| `POST /admin/storage/test`           | Normal session plus `storage:manage`, same-origin mutation                                                                                         | `200 SafeOperationResultDto`                                                                          | `401`, `403`, or bounded storage error                                            |
| `POST /admin/storage/configure`      | Normal session plus `storage:manage`; credential is request-scope input only                                                                       | `200 StorageAdministrationDto`                                                                        | `401`, `403`, `409`, or bounded storage error                                     |
| `POST /admin/storage/reload`         | Normal session plus `storage:manage`                                                                                                               | `200 SafeOperationResultDto`                                                                          | `401`, `403`, or bounded storage error                                            |
| `POST /admin/storage/recovery/retry` | Normal session plus `storage:manage`; uses server-held configuration/secret                                                                        | `200 SafeOperationResultDto`                                                                          | `401`, `403`, or bounded terminal/retry state                                     |

`401` means no valid setup or normal session. `403` means a valid normal
session lacks the required capability. A Team owner without
`storage:manage` is therefore `403`, not implicitly authorized. `409` covers
phase, revision, idempotency-fingerprint, or non-destructive reconciliation
conflicts. Provider unavailability maps to `503`; invalid schema/read-only and
cleanup-required remain bounded codes and never relay provider text.

Invitation redemption and owner administration routes remain Phase 6A
contracts. They are not silently implemented through bootstrap or
`storage:manage`.

### Cookie and browser-state contract

- Use separate opaque cookies for setup and normal sessions; never reuse
  `collab_user_id` in session mode.
- Both cookies are HttpOnly, bounded to their actual server expiry, use Secure
  in production, and have an explicit SameSite policy. The setup cookie is
  scoped to `/bootstrap`; the normal session is scoped to `/`.
- Cookie contents are random bearer material whose digest is verified against
  the control store. The cookie is transport, not the source of authority:
  current session, membership, selected scope, and permission records are
  revalidated server-side.
- The browser never stores a principal claim, role, capability, setup route,
  accepted receipt, secret reference, or completed-step list as authority.
- Credentials and the one-time bootstrap token live only in the mounted field
  and request. They are cleared after settlement, Back, Cancel, unmount,
  session expiry, logout, terminal error, and forbidden transitions.
- No credential, setup/session token, recovery material, or invitation code is
  returned in a JSON body, query key, route, DOM attribute, Zustand store,
  React Query cache, local/session storage, log, audit, or capture.
- All state-changing browser routes require an exact trusted-origin policy in
  addition to SameSite cookies. The current wildcard CORS startup is not
  acceptable for this surface.

### Server coordination sequence

1. Startup opens the strict Admin control store and secret store and fails
   closed if either configured dependency is unavailable.
2. `unlock` uses `SecurityControlService.claimBootstrap`; only the winning
   setup session receives the HttpOnly setup cookie.
3. Storage test is coordinated by Admin across Team and Workspace. The browser
   does not call those services independently.
4. Only after both services validate does Admin store the credential behind an
   opaque secret reference and persist a redacted configuration.
5. Admin persists a small setup projection/draft in the same control database
   for route selection. This is not a second operation journal and contains no
   secret value, provider body, retry material, or browser-owned progress.
6. After the Team/principal/project intent exists, Admin prepares the existing
   singleton bootstrap operation. External mutations begin only after that
   journal record exists.
7. Admin invokes Team storage, Workspace storage, and first-directory ports,
   mapping each result to the existing bounded receipt/failure vocabulary.
   No distributed transaction is claimed.
8. `complete` extends the local final transaction so the prepared normal
   session digest is persisted with operation commit, bootstrap `ready`, setup
   revocation, and `storage:manage`. The response body is empty; the session
   token is delivered only as an HttpOnly cookie.
9. After an ambiguous/lost completion response, Web refetches public status and
   normal session. It never replays setup from browser memory.

The exact Workspace and Team provider receipt semantics remain dependencies on
the sibling readiness lanes. If either cannot produce a bounded, retry-safe
receipt, step 7 stops.

## Recovery Contract

Two recovery concepts must remain separate.

### Storage failure recovery

The proposed `POST /admin/storage/recovery/retry` is safe for the first Phase
4B source slice:

- a valid normal session and `storage:manage` are mandatory;
- Team owner alone is insufficient;
- it uses the server-held redacted configuration and secret reference;
- it resumes the existing Admin operation/reconciliation state rather than
  creating another journal;
- it returns only safe state, retryability, reconciliation need, and a
  correlation ID;
- success invalidates server projections before Web reloads authorized
  context.

### Initial-owner access recovery

The source has no recovery domain value, table, hash/encryption policy,
one-time issuance use case, controller, route, audit event, revocation rule,
test, or delivery channel. A repository search over Admin security-control and
HTTP source returns no recovery implementation.

The active plan says the first administrator receives recovery material, while
this readiness run forbids returning secrets. Do not guess that a JSON response,
query parameter, DOM display, log line, or persisted receipt is an acceptable
delivery channel.

Until the coordinator selects a non-returning, operator-controlled delivery
model or a separately reviewed one-time secret-delivery exception, initial
owner recovery remains unresolved and blocks a full Phase 4 completion claim.
It does not block implementing coarse status, setup claim/projection, durable
normal-session lookup/logout, capability projection, or storage recovery.

## Likely Implementation Files

### Admin-owned contract and application

- `apps/components/generic-sub-domain/admin/inbound.ts`
- `apps/components/generic-sub-domain/admin/read-model.ts`
- new bounded files under
  `apps/components/generic-sub-domain/admin/application/security-control/ports/inbound/`
  for status, setup progress, session projection, authorization, completion,
  and storage recovery
- a setup-projection/draft extension under
  `apps/components/generic-sub-domain/admin/domain/security-control/` and
  `application/security-control/ports/control-store.ts`
- `application/security-control/bootstrap-coordination.service.ts` for the
  locally atomic normal-session insertion contract, without adding an
  external operation step

### Admin adapters and composition

- new `adapters/inbound/http/bootstrap.controller.ts`
- replace the backing use cases in
  `adapters/inbound/http/auth.controller.ts`
- split or adapt `adapters/inbound/http/admin.controller.ts` into the
  coordinated facade
- new bounded cookie/origin/session/capability adapters under
  `adapters/inbound/http/security/`
- `adapters/outbound/control-store/sqlite-control-database.ts` and
  `sqlite-control-store.ts` for setup projection and atomic completion schema
- new Admin-owned Workspace HTTP adapter behind an Admin application port; it
  must not import `@collab/app-board` because Board already depends on Admin
- new `composition/security-control/**`
- `composition/runtime/team-runtime.module.ts`, `app.module.ts`, and `main.ts`
  for fail-closed startup and trusted-origin configuration
- `package.json` only for explicit package-local `./inbound` and
  `./read-model` exports

### Direct consumers and compatibility callers

- `apps/web/react/src/application/queries/use-session-query.ts`
- new Web bootstrap/setup/status resources and one pure authorized-readiness
  selector
- `apps/web/react/src/App.tsx` in the later serial routing slice
- `apps/web/react/src/application/resources/storage-status-resource.ts`
- `apps/web/react/src/application/workflows/save-storage-settings.ts`
- `apps/web/react/src/pages/preset/store/storage-store.ts`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx`
- Admin Team RSC storage selector files, or removal of that legacy mutation
  surface
- `e2e/tests/**` or `e2e/specs/**` for the frozen P0/P1 contract matrix

Root `turbo.json` is a separate serial configuration slice. It must not be
hidden inside an Admin writer task.

## Required Tests

### Admin focused tests

- public status exposes only the four coarse variants;
- invalid, concurrent, expired, and revoked setup claims are generic and
  one-winner;
- setup cookie is HttpOnly, bounded, path-scoped, and cleared on
  completion/expiry;
- no setup mutation works after `ready`;
- setup projection resumes from control-store state after restart and never
  from client fields;
- normal session cookie lookup, expiry, rotation, logout revocation, and
  response-loss refetch;
- completion inserts the normal-session digest in the same local transaction
  as ready/setup-revoke/permission/audits, with rollback on any local failure;
- session projection keeps Team role and `storage:manage` independent;
- owner without `storage:manage` gets `403` for every protected storage route;
- storage administrator without owner can manage storage but cannot manage
  Team members/invitations;
- status/read DTOs contain no journal digest, fingerprint, session/setup ID,
  receipt ID, secret reference, provider body, raw error, or arbitrary detail;
- exact Origin/Host rejection for state-changing browser routes;
- `dev-picker` mode resolution, invalid-mode startup failure, production
  rejection, and `404` picker routes in session mode;
- internal Workspace client maps bounded outcomes and never creates a
  dependency cycle or leaks provider SDK types.

### Web and E2E tests

- fresh, configuring/resumable, ready, and storage-error startup routes;
- no Team, Workspace, storage, RSC, or revision query before authorized
  readiness;
- direct protected URL performs no protected fetch;
- secrets never enter Zustand, React Query, URL, storage, DOM selectors, or
  captures;
- completion response loss refetches status then session;
- logout and permission changes invalidate identity/capability projections;
- direct API `401` versus `403`, owner/storage-admin cross-product, and
  cross-Team scope denial;
- service restart preserves ready state, normal session, and storage
  authority;
- storage recovery preserves identity and reloads projections;
- no current or newly added E2E fixture contains secret material.

## Validation Commands For A Later Implementation

```sh
npx vitest run apps/components/generic-sub-domain/admin
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/admin run format:check
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
npm --prefix e2e run test:p1
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
npm run typecheck
npm run fitness
```

Package-scoped tests should run before Web/E2E and root checks. Root checks are
required once explicit package exports, cross-module composition, or root
environment configuration changes are selected.

## Compatibility Impact And Migration Needs

| Area                                 | Impact                                     | Migration                                                                                                                                              |
| ------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Current Web session gate             | Additive DTO shape but different authority | Keep the `authenticated` discriminant and current `user` fields; add memberships/capabilities in one serial Web slice.                                 |
| Existing `collab_user_id` cookie     | Intentionally invalid in session mode      | Ignore and expire it; keep only in explicit local `dev-picker`. Never upgrade it to a durable session.                                                 |
| Picker routes                        | Breaking in production/session mode        | Feature-detect only through server mode/status; `404` is expected outside `dev-picker`.                                                                |
| Storage settings Web                 | Intentional security break                 | Hide protected navigation unless `storage:manage`, remove verified-secret Zustand fields, and call one Admin facade.                                   |
| Legacy Team/Workspace storage routes | Existing callers break when guarded        | Migrate Web and Team RSC first; use explicit internal composition/service identity where HTTP remains. No broad prefix exception.                      |
| Admin public package                 | New explicit subpaths                      | Keep current root compatibility facade; new consumers use `./inbound` and `./read-model`.                                                              |
| Operation journal                    | Local schema/application extension         | Preserve existing operation states and three external steps; normal-session persistence is a local commit effect, not a fourth provider step.          |
| Runtime startup                      | Fail-closed behavior is intentional        | Select Admin composition options, auth mode, trusted origins, DB path, and external key inputs; separately update strict Turbo environment allowlists. |
| Phase 5 routing                      | New server projection                      | Web routes from public status plus setup/session projections, never raw journal fields.                                                                |
| Phase 6 invitations                  | Deferred backend dependency                | Keep route/capability names stable but do not expose plaintext or claim implementation.                                                                |
| Phase 7 guards                       | Partial predecessor only                   | Reuse the same actor/capability/error contract; migrate all service callers before broad enforcement.                                                  |

## Stop Conditions And Residual Risks

Stop implementation and return an unresolved finding if any of the following
occurs:

1. Team or Workspace provisioning cannot return a bounded, retry-safe receipt.
2. Existing storage mutations cannot be consistently gated by setup session or
   `storage:manage` without a broad URL-prefix bypass.
3. Normal-session issuance requires a non-atomic gap after bootstrap becomes
   ready.
4. Initial-owner recovery requires returning or persisting secret material in
   a bootstrap receipt, audit, status DTO, browser store, query cache, URL,
   log, or test fixture.
5. The Web must infer setup route or accepted progress from local state or raw
   journal fields.
6. A proposed contract requires an Admin-to-Board package dependency, package
   cycle, new package-root export, or unselected root workspace/configuration
   edit.
7. Provider creation/reconciliation can overwrite unknown existing state. The
   accepted missing-file Obsidian stop remains binding.
8. A route returns arbitrary provider diagnostics, raw exception messages,
   credential fragments, secret references, or provider response bodies.
9. Team owner is used as a substitute for `storage:manage`, or storage
   permission grants Team administration.
10. Production origin, proxy, Secure-cookie, and service-identity behavior
    remains inferred only from the local Vite proxy.

Residual risks after the bounded contract is implemented:

- wider Team/Board/RSC/Chat/Plugin authorization still waits for Phase 7
  service identity;
- invitation redemption/session issuance still waits for Phase 6A;
- initial-owner recovery remains blocked as described above;
- root strict-environment wiring remains coordinator-owned;
- no distributed transaction exists across Admin, Team, Workspace, Notion, or
  Obsidian;
- public status can reveal installation phase, so it must remain coarse and
  non-enumerating.

## Finding Classification

### Accepted findings

1. **A-HTTP-01 — Accept the existing Admin control store and security-control
   services as the authority foundation.** They already provide durable,
   opaque, expiring setup/normal sessions and an independent
   `storage:manage` permission.
2. **A-HTTP-02 — Accept the Phase 4A journal as the sole bootstrap operation
   journal.** Preserve its three external steps, safe receipts, CAS, stable
   IDs, retry state, and local final commit.
3. **A-HTTP-03 — Accept a coarse public status plus protected setup projection.**
   Raw bootstrap/journal records are not public DTOs.
4. **A-HTTP-04 — Accept one Admin storage facade.** The browser must stop
   coordinating Team and Workspace and must never receive a secret reference
   or provider detail bag.
5. **A-HTTP-05 — Accept the capability-bearing normal-session projection.**
   Team role and system permission are separate axes; server checks remain
   authoritative even when the UI hides a control.
6. **A-HTTP-06 — Accept `204` completion plus status/session refetch.** No
   completion DTO returns a token or recovery secret.
7. **A-HTTP-07 — Accept authenticated storage recovery as distinct from
   identity recovery.** It requires `storage:manage` and resumes the existing
   operation/reconciliation state.
8. **A-HTTP-08 — Accept explicit Admin `./inbound` and `./read-model`
   subpaths.** Do not deepen current root-facade coupling.

### Rejected or non-applicable findings

1. **Rejected: current `collab_user_id` is a session.** It is a
   caller-selected identity value and has no server revocation record.
2. **Rejected: Team owner implies storage administrator.** The current source
   explicitly models `storage:manage` separately, and the target matrix
   requires both cross-product cases.
3. **Rejected: the React auth gate protects HTTP.** Direct controller calls
   remain open.
4. **Rejected: legacy `StorageEndpointStatusDto` is a safe public bootstrap
   DTO.** Its arbitrary error/details/diagnostic/discovered fields are not
   bounded against provider or exception leakage.
5. **Rejected: browser `Promise.all` is server coordination.** It provides no
   durable prepare/commit/fail state and can leave split service state.
6. **Rejected: a Team/Workspace route prefix may bypass authorization.**
   Internal callers need explicit composition or service/on-behalf-of
   identity.
7. **Rejected: normal-session or recovery material belongs in an operation
   receipt.** Receipts remain bounded non-secret identifiers.
8. **Non-applicable: Local CLI provider auth is product-user session auth.**
   `/local-tools` manages model-provider CLI processes and needs a separate
   hardening review.
9. **Non-applicable: every target `userId` must disappear.** Target member IDs
   remain valid resource identifiers; only the effective actor must come from
   the session.

### Unresolved findings

1. **U-HTTP-01 — Initial-owner recovery delivery is unmodeled and blocking.**
   The plan requires recovery material, source has no contract, and this run
   forbids returning secrets. A reviewed delivery decision is required before
   full Phase 4 completion.
2. **U-HTTP-02 — Strict runtime environment wiring is outside this lane.**
   Accepted auth-mode and control-key variables are absent from `turbo.json`;
   a serial root-config slice is required before the standard Turbo startup
   path can be claimed.
3. **U-HTTP-03 — Setup-stage persistence is absent.** The existing operation
   cannot by itself project `storage`/`team`/`members`/`review`. Add one
   Admin-owned safe setup projection/draft; do not expose the journal or make
   the browser the progress owner.
4. **U-HTTP-04 — Atomic normal-session insertion is absent from final commit.**
   `SecurityControlService.issueNormalSession` currently uses a separate
   transaction. Completion must extend the local transaction or stop before
   `ready`.
5. **U-HTTP-05 — Trusted origin and production proxy behavior are not proven.**
   Wildcard local CORS and Vite routing are insufficient evidence for Secure
   cookies or CSRF/origin enforcement.
6. **U-HTTP-06 — Compatibility service identity remains unresolved.** Team
   RSC, Board RSC, Plugin Catalog, and Chat Gateway cannot be protected by a
   broad browser-cookie guard or silently exempted. Phase 7 must select their
   identity path.
7. **U-HTTP-07 — Provider receipt readiness is external.** Phase 4B
   implementation remains conditional on the sibling Workspace/Board and
   Notion findings and the accepted Obsidian missing-file stop.
