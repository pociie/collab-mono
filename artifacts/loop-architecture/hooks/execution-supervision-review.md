# Execution Supervision Review Hook

## Trigger

Run this hook at meaningful active-work checkpoints:

- after dispatch and before source writing;
- when a new requirement changes active work;
- before fan-in, acceptance or integration;
- after a validator rejection or correction;
- on lifecycle recovery, capability failure or projection drift;
- before resuming a paused lane;
- before promoting report-only findings to runtime enforcement.

Do not run it on every terminal output event. Snapshot churn must not become a
second mutable status loop.

## Inputs

- immutable repository and target baseline;
- normalized active assignments, owners, access, claims and liveness;
- candidate commits, content digests, validation and predecessor state;
- canonical/projection lifecycle comparison and queue capacity;
- governing-contract digest;
- required gates and referenced HITL decision packets;
- exact toolchain observations and sensitive-data safety flag.

## Procedure

1. Capture one bounded snapshot and derive its canonical digest.
2. Derive and compare the assignment-set digest.
3. Check stable hard-safety invariants first.
4. Validate required HITL packets and their scope/freshness.
5. Evaluate ownership, liveness, lifecycle and backpressure checkpoint reasons.
6. Evaluate validation and integration predecessor holds.
7. Record reproducibility and observability warnings.
8. Emit exactly one primary decision plus every reason and affected ref.
9. Route the report to the existing capability owner. Do not perform the
   recommended effect inside the report-only evaluator.
10. Re-snapshot after an authorized intervention before resuming execution.

## Decisions

- `allow_continue`
- `continue_with_warning`
- `hold_integration`
- `require_safe_checkpoint`
- `require_hitl`
- `stop_safety`

## Hard Boundaries

- A projection or metric never rewrites canonical facts.
- A terminal status never proves liveness, ownership or completion by itself.
- A worker completion never proves validation, acceptance or integration.
- A human decision never implies source, commit, integration, destructive or
  production authority outside its declared scope and owner-policy refs.
- A report-only result never calls worker-stop, terminal-send, Task, Dispatch,
  gate, Git mutation or filesystem mutation commands.

## Recovery

If the snapshot or assignment-set digest changes during evaluation, discard the
result and capture a new snapshot. If the governing contract changes, fence the
candidate without consuming its correction retry budget. If intervention
authority is unknown, return the stronger containment and route to HITL or a
safe checkpoint.

## Relationship To Other Hooks

Use Active Work Change Impact Review before this hook when a requirement delta
is still unresolved. Use Shared Worktree Preflight after an accepted route or
ownership decision. Use Session and Slice Delivery checkpoints after the named
owner performs an authorized intervention or accepts a contribution.
