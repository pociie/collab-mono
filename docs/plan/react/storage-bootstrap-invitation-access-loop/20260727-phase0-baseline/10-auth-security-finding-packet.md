# Phase 0 Auth And Security Finding Packet

## execution_provenance

| Field               | Value                                                                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `execution_mode`    | `orca_orchestration` review-only worker lane                                                                                                                                                                                   |
| `executor`          | Codex worker terminal `term_b8be3aed-9644-4661-aef4-50779a896d65`                                                                                                                                                              |
| `task_or_agent_ref` | task `task_831488d18e91`; dispatch `ctx_d44e78989580`                                                                                                                                                                          |
| `started_at`        | `2026-07-27T11:02:54+09:00`                                                                                                                                                                                                    |
| `completed_at`      | `2026-07-27T11:11:23+09:00`                                                                                                                                                                                                    |
| `files_written`     | `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/10-auth-security-finding-packet.md` only                                                                                                    |
| `provenance_check`  | `orca orchestration dispatch-show --task task_831488d18e91 --json` returned the same task, dispatch, assignee terminal, and `dispatched` state before review began. The assigned packet was absent immediately before writing. |

This lane used only read-only discovery commands before materializing this
packet. It did not run tests, start services, mutate external systems, or change
product source, tests, fixtures, configuration, generated artifacts, or the
roadmap.

## evidence_inspected

### Governing evidence

- The shared packet defines this lane at
  `00-shared-evidence.md:28-39`, its non-scope at
  `00-shared-evidence.md:71-79`, the required section contract at
  `00-shared-evidence.md:117-146`, and stop conditions at
  `00-shared-evidence.md:190-200`.
- The selected plan records the current picker and client-supplied identity at
  `storage-bootstrap-invitation-access-loop-plan.md:685-690`, the missing HTTP
  authorization proofs at `:728-736`, and accepted target decisions at
  `:743-767`.
- The target session, capability, compatibility, and Phase 1 contracts are at
  `storage-bootstrap-invitation-access-loop-plan.md:1010-1052`,
  `:1127-1190`, and `:1396-1440`. Phase 7 intentionally owns enforcement and
  dev-picker isolation at `:1700-1749`.
- The repository operating model places policy in application capabilities and
  concrete cookie/storage/runtime mechanisms in adapters
  (`docs/architecture/module-operating-model.md:32-59`) and requires focused
  validation before wider checks (`:140-162`).

### Runtime and browser evidence

- Current authentication implementation:
  `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts:16-140`.
- Admin composition and server startup:
  `apps/components/generic-sub-domain/admin/app.module.ts:3-12` and
  `apps/components/generic-sub-domain/admin/main.ts:5-10`.
- Team actor inputs and endpoints:
  `apps/components/generic-sub-domain/admin/adapters/inbound/http/team.controller.ts:47-214`.
- Team storage endpoints:
  `apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts:50-106`.
- Board storage and command endpoints:
  `apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts:114-287`.
- Board workspace endpoints:
  `apps/components/generic-sub-domain/board/adapters/inbound/http/workspace.controller.ts:47-215`.
- Board composition and startup:
  `apps/components/generic-sub-domain/board/app.module.ts:3-10` and
  `apps/components/generic-sub-domain/board/main.ts:5-10`.
- React auth calls and cache behavior:
  `apps/web/react/src/application/queries/use-session-query.ts:16-77`.
- React startup gate, picker, project setup, and authenticated workspace mount:
  `apps/web/react/src/App.tsx:83-154`, `:160-304`, and `:360-406`.
- Browser proxy routing:
  `apps/web/react/vite.config.ts:58-93`.
- Browser request error classification:
  `apps/web/react/src/application/http/http-client.ts:18-44`.
- Storage mutation workflow:
  `apps/web/react/src/application/workflows/save-storage-settings.ts:52-63`,
  `:76-113`, and `:127-175`.
