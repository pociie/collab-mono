# Event-Driven Orchestration Supervision

## Knowledge Identity

- Knowledge ID: `knowledge:operation:event-driven-orchestration`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `long-running or multi-agent work coordinated through a structured runtime`
- Owners: `agent-operation and runtime-work-session governance owners`
- Tags: `orchestration, supervision, event-wait, no-progress, token-cost, terminal, checkpoint`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on orchestration completion-contract change`
- Content revision: `event checkpoint and inspector policy v1`

## Summary

Use canonical task, dispatch, decision, and message events to supervise work.
Terminal output, TUI idle, heartbeat, and workspace cards only establish
liveness. A bounded event-wait timeout is a checkpoint; it is not evidence of
worker failure or completion.

## Scope And Applicability

This procedure applies when a coordinator supervises worker tasks, validators,
HITL gates, or long-running commands through Orca or another adapter that
provides structured completion messages. It does not apply to a one-off local
command whose process exit is itself the declared completion contract.

## Knowledge Claims

| Claim ID                                     | Kind      | Statement                                                                                                                                    | Confidence | Source refs                                                          |
| -------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| `claim:orchestration:canonical-completion`   | procedure | Wait for canonical `worker_done`, `escalation`, and `question` events; process and acknowledge each complete delivery before waiting again.  | high       | `source:local:session-supervision`, `source:local:orca-skill`        |
| `claim:orchestration:liveness-only-terminal` | fact      | Terminal output, TUI idle, heartbeat freshness, and workspace cards are liveness projections and do not prove task completion.               | high       | `source:local:session-supervision`                                   |
| `claim:orchestration:timeout-checkpoint`     | procedure | Treat a bounded event-wait timeout as a supervision checkpoint and preserve the declared wait when its dependency remains valid.             | high       | `source:local:session-supervision`, `source:local:orca-skill`        |
| `claim:orchestration:no-progress-circuit`    | procedure | Repeated unchanged fingerprints require a strategy, owner, or validation-scope change rather than more polling or equivalent Tasks.          | high       | `source:local:session-supervision`, `source:local:efficiency`        |
| `claim:orchestration:validation-locality`    | procedure | After a correction, rerun the smallest invalidated validation scope and reserve the full suite for a stable integration boundary.            | high       | `source:local:efficiency`                                            |
| `claim:orchestration:conditional-inspector`  | procedure | A stable repeated fingerprint may activate one read-only inspector per Run; timeout alone, liveness output and active declared waits cannot. | high       | `source:local:checkpoint-router`, `source:local:session-supervision` |
| `claim:orchestration:revision-receipts`      | procedure | Material instruction changes target the exact Dispatch and keep delivery, acknowledgement and plan acceptance as separate receipts.          | high       | `source:local:issue-orchestration`, `source:local:objective-change`  |

## Sources And Provenance

| Source ID                          | Authority           | Locator                                                                                                                                      | Revision or observation           | Supports                                                                         | Limitations                                                          |
| ---------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `source:local:session-supervision` | owner-document      | [Session Execution Supervision Hook](../../agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)                                         | repository baseline 2026-08-12    | canonical completion, liveness boundary, timeout checkpoint, no-progress circuit | Provider-neutral; adapters supply concrete commands.                 |
| `source:local:efficiency`          | owner-document      | [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                                 | repository baseline 2026-08-12    | no-progress circuit and validation locality                                      | Does not authorize skipping required acceptance.                     |
| `source:local:orca-skill`          | runtime-observation | `orca skills get orchestration` and `orca status --json`                                                                                     | Orca 1.4.179, observed 2026-08-12 | structured blocking wait, delivery acknowledgement, runtime capability           | Must be re-observed after CLI or runtime completion-contract change. |
| `source:local:checkpoint-router`   | owner-document      | [Supervision checkpoint router](../../agent-loop/observation/execution-supervision/scripts/supervision_checkpoint.py)                          | schema v1, report-only            | single-inspector activation, suppression and replan routing                      | Consumes normalized facts; performs no Orca or Git effects.          |
| `source:local:issue-orchestration` | owner-document      | [Issue worktree orchestration](../../agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md) | loop v3                           | coordinator routing, bounded lanes and dependent fan-in hold                     | Runtime adapter owns actual delivery.                                |
| `source:local:objective-change`    | owner-document      | [Work objective change contract](../../agent-loop/work/active-work-change-impact/contract.md)                                   | current baseline                  | revision envelope and receipt separation                                         | Does not grant Task or source authority.                             |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `agent-operation contract reviewer`
- Method: `owner-document comparison, installed runtime smoke, deterministic intake regression`
- Residual uncertainty: `other orchestration adapters must prove equivalent wait and acknowledgement semantics`

## Relationships

- `knowledge:tool:orca-cli`
- `knowledge:operation:evidence-cross-validation`
- [Issue worktree orchestration](../../agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Execution supervision](../../agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)

## Retrieval Cues

`작업 정체`, `진전 없음`, `terminal idle`, `tui-idle`, `worker_done`,
`orchestration check`, `sleep polling`, `replayed delivery`, `token waste`,
`validator wait`, `completion signal`, `no progress fingerprint`.

## Unknowns And Conflicts

A worker can be alive while its command is unproductive. Event-driven waiting
removes status polling but does not replace bounded progress checkpoints or
output validation. A completion event supports settlement; it is not acceptance
authority. The report-only router does not discover Orca facts or perform an
intervention; composition must preserve those separate capabilities.

## Invalidation And Refresh

Refresh when the orchestration adapter changes delivery replay,
acknowledgement, event types, timeout semantics, task lifecycle, or worker
release behavior. Until refreshed, version-sensitive commands require a current
capability observation.

## Non-Authority Boundary

This procedure does not authorize task creation, source mutation, worker
interruption, acceptance, integration, GitHub updates, or human decisions.

## Change History

- 2026-08-12: Extracted the event-driven supervision and no-progress circuit
  into reusable knowledge for issue execution loops.
- 2026-08-12: Added conditional single-inspector activation, exact-Dispatch
  revision receipts, and the startup/MCP-initialization stall regression.
