---
name: hexagonal-module-design
description: Use when designing or refactoring TypeScript or NestJS modules toward hexagonal architecture, inbound ports, domain boundaries, public facade control, and composition-root based dependency wiring.
---

# Hexagonal Module Design

Use this skill when a module needs clearer boundaries between domain behavior, application use-cases, adapters, and runtime composition. Keep the guidance general. Do not anchor decisions to one project, module, package name, or migration history unless the user explicitly asks for a project-specific plan.

## Core Intent

Design modules so that external consumers call explicit inbound ports, domain rules stay inside the domain boundary, and technology-specific code is isolated in adapters or composition roots.

Prefer decisions that make collaboration boundaries visible:

- what the module can do,
- what read contracts it exposes,
- what dependencies it needs,
- which runtime chooses concrete implementations.

## Layer Responsibilities

- `domain/` owns aggregates, entities, value objects, domain policies, invariants, and domain events.
- `application/` owns inbound ports, outbound ports, and use-cases.
- `adapters/` owns technology-specific inbound and outbound implementations.
- `composition/` owns dependency wiring, concrete adapter selection, runtime modules, provider tokens, and environment/runtime configuration.
- Root public files expose only stable module contracts.

Use this structure as a standard shape, not as a mandatory exhaustive tree:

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

Add more folders only when they reveal real domain capability or runtime responsibility.

## Public Surface Rules

- Prefer a thin root facade that re-exports `inbound.ts`, `read-model.ts`, and `composition/index.ts`.
- `inbound.ts` should expose inbound port contracts and their input/output types.
- `read-model.ts` should expose immutable snapshots, DTOs, projections, read views, or domain event read contracts.
- `composition/index.ts` may expose module assembly APIs needed by composition roots.
- Do not expose `domain/**`, `application/use-cases/**`, concrete `adapters/**`, or raw repository implementations from the root facade.
- Avoid deep imports from outside the module. If external code needs something, decide whether it belongs in `inbound.ts`, `read-model.ts`, or a composition-facing entry.

## Domain Rules

- Put business invariants in aggregates, domain objects, value objects, or domain policies.
- Domain code should not import frameworks, SDK clients, HTTP clients, database clients, Dapr clients, NestJS decorators, environment readers, or filesystem implementations.
- Expose immutable read contracts outside the module instead of mutable domain objects.
- Name domain folders after concepts and collaborations, not technologies.

## Collaboration-First Domain Modeling

Do not start by listing aggregate classes. Start from the collaboration each use-case must satisfy, then place Aggregate Root, Entity, Value Object, Policy, Factory, and Domain Service roles inside that collaboration.

- Name collaborations after domain events, business capabilities, or user-visible outcomes.
- Avoid names that describe implementation flow, such as `*Manager`, `*Handler`, `*Flow`, or `*Dispatch`, unless those words are part of the domain language.
- Aggregate Roots own their invariants and internal state transitions.
- Domain Services may coordinate decisions that require multiple aggregates.
- Policies express judgment rules and do not mutate state.
- Factories assemble collaborators or implementation choices; they should not absorb business judgment.
- Application use-cases should deliver business events to Aggregate Roots, Policies, or Domain Services instead of directly coordinating multiple aggregate internals.

For each use-case, write a collaboration inventory before naming objects:

| Item | Purpose |
|---|---|
| Requirement | User or system need this collaboration expresses |
| Collaboration name | Domain event, business capability, or user-visible outcome |
| Participants | Aggregate Root, Entity, Value Object, Policy, Factory, or Domain Service candidates |
| Entry point | Aggregate method, Policy, or Domain Service |
| State transition authority | Which aggregate may change which state |
| External dependency | Outbound port candidates such as repository, publisher, model, filesystem, or remote service |

## Use-Case Rules

- A use-case implements an inbound port.
- A use-case coordinates domain objects and outbound ports.
- A use-case should not import concrete adapters, SDK clients, controllers, RSC components, NestJS modules, or persistence implementations.
- Keep use-cases focused on workflow. Move conditional business decisions and invariants into domain policies or aggregates.
- Split outbound ports by capability so each use-case sees only the collaboration it needs.
- A use-case should usually load state, invoke the domain collaboration, persist results, and publish events.

## Factory and Policy Rules

