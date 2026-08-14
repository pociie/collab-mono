# Phase 4: Validation And Settlement

## Entry Gate

The candidate tree contains no tracked legacy root and focused validations
pass.

## Owned Scope

- Validation evidence and final worktree settlement only

## Completion Contract

- Package-scoped tests and typechecks pass.
- `npm run typecheck`, `npm run fitness`, and format checks pass or every
  unrelated baseline failure is recorded.
- Validation commands do not recreate the deleted roots.
- The child contribution is preserved for task-root integration.

## Retry And Replan

One bounded correction follows a changed failure fingerprint. Repeated
unchanged failures stop equivalent retries and require replanning.

## Rollback

Revert the candidate contribution; do not restore generated history as active
runtime state.