- Identity-bearing personal/workspace loads:
  `apps/web/react/src/application/resources/personal-settings-resource.ts:20-39`,
  `apps/web/react/src/application/resources/project-workspace-resource.ts:17-42`,
  and
  `apps/web/react/src/application/queries/use-project-workspace-query.ts:18-62`.

### Internal caller evidence

- The shared Team HTTP client calls navigation, dashboard, storage, personal
  settings, work areas, workspace context, plugin settings, and storage reload
  without an authorization or service-identity header:
  `apps/components/generic-sub-domain/admin/adapters/outbound/http-client/team-service-client.ts:64-262`.
- Board RSC constructs direct Team and Workspace service clients and optionally
  takes `VIEWER_USER_ID`:
  `apps/components/generic-sub-domain/board/composition/rsc/workspace-rsc.composition.ts:16-39`.
- Project snapshot RSC accepts `teamId`, `projectId`, and `userId` from the URL
  and forwards them to Team/Workspace services:
  `apps/components/generic-sub-domain/board/adapters/inbound/rsc/server/project-snapshot.route.ts:10-25`.
- Workspace RSC accepts `userId` from the URL or an environment fallback and
  uses it for viewer plugin settings:
  `apps/components/generic-sub-domain/board/adapters/inbound/rsc/server/workspace-rsc.route.tsx:18-65`.
- Team RSC calls Team storage/navigation/dashboard endpoints directly and
  accepts a member-profile `userId` from the URL:
  `apps/components/generic-sub-domain/admin/adapters/inbound/rsc/server/team-rsc.route.tsx:24-65`.
- The team RSC client component posts storage adapter changes directly to Team
  and Workspace `/admin/storage` routes:
  `apps/components/generic-sub-domain/admin/adapters/inbound/rsc/react/storage-selector.tsx:43-69`.
- Plugin Catalog reads an unfiltered user slot map from Team HTTP using the
  supplied user ID:
  `apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/http/team-http-activation-reader.ts:3-24`;
  its composition is confirmed at
  `apps/components/generic-sub-domain/plugin-catalog/engine.ts:19-42`.
- Chat Gateway receives prompt/workflow requests as message bodies
  (`apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts:231-245`),
  uses the request `teamId` and `userId` to prepare runtime material
  (`apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts:82-94`),
  and calls Team agent/personal settings over direct HTTP with no service
  identity
  (`apps/components/generic-sub-domain/chat-gateway/adapters/outbound/team-settings/team-settings-client.ts:44-72`).
- Chat Gateway also reads Workspace dashboard data over unauthenticated direct
  HTTP:
  `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-document/workspace-document-client.ts:24-49`.

### Test and negative-search evidence

- The only Admin package test found is the personal-agent-settings default
  behavior test at
  `apps/components/generic-sub-domain/admin/adapters/inbound/cqrs/personal-workspace-settings/query-handlers.test.ts:1-38`.
- The Team feature's only discovered test validates the found-team inbound
  contract, not authorization:
  `apps/components/core-domain/team-collaboration/test/inbound-contract.test.ts:1-24`.
- Admin, Board, and Web package scripts expose no `test` script
  (`apps/components/generic-sub-domain/admin/package.json:18-27`,
  `apps/components/generic-sub-domain/board/package.json:18-27`,
  `apps/web/react/package.json:6-14`). E2E has test commands
  (`e2e/package.json:6-17`) but its current `tests/` and `specs/` contain no
  auth/session/login/logout/authorization scenario.
- Repository searches found no `UseGuards`, `CanActivate`, `APP_GUARD`,
  `AuthGuard`, `COLLAB_AUTH_MODE`, durable auth-session repository, CSRF guard,
  or service-identity header in the reviewed Admin, Board, Web, and E2E
  surfaces. Outside planning/generated evidence, `collab_user_id` occurs only
  in `auth.controller.ts`.

## current_behavior

### Authentication lifecycle

1. React always requests `GET /auth/session` on app startup
   (`use-session-query.ts:19-29`; `App.tsx:391-406`).
