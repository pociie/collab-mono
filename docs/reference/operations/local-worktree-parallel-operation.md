# Local Worktree Parallel Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:local-worktree-parallel-management`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab local Git/Orca worktrees and their GitHub delivery projections`
- Owners: `worktree lifecycle, source-control, and integration owners`
- Tags: `Git, GitHub, Orca, worktree, parallel-work, inventory, settlement, lifecycle`
- Last reviewed: `2026-09-05`
- Review cadence: `30 days or on Git, Orca, GitHub, branch-flow, or worktree-contract change`
- Content revision: `Git 2.39.3 and Orca 1.4.183 observations composed with current repository contracts`
- Projection profile ref: `projection:local-worktree-parallel-management/v1`

## Summary

Git worktrees are local Git checkouts, not a GitHub worktree feature. GitHub
sees branches, commits, pull requests, reviews, and checks; Orca tracks managed
workspace lineage, comments, card status, terminals, and agent activity. Manage
parallel work by joining those independent views through exact repository,
worktree, branch, base, commit, and delivery identities. Never infer ownership
or completion from one view alone.

The project default is one verified Task Root Worktree with concurrent readers
and conflict-free scoped writers. Each writer owns exact read/write paths,
semantic domains, mutable resources, generated-output groups, and a Tool effect
class through an atomic claim. Git index/ref, integration, workspace-global,
and other shared-resource effects remain serialized. Use a Delegated Child
Worktree only for the closed collision, recovery, base, tooling, or availability
reasons defined by worktree lifecycle governance.

## Scope And Applicability

Use this page to create, inspect, resume, reconcile, integrate, preserve, and
retire local Collab worktrees. It applies to Orca-managed checkouts and uses
plain Git as the repository source of truth. For unmanaged repositories, omit
the Orca projection but retain the Git, lifecycle, and delivery checks.

This page does not authorize task routing, new parallel writers, Git mutation,
Orca mutation, push, PR creation, merge, branch deletion, or worktree removal.
Those effects require their owning plan, preflight, settlement, branch, and
provider decisions.

## Composition Purpose

- Objective: make concurrent local work understandable and safely manageable
  without treating directories, cards, branches, or terminals as authority.
- Intended consumers and use: coordinators, source workers, reviewers, and
  integration owners planning or operating a bounded worktree slice.
- Target refs and revisions: Git 2.39.3 local surface, Orca 1.4.183 local
  surface, current Collab worktree/source-control contracts, and current GitHub
  branch/PR documentation.
- Risk class and failure concerns: high; wrong-base work, overlapping writers,
  lost dirty state, stale PR projections, and premature cleanup can lose or
  misattribute work.
- Context budget: this page plus the selected phase plan, exact local envelope,
  and only the contract sections required by the current lifecycle boundary.
- Work kind and phase: investigation and planning; execution requires a fresh
  operation-specific admission.
- Required consumer capabilities: `tooling/source-collaboration`,
  `tooling/workspace-agent-operations` when Orca state is involved, and the
  source-collaboration hosted-operation capability when delivery state is
  involved.

## Projection Binding

- Record kind: `knowledge-projection/v1` profile.
- Projection identity and revision policy:
  `projection:local-worktree-parallel-management/v1`; refresh whenever a named
  tool or owner contract changes.
- Authority policy and governing scope: worktree lifecycle, source-control,
  shared-worktree coordination, branch-operation, and GitHub integration-flow
  owners retain authority.
- Source snapshots: the source table below plus current live tool observations
  in a runtime-only Local Execution Envelope.
- Phase view: inventory -> classify -> operate -> validate/integrate -> settle
  -> retire or retain.
- Integrity evidence: reusable profile; each execution binds exact content
  digests and mutable selectors separately.

## Knowledge Claims

