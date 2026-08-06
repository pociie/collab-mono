# Phase 7 Board Authorization Implementation

## Execution Contract

| Field                     | Value                                                                         |
| ------------------------- | ----------------------------------------------------------------------------- |
| Lane                      | Board authorization                                                           |
| Orca task                 | `task_03be272a69c3`                                                           |
| Dispatch                  | `ctx_f79022345a2e`                                                            |
| Exclusive source scope    | `apps/components/generic-sub-domain/board/**`                                 |
| Additional owned artifact | This report                                                                   |
| Locked contract           | `20260728-phase7-authorization-readiness/20-common-authorization-contract.md` |

The shared worktree already contained Phase 1-6 Board provisioning changes and
concurrent Phase 7 Admin and Web changes. This lane did not edit Admin, Web,
E2E, root configuration, the lockfile, or the active plan.

## Implemented

### Browser and service/OBO authority

- Board consumes `RequestAuthority` only from `@collab/app-admin/inbound`.
- `AdminSessionAuthorityReader` re-resolves an opaque `collab_session` through
  the current Admin session projection. Caller-provided actor headers never
  become a principal or membership.
- General service transport matches the Admin lane: exact
  `x-collab-service-id`, `x-collab-service-audience: board`,
  `x-collab-service-token`, and optional
  `x-collab-on-behalf-of-session` headers.
- Service identities and fixed closed capabilities come only from strict
  `COLLAB_BOARD_SERVICE_IDENTITIES_JSON`. Duplicate IDs/credentials,
  wildcard/unknown capabilities, short secrets, malformed JSON, incomplete
  headers, wrong audience, wrong credentials, and invalid OBO sessions fail
  closed without browser-cookie fallback.
- Browser mutation authority is resolved before Origin enforcement. Only
  browser mutations require an exact configured Origin; service/OBO callers do
  not gain authority from an Origin or proxy header.

### Route enforcement and non-enumeration

- `/workspace/**` reads require current Team membership. Project-scoped reads
  require the project in the current membership projection, and Team-wide data
  is filtered to the allowed project list before returning.
- Document mutations require exact Origin, a non-observer membership, an
  allowed project, and a work area proven by current server storage state.
- Mission, goal, document, graph, and deploy routes resolve their owning
  Team/project from Board-held graph or storage state before authorization.
  Missing and out-of-scope resources share `404 resource.not-found`.
- Observer reads remain allowed while document, graph, and mission writes
  return `403 auth.forbidden`.
- Workspace storage administration remains browser-only and requires current
  `storage:manage`; Team owner is insufficient. Protected diagnostics also
  accept only the exact `storage:diagnostics` Board service capability.
- `/workspace/revision` now requires Team scope and hashes only the current
  actor's allowed project documents, so another Team's storage change is not a
  revision side channel.
- `/workspace/health` remains the sole public coarse Board health route.
- A global Board exception filter maps runtime failures to bounded
  `{ code, retryable, correlationId }` bodies. Internal provisioning retains
  its distinct `401 internal-service.unauthorized` result and token boundary.

### Trusted origins, CORS, and RSC

- Wildcard Board CORS was removed. Runtime CORS uses the exact normalized
  `COLLAB_TRUSTED_ORIGINS` set with credentials enabled, and production startup
  fails when the set is empty.
- Workspace RSC and project-snapshot RSC resolve the incoming authority before
  rendering, derive the viewer from the verified subject, reject a mismatched
  compatibility `userId`, apply direct Team/project decisions, and return
  bounded private/no-store errors.
- RSC server calls forward the browser cookie to Board and Team. For a Board
  service/OBO request, Board service headers are forwarded only to Board, while
  the opaque OBO session is independently re-resolved by Admin for the Team
  half. The removed `VIEWER_USER_ID` fallback can no longer choose an actor.

## Focused Characterization

Tests cover:

- malformed/cross-Team/cross-project non-enumeration;
- observer reads versus writes;
- exact Board service audience, capability, credential, and current OBO;
- invalid-service no-fallback behavior;
- storage-admin separation from Team owner;
- exact trusted Origin and production CORS configuration;
- controller rejection before query/command execution;
- project filtering and scoped revision stability across other-Team changes;
- document/mission/goal/graph scope resolution and metadata consistency;
- RSC public, cross-Team, and mismatched-actor failures;
- bounded internal provisioning identity errors.

## Files Changed By This Lane

