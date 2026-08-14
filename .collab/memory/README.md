# Workspace Memory Publication

`.collab/memory` remains the canonical mutable runtime root. Runtime-owned
assignments, claims, databases, settings, provider locators, callbacks,
terminal handles, retries, prompts, transcripts, and private reasoning stay
local and are ignored by the allowlist in this directory.

## Tracked projection

Only `shared/**` is eligible for Git. It contains portable, sanitized,
reviewable projections intended to move with the repository, such as bounded
handoff summaries, decisions, and reusable workspace observations.

Files under `shared/**`:

- are evidence and context, never runtime, approval, assignment, or recovery
  authority;
- must preserve their source namespace and must not be copied into another
  worktree's active runtime namespace;
- must not contain credentials, replayable grants, raw prompts, transcripts,
  private reasoning, terminal/provider handles, absolute local paths, or
  personal data;
- must pass workspace-memory inventory and repository fitness before commit.

Use the workspace-memory operation contract for discovery, comparison,
publication, selection, recovery, and retirement. Publishing a sanitized
projection does not publish or merge the source runtime state.
