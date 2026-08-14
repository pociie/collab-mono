# Phase 3: Runtime Enforcement And Operational Settlement

## Purpose

Promote proven report-only findings into bounded runtime or governance
enforcement and settle adoption across worktree creation, handoff, recovery,
integration, and retirement workflows.

## State

Deferred. This phase requires Phase 2 acceptance and a separate bounded branch.

## Owner And Dependencies

- Owner: runtime governance and integration owner.
- Dependencies: accepted Phase 2 delivery, measured shadow violations,
  false-positive review, migration path, recovery path, and current provider
  capability evidence.

## Scope

- Select only rules with an owner, known violations, and a safe recovery path.
- Add enforcement at the narrowest authoritative boundary.
- Measure archive retention, collision handling, selection, resume, and
  publication outcomes.
- Reconcile docs, hooks, runtime behavior, and operator guidance.

## Non-Scope

- No Run-wide task totals as phase state.
- No raw-memory publication.
- No automatic worktree or branch deletion.
- No expansion from advisory findings directly to destructive enforcement.

## Stop Conditions And Rollback

Stop on unexplained false positives, provider drift, missing recovery,
unsettled descendants, or canonical/projection divergence. Disable the new
gate through its accepted rollback path while preserving observations and
decisions.

## Validation Ladder

Run focused rule tests, shadow comparison, runtime integration, recovery
drills, repository fitness, and post-effect rereads. Retry only failed and
invalidated checks.

## Completion Criteria

Adoption is complete only when the selected rules have measured evidence,
accepted enforcement ownership, recovery receipts, updated knowledge, settled
worktrees/resources, and an externally reviewable delivery record.
