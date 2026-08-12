# Phase 20: Router And Regression

- Phase ID: `post-completion-router-and-regression`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/post-completion-reconciliation/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:agent-operation`
- Predecessor phase: `post-completion-state-and-lanes`
- Successor phase: `post-completion-composition-and-delivery`
- Canonical state ref: `.collab/memory/plans/post-completion-reconciliation/phase-20.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Provide a deterministic report-only decision function and regression evidence
for every post-completion routing branch.

## Active Slice

Own input/report schemas, examples, router script and focused tests inside the
new loop package.

## Dependencies

Require the accepted Phase 10 state vocabulary and direct common contracts.

## Context Budget

Use the Phase 10 contract, schemas, router, examples and focused failures only.

## Entry Gate

Require an accepted Phase 10 transition and unchanged authority boundaries.
The preflight baseline is the accepted Phase 10 tree, schema vocabulary and
clean owned worktree snapshot recorded by its transition.

## Inputs And Evidence

Use exact schema revisions and fixtures for worker completion, rejected
candidate, PR review, merge gate, post-merge failure, parallel reconciliation,
lifecycle divergence, close readiness and completed convergence.

## Owned Scope

Own only schemas, examples, scripts, tests and direct package documentation.

## Non-Scope

Exclude effects, provider calls, terminal control and canonical state mutation.

## Allowed Task Kinds

Allow deterministic implementation, fixture authoring and test correction.

## Execution Contract

The router reads one immutable snapshot and returns one decision plus bounded
lane and reason codes. It performs no I/O beyond reading input and reporting.

## Observation

Record branch coverage, schema rejection, precedence and idempotency results.

## Completion Contract

Valid and adversarial tests prove fail-closed precedence and the separation of
completion axes, HITL, follow-up lanes and final convergence.

## Completion Criteria

All focused tests pass, examples validate and no route claims mutation or
acceptance authority.

## Stop Conditions

Stop for ambiguous precedence, free-form authority data, effects in the router,
or a state combination that can close while required evidence is unresolved.

## HITL Conditions

Escalate any proposed automatic merge, issue close, destructive cleanup,
production effect or lifecycle repair.

## Worker Settlement

Any read-only validator must settle before Phase 30; retained debug state needs
an owner, reason and expiry.

## Validation

Run focused Python tests, schema validation, loop links and `git diff --check`.

## Evidence Strategy

Use sanitized examples and closed reason codes; do not embed live IDs or raw
provider payloads.

## Tool Readiness

Smoke-test the exact Python and schema commands before relying on them.

## Retry And Replan

Repair only the failing branch. Repeated identical schema/router failures
trigger replan rather than broad rewrites. Retry locality reruns the invalidated
fixture/schema test before the full focused Phase 20 suite.

## Blocked External Policy

No external provider is required for deterministic Phase 20 validation.

## Transition And Successor

Advance to Phase 30 from an accepted router/test transition with all temporary
workers settled.

## Rollback

Preserve the last accepted Phase 10 files and remove only rejected Phase 20
candidate files through an owned, non-destructive change.

## Evidence

Record command, exit status, fixture count and exact candidate tree outside
mutable plan state.

## Outputs

Produce validated schemas, examples, router and regression suite.
