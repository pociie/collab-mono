# Phase 0: Current-state Reconciliation

- Phase ID: `phase-0-current-state-reconciliation`
- Plan status: `completed`
- Plan ref: `docs/plan/harness/phase-transition-stabilization/phase-transition-stabilization-roadmap.md`
- Phase revision: `1`
- Owner: `phase-transition-governance-owner`
- Predecessor phase: `none`
- Successor phase: `phase-1-phase-contract-and-checker`
- Canonical state ref: `.collab/memory/phase-transition-stabilization/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Reconcile the repeated same-phase symptom with current plans, Tasks, Runs,
workers, worktrees, and existing loop-architecture contracts before selecting a
fix.

## Entry Gate

The Issue #42 workspace, current Orca run/task summaries, active child
worktrees, and existing harness phase and worktree lifecycle contracts are
available for read-only inspection.

## Inputs And Evidence

Use current Git/Orca identities, clean/dirty status, active task and worker
summaries, contract digests, and existing ownership records.

## Owned Scope

- Identify conflicting sources of phase truth.
- Identify overlapping governance work already owned by another child.
- Select a clean base and non-overlapping semantic conflict domain.
- Preserve live Run coordinator ownership.

## Non-Scope

- Stopping or releasing another coordinator's workers.
- Editing the dirty integration checkout.
- Reimplementing session supervision or worktree settlement.
- Claiming that report-only evidence is enforcement.

## Allowed Task Kinds

Allow read-only inspection and `transition_only`; no implementation or worker
lifecycle mutation is permitted.

## Execution Contract

Use read-only Git and Orca inspection. Run the shared-worktree preflight before
source writes. Choose an isolated child when the parent is dirty or shared
contracts are already claimed.

## Observation

Observe branch, HEAD, worktree dirtiness, run consumer, task ownership, worker
lifecycle, governing-contract digests, and semantic conflict claims.

## Completion Contract

This phase is complete when the failure mechanism, existing owner boundaries,
selected predecessor base, exact write set, and successor phase are recorded.

## Stop Conditions

Stop when ownership, base, or evidence is ambiguous, a read-only action mutates
state, or the selected evidence digest changes without reconciliation.

## HITL Conditions

Require HITL for conflicting owner claims, unsafe worktree recovery, or a base
selection that would overwrite or absorb unrelated work.

## Worker Settlement

No worker is created for reconciliation. Any observed worker remains under its
existing coordinator and cannot be counted as settled by this phase.

## Validation

Reconcile worktree dirtiness, branch/head identity, live worker/task status, and
the current contents of `harness-phase-contract`. Confirm the selected child is
clean and based on the accepted lifecycle-governance candidate.

## Retry And Replan

If evidence changes during inspection, refresh once using the changed digest.
Do not create a new audit for the same evidence fingerprint. Material contract
drift supersedes this revision.

## Blocked External Policy

If lifecycle-governance ownership or its exact base cannot be resolved, record
the owning worktree and commit digest as the blocker and stop source writes
until that digest changes.

## Transition And Successor

The transition owner selects Phase 1 only after a clean isolated child exists
at the resolved base and the write boundary excludes live session-supervision
work.

## Rollback

Preserve inspection evidence and abandon only the selection decision. Do not
remove worktrees, reset branches, or revert unrelated changes.

## Evidence

- Selected base: `6d1e13696dafdaac441032cafb2981fb066ada70`.
- Selected child: `issue42-phase-transition-governance`.
- Semantic domain: `governance:phase-transition`.
- Existing worktree-settlement and session-supervision ownership were treated
  as predecessors or adjacent scope, not duplicated.

## Outputs

Produce a selected base, child worktree, semantic ownership boundary, failure
model, and Phase 1 readiness decision.
