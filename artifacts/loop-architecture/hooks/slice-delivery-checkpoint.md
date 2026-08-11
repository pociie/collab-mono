# Slice Delivery Checkpoint Hook

## Purpose

Use this hook after slice validation and before recording the post-slice session
checkpoint. It converts accepted pattern output into a safe commit set, slice
summary, and observable continuation decision.

## Checkpoint

1. Resolve the selected pattern stack and delivery adapter refs.
2. Resolve the accepted contribution bindings and the single integration-owner
   binding; verify coordinator mode against commit and integration authority.
3. Confirm each inner pattern gate has accepted or truthfully classified its
   contributions.
4. Record every adapter layer with its parent, inputs, local result, authority,
   output, and evidence; confirm the outer aggregation retains leaf evidence,
   disagreement, rejected output, deferred work, and decision authority.
5. Map accepted source contributions to explicit session ownership claims.
6. Verify validation evidence and the smallest invalidated retry scope.
7. Apply the [Semantic Contribution Reconciliation Hook](./semantic-contribution-reconciliation.md)
   when the slice integrates several commits or worktrees, resolves structural
   conflicts, or claims a contribution is already present in stronger form.
8. Freeze commit policy, `phase_atomic` granularity for plan-driven work,
   delivery owner, explicit stage paths, base revision, and expected digests.
9. For a shared-document contribution, verify accepted publication intent,
   exact target claim, expected-base revalidation, temporary-sibling digest,
   atomic replacement, and post-publication validation before staging.
10. Aggregate accepted internal slices, create or reconcile one phase commit,
    and record its actual ref in the runtime ledger. Do not create a follow-up
    commit only to insert that SHA into a tracked delivery document. If policy is
    `no_commit`, record the reason instead.
11. Publish the slice completion summary and metric snapshot.
12. Compare external execution completion with the canonical lifecycle ledger.
    If they diverge, apply the
    [Lifecycle Ledger Reconciliation Hook](./lifecycle-ledger-reconciliation.md),
    set the commit outcome to `reconciliation_required`, and fence successors.
13. Record the candidate commit or digest-bound revision, then apply the
    [Phase Acceptance Gate Hook](./phase-acceptance-gate.md). Reapply the session
    checkpoint and select the declared successor only after both lifecycle
    reconciliation and phase acceptance succeed; otherwise keep the successor
    closed. Run successor review only when material invalidation makes the
    declared dependency graph unusable.

## Architecture-Specific Checks

- Pipeline: dependency order and terminal evidence are complete.
- Fan-out/fan-in: required inputs, quorum/veto, and synthesis are satisfied.
- Expert pool: selected route and route-miss evidence are visible.
- Generator-validator: only the accepted revision reaches delivery.
- Supervisor: dynamic task set, failures, and synthesis are frozen.
- Hierarchical delegation: subtree decisions and leaf refs reach parent fan-in.
- Inferred or nested architecture: every layer resolves through a registered or
  declared extension adapter.

## Stop Conditions

Stop before commit when:

- architecture delivery semantics are unresolved;
- contribution, aggregation, validation, or decision evidence is missing;
- commit authority is ambiguous;
- the integration owner is missing or conflicts with coordinator mode;
- stage paths exceed the active slice or ownership claims;
- a shared document was copied directly onto its target, its expected base
  drifted, or its publication event cannot reconcile with the published digest;
- unrelated dirty changes cannot be isolated;
- an existing commit cannot be reconciled with the intent and expected tree.
- a discovered contribution lacks a terminal semantic disposition or an
  accepted invariant lacks target, validation, decision, or follow-up evidence;
- external completion is ahead of the canonical lifecycle ledger and the human
  recovery gate, canonical append, claim release, projection rebuild, or fresh
  readiness decision remains incomplete.

## Report

Record:

- session, slice, pattern stack, and adapter refs;
- accepted, rejected, deferred, and non-selected contributions;
- per-layer aggregation and outer decision evidence;
- validation and ownership audit;
- commit policy, intent, commit set, and reconciliation status;
- semantic reconciliation packet, contribution dispositions, invariant ids,
  target refs, and validation refs;
- lifecycle alignment, closed missing-fact codes, human decision, canonical
  event, projection, and successor-fence refs;
- slice summary, metric snapshot, residual risk, and next action.