| Claim ID                                 | Origin           | Epistemic kind     | Project roles                  | Source authority                    | Normativity | Lifecycle/freshness       | Overrideability | Statement                                                                                                                                                         | Confidence | Source/input refs                                                                         |
| ---------------------------------------- | ---------------- | ------------------ | ------------------------------ | ----------------------------------- | ----------- | ------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `claim:local-worktree:layer-separation`  | composed         | inference          | all                            | project and tool owners             | normative   | current                   | owner-only      | Git checkout state, Orca workspace state, runtime lifecycle, and GitHub delivery state are separate axes that must be reconciled.                                 | high       | `source:local:git-profile`, `source:local:orca-profile`, `source:local:worktree-contract` |
| `claim:local-worktree:git-capability`    | Git              | fact               | operator                       | primary external                    | informative | observed 2026-08-17       | prohibited      | Git can add, list, lock, move, prune, remove, repair, and unlock linked worktrees; local option support depends on installed Git.                                 | high       | `source:git:worktree`                                                                     |
| `claim:local-worktree:stable-inventory`  | Git              | fact               | operator, automation           | primary external                    | normative   | current                   | owner-only      | Automation should consume `git worktree list --porcelain -z`, not the human table or `.git/worktrees/**`.                                                         | high       | `source:git:worktree`, `source:local:git-profile`                                         |
| `claim:local-worktree:lock-limit`        | composed         | inference          | operator                       | primary external plus project owner | normative   | current                   | owner-only      | Git worktree lock prevents pruning/move/removal; it is not a writer lease, task claim, or lifecycle settlement.                                                   | high       | `source:git:worktree`, `source:local:worktree-contract`                                   |
| `claim:local-worktree:scoped-writers`    | project contract | procedure          | coordinator, writer            | owner document                      | normative   | current                   | prohibited      | A verified Task Root may admit concurrent readers and writers with disjoint path, semantic-domain, mutable-resource, generated-output, and Tool-effect claims.    | high       | `source:local:worktree-contract`, `source:local:agent-workflow`                           |
| `claim:local-worktree:semantic-conflict` | project contract | procedure          | coordinator, integration owner | owner document                      | normative   | current                   | prohibited      | Different paths and worktrees can still conflict through schemas, public contracts, manifests, generated resources, plans, or integration targets.                | high       | `source:local:worktree-contract`                                                          |
| `claim:local-worktree:atomic-admission`  | Git and project  | fact and procedure | coordinator, writer            | primary external plus owner         | normative   | fresh claim required      | prohibited      | An allowed report-only preflight becomes write admission only after an expected-old Git ref update atomically acquires the repository-shared claim.               | high       | `source:git:update-ref`, `source:local:worktree-contract`                                 |
| `claim:local-worktree:commit-handoff`    | Git and POSIX    | fact and inference | writer, integration owner      | primary external plus owner         | normative   | current                   | prohibited      | A bounded commit and three-way integration preserve parent/provenance/conflict evidence; `cp` or atomic rename is a filesystem update, not source integration.    | high       | `source:git:cherry-pick`, `source:git:merge`, `source:posix:rename`                       |
| `claim:local-worktree:github-boundary`   | GitHub           | fact and inference | delivery owner                 | primary external plus project owner | normative   | provider reread required  | owner-only      | GitHub PR base/head/check state is delivery evidence; it does not reveal local dirty state, Orca lineage, or work ownership.                                      | high       | `source:github:pr`, `source:github:checks`, `source:local:integration-flow`               |
| `claim:local-worktree:retirement`        | project contract | procedure          | lifecycle owner                | owner document                      | normative   | fresh settlement required | prohibited      | Retirement requires clean Git state, reachable contribution evidence, settled lifecycle/resources, and reconciled provider state before separate removal effects. | high       | `source:local:settlement`, `source:local:worktree-contract`                               |
| `claim:local-worktree:projection`        | Orca             | procedure          | operator                       | owner document                      | advisory    | runtime reread required   | owner-only      | Orca display name, comment, and card status should describe current work and checkpoint, but stale projections trigger reconciliation rather than completion.     | high       | `source:local:orca-profile`                                                               |

## Sources And Provenance

