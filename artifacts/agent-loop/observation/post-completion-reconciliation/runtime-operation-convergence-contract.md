# Runtime Operation Convergence Contract

## Purpose

This contract defines provider-neutral, report-only snapshots for checking
whether worktree, orchestration, work-session, worker, acceptance-gate,
projection, and activation states describe the same operation truth.

It does not create canonical facts, resolve gates, close sessions, release
workers, activate routing, or grant authority. Runtime adapters assemble the
snapshot from public read APIs and CLI JSON. The checker never reads raw
SQLite, edits generated projections, or treats a projection as mutation
authority.

Version 2 adds an end-to-end worker lifecycle without reinterpreting v1
snapshots. Version 1 remains compatibility evidence; only v2 can prove Task
acknowledgement, completion delivery, Dispatch closure, terminal disposition,
and resource disposition as separate facts.

## Contract

```json
{
  "kind": "runtime-operation-convergence/v1",
  "observedAt": "2026-08-10T12:00:00Z",
  "worktree": {
    "ref": "worktree:example",
    "workspaceStatus": "in-review"
  },
  "session": {
    "ref": "session:example",
    "state": "active",
    "canonicalEventOffset": 42,
    "projectionEventOffset": 42,
    "activeAssignmentRefs": [],
    "activeClaimRefs": [],
    "closeCheckpointRef": null,
    "finalReportRef": null
  },
  "run": {
    "ref": "run:example",
    "state": "active",
    "executionSurface": "local_coordinator_only",
    "tasks": []
  },
  "workers": [],
  "gates": [],
  "decisions": [],
  "decisionProjectionParity": [],
  "activation": null
}
```

All top-level fields except `activation` are required. Empty collections are
explicit. Missing collections are not interpreted as proof that no task,
worker, gate, decision, or projection exists.

A v2 snapshot changes only `kind` to
`runtime-operation-convergence/v2` and requires every worker to carry
`assignmentRef`, `taskRef`, `dispatchRef`, `instruction`, `completion`,
`dispatch`, `terminal`, and `resource` objects. Provider-private handles stay in
the runtime-local envelope; portable refs are opaque.

## Normalized Fields

### Worktree And Session

- `workspaceStatus` preserves the source runtime's value. `completed` is a
  completion claim and therefore activates the close checks below.
- `session.state` preserves the canonical session state.
- event offsets compare the canonical read-model position with the generated
  projection position.
- active assignment and claim refs contain only non-terminal records.
- close checkpoint and final report refs point to canonical facts or durable
  generated artifacts; inline prose is not a substitute.

### Run Tasks

Each task normalizes independent outcome axes:

```text
ref
kind: implementation | validation | publication | integration | other
status
executionOutcome: succeeded | failed | cancelled | unknown | not_started
deliveryOutcome: delivered | pending | transport_failed | lifecycle_rejected | unknown
validationVerdict: accepted | rejected | narrowed | unavailable | not_applicable | unknown
acceptanceDecisionRef
```

`blocked` means an external condition prevents meaningful progress. A completed
procedure whose report transport was rejected remains execution-succeeded with
a separate delivery failure; it is not rewritten as a domain blocker.

Successful execution does not make the operation globally converged while its
delivery outcome is `transport_failed` or `lifecycle_rejected`. This remains
true for every Task status, including `completed`. The checker emits the typed
`task.transport_failure_misclassified` finding until delivery is reconciled;
the finding preserves execution success as a separate axis and does not turn
transport recovery into execution or acceptance evidence.

### Worker Lifecycle

Each worker records `state`, `startupStage`, `startupAgeSeconds`, optional
`heartbeatAgeSeconds`, `firstAcknowledgedAt`, and `lastHeartbeatAt`. Version 2
also binds exact assignment, Task, and Dispatch refs and these independent
records:

- `instruction`: expected and acknowledged instruction digests, transport
  receipt, and worker-side Task acknowledgement receipt;
- `completion`: output-delivery fact, `workerDoneState`, and its receipt;
- `dispatch`: canonical Dispatch state and terminal transition receipt;
- `terminal`: presence and disposition;
- `resource`: release attempt, outcome, receipt or rejection code, final
  disposition, and reconciliation owner/wake evidence.

Use progressive startup stages:

```text
terminal_created
  -> agent_started
  -> authenticated
  -> runtime_ready
  -> input_submitted
  -> task_acknowledged
  -> heartbeat_active
  -> executing
  -> settled
```

