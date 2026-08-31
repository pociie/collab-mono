# Loop Architecture Operational Fidelity — 10-Cycle Roadmap

Status: selected active plan

## Objective

Preserve the functional intent of `origin/main`'s Loop Architecture while making
the refactored Artifact model usable across one session, multiple sessions in a
shared worktree, and simultaneous child worktrees. Replace implicit prose-only
behavior with typed Loop ports, deterministic report-only Components, Workflow
composition, runtime evidence requirements, and user-facing hold/recovery rules.

## Baselines

- remote baseline: `origin/main@f3b99b29a2947370e37b25a26c73bb6d40012edd`
- design baseline: `docs/architecture/loop-architecture-artifact-composition.md`
- structure baseline: `docs/architecture/reusable-artifact-project-structure.md`
- central validation: `governance/governance-fitness.mjs`

Routing selected `loop`: the request explicitly requires ten bounded improvement
cycles with one integration owner. Routing grants no execution or acceptance
authority.

## Completion Contract

Each cycle owns a phase document and must record: input fingerprint, bounded
change, validation, accepted evidence, unresolved risk, and next-cycle trigger.
An unchanged rejected fingerprint stops equivalent work and produces a replan
record. A cycle is not complete merely because a file exists.

The program is complete only when:

1. remote functional intent has a current owner or an explicit evidence-backed
   retirement decision;
2. same-worktree multi-session, child-worktree concurrency, memory continuity,
   Artifact reuse, supervision, handoff, cancellation, and settlement are
   represented by composable Loops and a Workflow;
3. high-level decisions are deterministic, tested, report-only, and preserve
   unknown or conflicting facts;
4. runtime activation remains in adapters/skills/tools/MCPs and is never implied
   by a Component result;
5. representative user journeys have deterministic evaluation fixtures;
6. responsibility cohesion is assessed by the shared interoperability rubric.

## Ten Cycles

| Cycle | Executable phase                         | Primary evidence                          |
| ----- | ---------------------------------------- | ----------------------------------------- |
| 01    | remote parity baseline                   | requirement parity ledger                 |
| 02    | responsibility and UX rubric             | rubric profiles and checker fixtures      |
| 03    | same-worktree session continuity         | typed Loop ports and scenarios            |
| 04    | child-worktree coordination              | ownership/settlement ports and scenarios  |
| 05    | memory and Artifact reuse                | namespace/reuse handoff scenarios         |
| 06    | progress, hold, cancel, resume UX        | interaction obligation scenarios          |
| 07    | operational-continuity routing Component | Python algorithm and tests                |
| 08    | engineering-continuity Workflow          | Workflow composition and checker evidence |
| 09    | end-to-end representative prompts        | deterministic journey evaluations         |
| 10    | final parity and architecture closure    | final audit and remaining-risk ledger     |

Execution order is represented here only as plan history. Runtime Loop order is
owned exclusively by the Workflow created in cycle 08.

## Responsibility Rule

- Loop: one recurring operational objective and its local lifecycle.
- Workflow: ordering, joins, cross-Loop data flow, convergence.
- Loop Architecture Component: one deterministic high-level decision.
- Skill/tool/MCP/adapter: execution mechanism and provider interaction.
- Gate/contract/checker: acceptance predicate and evidence validation.
- Knowledge: sourced facts, applicability, limitations, invalidation.

Split a unit when it owns more than one independent decision or lifecycle;
compose units when coordination is the concern. Merge or reference a unit when
it cannot produce independently testable ports and differs only by vocabulary.
