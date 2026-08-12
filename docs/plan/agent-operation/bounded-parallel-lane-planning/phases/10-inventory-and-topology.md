# Phase 1: Inventory And Topology

## Outcome

Produce a bounded evidence packet that maps the requested objective to
components, shared contracts, mutable resources, semantic conflict domains,
candidate lanes, and observed Orca lifecycle constraints.

## Active Slice And Readiness

The active slice is read-only inventory and topology reconstruction. Non-scope
is tracked source mutation, Task recovery, worktree creation, or runtime repair.
Entry dependencies are the selected objective, clean read surfaces, and current
Orca capability evidence. Preflight baseline records branch/worktree identity
and exact Run/Task reads. Each subagent context capsule is bounded to one
evidence domain; the coordinator owns the canonical evidence ledger.

Tool readiness requires one bounded Orca read and event-wait smoke. The
validation ladder is source-map review, cross-source reconciliation, then
coordinator acceptance. Retry policy permits one failed-only evidence re-read
after a changed runtime fact; the same fingerprint routes to fallback.
Completion criteria are a complete component map, stable findings, and no
unresolved ownership. Stop conditions preserve evidence and re-scope; no
destructive rollback applies to this read-only slice.

## Inputs

- the user objective and selected issue scope;
- the current module boundary map and architecture operating models;
- current Reporting orchestration Task, Dispatch, and worktree evidence;
- reusable loop, agent, skill, and knowledge inventories.

## Ownership

One coordinator owns synthesis. Read-only subagents may inspect disjoint
evidence domains in parallel. They must not write tracked files or claim that a
role profile proves execution.

## Acceptance Criteria

- every in-scope component has a stable identifier, owner or HITL owner,
  source boundary, intended outcome, validation boundary, and conflict domain;
- shared-contract work is distinguished from component-local work;
- observed Reporting lanes are mapped to components and missing dependency,
  capacity, placement, or completion evidence is identified;
- repeated lifecycle failures use stable fingerprints rather than equivalent
  redispatches.

## Validation

Review exact Orca Run and Task records, repository boundaries, and worker
reports. Re-read the selected PR worktree before Phase 2.

## Stop Conditions

Stop for unresolved component ownership, ambiguous external-effect authority,
overlapping writer claims, stale plan revision, or evidence that cannot be
joined to the selected objective.
