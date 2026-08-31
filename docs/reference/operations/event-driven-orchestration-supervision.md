# Event-Driven Orchestration Supervision

## Knowledge Identity

- Knowledge ID: `knowledge:operation:event-driven-orchestration-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab issue execution through Orca Run, Task and Dispatch`
- Owners: `agent-operation coordinator and runtime-session capability owner`
- Tags: `orca, orchestration, event-wait, inspector, checkpoint, hitl, no-progress`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on Orca orchestration contract change`
- Content revision: `orchestration-supervision-checkpoint/v1`

## Summary

Use canonical Orca lifecycle events for completion, record timeout as a
checkpoint, activate one read-only inspector only after a repeated stable
fingerprint, and route material changes through resumable HITL and
revision-bound exact-Dispatch receipts.

## Scope And Applicability

Apply this procedure to supervised Collab issue execution using Orca Run, Task
and Dispatch. A one-off local command whose process exit is its declared
completion contract does not require this workflow.

## Knowledge Claims

| Claim ID                         | Kind      | Statement                                                                                                                                | Source refs                                                               |
| -------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `claim:runtime:event-completion` | procedure | `worker_done`, `escalation` and `question` Deliveries are the supervised lifecycle input; terminal state is liveness-only.               | `source:runtime:orca`, `source:contract:supervision`                      |
| `claim:runtime:single-inspector` | procedure | A repeated stable fingerprint may activate at most one read-only inspector per Run; timeout alone cannot.                                | `source:contract:checkpoint-router`                                       |
| `claim:runtime:hitl-revision`    | procedure | Material decisions use a digest-bound human gate and exact-Dispatch change envelope with separate delivery and acknowledgement receipts. | `source:contract:issue-orchestration`, `source:contract:objective-change` |

## Sources And Provenance

| Source ID                             | Authority                 | Locator                                                                                                                                                   | Revision or observation  | Supports                                     | Limitations                                      |
| ------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------- | ------------------------------------------------ |
| `source:runtime:orca`                 | runtime observation       | `orca skills get orchestration`, `orca status --json`, command help                                                                                       | Orca 1.4.179, 2026-08-12 | blocking event wait, worker lifecycle, gates | Re-observe after runtime upgrade.                |
| `source:contract:supervision`         | owner document            | [Session execution supervision](../../../artifacts/agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)                                              | current baseline         | progress/liveness separation                 | Provider-neutral.                                |
| `source:contract:checkpoint-router`   | executable owner contract | [Checkpoint router](../../../artifacts/agent-loop/observation/execution-supervision/scripts/supervision_checkpoint.py)                                      | schema v1, report-only   | deterministic routing                        | Performs no runtime effects.                     |
| `source:contract:issue-orchestration` | owner document            | [Issue worktree orchestration](../../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md) | loop v2                  | coordinator and fan-in                       | Report-only declarations do not prove execution. |
| `source:contract:objective-change`    | owner document            | [Objective change contract](../../../artifacts/agent-loop/work/active-work-change-impact/contract.md)                                        | current baseline         | revision receipts                            | Does not mutate a Task.                          |

## Operating Model

The coordinator delegates bounded Tasks, consumes canonical Deliveries, routes
questions and escalations, settles completed workers, and advances only from
accepted validation and integration evidence. It does not infer progress from
terminal output and it does not perform delegated source work itself.

```text
pre-route execute_now
  -> Task/Dispatch wave
  -> blocking event wait
     -> worker_done: settle worker, validate, then fan in
     -> question: coordinator reply or resumable HITL gate
     -> escalation: checkpoint, reconcile, replan or HITL
     -> timeout: immutable supervision checkpoint
        -> unchanged fingerprint below threshold: continue event wait
        -> repeated fingerprint: one read-only inspector
        -> attempt limit or unchanged inspector failure: replan/HITL
