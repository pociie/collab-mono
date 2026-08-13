# Phase 40: Delivery And Settlement

- Phase ID: `instruction-ingress-delivery-settlement`
- Plan status: `planned`
- Plan ref:
  `docs/plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md`
- Phase revision: `3`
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

Preserve the independently accepted local candidate while the ordinary-work
delivery prerequisite is unavailable, then project only its accepted paths
onto a fresh branch from the exact accepted remote `integration` head,
revalidate that exact new tree, publish one Draft pull request to
`integration`, and settle current-plan resources without claiming merge or
runtime promotion.

## Current Canonical Disposition

The Phase 20 candidate is independently accepted at commit
`21022c84c40db09f2a347883f20202609287ace0` and tree
`ef1204a7b73f057360512552353d2a08920c913c` by
`validation:phase20-exact-candidate-accept-r1`. The current suite passed 87 of
87, the frozen v1 compatibility suite passed 63 of 63, and the independent
adversarial suite passed 39 of 39.

That exact candidate is local, unpushed, and has no pull request. Its recovery
branch `judangs/instruction-ingress-provenance-hardening-r1` did not start from
the current accepted `integration` head and is not a valid ordinary-work
delivery branch. Technical acceptance and delivery eligibility are separate.

Phase 40 is canonically `blocked_external` while Draft PR #88 remains open. The
observed blocker is:

- PR #88 state: `OPEN`, `Draft`;
- PR #88 head:
  `agent/ai-execution-mode-operation@2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`;
- PR #88 base:
  `integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`;
- missing condition: PR #88 is merged and refreshed `origin/integration`
  contains its accepted contribution;
- wake event: provider reports PR #88 `MERGED`, followed by remote fetch and
  exact contribution read-back;
- retained owner: `owner:instruction-ingress-integration`;
- retained artifact: the accepted local commit/tree and its validation
  evidence.

This phase document is a durable contract, not mutable state authority. The
digest-bound canonical transition records the live `blocked_external`
projection.

## Replan Reason — P-IIP-010

Revision 2 selected a stacked Draft pull request targeting PR #88's head
branch. The latest owner contract in branch-operation governance and the
activated GitHub integration-flow reference requires ordinary work to:

1. start from the exact accepted remote `integration` commit;
2. use the declared ordinary-work branch pattern, here
   `agent/instruction-ingress-provenance-hardening`;
3. target `integration` with a pull request; and
4. preserve base, head, target, provider, and delivery authority as distinct
   evidence.

Stacking the current recovery branch, retargeting it, or claiming its old base
as equivalent would violate that owner contract. PR #88 also owns a
contribution needed by the accepted instruction-admission package. Duplicating
that contribution before PR #88 settles would create competing ownership;
omitting it would produce an incomplete ordinary-work candidate. The safe
result is a truthful external block, not an equivalent retry.

## Active Slice

While blocked, one transition owner may perform read-only provider and remote
observations and retain the accepted local evidence. It may not create a new
Task Root, branch, commit, push, or pull request.

After wake, one integration owner may create the fresh Task Root, project the
accepted path-scoped blobs, run exact-tree validation, prepare one forward
commit, perform duplicate lookup, push once, create one Draft pull request to
`integration`, read provider state back, and settle resources. No other writer
or validator is active during delivery.

## Dependencies

Require:

- the accepted Phase 30 transition and independent exact-candidate validation;
- the current local candidate commit/tree and clean task-root settlement;
- immutable rejected commits and stale lineage;
- provider read-back proving PR #88 merged;
- refreshed `origin/integration` containing the accepted PR #88 contribution;
- current PR #89/#90 path-fence evidence;
- current Git remote, permission, and existing-PR evidence;
- exact path-scoped projection receipts and fresh exact-tree validation; and
- current external-effect authority for one push and one Draft PR creation.

The user's bounded delivery decision authorizes one compliant Draft pull
request. It does not waive the branch owner contract or authorize a stack,
retarget, merge, or delivery from the recovery branch.

## Context Budget

Use the accepted candidate and validation receipts, branch owner contract,
current remotes/refs, provider PR facts, required checks, path fences, residual
risks, and resource inventory. Exclude raw runtime/provider payloads, stale Run
internals, unrelated repository history, and rejected delivery ancestry.

## Entry Gate

Before wake, require only read-only provider/remote observations and a settled
retention record. Do not open an equivalent delivery Task while the blocker
fingerprint is unchanged.

