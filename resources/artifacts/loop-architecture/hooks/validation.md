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
6. Record validation evidence.
7. Record validation limitations when a check cannot run.

## Script Support

```sh
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py <package-path>
```

For common architecture-only changes:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts/loop-architecture
```

## Completion Evidence

A useful validation report includes:

- checked path;
- scripts run;
- issue count;
- warning count;
- residual risk;
- branch, pull request, Woodpecker status, and post-merge evidence when the
  slice is delivered through Git;
- next cleanup slice when warnings remain.
