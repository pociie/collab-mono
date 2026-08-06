# Phase 7 Authorization Gap Audit

## Execution Contract

| Field           | Value                                                                    |
| --------------- | ------------------------------------------------------------------------ |
| Phase           | `Phase 7. Authorization Enforcement And Dev-Picker Isolation` readiness  |
| Mode            | Read-only product audit; this report is the only write                   |
| Task            | `task_55bf4e22b612`; dispatch `ctx_d06055ffbffb`                         |
| Worker          | `term_9d21502e-32ec-40a1-aad2-ce5a291904e7`                              |
| Date            | `2026-07-28`                                                             |
| Source priority | Current source and tests, then active plan and accepted Phase 0 evidence |

The worktree already contained extensive Admin, Board, Team, Workspace, Web,
root, and plan changes. This audit treats them as shared in-progress source,
does not revert or edit them, and reports the current combined state rather than
the older Phase 0 snapshot.

## Executive Finding

Phase 7 is **not ready for parallel Admin, Board, and Web writers**. The serial
common contract lock required by the active plan has not materialized, and the
current enforcement is asymmetric:

- Admin bootstrap and auth have opaque setup/normal sessions, exact-origin
  checks on mutations, safe error DTOs, production-disabled dev picker, and
  focused tests.
- Admin Team storage routes now enforce normal session plus
  `storage:manage`; mutations also enforce exact Origin.
- Every broad `/team/**` HTTP route, `/team.rsc`, every browser-facing Board
  HTTP route, `/workspace.rsc`, and `/workspace/project-snapshot` remains
  unauthenticated.
- Board still enables wildcard CORS and has no browser session, membership,
  capability, origin, or safe-error composition.
- RSC, Plugin Catalog, and Chat Gateway callers still provide neither a browser
  session nor an authenticated service/on-behalf-of context. The Team RSC
  server's calls to newly guarded `/admin/storage` already have no usable
  authority.
- Web consumes the session capability projection but does not use it for
  storage visibility, observer mutation suppression, team/project route
  filtering, or a production authentication alternative. In session mode its
  ready-but-unauthenticated path still renders a dev picker whose endpoints
  correctly return `404`.
- No browser-facing Team, Workspace, storage, RSC, role, observer, cross-team,
  `401`/`403`, or non-enumeration matrix exists in unit or E2E tests.

The safe next action is one serial contract-and-characterization slice. Only
after it passes may three non-overlapping module writers start.

## Governing Target

The active plan requires Phase 7 to lock actor, session, capability,
error-shape, CSRF/origin, and service-identity contracts serially before any
parallel writers
(`storage-bootstrap-invitation-access-loop-plan.md:614-619,1793-1824`).
Relevant locked product rules are:

- the browser never chooses the effective actor (`:751-757`);
- `owner` does not imply global `storage:manage` (`:1123-1128`);
- observers have read-only project participation (`:1120-1122`);
- public/setup/observer/member/owner/storage-admin behavior follows the
  capability matrix (`:1130-1145`);
- React visibility is projection, never authorization (`:1145,1398-1404`);
- membership changes must refresh identity/capability state without relying on
  stale windows (`:1406-1424`);
- cross-team existence must not be inferable through status or error
  differences (`:1819-1824`).

The accepted Phase 0 auth packet correctly predicted the remaining risks:
caller-supplied actor IDs, unguarded Team/Workspace routes, globally mounted
picker behavior, hidden RSC/Plugin/Chat callers, missing origin controls, and
missing authorization tests. Opaque sessions, dev-picker isolation, Admin
origin policy, and exact internal provisioning identity have since advanced;
the broad-route and caller-migration findings remain current.

## Current Authority Foundations

### Normal and setup sessions

- `collab_session` is an opaque, server-side normal-session token. Admin reads
  it through `AdminSecurityApplicationService.readSession`; missing, malformed,
  expired, revoked, or deleted-principal sessions project
  `{ authenticated: false }`. A deleted principal causes revocation
  (`admin-security-application.service.ts:109-123`).
- `collab_setup_session` is opaque, path-scoped to `/bootstrap`, `SameSite=Strict`,
  `HttpOnly`, bounded by server expiry, and cleared on expiry/conflict/completion
  (`security-cookies.ts:32-53,78-89`).
- The normal cookie is path `/`, `SameSite=Lax`, `HttpOnly`, and conditionally
  `Secure`; every issue/clear operation also expires legacy `collab_user_id`
  (`security-cookies.ts:55-89`).
- `GET /auth/session` deliberately returns `200` with
  `{ authenticated: false }`, not `401`, because it is the session-discovery
  endpoint. Stale cookies are cleared (`auth.controller.ts:45-55`).
- Normal-session projection re-reads Team membership and `storage:manage` on
  each server lookup. It grants team-management capabilities only for current
  owner memberships and keeps storage administration independent
  (`admin-security-application.service.ts:344-420`).

### Dev-picker isolation

- `/auth/users` and `/auth/login` call `requireDevPicker`; session mode returns a
  non-enumerating `404` (`auth.controller.ts:39-43,58-78,93-105`).
- Runtime configuration defaults to `session`, requires both non-production
  mode and `COLLAB_DEV_PICKER_ENABLED=true` for `dev-picker`, and fails closed
  on invalid mode (`admin-security-runtime.options.ts:35-53,115-119`).
