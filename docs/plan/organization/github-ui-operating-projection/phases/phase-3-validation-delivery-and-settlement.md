# Phase 3: Validation, Delivery, And Settlement

- Phase ID: `phase-3-validation-delivery-and-settlement`
- Phase revision: `1`
- Owner: `platform-engineering-integration-owner`
- Predecessor: `phase-2-provider-projection-and-readback`
- Successor: `none`

## Entry Gate

Phase 2 canonical read-back converges on automatable state and names every
manual limitation. The worktree has one settled candidate and no unrelated
dirty path.

## Owned Scope

Targeted/static checks, repository fitness/typecheck as required by blast radius,
exact candidate/tree, commit, task-root push, PR #89 body update, provider/CI
reread, and worktree/resource checkpoint.

## Completion Contract

The committed candidate and provider receipt are visible in draft PR #89; local
validation and provider checks are recorded; no ready/merge/integration claim is
made while PR #88 or the non-author reviewer limitation remains unresolved.

## Validation

Run format check, UI fitness with receipt, knowledge/reference/loop checks,
`npm run fitness`, and `npm run typecheck`. After push, reread PR head/base/draft,
checks, mergeability, review, candidate/tree, and provider Project state.

## Retry, Stop, And Rollback

One delivery attempt per exact candidate. Stop on failed/pending check, target
drift, changed PR identity, unsettled effect, or unknown ownership. Do not mark
ready, merge, rebase, force push, delete resources, or claim independent review.

## Evidence

Retain validation, commit/tree, push, PR update, CI, provider read-back,
settlement, and review-pending transition records.
