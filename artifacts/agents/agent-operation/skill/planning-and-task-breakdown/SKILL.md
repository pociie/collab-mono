---
name: planning-and-task-breakdown
description: Use when a loop request, spec, or repository change is too broad to execute directly and needs ordered slices, dependencies, acceptance criteria, checkpoints, or parallelization boundaries.
---

# Planning And Task Breakdown

Use this skill to turn broad work into small, verifiable loop slices.

## Core Rules

- Plan from source evidence before editing files.
- Prefer behavior-preserving vertical slices over broad horizontal rewrites.
- Make every slice testable with explicit acceptance criteria.
- Identify dependencies before proposing parallel work.
- Keep public contract changes separate from structural cleanup.
- Put active task status in a plan or report, not in reusable skill files.

## Workflow

1. Read the active request, relevant plans, source boundaries, and tests.
2. Identify the dependency graph between files, packages, exports, runtime
   entrypoints, and validation commands.
3. Split work into slices that leave the repository in a coherent state.
4. For each slice, record purpose, acceptance criteria, likely touched files,
   dependencies, validation, and stop conditions.
5. Add checkpoints after risky or cross-boundary slices.
6. Mark parallelizable work only when fan-in criteria are clear.

## Slice Template

```markdown
## Slice: <short name>

Purpose:

Acceptance Criteria:

Dependencies:

Likely Files:

Validation:

Stop Conditions:
```

## Detailed References

- Use [references/plan-writing-protocol.md](references/plan-writing-protocol.md) when a broad request needs a durable plan document with inventory, ownership mapping, acceptance criteria, validation, and stop conditions.

## Migration Record

This skill was converted from the former `planning-and-task-breakdown` agent
bundle. Use [references/legacy-source.md](references/legacy-source.md) when
migration rationale is needed.

## Reporting

Report:

- selected slice order;
- dependency assumptions;
- validation checkpoints;
- parallel work candidates;
- open questions or blockers;
- deferred work.
