# Loop Architecture Component-Local Pattern Roadmap

## Selection

- Status: completed
- Objective: move framework Pattern policies beneath the high-level Component
  that owns and realizes them, while keeping only meaning-neutral Pattern
  contracts and validation under `components/spec/patterns`.
- Authority effect: none
- Runtime effect: none

## Target Structure

```text
components/
  execution-routing/patterns/**
  agentic-architecture/patterns/**
  agent-architecture-coordination/patterns/**
  spec/patterns/{README.md,schemas/**,scripts/**}
```

No `artifacts/loop-architecture/patterns/**` semantic root or central catalog
remains. Every native policy retains one descriptor and an exact
`componentRef`.

## Phases

1. [Component-local placement](phases/10-component-local-placement.md)
2. [Consumer and checker migration](phases/20-consumer-and-checker-migration.md)
3. [Duplicate-root retirement and validation](phases/30-retirement-and-validation.md)

## Completion Contract

1. all native routing, Workflow-pattern, and coordination policies are beneath
   their owning Component;
2. common Pattern schemas and checkers own no semantic policy;
3. Component ports, Composition injection, research, governance, and active
   consumers resolve the new refs;
4. the former top-level Pattern root is absent;
5. focused checks, typecheck, and repository fitness pass.

Completion evidence is recorded in
[validation-report.md](./validation-report.md).
