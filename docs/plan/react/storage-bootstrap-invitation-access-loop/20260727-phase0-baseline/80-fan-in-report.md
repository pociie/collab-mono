# Phase 0 Fan-In Report: Storage Bootstrap And Invitation Access

## Decision Status

- Run ID: `20260727-phase0-baseline`
- Plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Phase: `Phase 0. Baseline And Contract Decision Record`
- Result: `accepted_with_bounded_follow_ups`
- Coordinator: active `develop-front-app` agent
- Fan-in date: `2026-07-27`

This report accepts the Phase 0 evidence and locks the decisions required to
start Phase 1 and Phase 2. It does not claim that authentication, storage
bootstrap, invitations, or onboarding UI are implemented.

## Execution Matrix

| Lane                            | Status                 | Task                | Dispatch           | Output                                                                                   |
| ------------------------------- | ---------------------- | ------------------- | ------------------ | ---------------------------------------------------------------------------------------- |
| Shared evidence                 | `coordinator_executed` | n/a                 | n/a                | `00-shared-evidence.md`                                                                  |
| Auth and security               | `completed`            | `task_831488d18e91` | `ctx_d44e78989580` | `10-auth-security-finding-packet.md`                                                     |
| Storage and persistence         | `completed`            | `task_9c2ff855bb58` | `ctx_595b2c8af170` | `20-storage-persistence-finding-packet.md`                                               |
| Web, Display System, and design | `completed`            | `task_af2643e8f1b6` | `ctx_97538268485d` | `30-web-display-design-finding-packet.md`                                                |
| Fan-in decisions                | `coordinator_executed` | n/a                 | n/a                | this report                                                                              |
| Characterization test writer    | `completed`            | `task_ae5e1d872446` | `ctx_a458dbce68ef` | `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.test.ts` |

All three worker roles produced their required packet and a matching tracked
`worker_done` result. No worker changed product source.

## Accepted Current-State Findings

### Authentication And Authorization

1. The `collab_user_id` cookie is a caller-forgeable identity assertion, not a
   revocable server session.
2. `GET /auth/users` and `POST /auth/login` are globally mounted and currently
   let a browser enumerate and select stored users.
3. Admin, Team, Workspace, Board HTTP/RSC, and storage mutation boundaries do
   not establish a session, membership, capability, CSRF, or trusted service
   identity.
4. Board RSC, Team RSC, Plugin Catalog, and Chat Gateway are compatibility
   callers. Applying a broad cookie guard before migrating them would break
   valid internal flows.
5. Effective actor identity and target-resource identity are currently mixed.
   The target design must derive the actor from a session while retaining
   explicit target IDs where the operation needs them.

### Storage And Persistence

1. Team and Workspace storage configuration is process-local and relies on
   mutable singleton state with environment fallbacks.
2. Browser workflows submit the same plaintext credential to multiple
   services, and activation is not coordinated by a durable prepare/commit
   record.
3. Current connection-test paths can mutate external storage or process state;
   read verification, write-capability verification, provisioning, and normal
   reads are not separate capabilities.
4. Notion provisioning can select an implicit first accessible parent, and
   Obsidian does not yet prove revision-aware conditional writes.
5. Existing Team directory ports are synchronous/read-oriented and cannot
   directly provide asynchronous idempotent Notion/Obsidian writes.
6. Personal model API keys can currently be serialized into Obsidian project
   storage. That behavior conflicts with the target no-plaintext-credential
   rule and cannot be silently grandfathered.

### React, Display System, And Design

1. A fresh installation deadlocks because the unauthenticated user picker
   needs `/auth/users`, while storage setup is reachable only after login.
2. Authentication is the only startup gate. The session DTO has no bootstrap
   state, setup session, selected membership, capability, or authorized
   team/project readiness.
3. Authenticated shell queries can run before a capability-bearing authorized
   scope is ready.
4. Storage settings are visible without a projected `storage:manage`
   capability. Team `owner` must not be used as a substitute.
5. `AdapterCard`, `MaskedTokenField`, and provider-form anatomy are possible
   product-local presentation reuse candidates. The existing
   `StoragePanel` and save/test workflows are not reusable onboarding
   primitives.
6. Display System ownership and public import direction are sound, and the
   canonical/shared/generated CSS copies currently match. Phase 0 does not
   justify a global token change.
7. Accessibility, responsive, stable-selector, and visual-parity evidence is
   incomplete for onboarding.
8. The personal `design-review` manifest reference is broken. The repository
   local Frontend Design Source and Visual Parity loop packages are the
   guaranteed design workflow inputs.

## Rejected Or Narrowed Findings

