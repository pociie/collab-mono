# Workspace Agent Capability Profile

This is the canonical reusable profile for Orca and Codex external surfaces in
this repository. Observed versions are compatibility evidence, not minimum or
permanent requirements: Orca `1.4.197` and Codex CLI `0.153.2` were observed on
2026-09-04. Recheck current help and capability state before drift-sensitive
operations.

## observe-workspace-agent-runtime

Use read-only status, current-worktree, task, terminal, session, version, and
help observations. Bind identities from returned evidence. Do not expose
provider runtime ids or absolute machine paths in reusable source. Observation
does not grant a later mutation.

## control-managed-workspace

Use the Orca-managed workspace/worktree surface for resources under Orca
control. Resolve the exact target, run the repository settlement preflight,
and define recovery before create/update/remove actions. Orca lineage does not
prove a Git base, remote, pull-request target, ownership, or settlement.
Creating or selecting a worktree also does not grant a global writer lease.
The native coordination loop may admit multiple disjoint scoped claims in one
verified worktree; provider-global and Git shared-state mutations remain with
their named serial owner.

## operate-agent-session

Use Codex or an Orca-hosted agent/terminal only after binding the target and
instruction boundary. Starting, sending, interrupting, or stopping can mutate
local or external state. Session completion is evidence, not acceptance.

## coordinate-agent-work

Use dispatch, message, wait, supervision, and reconciliation for an explicitly
admitted coordination shape. Preserve assignment, execution, provider,
repository, worktree, and acceptance state as separate axes. Worker completion
must be reconciled by the integration or work owner. Place source-writing Tasks
from their native path/domain/resource/output conflict graph, not from chat,
terminal, or physical-worktree count alone.

## Shared safeguards

- Prefer provider-specific managed commands for provider-managed state.
- Prefer read-only inspection before mutation.
- Never derive permission from discoverability or provider readiness.
- Keep prompts, transcripts, credentials, runtime handles, and current IDs out
  of Plugin source and low-cardinality metrics.
- On ambiguity, drift, or failed postcondition, stop and retain bounded runtime
  evidence for owner review.
