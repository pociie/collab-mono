# Phase 4: Main Acceptance And Integration Activation

- Phase ID: `phase-4-main-acceptance-and-integration-activation`
- Plan status: `completed`
- Plan ref: `docs/plan/source-control/github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md`
- Phase revision: `1`
- Owner: `git-delivery-and-repository-administrator`
- Predecessor phase: `phase-3-github-organization-and-teams`
- Successor phase: `none`
- Canonical state ref:
  `.collab/memory/github-collaboration-operations/phases/phase-4/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Deliver the accepted policy candidate through a pull request, verify remote
`main`, and create the initial remote `integration` branch from that exact
accepted commit.

## Entry Gate

Phases 0–3 are accepted and settled; the exact candidate commit/tree,
integration owner, base/push URLs, head/base identities, required checks, PR
lookup key, and provider permission form one delivery target contract.

## Inputs And Evidence

Use accepted phase receipts, source-control and branch governance, worktree
settlement, provider PR/check state, exact local/remote refs, and organization
settings rereads.

## Owned Scope

- One phase-atomic policy commit and one delivery branch.
- One pull request to `main` and its check/review/merge evidence.
- Post-merge `main` verification.
- Initial `integration` ref created at the verified accepted `main` commit.

## Non-Scope

No direct push to `main`, failed-check bypass, history rewrite, default-branch
change, branch protection claim, bulk old-branch deletion, or worktree removal.

## Allowed Task Kinds

Scoped commit, push, PR creation/update, bounded check wait, explicit merge,
post-merge provider reread, and exact ref creation.

## Execution Contract

Query for a duplicate PR before creation. Merge only the exact validated head
after required statuses succeed. Create `integration` only after remote `main`
contains the policy candidate and use that full commit id as the ref target.

## Observation

Capture delivery-target and duplicate-PR rereads, accepted head/tree, required
check conclusions, merge commit, main push/smoke conclusions, exact created
integration ref, Orca base-ref projection, settlement state, and all drift.

## Completion Contract

The PR is merged, remote `main` and its checks are verified, the exact policy
commit/tree is reachable, remote `integration` resolves to that accepted main
commit, and the roadmap has no selected phase.

## Stop Conditions

Stop on base drift, duplicate conflicting PR, failed/pending/missing required
status, unresolved conversation, changed candidate, merge uncertainty,
post-merge target failure, existing divergent `integration`, or missing admin
permission.

## HITL Conditions

The user's request supplies the merge and branch-creation authority for this
bounded plan. Any different target, force operation, failed-check bypass, or
existing divergent branch requires a new human decision.

## Worker Settlement

Only the task root delivers externally. Settle source, provider effects,
temporary resources, branch, and worktree axes separately after activation.

## Validation

Run delivery-target checks, provider duplicate lookup, PR checks, exact merge
commit verification, `main` push/smoke status verification, and branch ref
reread.

## Retry And Replan

Fingerprint by base SHA, head SHA/tree, PR identity, check set, merge response,
and target ref. A changed provider snapshot permits reassessment only.

## Blocked External Policy

Unchanged private-plan protection limitations do not block branch creation but
remain an operational risk and upgrade trigger.

## Transition And Successor

After exact branch activation and settlement, mark this phase and roadmap
completed, clear the selected phase, and publish one final report.

## Rollback

Revert the policy through a new reviewed PR. Do not delete `integration` or
rewrite `main` as automatic rollback.

## Evidence

Retain commit/tree ids, delivery contract, PR URL, statuses, merge and main
verification, integration ref receipt, settlement, and final transition.

## Outputs

Produce accepted remote policy, activated `integration`, final plan transition,
and operator handoff.
