# Issue Planning Protocol

## Resolve Lifecycle Hooks

Load the report-only GitHub work-item hook set and bind each invocation to the
exact manifest revision. Run a matching `PreHook` before its declared boundary
and a matching `PostHook` only after the attempted effect it observes. Preserve
explicit ordering, failure policy, timeout, idempotency keys, authority, and a
`harness-hook-receipt/v1`. Missing required evidence holds the boundary; it is
not implicit success.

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

Resolve `pre-context-discovery`, then apply the Knowledge Discovery Hook with
the issue outcome as the query. Capture
the catalog digest, select the smallest source-backed current items, record
exclusions and unknowns, and compose `knowledge-context/v1`.

Create or update a knowledge page only when the content is reusable beyond the
issue body: concepts, systems, decision context, procedures, source maps,
inventories, standards comparisons, research conclusions, or dated snapshots.
Use `knowledge-change-set/v1`, independent validation, target ownership, and the
Knowledge Change Publication Hook and record `post-knowledge-publication`
after the accepted publication result. In this project, `docs/reference/**` is the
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

Apply exactly one category label (`Feature`, `Task`, `Docs`, or `Bug`) and the
matching GitHub Type for issues. Populate typed Project Fields for `Status`,
`Priority`, `Work Item`, `Lane`, `Contribution State`, `Authority State`,
`Promotion Boundary`, `Plan / Phase Ref`, `Last Reconciled`, and `Disposition`
when applicable. Labels must not encode these structured axes.

## Publish And Verify

Use `<!-- collab-handoff:start -->` and `<!-- collab-handoff:end -->` so the
block can be replaced without erasing user discussion. Apply provider fields,
re-read the issue, verify labels/Type/body/relationships, and record any API or
permission limitation. Resolve `pre-provider-reconciliation` before the
separately authorized write and `post-provider-reconciliation` after a fresh
read-back. Provider mutation never starts an Orca Task. Neither hook performs
the write or grants its authority.

## Route

- `Needs refinement` returns to this loop.
- `Needs reconciliation` refreshes source, base, or dependency evidence.
- `Blocked` waits for a named condition and only independent permitted work may
  continue.
- `Ready` may be considered by issue-worktree orchestration after settlement.
- `In review` routes to candidate/PR review and delivery settlement.
- `Promotion Boundary: Tracking` selects and reconciles children; it is not a
  writer assignment.

## Shadow Pilot Route

Use the loop-level GitHub Work-Item Shadow Pilot Protocol when the selected
plan evaluates one issue-to-effect trace. Before predecessor integration,
publish only a `pre_entry` record with the immutable blocker fingerprint, no
payload selection, and no Phase 40 hook invocations. After an accepted
predecessor transition and default-branch verification, select one low-risk
meaningful payload, require `execute_now`, and preserve the canonical hook
sequence, failure fixtures, measures, state-axis settlement, and owner
disposition. Checker acceptance is evidence validation, not runtime or merge
authority.
