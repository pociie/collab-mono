# Hexagonal Project Structure Rules

Use these rules when reviewing or refactoring a TypeScript/NestJS feature module.

## Canonical Source Shape

Prefer this source shape for feature modules:

```text
feature-module/
  domain/
    <concept>/
      index.ts
      <aggregate-root>.ts
      <entity>.ts
      <value-object>.ts
      <policy>.ts
      <domain-service>.ts
      <domain-event>.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
      <capability>/
  adapters/
    inbound/
    outbound/
  composition/
    index.ts
    <capability-or-runtime-concern>.ts
  inbound.ts
  read-model.ts
  index.ts
```

Optional public entries are allowed when they represent stable external contracts, for example `outbound.ts`, `runtime-orchestration.ts`, `ui.ts`, or `worker.ts`.

Generated/runtime folders are not source architecture:

```text
dist/
.turbo/
coverage/
node_modules/
```

Do not use generated folders to justify source structure decisions.

## Public Facade Rules

The module root should expose only stable public contracts.

Recommended roles:

- `index.ts`: small public facade and feature id; re-export only intentional entries.
- `inbound.ts`: inbound port contracts and input/output types.
- `read-model.ts`: immutable read models, snapshots, event read contracts, and externally consumed projections.
- `composition/index.ts`: composition entry points that consumers or application shells need to assemble the module.
- `outbound.ts`: optional contracts that consuming orchestrators must implement.

Avoid:

- root barrels that export every internal file;
- external consumers importing `application/use-cases/**`;
- external consumers importing concrete `adapters/**`;
- exposing mutable domain objects as external DTOs;
- exposing repository implementations or provider clients from public facades.

## Layer Ownership

### Domain

Owns:

- aggregate roots, entities, value objects;
- domain policies;
- domain services;
- domain events;
- invariants and lifecycle transitions.

Must not import:

- SDK clients;
- CLI process runners;
- HTTP clients;
- filesystem implementations;
- storage clients;
- NestJS decorators/modules/providers;
- websocket clients;
- UI framework types;
- foreign module internals.

Each `domain/<concept>/index.ts` may export only the module-internal domain surface needed by the rest of the feature: aggregate root, factory contract, domain service contract, policy contract, value objects, snapshots, refs, and events.

### Application

Owns:

- inbound port implementations;
- outbound port contracts;
- use-case orchestration;
- application assemblers/projectors that convert between public DTOs and domain inputs/outputs;
- compatibility wrappers needed to preserve public contracts.

Must not own:

- business invariants;
- reusable domain judgments;
- concrete adapter construction;
- runtime DI provider declarations;
- provider SDK or framework details.

`application/ports/inbound/` should hold use-case contracts.
`application/ports/outbound/` should hold dependency contracts grouped by capability.
`application/use-cases/<capability>/` should hold implementation files and capability-local helpers.

Avoid long-term `.ts` implementation files directly under `application/` or `application/use-cases/`. During migration, treat them as classification targets.

### Adapters

Own:

- inbound protocol translation;
- outbound concrete implementations;
- SDK, CLI, MCP, filesystem, storage, HTTP, websocket, UI, and provider-specific code.

Adapters should call inbound ports or implement outbound ports.
Adapters should not become the source of domain decisions.

### Composition

Owns:

- concrete implementation selection;
- NestJS providers/modules;
- dependency wiring;
- runtime options;
- environment-based selection;
- provider tokens.

Organize composition by capability or runtime concern, not by generic technology buckets alone.

Composition may import concrete adapters and use-case factories.
Application and domain should not import composition.

## Application Capability Grouping

Group application use cases by external capability, not by current helper names.

Good capability groups:

- `runtime-preparation/`
- `runtime-execution/`
- `agent-definition/`
- `workflow-declaration/`
- `dynamic-workflow/`
- `handoff/`
- `tooling/`
- `confidence/`
- `quality/`
- `improvement/`
- `negotiation/`

Bad grouping signals:

- `helpers/`
- `utils/`
- `services/`
- `managers/`
- large flat `application/` directories full of unrelated `.ts` files;
- flat `use-cases/` directories where runners, projectors, requirements, and helpers for different capabilities are mixed.

When migrating, classify each flat helper before moving it:

- domain judgment -> domain policy, value object, aggregate method, or domain service;
- DTO conversion -> application assembler/projector inside the relevant capability;
- provider detail -> adapter or composition;
- use-case workflow -> capability-specific use-case implementation;
- shared technical utility -> application shared area only if used by several capabilities and not domain-specific.

## Composition Naming

Name composition files by what they assemble for the module, for example:

```text
composition/
  runtime-execution-preparation.ts
  runtime-execution-policy.ts
  model-interaction.ts
  handoff-context-package.ts
  quality-observation.ts
```

Avoid names that hide the collaboration, such as:

- `providers.ts` when it becomes a grab bag;
- `factory.ts` without the capability it assembles;
- `setup.ts`;
- `utils.ts`.

NestJS-specific modules may use `*.module.ts` in the consuming service module, but feature-level composition should still expose intentional assembly APIs.

## Import Direction

Allowed direction:

```text
composition -> adapters -> application -> domain
composition -> application
application -> domain
adapters -> application ports
```

Forbidden direction:

```text
domain -> application
domain -> adapters
domain -> composition
application -> adapters
application -> composition
adapters -> composition
foreign feature -> internal application/use-cases
```

External modules should use public facades, not deep imports.