2. The server parses `collab_user_id` as a literal user ID. A missing cookie or
   a user no longer present in the Team storage projection yields
   `{ authenticated: false }`; a present user yields the Team-derived user DTO
   (`auth.controller.ts:41-51`, `:77-86`, `:115-140`).
3. If unauthenticated, React mounts the picker and immediately loads
   `GET /auth/users`. The first returned user is selected by default
   (`App.tsx:83-95`) and the user presses a button that posts that `userId`
   (`App.tsx:143-150`; `use-session-query.ts:44-54`).
4. `POST /auth/login` requires only a Team-storage user ID. It returns a
   user-specific `404` when the ID is unavailable and otherwise stores that ID
   directly in the cookie (`auth.controller.ts:88-105`).
5. The cookie is 30 days, `Path=/`, `SameSite=Lax`, and `HttpOnly`; it has no
   opaque server-side record, rotation, revocation state, or `Secure` attribute
   (`auth.controller.ts:16-17`, `:54-66`).
6. `POST /auth/logout` only overwrites the browser cookie with `Max-Age=0` and
   returns `{ authenticated: false }`; there is no server session to revoke
   (`auth.controller.ts:108-113`).
7. React clears its Query cache on logout (`use-session-query.ts:63-77`). Login
   updates the session cache and invalidates personal/workspace data
   (`:44-60`). Session data may remain fresh for 60 seconds and picker users for
   five minutes (`:19-41`).

This is a development identity selector with limited membership revalidation,
not a durable authentication session. Team-storage removal makes the next
session read unauthenticated, but copying or choosing any existing user ID is
sufficient to act as that user.

### Caller classification

| Caller class                     | Current behavior                                                                                                                    | Evidence and implication                                                                                                                                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public browser                   | Can enumerate users, select any user, obtain the identity cookie, read Team/Workspace data, and invoke Admin mutations.             | Auth routes are mounted with the other unguarded controllers (`admin/app.module.ts:9-12`); Vite proxies `/auth`, `/team`, `/admin`, `/team-admin`, and `/workspace-admin` (`vite.config.ts:69-93`).      |
| Setup                            | No bootstrap status, unlock, setup session, or setup-only controller exists in the reviewed runtime.                                | Current controller inventories are Auth/Team/Admin/LocalTools for Admin (`admin/app.module.ts:3-12`) and Workspace/Admin for Board (`board/app.module.ts:3-10`).                                         |
| Semantically authenticated React | React hides the main app until `/auth/session` says authenticated and then derives its normal `userId` from the response.           | `App.tsx:360-406`. This is UI sequencing only; direct HTTP does not require the cookie.                                                                                                                  |
| Internal RSC                     | Team and Board RSC call Team/Workspace HTTP directly without forwarding a browser session or asserting service identity.            | `team-rsc.composition.ts:13-21`; `workspace-rsc.composition.ts:20-38`.                                                                                                                                   |
| Internal services                | Plugin Catalog and Chat Gateway call user/team/workspace endpoints with caller-provided IDs and no authenticated service principal. | `team-http-activation-reader.ts:9-22`; `team-settings-client.ts:52-63`; `workspace-document-client.ts:29-44`.                                                                                            |
| Dapr/runtime callback            | Board Dapr subscription routes accept event bodies without an HTTP guard.                                                           | `apps/components/generic-sub-domain/board/adapters/inbound/dapr/subscription.controller.ts:8-49`. This is an internal-route compatibility concern for later enforcement, not a browser-session endpoint. |

### Actor and scope inputs

