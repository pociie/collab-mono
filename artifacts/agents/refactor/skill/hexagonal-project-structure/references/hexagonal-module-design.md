# Hexagonal Module Design

Use this reference when a structural refactor needs design judgment before file
movement or fitness hardening.

## Layer Responsibilities

- `domain/` owns aggregates, entities, value objects, policies, domain
  services, invariants, and domain events.
- `application/` owns inbound ports, outbound ports, and use-case
  orchestration.
- `adapters/` owns inbound protocol translation and outbound technology
  implementations.
- `composition/` owns dependency wiring, concrete adapter selection, runtime
  modules, provider tokens, and environment/runtime configuration.
- Root public files expose stable module contracts only.

Recommended shape:

```text
module/
  domain/
  application/
    ports/
      inbound/
      outbound/
    use-cases/
  adapters/
    inbound/
    outbound/
  composition/
  inbound.ts
  read-model.ts
  index.ts
```

Add folders only when they reveal a real domain capability or runtime
responsibility.

## Public Surface Rules

- Keep root facades thin and intentional.
- `inbound.ts` exposes inbound port contracts and command/query input/output
  types.
- `read-model.ts` exposes immutable snapshots, DTOs, projections, read views,
  and domain event read contracts.
- `composition/index.ts` exposes assembly APIs needed by composition roots.
- Avoid exporting `domain/**`, `application/use-cases/**`, concrete
  `adapters/**`, repository implementations, provider clients, or mutable
  domain objects.
- If external code needs an internal type, decide whether it belongs in
  `inbound.ts`, `read-model.ts`, or a composition-facing entry.

## Collaboration-First Modeling

Do not start by listing aggregate classes. Start from the collaboration each
use-case must satisfy.

For each important use-case, capture:

| Item                       | Purpose                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| Requirement                | User or system need the collaboration expresses                                              |
| Collaboration name         | Domain event, business capability, or user-visible outcome                                   |
| Participants               | Aggregate root, entity, value object, policy, factory, or domain service candidates          |
| Entry point                | Aggregate method, policy, or domain service                                                  |
| State transition authority | Which aggregate may change which state                                                       |
| External dependency        | Outbound port candidates such as repository, publisher, model, filesystem, or remote service |

Split a collaboration when it must be described with more than one core verb,
for example "collect and analyze" or "analyze and apply".

## Use-Case And Port Rules

- A use-case implements an inbound port.
- A use-case coordinates domain objects and outbound ports.
- A use-case should not import concrete adapters, SDK clients, controllers, RSC
  components, NestJS modules, or persistence implementations.
- Split outbound ports by capability so each use-case sees only the
  collaboration it needs.
- A use-case should usually load state, invoke the domain collaboration, persist
  results, and publish events.

## Factory And Policy Rules

- Use-cases do not create concrete adapters, SDK clients, repository
  implementations, policies, or domain services directly.
- If several ports, policies, or domain objects must be assembled, introduce a
  factory or composition provider.
- A factory chooses and assembles collaborators; business judgment stays in
  policy, aggregate, or domain service.
- A policy expresses domain judgment and must not call external systems.
- Aggregate-internal creation should usually be a named constructor or factory
  method such as `create`, `open`, `start`, `rehydrate`, or `fromSnapshot`.

## Migration Posture

- Add stable public entries before removing legacy imports.
- Move consumers to the new public entries before deleting old surfaces.
- Keep behavior stable while moving files.
- Treat existing violations as migration targets and new violations as
  regressions.
- Start new checks in report-only mode unless the team has accepted them as
  hard governance.
