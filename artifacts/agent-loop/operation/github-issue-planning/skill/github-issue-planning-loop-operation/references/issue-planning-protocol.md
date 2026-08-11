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

## Discover And Curate Knowledge

Apply the Knowledge Discovery Hook with the issue outcome as the query. Capture
the catalog digest, select the smallest source-backed current items, record
exclusions and unknowns, and compose `knowledge-context/v1`.

Create or update a knowledge page only when the content is reusable beyond the
issue body: concepts, systems, decision context, procedures, source maps,
inventories, standards comparisons, research conclusions, or dated snapshots.
Use `knowledge-change-set/v1`, independent validation, target ownership, and the
Knowledge Change Publication Hook. In this project, `docs/reference/**` is the
wiki store adapter. Link the smallest item set and exact revisions from the
issue.

## Compose The Handoff

The managed block must answer, without access to the originating chat:

1. What outcome is required?
2. Why is it next, blocked, deferred, or in review?
3. What are its parent, dependencies, blocks, related work, and active PR?
4. Which source-backed knowledge items and exact revisions must be read?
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