| Input                            | Current source                                 | Current use                                                                                                                                                                           |
| -------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `collab_user_id`                 | Cookie                                         | Sole input to `/auth/session`; value is the actor's user ID (`auth.controller.ts:77-85`).                                                                                             |
| `userId`                         | `/auth/login` JSON body                        | Chooses the effective identity and is written to the cookie (`auth.controller.ts:88-105`).                                                                                            |
| `userId`                         | Team query string                              | Selects personal settings, workspace context, personal agent settings, raw plugin map, and filtered plugin settings (`team.controller.ts:74-95`, `:107-117`, `:144-170`, `:179-207`). |
| `userId`                         | Team PATCH body                                | Selects the personal settings record to mutate (`team.controller.ts:84-95`).                                                                                                          |
| `teamId` and project/mission IDs | Team/Workspace query/body                      | Select resource scope on unguarded read and write handlers (`team.controller.ts:56-142`; `workspace.controller.ts:56-183`; `board/admin.controller.ts:178-287`).                      |
| `userId`, `teamId`, `projectId`  | Board RSC URL                                  | Builds a project snapshot and Team personal context (`project-snapshot.route.ts:10-25`).                                                                                              |
| `userId`                         | Workspace/Team RSC URL or environment fallback | Selects viewer plugin settings or a displayed member profile (`workspace-rsc.route.tsx:48-65`; `team-rsc.route.tsx:55-65`).                                                           |
| `userId`, `teamId`               | Chat WebSocket message                         | Drives Team model/personal settings reads for a prompt (`chat.gateway.ts:231-245`; `prompt-run-runtime-material-readiness.ts:82-94`).                                                 |

The Team workspace projection does not reject a non-member `userId`: it
projects all users, memberships, projects, and work areas for the requested team
and returns a personal context whose role may simply be absent
(`apps/components/core-domain/team-collaboration/domain/team/team-read-model.ts:169-234`).
Thus `userId` currently acts as a projection selector, not an authorization
proof.

### HTTP authorization and security controls

- No reviewed Admin or Board HTTP/RSC controller applies a session,
  membership, owner, observer-read-only, `storage:manage`, service identity, or
  CSRF/origin guard.
- Both HTTP servers enable wildcard CORS
  (`admin/main.ts:5-10`; `board/main.ts:5-10`). Browser calls normally rely on
  same-origin Vite proxying and default `fetch` credentials
  (`vite.config.ts:58-93`; `http-client.ts:18-24`), but the services themselves
  do not enforce an allowed origin.
- Team storage status, adapter switch, credential configuration/test, and reload
  are open (`admin/admin.controller.ts:59-106`).
- Workspace storage status, adapter switch, credential configuration/test, and
  reload are open (`board/admin.controller.ts:123-175`).
- Workspace reads, document creation, diagnostics, graph writes, and mission
  commands are open (`workspace.controller.ts:56-215`;
  `board/admin.controller.ts:178-287`).
- The domain already has team roles and sole-owner invariants
  (`team-policy.ts:3-13`; `team.ts:99-132`), but HTTP handlers do not consult
  those policies, and no current `storage:manage` model was found.

## accepted_findings

### AS-01 — Critical: the current cookie is a forgeable identity assertion, not a session

`collab_user_id` contains the literal user ID, has no server-side session
record, and is accepted after only checking whether the selected ID is present
in Team storage (`auth.controller.ts:54-61`, `:77-105`, `:138-140`). Logout
cannot revoke copied cookies because it only expires the caller's cookie
(`:108-113`). This directly conflicts with the accepted opaque, revocable
session target.

### AS-02 — Critical: storage and workspace mutations have no server authorization

Team and Workspace credential configuration, testing, adapter switching, and
reload are callable without session or `storage:manage` proof
(`admin/admin.controller.ts:59-106`;
`board/admin.controller.ts:123-175`). Board graph/mission writes and workspace
document creation are also unguarded (`board/admin.controller.ts:178-287`;
`workspace.controller.ts:69-110`). React visibility cannot contain direct API
access.

### AS-03 — Critical: caller-supplied identity and scope enable impersonation and cross-scope reads

Team endpoints accept actor-like `userId` from query/body, and the project
snapshot accepts `userId`, `teamId`, and `projectId` from its URL
(`team.controller.ts:74-117`, `:144-207`;
`project-snapshot.route.ts:10-25`). The projection returns team data even when
the supplied user has no matching membership (`team-read-model.ts:169-234`).
The future boundary must distinguish actor identity from a legitimate target
user/resource identifier.

