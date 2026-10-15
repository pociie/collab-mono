# Source Control Protocol

Use this protocol when a loop action may edit code or documentation and deliver
the result through Git.

## 1. Classify Source-Control Mode

Choose one mode before editing:

| Mode                                  | Use When                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `new_worktree_from_remote_base`       | A new slice needs a different accepted base or a closed isolation/recovery boundary.                   |
| `continue_current_branch`             | The request continues the current branch under a conflict-free atomic scoped claim.                    |
| `documentation_only_current_checkout` | The user requested a small documentation update and the checkout has no conflicting unrelated changes. |
| `integrate_accepted_contributions`    | One integration owner must fan accepted commits into a clean delivery branch and open or update a PR.  |
| `blocked_needs_handoff`               | The target branch or checkout state cannot be used safely.                                             |

Default to `continue_current_branch` when settlement proves complete dirty
attribution, the proposed path/domain/resource/output claim is conflict-free,
its Tool effect is concurrency-safe, and runtime capacity admits it. Use
`new_worktree_from_remote_base` for a different accepted base, an actual
collision that physical isolation resolves, broad/destructive tooling,
checkpoint recovery, or availability isolation. Duration alone is not enough.

Before selecting `continue_current_branch`, apply the
[Worktree Settlement Hook](../../../../../../gates/hooks/worktree-settlement/hook.json). The current
checkout is eligible when every intersecting dirty path belongs to the accepted
slice, all unrelated dirty paths are attributable, the checkpoint is fresh,
and the proposed scoped claim is conflict-free. A known disjoint writer may
share the checkout after atomic claim acquisition. Git index/ref, integration,
workspace-global, and other shared-resource effects serialize; an unknown
writer or dirty owner stops for ownership resolution.

Resolve Git and GitHub commands through the
`tooling/source-collaboration` Artifact Plugin profile. Plugin selection does
not replace native claim, branch, effect, review, or settlement decisions.

Use
[Branch Operation Governance](../../../../shared-worktree-coordination/branch-operation-governance.md) to
choose branch names, pull request target, published-branch update policy, and
post-merge evidence.

Before `integrate_accepted_contributions`, freeze one delivery target contract.
Record the accepted full commit ids and order, integration owner, integration
worktree and branch, exact base ref and full commit, base and push remote URLs,
head repository/branch, pull-request repository/base, existing-PR lookup key,
required checks, merge policy, and cleanup gate. Do not infer these fields from
Orca lineage or from remote names such as `origin` and `upstream`.

Also apply [Semantic Integration Protocol](semantic-integration-protocol.md).
The accepted commit list is a discovery manifest, not proof that every accepted
invariant reached the target. Inventory related same-issue or same-plan
worktrees even when they are outside the selected Orca lineage.

## 2. Preflight

Run report-only inspection:

```sh
git status --short --branch
git worktree list
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/check_git_operation.py \
  --base <base-remote>/<base-branch> --format markdown
```

For delivery, pass the frozen contract explicitly:

```sh
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/check_git_operation.py \
  --base <base-remote>/<base-branch> \
  --base-repository <owner/repository> \
  --base-remote <base-remote> \
  --expected-base-sha <full-base-commit> \
  --push-remote <push-remote> \
  --head-repository <owner/repository> \
  --head-branch <integration-branch> \
  --pr-repository <owner/repository> \
  --pr-base <base-branch> \
  --all-worktrees \
  --format markdown
```

The Git checker does not query a hosting provider. Verify push permission,
existing pull-request state, review state, and CI statuses separately before
claiming PR or merge readiness.

For current-checkout reuse, interruption recovery, or retirement, also run:

```sh
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_settlement.py \
  --repo-root . --input <worktree-settlement-input.json> --format markdown
```

Use another base only when the active plan or repository workflow names it.

Stop before editing when dirty files are unowned or intersect the admitted
read/write scope,
when the intended branch is checked out in another worktree, or when a
destructive Git operation would be required.

## 3. Create An Isolated Worktree

For a fresh slice:

```sh
git fetch <base-remote> <base-branch>
git worktree add ../<repo>-<task-slug> \
  -b agent/<task-slug> <base-remote>/<base-branch>
cd ../<repo>-<task-slug>
```

