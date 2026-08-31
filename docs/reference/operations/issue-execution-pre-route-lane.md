# Issue Execution Pre-Route Lane

## Knowledge Identity

- Knowledge ID: `knowledge:operation:issue-execution-pre-route-lane`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab GitHub issue intake through writer-lane activation`
- Owners: `agent-operation coordinator and GitHub work-item planning owner`
- Tags: `github-issue, pre-route, knowledge, agent-loop, readiness, hitl, orchestration`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on issue-worktree loop contract change`
- Content revision: `issue-execution-intake/v2 with bounded-lane-plan/v1`
- Projection profile ref: `projection:issue-execution-pre-route-lane/current`

## Summary

Every issue execution begins with one serial, coordinator-owned pre-route lane.
The lane discovers reusable knowledge, loops, agents, and skills; materializes
one active phase plan; composes a bounded Execution Context; checks readiness,
exact pre-start worktree placement, tools, completion delivery, validation,
supervision policy, and the always-on post-completion policy; then returns
exactly `execute_now`, `ask_human`, or `blocked`.

New material dispatches use `issue-execution-intake/v2`. Version 1 remains a
legacy/replay format and must not be upgraded by inventing receipts that were
not collected.

## Scope And Applicability

Use this page after a GitHub issue has an executable handoff and before an Orca
writer Task is dispatched. Issue planning and issue execution remain separate:
publishing or labeling an issue never opens a writer lane. Runtime facts remain
in `.collab/memory/**`; this page preserves only the reusable project source
map and decision procedure.

## Projection Binding

- Projection kind: `knowledge-projection/v1`
- Profile: `projection:issue-execution-pre-route-lane/current`
- Consumer/use: `issue orchestration coordinator preparing one pre-route decision`
- Source snapshot: `the exact owner and curated sources listed below`
- Integrity: `bind the page, intake schema, loop, and selected knowledge revisions`
- Authority effect: `none`

The Projection preserves excluded knowledge, missing facts, conflicts, and
freshness. Runtime/provider metadata remains in the local execution envelope.

## Knowledge Claims

| Claim ID                          | Kind      | Statement                                                                                                                                           | Confidence | Source refs                                                                |
| --------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `claim:intake:always-first`       | procedure | The pre-route lane is the first phase of `issue-worktree-orchestration` and fences writer dispatch until `execute_now`.                             | high       | `source:loop:issue-worktree`                                               |
| `claim:intake:knowledge-first`    | procedure | Query artifact knowledge and project references before plan synthesis or source mutation, with selected/excluded IDs and digests.                   | high       | `source:hook:knowledge`, `source:issue:planning`                           |
| `claim:intake:reuse-before-add`   | procedure | Inventory existing loop packages and project profiles; add a role only when a distinct output contract remains unmet.                               | high       | `source:agents:profiles`, `source:loop:packages`                           |
| `claim:intake:single-phase-plan`  | procedure | Select one executable phase plan and readiness decision; keep mutable Run, Task, Dispatch, claim, and message state outside `docs/plan`.            | high       | `source:hook:readiness`, `source:workflow`                                 |
| `claim:intake:bounded-lane-plan`  | procedure | Inventory components and validate capacity, conflicts, dependencies, worktree placement and completion capability before Task creation.             | high       | `source:loop:issue-worktree`, `source:knowledge:bounded-lanes`             |
| `claim:intake:event-completion`   | procedure | Freeze structured completion events and delivery acknowledgement before dispatch; terminal state remains liveness-only.                             | high       | `source:knowledge:event-supervision`                                       |
| `claim:intake:post-completion`    | procedure | Freeze all eight completion axes and the bounded follow-up lane/fan-in policy before dispatch so PR merge cannot imply session close.               | high       | `source:knowledge:post-completion`                                         |
| `claim:intake:context-admission`  | procedure | Bind a portable Projection and consumer context to a runtime-only local envelope; reject raw transcript delivery and unresolved material conflicts. | high       | `source:knowledge:context-admission`                                       |
| `claim:intake:placement-receipt`  | procedure | Verify exact worktree, HEAD, active instruction and completion capability before the agent starts.                                                  | high       | `source:knowledge:context-admission`, `source:loop:issue-worktree`         |
| `claim:intake:delivery-semantics` | procedure | Produce completion intent once, deliver until acknowledged, and apply by idempotency key exactly once.                                              | high       | `source:knowledge:context-admission`, `source:knowledge:event-supervision` |

## Sources And Provenance

