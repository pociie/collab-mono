# Phase 4: Acceptance, Integration, And Settlement

- Phase ID: `phase-4-acceptance-integration-and-settlement`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `2`
- Owner: `six-mode-integration-owner`
- Predecessor phase: `phase-3-shadow-operation-and-recovery-drill`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-4/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Accept and integrate the exact report-only six-mode candidate through the
repository's branch/worktree governance, reconcile delivery separately from
acceptance, settle all plan resources, and close the roadmap with no selected
phase.

## Entry Gate

- Phase 3 completed with an accepted lifecycle decision, exact candidate
  commit/tree, and digest-bound transition.
- All prior phase resources and predecessor worktrees are settled or explicitly
  retained under their owners.
- Worktree settlement and shared-worktree preflight authorize one serialized
  integration owner.
- Branch-operation governance explicitly resolves the repository, candidate
  branch, PR #88 predecessor head, push remote, initial stacked Draft PR target,
  and later `integration` retarget condition; no value is inferred from Orca
  lineage or remote naming.
- Integration capability and one stacked Draft PR are approved by the current
  user authorization. Merge, deployment, direct protected-branch writes, and
  runtime/tool/provider enforcement remain denied.

## Inputs And Evidence

- Accepted Phase 1 candidate and Phase 2/3 validation, shadow, recovery, and
  lifecycle evidence.
- All digest-bound transitions and current canonical plan snapshot.
- Exact branch-operation context, worktree settlement, semantic contribution
  reconciliation, and selected target-tree validation requirements.
- Current repository instructions, protected-boundary rules, and delivery
  owner decisions.

## Owned Scope

- Integration of the accepted six-mode candidate and this selected-plan
  publication into the explicitly resolved target.
- Conflict resolution only within the accepted candidate's owned paths and
  semantic domain.
- `.collab/memory/six-mode-engineering-operation/phase-4/**` for integration,
  validation, delivery, settlement, and completion records.

## Non-Scope

- New mode semantics, unrelated refactors, runtime enforcement, product work,
  opportunistic conflict cleanup, destructive history editing, or release of
  resources owned by another plan.
- Push, PR creation/update, merge, or publication without the corresponding
  explicit capability decision.
- Any edit to `artifacts/knowledge/index.md` or `docs/reference/index.md` while
  the PR #89 fence remains active.
- Claiming delivery, acceptance, or plan completion from a local commit alone.

## Allowed Task Kinds

- One `integration_preflight` and one serialized `integration_candidate` task.
- One `target_tree_validation` and one independent `acceptance_review`.
- One conditional `external_delivery` limited to creating/updating the same
  stacked Draft PR and later retargeting it after PR #88 merge read-back.
- One `resource_settlement` and one `transition_only` completion task.

No parallel integration writer, new feature, broad conflict rewrite,
unbounded correction, enforcement, or unauthorized external-effect Task is
allowed.

## Execution Contract

Use a one-owner `pipeline` within the overall `loop`: resolve exact targets ->
capture safety checkpoint -> integrate accepted contributions -> resolve only
owned conflicts -> validate exact target tree -> independent acceptance ->
authorized stacked Draft delivery -> PR #88 settlement/read-back -> conditional
retarget and diff revalidation -> per-resource settlement -> completion
transition. No multi-agent architecture is required; a read-only independent
reviewer does not create a second material contribution unit.

Every attempt carries phase/objective/plan revisions, source and target refs,
candidate and integration tree, owned paths, semantic contribution refs,
validation criteria, delivery capability decision, and stable fingerprint.

## Observation

Capture resolved Git identities, source/base/target refs and trees, integration
method, conflicts and owners, candidate ancestry, resulting diff/tree,
validation, reviewer decision, external delivery request/result/
acknowledgement, PR target if authorized, Task/worker/worktree/session/resource
state, and proof that unrelated changes were preserved.

## Completion Contract

Completion requires:

