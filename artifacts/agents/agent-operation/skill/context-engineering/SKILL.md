---
name: context-engineering
description: Use when a loop run needs to curate source evidence, reduce noisy context, recover from degraded agent output, switch task boundaries, or prepare a reusable context packet before planning or execution.
---

# Context Engineering

Use this skill to feed a loop the right evidence at the right time.

## Core Rules

- Start from the active request, current worktree state, and the selected loop
  package.
- Separate guaranteed local references from discovered source evidence.
- Load only the source files, tests, plans, logs, and artifacts needed for the
  current slice.
- Treat generated files, runtime evidence, and legacy artifacts as source
  evidence unless a loop package guarantees them.
- Surface conflicts between docs, source, and user request instead of silently
  choosing one.
- Summarize context when a loop changes boundary or resumes after compaction.

## Workflow

1. Identify the current loop or workflow boundary.
2. Read the package governance document and relevant common loop architecture.
3. List guaranteed references available inside the package.
4. Discover source evidence from the active request and repository state.
5. Exclude unrelated files, stale run output, and hidden conversation-only
   assumptions.
6. Produce a compact context-selection report before planning or execution.

## Context Layers

- Persistent rules: project rules, package governance, common loop architecture.
- Workstream references: plans, architecture notes, local skill references.
- Source evidence: files, tests, exports, imports, runtime artifacts, validation
  logs.
- Iteration evidence: latest error output, validation results, review findings.
- Resume material: concise summary of completed work, current boundary, next
  slice, and blockers.

## Detailed References

- Use [references/collaboration-communication-protocol.md](references/collaboration-communication-protocol.md) when deciding whether to proceed autonomously, ask the user, or surface ambiguity before planning or execution.

## Migration Record

This skill was converted from the former `context-engineering` agent bundle.
Use [references/legacy-source.md](references/legacy-source.md) when migration
rationale is needed.

## Reporting

Report:

- context boundary;
- guaranteed references loaded;
- discovered source evidence inspected;
- evidence intentionally excluded;
- conflicts or ambiguity;
- next skill or role selected.
