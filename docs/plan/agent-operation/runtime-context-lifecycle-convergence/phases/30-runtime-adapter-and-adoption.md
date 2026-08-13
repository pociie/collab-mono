# Phase 3: Runtime Adapter And Adoption

## Outcome

Implement and prove Orca runtime consumption of intake v2 so material workers
cannot start before context, placement and completion gates settle, and completed
work converges across every lifecycle axis.

## Entry Gate

- Phase 2 v2 schema and semantic checker are accepted at exact digests;
- the Orca product repository/runtime adapter is explicitly selected and writable;
- exact provider, worktree and completion capability APIs are known;
- telemetry and rollback owners are assigned;
- one integration target and delivery contract are frozen.

## Executable Slices

1. Compose and persist Knowledge Projection, Execution Context and Local
   Execution Envelope from bounded sources.
2. Atomically create or select the exact worktree, verify HEAD, bind the Task
   instruction and only then start the agent.
3. Persist completion intent once, retry delivery until acknowledged and apply
   it idempotently by key.
4. Trigger post-completion reconciliation and project the eight completion axes
   into workspace/UI state without collapsing them.
5. Backfill or quarantine existing divergent workspaces through explicit
   settlement decisions, never broad cleanup.

Each slice requires its own selected phase contract before execution if it is
run as a separate material phase.

## Non-Scope Without New Authority

- terminating or deleting existing terminals/worktrees;
- changing provider issues or pull requests;
- broad migration of private session logs;
- interpreting telemetry as individual ranking.

## Completion Contract

- a material dispatch without valid v2 is rejected before agent start;
- receipt evidence proves requested/observed worktree and expected/actual HEAD;
- active instruction digest matches the intake binding;
- injected failure proves completion retry and exactly-once idempotent apply;
- post-completion integration tests prove all eight axes and final resource
  settlement;
- adoption, rejection, acknowledgement and convergence metrics are visible with
  `unknown` distinct from zero;
- rollback and recovery are exercised against a non-production fixture.

## Validation Ladder

Run unit tests for composition and outbox state, adapter contract tests for
create/verify/bind/dispatch, injected delivery-failure tests, lifecycle
integration tests, then one bounded pilot. Independent validation must inspect
the exact runtime candidate and telemetry join.

## Retry, Replan And External-Blocker Policy

One failed-only retry is allowed after a changed adapter or environment digest.
The same placement, instruction or completion fingerprint on two checkpoints
stops the pilot and selects coordinator-only, alternate adapter or HITL. Provider
unavailability records a resumable blocker; it does not create equivalent Tasks.

## Settlement And Rollback

Disable new v2 dispatch activation through the declared feature boundary,
preserve outbox and receipt evidence, allow acknowledged intents to settle, and
quarantine uncertain resources. Do not roll back by deleting worktrees or
completion records. Phase completion requires resource settlement and an
accepted digest-bound transition, not only a green worker result.
