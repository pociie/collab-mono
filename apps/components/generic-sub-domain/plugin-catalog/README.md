# Plugin Catalog Service

## Boundary

- Package: `@collab/service-plugin-catalog`
- Boundary key: `service-plugin-catalog`
- Source path: `apps/components/generic-sub-domain/plugin-catalog`
- Governance role: `generic-subdomain-service`
- Shape: `full-hexagonal`

This module owns the server-authoritative plugin catalog service domain and the
use cases that map plugin activations to service slots.

## Responsibilities

- Define the plugin catalog entries that server-side consumers can trust.
- Read user or team plugin activation maps through an outbound port.
- Provide slot plugin map lookup and document overview transformation use cases.
- Expose gRPC, client, and engine surfaces through explicit package subpaths.
- Keep HTTP or personal-settings integration behind adapters and composition.

## Does Not Own

- Tool launch UX, local tool installation, or preview surface readiness.
- Team or personal settings persistence.
- Runtime process startup for the plugin catalog app.
- Plugin manifest authoring outside the server catalog contract.

## Provided Collaborations

- Inbound Port: slot plugin map and catalog lookup use-case contracts.
- Read Model: plugin catalog entries and slot plugin map results.
- Client Adapter: gRPC client surfaces.
- Runtime Adapter: gRPC inbound adapter.
- Composition Bundle: plugin catalog service and engine factories.

## Consumed Collaborations

- Outbound Port: plugin activation reader capability.
- Runtime Adapter: team HTTP activation reader or personal-settings adapter
  supplied by composition.
- Read Model: service identifiers and plugin slot identifiers from consuming
  apps.

## Public Surfaces

| Subpath                                      | Purpose                           |
| -------------------------------------------- | --------------------------------- |
| `@collab/service-plugin-catalog`             | Domain and application contracts. |
| `@collab/service-plugin-catalog/grpc`        | gRPC inbound adapter.             |
| `@collab/service-plugin-catalog/grpc-client` | gRPC client compatibility entry.  |
| `@collab/service-plugin-catalog/client`      | gRPC client adapter.              |
| `@collab/service-plugin-catalog/engine`      | Service composition root.         |

Do not deep-import adapter or composition files. Add a package export before a
new collaboration becomes public.

## Structure Notes

This module is the service-domain source of truth for catalog logic. The
runtime app that starts a gRPC process lives in a separate package.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/plugin-catalog run typecheck
npm --prefix apps/components/generic-sub-domain/plugin-catalog run build
npm run fitness:module-docs
```
