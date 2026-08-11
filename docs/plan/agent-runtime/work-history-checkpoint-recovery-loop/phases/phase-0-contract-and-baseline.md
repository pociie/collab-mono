# Phase 0 — Contract And Baseline

## Outcome

Freeze one reusable work-history/checkpoint/recovery contract and connect it to
the existing loop architecture without changing runtime or schema behavior.

## Owned Paths

- `artifacts/loop-architecture/package/work-history-checkpoint-recovery-contract.md`
- `artifacts/loop-architecture/package/work-history-checkpoint-recovery-catalog.json`
- `artifacts/loop-architecture/hooks/checkpoint-recovery.md`
- bounded loop README, hook index, artifact registry, and checker changes
- this roadmap and its phase plans

## Required Decisions

- SQLite remains canonical and projections remain replaceable.
- Runtime checkpoint and Git commit remain separate.
- Rollback is append-only compensation; fork is the default preservation mode.
- Detailed tracking records observable facts and bounded rationale, never
  private reasoning, secrets, or raw unbounded tool output.
- The existing memory-ledger-v4 contract remains authoritative for migration.

## Validation

```sh
python3 artifacts/loop-architecture/scripts/check_work_history_contract.py
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
```

## Rollback And Stop

This phase is documentation and report-only tooling. Remove only its new files
and bounded index/checker entries after reviewing the exact diff. Stop if the
contract requires task-specific names or contradicts the v4 design.

## Successor

Phase 1 may start after the common contract checks pass and its write set does
not overlap current dirty runtime-context implementation.