### AS-04 — High: dev-picker routes are always registered and have no mode boundary

`AuthController` always registers `/auth/users` and direct `/auth/login`
(`auth.controller.ts:68-105`), and `AppModule` always mounts it
(`admin/app.module.ts:3-12`). No product-source `COLLAB_AUTH_MODE` or
`dev-picker` check was found. Production and local picker modes therefore
cannot currently be distinguished by code.

### AS-05 — High: internal callers will break under naive cookie guards

Board RSC, Team RSC, Plugin Catalog, and Chat Gateway all use direct HTTP calls
without browser cookies or a service principal. Several also propagate a
caller-provided `userId`
(`workspace-rsc.composition.ts:20-38`;
`team-rsc.composition.ts:13-21`;
`team-http-activation-reader.ts:9-22`;
`team-settings-client.ts:52-63`). Adding a broad cookie guard would either break
these callers or tempt a broad bypass. They need explicit composition ports or
auditable service identity plus an on-behalf-of contract before Phase 7.

### AS-06 — High: CSRF/origin and cookie-hardening controls are incomplete

State-changing browser requests have no explicit CSRF token or Origin/Referer
validation, while both services enable wildcard CORS (`admin/main.ts:5-10`;
`board/main.ts:5-10`). `SameSite=Lax` and `HttpOnly` provide partial protection,
but the cookie has no `Secure` attribute and state mutations do not prove
same-origin intent (`auth.controller.ts:54-66`).

### AS-07 — High: no automated auth/authorization characterization exists

No test covers auth response shapes, cookie attributes, invalid login, logout,
route guards, direct API denial, cross-team scope, or role/capability outcomes.
Admin/Board/Web do not expose package `test` scripts
(`admin/package.json:18-27`; `board/package.json:18-27`;
`web/package.json:6-14`), and current E2E suites contain no auth scenario. This
blocks safe enforcement and makes compatibility regressions likely.

### AS-08 — Medium: auth bypasses the application boundary

The inbound HTTP adapter imports and injects concrete `TeamStorageSession`
directly (`auth.controller.ts:14`, `:69-70`) and performs user projection and
identity decisions inside the controller (`:72-140`). The planned session,
permission, and bootstrap capabilities should be transport-neutral application
ports/use cases, with cookie and persistence details in adapters.

### AS-09 — Medium: identity and permission cache refresh is incomplete by target standards

The session query is fresh for 60 seconds and picker users for five minutes
(`use-session-query.ts:19-41`). Login invalidates only personal settings and
project workspace (`:55-59`). The target requires membership/permission changes
to re-evaluate sessions and invalidates a wider identity/capability cache set;
current behavior cannot provide immediate revocation or permission change
visibility.

## rejected_or_non_applicable_findings

- **Rejected: “Team owner currently implies storage administrator.”** No
  `storage:manage` permission exists in the reviewed runtime, and storage
  handlers consult no role at all. The present behavior is public access, not
  owner-derived access.
- **Rejected: “An empty `/auth/users` response proves a valid empty
  installation.”** The endpoint depends on `TeamStorageSession.ensureFresh()`
  and the current Team projection (`auth.controller.ts:115-135`); an empty
  projection does not distinguish unconfigured, failed, or valid-empty storage.
- **Rejected: “The React auth gate protects the API.”** It only controls which
  React tree mounts (`App.tsx:391-406`). The HTTP controllers independently
  accept direct requests.
- **Non-applicable: Local CLI provider login is product-user
  authentication.** `/local-tools/cli/*` manages local model-provider CLI
  processes, not Collab user sessions
  (`apps/components/generic-sub-domain/admin/adapters/inbound/http/local-tools.controller.ts:24-44`,
  `:127-220`). Its public exposure is a separate hardening concern.
- **Non-applicable: every `userId` field must disappear.** Target-user IDs are
  valid resource identifiers for operations such as member administration.
  What must disappear or be rejected is client control of the effective actor.
  Phase 1 contract work must name actor principal and target resource
  separately.
