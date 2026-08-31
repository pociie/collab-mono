# Semantic Contribution Integration Governance

## Purpose

This document governs how source contributions are reconciled when commits,
worktrees, patches, plans, tests, and the current integration target do not have
the same shape. It prevents a contribution from disappearing merely because a
patch conflicts, a commit has a different patch id, or a related worktree is
outside the selected workspace-manager lineage.

Use it before integrating several worktrees, while resolving conflicts, before
classifying a contribution as superseded, and before declaring a pull request
ready for review.

## Core Rule

A commit is a carrier of work intent, not the intent itself.

Git ancestry, patch equivalence, and clean application are discovery signals.
They do not prove that the behavior, safety property, compatibility boundary,
or validation scenario owned by a contribution reached the integration target.
Conversely, a source commit need not be replayed when every accepted invariant
is already implemented and validated by a stronger current design.

Every discovered contribution must end with a structured semantic
reconciliation record. `skip`, conflict avoidance, worker completion, and a
commit hash alone are not terminal dispositions.

## Evidence Boundary

Reconciliation uses inspectable evidence only:

- the current user request, issue, and accepted criteria;
- full Git commits, trees, blobs, patches, and retained refs;
- source code, tests, schemas, plans, delivery records, and validation receipts;
- accepted architecture and governing-contract revisions;
- worktree, assignment, handoff, and integration evidence.

Do not reconstruct hidden reasoning or store raw prompts, chain-of-thought,
credentials, or sensitive untracked content. Machine records use closed reason
codes and evidence refs. A human projection may contain a concise decision
summary and trade-offs, but it must distinguish observed, declared, decided,
and inferred claims.

## Contribution Discovery

Inventory more than descendants of the active worktree. The integration owner
must inspect:

- the active worktree and all descendants;
- worktrees linked to the same issue, work item, plan, or delivery target;
- branches with accepted integration predecessors or shared semantic conflict
  domains;
- dirty, interrupted, orphaned, retained, or review-pending contributions;
- commits named by handoff, validation, settlement, or external task evidence.

Orca lineage and Git lineage remain separate facts. A missing workspace-manager
parent does not make a same-issue contribution unrelated. A shared branch name
or common ancestor does not by itself make a contribution accepted.

## Intent And Invariant Packet

For each contribution, record:

- the problem and accepted outcome it addresses;
- behavioral, safety, compatibility, data, and architecture invariants;
- affected public contracts and semantic conflict domains;
- source commits, blob refs, symbols, tests, and governing evidence;
- completion criteria and known non-goals.

Use stable invariant ids. State an observable property rather than an
implementation preference. For example, `unknown evidence is never reported as
aligned` is an invariant; `keep the old helper function` is not.

## Reconciliation Outcomes

Allowed terminal dispositions are:

- `integrated_exact`: the accepted source commit and tree reached the target
  without semantic changes;
- `integrated_conflict_resolved`: the source intent reached the target through
  an explicit conflict resolution;
- `ported_semantically`: the accepted invariants were implemented against the
  current architecture instead of replaying the old patch;
- `absorbed_by_stronger_implementation`: the current implementation proves all
  accepted invariants and adds stricter behavior or validation;
- `superseded_with_replacement`: another accepted contribution owns the same
  outcome and its target refs are recorded;
- `rejected_by_decision`: an authorized decision rejects the contribution and
  preserves the evidence;
- `deferred_with_owner`: accepted work remains outside the pull request with a
  named owner, reason, and target;
- `partially_ported`: some accepted invariants remain unresolved;
- `unresolved`: ownership, intent, target mapping, or validation is incomplete.

The last two dispositions are non-terminal for pull-request readiness.

## Semantic Conflict Resolution

Resolve conflicts in this order:

1. Freeze the source commits, current target, governing contracts, and dirty
   manifests.
2. Extract accepted invariants from source evidence.
3. Map each invariant to the current owner module and target symbol.
4. Classify the target state as `absent`, `equivalent`, `strengthened`,
   `weakened`, `incompatible`, or `unverifiable`.
5. Union orthogonal responsibilities.
6. Preserve the current architecture when it satisfies the same invariant more
   strongly.
7. Port only absent, weakened, or incompatible semantic deltas.
8. Re-run invariant-bound validation against the integrated target.
9. Record the target commit, symbols, tests, differences, and residual risk.

Do not restore an old type, helper, export, or storage shape merely to make a
commit apply. Do not declare a contribution superseded because its patch
conflicts. Text conflict resolution is complete only after invariant mapping is
complete.

## Stable Source And Target References

Prefer this reference tuple:

```text
repository + full commit + repository-relative path + blob id + symbol
```

Line numbers are optional hints and never the sole reference. Before retiring a
worktree, retain the source commit through a branch, tag, remote ref, or accepted
artifact digest. Target refs should identify the integration commit and the
tests that protect each non-obvious invariant.

## Code And Documentation Placement

Development integration provenance does not belong in pure domain objects.

- express behavior through types, policies, and tests;
- add a short code comment only when a non-obvious safety or compatibility
  reason would otherwise be lost;
- reference a stable invariant or reconciliation id from that comment;
- put the full history, alternatives, source commits, and validation evidence
  in the reconciliation artifact;
- use an architecture decision record when public contracts, ownership, or
  trust boundaries change.

Pull-request text is a human projection, not the canonical record. Planning
documents are historical evidence unless the active task explicitly selects
them as current.

## Pull Request Readiness

A pull request that aggregates contributions is not ready while:

- a discovered contribution has no reconciliation record;
- a record is `partially_ported` or `unresolved`;
- a stronger-implementation claim lacks target and validation refs;
- a superseded contribution lacks a replacement ref;
- a rejected contribution lacks an authorized decision ref;
- a related dirty or non-lineage worktree has not been classified;
- target paths or tests named by a record do not exist at the candidate head.

A draft pull request may carry unresolved records when they are visible in the
report and PR body. Readiness requires every accepted invariant to be integrated,
ported, replaced, rejected by authority, or explicitly deferred.

## Refactor And Maintenance

Reconciliation history is append-only. A refactor creates a new record revision
that references the prior record, preserves invariant ids, updates target
symbols and blob refs, and records fresh validation. Do not rewrite the old
record to make it appear that the current shape always existed.

When a target symbol is removed, reviewers should be able to find its invariant
ids, replacement symbols, tests, and original requirement. Repeated missing
mapping defects should become checker fixtures before any readiness rule is
promoted from report-only to a hard gate.

## Related Documents

- [Execution Provenance Governance](../../observation/execution-supervision/execution-provenance-governance.md)
- [Source Control Governance](../shared-worktree-coordination/source-control-governance.md)
- [Worktree Lifecycle Governance](../shared-worktree-coordination/worktree-lifecycle-governance.md)
- [Semantic Contribution Reconciliation Contract](./contract.md)
- [Semantic Contribution Reconciliation Hook](semantic-contribution-integration-governance.md)
