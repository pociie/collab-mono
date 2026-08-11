# Architecture Decision Guidelines

Use this reference when choosing between valid designs.

The canonical source-backed ADR lifecycle, tradeoff protocol, and reusable
template live in
[Architecture Decision Records](../../../knowledge/architecture/architecture-decision-records.md).
This engineering reference keeps package-specific placement and coupling
questions.

## Tradeoff Rule

Do not ask "which design is perfect?" Ask:

- which characteristics become stronger;
- which characteristics become weaker;
- whether the tradeoff is acceptable for this module and slice.

Apply the [Tier 0–3 rule](../../../../docs/architecture/engineering-operating-model.md#eom-tier-rule),
not a fixed total order. Use its [bounded decision template](../../../../docs/architecture/engineering-operating-model.md#eom-decision-protocol): context and decision; options; selected option; tier effects; evidence and assumptions; authority/collaborators; validation; exception/expiry; stop, escalation, and recovery.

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

Use the bounded template above and link an accepted decision owner/receipt.
Committing an ADR or knowledge page does not accept the decision. Supersede a
prior record instead of rewriting the historical context.