- Login accepts `userId` only as the explicitly local picker selection, issues
  an opaque normal session, and returns the same `404` for unknown users
  (`auth.controller.ts:58-78`).
- Web does not know the mode contract. When bootstrap is ready and the session
  is unauthenticated, it always renders `LoginScreen`; session mode therefore
  produces `/auth/users` `404` as a visible error instead of rendering
  invitation or external-auth entry (`StartupGate.tsx:75-85,129-145`;
  `App.tsx:83-154,391-396`).

### Origin and CORS

- Admin mutations in bootstrap, auth, and Team storage use exact Origin
  matching against normalized configured origins. Missing, array, wildcard,
  credentialed, path-bearing, prefix, or malformed origins fail
  (`trusted-origin.ts:10-49`).
- Admin CORS uses the same trusted origins with credentials enabled
  (`admin/main.ts:6-12`).
- Board still uses `origin: '*'` and no route enforces Origin
  (`board/main.ts:5-9`).
- Team settings, local-tool mutations, Team RSC, Board storage/workspace
  mutations, Board RSC, and Dapr callbacks do not use the Admin origin policy.

### Internal service identity

- `POST /internal/workspace-storage/provision` is the one accepted internal
  HTTP boundary. It requires an exact, bounded
  `x-collab-internal-service-token`, compares fixed-size digests with
  `timingSafeEqual`, and fails closed when configuration is missing
  (`internal-service-identity.ts:1-39`;
  `internal-workspace-provisioning.controller.ts:22-45`).
- This token authenticates one bootstrap service action only. It is not a
  browser session, a reusable authorization bypass, an on-behalf-of contract,
  or authority for `/team/**`, `/workspace/**`, `/admin/**`, or RSC prefixes.
- Dapr subscription discovery and callbacks are separate runtime identities.
  They are not browser routes and cannot inherit the internal provisioning
  token contract by prefix.

## Browser-Facing Admin Route Inventory

“Actor-like” means a field that currently selects or can be confused with the
effective user. Team/project/mission/document IDs are resource scopes unless
explicitly noted. “Open” means no server session, membership, capability, or
origin enforcement.

