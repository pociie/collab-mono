# Provenance Service

## Boundary

- Package: `@collab/service-provenance`
- Boundary key: `service-provenance`
- Source path: `apps/components/generic-sub-domain/provenance`
- Governance role: `generic-subdomain-service`
- Shape: `full-hexagonal`

This module owns the provenance service domain for traversing report trace
graphs and explaining how evidence, publications, goals, and work history are
connected.

## Responsibilities

- Normalize upstream report trace snapshots into provenance graph structures.
- Trace evidence and publication paths across mission, goal, workflow, step,
  adjustment, feedback, decision, evidence, and publication nodes.
- Provide read-side use cases for evidence and publication provenance queries.
- Keep graph traversal and diagnostic policy independent of transport or
  persistence implementations.
- Expose Dapr, gRPC, and engine integration through explicit public subpaths.

## Does Not Own

- Recording report facts or maintaining the report event journal.
- Workspace document parsing, mission drafting, or goal lifecycle ownership.
- Agent runtime execution, chat routing, or model interaction.
- Concrete diff generation, object storage, or remote API clients except behind
  outbound ports and adapters.

## Provided Collaborations

- Inbound Port: trace evidence and trace publication query contracts.
- Read Model: tracking graph, tracking seed, provenance path, and diagnostic
  contracts.
- Runtime Adapter: gRPC inbound adapter and Dapr report-trace reader adapter.
- Composition Bundle: provenance use-case composition factories.

## Consumed Collaborations

- Outbound Port: report trace reader and hierarchy relation inspector
  capabilities.
- Read Model: report trace graph and evidence/publication identifiers from the
  reporting service.
- Runtime Adapter: Dapr, gRPC, or local adapters supplied by a composition root.

## Public Surfaces

| Subpath                             | Purpose                           |
| ----------------------------------- | --------------------------------- |
| `@collab/service-provenance`        | Domain and application contracts. |
| `@collab/service-provenance/engine` | Provenance composition root.      |
| `@collab/service-provenance/grpc`   | gRPC inbound adapter.             |
| `@collab/service-provenance/dapr`   | Dapr report trace reader adapter. |

Do not deep-import adapter or composition files. Add a package export before a
new collaboration becomes public.

## Structure Notes

This is a read-side service. It may derive indexes or projections from report
data, but it must not become the source of truth for report events.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/provenance run typecheck
npm --prefix apps/components/generic-sub-domain/provenance run lint
npm run fitness:module-docs
```
