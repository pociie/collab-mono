# Architecture Decision Guidelines

Use this reference when choosing between valid designs.

## Tradeoff Rule

Do not ask "which design is perfect?" Ask:

- which characteristics become stronger;
- which characteristics become weaker;
- whether the tradeoff is acceptable for this module and slice.

## Connascence Review

Prefer weaker and more local coupling.

Static connascence, weak to strong:

- name;
- type;
- meaning;
- algorithm.

Dynamic connascence, weak to strong:

- execution order;
- timing;
- value;
- identity.

If two things must change together by value or identity, consider whether they
belong in the same aggregate, bounded context, or composition unit.

## Cohesion Review

Prefer functional cohesion. A component should exist because all of its parts
serve one capability.

Reconsider when a component is:

- temporal: grouped only because steps happen at the same time;
- procedural: grouped only because one function calls another;
- logical: grouped by broad category such as `utils`;
- coincidental: unrelated work in one bucket.

## Layer Placement Decision

Ask:

1. Is this business judgment or invariant?
   - Put it in `domain/`.
2. Does it coordinate use-case flow or depend on ports?
   - Put it in `application/`.
3. Does it speak an external protocol or SDK?
   - Put it in `adapters/`.
4. Does it select concrete implementations?
   - Put it in `composition/`.

## Decision Record

When a decision is non-obvious, record:

- options considered;
- selected option;
- characteristic strengthened;
- characteristic weakened;
- validation or follow-up required.
