# Phase 4B Admin Security HTTP Foundation Implementation

## Decision

Lane B is implemented as a bounded Admin foundation. The new source exposes
only coarse bootstrap status, one-winner setup unlock, protected setup lookup,
opaque normal-session lookup/logout, and explicitly local dev-picker
compatibility. It does not add storage test/configure/provision, bootstrap
completion, recovery, invitation, or service-identity routes and does not claim
full Phase 4.

## Execution Provenance

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| `execution_mode` | tracked Orca implementation worker in the current shared worktree            |
| `executor`       | Codex worker terminal `term_658fc362-42c6-425c-9295-36eed0523eb0`            |
| `task_ref`       | `task_f13f5954289e`                                                          |
| `dispatch_ref`   | `ctx_6ead740d1d24`                                                           |
| `completed_at`   | `2026-07-27T22:56:54+09:00`                                                  |
| `contract`       | [`40-implementation-contract.md`](./40-implementation-contract.md), Lane B   |
| `predecessor`    | [`20-admin-http-session-readiness.md`](./20-admin-http-session-readiness.md) |

The accepted Phase 4A domain, SQLite control-store, encrypted secret-store, and
bootstrap-journal files were already present as uncommitted shared-worktree
predecessor work. This lane reused them without changing their schema or
operation semantics.

## Implemented Contract

### Public DTOs and package surfaces

- Added immutable coarse bootstrap status, initial-storage setup progress,
  bounded setup failure, capability-bearing authenticated session, storage
  health/administration, and safe error DTOs.
- Added only request-shaped bootstrap unlock and dev-picker login DTOs to
  `@collab/app-admin/inbound`.
- Added the immutable security projections to
  `@collab/app-admin/read-model`.
- Added explicit `./inbound` and `./read-model` package exports. The existing
  package root remains a compatibility facade; no new package-root entry or
  root workspace/TypeScript configuration was added.

### Application authority

- `AdminSecurityApplicationService` projects all four bootstrap states without
  revisions, timestamps, token hashes, operation IDs, receipt IDs, setup/session
  IDs, secret references, provider bodies, or exception text.
- Setup progress is derived from the durable bootstrap state, live setup
  session, and redacted storage-configuration presence. The only projected
  route in this wave is `storage`.
- Normal-session projection revalidates the opaque session, current Team
  membership, current project IDs, and the independent Admin
  `storage:manage` grant on each lookup.
- Team owners receive only Team member/invitation management capabilities.
  Storage administrators receive `storage:manage` only from the Admin
  permission store. Neither authority implies the other.
- A principal missing from the current Team projection is projected
  unauthenticated and its normal session is revoked.

### HTTP and browser boundary

- Added `GET /bootstrap/status`, `POST /bootstrap/unlock`, and protected
  `GET /bootstrap/setup`.
- The setup cookie contains only a random opaque bearer, is HttpOnly,
  `SameSite=Strict`, scoped to `/bootstrap`, optionally Secure, and bounded to
  the persisted session expiry. Invalid, expired, and phase-conflicting setup
  lookups clear it.
- Replaced the legacy literal-user-ID authentication cookie with an opaque
  normal-session cookie. Invalid/expired sessions project unauthenticated;
  logout revokes the durable session before clearing both the normal and
  legacy cookies.
- Picker enumeration/login returns non-enumerating `404` in `session` mode.
  `dev-picker` requires an explicit non-production enable flag, and login
  issues an opaque cookie rather than storing the selected user ID in it.
- Bootstrap unlock, dev-picker login, and logout enforce an exact configured
  Origin. Missing origins, wildcards, and prefix lookalikes are rejected.
- Errors use bounded codes, HTTP statuses, retryability, and generated
  correlation IDs. No request token, session/setup identifier, provider text,
  journal field, receipt, or arbitrary detail map is returned.

### Composition and runtime wiring

- Added one Admin security composition root that constructs exactly one
  `SqliteControlStore`, one `NodeSecurityTokenService`, one
  `SecurityControlService`, and one `BootstrapCoordinationService`.
- The same store/token instances back the HTTP application projection and the
  accepted bootstrap coordinator.
- `StorageSecurityControlService` and `EncryptedLocalSecretStore` are composed
  only when an external control key is explicitly configured. Enabling secret
  functionality without that key fails closed; no key is generated or
  defaulted.
- An explicit `COLLAB_BOOTSTRAP_TOKEN`, when supplied, is registered through
  the accepted one-time control-store CAS. It is discarded by composition and
  is never returned or logged.
- Runtime option resolution accepts only `session | dev-picker`; rejects
  invalid values; rejects production dev-picker; and requires the explicit
  `COLLAB_DEV_PICKER_ENABLED=true` flag in non-production.