- **Rejected: Notion or Obsidian should own sessions.** The current auth
  controller reads Team projection data, but the selected plan explicitly
  separates security control records from external project/team storage. This
  lane found no basis to reverse that decision.

## unresolved_or_stop_findings

1. **UAS-01 — Accepted-target contradiction.** Literal-user cookies, globally
   mounted picker routes, open Admin/Board handlers, and caller-supplied actor
   IDs contradict the selected session and authorization target. This is a
   reportable stop finding; no enforcement should be represented as complete
   until the contradiction is resolved with bounded migrations.
2. **UAS-02 — Authentication-mode source is absent.** The repository has no
   implemented `COLLAB_AUTH_MODE` resolution, validation, or production
   default. Do not remove or production-enable picker routes until the mode
   contract and deployment source are selected.
3. **UAS-03 — Browser versus service identity is unresolved.** Existing RSC,
   Plugin Catalog, and Chat Gateway callers have no service principal,
   on-behalf-of claim, or internal composition port. Phase 7 guard enforcement
   must stop if the caller graph is not converted explicitly; broad URL-prefix
   bypasses are unacceptable.
4. **UAS-04 — Durable control-store dependency is outside this lane.** Opaque
   sessions, revocation, setup claims, and permissions require the control-store
   decision owned by fan-in/storage evidence. Phase 1 implementation must stop
   if that decision is not locked or cannot support atomic claims and session
   expiry/revocation.
5. **UAS-05 — Deployed edge exposure is not proven.** This review found the
   local Vite proxy and directly listening Nest servers, but no evidence that
   establishes the complete production gateway, TLS termination, trusted proxy,
   or cookie-security environment. Do not infer production containment from
   local routing.
6. **UAS-06 — Characterization baseline is missing.** The selected Phase 0 plan
   asks for current HTTP characterization, but the shared packet forbids this
   review worker from changing tests. A sole writer must add the tests before
   guard or route-removal work.
7. **UAS-07 — Authorization semantics for non-browser workflows need an owner.**
   Chat Gateway accepts user/team scope through WebSocket bodies and then reads
   Team/Workspace data. The loop excludes broad chat workflow redesign, so the
   minimum authenticated principal propagation contract must be selected
   without shifting authentication ownership into Chat Gateway.

## recommended_next_slice

### Recommended bounded Phase 1 slice: Admin security control-plane contracts

Proceed only after fan-in locks the durable local control-store adapter and
secret-store strategy. Keep the slice inside
`apps/components/generic-sub-domain/admin/{domain,application,adapters,composition}`
plus focused Admin tests. The slice should:

1. Define transport-neutral Admin application contracts for bootstrap state,
   setup-session validation, normal-session issue/lookup/rotation/revocation,
   permission lookup/authorization, and audit publication. Keep principal,
   session, and capability DTOs free of NestJS, React, cookie, database, and
   external-storage types.
2. Define outbound repositories for bootstrap state, opaque sessions,
   permissions, and audit; bind them to the fan-in-selected local control store.
   Store only opaque session IDs and the required hashed/metadata records.
3. Add cookie adapter behavior for `HttpOnly`, `SameSite`, environment-aware
   `Secure`, bounded expiry, and expiration on logout. Make logout revoke the
   server record before clearing the cookie.
4. Preserve `GET /auth/session` and `POST /auth/logout` response intent behind
   the new application capability. Do not remove current `/auth/login` in this
   slice; the plan explicitly keeps it until composition and migration are
   ready (`storage-bootstrap-invitation-access-loop-plan.md:1437-1440`).
5. Add focused characterization/contract tests for current response shapes and
   new session issue, lookup, expiry, rotation, revocation, invalid/missing
   cookie, and logout behavior. Include tests proving that a raw `userId` is not
   a normal-session token.
6. Add the `COLLAB_AUTH_MODE` resolver and contract as a bounded adapter/config
   seam, but defer route isolation/removal and broad guard application to the
   later compatibility slice after internal identities are ready.

