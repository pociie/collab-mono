# Bounded Parallel Lane Planning

## Knowledge Identity

- Knowledge ID: `knowledge:projection:collab-bounded-parallel-lane-planning`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab component-derived multi-agent execution planning`
- Owners: `agent-operation and issue-worktree orchestration owners`
- Tags: `component, parallel-lane, capacity, worktree, context, fan-in`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on orchestration adapter change`
- Content revision: `bounded-lane-plan/v1`

## Summary

Inventory repository components before naming subagents, then schedule
independent outputs in waves bounded by ownership, review, integration,
worktree, context, and lane-count capacity. Prove exact placement, instruction
delivery, and completion capability before opening the real wave.

## Scope And Applicability

Apply this procedure after issue planning selects one active phase and before
Tasks or worktrees are created. It applies to source, documentation,
validation, and architecture lanes with explicit output contracts. It does not
activate product runtime concurrency or replace module ownership.

## Knowledge Claims

| Claim ID                           | Kind      | Statement                                                                                                          | Confidence | Source refs                          |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------ |
| `claim:reference:component-first`  | procedure | Inventory module-boundary components before naming subagents.                                                      | high       | `source:reference:lane-contract`     |
| `claim:reference:bounded-waves`    | procedure | Bound waves by writer, review, integration, child-worktree, context and total-lane capacity.                       | high       | `source:reference:lane-contract`     |
| `claim:reference:explicit-fan-in`  | procedure | Encode dependencies and require all component lanes to feed an independent validator before one integration owner. | high       | `source:reference:distributed-work`  |
| `claim:reference:completion-smoke` | procedure | Prove exact placement, active Task instruction and accepted Dispatch completion capability before a real fan-out.  | high       | `source:reference:curated-knowledge` |

## Sources And Provenance

| Source ID                            | Authority      | Locator                                                                                                                                              | Revision or observation | Supports                         | Limitations                           |
| ------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------- | ------------------------------------- |
| `source:reference:lane-contract`     | owner-document | [Bounded lane invariants](../../../artifacts/agent-loop/work/issue-worktree-orchestration/invariants/bounded-parallel-lane-invariants.md)            | contract v1             | inventory, conflicts and budgets | Report-only.                          |
| `source:reference:distributed-work`  | owner-document | [Distributed Work Coordination Governance](../../../artifacts/agent-loop/meta/agent-coordination-policy/distributed-work-coordination-governance.md) | current baseline        | dependency and fan-in            | Runtime adapter owns effects.         |
| `source:reference:curated-knowledge` | curated-source | [Artifact knowledge page](../../../artifacts/knowledge/operations/bounded-parallel-lane-planning.md)                                                 | 2026-08-12              | observed completion preflight    | Refresh after an Orca runtime repair. |

## Required Pre-Route Record

Before Task creation, materialize and validate a
`bounded-lane-plan-input/v1` record using the schemas and planner under
`artifacts/agent-loop/work/issue-worktree-orchestration/`.

The record contains:

- active phase ref, revision and digest;
- one entry per component with boundary-map owner, source paths, semantic
  domains, mutable resources, output contract, validation, dependencies,
  shared-contract refs and context estimate;
- frozen shared-contract decisions;
- worker, writer, review, integration, isolated-child, per-wave context,
  total-context, lane-count, revision and escalation limits;
- task-root settlement and accepted base;
- completion-capability smoke receipt and fallback;
- synthesis, independent validation and integration owners.

## Lane And Worktree Rules

The planner creates one candidate lane per component, then schedules bounded
waves. Components are not merged merely to reduce visible worker count and
roles are not invented merely to consume available terminals.

Two writer components conflict when write paths overlap by ancestor, one
writer invalidates another lane's read path, semantic domains overlap, mutable
resources overlap, generated-output groups overlap, or either selects a
serialized Tool effect. Read-only lanes may inspect a compatible frozen
task-root base while writers work. When review must observe a writer's output,
express that temporal order through `dependsOn`.

- read-only lane: task root;
- one serial writer: task root after exact scoped ownership preflight;
- concurrent conflict-free writers: task root when policy and runtime capacity
  permit, otherwise one isolated child per closed isolation reason;
- shared-resource or Git index/ref writers: one serialized effect owner;
- validator: exact integrated candidate, read-only;
- integration: one serialized owner after validator acceptance.

Use an exact non-empty `id:` or `path:` selector and compare it with the
worker-start receipt. A selector such as `current` is insufficient when the
coordinator terminal and caller working directory can resolve to different
Orca worktrees.

## Capacity, Cost, And Completion

The simultaneous writer count is never greater than the smallest applicable
worker, writer, review, integration, worktree-placement, and context capacity.
Child capacity constrains only lanes that actually require a child. A per-wave
context limit may create more waves. A total context or lane-count breach
routes to scope narrowing or HITL. Context estimates are planning bounds, not
provider billing facts.

Before real fan-out, one bounded smoke Dispatch proves:

1. the requested worktree matches the receipt;
2. the intended Task instruction is active, not an unrelated default prompt;
3. `worker_done` is accepted for the exact Dispatch capability.

`input_accepted`, terminal startup, heartbeat, or TUI idle proves none alone.
Normalize repeat failures, including placement mismatch, instruction delivery
mismatch, and `ORCA_DISPATCH_CAPABILITY_INVALID_ON_WORKER_DONE`. Select
coordinator-only recovery, a verified alternate adapter, or one HITL packet;
do not reopen the same wave.

## Example: Framework Adoption

For a framework request spanning four runtime components, inventory the four
components first. With two writer and two review slots, schedule two waves of
two independent scoped writers in the Task Root when their conflict graph and
effect classes permit. Serialize any shared bootstrap, package
manifest, schema, public contract, or composition-root decision first. The
validator depends on all four contributions; the single integration owner
depends on the validator.

## Rationale Traceability

Represent expected behavior with closed schemas, reason codes, invariant
catalogs, and regression tests. Code comments are limited to non-obvious safety
or compatibility choices and reference a stable ID such as `INV-LANE-006`.
Store alternatives, supersession, target mapping, and validation receipts in
semantic reconciliation artifacts. Use an ADR for a durable public contract,
ownership boundary, or technology tradeoff.

## Relationships

- [Issue execution pre-route lane](issue-execution-pre-route-lane.md)
- [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)
- `knowledge:operation:bounded-parallel-lane-planning`
- [Shared-worktree coordination](../../../artifacts/agent-loop/work/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md)
- [Implementation roadmap](../../plan/agent-operation/bounded-parallel-lane-planning/00-roadmap.md)

## Retrieval Cues

`병렬 lane`, `component count`, `framework adoption`, `subagent topology`,
`worker cap`, `review capacity`, `child worktree`, `input_accepted`,
`Dispatch capability`, `context budget`.

## Unknowns And Conflicts

The planner evaluates declared components and budgets; it does not prove the
inventory is complete or token estimates match provider billing. Review and
integration bottlenecks may make a serial wave preferable even when more
worker terminals exist.

## Invalidation And Refresh

Refresh when module ownership, lane-plan schemas, Task dependency semantics,
worktree placement, Orca instruction delivery, completion signals, or budget
vocabulary changes. Re-run schema, planner, loop-link, agent-composition, and
knowledge fitness checks.

## Non-Authority Boundary

The planner emits `authorityEffect: none` and `runtimeMutation: false`. A valid
plan still requires current authority to create or stop workers, write source,
integrate commits, publish a PR, merge, or activate an external effect.

## Change History

- 2026-08-12: Added component-derived bounded lanes, capacity and placement
  rules, completion smoke, and rationale traceability.
