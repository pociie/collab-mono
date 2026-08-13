# Session Execution Supervision Hook

## Purpose

Use this hook after dispatch and throughout long-running or multi-agent work to
distinguish productive execution, declared waiting, settlement work, stalls,
and orphaned lifecycle state. It prevents turn duration, terminal output, or a
workspace card from being mistaken for canonical task progress.

Apply [Runtime Work Session Governance](../core/runtime-work-session-governance.md).
If external completion and canonical lifecycle facts disagree, apply the
[Checkpoint Recovery Hook](./checkpoint-recovery.md) and any selected lifecycle
reconciliation contract before successor dispatch.

## Authority And Observation Order

Read each layer without collapsing them into one status:

1. canonical session, run, assignment, task, dispatch, claim, and decision
   events determine lifecycle and authority;
2. accepted output and validation refs prove material progress;
3. worker process, heartbeat, terminal, and mailbox state provide liveness
   observations only;
4. workspace cards and human-readable projections summarize canonical state;
5. Git commits, terminal text, and provider UI durations are external evidence,
   not completion authority.

An agent turn duration such as `Worked for 3m`, a connected terminal, a recent
`lastOutputAt`, or a redraw of a `Working` spinner is neither progress nor a
stall by itself.

## Meaningful Progress

Advance the progress clock only when at least one new accepted ref exists for:

- a materialized output or changed-resource digest;
- a completed validation boundary or a newly narrowed failure fingerprint;
- a task, phase, handoff, claim, or lifecycle transition;
- a resolved question, human gate, or coordinator decision;
- an accepted checkpoint with a changed next action or stop condition.

Heartbeats, terminal output, repeated status reads, repeated discovery of the
same facts, and unchanged validation retries advance the liveness clock only.
Keep separate `lastMeaningfulProgressAt` and `lastLivenessAt` observations.

## State Classification

At each rolling checkpoint, classify every non-terminal assignment as exactly
one of these supervision states:

| State                | Required evidence                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `productive`         | live assignment plus new meaningful progress or an active bounded command expected to produce it         |
| `declared_wait`      | named dependency, gate, review, or external condition plus owner, wake condition, and next check         |
| `settlement_pending` | worker output or completion exists while acceptance, release, projection, or card reconciliation remains |
| `blocked`            | typed external condition prevents progress and records the required change and resume action             |
| `stalled`            | the same no-progress fingerprint persists across the configured consecutive checkpoint limit             |
| `orphaned`           | task and dispatch, dispatch and worker, or worker and canonical assignment can no longer be reconciled   |

Duration alone never changes the classification. A long command can remain
`productive`; a one-minute task can be `settlement_pending`; an idle worker can
be a valid `declared_wait`.

## Rolling Supervision Cycle

1. Read the canonical task and dispatch state before reading terminal output.
2. Compare the worker identity, process incarnation, heartbeat, mailbox, output
   refs, validation refs, claims, and pending decisions.
3. Record the supervision state, both clocks, evidence refs, and one next
   action.
4. For declared waits, use the runtime's blocking event wait with a bounded
   timeout. Treat a timeout as a checkpoint, not as failure. Do not implement a
   `sleep` plus status-read polling loop when an event wait is available.
5. After accepted worker completion, choose exactly one terminal disposition
   before waiting again: immediate task reuse, explicit retained-debug state,
   or release. Record the disposition and release receipt.
6. Reconcile workspace/card projections only after canonical state changes.
   Terminal presence must not keep a completed workspace active.
7. Repeat until every expected dispatch is terminal and every worker and claim
   has a recorded disposition.

At the completion boundary, capture immutable snapshots before containment,
after `worker-stop` or equivalent containment, and after the exact release,
retain, or transfer attempt. Preserve Task acknowledgement, output delivery,
`worker_done`, Dispatch state, terminal presence, release request/result, and
final resource disposition as separate facts. A rejected release after stop
routes to lifecycle reconciliation; it is never repaired by rewriting the Task
or treating terminal absence as a release receipt.

## No-Progress Circuit

Use a configurable checkpoint interval and consecutive-checkpoint limit rather
than a fixed two-, twenty-, or sixty-minute runtime target.

- First repeated fingerprint: record it and keep the bounded wait or current
  strategy when liveness evidence is fresh.
- Second repeated fingerprint: stop broad discovery, narrow the missing fact,
  and change one strategy, owner, or validation scope.
- At the configured limit, do not dispatch another equivalent attempt. Mark
  the assignment `stalled`, then pause, rescope, create a real human gate, or
  route to lifecycle reconciliation.
- A validator rejection may create one bounded correction and fresh validation
  attempt. Repeating the same rejection fingerprint follows this circuit
  instead of creating an indefinite correction chain.

## Gate And Orphan Rules

- Represent a human decision as a managed gate or canonical decision record,
  not as a task whose prose contains `GATE`.
- A pending gate must name its decision owner, available actions, successor
  fence, and resume command or transition.
- Do not redispatch only because a task says `dispatched` while its dispatch is
  missing. Preserve inspectable output, classify the assignment `orphaned`, and
  prove the prior attempt failed or stopped before creating an explicit retry.
- Do not infer completion from a preserved commit. Validate immutable output
  and reconcile the lifecycle separately.
- Do not infer failure from TUI idle, a wait timeout, or absent recent terminal
  output when the declared wait remains valid.
- Do not create an equivalent dispatch after the same placement,
  instruction-delivery, completion, or release fingerprint reaches the
  configured limit. Change the adapter, execution surface, owner, or plan
  revision before another attempt.

## Close And Hygiene Check

Before a run, session, or workspace is presented as completed, verify:

- every task and dispatch is terminal or belongs to a named successor run;
- every completed worker is reused, explicitly retained, or released;
- every ownership claim is released or transferred;
- no canonical `working` assignment lacks a live dispatch and worker identity;
- no `in-progress` or `in-review` projection lacks a supervision state, owner,
  next action, and resume condition;
- no completed projection remains active only because shells or terminals are
  connected;
- the final projection revision matches the canonical event offset.

Any mismatch routes to checkpoint recovery and, when selected, lifecycle ledger
reconciliation; do not repair it by editing only the card or projection.

## Report

Record:

- session, run, assignment, task, dispatch, worker, and workspace refs;
- canonical lifecycle state and projected/card state;
- supervision classification;
- `lastMeaningfulProgressAt`, `lastLivenessAt`, and observation quality;
- current bounded-activity ref or declared wait, owner, wake condition, and next
  check;
- repeated fingerprint and checkpoint count;
- pending gate, review, handoff, validation, claim, and settlement refs;
- worker reuse, retention, or release disposition;
- stale, orphaned, or divergence refs and the selected recovery route;
- one next action or terminal close decision.
