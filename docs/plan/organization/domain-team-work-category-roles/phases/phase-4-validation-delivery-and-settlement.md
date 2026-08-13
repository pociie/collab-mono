# Phase 4: Validation, Delivery, And Settlement

- Phase ID: `phase-4-validation-delivery-and-settlement`
- Plan ref: `docs/plan/organization/domain-team-work-category-roles/00-roadmap.md`
- Phase revision: `1`
- Owner: `platform-engineering-integration-owner`
- Predecessor: `phase-3-github-teams-project-and-pilot`
- Successor: `none`
- Canonical state ref: `.collab/memory/domain-work-category-role-operations/phases/phase-4/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`

## Purpose

Validate the exact source/provider result, settle the isolated contribution,
reconcile the current integration predecessor, and deliver through one pull
request to `integration`.

## Entry Gate

Phases 0–3 are accepted with settled source and provider effects. Fetch current
`origin/integration`; if PR #88 or another accepted predecessor advanced the
target, merge the declared integration ref without rewriting published history,
rerun invalidated validation, and update the exact delivery contract.

## Delivery Contract

- child worktree produces one bounded commit and does not push or create PRs;
- task-root Integration Owner verifies contribution reachability, exact path
  manifest, review/validation, base/head/tree, push remote, target repository,
  and PR base independently;
- duplicate PR lookup precedes creation;
- ordinary work targets `integration` only;
- required checks must succeed for the exact candidate; unresolved review
  threads and target drift stop merge;
- with no non-author reviewer, an explicit operator-review limitation may
  authorize merge only under the existing documented bypass and is not called
  approval.

## Completion Contract

- schema/checker/tests, docs/link/fitness, typecheck, and provider rereads pass;
- one exact candidate commit/tree is pushed and represented by one PR to
  `integration`;
- required statuses are successful and the exact accepted contribution is
  reachable from remote integration;
- GitHub issue/Project/provider effect, Git branch/worktree, Orca lifecycle,
  generated output, and temporary resource axes are reconciled separately;
- the child is either eligible for explicit retirement or retained with a named
  ref and reason.

## Stop And Replan

Stop on changed target, conflicting PR, failed/pending/missing required check,
unsettled provider effect, stale review, changed candidate, child-delivery
attempt, or unreachable contribution. A repeated unchanged fingerprint routes
to replan, not another PR/check/provider attempt.

## Validation And Evidence

Retain exact commands/results, candidate and merge commit/tree, changed paths,
provider team/field/item readbacks, PR/check conclusions, settlement decisions,
and final transition in the canonical mutable state. No credential, raw prompt,
private reasoning, or replayable authority enters tracked documentation.
