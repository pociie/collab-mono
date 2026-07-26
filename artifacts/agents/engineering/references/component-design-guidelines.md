# Component Design Guidelines

Use this reference when designing domain components such as aggregate roots,
entities, value objects, policies, factories, and domain services.

## Role Selection

| Question                                                    | Role Signal              |
| ----------------------------------------------------------- | ------------------------ |
| Does it have an independent lifecycle?                      | Aggregate root candidate |
| Is it externally referenced by identity?                    | Aggregate root           |
| Is it tracked only inside an aggregate?                     | Entity                   |
| Is equality by value enough?                                | Value object             |
| Does it express judgment without mutation?                  | Policy                   |
| Does it coordinate several aggregate snapshots or policies? | Domain service           |
| Does it create or rehydrate aggregate roots?                | Factory                  |

## Aggregate Boundaries

Keep data in the same aggregate when it must be consistent in one transaction.
Split aggregates when concepts are independently queried, changed, created,
deleted, or can grow without bound.

Aggregate references across boundaries should use ids, refs, snapshots, events,
or value objects. Do not share mutable internal entities.

## Value Objects

- Use `readonly` fields.
- Return new values when changing state.
- Keep framework interpretation separate from business constraints.
- Name value objects after domain meaning, not transport shape.

## Policies

- Policies judge.
- Policies do not mutate state.
- Policies do not call external systems.
- Policies return decision value objects when the answer is reused.

## Factories

- Factories create or rehydrate aggregate roots.
- Factories do not own policy decisions.
- Factories should not become broad service locators.

## Domain Services

Use a domain service when a decision needs several aggregate snapshots or
policies and does not naturally belong to one aggregate root.

Avoid turning domain services into procedural application use-cases.
