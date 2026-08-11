# GitHub Issue Planning Governance Structure

## Purpose

This reusable loop turns a project request, discovered follow-up, or existing
backlog into a classified GitHub work-item handoff that a fresh session can
understand and safely evaluate. It owns the planning boundary before
`issue-worktree-orchestration`; it does not dispatch workers or accept source.

## Artifact Layout

```text
artifacts/agent-loop/operation/github-issue-planning/
  loop.yaml
  github-issue-planning-governance-structure.md
  skill/github-issue-planning-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/issue-planning-protocol.md
```

## Guaranteed Local References

- [GitHub Work Item Governance](../../../loop-architecture/core/github-work-item-governance.md)
- [GitHub Work Item Contract](../../../loop-architecture/package/github-work-item-contract/README.md)
- [Bounded Work Item Template](../../../loop-architecture/package/github-work-item-contract/templates/bounded-work-item.md)
- [GitHub Issue Planning And Handoff](../../../../docs/operations/github-issue-operations.md)
- [Reference Material Boundary](../../../../docs/reference/README.md)
- [Issue Worktree Orchestration](../issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Issue Planning Protocol](skill/github-issue-planning-loop-operation/references/issue-planning-protocol.md)

## Role Separation

| Role                | Owns                                                                               | Must not own                                     |
| ------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------ |
| coordinator         | provider snapshot, duplicate detection, classification synthesis, publish decision | runtime dispatch, source claim, effect approval  |
| context curator     | source selection, reference packet, unknowns, refresh boundary                     | issue priority acceptance or execution scope     |
| plan slicer         | bounded outcome, dependencies, first action, validation and completion draft       | roadmap selection, source mutation, worker start |
| validator           | handoff completeness, relationship, authority, and sensitive-content review        | draft repair or issue mutation                   |
| human/project owner | material priority, scope, external effect, and promotion decisions                 | inferred automated approval                      |

## Operating Flow

1. Snapshot provider facts: open/closed issue, Type, labels, parent/sub-issues,
   dependency text, related PRs, commits, and unavailable fields.
2. Reconcile duplicates, superseded work, merged predecessors, accepted but
   unintegrated contributions, and stale blockers.
3. Curate the smallest source set. Put durable research in
   `docs/reference/**`; leave live or sensitive values in their owning stores.
4. Select one work-item kind, GitHub Type, priority, status, lane, relationship
   graph, outcome, and next bounded action.
5. Build a sanitized execution brief that tells a fresh session what to read,
   what to produce, which environment to select, what not to infer, how to
   validate, and when to stop.
6. Validate the handoff block independently. A roadmap cannot masquerade as a
   current assignment, a blocker cannot be dropped, and a reference cannot
   become acceptance authority.
7. Create or update the issue through the provider adapter. Use the managed
   handoff markers for idempotent reclassification and preserve unrelated
   discussion.
8. Reconcile the published issue graph. Only a separate runtime decision may
   route a `status:ready` item into `issue-worktree-orchestration`.

## Reference And Issue Boundary

A reference packet explains evidence: authoritative sources, revisions,
terminology, facts, unknowns, applicability, and refresh triggers. The issue
explains work: outcome, relationships, classification, next action, scope,
environment, entry/stop gates, validation, completion, and promotion boundary.
Changing observations belong in comments. Mutable execution belongs in Orca.

## Reclassification Rules

- Recompute priority after predecessor integration, new risk, target drift, or
  changed review capacity.
- Use `needs-reconciliation` when a former blocker or base changed; do not jump
  directly to `ready` without refreshing the contract.
- Use `tracking` for epics and roadmaps; their child slice, not the epic, becomes
  the writer assignment.
- Use `in-review` when an exact PR or candidate is the next action; do not create
  a duplicate implementation dispatch.
- Preserve blocked dependent slices while allowing explicitly disjoint
  report-only work described in the issue contract.

## Authority And Sensitive-Content Guardrails

Issue creation, assignment, Type, label, checkbox, parent link, or closure does
not grant worktree, Git, runtime, schema, deployment, provider, or external
authority. Store no raw prompt, hidden reasoning, credential, unredacted tool
output, private data, or replayable decision token. An execution brief is
sanitized project context, not a transcript.

## Reporting Expectations

Report observed provider scope, unavailable fields, created/updated issue ids,
Type and label changes, dependency/relationship changes, reference paths,
duplicate/supersession decisions, validation, next ready item, and remaining
blocked or HITL work.

## Validation

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py \
  artifacts/agent-loop/operation/github-issue-planning
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  artifacts/agent-loop/operation/github-issue-planning
node governance/documentation/github-issue-operations-fitness.mjs
git diff --check
```
