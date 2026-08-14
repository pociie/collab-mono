# Phase 4: Validation, Delivery, And Settlement

- Phase ID: `phase-4-validation-delivery-and-settlement`
- Plan status: `planned`
- Plan ref: `docs/plan/organization/domain-team-work-category-roles/00-roadmap.md`
- Phase revision: `1`
- Owner: `platform-engineering-integration-owner`
- Predecessor phase: `phase-3-github-teams-project-and-pilot`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/domain-work-category-role-operations/phases/phase-4/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Validate exact source/provider state, settle the isolated contribution,
reconcile the integration predecessor, and deliver one PR to `integration`.

## Entry Gate

Phases 0–3 and provider effects are accepted/settled. Fetch current integration
and reconcile any accepted predecessor without rewriting published history.

## Inputs And Evidence

Use phase/provider receipts, exact local/remote Git facts, source-control and
worktree governance, duplicate PR lookup, required statuses, and current review
threads.

## Owned Scope

Final candidate commit/tree, task-root push, one PR to integration, check/review
and merge evidence, provider reread, and worktree/resource settlement.

## Non-Scope

No child push/PR, direct main push, promotion/hotfix, force operation, failed
check bypass, deployment, user/team deletion, or bulk cleanup.

## Allowed Task Kinds

Scoped commit/integration, task-root push, PR create/update, bounded status
wait, exact merge, post-merge reread, and settlement.

## Execution Contract

The child commits only. The Integration Owner independently freezes target,
push URL, base/head/tree, checks, review state, and PR identity. Ordinary work
targets integration.

## Observation

Capture candidate/tree/path manifest, target drift, PR/check/review conclusions,
merge commit, remote integration reachability, and every lifecycle/resource
axis.

## Completion Contract

All local/wider checks and provider rereads pass, the exact accepted change is
reachable from integration, Project/provider/Git/Orca/effect state reconciles,
and the child is eligible for explicit retirement or named retention.

## Stop Conditions

Stop on target drift, conflicting PR, failed/pending/missing status, stale
review, unsettled effect, changed candidate, child delivery, or unreachable
contribution.

## HITL Conditions

The user request authorizes bounded provider/source delivery. A different
target, force operation, failed-check bypass, main promotion, deletion, or new
external effect needs a new decision.

## Worker Settlement

Settle bottom-up. Remove the inherited dependency link before ref change or
retirement; verify clean state, reachability, terminal/resource settlement, and
retained ref.

## Validation

Run contract tests, docs/link/knowledge/loop fitness, repository fitness and
typecheck, provider readbacks, PR statuses, exact merge verification, and
settlement checks.

## Retry And Replan

Fingerprint by target/head/tree, PR, check set, provider receipt, and settlement
state. Repeated unchanged failure routes to replan.

## Blocked External Policy

Unchanged plan/reviewer/2FA limitations remain explicit and do not justify
equivalent retries or inferred enforcement.

## Transition And Successor

After integration and settlement, record the final digest-bound transition,
clear selected phase, and complete the roadmap.

## Rollback

Use a new reviewed revert and explicit provider inverse changes; never reset,
rewrite, or delete history/resources implicitly.

## Evidence

Retain validation, candidate, PR/status/merge, provider, reachability,
settlement, and final transition receipts.

## Outputs

Produce accepted integration state, settled provider/source resources, and the
operator handoff.