Explicitly exclude from this Phase 1 slice:

- Team/Board route guards or `401`/`403` rollout;
- React onboarding or picker UI changes;
- invitation domain/storage writes;
- Board, Chat Gateway, Plugin Catalog, or RSC caller migrations;
- root workspace, TypeScript, CI, deployment, package rename, governance, or
  public-surface changes;
- any broad `/admin`, `/team`, `/workspace`, RSC, Dapr, or WebSocket bypass.

Stop the slice if the selected store cannot support atomic bootstrap claims and
session revocation/expiry, if transport/runtime types leak into application
contracts, if plaintext secrets enter persistence or tests, or if preserving
the current auth response intent requires an unbounded cross-module change.

### Required follow-on compatibility slice before Phase 7

Inventory-backed caller migration must give Board RSC, Team RSC, Plugin
Catalog, and Chat Gateway either an internal composition port or explicit
service identity with a narrowly scoped on-behalf-of principal. Only then add
session, membership, owner, observer-read-only, `storage:manage`, and
CSRF/origin guards one capability at a time.

## validation_refs

### Read-only discovery performed

- `rg` inventories for `/auth`, `/admin/storage`, `/team`, `/workspace`,
  `userId`, `collab_user_id`, guard symbols, auth-mode symbols, session
  repositories, service URLs, and internal HTTP client construction.
- `rg --files` inventories for relevant test/spec files.
- Line-numbered reads of the governing plan/shared packet, Admin/Board/Web
  controllers and composition, RSC routes, HTTP clients, Chat Gateway and
  Plugin Catalog callers, package scripts, and the current tests.
- `git status --short` confirmed the pre-existing untracked plan/run directory;
  no product-source change was present in this lane's scope.
- `orca orchestration dispatch-show --task task_831488d18e91 --json` verified
  active task/dispatch provenance.

### Not run by design

No test, typecheck, build, format, server, network mutation, or external adapter
command was run. The task explicitly limited this worker to read-only discovery
and the shared packet forbids product/test changes. The coordinator can use the
plan's fan-in checks after all packets are materialized.

### Recommended validation for the next writer

1. Focused Admin auth/controller and application contract tests, including
   cookie attributes and server-side revocation.
2. `npm --prefix apps/components/generic-sub-domain/admin run typecheck`
3. `npm --prefix apps/components/generic-sub-domain/admin run lint`
4. A selected test command added to the Admin package or an explicitly scoped
   Turbo/Vitest command.
5. Before Phase 7, direct-API authorization scenarios for public, setup,
   observer, member, owner, storage administrator, cross-team scope, internal
   service identity, and CSRF/origin rejection.
6. After cross-module enforcement, Admin, Board, Web, selected E2E, root
   typecheck, and architecture fitness per the plan's validation ladder.

## residual_risk

- This is static evidence, not a live HTTP capture. Framework defaults,
  deployment proxies, or out-of-repository infrastructure may alter exposure,
  but no reviewed code establishes the required protections.
- The search surface was bounded to auth/session/login/logout, actor inputs,
  Admin/Board HTTP and RSC boundaries, direct Team/Workspace clients, and
  relevant tests. Other indirect callers may exist through generated bundles,
  scripts, gRPC, Dapr, sockets, or external deployments.
- `userId` is used throughout the product as both domain data and an effective
  caller selector. A mechanical removal would break legitimate target-resource
  contracts; each handler needs an actor-versus-target classification.
- Current Team projection behavior can expose a full requested team's users,
  memberships, projects, and work areas even when the supplied user is not a
  member. Guarding only the top-level React route or only `/auth` leaves this
  exposure intact.
- Adding a durable session without immediate authorization guards improves
  identity integrity but does not by itself protect storage or workspace APIs.
  Conversely, adding guards before service identity and characterization tests
  risks breaking RSC, Plugin Catalog, and Chat Gateway.
- The absence of auth E2E coverage means both security regressions and
  compatibility regressions can pass existing focused suites until the
  authorization matrix is materialized as executable tests.
