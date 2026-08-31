# Git Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:git`
- Knowledge type: `system`
- Status: `current`
- Scope: `Git repository history, working state, parallel worktrees, integration, and remote-ref delivery`
- Owners: `source-control governance and integration owners`
- Tags: `Git, repository, object, index, commit, branch, worktree, remote, integration`
- Last reviewed: `2026-08-17`
- Review cadence: `90 days or on Git/project source-control policy change`
- Content revision: `Git 2.39.3 local observation plus official documentation 2026-08-17`

## Summary

Git records content snapshots as commits connected in a graph, separates the
working tree from the index and committed history, provides refs/branches and
remotes, and can attach multiple linked worktrees to one repository. These
mechanisms support isolated work and reviewable integration, but Git alone
cannot prove work ownership, semantic compatibility, provider PR state, CI,
business acceptance, or safe external effects.

## Scope And Applicability

This profile describes stable concepts and the locally observed Git 2.39.3
surface. Before a version-specific option, use local `git help <command>`.
Project source-control, worktree settlement, delivery-target, and branch
governance take precedence over generic command availability.

## Knowledge Claims

| Claim ID                    | Kind             | Statement                                                                                                                                                                                                            | Confidence | Source refs                                                                       |
| --------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------- |
| `claim:git:model`           | fact             | Git stores blobs, trees, and commits; a commit references a tree and parent commits, forming project history.                                                                                                        | high       | `source:git:reference`                                                            |
| `claim:git:index`           | fact             | The index is the explicit staging boundary between working-tree content and the next commit.                                                                                                                         | high       | `source:git:user-manual`, `source:git:local-help`                                 |
| `claim:git:worktree`        | fact             | One repository can have a main worktree and linked worktrees that share repository data while keeping per-worktree HEAD and index state.                                                                             | high       | `source:git:worktree-doc`                                                         |
| `claim:git:branch-guard`    | fact             | Git normally refuses to add an existing branch to another worktree when that branch is already checked out.                                                                                                          | high       | `source:git:worktree-doc`                                                         |
| `claim:git:worktree-state`  | fact             | Linked worktrees share repository data while keeping per-worktree state such as `HEAD` and the index; filesystem isolation therefore does not eliminate shared ref, configuration, or semantic-integration concerns. | high       | `source:git:worktree-doc`, `source:git:config-doc`, `source:local:source-control` |
| `claim:git:worktree-list`   | fact             | `git worktree list --porcelain -z` is the preferred stable machine-readable inventory surface and exposes branch or detached state plus locked or prunable annotations.                                              | high       | `source:git:worktree-doc`                                                         |
| `claim:git:version-limit`   | observation      | The locally installed Git 2.39.3 `worktree add -h` lacks newer online-manual options such as `--orphan` and relative-path flags, so local help must gate version-sensitive commands.                                 | high       | `source:git:local-help`, `source:git:worktree-doc`                                |
| `claim:git:authority-limit` | decision-context | Local project governance requires exact base/push/PR target evidence and does not accept a remote name, branch, clean merge, or Orca lineage as delivery authority.                                                  | high       | `source:local:source-control`, `source:local:branch-governance`                   |
| `claim:git:machine-state`   | fact             | `git status --porcelain` and `git worktree list --porcelain` provide documented stable machine-readable forms; exact revisions still require explicit ref resolution.                                                | high       | `source:git:status-doc`, `source:git:worktree-doc`, `source:git:rev-parse-doc`    |

## Sources And Provenance

