# Phase 3 — Rollback Planning

## Outcome

Produce a read-only, reviewable recovery plan from a selected checkpoint and
current workspace/session state. The phase performs no file, Git, schema, or
external mutation.

## Required Capabilities

- list and inspect checkpoints;
- compare canonical event position and projection cursor;
- calculate owned-resource drift and current unowned drift;
- classify Git/source state through an outbound read port;
- list external effects and available compensators;
- select `resume`, `restore_owned_paths`, or `fork_from_checkpoint`;
- emit required approval, hard stops, ordered operations, invalidated
  validations, and safety-checkpoint requirements.

## Acceptance Scenarios

- unchanged checkpoint selects resume;
- modified owned text, binary, new, and deleted resources produce bounded
  restore operations;
- unrelated dirty paths are preserved and excluded;
- unowned overlapping drift blocks restore but may permit fork;
- irreversible uncompensated external effects block rollback;
- corrupt/missing artifacts or stale projection state block planning;
- repeated identical request returns the same plan identity or receipt.

## Validation

Run focused policy/use-case tests, adapter contract tests using disposable
workspaces, Agent Runtime typecheck/tests, and loop contract checks.

## Rollback And Stop

This phase is read-only. Disable its composition binding if it misclassifies
ownership or effects. Stop before invoking any mutation adapter.