| Route(s)                                                                                        | Current identity and actor-like fields                                                                                              | Read/mutation scope                                               | Current enforcement and callers                                                                                                                                                    | Required target guard                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /bootstrap/status`                                                                         | None                                                                                                                                | Coarse bootstrap phase                                            | Public; safe bounded DTO; Web startup query                                                                                                                                        | Remain public and coarse; `no-store`; never add resource IDs, adapter details, or different cross-team outcomes                                                                                               |
| `POST /bootstrap/unlock`                                                                        | Bootstrap token in body is proof, not actor                                                                                         | One-time setup claim                                              | Exact Origin; atomic token claim; safe `403`/`409`; Web onboarding                                                                                                                 | Preserve exact Origin and generic token rejection; rate limit; setup authority only                                                                                                                           |
| `GET /bootstrap/setup`                                                                          | Setup cookie                                                                                                                        | Setup progress read                                               | Opaque setup lookup; `401` expired, `409` phase conflict                                                                                                                           | Preserve setup-session-only guard and bounded projection                                                                                                                                                      |
| `POST /bootstrap/team`                                                                          | Setup cookie; body `principalId` is the first-owner subject, not caller authority                                                   | Provision Team/Workspace/first directory                          | Exact Origin plus active setup session; Web onboarding; internal Board provision step is separately authenticated                                                                  | Preserve setup guard; bind operation to setup session; never reuse `principalId` as later actor input                                                                                                         |
| `POST /bootstrap/team/resume`                                                                   | Setup cookie; operation ID/revision                                                                                                 | Resume same setup operation                                       | Exact Origin and operation/setup binding                                                                                                                                           | Preserve; non-enumerating conflict for wrong operation/session                                                                                                                                                |
| `POST /bootstrap/storage/test`                                                                  | Setup cookie                                                                                                                        | Test and save initial credential                                  | Exact Origin and setup session; secret stored by handle                                                                                                                            | Preserve; setup-only pre-completion capability and bounded diagnostics                                                                                                                                        |
| `POST /bootstrap/complete`                                                                      | Setup cookie                                                                                                                        | Atomic completion, first storage grant, normal session            | Exact Origin and setup/operation binding; returns one-time recovery code                                                                                                           | Preserve; `Cache-Control: no-store`; invalidate setup authority atomically                                                                                                                                    |
| `GET /auth/users`                                                                               | None; response enumerates users                                                                                                     | Dev-only picker directory                                         | `404` outside explicit dev-picker; Web `LoginScreen`                                                                                                                               | Preserve identical `404`; no production fallback, empty-list distinction, or retry loop                                                                                                                       |
| `GET /auth/session`                                                                             | `collab_session` cookie                                                                                                             | Session/capability discovery                                      | Opaque session lookup; returns `200 unauthenticated`; Web startup and post-mutation refresh                                                                                        | Preserve discovery semantics; clear stale cookie; `no-store`; refresh authorization revision                                                                                                                  |
| `POST /auth/login`                                                                              | Body `userId` is allowed only as dev-picker selection                                                                               | Dev-only session issue                                            | Dev-picker mode plus exact Origin; unknown user and disabled mode both avoid useful enumeration                                                                                    | Preserve `404` isolation; rate limit; do not accept in session mode                                                                                                                                           |
| `POST /auth/logout`                                                                             | Normal cookie, optional                                                                                                             | Revoke current session                                            | Exact Origin; idempotent revocation and cookie clear; Web clears query cache                                                                                                       | Preserve; never disclose whether token existed                                                                                                                                                                |
| `GET /admin/storage`                                                                            | Normal cookie                                                                                                                       | Protected Team storage diagnostics/config state                   | Requires authenticated `storage:manage`; Web storage status; Team RSC server client has **no authority**                                                                           | Keep `storage:manage`; split a separate redacted-health DTO for non-admin members; migrate RSC before relying on this call                                                                                    |
| `POST /admin/storage`                                                                           | Normal cookie                                                                                                                       | Switch Team adapter                                               | Session + `storage:manage` + exact Origin; Web same-origin proxy; legacy RSC client component calls service origins directly                                                       | Keep guard; browser Origin path only; service caller must use explicit service/OBO or an internal port                                                                                                        |
| `POST /admin/storage/configure`                                                                 | Normal cookie; credentials in body                                                                                                  | Replace Team storage credential/config                            | Session + `storage:manage` + exact Origin; Web                                                                                                                                     | Keep; require expected revision/idempotency where applicable; redact every failure                                                                                                                            |
| `POST /admin/storage/test`                                                                      | Normal cookie; credentials in body                                                                                                  | Test candidate Team credential                                    | Session + `storage:manage` + exact Origin                                                                                                                                          | Keep; bounded diagnostics only                                                                                                                                                                                |
| `POST /admin/storage/reload`                                                                    | Normal cookie                                                                                                                       | Reload Team adapter state                                         | Session + `storage:manage` + exact Origin; Web synchronize effect; `TeamServiceClient.sync` has no authority                                                                       | Keep; ordinary member health refresh must not receive protected reload authority                                                                                                                              |
| `GET /team/navigation`                                                                          | No actor; optional `activeTeamId` chooses scope                                                                                     | Lists **all teams** and members of selected team                  | Open; Web and Team RSC                                                                                                                                                             | Normal session; derive allowed team IDs from session; reject/normalize unauthorized active team without exposing it; return only authorized teams                                                             |
| `GET /team/dashboard-summary`                                                                   | No actor; `teamId` scope                                                                                                            | Full team member and project summary                              | Open; Web and Team RSC                                                                                                                                                             | Session + membership in `teamId`; filter projects to allowed project IDs; nonmember and nonexistent team share `404`                                                                                          |
| `GET /team/personal-settings`                                                                   | Query `userId` currently selects effective personal record                                                                          | Personal settings read                                            | Open; Web, RSC/service client                                                                                                                                                      | Browser: derive user from session and reject mismatched compatibility field. Service: exact service identity plus OBO subject                                                                                 |
| `PATCH /team/personal-settings`                                                                 | Body `userId` currently selects record; body also carries `role` but must not become membership authority                           | Personal preferences, active team/project, work areas, plugin map | Open; Web and service client; no Origin; observer can call it                                                                                                                      | Session + exact Origin + self-only target. Validate selected team/project against session grants. Observers may change personal preferences, but must not mutate shared project/team state or membership role |
| `GET /team/work-areas`                                                                          | `teamId` scope                                                                                                                      | Team work-area catalog                                            | Open; Web and Team RSC client                                                                                                                                                      | Session + team membership; filter to allowed project/team context as contract requires                                                                                                                        |
| `GET /team/workspace-context`                                                                   | Query `userId` acts as viewer; `teamId` scope                                                                                       | Users, memberships, projects, work areas, personal context        | Open; Board project-snapshot RSC                                                                                                                                                   | Browser actor from session; service identity + OBO for RSC. Membership required before lookup; filter users/projects/work areas; remove actor-like `userId` after compatibility window                        |
| `GET /team/agent-settings`                                                                      | `teamId` scope                                                                                                                      | Shared team model settings                                        | Open; Web and Chat Gateway                                                                                                                                                         | Browser session + team membership. Internal Chat caller needs service/OBO. Redact provider secrets; observer may read only safe settings                                                                      |
| `PATCH /team/agent-settings`                                                                    | `teamId` scope                                                                                                                      | Shared team model settings mutation                               | Open; Web-capable client surface; no Origin                                                                                                                                        | Session + exact Origin + member-or-owner write policy selected in common lock; observer denied; service mutation requires a separately named capability                                                       |
| `GET /team/personal-agent-settings`                                                             | Query `userId` acts as viewer                                                                                                       | Personal model settings                                           | Open; Web and Chat Gateway                                                                                                                                                         | Browser self from session; Chat service + OBO; never return another user's auth material                                                                                                                      |
| `PATCH /team/personal-agent-settings`                                                           | Query `userId` selects target                                                                                                       | Personal model settings mutation                                  | Open; no Origin                                                                                                                                                                    | Session + exact Origin + self-only; derive actor; observer may change own personal configuration                                                                                                              |
| `GET /team/user-slot-plugin-map`                                                                | Query `userId` selects target                                                                                                       | Raw, unfiltered plugin activation map                             | Open; Plugin Catalog service                                                                                                                                                       | Remove from browser surface or require exact service identity + OBO; do not expose raw map to arbitrary sessions                                                                                              |
| `GET /team/plugin-settings`                                                                     | Query `userId` acts as viewer; `serviceId` scope                                                                                    | Service-filtered plugin settings                                  | Open; Board RSC viewer                                                                                                                                                             | Browser self or service identity + OBO; allowlisted service ID; no caller-chosen other user                                                                                                                   |
| `GET /team/health`                                                                              | None                                                                                                                                | Coarse process health                                             | Open                                                                                                                                                                               | May remain public only if invariant and non-enumerating; split from storage health/diagnostics                                                                                                                |
| `GET /local-tools/cli/:tool/status`                                                             | None                                                                                                                                | Host CLI presence/version/auth state                              | Open; Web model connection UI                                                                                                                                                      | Normal session, self settings scope; redact host/user details                                                                                                                                                 |
| `GET /local-tools/cli/:tool/login-info`                                                         | None                                                                                                                                | Host login process state                                          | Open; Web polling                                                                                                                                                                  | Normal session; bind process to initiating principal/session                                                                                                                                                  |
| `POST /local-tools/cli/:tool/login`                                                             | None                                                                                                                                | Spawns a host CLI login process                                   | Open; no Origin; Web                                                                                                                                                               | Normal session + exact Origin; bind process ownership; audit and rate limit                                                                                                                                   |
| `POST /local-tools/cli/:tool/submit-code`                                                       | Body authorization `code`                                                                                                           | Writes to spawned process stdin                                   | Open; no Origin; Web                                                                                                                                                               | Normal session + exact Origin + initiating-session binding; never log code                                                                                                                                    |
| `GET /local-tools/ollama/probe?url=`                                                            | Caller-provided URL                                                                                                                 | Server-side network probe and model enumeration                   | Open; Web does not currently call this route                                                                                                                                       | Normal session plus strict loopback-origin allowlist; arbitrary URL is an SSRF stop finding                                                                                                                   |
| `GET /local-tools/ollama/models`                                                                | Query `cloudOnly`                                                                                                                   | Host CLI model enumeration                                        | Open; Web                                                                                                                                                                          | Normal session; bounded/redacted output                                                                                                                                                                       |
| `GET /team.rsc` (`navigation`, `members`, `projects`, `dashboard`, `storage`, `member-profile`) | No session handling; `teamId`, `activeTeamId`; `userId` is actor-like except a member-profile target; optional environment fallback | Composite Team RSC reads and storage selector UI                  | Open browser RSC. Server-side `TeamServiceClient` has no session/service headers. Storage read now receives `401`; emitted client switches raw service origins without credentials | Authenticate browser request; derive actor. Prefer internal composition ports; otherwise use exact RSC service identity + narrow OBO context. Apply the same view-specific Team/storage guards as JSON routes |

## Browser-Facing Board Route Inventory

Board has no normal-session or browser-origin adapter today. All rows below are
open unless the current-enforcement cell says otherwise.

| Route(s)                                                                    | Current identity and actor-like fields                                       | Read/mutation scope                                                                        | Current enforcement and callers                                                            | Required target guard                                                                                                                                                                            |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /admin/storage`                                                        | None                                                                         | Full Workspace storage status, details, errors                                             | Open; Web merged storage status                                                            | `storage:manage`; create a separate member-visible redacted health projection                                                                                                                    |
| `POST /admin/storage`                                                       | None                                                                         | Switch Workspace adapter                                                                   | Open; Web and RSC storage selector                                                         | Browser session + `storage:manage` + exact Origin                                                                                                                                                |
| `POST /admin/storage/configure`                                             | None; credentials in body                                                    | Replace Workspace credential/config                                                        | Open; Web                                                                                  | Browser session + `storage:manage` + exact Origin; revision/idempotency and safe errors                                                                                                          |
| `POST /admin/storage/test`                                                  | None; credentials and `areaIds` in body                                      | Test credential and discover resources                                                     | Open; Web-capable endpoint                                                                 | Browser session + `storage:manage` + exact Origin; bound diagnostics only                                                                                                                        |
| `POST /admin/storage/reload`                                                | None                                                                         | Reload Workspace snapshot/manifest                                                         | Open; Web synchronize effect and server `WorkspaceServiceClient.sync`                      | Browser storage admin + Origin, or separately authenticated internal synchronization capability; never a prefix exemption                                                                        |
| `POST /admin/graph`; `DELETE /admin/graph`                                  | None; graph body contains document/team/project data                         | Replace/clear global prepared graph                                                        | Open                                                                                       | Authenticated non-observer scoped mutation; graph body/resource must resolve to an allowed team/project. If runtime-internal, move behind exact service identity instead of browser Admin prefix |
| `POST /admin/mission/assign`; `POST /admin/mission/unassign`                | `assigneeId` is target, not actor; `goalId`/`missionId` locate scope         | Mutate assignment overlay                                                                  | Open; Web mission workflows                                                                | Session + resolve mission/goal to team/project + member/owner mutation; observer `403`; target assignee must belong to authorized team                                                           |
| `PATCH /admin/mission/goal`                                                 | Goal/mission locators                                                        | Mutate status/progress                                                                     | Open; Web                                                                                  | Same resolved-scope non-observer guard plus exact Origin                                                                                                                                         |
| `POST /admin/mission/extract`                                               | Document/project IDs are scopes                                              | Create mission extraction records                                                          | Open; Web                                                                                  | Resolve document/project to authorized scope; member/owner, not observer; exact Origin                                                                                                           |
| `POST /admin/mission/set-active`                                            | Mission/document IDs are scopes                                              | Mutate mission/document status                                                             | Open; Web                                                                                  | Resolved-scope member/owner, not observer; exact Origin                                                                                                                                          |
| `POST /admin/mission/confirm-deploy`                                        | Mission/report metadata and user IDs are target/resource data                | Persist deploy record                                                                      | Open; Web                                                                                  | Resolved-scope member/owner, not observer; exact Origin; reject body metadata that contradicts stored scope                                                                                      |
| `GET /workspace/workspace-data`                                             | `teamId`, optional `projectId` scopes                                        | Documents and missions                                                                     | Open; Board RSC server                                                                     | Session membership; require allowed project; filter before projection; nonmember/nonexistent same `404`                                                                                          |
| `POST /workspace/documents`                                                 | Team/project/work-area in body; no actor                                     | Create stored document                                                                     | Open; Web through `WorkspaceServiceClient`                                                 | Session + exact Origin + non-observer membership + allowed project/work area                                                                                                                     |
| `GET /workspace/dashboard-overview`                                         | `teamId`, optional document scope                                            | Documents, blocks, mission overview                                                        | Open; Web/RSC and Chat Gateway                                                             | Browser session or service+OBO; membership and allowed-project/document filtering                                                                                                                |
| `GET /workspace/dashboard-deadlines`                                        | `teamId` scope                                                               | Team deadline projection                                                                   | Open; Web/RSC                                                                              | Session + membership; filter projects/docs to allowed scope                                                                                                                                      |
| `GET /workspace/goal`                                                       | Mission and goal IDs locate scope                                            | Goal workspace read                                                                        | Open                                                                                       | Session + resolve resource to allowed team/project; observer read allowed                                                                                                                        |
| `GET /workspace/mission`                                                    | Mission ID locates scope                                                     | Mission goals read                                                                         | Open                                                                                       | Same membership/allowed-project read guard                                                                                                                                                       |
| `GET /workspace/mission-summary`                                            | Mission ID locates scope                                                     | Mission summary read                                                                       | Open; Web/RSC                                                                              | Same membership/allowed-project read guard                                                                                                                                                       |
| `GET /workspace/revision`                                                   | Optional `teamId` is ignored                                                 | Global revision/sync timestamp                                                             | Open; Web poller                                                                           | Session + required team/project scope; return a scope-specific revision so other-team changes are not a side channel                                                                             |
| `GET /workspace/health`                                                     | None                                                                         | Process and graph-ready state                                                              | Open                                                                                       | Public only if strictly coarse; graph/storage details belong in redacted member health or protected diagnostics                                                                                  |
| `GET /workspace/diagnostics`                                                | Optional `teamId`                                                            | Adapter, raw error, revision, counts, and document IDs/titles/team/project/work-area       | Open and documented “not for production” only in a comment                                 | `storage:manage`; production-disable or exact admin route; safe error DTO; never rely on comment-only isolation                                                                                  |
| `GET /workspace/project-snapshot`                                           | Query `userId` is effective viewer; team/project scopes                      | Composite workspace plus all Team users, memberships, projects, work areas and diagnostics | Open browser RSC; server calls open Team/Workspace routes without authority                | Authenticate RSC request, derive actor, require allowed team/project, filter both halves before composition; temporary `userId` must exactly match actor, then remove                            |
| `GET /workspace.rsc` (`documents`, `viewer`, `deadline`, `lane`, `mission`) | Query `userId` is viewer; environment fallback; team/mission/document scopes | Composite Workspace RSC reads                                                              | Open browser RSC; server clients have no authority; plugin reader forwards user ID to Team | Authenticate browser request; derive actor; service identity + OBO or internal ports; view-specific membership/project filtering; observer read allowed                                          |

