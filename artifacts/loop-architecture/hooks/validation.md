# Validation Hook

## Purpose

Use this hook after a loop change and before reporting completion.

## Checkpoint

1. Run link checks for changed artifact paths.
2. Run package checks when a context package changed.
3. Run skill checks when a skill changed.
4. Run script smoke tests when scripts changed.
5. For delivery work, record pull request readiness, Woodpecker status
   expectations, branch operation evidence, and post-merge smoke or deployment
   expectations from
   [Branch Operation Governance](../core/branch-operation-governance.md).
6. For role-based execution, record:
   - selected execution surface;
   - required role artifact list;
   - execution matrix status;
   - Orca task or dispatch verification when `orca_orchestration` was used;
   - Codex subagent id and completion summary when `codex_subagent` was used;
   - coordinator execution note when `local_coordinator_only` was used;
   - missing, blocked, declared, or deferred role outputs.
7. Confirm worker or subagent output was materialized into the artifact named by
   the role output contract before using it as completion evidence.
8. Record validation evidence.
9. Record validation limitations when a check cannot run.
10. After candidate delivery binds the validated revision, record an explicit
    acceptance verdict separately from worker or task completion and apply the
    [Phase Acceptance Gate Hook](./phase-acceptance-gate.md).

## Script Support

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py <package-path>
```

For common architecture-only changes:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
```

## Completion Evidence

A useful validation report includes:

- checked path;
- scripts run;
- selected execution surface when role-based execution was used;
- role artifacts and execution matrix;
- provenance verification refs;
- issue count;
- warning count;
- residual risk;
- branch, pull request, Woodpecker status, and post-merge evidence when the
  slice is delivered through Git;
- next cleanup slice when warnings remain.