- The top-level React session branch prevents the full authenticated app from
  mounting before `/auth/session` succeeds. The accepted problem is
  post-session authorized readiness, not unconditional pre-login workspace
  loading.
- The authenticated Storage panel does not fetch while its modal is closed.
  Default-dashboard storage status and other post-session queries remain a
  separate readiness issue.
- Existing Display System mirrors are not currently divergent.
- Display System must not own bootstrap workflow state; Web application
  composition owns startup and onboarding state.
- The existing agent-runtime SQLite session adapter is evidence of Node
  platform support only. It is not reusable as Admin's control store because
  its ownership and fail-open/no-op behavior are incompatible.
- Obsidian empty-file scaffolding and Notion discovery do not prove complete,
  idempotent, conflict-safe provisioning.

## Locked Phase 0 Decisions

### D0-01: Control Store

Phase 1 will use a new strict `node:sqlite` adapter owned by
`@collab/app-admin`.

- Default local path:
  `<workspace-root>/.collab.artifact/control/admin-control.db`.
- An explicit composition option may override the path for tests and
  deployment. Domain and application contracts must not expose SQLite types or
  file paths.
- The containing directory and database file must be owner-only where the
  platform supports POSIX permissions (`0700` directory, `0600` file).
- Schema changes use an integer schema version and explicit forward
  migrations inside a transaction.
- Startup fails closed on an unavailable SQLite runtime, unreadable database,
  unsupported schema version, failed migration, or integrity error. There is
  no in-memory/no-op production fallback and no silent reset.
- Bootstrap claim, invitation claim, session rotation/revocation, permission
  changes, and related audit append operations require explicit transactional
  boundaries.
- Local backup remains an operator-level file backup in this loop; an online
  backup UI is deferred. Recovery must never reset or recreate security state
  silently.

### D0-02: Secret Store

Phase 1 will add an Admin-owned encrypted local secret adapter behind opaque
secret references.

- Ciphertext, nonce, algorithm/key-version metadata, timestamps, and opaque
  secret ID may be stored in the control database.
- The root key must be supplied outside that database. The first local adapter
  accepts `COLLAB_CONTROL_SECRET_KEY_V1` as a base64-encoded 32-byte key.
- Missing, malformed, or unavailable key material fails closed when encrypted
  records are configured or accessed. The application must never generate a
  replacement key silently.
- Authenticated encryption and versioned key metadata are required. A later
  key version may be introduced for read-old/write-new rotation.
- Plaintext is limited to request/use scope, is never returned by status/read
  DTOs, and must be redacted from logs, diagnostics, errors, fixtures, and
  snapshots.
- Production secret-manager integration is a later adapter behind the same
  application port, not a reason to leak secret-manager types into contracts.

### D0-03: Authentication Mode And Dev Picker Migration

`COLLAB_AUTH_MODE` has two accepted values for the migration:

- `session`: secure bootstrap/session behavior; this is the default when the
  variable is absent.
- `dev-picker`: local development compatibility mode; it preserves
  `GET /auth/users` and direct `POST /auth/login`.

Invalid values fail startup. Production deployment must reject
`dev-picker`. In `session` mode, the picker routes return `404` or the same
non-enumerating disabled response. `GET /auth/session` and `POST /auth/logout`
retain their frontend intent while moving to opaque durable sessions. Route
isolation and broad guard rollout remain deferred until compatibility callers
receive an internal composition port or explicit service identity.

### D0-04: Personal Model Credentials

Personal model credential migration is a separately owned security slice, but
it is a required predecessor to claiming the loop's credential-safety
completion criterion.

- Phase 1 defines a secret-port shape that can store these credentials without
  adding personal-settings concepts to the security domain.
- Existing Obsidian serialization remains characterized but is not accepted as
  compliant.
- The later migration must replace serialized plaintext with opaque secret
  references and prove read compatibility or an explicit operator migration.

### D0-05: Storage Operation Semantics

The future Admin storage facade must expose separate application operations:

1. credential-free status/read;
2. read-only connection verification where the provider supports it;
3. explicit write-capability sentinel verification with cleanup evidence;
4. provision/reconcile;
5. normal projection read;
6. durable prepare/commit/fail/reconcile coordination.

The browser must not coordinate Team and Workspace storage commits.

## Exact Parallel Write Scopes

Phase 1 and Phase 2 may proceed concurrently after the Phase 0
characterization test lands. They must use distinct owners and avoid shared
root or Web files.

### Phase 1 Owner: `@collab/app-admin`

Allowed write scope:

