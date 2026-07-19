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
- Read Model: workspace dashboard, project workspace, mission workflow, document
  viewer plugin, and storage DTOs exported through `read-model`.
- Client Adapter: outbound HTTP client exports from the root entry.
- Composition Bundle: runtime provider modules and composition exports.

## Consumed Collaborations

- Inbound Port: workspace-model contracts and runtime service clients.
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

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
npm run fitness:module-docs
```
