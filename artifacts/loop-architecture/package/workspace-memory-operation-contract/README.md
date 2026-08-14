# Workspace Memory Operation Contract

## Purpose

This package defines a provider-neutral, report-only manifest and a local Git
worktree adapter for observing and preserving `.collab/memory` across several
worktrees without importing peer state into the active runtime root.

The record kind is `workspace-memory-manifest/v1`. The JSON manifest is the
canonical evidence ledger for one inventory/capture attempt; Markdown summaries
are generated views.

## Layout

```text
workspace-memory-operation-contract/
  README.md
  schemas/workspace-memory-manifest.schema.json
  examples/workspace-memory-manifest.example.json
  scripts/check_workspace_memory_manifest.py
  scripts/collect_workspace_memory.py
  scripts/test_workspace_memory_operation.py
```

## Boundaries

The contract:

- inventories only canonical `<worktree>/.collab/memory` roots;
- records source worktree identity, exact Git HEAD/branch observation, relative
  paths, SHA-256 digests, sizes, stability, and sensitivity finding codes;
- classifies same-relative-path variants as unique, duplicate digest, or
  divergent digest;
- optionally preserves bytes under a new task-local ignored
  `.collab/archive/worktree-memory/<capture-id>/sources/<source-id>/memory/`
  namespace;
- rejects overwrite, path traversal, source symlinks, active-root
  destinations, and restricted secret candidates;
- emits no matched secret value, raw transcript, private reasoning, or file
  content in the manifest.
- permits repository publication only as a separately reviewed, sanitized,
  source-namespaced projection under `.collab/memory/shared/**`.

It does not read or mutate `session.db` through a runtime API, change a
projection, select a session, import an archive, resume work, transfer
ownership, mutate Git/Orca state, clean a worktree, publish a branch, or decide
completion. The collector does not create the tracked shared projection; that
is an explicit publication effect validated by repository fitness.

## Manifest Roles

- `metadata_only`: observe and classify; no archive bytes are created.
- `materialize`: copy an accepted safe set into a new namespaced local archive
  and record before/copy/after digests.

`materialize` is still non-authoritative. A copied file is preservation
evidence, not a recovery anchor or runtime fact.

## Check

```sh
python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/check_workspace_memory_manifest.py \
  artifacts/loop-architecture/package/workspace-memory-operation-contract/examples/workspace-memory-manifest.example.json

python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/test_workspace_memory_operation.py
```

## Collect Current Worktrees

Metadata-only inventory:

```sh
python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/collect_workspace_memory.py \
  --repo-root . \
  --capture-id <capture-id> \
  --output <local-manifest.json>
```

Local ignored preservation:

```sh
python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/collect_workspace_memory.py \
  --repo-root . \
  --capture-id <capture-id> \
  --materialize
```

Materialization fails before creating the capture when a restricted candidate
is present. Broad markers remain review findings and do not expose their
matched values. The default archive root is fixed under the selected repository
root; callers cannot redirect it into another source root.

## References

- [Workspace Memory Operation Governance](../../core/workspace-memory-operation-governance.md)
- [Workspace Memory Operation Hook](../../hooks/workspace-memory-operation.md)
- [Runtime Work Session Governance](../../core/runtime-work-session-governance.md)
- [Worktree Lifecycle Governance](../../core/worktree-lifecycle-governance.md)
- [Work History, Checkpoint, And Recovery Contract](../work-history-checkpoint-recovery-contract.md)
