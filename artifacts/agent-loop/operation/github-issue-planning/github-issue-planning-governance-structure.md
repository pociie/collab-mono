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
- [Knowledge Governance](../../../loop-architecture/core/knowledge-governance.md)
- [Knowledge Context Contract](../../../loop-architecture/package/knowledge-context-contract/README.md)
- [Bounded Work Item Template](../../../loop-architecture/package/github-work-item-contract/templates/bounded-work-item.md)
- [GitHub Issue Planning And Handoff](../../../../docs/operations/github-issue-operations.md)
- [Reference Material Boundary](../../../../docs/reference/README.md)
- [Issue Worktree Orchestration](../issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Issue Planning Protocol](skill/github-issue-planning-loop-operation/references/issue-planning-protocol.md)

## Role Separation

| Role                | Owns                                                                               | Must not own                                               |
| ------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| coordinator         | provider snapshot, duplicate detection, classification synthesis, publish decision | runtime dispatch, source claim, effect approval            |
| context curator     | knowledge query, source selection, context packet, wiki change set, unknowns       | issue priority acceptance, publication, or execution scope |
| plan slicer         | bounded outcome, dependencies, first action, validation and completion draft       | roadmap selection, source mutation, worker start           |
| validator           | handoff completeness, relationship, authority, and sensitive-content review        | draft repair or issue mutation                             |
| human/project owner | material priority, scope, external effect, and promotion decisions                 | inferred automated approval                                |

## Operating Flow

1. Snapshot provider facts: open/closed issue, Type, labels, parent/sub-issues,
   dependency text, related PRs, commits, and unavailable fields.
2. Reconcile duplicates, superseded work, merged predecessors, accepted but
   unintegrated contributions, and stale blockers.
3. Apply Knowledge Discovery and curate the smallest current source set. Put
   reusable project prose in the `docs/reference/**` wiki through a validated
   change set; leave live or sensitive values in their owning stores.
4. Select one category label and matching GitHub Type, populate typed Project
   Fields for priority, status, work-item role, lane, contribution, authority,
   promotion, plan binding, and reconciliation, then create the native
   relationship graph, outcome, and next bounded action.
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
   route an item whose `Status` Field is `Ready` into
   `issue-worktree-orchestration`.

## Knowledge And Issue Boundary

A knowledge context packet explains evidence: authoritative sources, revisions,
claims, relationships, unknowns, applicability, freshness, and exclusions. A
wiki page preserves reusable project prose; it is one store projection, not the
provider-neutral contract. The issue explains work: outcome, relationships,
classification, next action, scope, environment, entry/stop gates, validation,
completion, and promotion boundary. Changing observations belong in comments.
Mutable execution belongs in Orca.

## Reclassification Rules

- Recompute priority after predecessor integration, new risk, target drift, or
  changed review capacity.
- Set `Status` to `Needs reconciliation` when a former blocker or base changed;
  do not jump directly to `Ready` without refreshing the contract.
- Use `Work Item: Epic` with `Promotion Boundary: Tracking` for roadmaps; their
  child slice, not the epic, becomes the writer assignment.
- Set `Status` to `In review` when an exact PR or candidate is the next action;
  do not create a duplicate implementation dispatch.
- Preserve blocked dependent slices while allowing explicitly disjoint
  report-only work described in the issue contract.

## Authority And Sensitive-Content Guardrails

Issue creation, assignment, Type, label, checkbox, parent link, or closure does
not grant worktree, Git, runtime, schema, deployment, provider, or external
authority. Store no raw prompt, hidden reasoning, credential, unredacted tool
output, private data, or replayable decision token. An execution brief is
sanitized project context, not a transcript.

## Reporting Expectations

Report observed provider scope, unavailable Fields, created/updated issue ids,
Type, category label, and Field changes, dependency/relationship changes, reference paths,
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
