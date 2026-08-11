# Issue Planning Protocol

## Capture

Capture one time-bounded provider snapshot with repository, observed time, open
issues, Types, labels, parent/sub-issues, body relationships, linked PRs,
accepted commits, and unavailable provider fields. Keep project fields
unavailable when permissions do not permit reading them; never infer values.

## Reconcile Before Creation

For each requested outcome, search for:

- the same outcome under a different title;
- a parent, delivery, slice, or decision issue that already owns it;
- a PR or accepted contribution that changes the next action to review or
  integration;
- a merged predecessor that changes `blocked` to `needs-reconciliation`;
- a superseded plan, stale base, repeated rejected fingerprint, or unchanged
  external blocker.

Prefer updating, linking, splitting, or superseding over creating a duplicate.

## Curate Reference Material

Create a reference packet only for durable context that would otherwise make
the issue unreadable: source maps, inventories, standards comparisons,
research conclusions, and unknowns. Record source revision, observed date,
applicability, non-authority, and refresh trigger. Link the smallest packet set
from the issue.

## Compose The Handoff

The managed block must answer, without access to the originating chat:

1. What outcome is required?
2. Why is it next, blocked, deferred, or in review?
3. What are its parent, dependencies, blocks, related work, and active PR?
4. Which sources and reference packets must be read?
5. What is the first bounded action?
6. Which task-root/worktree/environment rule applies?
7. What may be written and which semantic domains conflict?
8. Which validation and independent evidence prove completion?
9. What stops or escalates the work?
10. What remains unauthorized after completion?

Use a sanitized execution brief, not a transcript. Preserve explicit unknowns.

## Classify

Apply one GitHub Type, one priority, one status, one work-item kind, and one
parallel lane when applicable. Type describes the nature of work; priority
describes ordering; status describes handoff readiness; kind describes graph
role; lane describes possible independent capacity.

## Publish And Verify

Use `<!-- collab-handoff:start -->` and `<!-- collab-handoff:end -->` so the
block can be replaced without erasing user discussion. Apply provider fields,
re-read the issue, verify labels/Type/body/relationships, and record any API or
permission limitation. Provider mutation never starts an Orca Task.

## Route

- `needs-refinement` returns to this loop.
- `needs-reconciliation` refreshes source, base, or dependency evidence.
- `blocked` waits for a named condition and only independent permitted work may
  continue.
- `ready` may be considered by issue-worktree orchestration after settlement.
- `in-review` routes to candidate/PR review and delivery settlement.
- `tracking` selects and reconciles children; it is not a writer assignment.
