# Reporting Service

## Boundary

- Package: `@collab/service-reporting`
- Boundary key: `service-reporting`
- Source path: `apps/components/generic-sub-domain/reporting`
- Governance role: `generic-subdomain-service`
- Shape: `full-hexagonal`

This module owns the reporting service domain for mission report streams,
workspace snapshots, review decisions, evidence records, publication packages,
and trace graph construction.

## Responsibilities

- Start and evolve mission report streams from command use cases.
- Capture workspace, goal, workflow, step, prompt, adjustment, evidence, review,
  and publication facts as report state.
- Restore report state from event streams and calculate trace graph projections.
- Expose reader and command ports for report creation, deployment, and lookup.
- Provide UI, gRPC, client, and engine surfaces through explicit public
  subpaths.

## Does Not Own

- Workspace document parsing, mission drafting, or goal lifecycle ownership.
- Agent runtime execution, model selection, or workflow planning internals.
- Provenance traversal over already-built trace graphs.
- Concrete process startup, deployment topology, or persistent infrastructure
  beyond outbound ports and adapters.

## Provided Collaborations

- Inbound Port: report command, deploy mission report, and report reader
  contracts.
- Read Model: report, workspace snapshot, evidence, review, publication, and
  trace graph domain contracts.
- Client Adapter: report gRPC client surface.
- Runtime Adapter: gRPC adapter and UI dispatcher surfaces.
- Composition Bundle: in-memory and configurable report composition factories.

## Consumed Collaborations

- Outbound Port: report repository, event journal, event id generator, and clock
  capabilities.
- Read Model: workspace and execution snapshots supplied by upstream runtime
  modules.
- Runtime Adapter: storage, transport, and UI bindings supplied by composition
  or app runtime packages.

## Public Surfaces

| Subpath                            | Purpose                            |
| ---------------------------------- | ---------------------------------- |
| `@collab/service-reporting`        | Domain and application contracts.  |
| `@collab/service-reporting/client` | Report gRPC client adapter.        |
| `@collab/service-reporting/engine` | Report composition root.           |
| `@collab/service-reporting/grpc`   | gRPC inbound adapter.              |
| `@collab/service-reporting/ui`     | UI dispatcher and state selectors. |

Do not deep-import adapter or composition files. Add a package export before a
new collaboration becomes public.

## Structure Notes

This is a full hexagonal service module. Domain and application code should stay
transport-independent; gRPC, UI, persistence, and memory implementations must
remain adapter or composition concerns.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/reporting run typecheck
npm --prefix apps/components/generic-sub-domain/reporting run test
npm --prefix apps/components/generic-sub-domain/reporting run lint
npm run fitness:module-docs
```
