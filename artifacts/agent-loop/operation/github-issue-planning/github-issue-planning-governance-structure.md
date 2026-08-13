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
  hooks/
    github-work-item-hook-set.json
  examples/
    github-shadow-pilot-pre-entry.example.json
  references/
    github-shadow-pilot-protocol.md
  schemas/
    github-shadow-pilot-record.schema.json
  scripts/
    check_shadow_pilot_record.py
    test_check_shadow_pilot_record.py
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
- [Harness PreHook/PostHook Contract](../../../loop-architecture/package/harness-engineering/references/harness-pre-post-hook-contract.md)
- [GitHub Work-Item Hook Set](hooks/github-work-item-hook-set.json)
- [Harness PreHook/PostHook Management](../../../../docs/reference/operations/harness-pre-post-hook-management.md)
- [GitHub Work-Item Shadow Pilot Protocol](references/github-shadow-pilot-protocol.md)
- [Shadow Pilot Pre-Entry Example](examples/github-shadow-pilot-pre-entry.example.json)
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
3. Run the `pre-context-discovery` binding, apply Knowledge Discovery, and
   curate the smallest current source set. Put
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
7. Resolve `pre-provider-reconciliation` before the separately authorized
   provider mutation. Create or update the issue through the provider adapter. Use the managed
   handoff markers for idempotent reclassification and preserve unrelated
   discussion.
8. Run `post-provider-reconciliation` against a fresh read-back and reconcile
   the published issue graph. Only a separate runtime decision may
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

## PreHook And PostHook Operation

The hook set binds timing roles to existing operational protocols. `PreHook`
bindings collect readiness evidence before a named boundary; `PostHook`
bindings validate or reconcile after an attempted effect and may fence a
successor. Both remain report-only and side-effect-free. The manifest declares
the exact trigger, ordering, input/output contract, timeout, failure policy,
idempotency key, pair, owner, and receipt type.

Do not infer runtime installation from the manifest. A provider adapter must be
selected, reviewed, failure-tested, and explicitly promoted before any binding
is mapped into a command hook, middleware callback, CI action, or service
event. Acceptance and external-effect authority remain outside the hook.

## Shadow Pilot Boundary

Phase 40 uses `github-shadow-pilot-record/v1` to keep entry, execution, hook,
state-axis, settlement, measure, and owner-decision evidence reconstructable.
A valid `pre_entry` record may be accepted as evidence while projecting both
`pilotExecutable: false` and `pilotComplete: false`. It contains no Phase 40
hook invocation and does not create a Task.

Open the pilot only after the Phase 30 transition is accepted, the repository
contract is verified on the default branch, independent review is accepted,
resources are settled, and the hook set passes strict validation. Select one
low-risk payload after those checks. Terminal evidence requires the canonical
eight-hook sequence, six side-effect-free failure scenarios, all measures,
independent state-axis/resource settlement, and an owner disposition. Follow
the [shadow pilot protocol](references/github-shadow-pilot-protocol.md).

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

Report observed provider scope, unavailable Fields, invoked hook binding and
receipt refs, created/updated issue ids,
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
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_hook_set.py \
  artifacts/agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json --strict
python3 artifacts/agent-loop/operation/github-issue-planning/scripts/test_check_shadow_pilot_record.py
python3 artifacts/agent-loop/operation/github-issue-planning/scripts/check_shadow_pilot_record.py \
  artifacts/agent-loop/operation/github-issue-planning/examples/github-shadow-pilot-pre-entry.example.json \
  --strict
git diff --check
```
