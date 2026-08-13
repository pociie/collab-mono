# Phase 30: Repository Enforcement And Migration

- Phase ID: `github-standardization-repository-migration`
- Plan status: `selected`
- Plan ref: `docs/plan/github-work-item-standardization/github-work-item-standardization-roadmap.md`
- Phase revision: `3`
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
Express repeatable lifecycle gates as source-backed, provider-neutral
`PreHook`/`PostHook` bindings without activating a runtime adapter.

## Entry Gate

Require accepted Phase 20 object identities/read-back, fresh snapshots of all
21 issues and 53 PRs, conflict dispositions, historical PR policy, clean
isolated worktree, exact Git delivery targets, item-level dry-run diffs, and a
reviewed requirement delta confirming that the accepted base and isolated
worktree remain valid for the hook-contract addition.

## Inputs And Evidence

Use the provider identity map, issue migration inventory, native relationships,
current bodies/comments, PR linkage and merge facts, repository templates,
fitness rules, label-to-Field mapping, settlement receipts, the reusable
five-source harness lifecycle analysis, engineering operating model, and
existing loop hook protocols.

## Owned Scope

Own four category issue forms, PR template additions, documentation/governance
checks, issue Type/label/Field migration, old-label retirement after proof, and
an explicit disposition for each historical pull request. Also own the
provider-neutral hook contract/schema/checker, generic pre/post archetypes,
report-only GitHub planning bindings, project reference composition, detailed
implementation report, and loop/runbook integration.
Own the fail-closed shadow-pilot record/schema/checker, regression fixtures,
operating protocol, and truthful pre-entry report needed to start Phase 40 only
after predecessor acceptance.

## Non-Scope

Exclude changing issue outcomes, resolving ambiguous facts automatically,
closing or reopening work, merging PRs, dispatching Orca, rewriting Git history,
or activating runtime/provider effects beyond the approved migration.
Exclude creating or enabling Codex, Claude, CI, local command, HTTP, MCP, or
service hook configuration; selecting a provider adapter; widening hook
capabilities; or claiming that a PostHook reversed an existing effect.

## Allowed Task Kinds

Allow serialized repository-contract writing, independent validation, provider
dry-run, bounded item batches, read-back reconciliation, official-source
research, report-only hook-contract composition, deterministic validation, and
exception review.

## Execution Contract

First land repository contracts that reference verified provider objects. Then
migrate items in deterministic batches with before/after snapshots and stable
IDs. Write one category, matching issue Type, Fields, and native relationships;
remove an old label only after its value is proven elsewhere.

For lifecycle hooks, first retain official-source claims and incompatibilities
in `artifacts/knowledge/**`, then compose their project purpose in
`docs/reference/**`. Define timing, boundary, match, handler, input/output,
order, pair, failure/timeout, side-effect, idempotency, authority, and receipt
fields in the harness contract. Bind the GitHub planning loop to existing
protocols in report-only mode. A pre hook runs before its effect boundary; a
post hook validates/reconciles after the attempted effect and may fence a
successor but cannot claim rollback or prevention.

Prepare, but do not activate, the Phase 40 execution machinery. Validate a
`pre_entry` record that retains the review/merge/transition blocker, leaves the
payload unselected, contains no Phase 40 invocation, and projects both
`pilotExecutable: false` and `pilotComplete: false`.

## Observation

Capture exact changed files/tree, form behavior, check outputs, per-item before
and after values, conflicts, relationship graph, batch receipts, exceptions,
label usage, rate limits, provider read-back, source observation dates,
hook-set/checker revisions, binding order, pre/post receipts, failure behavior,
and confirmation that no runtime provider adapter was activated.

## Completion Contract

New intake and PRs enforce the target contract; all 21 issues have accepted
category dispositions and reconciled structured metadata; all 53 PRs have an
accepted backfill/history/exception disposition; obsolete labels have zero
unmapped values before approved retirement.
The repository candidate also contains source-backed reusable hook knowledge,
the project reference/report, a schema-valid report-only hook set with both
timing roles, passing checker tests, and an explicit provider-adapter promotion
boundary.
The shadow-pilot checker accepts the current pre-entry evidence, rejects closed
gate activation and false terminal claims, and is wired into governance
fitness. Its valid blocked result is not Phase 40 completion.

## Stop Conditions

Stop for provider/schema drift, form references to missing values, unexpected
item change, unresolved conflict, missing before snapshot, partial batch,
relationship loss, broad label deletion, dirty integration target, or failed
exact-tree validation.
Also stop for an unresolved source contradiction, a post hook claiming
prevention/rollback, report-only side effects, missing pair/order/failure data,
or accidental runtime hook activation.

## HITL Conditions

Require owner decisions for #48/#53/#54/#55/#60 conflicts, historical PR
backfill policy, any item outcome change, non-empty label deletion, ambiguous
relationship, migration exception, or Git publication/merge.
Provider-hook adapter selection, runtime activation, command capability,
permission interception, and stronger-than-report-only promotion require a
separate owner decision.

## Worker Settlement

Repository writer, validator, provider batch writer, and integration owner have
distinct claims. Settle every worktree, API batch, contribution, branch, and
temporary resource before successor activation.

## Validation

Run issue-form syntax and category tests, PR-template/governance fitness,
reference and phase-plan checks, loop links/fitness, formatting, exact migration
diff validation, provider read-back, idempotency, hook checker unit tests, strict
GitHub hook-set validation, harness fitness, full `npm run fitness`, and `git
diff --check`.
Also run the shadow-pilot checker regression suite and strict validation of the
tracked pre-entry example.

## Retry And Replan

Retry only the failed exact item/batch after reconciliation and a changed
fingerprint. Repeated conflict or unchanged provider failure returns to replan.

## Blocked External Policy

Provider outage, rate limit, or missing item permission retains the affected
batch as unsettled. Resume from its before snapshot only after blocker change;
never skip ahead and delete legacy metadata.

## Transition And Successor

Bind repository candidate tree, provider migration digest, exceptions, label
settlement, exact counts, hook-set digest, source/reference/report revisions,
checker results, and no-adapter-activation evidence in an accepted transition
before selecting the shadow pilot.
Bind the shadow-pilot protocol/schema/checker revisions and pre-entry blocker
fingerprint so the successor refreshes rather than mutating the candidate-only
record into success.

## Rollback

Revert repository-contract commits through normal Git delivery and restore
only receipt-bound item metadata from before snapshots. Do not bulk reverse
unrelated provider state or erase historical comments.

## Evidence

Preserve exact file diff, checks, item-level dry-run and write receipts,
read-back, exceptions, relationship comparison, branch and worktree settlement,
source provenance, hook contract/manifest digests, checker output, and runtime
non-activation statement.

## Outputs

Produce aligned repository contracts, reconciled backlog metadata, retired or
explicitly retained legacy labels, migration report, reusable hook research,
project hook reference/report, validated report-only binding set, and a
pilot-ready baseline with machine-checkable pre-entry evidence.