After wake, require:

- provider proof that PR #88 is merged;
- refreshed accepted `origin/integration` containing its contribution;
- a clean worktree-lifecycle settlement check;
- a fresh Task Root logically identified as
  `worktree:instruction-ingress-provenance-hardening-integration-r2`;
- branch `agent/instruction-ingress-provenance-hardening` created from the
  exact refreshed `origin/integration` commit;
- no active child, writer, validator, claim, or unknown effect;
- zero path ownership conflict with PR #89/#90;
- current remote URLs, permission, and duplicate-PR lookup; and
- current authority for the exact push and Draft PR effect.

Any mismatch keeps the phase blocked or requires a new replan. It never turns
the recovery branch into a valid base by assertion.

## Inputs And Evidence

Use accepted phase transitions, exact candidate and validation receipts,
branch-operation governance, the integration-flow reference, provider and
remote read-backs, path-set and blob digests, projection receipts, exact fresh
candidate commit/tree, final validation, duplicate lookup, effect receipts,
and per-resource settlement.

## Owned Scope

- read-only blocker and wake observations;
- preservation of accepted local evidence while blocked;
- one fresh Task Root and ordinary-work branch after wake;
- path-scoped projection of only:
  - `artifacts/loop-architecture/package/instruction-execution-admission-contract/**`;
  - `docs/plan/agent-operation/instruction-ingress-provenance-hardening/**`;
  - `docs/report/instruction-ingress-provenance-hardening/**`;
- exact-tree validation and one reviewable forward commit;
- one push and exactly one Draft pull request to `integration`;
- provider read-back and current-plan settlement evidence.

## Non-Scope

Exclude wholesale cherry-pick, stack, retarget, merge, rebase, amend, squash,
force push, PR #88/#89/#90 mutation, direct writes to `integration` or `main`,
runtime adapter or activation, hard-gate promotion, branch deletion, worktree
removal, stale Run mutation, and rejected-history rewrite.

## Allowed Task Kinds

While blocked, allow one `transition_only` observation/retention owner. After
wake, allow one `integration_owner`, one independent read-only validator, one
provider read-back/reconciliation action, and one `transition_only` close
owner. Do not open an implementation correction unless fresh validation finds
a changed fingerprint and the plan is explicitly revised.

## Execution Contract

### While blocked

1. Keep the accepted local commit/tree reachable and unmodified.
2. Record the PR #88 state, base/head, owner, missing condition, and wake event.
3. Do not create another equivalent Task or infer progress from elapsed time,
   retained-worker counts, or command success.
4. Reread provider state only at a meaningful wake check.

### After wake

1. Reread PR #88 and fetch `origin/integration`; prove the refreshed head
   contains the accepted PR #88 contribution.
2. Run the worktree settlement and branch-operation preflight.
3. Create the fresh Task Root from the exact accepted remote integration
   commit and branch it as `agent/instruction-ingress-provenance-hardening`.
4. Project accepted blobs only for the three owned path roots. Record source
   and target blob digests. Do not replay the recovery branch's ancestry.
5. Confirm the complete intended diff, no orphan dependency, and zero fenced
   path overlap.
6. Commit the projected contribution forward and independently validate its
   exact new commit/tree. Acceptance of `21022c84` does not substitute for
   validation of the projected tree.
7. Query provider state for duplicate head/base pull requests and permission.
8. Push the exact validated branch once and create exactly one Draft pull
   request to `integration`.
9. Reread provider head, base, Draft state, changed paths, checks, and
   visibility. Record unknown outcomes as unknown and reconcile before retry.
10. Settle current-plan Tasks, Dispatches, terminals, claims, branch, and
    worktree resources without deleting or retiring them unless separately
    authorized.

## Observation

Record exact provider and remote refs, PR #88 wake proof, integration base,
fresh Task Root and branch identity, source/target blob digests, complete diff,
validation commit/tree/results, duplicate lookup, Draft PR URL/head/base/state,
path-fence evidence, external-effect receipts, residual risks, and each
resource disposition.

## Completion Contract

Completion requires exactly one Draft pull request from
`agent/instruction-ingress-provenance-hardening` to `integration`; provider
read-back matches the validated head/base; PR #89/#90 fences remain intact; no
merge or runtime promotion occurred; every current-plan resource is terminal
or validly retained; and one digest-bound transition completes all phases with
no selected successor.

