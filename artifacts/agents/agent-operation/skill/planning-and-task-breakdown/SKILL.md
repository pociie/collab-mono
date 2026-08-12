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
- Inventory components before naming lanes; do not infer topology from role names.
- Bound parallel waves by review and integration capacity as well as worker count.
- Keep public contract changes separate from structural cleanup.
- Put active task status in a plan or report, not in reusable skill files.

## Workflow

1. Read the active request, relevant plans, source boundaries, and tests.
2. Inventory every in-scope component from the boundary map and active phase.
   Record its owner, source paths, semantic domains, mutable resources, output
   contract, shared-contract refs, context estimate, and validation boundary.
3. Freeze shared-contract decisions before component writer dispatch.
4. Build dependency and conflict graphs. Only writer/writer overlap on paths,
   semantic domains, or mutable resources creates a conflict edge; temporal
   review order is an explicit dependency.
5. Set worker, writer, review, integration, worktree, context, lane-count,
   revision, and escalation budgets. Schedule bounded waves instead of opening
   one worker per component without a cap.
6. Split work into slices that leave the repository in a coherent state.
7. For each slice, record purpose, acceptance criteria, likely touched files,
   dependencies, validation, context capsule, placement, and stop conditions.
8. Add checkpoints after risky or cross-boundary slices.
9. Mark parallelizable work only when completion capability and fan-in criteria
   are proven. Every component lane feeds one independent validator, then one
   synthesis/integration owner.

## Slice Template

```markdown
## Slice: <short name>

Purpose:

Acceptance Criteria:

Dependencies:

Likely Files:

Validation:

Stop Conditions:

Context Capsule:

Worktree Placement And Reason:

Budget Consumption:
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
- component coverage, conflict edges, capacities and scheduled waves;
- completion-capability and worktree-placement receipts;
- open questions or blockers;
- deferred work.
