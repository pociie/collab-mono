# Phase 0: Local History Calibration

## Purpose

Build a bounded, privacy-safe evidence base for deciding whether actual local
engineering work can be described by the six execution modes. This phase is
read-only and supplies evidence to Phase 1; it does not infer mode from a
branch name alone.

## Inputs

- `artifacts/loop-architecture/package/ai-execution-mode-catalog.json`;
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md`;
- the pure-domain operating-shape and reassessment policies in Agent Runtime;
- Orca Run, Task, Dispatch, worker, worktree, terminal, and comment metadata;
- Git refs, commits, worktree topology, status, and merge-base evidence;
- Codex `session_meta` records limited to whitelisted aggregate fields;
- installed `orca`, `codex`, and `git` version/help observations.

## Method

1. Freeze the target Git revision and confirm the integration checkout is not
   used as a concurrent writer.
2. Inspect Orca and Git metadata using exact repository/worktree selectors.
3. Read only the first `session_meta` record from each Codex JSONL file and
   aggregate non-sensitive fields such as date, sanitized cwd, branch, CLI
   version, and source class.
4. Do not read or persist prompt, response, private-reasoning, credential,
   terminal-handle, or raw transcript content.
5. Classify a sample only when the evidence establishes the mode's structural
   predicates. Record ambiguous or mixed cases as candidates or promotions.
6. Separate pattern selection, activation, completion, acceptance, and
   convergence.

## Output Contract

Phase 1 receives:

- counts and dated observations with no absolute local paths or mutable
  handles;
- representative mode candidates and the evidence that supports them;
- counterexamples where labels, commits, worker completion, or worktree state
  are insufficient;
- gaps between the common catalog, current runtime compatibility profiles,
  tool capabilities, and lifecycle settlement behavior.

The durable human projection is published by Phase 1 in
`docs/reference/operations/ai-execution-mode-operation.md`.

## Stop Conditions

Stop or narrow the phase when classification would require raw transcript
bodies, private reasoning, credentials, replayable authority, unknown worktree
ownership, or an unverified Git target. Missing evidence remains unknown; it is
not converted into a mode assignment.
