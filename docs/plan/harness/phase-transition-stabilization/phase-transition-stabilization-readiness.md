# Phase Transition Stabilization Readiness

## Selected Plan

The active plan is
[phase-transition-stabilization-roadmap.md](./phase-transition-stabilization-roadmap.md).
Its `phases/` directory is the only executable phase-plan set for this effort.

## Current Selection

Phase 0 reconciled the live environment and selected the clean lifecycle
governance candidate `6d1e13696dafdaac441032cafb2981fb066ada70` as the base.
Phase 1 revision 2 completed at candidate commit
`8429c4318c65297e6fe1a96d6a3907789a940cbf` and tree
`53d6d1e070fd0b266fc4128d83e14925b3484f3a` after independent acceptance.
Phase 2 revision 1 is the only selected phase contract. This statement selects
the contract; it is not canonical mutable runtime state.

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

## Phase 2 Readiness

- The Phase 1 completion record binds the accepted candidate, validation
  decision, snapshot digest, and nonblocking worker projection.
- The publication checkout is clean and the shared-worktree preflight allows
  one coordinator-owned writer.
- Publication remains report-only; no hard-gate promotion is authorized.
- Phase 2 must publish one package entry point, registry routing, deterministic
  plan/operation checks, and central harness fitness coverage before review.

## Stop Conditions

Stop Phase 1 and record `blocked_external` or `replan_required` when:

- the selected base or governing contract changes;
- another writer claims an exact Phase 1 path or semantic contract;
- validation cannot bind to an exact candidate commit and tree;
- the same rejected fingerprint occurs twice;
- total phase rejection or failure reaches three;
- read-only operation mutates live state.

An unchanged stop-condition digest does not authorize another Task.
