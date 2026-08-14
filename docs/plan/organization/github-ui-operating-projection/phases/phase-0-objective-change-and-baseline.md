# Phase 0: Objective Change And Baseline

- Phase ID: `phase-0-objective-change-and-baseline`
- Phase revision: `1`
- Owner: `platform-engineering-integration-owner`
- Predecessor: `PR #89 candidate 16265c09aa9467b2f570d52a1cd7296a937fe8b5`
- Successor: `phase-1-ui-contract-desired-state-and-fitness`

## Entry Gate

The user explicitly extends PR #89; the prior candidate is clean, reachable,
and review-pending. Worktree settlement and shared-worktree preflight admit one
writer on the exact UI projection paths.

## Owned Scope

Objective-change record, current Project/team/repository/view/workflow baseline,
API capability classification, exact branch/provider target, and surface
inventory.

## Completion Contract

The immutable predecessor, changed objective, target identity, current
capability, unknowns, manual limitations, validation ladder, and next phase are
digest-bound outside `docs/plan/**`.

## Validation

Read Orca/Git/PR/provider state; run settlement and preflight; verify authenticated
GitHub CLI and exact Project identity. No provider mutation occurs in this phase.

## Retry, Stop, And Rollback

One attempt. Stop on ownership, target, permission, predecessor, or API-schema
drift. This phase is read-only and needs no provider rollback.

## Evidence

Retain baseline query, settlement/preflight report, capability introspection,
and phase transition under `.collab/memory/github-ui-operating-projection/`.
