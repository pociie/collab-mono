# Source Collaboration Plugin

This package owns the reusable external-surface profiles and rubrics for Git
and GitHub source collaboration. It distinguishes local repository/worktree
state from hosted issue, pull-request, review, check, and branch-policy state.
It also classifies read-only, scoped source/generated writes, Git index/ref
writes, workspace-global mutations, and external effects so same-worktree
co-location is not mistaken for either permission or conflict.

The package exposes one routing Skill and reference-only Tool capabilities.
Exact binding and effects remain owned by execution preparation; integration,
acceptance, and settlement remain owned by the active workflow and repository
governance. Runtime output never belongs in a Plugin-local `generated/` tree.

```sh
node artifacts/plugins/tooling/source-collaboration/scripts/check-artifact-plugin.cjs
node artifacts/plugins/tooling/source-collaboration/scripts/test-check-artifact-plugin.cjs
```
