# Slice Execution Hook

## Purpose

Use this hook before making a loop change.
It keeps execution scoped and prevents broad redesign from being mixed with validation, document cleanup, and skill work.

## Checkpoint

1. State the selected slice.
2. Name the evidence that supports it.
3. Confirm the slice changes one kind of thing:
   - one decision;
   - one document role;
   - one validation rule;
   - one package structure issue;
   - one skill improvement;
   - one script or hook behavior.
4. Identify the validation command or report limitation.
5. When the slice will be delivered through Git, confirm the current branch
   still owns one bounded slice from
   [Branch Operation Governance](../core/branch-operation-governance.md).
6. Stop if the slice requires a model or boundary change not covered by current documents.

## Guardrails

- Do not combine package restructure, skill redesign, and behavior changes in one slice.
- Do not add current task status to a loop package.
- Do not make scripts decide architecture direction.
- Do not promote report-only checks to hard gates during ordinary execution.
- Do not broaden a branch with unrelated cleanup just because the worktree is
  already available.
