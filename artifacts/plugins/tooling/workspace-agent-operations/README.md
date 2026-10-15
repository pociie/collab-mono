# Workspace Agent Operations Plugin

This independently versioned Artifact Plugin owns the reusable Orca and Codex
external-surface profiles used for workspace observation, managed worktree or
terminal operations, agent sessions, and orchestration. It does not own work
assignment, Git settlement, acceptance, phase advancement, or provider runtime
state.

Provider placement is not source-write admission. Conflict-free source writers
may share one verified worktree only through native atomic scoped claims, while
Git/shared-resource effects remain serialized by their own owners.

The general `operate-workspace-agent-tools` Skill performs capability
discovery. The conditional `orca-orchestration-execution` Skill contains the
provider-specific procedure for materializing an already admitted finite DAG;
it cannot choose the execution mode or grant orchestration authority.

Use `plugin.md` for cheap discovery, `artifact-plugin.json` for capability
closure, the package Skill for progressive instructions, and
`plugin-use-rubric.json` for non-compensatory use and improvement judgment.
Provider output belongs to the active `.collab/memory/**` namespace; sanitized
immutable evidence may be published by the work-loop owner under
`.collab/artifacts/**`. There is no Plugin-local `generated/` space.

Validate with:

```sh
node artifacts/plugins/tooling/workspace-agent-operations/scripts/check-artifact-plugin.cjs
node artifacts/plugins/tooling/workspace-agent-operations/scripts/test-check-artifact-plugin.cjs
```