| Source ID                            | Authority      | Locator                                                                                                                                                                   | Revision or observation      | Supports                                                      | Limitations                                        |
| ------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| `source:loop:issue-worktree`         | owner-document | [Issue worktree orchestration](../../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)                 | loop v5, observed 2026-08-12 | first phase, lane planning, decision fence, execution routing | Report-only until separately promoted.             |
| `source:hook:knowledge`              | owner-document | [Context Resolution Governance](../../../artifacts/agent-loop/execution-preparation/context-resolution/governance.md)                                                                       | current baseline             | knowledge selection and digest binding                        | Knowledge never grants authority.                  |
| `source:issue:planning`              | owner-document | [Issue Planning Protocol](../../../artifacts/agent-loop/work/github-issue-planning/skill/github-issue-planning-loop-operation/references/issue-planning-protocol.md) | current baseline             | issue handoff boundary                                        | Provider mutation does not start a Task.           |
| `source:agents:profiles`             | owner-document | [Project Agent Profiles](../../../artifacts/agents/README.md)                                                                                                             | current baseline             | reusable profile boundary                                     | Profiles are not live workers.                     |
| `source:loop:packages`               | owner-document | [Agent Loop Packages](../../../artifacts/agent-loop/README.md)                                                                                                            | current baseline             | loop composition and runtime-memory boundary                  | Loop declarations do not prove execution.          |
| `source:hook:readiness`              | owner-document | [Plan Readiness Review Hook](../../../artifacts/agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                                                                         | current baseline             | phase entry and HITL routing                                  | Coordinator or human owns the decision.            |
| `source:workflow`                    | owner-document | [Agent Workflow](../../operations/agent-workflow.md)                                                                                                                      | current baseline             | repository execution and plan placement                       | Repository-specific.                               |
| `source:knowledge:event-supervision` | curated-source | [Event-driven orchestration supervision](../../../artifacts/knowledge/operations/event-driven-orchestration-supervision.md)                                               | 2026-08-12                   | completion and no-progress policy                             | Adapter behavior must be observed before mutation. |
| `source:knowledge:post-completion`   | curated-source | [Post-completion reconciliation](../../../artifacts/knowledge/operations/post-completion-reconciliation.md)                                                               | 2026-08-12                   | follow-up lanes and close convergence                         | Report-only routing performs no effects.           |
| `source:knowledge:bounded-lanes`     | curated-source | [Bounded parallel lane planning](../../../artifacts/knowledge/operations/bounded-parallel-lane-planning.md)                                                               | 2026-08-12                   | component coverage, capacity, placement and fan-in            | Runtime adapters own Tasks and worktrees.          |
| `source:knowledge:context-admission` | curated-source | [Runtime context admission and lifecycle convergence](runtime-context-admission-and-lifecycle-convergence.md)                                                             | intake v2                    | portable/local tiers, disclosure, placement and delivery      | Runtime adoption requires separate receipts.       |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `issue orchestration contract reviewer`
- Method: `source-map review, schema/checker regression, loop/link/knowledge fitness`
- Residual uncertainty: `runtime persistence of intake records remains an adapter responsibility`

## Execution-context Boundary

Portable context contains the issue objective, selected/excluded knowledge and
digests, exact plan and loop references, capability requirements, readiness
decision, limitations, unknowns, and stop conditions. Raw issue-private data,
prompts, transcripts, credentials, absolute paths, runtime handles, worktree
selectors, and provider receipts stay in the private execution envelope.
Availability or retrieval does not grant dispatch, phase, tool, or acceptance
authority.

## Relationships

- [Implementation plan](../../plan/agent-operation/issue-execution-pre-route-lane-plan.md)
- [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)
- [Post-completion reconciliation](post-completion-reconciliation.md)
- [Bounded parallel lane planning](bounded-parallel-lane-planning.md)
- [Runtime context admission and lifecycle convergence](runtime-context-admission-and-lifecycle-convergence.md)
- [GitHub issue planning](../../../artifacts/agent-loop/work/github-issue-planning/github-issue-planning-governance-structure.md)
- [Execution supervision](../../../artifacts/agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)
- [Shared-worktree coordination](../../../artifacts/agent-loop/work/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md)

## Retrieval Cues

`issue 작업 시작`, `사전 lane`, `knowledge 확인`, `재사용 loop`, `재사용
agent`, `docs/plan`, `HITL`, `writer dispatch`, `진전 없음`, `토큰 낭비`,
`작업 환경 운영`.

## Unknowns And Conflicts

The schema validates a composed intake record but does not itself discover
GitHub, Git, Orca, or knowledge-store facts. Adapters must materialize those
inputs and preserve their canonical receipts. Static v2 validity is not proof
that an adapter used the record. A small local-only task may still select
`local_coordinator_only`; it does not bypass the intake decision.

## Invalidation And Refresh

Refresh when the issue handoff, knowledge contract, agent composition,
readiness, worktree, execution-supervision, or orchestration completion policy
changes, including post-completion axes or follow-up lane composition. Re-run
the intake checker and project knowledge fitness after edits.

## Non-Authority Boundary

This page cannot approve issue scope, human gates, source writes, worker
dispatch, integration, PR publication, or merge.

## Change History

- 2026-08-12: Selected intake v2 for new material dispatches and added context,
  placement and completion-delivery admission; retained v1 for legacy replay.
- 2026-08-12: Added the always-on issue execution pre-route lane and source map.
