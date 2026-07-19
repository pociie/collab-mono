# Team API

## Boundary

- Package: `@collab/app-admin`
- Boundary key: `app-admin`
- Source path: `apps/components/generic-sub-domain/admin`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime API surface that composes team-collaboration and
agent-runtime contracts into HTTP, RSC, CQRS, storage, and local settings
adapters.

## Responsibilities

- Start the team API runtime process and NestJS module.
- Expose team navigation, dashboard, work-area, workspace context, personal
  settings, agent settings, storage, and health read/write capabilities.
- Compose CQRS handlers, RSC components, runtime options, read-model providers,
  storage providers, and personal settings providers.
- Provide service-client exports for other runtime apps that call the team API.
- Keep runtime transport and storage implementation outside the core team
  collaboration domain.

## Does Not Own

- Team collaboration domain invariants and feature use cases.
- Agent runtime domain policy or execution driver implementation.
- Workspace mission, goal, and document lifecycle.
- Plugin catalog service logic, report events, or provenance traversal.

## Provided Collaborations

- Inbound Port: team API read/write contracts exported through `inbound`.
- Read Model: team navigation, dashboard, workspace context, settings, work-area,
  plugin setting, and storage DTOs exported through `read-model`.
- Client Adapter: outbound HTTP client exports from the root entry.
- Composition Bundle: runtime provider modules and composition exports.

## Consumed Collaborations

- Inbound Port: team-collaboration and agent-runtime contracts.
- Read Model: team, agent, settings, and storage projections from the owning
  feature packages.
- Runtime Adapter: NestJS, CQRS, HTTP, RSC, local settings, and storage adapters.

## Public Surfaces

| Subpath                         | Purpose                                                        |
| ------------------------------- | -------------------------------------------------------------- |
| `@collab/app-admin`             | Team API public entry, inbound/read-model, and client exports. |
| `@collab/app-admin/composition` | Runtime composition exports for local wiring.                  |

Do not deep-import runtime internals from another package. Add an explicit
export if a collaboration must become public.

## Structure Notes

Although this package contains domain-shaped DTOs for the runtime API, it is a
`runtime-app` boundary. Durable team policy belongs in
`@collab/feature-team-collaboration`.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm run fitness:module-docs
```
