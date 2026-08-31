# Bounded Parallel Lane Planning

## Knowledge Identity

- Knowledge ID: `knowledge:operation:bounded-parallel-lane-planning`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `component-derived multi-agent planning before Task or worktree creation`
- Owners: `agent-operation and issue-worktree orchestration owners`
- Tags: `component-inventory, parallel-lane, capacity, context-budget, worktree, fan-in, hitl`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on orchestration placement/completion contract change`
- Content revision: `bounded-lane-plan/v1`

## Summary

Derive lanes from owned components and explicit dependencies, not from desired
agent names. Schedule independent components in waves bounded by worker,
writer, review, integration, worktree, context, and lane-count capacity. Prove
placement, instruction delivery, and completion capability with one bounded
smoke Dispatch before opening the real wave.

## Scope And Applicability

Use this procedure for a selected repository phase whose objective spans more
than one independently owned component or needs distinct read-only, writer,
validator, and integration outputs. A single small source slice may still use
the same inventory and select coordinator-only execution. Product runtime
parallelism and provider-specific scheduling remain outside this procedure.

## Knowledge Claims

| Claim ID                             | Kind      | Statement                                                                                                                                                                           | Confidence | Source refs                                                     |
| ------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------- |
| `claim:lanes:inventory-first`        | procedure | Every required component has an owner, source boundary, output contract, validation, dependencies, conflict domains, mutable resources and context estimate before a lane is named. | high       | `source:local:bounded-planner`, `source:local:boundary-map`     |
| `claim:lanes:shared-contract-freeze` | procedure | Shared contracts are frozen at the active revision before dependent writers start.                                                                                                  | high       | `source:local:distributed-work`                                 |
| `claim:lanes:smallest-capacity`      | procedure | Parallelism is the smallest applicable worker, writer, review, integration, isolated-worktree and context capacity.                                                                 | high       | `source:local:efficiency`, `source:local:bounded-planner`       |
| `claim:lanes:explicit-dependencies`  | procedure | Temporal order is represented by exact Task dependencies; a validator depends on all component lanes and one integration owner depends on validator acceptance.                     | high       | `source:local:bounded-planner`                                  |
| `claim:lanes:placement-policy`       | procedure | Read-only lanes use the task root; concurrent source writers use isolated children; a serial writer uses the task root only after ownership preflight.                              | high       | `source:local:shared-worktree`, `source:local:bounded-planner`  |
| `claim:lanes:completion-smoke`       | procedure | `input_accepted` and terminal liveness do not prove the Task instruction ran or `worker_done` will be accepted; one smoke must prove all three before fan-out.                      | high       | `source:observation:orca-2026-08-12`                            |
| `claim:lanes:systemic-fallback`      | procedure | A repeated placement, input-delivery or completion-capability fingerprint stops equivalent Dispatches and selects coordinator-only, alternate-adapter or HITL fallback.             | high       | `source:local:efficiency`, `source:observation:orca-2026-08-12` |

## Sources And Provenance

| Source ID                            | Authority           | Locator                                                                                                                                      | Revision or observation     | Supports                                  | Limitations                                                |
| ------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| `source:local:bounded-planner`       | owner-document      | [Bounded lane invariants](../../agent-loop/work/issue-worktree-orchestration/invariants/bounded-parallel-lane-invariants.md)            | contract v1                 | inventory, budgets, waves, placement      | Report-only; creates no runtime resources.                 |
| `source:local:boundary-map`          | owner-document      | `config/project-structure/module-boundary-map.mjs`                                                                                           | current repository baseline | component and owner discovery             | The active phase must narrow the selected components.      |
| `source:local:distributed-work`      | owner-document      | [Distributed Work Coordination Governance](../../agent-loop/meta/agent-coordination-policy/distributed-work-coordination-governance.md)                         | current baseline            | ownership, conflict and fan-in            | Provider adapters own runtime effects.                     |
| `source:local:efficiency`            | owner-document      | [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                                 | current baseline            | context, review and retry budgets         | Budgets do not waive safety validation.                    |
| `source:local:shared-worktree`       | owner-document      | [Shared worktree coordination](../../agent-loop/work/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md) | current baseline            | task-root and child placement             | Exact Orca selectors remain adapter evidence.              |
| `source:observation:orca-2026-08-12` | runtime-observation | Orca Run/Task/worker receipts observed during PR #68 amendment                                                                               | Orca 1.4.180, 2026-08-12    | placement/input/completion preflight need | One environment observation; refresh after runtime repair. |

The Orca observation produced two stable failures. `current` placement resolved
three requested workers to the coordinator terminal's main worktree instead of
the caller's issue worktree. All three worker-start calls returned
`input_accepted`, but the agents remained on unrelated default prompts. Earlier
Reporting Runs also repeatedly recorded
`ORCA_DISPATCH_CAPABILITY_INVALID_ON_WORKER_DONE`. No source mutation was
attributed to those failed probes.

## Operating Decision

1. Run knowledge, reusable capability, active phase, ownership, and tool
   discovery in one serial pre-route lane.
2. Inventory components and freeze shared decisions.
3. Validate the closed planner input and generate conflict edges and bounded
   waves deterministically.
4. Smoke exact placement, Task instruction delivery, and completion capability.
5. Dispatch only a verified wave. Use explicit dependencies, compact context
   capsules, one validator fan-in, and one synthesis/integration owner.
6. On a systemic fingerprint, stop the wave and change strategy once; do not
   spend more context on equivalent workers or polling.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `issue67 integration owner`
- Method: `schema validation, deterministic planner regressions, exact Orca receipt and bounded terminal inspection`
- Residual uncertainty: `Orca placement and Dispatch-input repair are owned by the runtime adapter, not this report-only loop`

## Relationships

- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:post-completion-reconciliation`
- [Repository operating reference](../../../docs/reference/operations/bounded-parallel-lane-planning.md)
- [Issue worktree orchestration](../../agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)

## Retrieval Cues

`병렬 lane`, `component count`, `subagent`, `worker cap`, `review capacity`,
`context budget`, `worktree placement`, `input_accepted`, `Dispatch capability`,
`framework adoption`, `fan-in`, `무의미한 토큰 소모`.

## Unknowns And Conflicts

The report-only planner can prove internal consistency of declared facts but
cannot prove that component discovery was complete, a context estimate matches
actual provider usage, or an Orca runtime will honor a placement or completion
receipt. Review and integration capacity are conservative dispatch bounds; they
may reduce elapsed-time gains even when more worker terminals exist.

## Invalidation And Refresh

Refresh this page and rerun the focused planner fixtures when the module
boundary map, issue-worktree loop, Task dependency model, worktree selector
resolution, agent input delivery, Dispatch completion capability, or model-cost
budget vocabulary changes. Re-observe the Orca smoke after any runtime repair.

## Non-Authority Boundary

This knowledge does not create agents, Tasks, Dispatches, worktrees, commits,
pull requests, merges, releases, or external effects.

## Change History

- 2026-08-12: Added the component-derived bounded lane procedure and Orca
  placement/input/completion preflight regression.
