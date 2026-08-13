# Phase 3.3: Atomic Placement, Instruction Binding And Dispatch

> Status: inactive product-implementation track. Consumer CLI/MCP operation
> must not claim this atomicity; use the external-tool context gap and
> verify-act-reread policy instead.

## Outcome

Make material agent start conditional on one revision-bound transaction or
equivalent compare-and-set protocol that selects/creates the exact worktree,
verifies its HEAD, binds the Task instruction, proves completion capability,
validates intake v2 and only then starts the agent.

## Entry Gate

- accepted Phase 3.2 persistence receipt and context digest;
- exact worktree, Git, Task instruction, worker-start and completion providers;
- settled Task Root and chosen topology mode;
- frozen expected base ref/full commit and Task instruction digest;
- completion smoke fixture and declared fallback;
- one integration owner and one product writer.

## Required State Machine

```text
context_persisted
  -> placement_requested
  -> placement_verified
  -> instruction_bound
  -> completion_capability_verified
  -> intake_admitted
  -> agent_started
```

No transition may skip a predecessor. Every transition records input revision,
output receipt, observed time and invalidation conditions. `agent_started`
requires a compare-and-set against the exact `intake_admitted` revision.

## Placement Contract

- topology is `dedicated_task_root`, `task_root_single_writer` or
  `delegated_child` for an explicitly documented reason;
- requested worktree ref equals observed worker-start worktree ref;
- expected full Git object ID equals actual HEAD;
- base verification occurs before agent start;
- ownership/dirty-path settlement remains valid at start;
- a changed HEAD, owner or envelope digest invalidates admission.

Orca lineage, display name, terminal existence and input acceptance are not
placement receipts.

## Instruction Contract

- bind the exact selected Task input and active phase/context digests;
- obtain an active-instruction receipt from the execution provider;
- compare the receipt digest before agent start;
- prohibit prompt fallback that silently omits or appends stale instructions;
- invalidate on Task revision or objective change.

## Completion-Capability Preflight

Before real agent start, run one bounded non-effectful probe using the exact
Dispatch adapter/capability class. Bind the capability receipt to intake v2.
Failure selects coordinator-only, alternate adapter, HITL or blocked according
to the declared fallback. A failure fingerprint or nonzero repeat count cannot
enter `execute_now`.

## Atomicity Requirement

Prefer one provider transaction. If provider APIs cannot be atomic, implement a
lease/revision compare-and-set that revalidates worktree, HEAD, instruction,
capability and admission immediately before start. The design must have a test
for the race where HEAD changes after initial verification but before launch.

## Validation Ladder

1. State-machine and invalid-transition unit tests.
2. Provider contract tests for exact selector/HEAD/instruction receipts.
3. Race tests for changed HEAD, owner, instruction and capability.
4. Tests that invalid/missing v2 prevents any start call.
5. Adapter integration test proving one successful start receipt.
6. Independent review of the exact candidate and provider telemetry join.

## Completion Contract

- no material start API is reachable without valid v2;
- mismatch and race fixtures prove zero agent starts;
- successful fixture proves matching requested/observed placement, HEAD and
  instruction digest before start;
- completion smoke uses the exact capability later supplied to the worker;
- repeated fingerprints select a changed strategy rather than another worker;
- receipts are durable and joinable without high-cardinality metric labels.

## Retry And Replan Policy

One failed-only retry is allowed after an adapter/environment digest changes.
The same placement, instruction or capability fingerprint on two checkpoints
stops the pilot. Do not repair a provider limitation by weakening intake v2 or
trusting terminal liveness.

## Rollback And Settlement

Disable the new start boundary, prevent new admissions, preserve receipts and
allow already acknowledged operations to settle. Quarantine an uncertain
worktree; do not delete it. Release leases explicitly. A green worker does not
complete this phase until the worktree and start receipts settle.

## Successor

[Phase 3.4](34-durable-completion-outbox.md) requires the exact Dispatch and
completion capability established here.
