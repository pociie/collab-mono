# Workspace API

## Boundary

- Package: `@collab/app-board`
- Boundary key: `app-board`
- Source path: `apps/components/generic-sub-domain/board`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime API surface that composes workspace-model, admin
team runtime, and plugin-catalog capabilities into HTTP, RSC, CQRS, storage,
and subscription adapters.

## Responsibilities

- Start the workspace API runtime process and NestJS module.
- Expose workspace dashboard, deadline, stored mission, goal workspace,
  workspace runtime, document creation, storage, and subscription contracts.
- Expose the exact-service-identity internal Workspace provisioning boundary
  used by server-side bootstrap orchestration.
- Re-resolve browser sessions through Admin and enforce the frozen
  `RequestAuthority` contract across Workspace JSON, RSC, storage, graph,
  mission, and diagnostic routes.
- Resolve document, mission, goal, Team, and project scope before access so
  cross-Team and missing resources share one non-enumerating result.
- Compose CQRS handlers, RSC components, runtime options, read-model providers,
  storage providers, and subscription dispatchers.
- Provide service-client exports for consumers that call the workspace API.
- Keep runtime transport and storage implementation outside the core workspace
  model domain.

## Does Not Own

- Workspace model domain invariants and feature use cases.
- Team membership, team settings, or agent activation policy.
- Plugin catalog service decisions.
- Report event storage, provenance traversal, or chat gateway runtime behavior.

## Provided Collaborations

- Inbound Port: workspace API read/write, runtime, storage, and subscription
  contracts exported through `inbound`.
- Authorization Adapter: opaque browser session, exact Board service identity,
  and current on-behalf-of session resolution using the Admin-owned authority
  contract.
- Internal HTTP Adapter: request-scoped Workspace provisioning with bounded
  provider-neutral receipts; it is not a browser or package-public surface.
- Read Model: workspace dashboard, project workspace, mission workflow, document
  viewer plugin, and storage DTOs exported through `read-model`.
- Client Adapter: outbound HTTP client exports from the root entry.
- Composition Bundle: runtime provider modules and composition exports.

## Consumed Collaborations

- Inbound Port: workspace-model contracts and runtime service clients.
- Inbound Contract: `RequestAuthority` and safe authorization decisions from
  `@collab/app-admin/inbound`.
- Composition Port: workspace-model Notion provisioner and provider-neutral
  provisioning use case.
- Read Model: workspace-model, admin team runtime, and plugin-catalog
  projections needed for API responses.
- Runtime Adapter: NestJS, CQRS, HTTP, RSC, storage, subscription, gRPC, and
  local process environment.

## Public Surfaces

| Subpath                         | Purpose                                                             |
| ------------------------------- | ------------------------------------------------------------------- |
| `@collab/app-board`             | Workspace API public entry, inbound/read-model, and client exports. |
| `@collab/app-board/composition` | Runtime composition exports for local wiring.                       |

Do not deep-import runtime internals from another package. Add an explicit
export if a collaboration must become public.

## Structure Notes

Although this package contains domain-shaped DTOs for the runtime API, it is a
`runtime-app` boundary. Durable workspace policy belongs in
`@collab/feature-workspace-model`.

`POST /internal/workspace-storage/provision` is server-to-server only. It
requires the exact `COLLAB_INTERNAL_SERVICE_TOKEN` through the dedicated
internal service-token header and keeps provider credentials request-scoped.

Browser authority is resolved from `collab_session` by re-reading
`TEAM_SERVICE_URL/auth/session`; caller-provided actor headers are ignored.
Browser mutations require an exact member of `COLLAB_TRUSTED_ORIGINS`, and
credentialed CORS uses that same closed origin set. Production startup fails
when the set is empty.

General service callers use the same transport vocabulary as Admin:
`x-collab-service-id`, `x-collab-service-audience: board`,
`x-collab-service-token`, and optional
`x-collab-on-behalf-of-session`. Identities and their fixed closed capability
sets come only from `COLLAB_BOARD_SERVICE_IDENTITIES_JSON`; incomplete or wrong
service headers fail without browser-cookie fallback.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
npm run fitness:module-docs
```
