# GitHub Work-Item Shadow Pilot Pre-Entry Report

## Report Identity

- Control issue: #77
- Candidate PR: #75
- Observed date: 2026-08-13
- Record state: `pre_entry`
- Evaluation: evidence-valid, not executable, not complete
- Provider adapter: inactive

## Outcome

All repository-side machinery needed to execute and evaluate the Phase 40
shadow pilot has been prepared in the Phase 30 candidate. The actual pilot has
not started because its accepted-predecessor and mainline entry conditions are
not satisfied.

This distinction is intentional: a machine-valid pre-entry record preserves
the blocker without manufacturing an `active` phase, writer Task, hook
invocation, integration result, or promotion decision.

## Observed Entry State

| Gate                | Observation                                         | Result         |
| ------------------- | --------------------------------------------------- | -------------- |
| Phase 30 acceptance | PR #75 is a draft candidate                         | pending        |
| independent review  | no review decision observed                         | pending        |
| mainline contract   | base remains the pre-merge main revision            | candidate only |
| resource settlement | Phase 30 worktree and PR remain retained for review | pending        |
| hook-set validation | eight report-only bindings and tests pass           | accepted       |
| execution intake    | predecessor gate is closed                          | blocked        |

The normalized blocker is `phase30-review-merge-and-transition`. Its resume
condition is independent review, merge, default-branch validation, resource
settlement, and an accepted Phase 30 transition. Re-observing the same
fingerprint does not authorize another pilot Task.

## Delivered Pilot Machinery

- `github-shadow-pilot-record/v1` JSON Schema;
- deterministic record checker with executable/completion projections;
- ten regression tests covering valid pre-entry and terminal records plus
  closed-gate activation, missing sequence, duplicate idempotency, PostHook
  authority claims, provider-adapter activation, and unobserved measures;
- a current pre-entry example bound to #77 and PR #75;
- an eight-step operational protocol from reconciliation through owner
  disposition;
- governance integration that runs the example and test suite in repository
  fitness.

## Payload Selection Decision

No pilot payload was selected before merge. The candidate Issue Forms are not
available on the default branch, so creating a “new-form pilot” now would not
test the accepted mainline contract.

After entry opens, the adoption owner selects one low-risk meaningful payload:

- a post-merge child issue when Issue Form, Type, label, Fields, and native
  relationships must all be exercised; or
- #77 itself only when it owns a bounded non-manufactured documentation or
  validation outcome.

The selection is written into a fresh record and Phase 40 snapshot; the
pre-entry example is not mutated into historical success.

## Hook And Failure Evaluation Plan

The terminal pilot requires this order:

1. `pre-context-discovery`
2. `post-knowledge-publication`
3. `pre-provider-reconciliation`
4. `post-provider-reconciliation`
5. `pre-execution-readiness`
6. `pre-integration-settlement`
7. `post-integration-reconciliation`
8. `post-phase-acceptance`

Every receipt binds its input, handler revision, idempotency key, outcome, and
evidence. Post receipts additionally bind the attempted operation and fresh
read-back. Missing receipt, stale hook set, timeout, malformed output,
duplicate idempotency, and post-effect authority claims are tested without
causing live external failure.

## Required Measurements

The pilot cannot finish while trigger coverage, receipt latency, false
hold/continue, duplicate suppression, post-effect drift, or operator cost is
`not_observed`. GitHub, Orca, Git, PR, and runtime-effect axes remain separate,
and every resource is settled by exact identity.

## Current Validation

- Pre-entry record: accepted as evidence; zero findings.
- Execution projection: `pilotExecutable: false`.
- Completion projection: `pilotComplete: false`.
- External blocker count: one.
- Checker regression tests: ten passed.
- Provider runtime configuration: none created or activated.

## Remaining Execution

After PR #75 is independently reviewed and merged:

1. verify the exact merged candidate on the default branch;
2. settle Phase 30 and accept its transition;
3. select Phase 40 revision and a low-risk payload;
4. run the canonical receipt sequence and one bounded Orca work item;
5. execute failure fixtures, measures, and independent validation;
6. settle every state axis/resource;
7. obtain the owner disposition.

## Non-Authority Boundary

This report and its accepted pre-entry record do not merge PR #75, accept Phase
30, select or activate Phase 40, create an Orca Task, invoke a runtime hook,
select a provider adapter, or approve promotion.
