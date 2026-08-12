# Phase 30: Validation And Solution Publication

- Phase ID: `workflow-pattern-validation-publication`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/workflow-pattern-reliability-observability/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:bounded-integration`
- Predecessor phase: `workflow-pattern-observation-contract`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/plans/workflow-pattern-reliability-observability/phase-30.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Validate the exact documentation and report-only contract candidate, then
publish a detailed solution report with implementation and promotion guidance.

## Entry Gate

Require accepted Phase 10 and 20 outputs, a settled isolated worktree, no
unrelated dirty paths, and an exact candidate tree.

## Inputs And Evidence

Use predecessor artifact digests, focused checker receipts, documentation
fitness, loop architecture checks, Git diff, and the problem-to-control map.

## Owned Scope

Own focused corrections, validation receipts, plan status transitions, and the
final solution report for this slice.

## Non-Scope

Exclude branch publication, PR creation, P0 cleanup, runtime promotion,
dashboard deployment, billing reconciliation, and external effects.

## Allowed Task Kinds

Allow focused validation correction, independent zero-write review, exact-tree
validation, and solution documentation.

## Execution Contract

One integration owner stages only declared paths. A correction reruns the
smallest invalidated scope, followed by one stable full acceptance ladder.

## Observation

Capture changed paths, test outcomes, problem-control traceability, remaining
runtime gaps, promotion gates, rollback, and source limitations.

## Completion Contract

All focused tests, knowledge/reference checks, phase-plan fitness, loop checks,
`git diff --check`, and repository fitness pass or have a named external
baseline blocker. The solution report distinguishes implemented controls from
future runtime promotion.

## Stop Conditions

Stop for unrelated dirty changes, failing exact-tree validation, unresolved
authority widening, non-report-only behavior, or a solution claim unsupported
by the diff and test receipts.

## HITL Conditions

Require `judang` for PR publication, enforcement, runtime event changes,
external effects, or acceptance of a known validation blocker.

## Worker Settlement

No delegated worker is created. Local validation processes must terminate; no
terminal or worktree cleanup from the excluded P0 scope is performed.

## Validation

Run targeted Python tests, strict example checks, knowledge/reference fitness,
phase-plan fitness, loop architecture checks, `git diff --check`, and
`npm run fitness` on the exact candidate tree.

## Retry And Replan

One correction per new failure fingerprint. Repeated unchanged failure holds
completion and routes to replan/HITL.

## Blocked External Policy

An unrelated repository baseline failure is owned by its existing owner;
record the exact command and fingerprint without absorbing its repair.

## Transition And Successor

After all acceptance evidence is recorded, mark this phase completed with no
successor. Runtime promotion remains a separate plan and owner decision.

## Rollback

Revert or supersede only this additive report-only slice. No production or
runtime migration rollback is required.

## Evidence

Preserve exact commands, results, candidate commit/tree, and sanitized
limitations. Do not copy raw runtime logs into the solution report.

## Outputs

Produce a completed validation ladder, updated plan statuses, detailed
`solution.md`, and a clean handoff-ready candidate diff.
