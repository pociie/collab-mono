# Source Control Governance

## Purpose

This document defines common source-control and delivery governance for loop
work. It helps a worker continue a plan from a clean, reviewable Git state,
execute one bounded slice, and deliver the result as meaningful commits and a
pull request.

These rules are common loop mechanics. Context packages and plan documents may
specialize branch names, validation commands, or pull request templates, but
they should not weaken the isolation and reviewability rules here.

Use [Branch Operation Governance](branch-operation-governance.md) for
repository branch naming, published-branch update policy, pull request
readiness, Woodpecker status expectations, and post-merge delivery evidence.

## Core Rules

- Start implementation work from the latest remote base branch unless the active
  plan explicitly names a different base.
- Prefer a dedicated Git worktree for each parallel branch or long-running loop
  slice.
- Do not switch branches in a dirty checkout when unrelated local changes would
  be mixed into the slice.
- Do not stash, reset, clean, rebase, or discard user changes without explicit
  operator approval.
- Keep each branch owned by one working tree at a time.
- Execute one bounded phase before creating its delivery commit. Internal slices
  are edit, ownership, retry, and validation units; they are not commits by
  default.
- Use `phase_atomic` commit granularity for plan-driven work: source, tests,
  accepted stable documents, and validation/tooling changes required by the
  phase enter one commit after phase validation.
- If a phase is too broad for one reviewable commit, split the phase before
  execution instead of producing readiness, correction, implementation, and
  delivery commits for the same goal.
- Bind role-based commit creation to the selected architecture's aggregation
  and delivery authority; worker completion alone never grants commit authority.
- Publish an agent-owned draft into a shared tracked document only through
  [Shared Document Publication Governance](../../document/documentation-surface/shared-document-publication-governance.md):
  accepted handoff, exact target claim, expected-base check,
  copy-to-temporary-sibling, atomic rename, validation, and explicit staging.
- Push the branch after validation evidence is recorded.
- Open a pull request when the slice is ready for review, and include plan
  references, changed artifacts, validation evidence, and remaining risk.
- Before integration or delivery, freeze the base repository and commit, base
  and push remote URLs, head repository and branch, pull-request repository and
  base, accepted commit set, and integration owner. A remote name or Orca
  lineage is not a delivery target contract.

## Worktree Policy

Use worktrees when a loop may run in parallel with other work, when the current
checkout has unrelated changes, or when a branch should remain active while a
new plan slice begins from the remote base.

Recommended ordinary-work shape after the repository integration-flow
activation:

```sh
git fetch <base-remote> integration
git worktree add ../<repo>-<task-slug> -b agent/<task-slug> <base-remote>/integration
```

Ordinary work uses the exact accepted remote `integration` commit. Promotion
and hotfix work use the exact accepted remote `main` commit. A context package
may name another base only through an explicit delivery target contract.

This command is a same-repository example only. A fork or external-repository
delivery may read its base through one remote and push its head through another.
Use the exact refs and URLs recorded in Branch Operation Governance's delivery
target contract instead of substituting a conventional remote name.

Git allows a branch to be checked out in only one worktree at a time. If the
intended branch is already checked out elsewhere, create a new branch or move
the work through an explicit handoff.

### Cross-Worktree Coordination

A worktree isolates uncommitted filesystem state. It does not isolate branch
semantics, shared schemas, public contracts, generated registries, or the order
in which contributions enter one integration target.

Before dispatch, resume, review, and integration, compare every active
assignment that has the same repository and integration target. Record and
check:

- exact write paths and semantic conflict domains;
- child branch, child baseline, target ref, and expected target HEAD;
- governing contract ids and content digests;
- required integration predecessors and the current contribution state.

Worktree lineage and Git baseline selection are separate facts. Naming a parent
worktree does not prove which ref or commit created the child. Verify the
created child's actual HEAD against the recorded baseline before dispatch; if
it differs, retire the still-clean child and create a correctly based one.

Different worktree ids do not make overlapping claims safe. Serialize the
assignments or fence the later contribution when their exact paths or semantic
conflict domains overlap. A semantic conflict domain represents a shared
resource such as a database schema, public API, migration sequence, generated
registry, boundary map, or shared plan even when the assignments edit different
files.