- exact accepted contributions integrated once into the authorized target with
  unrelated work preserved;
- focused and repository-level checks applicable to the final target tree;
- independent acceptance bound to that tree;
- delivery explicitly acknowledged or explicitly recorded as outside the
  completed plan;
- the single Draft PR initially targets `agent/ai-execution-mode-operation`;
  after PR #88 merges it is retargeted to `integration` and its resulting diff
  is revalidated before completion;
- all current-plan resources terminally compatible or explicitly retained with
  owner/reason/wake condition;
- a final canonical snapshot and digest-bound completion transition;
- roadmap revision updated to `completed` with every phase `completed` or
  `superseded` and none selected.

## Stop Conditions

Stop on unresolved Git target, target drift, dirty/unowned integration path,
semantic conflict outside owned scope, wrong-tree validation, missing reviewer,
unauthorized external effect, failed delivery acknowledgement, unknown resource
state, repeated fingerprint, exhausted limit, governing policy drift, or need
for destructive history operations.

## HITL Conditions

Require HITL for ambiguous base/target/remote/PR, protected-branch or public-
contract conflict, destructive recovery, unresolved semantic ownership,
contradictory acceptance and delivery owners, three rejected phase decisions,
or any enforcement/release proposal outside the accepted lifecycle decision.

## Worker Settlement

The integration owner projects every current-plan Task, Dispatch, worker,
terminal, worktree, session, contribution, and external resource by exact
phase/revision. External resources remain under their owners. Terminal presence
and release state are explicit. The source worktree is retained or retired only
after its contribution and delivery dispositions are reconciled. Unknown or
incompatible state blocks completion.

## Validation

Run focused mode-operation tests and checks, phase-plan/readiness checks,
knowledge/reference/link/format checks, loop-architecture fitness, and
`git diff --check` against the integrated target. Run package-scoped checks and
repository `npm run typecheck`/`npm run fitness` when the final blast radius
requires them. An independent reviewer verifies the exact final commit/tree,
semantic contribution set, authority boundaries, and delivery/settlement
receipts.

## Retry And Replan

The fingerprint binds source/base/target trees, contribution set, conflict
resolution, failed checks, and delivery decision. Correct only owned failed or
invalidated scope, then rerun the full final-tree ladder. Two identical failures
close the attempt family. Target or contribution change requires Active Work
Change Impact Review and a new phase revision. Three rejections require HITL.

## Blocked External Policy

Record target/delivery owner, exact ref or request digest, missing condition,
and wake event. Preserve the accepted integration checkpoint and do not repeat
push/PR/merge requests against unchanged state. An unchanged open/unmerged PR
#88 is a delivery blocker after the stacked Draft PR exists; wait for its merge
read-back rather than creating another PR or retargeting early.

## Transition And Successor

This is the final phase. The completion transition records the accepted final
tree, lifecycle decision, validation, delivery disposition, and resource
settlement and leaves no successor ready. Only after that transition may the
roadmap and phase metadata be advanced to completed. Any future enforcement or
adapter promotion requires a new selected plan.

## Rollback

Capture a safety checkpoint before integration. If integration is rejected,
preserve the candidate and target histories and choose a new isolated
integration attempt or owned-path restoration under branch governance. Never
rewrite shared history or broadly clean the target. Reconcile any external
effect before retry and rerun invalidated plus final validation.

## Evidence

Evidence includes all predecessor transitions, exact candidate/source/base/
target commits and trees, branch-operation context, preflight and settlement,
semantic reconciliation, integration receipt, final validation, independent
acceptance, delivery request/acknowledgement or explicit non-delivery, final
resource projection, and completion transition.

## Outputs

- One accepted integrated target commit/tree or one typed blocked decision.
- Final validation and independent acceptance receipts.
- Explicit external delivery disposition.
- Per-resource settlement and final canonical snapshot.
- Digest-bound completion transition and completed roadmap revision.