- `apps/components/generic-sub-domain/board/README.md`
- `apps/components/generic-sub-domain/board/package.json`
- `apps/components/generic-sub-domain/board/tsconfig.json`
- `apps/components/generic-sub-domain/board/main.ts`
- `apps/components/generic-sub-domain/board/app.module.ts`
- `apps/components/generic-sub-domain/board/application/ports/inbound/read-dashboard-overview.ts`
- `apps/components/generic-sub-domain/board/application/ports/inbound/read-workspace-data.ts`
- `apps/components/generic-sub-domain/board/application/ports/inbound/read-workspace-runtime.ts`
- `apps/components/generic-sub-domain/board/application/ports/outbound/browser-session-authority-reader.ts`
- `apps/components/generic-sub-domain/board/application/ports/outbound/workspace-authorization-scope-reader.ts`
- `apps/components/generic-sub-domain/board/application/ports/outbound/workspace-projection-reader.ts`
- `apps/components/generic-sub-domain/board/application/security-control/board-authorization.ts`
- `apps/components/generic-sub-domain/board/application/security-control/board-authorization.test.ts`
- `apps/components/generic-sub-domain/board/application/use-cases/workspace-read-model/workspace-read-model.use-cases.ts`
- `apps/components/generic-sub-domain/board/adapters/outbound/http-client/admin-session-authority.reader.ts`
- `apps/components/generic-sub-domain/board/adapters/outbound/read-model/workspace-authorization-scope.reader.ts`
- `apps/components/generic-sub-domain/board/adapters/outbound/read-model/workspace-authorization-projection.test.ts`
- `apps/components/generic-sub-domain/board/adapters/outbound/read-model/workspace-projection.reader.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-document/queries.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-document/query-handlers.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-http-authority.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-http-authority.test.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-authorization.service.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-authorization.service.test.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/safe-http-error.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/security/trusted-origin.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/board-controllers.authorization.test.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/workspace.controller.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-provisioning.controller.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-provisioning.controller.test.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/rsc/entry.rsc.tsx`
- `apps/components/generic-sub-domain/board/adapters/inbound/rsc/server/project-snapshot.route.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/rsc/server/project-snapshot.route.test.ts`
- `apps/components/generic-sub-domain/board/adapters/inbound/rsc/server/workspace-rsc.route.tsx`
- `apps/components/generic-sub-domain/board/composition/security/board-security.module.ts`
- `apps/components/generic-sub-domain/board/composition/security/board-security.options.ts`
- `apps/components/generic-sub-domain/board/composition/security/board-security.options.test.ts`
- `apps/components/generic-sub-domain/board/composition/rsc/workspace-rsc.composition.ts`
- this report

The pre-existing Phase 4C provisioning files under Board remain part of the
shared worktree; this lane changed only the internal controller/test error shape
listed above and did not claim the other provisioning edits.

## Validation

| Command                                                               | Result                                     |
| --------------------------------------------------------------------- | ------------------------------------------ |
| `npm --prefix apps/components/generic-sub-domain/board run typecheck` | Passed                                     |
| `npm --prefix apps/components/generic-sub-domain/board run test`      | Passed: 10 files / 37 tests                |
| `npm --prefix apps/components/generic-sub-domain/board run lint`      | Passed                                     |
| `npm --prefix apps/components/generic-sub-domain/board run build`     | Passed, including five-stage RSC build     |
| focused `npx prettier --check` for Board lane files and this report   | Passed                                     |
| `git diff --check -- <Board lane and report>`                         | Passed                                     |
| `npm run typecheck`                                                   | Passed                                     |
| `npm run fitness`                                                     | Passed; governance and documentation green |

## Fan-In And Residual Risk

- Chat Gateway's raw `workspace-document-client.ts` call to
  `/workspace/dashboard-overview` still supplies no service/OBO authority and
  now fails closed with `401`. Its cross-module client migration and configured
  identity belong to coordinator fan-in.
- The public `WorkspaceServiceClient` constructor remains compatible and
  therefore does not make authority mandatory at type level. Browser-relative
  callers and Board RSC are migrated; changing the cross-module signature is
  coordinator-owned.
- Cross-user mission assignment is intentionally fail-closed to self-assignment
  until a current Team-membership verification collaboration is selected.
  Arbitrary caller-provided assignee IDs are not trusted.
- New-document work areas must already be provable in the authorized
  Team/project storage projection. Empty-project work-area proof requires a
  Team-owned collaboration and was not replaced with a caller-supplied bypass.
- Dapr discovery/callback routes remain classified as runtime-only and are not
  covered by browser authority. Their sidecar/network identity and final E2E
  proof remain coordinator-owned.
- Cross-package E2E, shared client migration, root environment documentation,
  and final authorization-matrix acceptance remain coordinator fan-in work.
