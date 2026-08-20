# Phase 40: Validation And Handoff

Entry: focused package tests pass. Owns remediation inside the artifact-only
scope, final validation evidence, and one reviewable local commit.

Complete when applicable loop/registry/link/format checks, `git diff --check`,
and `npm run fitness` have run; failures are fixed in scope or reported exactly;
and the commit contains no path outside `artifacts/**` or under
`artifacts/knowledge/**`.

No retry may alter external provider, remote, PR, worktree, or Orca state.
Rollback is a new local revert by the integration owner; this worker does not
claim review acceptance or integration. Successor: coordinator review.
