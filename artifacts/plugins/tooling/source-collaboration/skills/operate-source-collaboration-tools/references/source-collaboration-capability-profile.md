# Source Collaboration Capability Profile

This is the canonical reusable profile for Git and GitHub external surfaces.
Git `2.39.3 (Apple Git-146)` and GitHub CLI `2.96.0` were observed on
2026-09-04. Installed versions and authenticated provider state are runtime
facts; recheck them before drift-sensitive operations.

## Effect And Conflict Classification

Classify each selected operation before invocation:

| Class                    | Examples                                                                     | Concurrency rule                                                               |
| ------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `read_only`              | status, log, diff, worktree inventory, hosted-state read                     | may coexist against a frozen baseline                                          |
| `path_scoped_write`      | edit an admitted source or document path                                     | may share one verified worktree only with a current conflict-free scoped claim |
| `generated_scoped_write` | write one declared generated-output group                                    | may share only when source inputs, output group, and fan-in owner are disjoint |
| `git_index_write`        | add, restore `--staged`, commit preparation                                  | serialize for the physical worktree index                                      |
| `git_ref_write`          | commit, branch, switch, reset, rebase, merge, cherry-pick                    | serialize and rerun settlement around the ref effect                           |
| `workspace_global_write` | dependency lock/install, root formatter, migration, shared cache or registry | serialize through the named mutable-resource owner                             |
| `external_effect`        | push, PR/review/issue mutation, hosted merge                                 | use the provider/effect owner and reread postconditions                        |

Same-worktree identity is neither permission nor a collision. The native
shared-worktree coordination loop owns exact claim admission; this Plugin owns
the reusable external-surface profile and use rubric, not the claim registry or
runtime state.

## observe-repository-state

Read repository root, status, worktree list, branches, HEAD, index, remotes,
merge/rebase state, and relevant hosted state. Inspection is required before
mutation but grants no later effect.

## manage-linked-worktree

Create, reuse, repair, move, lock, unlock, or remove only an explicitly bound
linked worktree. First run the repository settlement and shared-writer
preflight. Orca worktree identity and Git worktree identity are related
evidence, never interchangeable authority.

## record-source-contribution

Stage or commit only the admitted paths and preserve unrelated changes. Bind
the intended repository and worktree before any index mutation. Index and ref
writes are serialized even when file scopes are disjoint. A commit is a
contribution record, not proof of integration or acceptance.

## integrate-source-contribution

Resolve the accepted base independently, use Git's three-way machinery, keep
fan-in-only indexes with the integration owner, validate the result, and
reread HEAD/worktree state. Never infer a push remote or PR target from a
remote name or Orca lineage.

## operate-hosted-collaboration

Use current provider state for issues, pull requests, reviews, checks,
organization/team roles, and branch rules. Reread state before and after every
effect. Credentials stay runtime-injected. Hosted merge status does not alone
prove local worktree settlement or workflow acceptance.