| Source ID                        | Authority           | Locator                                                                                                          | Revision or observation                         | Supports                                                                                                                         | Limitations                                                                              |
| -------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `source:git:reference`           | primary-external    | [Git reference](https://git-scm.com/docs/git)                                                                    | official online docs observed 2026-08-12        | `claim:git:model`                                                                                                                | Online documentation can be newer than the installed binary.                             |
| `source:git:user-manual`         | primary-external    | [Git User Manual](https://git-scm.com/docs/user-manual)                                                          | official online docs observed 2026-08-12        | `claim:git:index`                                                                                                                | Broad tutorial, not project policy.                                                      |
| `source:git:worktree-doc`        | primary-external    | [`git-worktree` documentation](https://git-scm.com/docs/git-worktree)                                            | official online docs observed 2026-08-17        | `claim:git:worktree`, `claim:git:branch-guard`, `claim:git:worktree-state`, `claim:git:worktree-list`, `claim:git:version-limit` | Check local help for version-specific flags.                                             |
| `source:git:config-doc`          | primary-external    | [`git-config` documentation](https://git-scm.com/docs/git-config)                                                | official online docs observed 2026-08-17        | `claim:git:worktree-state`                                                                                                       | Worktree-specific configuration requires an extension and may exclude older Git clients. |
| `source:git:status-doc`          | primary-external    | [`git-status` documentation](https://git-scm.com/docs/git-status)                                                | official online docs observed 2026-08-12        | `claim:git:machine-state`                                                                                                        | Status is filesystem/index state, not ownership or validity.                             |
| `source:git:rev-parse-doc`       | primary-external    | [`git-rev-parse` documentation](https://git-scm.com/docs/git-rev-parse)                                          | official online docs observed 2026-08-12        | `claim:git:machine-state`                                                                                                        | A resolved object ID does not select a delivery target.                                  |
| `source:git:local-help`          | runtime-observation | `git --version`, `git help -a`, and `git worktree add -h`                                                        | Git 2.39.3 (Apple Git-146), observed 2026-08-17 | `claim:git:index`, `claim:git:version-limit`                                                                                     | Machine-specific and subject to upgrade.                                                 |
| `source:local:source-control`    | owner-document      | [Source Control Governance](../../agent-loop/work/shared-worktree-coordination/source-control-governance.md)     | current branch revision                         | `claim:git:authority-limit`, `claim:git:worktree-state`                                                                          | Project-specific workflow.                                                               |
| `source:local:branch-governance` | owner-document      | [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md) | current branch revision                         | `claim:git:authority-limit`                                                                                                      | Provider delivery evidence is separate from Git.                                         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `source-control and installed-tool reviewer`
- Method: `official concept/worktree docs, installed version/help observation, local delivery-governance reconciliation`
- Residual uncertainty: `online documentation may describe options added after local Git 2.39.3`

## Capability Map

| Capability family         | Read or write effect            | Representative surface                                   | Preconditions/evidence                                           | Project use                                                     |
| ------------------------- | ------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| object/history inspection | read                            | `status`, `diff`, `show`, `log`, `cat-file`, `rev-parse` | exact repo/ref/path                                              | freeze baselines, inspect candidates, derive immutable evidence |
| staging and commit        | local mutation                  | `add`, `restore --staged`, `commit`                      | explicit paths, reviewed staged diff, commit owner               | create one bounded history step after validation                |
| refs and branches         | local/shared ref mutation       | `branch`, `switch`, `tag`, `update-ref`                  | exact current/target refs and worktree inventory                 | isolate a delivery slice and retain accepted commits            |
| linked worktrees          | checkout/admin mutation         | `worktree list/add/lock/move/remove/repair/prune`        | actual base commit, path, branch availability, settlement        | isolate writers without disturbing another checkout             |
| history integration       | local history mutation          | `merge`, `cherry-pick`, `rebase`, `revert`               | accepted commit set/order, clean integration owner, policy       | integrate or reverse reviewable contributions                   |
| remote exchange           | external ref mutation           | `fetch`, `push`, `pull`, `remote`, `ls-remote`           | exact URL/refspec/auth and delivery target                       | observe remote state and publish an accepted head ref           |
| diagnostics/recovery      | read or potentially destructive | `fsck`, `reflog`, `bisect`, `rerere`, `reset`, `clean`   | recovery plan, exact targets, owner approval for destructive use | investigate corruption/regression; preserve user work           |

## Project Use

1. Freeze repository, branch, HEAD/tree, porcelain status/digest, remote URLs,
   and intended target before mutation.
2. Keep working tree, index, local commit, remote ref, pull request, CI, and
   acceptance as distinct states.
3. Stage explicit owned paths and inspect the staged diff. A clean working tree
   says nothing about semantic validity.
4. Use linked worktrees to isolate filesystem state, then separately reconcile
   shared schemas, public contracts, branch refs, plans, and other semantic
   conflict domains.
5. Build automation from `git worktree list --porcelain -z`; do not parse the
   human table, directory names, or `.git/worktrees/**` directly.
6. Treat `lock` as protection from pruning/move/removal, not as a writer claim
   or lifecycle lock. Use worktree-specific Git configuration only after a
   compatibility decision for every client that accesses the repository.
7. Before push/PR delivery, freeze the exact base commit, head repo/branch,
   push URL, PR repo/base, accepted commits, integration owner, and checks.
8. Query the provider for an existing matching PR and its checks; Git cannot
   supply that evidence.

## Version And Freshness

The local binary is Git 2.39.3 (Apple Git-146). Official online docs can track a
newer release. Refresh installed help and this profile after an upgrade, when a
command rejects an option, or before using newer worktree/config/transport
features. Stable porcelain/`-z` formats are preferred for automation where the
command documents them.

## Failure And Recovery Boundaries

- `reset`, `clean`, forced worktree removal, forced ref updates, rebases of
  published history, and broad restore operations can discard or obscure work;
  require explicit targets and authorization.
- Do not use stash or destructive cleanup to bypass unknown ownership.
- Preserve orphaned commits through a reachable ref before recovery or
  retirement.
- On target/base drift, fence the contribution and revalidate; a text-clean
  merge is not semantic acceptance.
- A successful push does not prove PR creation, checks, review, merge, or
  deployment.

## Relationships

- `knowledge:tool:orca-cli`
- `knowledge:tool:github`
- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:architecture:characteristics-tradeoffs`
- [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)
- [Semantic Contribution Integration Governance](../../agent-loop/work/semantic-contribution-reconciliation/semantic-contribution-integration-governance.md)

## Retrieval Cues

`Git`, `commit`, `index`, `staging`, `branch`, `worktree`, `remote`, `fetch`,
`push`, `merge`, `cherry-pick`, `rebase`, `reset`, `clean`, `delivery target`,
`PR`, `orphaned commit`.

## Unknowns And Conflicts

Local Apple Git packaging can differ from the latest upstream documentation.
Provider PR semantics, required checks, permissions, and Orca lineage are not
Git object-model facts and must come from their owning systems.

## Invalidation And Refresh

Refresh on Git upgrade, project workflow/remote change, branch governance
change, or an observed command/document mismatch. Re-verify exact refs and URLs
for every delivery operation regardless of page freshness.

## Non-Authority Boundary

This profile does not authorize staging, commit, branch/ref mutation,
integration, push, destructive recovery, worktree removal, PR creation, or
merge.

## Change History

- 2026-08-12: Captured Git concepts, capability/effect boundaries, local
  version limits, and project delivery use.
- 2026-08-12: Added stable machine-state discovery sources and relationships
  to the GitHub and external-tool context profiles.
- 2026-08-17: Added worktree shared/private-state boundaries, stable inventory
  guidance, configuration limits, and the installed-version capability gap.