`blocked_external` is not plan completion. It is the truthful Phase 40
disposition until the wake condition becomes observable.

## Completion Criteria

- PR #88 merge and integration containment were independently read back.
- The fresh branch starts from the exact accepted remote integration head.
- Only the accepted owned path blobs were projected.
- Final checks pass on the projected exact tree.
- Rejected candidates and the local accepted source remain reachable and
  unmodified.
- No duplicate or wrongly targeted pull request exists.
- Delivery evidence names report-only limitations and remaining authority.
- External effect outcome is known from immediate provider read-back.
- Session close, merge, promotion, and worktree retirement remain separate.

## Stop Conditions

Stop on an open/unmerged PR #88, missing integration containment, base/head or
provider drift, missing permission, ambiguous target, duplicate ambiguity,
failed or stale check, path-fence intersection, unexpected projection diff,
force-push requirement, missing read-back, unknown external outcome, unsettled
resource, or absent exact external-effect authority.

## HITL Conditions

Require HITL for changed objective or owned paths, exhausted rejection limits,
authority/ownership conflict, stack or retarget request, merge, branch
protection exception, compatibility break, runtime promotion, destructive Git
operation, branch deletion, worktree removal, or stale Run mutation. The
unchanged PR #88 blocker does not justify an equivalent retry.

## Worker Settlement

While blocked, retain only the accepted local branch/evidence under
`owner:instruction-ingress-integration` with the PR #88 merge-and-containment
wake condition. Release, transfer, or explicitly retain each Task, Dispatch,
terminal, and claim separately; never infer release from command exit or raw
Run-wide counts.

After delivery, settle every current-plan resource with a terminal receipt or
a named owner, sanitized reason, wake condition, and reachability. Old
stale-Run resources remain out-of-scope observed history.

## Validation

Before delivery, rerun the focused package suite, frozen v1 compatibility
suite, independent adversarial replay, six-mode/loop checks, phase-plan and
Markdown/link checks, repository fitness when applicable, exact blob/diff/tree
checks, branch-delivery check, provider read-back, and worktree settlement.
Record every skip with its reason.

## Evidence Strategy

Keep exact Git/provider receipts in runtime-private evidence and sanitized
commit/tree/PR/check summaries in durable text. Do not publish live terminal,
Run, Task, or Dispatch handles; raw prompts/transcripts; credentials; private
reasoning; or replayable authority.

## Tool Readiness

At wake and immediately before delivery, reread Orca, Git, GitHub
authentication/permission, remote URLs, `integration`, PR #88/#89/#90 state,
the duplicate head/base lookup, required checks, and external-effect decision.
Drift expires the effect packet but does not rewrite the accepted candidate.

## Retry And Replan

Do not retry while the PR #88 blocker fingerprint is unchanged. After wake,
retry an idempotent provider operation only when read-back proves no effect and
the failure fingerprint changed. Unknown outcomes require read-back before any
retry. Target, branch-policy, projection, or path drift requires checkpoint,
replan, and fresh validation.

## Blocked External Policy

Preserve the accepted commit/tree and validation receipt. Record PR #88 as the
external owner condition, its observed head/base/state, missing merge and
integration-containment facts, the exact wake event, retained owner, and last
observation. Do not create a duplicate branch, Task, push, or pull request for
the unchanged blocker.

## Transition And Successor

While blocked, append one digest-bound `blocked_external` transition; do not
mark the phase completed or select no successor. After compliant delivery,
provider read-back, final validation, and complete settlement, append one final
completion transition, complete all phases, and select no successor. Merge,
runtime adoption, promotion, and retirement remain separate work.

## Rollback

Before an external effect, stop and preserve the local or projected candidate.
After push/PR, use forward correction or provider update only under explicit
authority. Never rewrite published or rejected history. Reconcile unknown
external outcomes before retry; destructive cleanup is excluded.

## Evidence

Evidence includes Phase 30 acceptance, exact local candidate/validation, this
replan, PR #88 provider observations and wake proof, refreshed integration
base, projection blob receipts, exact fresh commit/tree validation, branch and
provider read-backs, Draft PR identity, changed-path/fence checks, effect
receipts, settlement, and final transitions.

## Outputs

While blocked, produce a truthful retained-candidate and external-block record.
After wake, produce one validated ordinary-work Draft pull request to
`integration`, complete settlement evidence, residual-risk and promotion
boundaries, and one final plan transition with no phase selected.