If a governing contract or target baseline changes after a contribution is
committed, preserve the commit and stop successor review or integration. Resume
from a fresh child based on the accepted target, apply or rework the preserved
commit there, and run independent validation against the new contract. Do not
count governing-contract drift as another implementation retry.

Retire a child worktree only after its terminal lifecycle is settled and its
commit is integrated, explicitly superseded, or otherwise reachable through a
retained branch, tag, or remote ref. Verify the contribution commit exists and
is an ancestor of that retained ref; do not accept a self-attested reachability
boolean. Worktree removal must not be used to discard unresolved source changes.

### Worktree Lifecycle Selection

Use [Worktree Lifecycle Governance](worktree-lifecycle-governance.md) and the
[Worktree Settlement Hook](../../../gates/hooks/worktree-settlement/hook.json) before starting or
resuming a writer, settling interruption, abandoning a contribution, or
retiring a child.

The current checkout is eligible for scoped writers when every dirty path has
a known owner, the checkpoint is fresh, lifecycle and external effects are
settled, and atomic claims prove no write/write, read/write, semantic-domain,
mutable-resource, or generated-output conflict. Serialize Git index, HEAD/ref,
fan-in, and other workspace-global effects. Route to a verified child only for
different-base, recovery, or effects that cannot be safely scoped. Unknown
dirty ownership fences mutation before any routing decision.

Distinct chat sessions may inspect one worktree and may hold disjoint scoped
claims. Overlapping write authority transfers through an explicit checkpoint
and claim transition. A terminal start, card
status, comment, provider continuation, or worker completion never creates or
releases source authority.

## Dirty Checkout Policy

Before editing source, inspect the current checkout:

```sh
git status --short --branch
git worktree list
```

If unrelated local changes exist, keep them out of the new slice. Prefer a new
worktree from the remote base. If the active request explicitly targets the
dirty checkout, record the dirty files as source evidence and avoid modifying
unrelated paths.

## Delivery Policy

After a slice passes its validation ladder:

1. Apply the
   [Slice Delivery Checkpoint](../../../gates/hooks/slice-delivery-checkpoint/hook.json) to resolve
   pattern aggregation, delivery ownership, session claims, and explicit stage
   paths.
2. Freeze and verify the delivery target contract: accepted commit set and
   order, integration owner, clean integration worktree, base repository/ref/
   full commit, base and push remote URLs, head identity, and pull-request
   target identity.
3. Reconcile any shared-document publication intent, accepted draft digest,
   atomic replacement, and post-publication validation.
4. Review the diff and separate unrelated changes.
5. Create one phase commit with a clear, bounded message. Use an exception only
   for an operator-requested checkpoint, an external SHA-only review boundary,
   unrecoverable interruption risk, or a genuinely independent release phase.
6. Record the commit set and slice summary in the work session.
7. Run the Git delivery check against the frozen contract and revalidate if the
   observed base changed.
8. Push the integration branch to the declared writable remote.
9. Query the repository provider for an existing open pull request with the
   same head repository/branch and target repository/base. Update it when one
   exists; otherwise open one pull request.
10. Record the pull request link or creation blocker in the loop report.

Before the phase commit, freeze review candidates with the base revision,
accepted path digests, patch or tree digest, plan/profile digests, session
revision, and validator decision ref. This digest set supplies immutable review
evidence without requiring an intermediate Git commit.

Do not create a follow-up commit only to insert the commit's own SHA into a
tracked delivery document. Record the actual SHA after commit in the canonical
runtime ledger, user report, and pull request evidence.

Pull request text should include:

- loop package or plan references;
- selected slice and changed artifacts;
- validation commands and results;
- public contract or compatibility status;
- remaining risks, deferred work, or skipped validation.
- delivery target identity, frozen base commit, and accepted contribution
  commits.
- target class: ordinary integration, production promotion, or hotfix.

## Stop Conditions

Stop before implementation or delivery when:

- no Git repository or remote base can be identified;
- no complete delivery target contract can be identified for integration,
  push, or pull-request work;
- the observed base commit, remote URL, head identity, or target identity differs
  from the frozen delivery contract;
- the checkout has unrelated local changes and no isolated worktree is selected;
- the requested branch is already checked out in another worktree;
- the slice would require destructive Git operations;
- validation has not run and the operator did not accept the risk;
- provider permission or existing pull-request state cannot be verified;
- the branch cannot be pushed or a pull request cannot be created.

When stopped, report the blocker and the smallest safe next action.