```

## Orca Capability Mapping

| Operation                     | Orca surface                                                                       | Authority boundary                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Create supervised work        | `run-create`, `task-create`, `worker-start`                                        | Coordinator selects placement and ownership; Orca does not infer conflicts. |
| Receive lifecycle events      | `check --wait --types worker_done,escalation,question`                             | Bounded blocking wait, not sleep/status polling.                            |
| Process questions             | worker `ask`, coordinator `reply`                                                  | A reply is evidence, not a durable material-decision packet.                |
| Manage human decisions        | `gate-create`, `gate-resolve`, `gate-list`                                         | `judang` owns material project decisions until delegated otherwise.         |
| Inspect a stalled attempt     | `worker-show`, then one bounded `worker-read` if selected                          | Liveness evidence only; inspector remains read-only.                        |
| Settle workers                | `worker-release`, immediate `worker-start --terminal`, or explicit `worker-retain` | Exactly one disposition after accepted completion.                          |
| Fence a proven failed attempt | `worker-stop` or `worker-abandon`                                                  | Never infer failure from timeout or TUI idle.                               |

These commands were observed against Orca 1.4.179. Re-run the installed skill
and command help after a runtime upgrade.

## Meaningful Progress And Inspection

`lastMeaningfulProgressAt` changes only when a new accepted output, validation,
lifecycle transition, resolved decision, or changed checkpoint ref exists.
`lastLivenessAt` may change from process, heartbeat or terminal observations.
The two clocks must never be collapsed.

The checkpoint router consumes normalized refs and produces no effects:

```sh
python3 artifacts/agent-loop/observation/execution-supervision/scripts/supervision_checkpoint.py \
  --input <checkpoint.json> --format markdown
```

An inspector is allowed only when the same progress fingerprint has repeated
at least twice, there is no productive bounded activity or valid declared wait,
and no inspector is already active. One timeout is insufficient. The request
allows canonical reads, one bounded worker read, and report emission; it
forbids source/Git/task/gate mutation, terminal input, worker stop and Delivery
acknowledgement.

## HITL And Revision Propagation

When the coordinator cannot decide within current authority, publish one packet
containing the current snapshot and plan digests, affected assignments,
decision owner, options and consequences, recommendation, successor fence,
and resume action. Hold dependent fan-in only.

After an accepted material change, send a revision-bound objective-change
envelope to each exact affected Dispatch. Record message delivery, worker
acknowledgement, plan acceptance, Task mutation and ownership transfer as
separate receipts.

## Storage And Publication

| Location                 | Responsibility                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| SQLite/runtime ledger    | append-only Run, Task, Dispatch, Delivery/ack, checkpoint, fingerprint, inspector, gate and settlement metadata |
| `.collab/session/**`     | rebuildable current supervision and HITL projections                                                            |
| artifact store           | approved or encrypted detailed evidence bytes                                                                   |
| `artifacts/knowledge/**` | reusable provider-neutral operating claims and freshness sources                                                |
| `docs/reference/**`      | accepted project procedure and source map                                                                       |
| GitHub                   | sanitized scope, blocker, decision and validation summary                                                       |
| `docs/plan/**`           | immutable phase contracts and history, never mutable runtime state                                              |

## Recorded Regression

During the Issue #67 shadow operation, a read-only inspector Dispatch accepted
input but remained in Codex MCP initialization across three event checkpoints.
No `worker_done`, `question`, or `escalation` arrived. A single bounded worker
read established `worker.startup.mcp_initialization_no_progress`; the exact
supervised terminal was fenced, the Task was marked failed, and no equivalent
inspector was redispatched. The sanitized fixture lives at
`execution-supervision/examples/startup-mcp-stall.example.json`.

## Relationships

- [Issue execution pre-route lane](issue-execution-pre-route-lane.md)
- [Execution supervision operation](../../../artifacts/agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)
- [Active work change impact](../../../artifacts/agent-loop/work/active-work-change-impact/active-work-change-impact-governance-structure.md)
- [Implementation roadmap](../../plan/agent-operation/event-driven-orchestration-supervision/00-roadmap.md)

## Retrieval Cues

`Orca polling`, `작업 진전 없음`, `worker_done`, `check --wait`, `inspector`,
`MCP startup stall`, `HITL`, `checkpoint`, `revision acknowledgement`, `worker
release`.

## Unknowns And Conflicts

The report-only checkpoint router consumes normalized facts but does not yet
materialize them directly from the Orca runtime ledger. Issue #67 retains that
runtime composition and shadow-validation boundary. A worker can also be live
but unproductive, so event-driven wait does not remove meaningful-progress
checkpoints.

## Invalidation And Refresh

Refresh when Orca changes Delivery replay/acknowledgement, event types,
worker-start/read/stop/release semantics, decision gates, or runtime identity.
Re-run schema, router, composition, loop/link, knowledge and repository fitness.

## Non-Authority Boundary

This page and the report-only scripts cannot start or stop workers, acknowledge
Deliveries, resolve gates, mutate Git, accept contributions, publish a PR, or
promote enforcement.

## Change History

- 2026-08-12: Added event-driven coordinator, conditional inspector, HITL,
  storage responsibility and startup-stall regression procedure.