- Use-cases do not create concrete adapters, SDK clients, repository implementations, policies, or domain services directly.
- If several ports, policies, or domain objects must be assembled, introduce a Factory or composition provider.
- A Factory chooses and assembles collaborators; business judgment stays in Policy or Aggregate.
- A Policy expresses domain judgment and must not call external systems.
- Aggregate-internal creation should usually be a named constructor or factory method on the Aggregate Root, such as `create`, `open`, `start`, `rehydrate`, or `fromSnapshot`.
- Use standalone Factory objects only when multiple collaborators or implementations must be coordinated.
- Consumer modules should use public composition entries instead of importing feature-internal factories.

## Adapter Rules

- Inbound adapters translate external protocols into inbound port calls. Examples: HTTP controllers, CQRS handlers, message subscriptions, CLI commands, RSC routes.
- Outbound adapters implement outbound ports with concrete technology. Examples: storage clients, HTTP clients, SDK clients, filesystem clients, Dapr clients.
- Adapters may know protocols and payload formats, but should not become the source of domain rules.
- Avoid making adapters import composition tokens unless the code is specifically part of runtime assembly.

## Composition Rules

- Composition roots may import concrete adapters, provider tokens, NestJS modules, SDK clients, Dapr clients, and runtime configuration.
- Composition should choose implementations; application should consume ports.
- Organize composition by capability or runtime concern, not by generic buckets alone.
- Provider tokens should represent collaboration contracts.
- Keep composition exports intentional. Prefer exposing modules and options, not internal provider arrays or factories.

Example shape:

```text
composition/
  runtime/
  cqrs/
  storage/
  read-model/
  subscriptions/
  rsc/
  index.ts
```

Rename these folders to match the module's domain language when a clearer capability name exists.

## Refactor Workflow

1. Identify the module's external inbound operations.
2. Write a collaboration inventory for each important use-case.
3. Identify the read models external consumers actually need.
4. Shrink the root facade to stable public contracts.
5. Move domain decisions from application/adapters into domain objects or policies.
6. Split use-cases by inbound port and keep them dependent on outbound ports.
7. Move concrete implementation selection into composition.
8. Group composition by capability.
9. Check imports against the layer rules.
10. Run the narrowest useful verification first, then broaden.

## Operational Checkpoints

For repeated structural refactors, pair this design skill with `hexagonal-project-structure`.

- Use [references/operational-checkpoints.md](references/operational-checkpoints.md) to decide when design guidance should become a script-backed governance check.
- Use project-structure scripts for audits; keep this skill focused on design judgment and collaboration boundaries.

## Import Review Checklist

Ask these questions while reviewing a change:

- Can external consumers use the module without deep imports?
- Does `domain/` avoid framework, SDK, infrastructure, and runtime imports?
- Does `application/` avoid concrete adapters and runtime composition?
- Do use-cases depend on ports and domain behavior instead of technology details?
- Are inbound adapters thin translators?
- Are outbound adapters concrete implementations of outbound ports?
- Does composition own dependency wiring and implementation selection?
- Is the public facade intentional and minimal?
- Has each important use-case identified its collaboration before naming objects?
- Are Factory, Policy, Domain Service, and Aggregate roles separated clearly?

## Avoid

- Adding unclear `Manager`, `Handler`, or `Service` interfaces.
- Creating interfaces only to mirror DTO shapes.
- Calling use-case factories from application services.
- Reusing internal domain objects as external DTOs.
- Repeating `switch(kind)` or `if kind === ...` logic across layers.
- Letting a Factory become a God Factory that owns business judgment.
- Letting a Policy create implementations or call external systems.
- Treating names like Projector, Assembler, Registry, or Catalog as mandatory patterns; use them only when they express the domain clearly.

## Migration Guidance

When refactoring an existing module, avoid trying to enforce every rule at once.

- Add stable public entries before removing legacy imports.
- Move consumers to the new public entries before deleting old surfaces.
- Keep behavior stable while moving files.
- Treat existing violations as migration targets; treat new violations as design regressions.
- Use warnings or tracking notes before turning architecture checks into hard failures.

## Output Expectations

When using this skill, explain the proposed structure in terms of domain capability, public surface, dependency direction, and runtime composition. Avoid over-specific folder trees unless the user asks for an implementation plan.
