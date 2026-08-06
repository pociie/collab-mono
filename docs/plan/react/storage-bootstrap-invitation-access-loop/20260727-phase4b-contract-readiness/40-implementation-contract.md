# Phase 4B Contract Foundation Implementation Contract

## Wave

Two source writers may run concurrently because they have disjoint module and
file ownership:

- Lane A: Workspace core and Board application mapping,
  `task_f72472054324` / `ctx_2dc60f41a089`;
- Lane B: Admin public security contracts, composition, and bounded HTTP,
  `task_f13f5954289e` / `ctx_6ead740d1d24`.

The coordinator owns Web changes, run reports, shared plan files, root
configuration, final fan-in, and any cross-lane correction.

## Lane A — Workspace Provisioning Foundation

### Sole Source Scope

- `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts`
- a new Workspace outbound provisioning port when needed
- a new provider-neutral Workspace provisioning use case
- `apps/components/core-domain/workspace/inbound.ts`
- `apps/components/core-domain/workspace/composition/workspace/workspace-storage-composition.ts`
- focused Workspace provisioning tests
- Board application inbound/outbound ports and use-case mapping under
  `apps/components/generic-sub-domain/board/application/**`
- Board CQRS storage commands/handlers and composition tokens/providers only if
  needed to prove the mapping
- focused Board application tests
- `50-workspace-board-implementation.md`

Do not edit provider adapters, Board HTTP controllers, `AppModule`, package
manifests, Admin, Team, Web, root configuration, or existing run reports.

### Required Contract

1. Model a closed provider-neutral input with operation ID, configuration
   revision, provider, stable team/project/work-area identity, optional expected
   resource revision, and an opaque request-scoped `credentialHandleId`.
2. Model closed phases, failure codes, diagnostics, disposition, success
   evidence, receipt, and success/failure results. Do not use arbitrary maps or
   strings for provider diagnostics.
3. The application use case validates bounded identifiers, revisions, area
   uniqueness/count, provider/result agreement, and complete success evidence.
4. Receipt construction is deterministic and uses a supplied outbound digest
   collaboration. Application code must not import Node crypto.
5. Success is returned only after provider reconciliation and projection reload
   evidence are present.
6. Provider failures remain bounded. A thrown error maps to safe `internal`
   failure without raw exception text.
7. Obsidian missing-state can return
   `obsidian-create-if-absent-unproven`; no PUT/PATCH behavior is added.
8. Retry with the same operation and converged evidence returns the same
   receipt; relevant safe evidence changes the receipt.
9. The result never contains the credential handle, credential, secret
   reference, provider response, request ID, URL, raw exception, or mutable
   display label.
10. Board mapping preserves all bounded input/output fields without importing a
    Workspace adapter or adding a second journal.

### Required Tests

- matched, created, and reconciled success;
- deterministic replay and changed-evidence receipt;
- provider mismatch, invalid evidence, invalid input, duplicate work areas;
- conflict, read-only, invalid schema, cleanup required, unavailable, and
  safe internal exception mapping;
- missing Obsidian resource with zero mutation in the fake;
- serialized output absence checks for sensitive and unbounded fields;
- Board application mapping and retry preservation.

## Lane B — Admin Security HTTP Foundation

### Sole Source Scope

- `apps/components/generic-sub-domain/admin/domain/security-control/**`
- `apps/components/generic-sub-domain/admin/application/security-control/**`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts`
- new bounded bootstrap/security HTTP controller/helper files and tests
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/**`
  only when required by composition tests; no schema change in this wave
- `apps/components/generic-sub-domain/admin/adapters/outbound/secret-store/**`
  only for composition, not cryptographic redesign
- new `apps/components/generic-sub-domain/admin/composition/security-control/**`
- `apps/components/generic-sub-domain/admin/composition/runtime/**` only for
  module wiring/options