An input write or `input_accepted` receipt proves transport only. It does not
prove authentication, tool readiness, Task acknowledgement, or execution. A
Task acknowledgement binds the exact instruction digest observed by the worker;
an acknowledgement of another prompt or revision is a mismatch, not progress.

After execution, preserve this sequence without collapsing its edges:

```text
output delivered -> worker_done accepted -> Dispatch terminal
  -> terminal disposition -> resource disposition
```

`worker_done` does not prove validation or release. `worker-stop` is a
containment action; it does not prove worker completion or resource release.
Terminal absence proves neither a released provider row nor a released claim.

Release outcomes are `not_attempted`, `pending`, `accepted`, `rejected`, or
`unknown`. Final dispositions are `unresolved`, `released`, `retained`,
`transferred`, or `stale_metadata`. A rejected release may become
`stale_metadata` only when the Dispatch is terminal, terminal absence is proven,
no process or claim remains, and an owner-bound reconciliation record names the
provider limitation and wake condition. Until then it is lifecycle divergence.

### Acceptance Gates

A resolved successor gate records:

- gate and successor refs;
- exact `acceptanceDecisionRef`;
- candidate revision and digest;
- resolution owner and timestamp.

The referenced decision must be `phase_acceptance/v1`, have verdict
`accepted`, bind the same revision and digest, and declare the same direct
successor. Runtime adapters should retrieve that decision through the public
canonical-ledger read API rather than trusting gate prose or a projection.

### Decision Projection Parity

Parity entries contain `decisionRef`, `canonicalDigest`, and
`projectionDigest`. Digests cover the same normalized immutable decision
payload. A rejected duplicate append must not project the rejected caller
input. Projection writers either project the inserted canonical record, reread
the existing canonical record, or return an immutable-id conflict.

### Activation

Activation is represented by four independent states:

- `approvalState`: `approved` or `not_approved`;
- `configurationState`: `configured` or `not_configured`;
- `effectiveState`: `active` or `inactive`;
- `observationState`: `unobserved`, `observing`, or `evaluated`.

Approval and configuration do not mean effective activation. Effective
activation requires both, and current observation cannot precede effective
activation. `evaluated` may remain as historical evidence after rollback when
its activation refs are retained. Provider-specific adapters may add refs, but
they must not collapse these four states into one `active` label.

## Completion Convergence

A worktree or session may claim completion only when all of these are true:

1. the session is `completed` or `archived`;
2. the run is settled or completed;
3. no task is pending, ready, dispatched, running, or in progress;
4. no worker remains active and every supervised terminal has an explicit
   release, retention, or transfer disposition;
5. no active assignment or ownership claim remains;
6. canonical and projection event offsets match;
7. a close checkpoint and final report ref exist;
8. publication and integration work is settled or explicitly blocked with a
   continuation owner and resume condition;
9. no successfully executed Task has a `transport_failed` or
   `lifecycle_rejected` delivery outcome, regardless of Task status.
10. for v2, every worker has accepted or reconciled completion and one terminal
    resource disposition; stopped Dispatches and absent terminals do not
    substitute for release receipts.

Phase acceptance may precede publication or integration. While either remains
open, keep the session active and the worktree in an operating or review state;
do not attach post-acceptance delivery work to a completed lifecycle by
implication.

## Checker Boundary

Use `scripts/check_runtime_operation_convergence.py <snapshot.json>` to report
v1 compatibility or v2 lifecycle/convergence findings. Version 2 reports the
exact missing edge, including transport-without-Task-acknowledgement,
instruction mismatch, rejected completion, terminal Dispatch without
completion, release rejection, absent-terminal retained metadata, and
unresolved disposition. Findings are advisory by default. Promote a
rule only through lifecycle hardening after adapters, false positives, owner,
waiver, and rollback behavior are accepted.

The checker may identify mismatches. It must not:

- infer missing canonical facts from terminal text;
- edit orchestration tasks, gates, session databases, or projections;
- close a session or change worktree status;
- resolve a successor gate;
- activate a rollout;
- reinterpret a transport error as execution failure or acceptance.

## Relationship To Other Documents

Apply [Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md)
for canonical session state, [Execution Provenance Governance](../execution-supervision/execution-provenance-governance.md)
for independent outcome axes and worker evidence,
[Phase Acceptance Gate Governance](../../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
for successor authorization, and the
[Session Checkpoint Hook](../../../gates/hooks/session-checkpoint/hook.json) before close.