## Internal and Runtime-Only Adjacent Routes

These are not browser-facing, but Phase 7 must classify them so browser guards
do not create broad bypasses.

| Route                                               | Current identity                                                          | Required disposition                                                                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /internal/workspace-storage/provision`        | Exact internal service token; fail closed; five focused tests             | Keep as a single named service capability. Add service name/audience and audit correlation if the common contract requires them; never accept browser cookies or OBO user fields |
| `GET /dapr/subscribe`                               | Dapr runtime convention; controller is composed through Workspace runtime | Keep runtime-only and network-contained; do not expose through browser proxy                                                                                                     |
| `POST /workflow-events`; `POST /declaration-events` | Dapr callback envelope; no HTTP identity in controller                    | Select and test Dapr sidecar identity/network contract separately; never exempt all Board POST routes                                                                            |

## Caller Graph and Compatibility Risk

| Caller                                                   | Routes                                                                                                            | Current authority                                                                                                                             | Migration requirement                                                                                                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web direct same-origin fetch                             | Auth, bootstrap, Team, Board Admin, Workspace JSON                                                                | Browser automatically sends same-origin cookies; no explicit `credentials` needed for same-origin. Mutation Origin is supplied by the browser | Keep URLs and DTOs. Board must gain the same browser authority/origin resolver. Remove actor-like IDs or temporarily require exact match                                  |
| Web Vite proxies                                         | `/team-admin -> /admin`, `/workspace-admin -> /admin`, `/auth`, `/bootstrap`, `/team`, selected `/workspace`, RSC | Proxy routing only; `changeOrigin` is not authorization                                                                                       | Preserve paths as compatibility adapters, but do not trust proxy presence or rewritten Host                                                                               |
| Admin Team RSC server                                    | Team navigation/dashboard/storage; client-side storage switch                                                     | Server `fetch` sends no cookie, service token, or OBO. Raw cross-origin client switches omit credentials                                      | Authenticate incoming RSC, then use internal composition ports or an RSC service identity with narrow actor/team/project claims. Remove raw service-origin browser writes |
| Board Workspace RSC server                               | Workspace dashboard/deadlines/mission/data and Team context/plugin settings                                       | No cookie, service token, or OBO; `VIEWER_USER_ID` fallback can choose actor                                                                  | Remove environment actor fallback. Authenticate incoming RSC and propagate a verified OBO context                                                                         |
| Plugin Catalog                                           | `GET /team/user-slot-plugin-map?userId=`                                                                          | Plain HTTP with caller-provided user                                                                                                          | Dedicated service identity and subject claim, or internal application port. Raw-map endpoint must not remain generally browser-readable                                   |
| Chat Gateway                                             | Team agent/personal settings; Workspace dashboard overview                                                        | Plain HTTP using WebSocket/body `userId` and `teamId`                                                                                         | Gateway authenticates its own connection/session, then uses service identity + narrow OBO. It must not become the owner of Team authentication                            |
| Admin bootstrap provider                                 | `POST /internal/workspace-storage/provision`                                                                      | Exact internal service token                                                                                                                  | Already compatible for this one capability; keep distinct from general Board identity                                                                                     |
| `TeamServiceClient.sync` / `WorkspaceServiceClient.sync` | Both `/admin/storage/reload`                                                                                      | No browser/session/service authority when used server-side                                                                                    | Split browser admin synchronization from internal reload port; require explicit authority at construction                                                                 |

The public service-client constructors currently make authority optional by
omission. The compatibility adapter should change construction from
`{ baseUrl, fetch? }` to a discriminated mode:

```ts
type RequestAuthority =
  | { kind: 'browser' }
  | { kind: 'service'; serviceId: string; credential: ServiceCredential }
  | { kind: 'on-behalf-of'; serviceId: string; subject: VerifiedSubjectContext };
