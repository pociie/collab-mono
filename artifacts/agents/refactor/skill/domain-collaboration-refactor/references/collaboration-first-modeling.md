# Collaboration-First Modeling

Use this reference before naming aggregate roots, entities, or value objects.

## Modeling Sequence

1. Collect functional requirements.
2. Identify independent collaborations.
3. Name each collaboration with a single verb or business capability.
4. Explain what use-case becomes impossible without each collaboration.
5. Identify participants and DDD roles inside each collaboration.
6. Choose state transition authority.
7. Define external dependencies as outbound port candidates.
8. Only then name aggregate roots, entities, value objects, policies, factories,
   and domain services.

## Requirement Questions

- Who does what, and through which external operation?
- When does state change?
- Which invariant must always hold?
- What must UI, API, or another module read after the change?
- Which data belongs to this module and which data is injected from upstream?

## Collaboration Split Criteria

A collaboration should be split when:

- it collects and analyzes;
- it analyzes and applies;
- it validates and persists;
- its role needs more than one core verb;
- a participant changes for only half of the use cases.

Use this sentence to test a collaboration:

```text
This collaboration only does <X>. It does not do <Y>.
```

If the sentence is hard to complete, the collaboration is probably too broad.

## Collaboration Inventory

Use this table while planning:

| Item                       | Question                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| Requirement                | What user or system need does this collaboration express?                                              |
| Collaboration name         | What business capability or domain event names it?                                                     |
| Participants               | Which aggregate root, entity, value object, policy, factory, or domain service candidates participate? |
| Entry point                | Which aggregate method, policy, or domain service receives the request?                                |
| State transition authority | Which aggregate may change which state?                                                                |
| External dependency        | Which repository, publisher, model, filesystem, or remote service should be an outbound port?          |

## Role Selection

- Aggregate root: independent lifecycle and invariant authority.
- Entity: identity tracked inside an aggregate.
- Value object: immutable value with equality by value.
- Policy: judgment rule that does not mutate state.
- Domain service: domain decision requiring multiple aggregate snapshots or
  policies.
- Factory: creation or rehydration of aggregate roots.
- Event: fact emitted after a meaningful domain transition.

## Anti-Patterns

- Starting from current classes instead of external capabilities.
- Naming `Manager`, `Handler`, or `Service` before identifying the
  collaboration.
- Letting application use-cases own reusable business judgment.
- Sharing mutable domain objects as cross-module DTOs.
- Passing SDK, framework, or persistence types into domain objects.
