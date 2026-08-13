# Phase 40: Delivery And Settlement

- Phase ID: `instruction-ingress-delivery-settlement`
- Plan status: `planned`
- Plan ref:
  `docs/plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md`
- Phase revision: `2`
- Objective revision: `objective:successor-2026-08-14-r1`
- Owner: `owner:instruction-ingress-integration`
- Predecessor phase: `instruction-ingress-shadow-validation`
- Successor phase: `none`
- Canonical state ref:
  `.collab/memory/instruction-ingress-provenance-hardening/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Revalidate and publish the independently accepted successor as one stacked
Draft pull request over PR #88, preserve rejected history, keep PR #89/#90
fences intact, and settle every current-plan resource without claiming merge or
runtime promotion.

## Active Slice

One integration owner may perform final read-back, exact-tree validation,
reviewable commit preparation, authorized push, existing-PR lookup, Draft PR
create/update, evidence read-back, and lifecycle settlement. No other writer or
validator is active during delivery.

## Dependencies

Require the accepted Phase 30 transition, exact candidate commit/tree,
independent validation, clean task-root settlement, immutable rejected commits,
current PR #88/#89/#90 provider evidence, frozen delivery target contract, and
current exact external-effect evidence bound to
`decision:successor-bounded-delivery-2026-08-14`. The decision already covers
one push and one stacked Draft PR create/update; it is not a merge or retarget
grant.

## Context Budget

Use the accepted candidate/validation, branch contract, current remotes/refs,
provider PR facts, required checks, path fences, residual risks, and resource
inventory. Exclude raw runtime/provider payloads, stale Run internals, and
unrelated repository history.

## Entry Gate

Require a clean task-root worktree; exact accepted head/tree; no active child,
writer, validator, claim, or unknown effect; current remote URLs and base/head
refs; PR #88 still providing the authorized stack or an approved replan; zero
PR #89/#90 path overlap; provider permission; duplicate PR lookup; and current
authority specifically permitting push and Draft PR create/update. Recheck the
decision's target and denied effects, but do not require a second user message
when they are unchanged.

## Inputs And Evidence

Use all accepted phase transitions, candidate and validation receipts, delivery
target contract, provider/base/head observations, existing-PR lookup, path-set
digests, required check results, report-only/promotion statement, and exact
resource settlement inventory.

## Owned Scope

- final validation and delivery evidence;
- reviewable successor commits on the selected branch;
- one authorized push and one stacked Draft PR create/update;
- post-effect provider read-back;
- current-plan Task/Dispatch/terminal/claim/branch/worktree settlement records.

## Non-Scope

Exclude PR merge, PR #88/#89/#90 mutation, direct writes to `integration` or
`main`, retarget without its stated condition and authority, force push,
history rewrite, runtime adapter/activation, hard-gate promotion, issue close,
branch deletion, worktree removal, and stale Run closure.

## Allowed Task Kinds

Allow one `integration_owner`, one provider read-back/reconciliation action,
and one `transition_only` close owner. Do not open new implementation,
correction, validation, publication-index, merge, or cleanup lanes.

## Execution Contract

Recompute local ancestry and tree, verify every accepted contribution, run the
final validation ladder, and query the provider for the exact head/base pair.
If a matching open Draft PR exists, update only that request; otherwise create
one stacked Draft PR targeting `agent/ai-execution-mode-operation`. Preserve
the three rejected commits and successor commits in forward history; do not
rebase, squash, amend, or force push.

After each effect, reread provider head, base, Draft state, changed paths, and
visibility. Confirm that no PR #89/#90 fenced path entered the diff and that the
PR states report-only/runtime-promotion limitations. A Git receipt does not
prove provider state, and a provider Draft PR does not prove acceptance,
integration, merge, or activation.

Then run post-completion reconciliation across candidate, validation, delivery,
work item, session, claims, external effects, branches, and worktrees. Preserve
`run:rejected-series-stale` as read-only history with no release or close
effect.

## Observation

Record base/push remote URLs, exact refs and commits, ancestry, validation,
provider lookup, PR URL/head/base/Draft state, changed-path digests,
compatibility and promotion boundary, effect receipts, residual risks, and
per-resource disposition.

## Completion Contract

The accepted candidate is visible in exactly one stacked Draft PR over PR #88
or delivery is explicitly deferred with a retained reachable branch; provider
read-back matches the intended head/base; PR #89/#90 fences remain intact; no
merge or runtime promotion occurred; every current-plan resource is terminal
or validly retained; and the final transition completes all phases with no
selected phase.

## Completion Criteria

- Final checks pass on the delivered exact tree.
- Rejected candidates remain reachable and unmodified.
- No duplicate or wrongly targeted PR exists.
- Delivery evidence names report-only limitations and remaining authority.
- External effect outcome is known from read-back.
- Session close and worktree retirement remain separate and are not inferred.

## Stop Conditions

Stop on base/head/provider drift, missing push permission, ambiguous target,
duplicate PR ambiguity, failed/stale check, path-fence intersection, unexpected
diff, force-push requirement, missing read-back, unknown external outcome,
unsettled resource, or absent exact external-effect authority.

## HITL Conditions

Require HITL when the recorded push/PR authority is absent, expired, revoked, or
out of scope, and for any retarget, merge, branch protection exception,
compatibility break, enforcement/runtime promotion, destructive Git operation,
branch deletion, worktree removal, or stale Run mutation.

## Worker Settlement

Release, transfer, or explicitly retain every current-plan Dispatch/terminal
after its last action. Release source claims separately from terminal release.
Retained resources need owner, sanitized reason, wake condition, reachability,
and settlement receipt. Old stale-Run resources remain out-of-scope observed
history.

## Validation

Run the final focused package/replay suite, six-mode/loop checks, phase-plan and
Markdown/link checks, `git diff --check`, applicable repository fitness, exact
tree verification, branch delivery check, provider PR read-back, and worktree
settlement. Record skips with reasons.

## Evidence Strategy

Use exact Git/provider receipts in runtime-private evidence and sanitized
commit/tree/PR/check summaries in durable delivery text. Do not publish live
terminal IDs, Run/Task/Dispatch handles, raw prompts/transcripts, credentials,
private reasoning, or replayable authority.

## Tool Readiness

Immediately before delivery, reread Orca, Git, GitHub authentication and
permission, remote URLs, branches, PR #88/#89/#90 state, existing matching PR,
required checks, and the exact external-effect decision. Any drift expires the
delivery packet; unchanged scope does not expire the underlying user decision
or create a new-user-decision requirement.

## Retry And Replan

Retry an idempotent provider operation only after read-back proves no effect
occurred and the failure fingerprint changed. Unknown outcome always rereads
before retry. Target/contract/path drift requires replan and revalidation; two
unchanged failures or three phase rejections require HITL.

## Blocked External Policy

Keep the validated branch and commits reachable. Record provider/permission/CI
owner, observed state digest, missing condition, wake event, and retained
resource owner. Do not create a duplicate PR or equivalent delivery Task for an
unchanged blocker.

## Transition And Successor

After delivery/read-back or explicit defer, final validation, and complete
resource settlement, publish one digest-bound completion transition. Mark all
phases completed, select no successor, and leave merge, retarget, runtime
adoption, enforcement promotion, and retirement as separately authorized work.

## Rollback

Before external effect, stop and preserve the local candidate. After push/PR,
use forward correction or provider update under authority; never rewrite
published history. External unknowns are reconciled, not retried blindly.
Destructive cleanup is excluded.

## Evidence

Evidence includes Phase 30 acceptance, exact final commit/tree, validation,
delivery target, remote/provider read-backs, PR identity, changed-path/fence
checks, push/PR receipts, post-completion reconciliation, settlement, and final
transition.

## Outputs

Produce one stacked Draft PR or an explicit deferred-delivery record, complete
settlement evidence, residual-risk/promotion boundaries, and one final plan
transition with no phase selected.
