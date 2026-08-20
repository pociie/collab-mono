# Phase 40: Validation And Handoff

Entry: focused package tests pass. Owns remediation inside the artifact-only
scope, final validation evidence, and one reviewable local commit.

Complete when applicable loop/registry/link/format checks, `git diff --check`,
and `npm run fitness` have run; failures are fixed in scope or reported exactly;
and the commit contains no path outside `artifacts/**` or under
`artifacts/knowledge/**`.

The root governance entrypoint does not delegate these package-specific loop
checks, so run them explicitly before `npm run fitness`:

```sh
NODE_PATH=<existing-node-modules> node --test \
  artifacts/agent-loop/operation/workflow-pattern-execution/scripts/test_workflow_pattern_execution_v2.cjs \
  artifacts/agent-loop/operation/workflow-pattern-execution/scripts/test_check_workflow_pattern_execution_record.cjs \
  artifacts/loop-architecture/package/workflow-pattern-registry-contract/scripts/test_workflow_pattern_registries.cjs \
  artifacts/loop-architecture/package/dynamic-loop-composition-contract/scripts/test_check_dynamic_loop_blueprint.cjs \
  artifacts/loop-architecture/package/documentation-surface-contract/scripts/test_documentation_surface_catalog.cjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
python3 artifacts/loop-architecture/scripts/check_loop_registry.py --strict
```

No retry may alter external provider, remote, PR, worktree, or Orca state.
Rollback is a new local revert by the integration owner; this worker does not
claim review acceptance or integration. Successor: coordinator review.
