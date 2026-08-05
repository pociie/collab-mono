# Phase 4C Board Internal Workspace Provisioning

## Execution Provenance

| Field            | Value                                                               |
| ---------------- | ------------------------------------------------------------------- |
| `execution_mode` | `orca_orchestration_source_implementation`                          |
| Executor         | dispatched Codex worker `term_d75f0bb0-7370-4253-9cc0-9d364bac6ecc` |
| Coordinator      | `term_8d69229e-e79d-4e25-9871-1a94def02dfd`                         |
| Task             | `task_e9a14b03f34a`                                                 |
| Dispatch         | `ctx_df88231777f6`                                                  |
| Completed        | `2026-07-28T00:35:36+09:00`                                         |

This lane wrote only Board source/tests, the Board responsibility README, and
this report. It preserved the already-materialized Phase 4B Board
provider-neutral application/CQRS/composition changes and all unrelated
Workspace, Team, Admin, Web, root, active-plan, and other report changes.

## Selected Contract

The Board runtime now mounts exactly one narrow server-to-server endpoint:

```text
POST /internal/workspace-storage/provision
x-collab-internal-service-token: <exact configured token>
```

The service identity is configured only through
`COLLAB_INTERNAL_SERVICE_TOKEN`.

- The configured and presented values must each be between 32 and 512
  characters.
- The values are SHA-256 digested and compared with Node
  `timingSafeEqual`; the raw configured value is never logged or returned.
- Missing/invalid configuration, a missing header, a wrong value, a value with
  extra whitespace, and a multi-valued header all fail closed with the same
  bounded `401` response.
- Authentication is evaluated before request validation or provider
  invocation.
- There is no Origin, cookie, development-mode, browser, route-prefix, or
  public bypass.

The closed request body is:

```ts
{
  operationId: string;
  configurationRevision: number;
  provider: 'notion' | 'obsidian';
  teamId: string;
  projectId: string;
  workAreaIds: string[];
  expectedResourceRevision?: string;
  credentialHandleId: string;
  configuredResourceId?: string;
  storageCredential: string;
}
```

All provider-neutral operation fields retain the Workspace bounds and closed
provider vocabulary. Unknown request fields are rejected. Notion additionally
requires an explicit bounded `configuredResourceId`; it may identify the
already-selected database/data source or the explicitly confirmed page parent.
Board never searches for or selects an arbitrary page parent.

## Provider And Secret Lifetime

The raw `storageCredential` crosses only this authenticated internal boundary.
The composition service:

1. retains it in a call-local variable;
2. resolves it only when the accepted Workspace provisioner asks for the exact
   request `credentialHandleId`;
3. supplies the explicit request-scoped Notion resource ID;
4. invokes `createWorkspaceNotionStorageProvisioner`;
5. passes that provisioner through the accepted
   `createWorkspaceStorageComposition(...).provisionStorage` use case;
6. clears its local credential reference in `finally`.

This path never calls the legacy Board configuration, status, reload, switch,
test, manifest-sync, or resource-ID persistence operations. It does not place
the credential or resource ID in a receipt digest, process field, environment
write, log, response, provider error, or Board journal. Admin remains the sole
owner of bootstrap journaling and durable secret/configuration state.

Notion returns only the existing provider-neutral result and deterministic
receipt after the Workspace provisioner has validated resource, schema, and
projection evidence. Raw provider exceptions and provider-factory failures
collapse to the bounded `internal` result.

Obsidian remains intentionally stopped for missing first-time state:

```ts
{
  ok: false,
  phase: 'inspect',
  failureCode: 'conflict',
  retryable: false,
  reconciliationRequired: true,
  diagnostics: [
    'resource-not-found',
    'obsidian-create-if-absent-unproven',
  ],
}
```

No Obsidian PUT, PATCH, initializer, or success receipt was added.

## Layering

- `application/ports/inbound` owns the internal provisioning port and closed
  request contract.
- `adapters/inbound/http` owns the dedicated controller, header authentication,
  safe HTTP rejection, and timing-resistant Node crypto verifier.
- `composition/workspace-storage` wires request-scoped access to the public
  Workspace Notion provisioner and provider-neutral use case.
- `app.module.ts` mounts the controller and binds the application port.
- The broad legacy `AdminController` was not edited or reused.
- No Workspace adapter internals or application deep imports were added.

## Files Written

1. `apps/components/generic-sub-domain/board/README.md`
2. `apps/components/generic-sub-domain/board/app.module.ts`
3. `apps/components/generic-sub-domain/board/application/ports/inbound/internal-workspace-provisioning.ts`
4. `apps/components/generic-sub-domain/board/adapters/inbound/http/security/internal-service-identity.ts`
5. `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-provisioning.controller.ts`
6. `apps/components/generic-sub-domain/board/adapters/inbound/http/internal-workspace-provisioning.controller.test.ts`
7. `apps/components/generic-sub-domain/board/composition/workspace-storage/internal-workspace-provisioning.service.ts`
8. `apps/components/generic-sub-domain/board/composition/workspace-storage/internal-workspace-provisioning.service.test.ts`
9. `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase4c-provider-orchestration/27-board-internal-provisioning.md`

## Behavioral Proof

Controller and identity tests cover:

- missing external token configuration;
- missing, wrong, non-exact, and multi-valued presented identity;
- exact configured identity;
- authentication before invalid-request projection;
- safe bounded success return.

Composition service tests cover:

- request-scoped raw credential and exact handle resolution;
- explicit Notion resource/page-parent requirement;
- closed request and provider-neutral input validation;
- safe success receipt;
- safe bounded provider failure;
- raw credential, provider URL/body, and exception non-disclosure;
- deterministic replay;
- stopped Obsidian first-time creation with no Notion/provider mutation path.

## Validation

Passed:

```text
npx vitest run apps/components/generic-sub-domain/board
# 4 files passed; 16 tests passed

npm --prefix apps/components/generic-sub-domain/board run typecheck

npm --prefix apps/components/generic-sub-domain/board run lint

node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
# [component hexagonal shape] ok

node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
# [component layer dependency] ok

npx prettier --check <eight Board source/test/doc files plus this report>

git diff --check -- apps/components/generic-sub-domain/board \
  docs/plan/react/storage-bootstrap-invitation-access-loop/\
20260727-phase4c-provider-orchestration/27-board-internal-provisioning.md
```

## Residuals

- No live Notion resource was mutated; production Notion behavior remains
  covered by the accepted Workspace v5 adapter/provisioner tests.
- Admin's authenticated outbound client, credential resolution, resource
  lookup, and journal composition are coordinator/another-lane work and were
  not added inside Board.
- Service-token generation, secure distribution, and rotation are deployment
  responsibilities; Board deliberately fails closed until a bounded token is
  configured.
- Obsidian first-time creation remains unavailable until a reviewed exclusive
  create-if-absent transport exists.
- The broad legacy Board Admin HTTP surface remains unchanged and is not a
  completion claim for browser authorization hardening.
