# Loop Architecture Agentic Architecture Component Roadmap

## Selection

- Status: completed
- Objective: remove the obsolete Loop Architecture `workflow/**` ownership
  implication, represent framework-level Workflow-pattern decisions as one
  `agentic-architecture` component, and bind every routing, Workflow, and
  coordination pattern to the component that owns its framework capability.
- Authority effect: none
- Runtime effect: none

## Six-Mode Routing Packet

- purpose: refactor and validate reusable architecture source;
- effect intent: repository-local mutation;
- output shape: validated reusable component candidate;
- temporal shape: multi-step bounded change;
- contribution shape: one integration owner;
- selected mode: `loop`;
- selected architecture: ordered pipeline with focused validation feedback.

Routing selects structure only. It does not grant phase, execution, acceptance,
integration, or settlement authority.

## Target Ownership

```text
artifacts/workflows/**
  -> owns reusable inter-Loop Workflow compositions

artifacts/loop-architecture/components/agentic-architecture/**
  -> owns Workflow-pattern qualification and Agentic Architecture decision

artifacts/loop-architecture/patterns/**/native descriptor
  -> declares policy and exact componentRef
  -> does not become a second framework capability owner
```

Routing patterns bind `execution-routing`; Workflow patterns bind
`agentic-architecture`; coordination patterns bind
`agent-architecture-coordination`.

## Phases

1. [Ownership and component boundary](phases/10-ownership-and-component-boundary.md)
2. [Pattern ownership and validation](phases/20-pattern-ownership-and-validation.md)
3. [Composition migration and verification](phases/30-composition-migration-and-verification.md)

## Completion Contract

1. `artifacts/loop-architecture/workflow/**` has no semantic or discovery role;
2. reusable Workflow compositions remain under `artifacts/workflows/**`;
3. the former Workflow-pattern selection component is represented as
   `components/agentic-architecture`;
4. every native architecture pattern resolves one exact owning component;
5. composition, algorithm, adaptive reassessment, and documentation refs use
   the new component identity;
6. focused checks and typecheck pass, while unrelated repository fitness
   blockers remain explicit.

Completion evidence is recorded in
[validation-report.md](./validation-report.md). Repository-wide fitness also
passed for the completed candidate.
