# Workspace Memory Operation Hook

## Purpose

Use this hook before discovering, comparing, collecting, archiving, selecting,
resuming from, publishing, or retiring `.collab/memory` evidence across
worktrees. It applies Workspace Memory Operation Governance and never mutates
the active runtime root.

## Inspect

1. Freeze the task-root worktree, actual Git repository/HEAD/branch, accepted
   base/target, and requested operation.
2. Run Worktree Settlement when reuse, recovery, integration, abandonment, or
   retirement is in scope.
3. Enumerate Git worktrees and optional Orca/runtime observations without
   treating provider status as authority.
4. Identify each canonical active `.collab/memory` root; do not search archives
   or alternate roots as runtime sources.
5. Inventory safe relative paths, sizes, digests, stability, and sensitivity
   finding codes without emitting values.
6. Classify unique, duplicate-digest, and divergent-digest paths.
7. Stop if ownership, destination, provenance, privacy, or recovery authority
   is unresolved for the requested effect.

## Preserve

1. Run metadata-only mode first and validate the manifest.
2. Require a new ignored destination under the task root's
   `.collab/archive/worktree-memory/`.
3. Preserve each source under its own namespace; never flatten or overwrite.
4. Reject traversal, symlinks, active-root destinations, existing captures,
   and restricted secret candidates.
5. Hash before/copy/after, record volatility, and write one manifest receipt.
6. Do not import, activate, delete, clean, switch, merge, or retire as a side
   effect.

## Select, Recover, Or Publish

- Selection identifies one explicit source/session/anchor and remains a
  decision, not a collector heuristic.
- Recovery routes through Checkpoint Recovery or Session Handoff/Resume and
  rechecks ownership, claims, HEAD, dirty state, effects, and validation.
- Knowledge publication extracts sanitized claims through Knowledge Change
  Publication; an archive is never copied into tracked knowledge.
- Repository-local publication writes only a new source-namespaced,
  sanitized projection under `.collab/memory/shared/**`, then runs repository
  fitness. It never copies live bytes wholesale or changes active runtime
  state.

## Report

Record capture id and mode; task root; source count; file and byte counts;
collision classes; sensitivity codes; stable/volatile/failed receipts;
selected or unselected status; authority and limitations; archive location
class; validation; retention state; and exact next action.

The report must not contain secret values, raw transcripts, private reasoning,
full environment dumps, or unneeded absolute operator paths.