- `apps/components/generic-sub-domain/admin/app.module.ts`
- `apps/components/generic-sub-domain/admin/inbound.ts`
- `apps/components/generic-sub-domain/admin/read-model.ts`
- `apps/components/generic-sub-domain/admin/package.json` only for explicit
  `./inbound` and `./read-model` exports
- `apps/components/generic-sub-domain/admin/README.md` if collaborations change
- `60-admin-security-http-implementation.md`

Do not edit legacy Team storage controllers, Board, Workspace, Team, Web,
`main.ts`, Turbo/root configuration, E2E, or run reports.

### Required Contract

1. Define immutable coarse bootstrap status, minimal setup progress, safe
   failure, capability-bearing authenticated session, storage health, and
   storage administration DTOs on explicit inbound/read-model surfaces.
2. Compose one shared `SqliteControlStore`, `NodeSecurityTokenService`,
   `SecurityControlService`, `BootstrapCoordinationService`, and
   `StorageSecurityControlService`. Compose the encrypted secret store only when
   a configured key exists; fail closed rather than invent a key.
3. Resolve auth mode from a closed `session | dev-picker` vocabulary. Invalid
   mode fails startup. `dev-picker` is allowed only in explicit non-production
   configuration.
4. Register the bootstrap token once from explicit runtime input. Never log or
   return it.
5. Add `GET /bootstrap/status`, `POST /bootstrap/unlock`, and protected
   `GET /bootstrap/setup`. The setup projection is derived from durable server
   state/session and may expose only the initial `storage` route in this wave.
6. Use a random opaque HttpOnly setup cookie scoped to `/bootstrap`; clear it
   on invalid/expired/ready state. Cookie maximum age must not exceed the
   persisted session expiry.
7. Replace session-mode auth lookup/logout with opaque normal-session cookies.
   Invalid session projects unauthenticated. Logout revokes the server session
   before clearing the cookie.
8. In `dev-picker`, user selection may issue an opaque normal session but the
   literal user ID is never the cookie value. Picker routes return non-
   enumerating `404` in `session` mode.
9. Build session projection from current Team membership plus the Admin
   permission store. Team owner projects Team management capabilities only;
   `storage:manage` appears only from the Admin permission.
10. Add exact trusted-origin verification helpers for mutation routes. No
    wildcard acceptance or URL-prefix bypass.
11. Return bounded codes and HTTP status without provider/exception text,
    journal internals, setup/session IDs, receipt IDs, secret references,
    tokens, or arbitrary detail maps.
12. Do not expose storage mutation/provision/complete routes, issue recovery
    material, or claim full Phase 4.

### Required Tests

- four coarse status projections and absence of internal fields;
- valid/invalid/concurrent/expired setup unlock and setup lookup;
- setup cookie flags, path, bounded lifetime, and clearing;
- exact trusted-origin allow/reject;
- session-mode picker `404`;
- dev-picker issues an opaque cookie and preserves current response intent;
- opaque session lookup, expiry, logout revocation, and clearing;
- owner versus storage-admin capability cross-product;
- DTO serialization absence checks;
- composition uses the same control-store authority and fails closed for
  missing secret-store key when secret functionality is requested.

## Shared Stop Conditions

- A writer needs the other writer's unaccepted implementation.
- A public DTO needs a raw provider, SDK, NestJS, SQLite, crypto, cookie, or
  secret-store type.
- A package-root export, root workspace/TypeScript/configuration edit, provider
  mutation, or external HTTP mounting becomes necessary.
- A test passes only by weakening a closed union, returning raw errors, or
  persisting a credential/handle.
- Existing unrelated dirty worktree changes overlap an assigned file.

## Validation

Each writer runs its focused tests, package typecheck, lint, targeted format,
and component dependency/shape checks. The coordinator then runs:

```sh
npx vitest run apps/components/core-domain/workspace
npx vitest run apps/components/generic-sub-domain/board
npx vitest run apps/components/generic-sub-domain/admin
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/web/react run lint
npm run typecheck
npm run fitness
```
