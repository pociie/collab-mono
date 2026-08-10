# Phase Transition Stabilization Readiness

## Selected Plan

The active plan is
[phase-transition-stabilization-roadmap.md](./phase-transition-stabilization-roadmap.md).
Its `phases/` directory is the only executable phase-plan set for this effort.

## Current Selection

Phase 0 reconciled the live environment and selected the clean lifecycle
governance candidate `6d1e13696dafdaac441032cafb2981fb066ada70` as the base.
Phase 1 revision 2 is the only selected phase contract. Revision 2 supersedes
the unaccepted revision 1 candidate after shadow evidence proved that raw
retained-worker totals can contain disconnected terminals, external terminals,
and inactive cleanup metadata. This statement selects the contract; it is not
canonical mutable runtime state.

## Phase 1 Readiness

- The implementation checkout is isolated from the dirty parent.
- The semantic conflict domain is `governance:phase-transition`.
- Worktree lifecycle settlement is consumed as a predecessor.
- Parent session-execution-supervision work is excluded.
- Existing `harness-phase-contract` is extended instead of duplicated.
- The package remains report-only and non-mutating.
- Shared registry and central fitness publication are deferred to Phase 2.
- Current-phase attempts require exact Task, phase id, revision, and fingerprint
  bindings.
- Worker settlement is projected per resource; raw Run totals are evidence only.

## Stop Conditions

Stop Phase 1 and record `blocked_external` or `replan_required` when:

- the selected base or governing contract changes;
- another writer claims an exact Phase 1 path or semantic contract;
- validation cannot bind to an exact candidate commit and tree;
- the same rejected fingerprint occurs twice;
- total phase rejection or failure reaches three;
- read-only operation mutates live state.

An unchanged stop-condition digest does not authorize another Task.
