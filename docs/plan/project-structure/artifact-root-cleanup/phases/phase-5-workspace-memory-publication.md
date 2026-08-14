# Phase 5: Workspace Memory Publication

## Objective

Make sanitized workspace-memory projections eligible for Git without exposing
the active runtime state that shares the `.collab/memory` root.

## Inputs

- Workspace Memory Operation Governance and hook
- Metadata-only workspace-memory inventory
- Existing `.collab` runtime publication policy

## Work

1. Replace the root-wide memory ignore with a nested private-by-default
   allowlist.
2. Reserve `.collab/memory/shared/**` for reviewed, portable,
   source-namespaced projections.
3. Document the non-authority and privacy boundary.
4. Add fitness checks for file shape, size, credentials, absolute paths,
   runtime handles, transcripts, and private reasoning.

## Completion Criteria

- Active runtime memory remains ignored.
- `memory/shared/**` is visible to Git.
- Unsafe shared projections fail strict governance fitness.
- Workspace-memory contract tests and repository fitness pass.