| Source ID                        | Authority          | Locator                                                                                                                                                                                                                                                                                                                                                                                                         | Revision or observation                                          | Supports                                             | Limitations                                                |
| -------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| `source:git:worktree`            | primary external   | [Git worktree documentation](https://git-scm.com/docs/git-worktree)                                                                                                                                                                                                                                                                                                                                             | official docs observed 2026-08-17; local Git 2.39.3 help checked | capability, stable inventory, state sharing, cleanup | Online docs include options absent from local 2.39.3.      |
| `source:git:config`              | primary external   | [Git configuration documentation](https://git-scm.com/docs/git-config)                                                                                                                                                                                                                                                                                                                                          | official docs observed 2026-08-17                                | common versus worktree-specific configuration        | Enabling extensions can make older clients incompatible.   |
| `source:git:update-ref`          | primary external   | [Git update-ref documentation](https://git-scm.com/docs/git-update-ref)                                                                                                                                                                                                                                                                                                                                         | official docs observed 2026-08-17                                | expected-old ref update and transactions             | Ref atomicity does not validate project claim semantics.   |
| `source:git:cherry-pick`         | primary external   | [Git cherry-pick documentation](https://git-scm.com/docs/git-cherry-pick)                                                                                                                                                                                                                                                                                                                                       | official docs observed 2026-08-17                                | commit-preserving three-way integration              | Conflicts still require authorized reconciliation.         |
| `source:git:merge`               | primary external   | [Git merge documentation](https://git-scm.com/docs/git-merge)                                                                                                                                                                                                                                                                                                                                                   | official docs observed 2026-08-17                                | merge-base and three-way conflict evidence           | A clean merge is not semantic acceptance.                  |
| `source:posix:rename`            | primary external   | [POSIX rename specification](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html)                                                                                                                                                                                                                                                                                                            | Issue 8 specification observed 2026-08-17                        | atomic filesystem name replacement boundary          | Does not carry Git parent, review, or conflict provenance. |
| `source:github:pr`               | primary external   | [Creating a pull request](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request) and [changing its base](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/changing-the-base-branch-of-a-pull-request)                                                                                                                                              | official docs observed 2026-08-17                                | explicit base/head and base-change consequences      | Provider state is mutable and must be reread.              |
| `source:github:checks`           | primary external   | [Status checks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/about-status-checks)                                                                                                                                                                                                                                         | official docs observed 2026-08-17                                | commit/PR check projection                           | Passing checks are not local ownership or acceptance.      |
| `source:github:branches`         | primary external   | [Viewing branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/viewing-branches-in-your-repository) and [deleting/restoring PR branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/deleting-and-restoring-branches-in-a-pull-request) | official docs observed 2026-08-17                                | active/stale branch views and provider cleanup       | A stale branch age is not a worktree retirement decision.  |
| `source:local:git-profile`       | reusable knowledge | [Git capability profile](../../../artifacts/knowledge/tools/git-capability-profile.md)                                                                                                                                                                                                                                                                                                                          | reviewed 2026-08-17                                              | Git semantics and limits                             | No action authority.                                       |
| `source:local:orca-profile`      | reusable knowledge | [Orca CLI capability profile](../../../artifacts/knowledge/tools/orca-cli-capability-profile.md)                                                                                                                                                                                                                                                                                                                | reviewed 2026-08-17                                              | managed workspace surface                            | Runtime handles and status must be fresh.                  |
| `source:local:worktree-contract` | owner document     | [Shared Worktree Coordination Contract](../../../artifacts/agent-loop/work/shared-worktree-coordination/contract.md)                                                                                                                                                                                                                                                                                            | current branch revision                                          | ownership, conflicts, integration, backpressure      | Report-only until separately promoted.                     |
| `source:local:settlement`        | owner document     | [Worktree Settlement Hook](../../../artifacts/gates/hooks/worktree-settlement/hook.json)                                                                                                                                                                                                                                                                                                                        | current branch revision                                          | reuse, recovery, retirement                          | Emits a decision; performs no effects.                     |
| `source:local:agent-workflow`    | owner document     | [Agent Workflow](../../operations/agent-workflow.md)                                                                                                                                                                                                                                                                                                                                                            | current branch revision                                          | repository entry/validation rules                    | Live state still requires reread.                          |
| `source:local:integration-flow`  | owner document     | [GitHub Organization And Integration Flow](./github-organization-and-integration-flow.md)                                                                                                                                                                                                                                                                                                                       | current branch revision                                          | base, target, PR, CI operation                       | Provider facts change over time.                           |

## Reusable Knowledge Inputs

- `tooling/source-collaboration`, current repository revision: Git/GitHub
  discovery, effect classification, worktree, integration, and non-authority
  boundaries.
- `tooling/workspace-agent-operations`, current repository revision: Orca/Codex
  workspace placement, lifecycle, and provider non-authority boundaries.
- `knowledge:operation:git-branching-promotion-strategies`, current repository
  revision: selected integration/promotion separation.
- Excluded: commercial agent-product comparisons and dynamic agent architecture;
  they are unnecessary for this local lifecycle procedure.

## Selection And Transformation

The projection selected primary Git/GitHub documentation, installed Git help,
the version-matched Orca guide, current capability profiles, and project owner
contracts. It deduplicates generic Git commands into lifecycle decisions and
keeps product/runtime observations out of durable selectors. The transformation
is lossy: current worktree counts, absolute paths, terminal handles, raw prompts,
and provider payloads were intentionally omitted.

## Operating Record

Each managed worktree view should join the following fields without collapsing
their meanings:

| Axis       | Required fields                                                                                          | Owner/source               | Never infer                              |
| ---------- | -------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------- |
| identity   | repository ID, exact worktree selector, task-root/parent IDs                                             | Orca plus runtime envelope | Git base from Orca lineage               |
| Git        | path class, branch/detached, full HEAD/tree, selected base ref/commit, porcelain digest, locked/prunable | Git                        | ownership or completion from clean state |
| work       | objective/phase revision, assignment owner, exact paths, semantic domains, predecessor                   | selected plan/runtime      | scope from directory or branch name      |
| lifecycle  | working/checkpointed/review/integration/retained/retirement decision and resource settlement             | canonical loop records     | completion from terminal or card status  |
| delivery   | head repository/branch, PR repository/base, PR/check/merge state                                         | GitHub/provider            | PR target from remote name or Git base   |
| projection | display name, concise comment, card status, linked work item                                             | Orca                       | authority from visibility metadata       |

Recommended lifecycle vocabulary is:

```text
planned -> prepared -> active -> checkpointed -> review_ready
        -> accepted -> integrated -> retained | retirement_ready -> retired
        -> blocked | recovery_required | ownership_unknown
```

Git, Orca, and GitHub values are mapped onto this vocabulary; they do not
independently advance it.

## 2026-08-17 Collision Review

The observed stall combined four independent failures: two source writers were
attached to one checkout; a generic ignored preflight packet was overwritten by
a later assignment; parent and child both edited `docs/reference/index.md`; and
the report-only preflight compared immediate targets but did not atomically
reserve the later integration family. A clean child and an idle terminal could
not prove ownership release. The child commit was therefore preserved and
fenced, the duplicate writer was stopped, and integration was rejected pending
contract correction and independent re-review.

The replacement rule is now explicit:

```text
settlement -> immutable assignment/HEAD scoped preflight
           -> atomic common-directory scope claim
           -> direct disjoint write OR isolated child for a closed reason
           -> serialized Git contribution -> independent review
           -> scope settlement/release -> integration-owner claim
           -> three-way integration when crossing worktrees
           -> widened validation -> integration settlement/release
```

`cp` is suitable for copying a prepared file inside one writer's already-owned
worktree, but not for handoff or integration. It has no expected-parent check,
merge base, candidate identity, review boundary, or conflict record. POSIX
`rename()` can make a same-filesystem name replacement atomic, but that atomicity
still describes a filesystem namespace update rather than a source-history
transaction. Use the reviewed commit as the handoff and `cherry-pick` or another
explicit three-way operation as the integration step.

## Operation Procedure

### 1. Inventory Without Mutation

Use the selected installed Orca command from its version-matched guide:

```sh
git worktree list --porcelain -z
git status --short --branch
git rev-parse HEAD
git rev-parse --git-common-dir
orca status --json
orca worktree current --json
orca worktree ps --json
```

For a large inventory, normalize output into records and show one row per
worktree with current lifecycle, last meaningful checkpoint, dirty/unknown
flags, delivery state, and exact next action. Do not expose absolute paths or
mutable handles in tracked artifacts.

### 2. Classify The Requested Work

| Condition                                                                                                                                 | Placement                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| read-only investigation on a frozen baseline                                                                                              | current Task Root, concurrent reader                                                             |
| one small bounded writer with attributable state                                                                                          | current Task Root after settlement and scoped preflight                                          |
| concurrent conflict-free scoped writer                                                                                                    | current Task Root when claim and runtime capacity permit                                         |
| path/domain/resource/output collision, different accepted base, broad/destructive tooling, checkpoint recovery, or availability isolation | Delegated Child Worktree with the exact closed reason, or serialize when isolation cannot help   |
| throwaway build/test at one commit and no source delivery                                                                                 | detached worktree only when installed Git supports the required flags and cleanup is predeclared |
| new independent delivery                                                                                                                  | new top-level worktree from the accepted remote base                                             |
| explicit stacked follow-up                                                                                                                | child lineage plus separately recorded parent Git commit and delivery predecessor                |

Different modules do not automatically justify different worktrees, and
different worktrees do not resolve overlapping plans, manifests, schemas,
generated registries, or integration targets. Classify the conflict and
serialize its shared resource when physical isolation cannot remove it.

### 3. Create Or Start Work

Inside an Orca-managed repository, prefer the version-matched Orca worktree
command so the checkout and its operational projection are created together.
Use an exact base decision separately:

```text
orca worktree create --name <work-item>-<slice> --no-parent --agent codex --prompt <runtime-private-brief> --json
orca worktree create --name <stacked-slice> --parent-worktree active --agent codex --prompt <runtime-private-brief> --json
```

Use `--no-parent` only for independent work. It controls Orca lineage, not Git
base. Omit `--base-branch` only when repository default-base policy is the
accepted Git decision; otherwise provide the exact accepted base supported by
the installed guide. Verify the returned full worktree ID and actual Git HEAD
before the agent starts. Keep prompts and mutable locators runtime-private.

Run settlement and preflight with unique ignored packet names containing the
assignment and baseline HEAD. After an allowed decision, acquire the shared
claim before the first source write:

```sh
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_claim_registry.py \
  acquire --repo-root . --input <assignment-head-claim.json>
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_claim_registry.py \
  list --repo-root .
```

The local-only `refs/collab/worktree-claims/v1` ref is shared by linked
worktrees through Git's common directory. Do not push it. Claim v1 compares
exact paths and semantic domains across the entire common directory; a caller's
repository, family, or target label cannot suppress comparison. Acquisition
reruns the referenced preflight after verifying its SHA-256, current HEAD, and
resolved target. A lost compare-and-swap returns to classification instead of
writing.

These aggregate paths are fan-in-only under the current policy and remain out
of worker claims:

| Path                                                                    | Writer            |
| ----------------------------------------------------------------------- | ----------------- |
| `artifacts/knowledge/index.md`                                          | integration owner |
| `artifacts/loop-architecture/registry/reusable-artifact-inventory.json` | integration owner |
| `artifacts/loop-architecture/registry/by-reusable-artifact-kind.md`     | integration owner |
| `docs/reference/index.md`                                               | integration owner |

Workers return an index intent with the bounded commit. The integration owner
reconciles and applies it after contribution ordering is known.

### 4. Keep The Projection Current

Use a task-oriented display name and a concise comment in this form:

```text
<current outcome>; <checkpoint/commit>; <validation>; <next gate or blocker>
```

Update the comment only after a meaningful state change such as baseline,
checkpoint, validation, handoff, blocker, PR, merge, or retirement readiness.
Set `workspaceStatus` from the owning lifecycle decision, not from activity.
Suggested mappings are `todo` for prepared, `in-progress` for active,
`in-review` for review or integration waiting, and `completed` only after the
project completion axes are reconciled. Preserve an explicit blocker in the
comment because card status has no blocked value.

### 5. Validate And Integrate

Before review or integration, rerun shared-worktree preflight against one frozen
baseline. Reviewers remain read-only. The integration owner verifies exact
candidate commit, parent, changed paths, semantic domains, target HEAD,
predecessors, validation, and current GitHub target/check state. A clean merge
or passing check is evidence, not semantic acceptance.

After acceptance, settle and release the child worker claim. The parent
integration owner then acquires its own claim for the accepted paths and fan-in
intents before target mutation. If another claim wins between those operations,
record it as the integration predecessor and stop; never cherry-pick under a
claim whose worktree identity is still the child.

Integration-owner admission is stricter than worker admission: the current
full symbolic ref and HEAD must equal the verified target, while the task-root
selector receipt must name the physical checkout path. Release re-resolves the
stored target ref and requires it to equal the settled current HEAD. Two
branches pointing to the same starting commit are therefore not interchangeable.

For a stacked follow-up, do not retarget or publish merely because the local
child is clean. First settle the parent delivery, then refresh the accepted
`integration` base, re-evaluate the stack, and record whether to preserve,
rebase/rework, or supersede the child. Changing a GitHub PR base can remove
timeline commits and make review comments outdated, so it is a separate
reviewed effect.

### 6. Settle, Retain, Or Retire

Run settlement before reuse, interruption recovery, ref change, abandonment,
integration, or retirement. Retirement requires all of the following:

- Git state is clean and generated effects are settled;
- every contribution is integrated, superseded, or reachable through an
  explicitly retained ref;
- writer claims, lifecycle events, terminals, processes, ports, and external
  effects are released, transferred, or reconciled;
- descendant worktrees are settled bottom-up;
- provider PR/branch state is reread and any cleanup dependency is known;
- a separate exact-target removal decision exists.

Release the atomic claim only with a stable settlement input ref and SHA-256.
The adapter reruns settlement and verifies the claim assignment, physical
worktree identity, exact paths/domains, current candidate, and accepted or
integrated role state. The release input includes the original owner token; the
registry stores only its digest.

Use `git worktree prune --dry-run` only to inspect stale administrative entries.
Do not use force removal, manual directory deletion, branch deletion, or prune
as a substitute for settlement. GitHub's stale-branch view and Orca's completed
card are discovery aids, not retirement authority.

## Operational Views And Metrics

The first operator view should group worktrees by required next action:

- `write_allowed`: clean, owned, admitted active slice;
- `read_only`: review/investigation or unresolved writer ownership;
- `review_or_integration_wait`: accepted candidate waiting on bounded capacity;
- `recovery_required`: dirty/unattributed, wrong base, stale target, or lifecycle
  divergence;
- `retention_required`: contribution must remain reachable;
- `retirement_ready`: every settlement axis accepted;
- `unknown`: missing Git, Orca, lifecycle, or provider evidence.

Measure WIP by lifecycle state, age since meaningful checkpoint, unresolved
ownership, review/integration queue age, target/contract drift, and retirement
lead time. Do not rank people/agents, treat terminal counts as work, or use raw
retained-worker/Task totals as phase state.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `current documentation owner; independent execution review still required`
- Method: `official Git/GitHub documentation, installed Git help, version-matched Orca guide, local read-only inventory, and owner-contract reconciliation`
- Residual uncertainty: `future automation schema, GitHub provider availability, and Orca card-state drift require a shadow pilot before enforcement`

## Evaluation And Feedback

For each pilot, sample clean active, dirty active, wrong-base, review-waiting,
retained, and retirement-ready cases. Compare the proposed next action with an
independent human/authorized review. Record false-safe, false-block, unknown,
and stale-projection rates. A false-safe ownership or retirement decision blocks
promotion; repeated ambiguity should become a contract field or regression
fixture.

## Execution-context Boundary

Coordinators and lifecycle operators may derive a consumer-specific
`execution-context/v1` from the exact Projection revision. They may compress
source prose and omit irrelevant capability families, but must retain exact
scope/non-scope, owner contracts, unknowns, stop conditions, validation, and
freshness triggers. Runtime paths, worktree IDs, handles, prompts, transcripts,
credentials, and raw provider payloads stay in `.collab/memory/**` or another
approved private execution envelope.

## Relationships

- [Local Worktree Operation Roadmap](../../plan/agent-operation/local-worktree-operation/00-roadmap.md)
- [Worktree Lifecycle Governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)
- [Shared Worktree Coordination Contract](../../../artifacts/agent-loop/work/shared-worktree-coordination/contract.md)
- [Worktree Lifecycle And Recovery Contract](../../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-recovery-contract.md)
- [Branch Operation Governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)
- [GitHub Organization And Integration Flow](./github-organization-and-integration-flow.md)

## Retrieval Cues

`GitHub worktree`, `git worktree`, `Orca worktree`, `parallel local work`,
`worktree inventory`, `worktree status`, `wrong base`, `dirty checkout`,
`stale branch`, `retire worktree`, `worktree cleanup`, `stacked follow-up`.

## Unknowns And Conflicts

- GitHub has no local worktree object; any UI joining local worktrees to PRs is
  a project/Orca projection and can be incomplete.
- Installed Git 2.39.3 does not expose every option in the current online Git
  manual. Local help wins for commands; project policy still wins for use.
- Orca card/comment and terminal state may be stale or diverge from canonical
  lifecycle state; missing provider data remains `unknown`, never clean/closed.
- The current repository has substantial retained-worktree history, but mutable
  counts and absolute paths were intentionally excluded from this durable page.

## Invalidation And Refresh

Refresh on Git/Orca upgrade; GitHub API or branch-flow change; worktree,
settlement, source-control, or lifecycle contract change; new worktree UI or
inventory implementation; repeated wrong-base/cleanup incident; or a 30-day
review boundary. A stale page supports discovery only and cannot justify a
mutation.

## Non-Authority Boundary

This page cannot assign work, admit a writer, create or remove a worktree,
change Git refs/config, update Orca metadata, push a branch, create/retarget/
merge a PR, delete a provider branch, release a worker, or declare completion.

## Change History

- 2026-08-17: Published the first project-purpose Git/Orca/GitHub worktree
  operating projection and lifecycle procedure.
- 2026-08-17: Added incident containment, Git-ref CAS admission,
  integration-owner fan-in paths, and commit-based handoff guidance.