- `AppModule` mounts the security module. `main.ts`, wildcard legacy CORS,
  Turbo/root environment configuration, and legacy controllers were not
  changed.

## Files Written

### Existing files updated

- `apps/components/generic-sub-domain/admin/README.md`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.test.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/index.ts`
- `apps/components/generic-sub-domain/admin/app.module.ts`
- `apps/components/generic-sub-domain/admin/composition/index.ts`
- `apps/components/generic-sub-domain/admin/inbound.ts`
- `apps/components/generic-sub-domain/admin/package.json`
- `apps/components/generic-sub-domain/admin/read-model.ts`

### New bounded files

- `apps/components/generic-sub-domain/admin/adapters/inbound/http/bootstrap.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/bootstrap.controller.test.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/http-types.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/safe-http-error.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/security-cookies.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/security-http-policy.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/security/trusted-origin.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/admin-security-application.service.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/security-http.contracts.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/security-http.contracts.test.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/ports/team-security-directory.ts`
- `apps/components/generic-sub-domain/admin/composition/runtime/admin-security-runtime.options.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/index.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.composition.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.composition.test.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.module.ts`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase4b-contract-readiness/60-admin-security-http-implementation.md`

No Team, Workspace, Board, Web, legacy Admin storage controller, `main.ts`, E2E,
root/Turbo configuration, or other report was edited by this lane.

## Validation

### Final passing commands

```sh
npx vitest run apps/components/generic-sub-domain/admin
# 13 test files passed; 83 tests passed

npm --prefix apps/components/generic-sub-domain/admin run typecheck
# passed

npm --prefix apps/components/generic-sub-domain/admin run lint
# passed

npx prettier --check <the 25 Lane B Admin source/test/doc files>
# all matched files use Prettier code style

node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
# [component layer dependency] ok

node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
# [component hexagonal shape] ok

node governance/public-surfaces/package-export-surface-fitness.mjs
# [package export surface] ok

node governance/public-surfaces/root-facade-fitness.mjs
# [root facade] ok

node governance/documentation/module-documentation-fitness.mjs
# [module documentation] ok

git diff --check
# passed
```

The focused tests cover:

- all four coarse status projections and internal-field absence;
- valid, invalid, concurrent, and expired setup unlock/lookup;
- setup cookie flags, `/bootstrap` path, bounded lifetime, Secure mode, and
  clearing;
- exact-origin acceptance and missing/wildcard/prefix rejection;
- session-mode picker `404`;
- dev-picker opaque cookie issuance and preserved user response;
- opaque lookup, expiry, logout revocation, and clearing;
- owner/storage-administrator capability cross-product;
- bounded session, setup, storage administration, failure, and safe-error
  serialization;
- shared composition authority, conditional secret composition, missing-key
  fail-closed behavior, and auth-mode startup validation.

### Corrected validation attempts

- The first focused Vitest run had `81/82` passing because one new test invoked
  a throwing resolver outside `expect(() => ...)`. The test assertion was
  corrected; the subsequent `82/82` run and final `83/83` run passed.
- The first typecheck exposed the predecessor auth-test constructor calls plus
  two local narrowing issues. The auth tests were replaced with the selected
  opaque-session contract and the local types were corrected; all later
  typechecks passed.
- The first lint run found three type-only import violations. They were
  corrected; the final lint passed.
- The package-wide `format:check` reported 244 warnings, mostly existing
  generated `dist/**` output plus the new files before formatting. Lane files
  were formatted and the explicit targeted Prettier check passed; generated
  `dist/**` was preserved.

## Compatibility and Residual Stops

- Existing `GET /auth/session` and logout response intent is preserved, but
  session mode intentionally ignores the forgeable `collab_user_id` cookie.
- Existing picker callers must run only with explicit non-production
  `dev-picker`; session mode now returns `404`.
- The untouched legacy Team storage controller still exposes its prior
  mutation routes without these new guards. The implementation contract
  explicitly prohibited editing that controller; no new bootstrap storage
  mutation route was added.
- `main.ts` still owns legacy wildcard CORS. The selected new mutation routes
  enforce exact origins independently, but trusted production proxy/CORS
  behavior remains a separate root-runtime gate.
- Strict Turbo environment allowlisting for the new runtime inputs remains
  coordinator-owned and was not changed. Standard Turbo production startup is
  therefore not claimed.
- Bootstrap storage orchestration, atomic normal-session insertion in final
  commit, `POST /bootstrap/complete`, recovery-material issuance/delivery,
  invitation routes, Admin-to-Board service identity, provider provisioning,
  and wider Phase 7 authorization remain stopped/deferred exactly as recorded
  in the fan-in.
- Root `npm run typecheck` and `npm run fitness` remain coordinator fan-in
  commands because Lane A and unrelated shared-worktree changes were active
  concurrently.