```

Browser mode uses relative same-origin routes and never accepts a caller-supplied
actor. Service modes attach only the exact audience/capability required by the
client method. Existing unqualified server construction must fail typecheck
rather than silently sending anonymous requests.

## Serial Common Contract Lock

One owner must write and test this contract before module writers start. It
belongs with Admin's security application/inbound surfaces, not in a neutral
`shared-auth` package.

### Actor and authority

```ts
type RequestAuthority =
  | { kind: 'public' }
  | { kind: 'setup'; setupSessionId: string }
  | {
      kind: 'browser';
      sessionId: string;
      principalId: string;
      authorizationRevision: number;
      memberships: readonly AuthorizedMembership[];
      systemPermissions: readonly 'storage:manage'[];
    }
  | {
      kind: 'service';
      serviceId: string;
      audience: 'admin' | 'board';
      capabilities: readonly ServiceCapability[];
      onBehalfOf?: VerifiedSubjectContext;
    };
```

- Only the authority resolver creates this type.
- Controllers pass target IDs separately.
- Browser fields named `userId` may be accepted during migration only if they
  equal `principalId`; handlers use `principalId` regardless.
- A service subject is allowed only when the service capability explicitly
  requires OBO. A service credential alone never grants arbitrary user scope.

### Resource decision order

1. Resolve transport authority.
2. For browser mutations, verify exact Origin before parsing sensitive bodies.
3. Verify coarse action capability that does not depend on resource existence.
4. Resolve team/project/document/mission scope internally.
5. Verify membership, allowed project, role, and observer read/write decision.
6. Execute or project only the filtered scope.

Mission/goal/document-only routes need an application port that resolves their
owning team/project before a handler can authorize them. Adding client-provided
`teamId` to avoid this lookup is not proof.

### Error and non-enumeration contract

| Condition                                                                           | Response                                                                     |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Missing, invalid, expired, or revoked browser authority on a protected route        | `401` with safe `auth.unauthenticated`                                       |
| Authenticated actor lacks a global/non-resource capability such as `storage:manage` | `403` with safe `auth.forbidden`                                             |
| Trusted Origin missing or rejected on browser mutation                              | `403` with the same safe `auth.forbidden`                                    |
| Authenticated member attempts an in-scope mutation as observer                      | `403` with safe `auth.forbidden`                                             |
| Team/project/document/mission does not exist **or actor is outside its scope**      | Identical `404` safe `resource.not-found`; no timing/body/status distinction |
| Dev-picker route outside explicit mode, or unknown picker user                      | Identical `404` shape                                                        |
| Missing/wrong internal service identity                                             | `401 internal-service.unauthorized`; no browser fallback                     |

All safe errors need `{ code, retryable, correlationId }` and no raw provider,
database, path, token, user, team, project, or credential detail. Board should
reuse the contract through an Admin-owned public inbound/read-model surface,
while generating a Board-prefixed correlation ID in its adapter.

### Role and permission change semantics

Current session lookup recomputes memberships, but sessions contain no
authorization revision and the control store can revoke only a presented token.
There is no browser-facing membership-role mutation route and no subject-wide
session invalidation.

The common lock must choose one mechanism before the owner-management route is
written:

1. persist a principal authorization epoch/revision;
2. stamp it into each normal session;
3. increment it atomically after membership role, departure, or system
   permission change;
4. reject/rotate every session with an older revision.

An equivalent `revokeNormalSessionsForPrincipal` transaction is acceptable if
it is atomic and indexed. Merely waiting for the Web session query's 60-second
stale time is not.

After a successful role/membership change, Web must invalidate:

```text
auth-session
personal-settings
team-navigation
team-dashboard-summary
work-area-catalog
project-workspace
storage-status
workspace-revision
```

`auth-users` is invalidated only in dev-picker mode. The server decision changes
first; Web invalidation is not the security boundary.

## Non-Overlapping Writer Scopes

These writers start only after the serial contract and characterization tests
are merged.

### Admin writer

Own only:

- `apps/components/generic-sub-domain/admin/**`;
- browser/session authority resolver and Admin-owned public authorization
  contracts;
- all `/team/**`, `/admin/storage`, `/auth/**`, `/local-tools/**`, and
  `/team.rsc` enforcement;
- Team query filtering, self-target normalization, service/OBO client support,
  Admin safe errors, and Admin controller/RSC tests;
- principal authorization revision or subject-session revocation adapter.

Do not edit Board, Web, E2E, root manifests, or the active plan.

### Board writer

Own only:

- `apps/components/generic-sub-domain/board/**`;
- an adapter consuming the frozen Admin authority contract;
- trusted-origin/CORS composition for Board;
- all Board storage, graph, mission, workspace, diagnostic, and RSC guards;
- resource-to-team/project scope resolution;
- Board service identity/OBO consumption and Board controller/RSC tests.

Do not change Admin contract shapes, Web callers, E2E, or root files.

### Web writer

Own only:

- `apps/web/react/src/**`;
- capability-aware storage/admin visibility;
- observer mutation disabling and forbidden/not-found rendering;
- removal of actor-like `userId` from browser requests after compatibility
  endpoints exist;
- session-mode entry distinct from the dev picker;
- cache invalidation after role/membership/storage/session changes;
- `401` session refresh/logout behavior and `403`/`404` presentation.

Do not claim authorization from hidden controls and do not edit Admin, Board,
E2E, proxies, or shared contracts.

### Serial fan-in owner

The coordinator alone owns:

- the initial common contract and error matrix;
- compatibility-client signature changes crossing Admin/Board consumers;
- root manifest/Turbo/environment allowlists and proxy policy if selected;
- E2E authorization matrix;
- final typecheck, fitness, and acceptance report.

## Migration Ordering

1. **Characterize current surfaces.** Add route-table tests for every row above,
   including current response DTOs and hidden callers. Stop if any caller is
   missing.
2. **Lock common contracts serially.** Freeze authority variants, capability
   names, target/scope model, error DTO/status rules, exact-origin policy,
   service audience/OBO model, and session invalidation.
3. **Add compatibility adapters before guards.** Make Web relative-browser
   clients explicit; add service/OBO modes to Team/Workspace clients; convert
   Team RSC, Board RSC, Plugin Catalog, and Chat Gateway. Keep exact URLs during
   this step.
4. **Prove hidden callers.** Each server caller must pass a test showing its
   exact audience, capability, subject, and scope. Anonymous construction must
   fail.
5. **Apply Admin guards and filtering.** Migrate broad Team routes one
   capability at a time, then Team RSC and local tools. Preserve existing
   guarded storage behavior.
6. **Apply Board guards and filtering.** Add Board browser authority/origin and
   safe errors, then Workspace reads, project snapshot/RSC, mutations, storage,
   and diagnostics. Do not guard `/internal/**` with browser sessions.
7. **Update Web projection.** Remove compatibility actor fields, hide
   capabilities, disable observer writes, handle session-mode entry and
   authorization errors, and invalidate the full cache set.
8. **Add E2E matrix and fan in.** Exercise direct APIs, normal browser flow,
   RSC, service callers, role changes, storage administration, and
   non-enumeration. Remove compatibility fields only after all callers are
   green.

## Stop Conditions

Stop the phase and return to the serial owner if any of these occurs:

- any browser, RSC, Chat, Plugin, reporting, synchronization, Dapr, bootstrap,
  script, or external caller is not classified;
- a route prefix, Vite proxy, loopback address, wildcard CORS rule, environment
  user ID, or owner role is proposed as authorization;
- Board cannot distinguish browser, service, Dapr, and bootstrap identities;
- a service credential can choose arbitrary `userId`, team, project, document,
  mission, or capability;
- an actor outside a team can distinguish missing from existing resources by
  status, error body, count, revision, timing, storage health, or RSC behavior;
- Team navigation or workspace snapshot projects data before membership/project
  filtering;
- observer can create documents or mutate graph, mission, shared Team settings,
  membership, invitation, or storage state;
- storage health and protected diagnostics remain the same DTO/route;
- role/system-permission change depends only on Web cache expiry;
- raw provider/storage/database/path/token/credential details appear in an
  error;
- `GET /workspace/revision` remains global while used as a cross-team poller;
- arbitrary `GET /local-tools/ollama/probe?url=` remains available;
- root manifests, TypeScript references, Turbo config, lockfile, governance, or
  active plan require opportunistic edits outside coordinator scope.

## Required Authorization Matrix

At minimum, test each protected route family for:

- public/no cookie;
- malformed, expired, revoked, and rotated normal session;
- setup session on normal routes and normal session on setup routes;
- observer, member, owner, storage admin without ownership, and owner without
  storage administration;
- same-team allowed project, same-team disallowed project, other team, and
  nonexistent resource;
- self versus mismatched actor-like `userId`;
- missing, malformed, prefix, wildcard, and exact Origin;
- valid service identity without OBO, valid service with matching OBO,
  mismatched audience/scope, and browser cookie on internal route;
- observer reads versus every mutation family;
- role demotion/departure/system-permission revocation with an already-issued
  session;
- identical non-enumerating `404` bodies and comparable behavior for
  nonexistent versus unauthorized resources;
- direct API calls independent of React visibility.

## Exact Discovery and Validation Commands

These commands are the required writer/fan-in ladder. They are proposed here;
this read-only audit did not execute product tests or builds.

### Route, actor, caller, and guard greps

```sh
rg -n "@(Controller|Get|Post|Put|Patch|Delete)|UseGuards|CanActivate" \
  apps/components/generic-sub-domain/admin/adapters/inbound \
  apps/components/generic-sub-domain/board/adapters/inbound

rg -n "@Query\\('userId'\\)|userId.*body|collab_user_id|collab_session|collab_setup_session|VIEWER_USER_ID" \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board \
  apps/web/react/src

rg -n "fetch\\(|createTeamServiceClient|createWorkspaceServiceClient|TEAM_SERVICE_URL|WORKSPACE_SERVICE_URL" \
  apps/components/generic-sub-domain \
  apps/components/supporting-domain \
  apps/web/react/src

rg -n "storage:manage|team:members:manage|team:invitations:manage|observer|auth\\.unauthenticated|auth\\.forbidden|resource\\.not-found" \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board \
  apps/web/react/src \
  e2e

rg -n "origin: '\\*'|enableCors|hasExactTrustedOrigin|x-collab-internal-service-token|COLLAB_INTERNAL_SERVICE_TOKEN" \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board
```

All browser-effective `collab_user_id` reads must reach zero. Remaining
`userId` occurrences must be classified as a target resource, dev-picker input,
or exact OBO subject.

### Focused tests

```sh
npx vitest run apps/components/generic-sub-domain/admin
npx vitest run apps/components/generic-sub-domain/board
npx vitest run \
  apps/components/generic-sub-domain/admin/adapters/inbound/http \
  apps/components/generic-sub-domain/board/adapters/inbound/http

npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
npm --prefix apps/web/react run build
npm --prefix apps/web/react run lint
```

The Web package's current `typecheck` script historically reports TS6310 under
`tsc -b --noEmit`; run it and record the result, but use the root build-mode
typecheck as the cross-project proof:

```sh
npm --prefix apps/web/react run typecheck
npm run typecheck
```

### E2E

```sh
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
npm --prefix e2e run test:p1
npm --prefix e2e run test
```

Phase 7 must add an authorization route suite under `e2e/tests/`; the existing
E2E tree contains no auth/session/bootstrap/Team/Workspace authorization
scenario.

### Fitness and formatting

```sh
node governance/ddd/context-map-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
npm run fitness

npx prettier --check \
  docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase7-authorization-readiness/10-authorization-gap-audit.md
git diff --check -- \
  docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase7-authorization-readiness/10-authorization-gap-audit.md
```

## Existing Test Evidence and Gaps

Current focused evidence covers:

- Auth controller: picker `404`, opaque issue/lookup/expiry/logout, independent
  owner/storage-admin axes, safe serialization, and exact Origin;
- Bootstrap controller: coarse status, one-winner claim, setup expiry,
  origin rejection, atomic completion, provider orchestration, and redaction;
- Board internal provisioning: missing/wrong/exact service token and bounded
  provider failure;
- control store, secret store, bootstrap coordination, and provider adapters.

There are no tests for `AdminController`, `TeamController`,
`LocalToolsController`, `WorkspaceController`, Board's browser-facing
`AdminController`, Team RSC, Workspace RSC, project snapshot, Board CORS/origin,
Team/project filtering, observer writes, role-change revocation, browser/service
OBO, or cross-team non-enumeration. The E2E package currently covers
conversation routing and workspace coordination projection, not these routes.

## Compatibility Adapters to Preserve

- Preserve current URL paths, including Web's `/team-admin` and
  `/workspace-admin` proxy aliases, until all callers migrate.
- Preserve `GET /auth/session` `200` discovery semantics.
- Preserve dev-picker disabled/unknown `404` behavior.
- Temporarily accept browser `userId` only when it exactly equals the session
  principal, use the session principal internally, and emit no difference
  between mismatch and unauthorized target.
- Add client methods that accept `RequestAuthority`; do not add optional raw
  headers at every call site.
- Keep the existing internal provisioning token adapter only for its exact
  route while the common service audience contract wraps it.
- Split redacted storage health into a new bounded DTO without weakening the
  existing Admin storage guard.
- Derive Team/project scopes server-side for mission/document IDs before
  removing redundant client scope fields.

## Readiness Decision

**Decision: stopped before parallel implementation.**

The opaque-session, setup, picker, origin, and bootstrap-internal-identity
foundations are usable. The missing serial common contract, anonymous hidden
callers, open broad Team/Board surfaces, ignored/actor-like scopes, absent
observer and role-change enforcement, mixed health/diagnostics, and missing
authorization tests meet the plan's explicit stop conditions. Complete the
serial contract-and-characterization lock, then dispatch the bounded Admin,
Board, and Web writers described above.
