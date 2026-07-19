# Plugin Catalog App

## Boundary

- Package: `@collab/app-plugin-catalog`
- Boundary key: `app-plugin-catalog`
- Source path: `apps/components/supporting-domain/plugin-catalog`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime process that serves the plugin catalog gRPC API by
wiring the plugin-catalog service engine into NestJS microservice startup.

## Responsibilities

- Start the plugin catalog gRPC runtime process.
- Create the NestJS microservice module and controller for plugin catalog
  methods.
- Bind `@collab/service-plugin-catalog/engine` to the gRPC transport.
- Read runtime configuration such as service URLs and bind addresses from the
  process environment.

## Does Not Own

- Plugin catalog domain decisions or slot filtering use cases.
- Team or personal settings persistence.
- Tool launch readiness, local installation, preview surfaces, or tool registry
  generation.
- Public reusable library contracts.

## Provided Collaborations

- Runtime Adapter: NestJS microservice startup and gRPC controller methods.
- Composition Bundle: process-level binding from service engine to transport.

## Consumed Collaborations

- Public Surfaces: `@collab/service-plugin-catalog/engine` and
  `@collab/service-plugin-catalog/grpc`.
- Runtime Adapter: NestJS, gRPC transport, proto path resolution, and process
  environment configuration.

## Public Surfaces

This package has no public `exports` map. Treat it as a runtime app entrypoint,
not as a reusable library contract.

## Structure Notes

This package is intentionally thin. Service logic belongs in
`@collab/service-plugin-catalog`; this package owns process wiring.

## Validation

```sh
npm --prefix apps/components/supporting-domain/plugin-catalog run typecheck
npm --prefix apps/components/supporting-domain/plugin-catalog run lint
npm --prefix apps/components/supporting-domain/plugin-catalog run build
npm run fitness:module-docs
```
