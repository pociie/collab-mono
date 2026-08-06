# Phase 7 Admin Authorization Implementation

## Execution Contract

| Field                     | Value                                                                         |
| ------------------------- | ----------------------------------------------------------------------------- |
| Lane                      | Admin authorization                                                           |
| Orca task                 | `task_b8eec6221941`                                                           |
| Dispatch                  | `ctx_bca14202217c`                                                            |
| Exclusive source scope    | `apps/components/generic-sub-domain/admin/**`                                 |
| Additional owned artifact | This report                                                                   |
| Locked contract           | `20260728-phase7-authorization-readiness/20-common-authorization-contract.md` |

The shared worktree already contained Phase 1-6 Admin, Team, Workspace, Board,
and Web changes plus concurrent Phase 7 Board and Web writers. This lane did
not revert or edit Board, Web, E2E, root configuration, or the active plan.

## Implemented

### Browser and service/OBO authority

- `AdminSecurityApplicationService.resolveBrowserAuthority` resolves only an
  opaque current normal session and re-reads current membership and
  `storage:manage` projection.
- `RequestAuthorityHttpResolver` fails closed when any internal-service header
  is incomplete or wrong. It never falls back to a browser cookie after a
  failed service attempt.
- Service audience and capabilities come only from exact server-side
  `COLLAB_ADMIN_SERVICE_IDENTITIES_JSON` records. Duplicate identities,
  duplicate credentials, wildcard/unknown capabilities, short secrets, and
  malformed JSON fail startup configuration.
- Service transport uses exact `x-collab-service-id`,
  `x-collab-service-audience: admin`, and `x-collab-service-token` headers.
  Optional `x-collab-on-behalf-of-session` carries an opaque normal-session
  token; Admin re-resolves the current subject and memberships. No caller can
  submit a capability or membership projection.

### Route enforcement

- `/team/**` now derives the actor from authority, filters Team navigation and
  projects, applies observer read-only behavior, validates selected Team and
  project scope, and accepts compatibility `userId` only when it matches the
  verified subject.
- Raw user slot/plugin data requires exact service capability plus OBO;
  browser personal settings and personal agent settings remain self-only.
- `/admin/storage` keeps `storage:manage` independent from Team owner. Exact
  `storage:diagnostics` service identity may read diagnostics but cannot
  mutate; browser mutations require exact trusted Origin.
- `/local-tools/**` requires a browser session. Mutations require trusted
  Origin, CLI login state is keyed by the initiating session, host/user details
  are redacted, and Ollama probes accept only exact HTTP loopback origins.
- `/team.rsc` resolves the incoming browser session through Admin, forwards
  only its cookie to protected Team reads, applies view-specific Team/storage
  decisions, removes the environment actor fallback, and returns bounded
  `401`/`403`/`404` JSON failures before rendering.
- Invitation administration now uses the common Team decision and maps
  malformed/out-of-scope Teams and wrong-Team invitation IDs to the same safe
  `resource.not-found` family.
- Dev-picker disabled/unknown-user `404` responses now use the bounded safe
  error DTO while preserving the existing discovery and isolation semantics.

## Focused Characterization

Added tests cover:

- browser derivation from the opaque cookie and rejection of legacy actor
  cookies;
- exact service credential/audience, configured capability, current OBO, and
  no browser fallback;
- public Team rejection, navigation/project filtering, observer reads versus
  writes, self-target enforcement, service-without-OBO denial, and identical
  malformed/out-of-scope Team results;
- Team owner versus storage-admin separation, service diagnostics read-only
  behavior, mutation Origin, and invalid internal identity;
- local-tools authentication, Origin, and loopback-only probe policy;
- Team RSC public, cross-Team, storage-permission, and service/OBO failures;
- strict runtime service-identity configuration.

## Files Changed By This Lane

- `apps/components/generic-sub-domain/admin/README.md`
- `apps/components/generic-sub-domain/admin/application/security-control/admin-security-application.service.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/invitation-administration.service.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/invitation-administration.service.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/invitation-administration.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/local-tools.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/local-tools.controller.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/team.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/team.controller.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/authorization-http.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/http-types.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/request-authority-http-resolver.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/request-authority-http-resolver.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/rsc/server/team-rsc.route.tsx`
- `apps/components/generic-sub-domain/admin/adapters/inbound/rsc/server/team-rsc.route.test.ts`
- `apps/components/generic-sub-domain/admin/composition/rsc/team-rsc.composition.ts`
- `apps/components/generic-sub-domain/admin/composition/runtime/admin-security-runtime.options.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.composition.test.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.module.ts`
- this report

## Validation

| Command                                                                                                                | Result                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/components/generic-sub-domain/admin run typecheck`                                                  | Passed                                                                                                   |
| `npx vitest run apps/components/generic-sub-domain/admin --exclude 'apps/components/generic-sub-domain/admin/dist/**'` | Passed: 22 files, 102 tests                                                                              |
| `npm --prefix apps/components/generic-sub-domain/admin run lint`                                                       | Passed                                                                                                   |
| `npx prettier --check <Admin lane files and report>`                                                                   | Passed                                                                                                   |
| `npm --prefix apps/components/generic-sub-domain/admin run format:check`                                               | Failed on 314 generated `dist/**` files; source lane files pass and generated output was not reformatted |
| `npm --prefix apps/components/generic-sub-domain/admin run build`                                                      | Passed, including TypeScript and the five-stage RSC build                                                |
| `git diff --check -- apps/components/generic-sub-domain/admin <report>`                                                | Passed                                                                                                   |

## Fan-In And Residual Risk

- Hidden Board, Chat Gateway, and Plugin Catalog callers are outside this
  lane. They must attach an exact configured service identity and opaque OBO
  session (the existing Team client `fetch` override can do this) before the
  guarded routes can succeed.
- Changing the public `TeamServiceClient` constructor/method signature is
  coordinator-owned because its consumers cross module boundaries. This lane
  did not make that public-contract change.
- `TeamServiceClient.sync` remains an unqualified server-side compatibility
  caller until the coordinator either supplies a browser-originated call or an
  explicit, separately selected storage-mutation service capability. The
  locked capability list intentionally has no broad storage-mutation service
  capability, so this lane did not weaken the storage guard.
- Admin does not own Team membership mutation use cases. The existing atomic
  subject-wide session revocation remains available, but the owning writer must
  invoke it after a durable role/membership change before returning success.
- Cross-package E2E, shared client migration, root environment documentation,
  and final repository typecheck/fitness belong to coordinator fan-in.
