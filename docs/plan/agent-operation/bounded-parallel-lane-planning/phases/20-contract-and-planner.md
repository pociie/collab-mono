# Phase 2: Contract And Deterministic Planner

## Outcome

Add a closed, report-only lane-plan schema and deterministic planner to the
existing issue-worktree orchestration loop.

## Active Slice And Readiness

The active slice is the closed schema, deterministic planner, invariant
catalog, Reporting fixture, and focused tests. Entry dependencies are accepted
Phase 1 inventory and a clean writer claim. Preflight baseline is the existing
intake and post-completion test result. Non-scope remains runtime mutation,
provider selection, and product source changes.

The coordinator uses one bounded context capsule and one canonical evidence
ledger; no writer subagents are needed. Tool readiness is Python syntax plus
Node JSON-Schema capability. The validation ladder is planner unit tests,
schema adversarial tests, loop structure, then repository fitness. Retry policy
reruns only the invalidated focused check before integration gates. Completion
criteria are deterministic output, total component coverage, explicit fan-in,
and every adversarial case failing closed. Stop conditions revert only this
unpublished slice or re-scope the contract; unrelated work is never rollback
material.

## Scope

- component coverage and shared-contract freeze evidence;
- path and semantic-conflict edges;
- worker, writer, review, integration, context, and revision budgets;
- bounded execution waves and explicit Task dependencies;
- task-root versus child-worktree placement reasons;
- one synthesis owner, one independent validator, and fail-closed HITL routes.

## Non-Scope

- creating Orca Tasks, Dispatches, terminals, or worktrees;
- selecting a model provider or calculating provider prices;
- changing product runtime components;
- making merge, release, or external-effect decisions.

## Acceptance Criteria

- independent component writers can run in bounded waves;
- shared contracts and overlapping conflict domains are serialized;
- concurrency never exceeds the smallest declared capacity;
- missing inventory, stale revision, invalid dependency, unknown placement,
  budget exhaustion, or failed completion capability cannot produce an
  executable plan;
- component coverage, rationale codes, HITL needs, and fan-in dependencies are
  machine-checkable;
- non-obvious policy branches reference stable invariant identifiers.

## Validation

Run schema examples and focused planner tests, including Reporting and
multi-component framework-adoption fixtures plus adversarial capacity and
conflict cases.

## Stop Conditions

Stop if the change duplicates an existing runtime authority, requires an
unapproved public contract break, or cannot preserve deterministic output.
