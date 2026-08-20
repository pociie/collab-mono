# Phase 3: Bounded Capability Smoke

## Entry Gate

- Phase 2 artifacts pass focused checks;
- current Orca status and both installed version-matched guides are reread;
- exact Run, worktree, HEAD/tree and worker capacity are observed;
- worktree settlement and external-tool context allow the bounded pilot;
- the pilot has explicit local-only write paths and no source publication,
  acceptance, merge or provider-permission effect.

## Owned Scope

- create one bounded Run and an acyclic two-Task dependency shape;
- prove placement and Task instruction acknowledgement separately;
- deliver a deterministic runtime-private output and verify it at fan-in;
- observe one `worker_done` per Dispatch, Dispatch closure, terminal
  disposition and resource release;
- capture output before release and verify its preserved archive separately;
- produce a sanitized `tool-adapter-qualification/v1` record with no mutable
  handles.

This is a bootstrap capability experiment, not proof that arbitrary project
work is admitted. Its output may be used as fresh probe evidence by a later
`instruction-execution-admission/v2` packet only when the adapter fingerprint,
target class and required stages still match.

## Completion Contract

Every canonical qualification stage is `verified`, `failed`, `unknown`, or
`not_applicable`: process start, session report, protocol initialization,
capability negotiation, agent readiness, input acceptance, Task
acknowledgement, execution, output verification, completion observation,
Dispatch closure, evidence archive and resource release. The phase never
rewrites a failed or unknown stage to verified. It records stop initiator,
root-cause certainty and provider-failure proof separately. Every terminal is
released or explicitly retained with owner, reason and wake condition before
the coordinator exits.

## Validation

- Orca event/readback observations against the exact Run;
- deterministic inspection of the runtime-private output;
- runtime-operation convergence check when a v2 post-execution packet is
  available;
- repository status check proving no unplanned source path changed.

## Retry And External Blockers

Stage-specific deadlines replace raw wait counts. A wait timeout is a liveness
checkpoint unless the selected stage deadline and failure policy make it
terminal. At most one retry is allowed for a changed failure fingerprint. A
repeated worker acknowledgement, completion, closure, archive or release
failure stops the Run, records the typed stage and routes to replan. Capacity
exhaustion or an unsettled pre-existing resource is not solved by spawning more
workers.

## Successor, Rollback And Evidence

There is no automatic runtime promotion. A complete probe permits Phase 4
assessment; it does not activate an adapter. Rollback releases pilot resources
and removes runtime-private output under its retention policy. Sanitized
evidence preserves only adapter/version, stage results, time and validation.
