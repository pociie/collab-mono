# TypeScript Idiom Guidelines

Use this reference for local TypeScript patterns that support architecture
rules. Official API documentation still wins for framework-specific behavior.

## Immutable Value Objects

- Prefer `readonly` fields for value objects and read models.
- Return new values instead of mutating existing objects.
- Compare value objects by value, not by object identity.

```ts
type FlowLimits = {
  readonly trigger: TriggerCondition;
  readonly context: ContextStrategy;
  readonly maxSessionWait: SessionWait;
};
```

## Literal Types For Structural Invariants

Use literal types when a rule must be impossible to violate at compile time:

```ts
type ImprovementPolicy = {
  readonly safetyGateAutoApply: false;
};
```

This is useful for safety gates, one-way lifecycle policies, and hard runtime
constraints.

## Discriminated Unions

Use `kind` when one concept has several variants:

```ts
type ImprovementTarget =
  | { readonly kind: 'workflow_spec'; readonly declarationId: string }
  | { readonly kind: 'execution_policy'; readonly declarationId: string }
  | { readonly kind: 'agent_instruction'; readonly agentId: string };
```

Pair discriminated unions with exhaustive checks at the canonical decision
point. Avoid duplicating variant switches across UI, adapters, and use-cases.

## Read Models

- Expose immutable arrays and records.
- Prefer domain-named snapshots or projection objects over loose dictionaries.
- Do not leak mutable domain entities to external consumers.
- Use mappers/projectors when adapter payloads differ from domain read models.

## Function Shape

- Prefer pure functions for domain calculations.
- Prefer guard clauses over deeply nested conditionals.
- Move repeated collection checks into intention-revealing functions.
- Keep adapter parsing and normalization outside domain objects.

## Type-Level Warnings

Reconsider the design when:

- a type alias repeats across several modules with slightly different meanings;
- `unknown` or `any` crosses a public boundary;
- a public contract exposes framework or SDK types;
- a reusable decision is represented as a raw boolean;
- a value object needs mutation to be useful.
