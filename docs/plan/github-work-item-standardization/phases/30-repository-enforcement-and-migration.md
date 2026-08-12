# Phase 30: Repository Enforcement And Migration

- Phase ID: `github-standardization-repository-migration`
- Plan status: `selected`
- Plan ref: `docs/plan/github-work-item-standardization/github-work-item-standardization-roadmap.md`
- Phase revision: `1`
- Owner: `owner:github-work-item-migration`
- Predecessor phase: `github-standardization-provider-foundation`
- Successor phase: `github-standardization-shadow-pilot`
- Canonical state ref: `.collab/memory/plans/github-work-item-standardization/phase-30.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Align repository intake and PR contracts to verified provider metadata, then
reconcile the baseline backlog without losing history or manufacturing state.

## Entry Gate

Require accepted Phase 20 object identities/read-back, fresh snapshots of all
21 issues and 53 PRs, conflict dispositions, historical PR policy, clean
isolated worktree, exact Git delivery targets, and item-level dry-run diffs.

## Inputs And Evidence

Use the provider identity map, issue migration inventory, native relationships,
current bodies/comments, PR linkage and merge facts, repository templates,
fitness rules, label-to-Field mapping, and settlement receipts.

## Owned Scope

Own four category issue forms, PR template additions, documentation/governance
checks, issue Type/label/Field migration, old-label retirement after proof, and
an explicit disposition for each historical pull request.

## Non-Scope

Exclude changing issue outcomes, resolving ambiguous facts automatically,
closing or reopening work, merging PRs, dispatching Orca, rewriting Git history,
or activating runtime/provider effects beyond the approved migration.

## Allowed Task Kinds

Allow serialized repository-contract writing, independent validation, provider
dry-run, bounded item batches, read-back reconciliation, and exception review.

## Execution Contract

First land repository contracts that reference verified provider objects. Then
migrate items in deterministic batches with before/after snapshots and stable
IDs. Write one category, matching issue Type, Fields, and native relationships;
remove an old label only after its value is proven elsewhere.

## Observation

Capture exact changed files/tree, form behavior, check outputs, per-item before
and after values, conflicts, relationship graph, batch receipts, exceptions,
label usage, rate limits, and provider read-back.

## Completion Contract

New intake and PRs enforce the target contract; all 21 issues have accepted
category dispositions and reconciled structured metadata; all 53 PRs have an
accepted backfill/history/exception disposition; obsolete labels have zero
unmapped values before approved retirement.

## Stop Conditions

Stop for provider/schema drift, form references to missing values, unexpected
item change, unresolved conflict, missing before snapshot, partial batch,
relationship loss, broad label deletion, dirty integration target, or failed
exact-tree validation.

## HITL Conditions

Require owner decisions for #48/#53/#54/#55/#60 conflicts, historical PR
backfill policy, any item outcome change, non-empty label deletion, ambiguous
relationship, migration exception, or Git publication/merge.

## Worker Settlement

Repository writer, validator, provider batch writer, and integration owner have
distinct claims. Settle every worktree, API batch, contribution, branch, and
temporary resource before successor activation.

## Validation

Run issue-form syntax and category tests, PR-template/governance fitness,
reference and phase-plan checks, loop links/fitness, formatting, exact migration
diff validation, provider read-back, idempotency, and `git diff --check`.

## Retry And Replan

Retry only the failed exact item/batch after reconciliation and a changed
fingerprint. Repeated conflict or unchanged provider failure returns to replan.

## Blocked External Policy

Provider outage, rate limit, or missing item permission retains the affected
batch as unsettled. Resume from its before snapshot only after blocker change;
never skip ahead and delete legacy metadata.

## Transition And Successor

Bind repository candidate tree, provider migration digest, exceptions, label
settlement, and exact counts in an accepted transition before selecting the
shadow pilot.

## Rollback

Revert repository-contract commits through normal Git delivery and restore
only receipt-bound item metadata from before snapshots. Do not bulk reverse
unrelated provider state or erase historical comments.

## Evidence

Preserve exact file diff, checks, item-level dry-run and write receipts,
read-back, exceptions, relationship comparison, branch and worktree settlement.

## Outputs

Produce aligned repository contracts, reconciled backlog metadata, retired or
explicitly retained legacy labels, migration report, and pilot-ready baseline.
