# Project Analysis Lenses

Use lenses to form questions, not to force every project into one checklist.
Select a lens only when its answer changes the consumer's understanding,
artifact structure, decision, or validation.

| Lens                              | Focus questions                                                                                          | Typical evidence surfaces                                | Common prerequisite areas                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| Purpose and domain                | What problem is solved? Which terms, rules, and invariants carry meaning?                                | domain types, use cases, product docs, examples          | domain vocabulary, business rules, stakeholder goals                   |
| Responsibility and boundaries     | Which part owns each decision, state transition, effect, and validation?                                 | module map, public entries, ports, adapters, composition | modularity, dependency direction, authority versus responsibility      |
| Runtime and control flow          | What starts a unit of work, which stages follow, and where can control pause or branch?                  | entry points, handlers, queues, protocols, traces        | event loops, concurrency, state machines, protocol semantics           |
| State and data                    | Where does state live, how does it change, and what makes it durable or consistent?                      | models, stores, migrations, caches, messages             | data modeling, transactions, consistency, serialization                |
| Effects and external systems      | Which operation merely requests an effect, and which boundary authorizes and performs it?                | tool adapters, SDK calls, permissions, transport code    | capability boundaries, idempotency, reconciliation, provider semantics |
| Failure and lifecycle             | How are cancellation, denial, retry, recovery, resumption, and settlement represented?                   | error paths, cleanup, retry policy, checkpoints, tests   | failure models, resource lifecycle, backpressure, recovery patterns    |
| Interface and human understanding | What does a user or reader observe, and which mental model prevents a likely misunderstanding?           | UI states, CLI output, documents, support cases          | interaction model, accessibility, progressive disclosure               |
| Operations and evidence           | How is behavior observed, validated, deployed, and distinguished from an assumption?                     | tests, logs, metrics, CI, runbooks, evidence packets     | observability, verification, release and incident practice             |
| History and trade-offs            | Why does the current shape exist, which alternatives were rejected, and when should the decision reopen? | decisions, migrations, changelogs, compatibility notes   | architectural trade-offs, constraints, evolution and deprecation       |

## Selection Rules

1. Start from the consumer's goal and likely misconception.
2. Prefer three to seven lenses; use fewer when the project slice is narrow.
3. Name the concrete source surface to inspect for every selected lens.
4. State what decision or explanation changes if the answer differs.
5. Defer a lens when it is interesting but cannot change the current outcome.

For a codebase explanation, runtime flow alone is rarely sufficient. Check at
least responsibility ownership, state/effect boundaries, and failure recovery
when they are material. For a domain or policy project, purpose, vocabulary,
evidence, applicability, and historical context may matter more than runtime.