Select `<base-branch>` from the repository-specific operating model. For
example, ordinary work in a repository with an activated integration flow uses
`integration`; promotion or hotfix work may use `main`. A remote name or default
branch alone is not delivery authority.

When a workspace manager creates the child, record its full parent worktree id
separately from the selected Git base and verify the child's actual full HEAD.
If the base contains an accepted but not integrated contribution, record an
explicit integration predecessor.

For cross-worktree fan-in, create a separate clean integration worktree from
the frozen base commit. Apply only independently accepted commits in the frozen
order. A worker or validator checkout does not become the integration checkout,
and worker branches do not open competing pull requests for the same delivery
slice.

Branch names should describe the slice, not the entire roadmap. Prefer short
slugs such as `agent/source-control-governance` or
`agent/chat-gateway-route-trace-boundary`.

Use these branch prefixes unless a repository-specific plan states otherwise:

- `agent/<task-slug>` for implementation, planning, refactor, or agent-assisted
  work;
- `docs/<task-slug>` for documentation-only changes;
- `infra/<task-slug>` for CI, deployment, and configuration changes;
- `fix/<task-slug>` for ordinary bug fixes;
- `hotfix/<task-slug>` for urgent mainline or deployment repair.

## 4. Execute One Slice

Follow the loop operation protocol in this order:

1. load the minimal plan and package evidence;
2. confirm ownership and public contract boundaries;
3. implement or document one bounded slice;
4. run focused validation;
5. update the loop document that owns current status or delivery evidence.

For integration mode, map each source contribution and invariant to current
target symbols, tests, decisions, or an owned follow-up before staging. Never
use `skip` as the terminal disposition for a conflicting or patch-equivalent
commit.

Do not broaden the branch with unrelated cleanup merely because the worktree is
available.

If the branch has already been pushed or has an open pull request, merge
the selected base ref into the branch when it needs an update. Do not rebase a
published branch or force push without explicit operator approval.

## 5. Commit

Review the diff before committing:

```sh
git status --short
git diff --stat
git diff
```

Create commits by reviewable meaning. Good boundaries include:

- common loop governance documentation;
- operation skill/protocol updates;
- report-only checker scripts;
- plan or package template updates;
- product behavior implementation;
- validation fixture or test support.

Do not include unrelated local files, generated caches, temporary evidence, or
operator-specific state unless the active plan explicitly owns them.

The following operations require explicit operator approval:

```sh
git reset --hard
git clean -fd
git rebase
git push --force
git checkout -- <path>
git restore <path>
```

## 6. Push And Pull Request

After integration validation and the delivery-target Git check:

```sh
git push -u <push-remote> <head-branch>
```

Before creating a pull request, query the repository provider with the exact
head repository/branch and pull-request repository/base. Update the matching
open request when one exists. Create one request only when the lookup proves no
matching open request exists.

Open a pull request with the repository's preferred tool. The body should name:

- selected loop package or plan;
- branch operation contract or summary;
- selected slice and changed artifacts;
- validation commands and results;
- Woodpecker status and fitness status when CI applies;
- compatibility/public contract status;
- skipped checks or residual risk;
- post-merge smoke or deployment expectation.
- base repository/ref/full commit, push remote, head identity, and PR target;
- accepted contribution full commit ids and integration order.
- semantic reconciliation packet ref, contribution dispositions, invariant
  target mappings, and unresolved or deferred work.

For a fork or external repository, the request is created in the target
repository and identifies the writable fork or head repository explicitly.
Stop when either repository, provider permission, or the frozen base cannot be
proven.

If push or pull request creation is unavailable, record the blocker in the loop
report and leave the branch ready for handoff.

## 7. Report Back

The final loop report should include:

- source-control mode;
- base repository, remote URL, ref, and frozen full commit;
- branch name and worktree path;
- worktree settlement decision, checkpoint, parent lineage, and actual Git base;
- push remote URL, head repository/branch, and pull-request repository/base;
- accepted contribution commit set and integration order;
- semantic reconciliation packet and readiness state;
- commits created;
- validation result;
- push, existing-PR lookup, pull-request URL, and merge status;
- Woodpecker status and post-merge smoke/deploy expectation when applicable;
- any source-control blocker or handoff note.