- `apps/components/generic-sub-domain/admin/domain/security-control/**`
- `apps/components/generic-sub-domain/admin/application/security-control/**`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/**`
- `apps/components/generic-sub-domain/admin/adapters/outbound/secret-store/**`
- bounded Admin composition files needed to inject these ports;
- focused Admin tests and Admin-local public subpath entries.

Phase 1 first slice:

1. transport-neutral bootstrap, setup-session, normal-session, permission,
   secret, audit, and control-transaction contracts;
2. strict SQLite schema/migration adapter;
3. encrypted local secret adapter;
4. restart, atomic claim, CAS, session expiry/revocation, key failure,
   redaction, and no-plaintext tests.

Excluded from this parallel slice:

- Team/Board/Workspace guards;
- React startup routing;
- current auth route removal;
- RSC, Chat Gateway, or Plugin Catalog caller migration;
- Notion/Obsidian team-directory writes.

### Phase 2 Owner: `@collab/feature-team-collaboration`

Allowed write scope:

- `apps/components/core-domain/team-collaboration/domain/invitation/**`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation/**`
- Team-owned asynchronous directory port contracts;
- in-memory fakes and focused domain/application tests;
- explicit Team `inbound` and `read-model` exports required by the slice.

Phase 2 first slice:

1. invitation value, lifecycle, errors, events, and sole-owner policy;
2. issue, revoke, rotate, claim, redeem, and stuck-claim reconciliation
   application contracts;
3. asynchronous idempotent user/team/membership/project/invitation directory
   ports;
4. in-memory contract tests for duplicate retry, expiry, revoke, owner
   rejection, and lifecycle transitions.

Excluded from this parallel slice:

- hashing, pepper, plaintext invitation codes, sessions, or SQLite;
- concrete Notion/Obsidian writers;
- Admin HTTP controllers;
- React invitation screens.

### Shared And Serial Surfaces

The following remain coordinator/serial ownership:

- root `package.json`, root `tsconfig.json`, workspaces, governance, and CI;
- `apps/web/react/src/App.tsx`, query keys, and global query-client wiring;
- Admin top-level auth controller and app module while Phase 1 internals are
  changing;
- cross-package public exports not already selected above;
- Display System tokens, shared Web kit styles, and generated design mirrors.

If a lane needs one of these surfaces, it must stop and fan in before editing.

## Compatibility Caller Gate

Authorization enforcement must not start until each of these has an accepted
identity path:

| Caller                                | Required migration                                                  |
| ------------------------------------- | ------------------------------------------------------------------- |
| Browser React                         | opaque user session plus capability-bearing authorized scope        |
| Team RSC                              | internal composition port or explicit service/on-behalf-of identity |
| Board RSC                             | internal composition port or explicit service/on-behalf-of identity |
| Plugin Catalog                        | scoped internal reader identity                                     |
| Chat Gateway HTTP/WebSocket workflows | authenticated principal propagation separate from target IDs        |
| Dapr callbacks                        | independently authenticated internal callback policy                |

No broad URL-prefix bypass is accepted.

## Phase 5 Design Source Gate

Before onboarding visual implementation, the Web/design owner must materialize:

1. onboarding design brief and component contract set;
2. server-state-to-route and authorized-query readiness matrix;
3. Display System token-use map and bounded gap list;
4. provider presentation extraction boundary;
5. complete interaction, error, recovery, focus, live-region, keyboard, and
   reduced-motion state matrix;
6. responsive review matrix for narrow, intermediate, and desktop bands,
   crossed with supported theme, font, and type scale;
7. stable `data-component` and `data-slot` selector map with secrets and
   dynamic identities excluded;
8. target/current capture pairs for the Visual Parity loop.

The repository-local Frontend Design Source loop is the source-preparation
mechanism, and the repository-local Visual Parity loop is the review
mechanism. Repairing the personal generated `design-review` reference is a
separate maintenance task.

## Deferred Or Unresolved Findings

- Exact browser/service identity mechanics remain unresolved and block Phase 7
  guard rollout, not Phase 1 contract work.
- Obsidian conditional-write support remains unproven and is a Phase 3 stop
  condition.
- Notion parent/database identity selection remains a Phase 8 provisioning
  stop condition.
- The complete deployment gateway, TLS termination, trusted-proxy, and cookie
  environment remains unproven.
- Phase 4 must freeze bootstrap/session/capability/error HTTP DTOs before the
  final React startup router is written.
- The onboarding visual review matrix and accepted target renders remain a
  Phase 5A prerequisite.

## Phase 0 Exit Gate

The decision portion and characterization baseline of Phase 0 are accepted.
Phase 0 exits when the adjacent implementation and validation reports record
the final command results and the plan lifecycle is moved to `operating`.
