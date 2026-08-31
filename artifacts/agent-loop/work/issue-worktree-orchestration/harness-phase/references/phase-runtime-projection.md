# Phase Runtime Projection

## Purpose

This report-only projection prevents run-wide Task totals and raw worker
retention totals from being treated as the current phase's attempt and
settlement state.

The projection consumes a captured, provider-neutral observation. It does not
call Orca, mutate a Run, release a worker, or advance a phase.

## Required Binding

Every Task that can count as an attempt must bind all of these values:

- `taskId` and `attemptId`;
- `phaseId` and `phaseRevision`;
- a non-empty retry or work fingerprint;
- the normalized attempt status.

Only Tasks whose phase id and revision exactly match the selected snapshot are
copied into `snapshot.attempts`. Historical, successor, and other-plan Task
counts are not phase attempts.

## Worker Evidence

Raw `retained`, `active`, or Task-status counts are observations, not decisions.
Capture each worker resource with its Task binding, dispatch state, ownership,
terminal presence, release state, and explicit retention reason.

Version 2 additionally captures whether release was attempted, its accepted,
rejected, pending, or unknown outcome, a typed rejection code, terminal-presence
evidence, resource owner, reconciliation disposition, and wake condition. It
exists because `worker-stop`, terminal absence, and a retained provider row can
otherwise be incorrectly collapsed into successful release.

The projection assigns exactly one class:

| Class                            | Meaning                                                         | Blocks current phase settlement |
| -------------------------------- | --------------------------------------------------------------- | ------------------------------- |
| `currentActiveOwned`             | current-phase owned worker is actively executing                | must match active attempts      |
| `currentSettledReleasable`       | settled owned terminal is present and still requires release    | yes                             |
| `currentExplicitlyRetained`      | owner deliberately retained the settled resource                | no                              |
| `currentExternalTerminal`        | terminal is not owned by this dispatch                          | no                              |
| `currentStaleRetentionMetadata`  | current-phase retained row points to an absent settled terminal | no                              |
| `currentReleasePending`          | release is pending, including for an unbound row                | yes                             |
| `currentReleaseUnknown`          | release outcome is unknown, including for an unbound row        | yes                             |
| `currentReleaseRejectedSettled`  | Dispatch and terminal settled but release was rejected          | yes, until owner reconciliation |
| `currentTerminalPresenceUnknown` | terminal liveness or ownership cannot be established            | yes                             |
| `otherPhase`                     | Task is bound to another phase or revision                      | no; use predecessor policy      |
| `unboundStaleRetentionMetadata`  | unbound settled row has an absent terminal and resolved release | no                              |
| `unboundLiveOrUnknown`           | live or uncertain resource lacks a phase binding                | yes                             |

An explicit retained disposition is not the same as a forgotten releasable
worker. An external terminal is not coordinator-owned cleanup. A disconnected,
non-writable terminal can support stale-metadata classification when the
dispatch is already settled. Missing terminal evidence remains unknown.

Release rejection is stronger than stale-row inference. A stopped/inactive
Dispatch with an absent terminal and a rejected release remains
`currentReleaseRejectedSettled`. It becomes `currentStaleRetentionMetadata`
only after a separate reconciliation record binds the runtime owner, rejection
evidence, absence of live process/claim, and wake condition. Neither class may
be reported as successfully released.

## Adapter Mapping

Provider adapters may map their own fields to the normalized observation, but
must preserve source evidence:

- task and worker-list capture reference and digest;
- terminal-presence lookup evidence;
- ownership and retained-reason evidence;
- capture time and selected phase revision.

For Orca, `worker-list.counts.retained` must never be copied into a settlement
field. Inspect individual Dispatch resources and exact terminal handles.
`stop_unknown`, `release_pending`, and `release_unknown` remain blocking until
reconciled. Stopped or abandoned rows become stale metadata only after terminal
absence is proven and release state is neither pending nor unknown. That
release-axis precedence also applies when the worker row cannot be joined to a
Task: the existing `currentReleasePending` and `currentReleaseUnknown` classes
remain the schema-compatible blocking vocabulary. Explicit retention, external
ownership, and terminal or ownership uncertainty keep their existing distinct
classification rules for phase-bound rows.

Blocking uncertainty and release state take precedence over the generic active
worker class. An active/present resource is `currentActiveOwned` only after
ownership is proven and release is neither pending nor unknown. This preserves
the axis that tells the coordinator which settlement action is required.

## Usage

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/phase_runtime_projection.py \
  path/to/phase-runtime-observation.json --pretty
```

Copy the returned current-revision `attempts` and `workerProjection` into the
phase snapshot. The snapshot and projection source digests must be retained in
the transition evidence.

Sanitized regression observations live in `examples/`. They represent stale
retention metadata, mixed phase ownership, an unknown release outcome, and a
release rejected after coordinator containment; they do not encode current Run
state or provider-private identifiers.
