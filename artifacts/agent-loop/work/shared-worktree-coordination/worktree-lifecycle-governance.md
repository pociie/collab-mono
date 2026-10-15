# Worktree Lifecycle Governance

## Purpose

This document governs how a repository worktree is selected, used, paused,
recovered, integrated, and retired while several chat sessions, agents, or
worktrees may remain active.

It complements [Source Control Governance](source-control-governance.md),
[Runtime Work Session Governance](../session-handoff-resume/runtime-work-session-governance.md), and
the [Shared Worktree Coordination Contract](./contract.md).
Those documents continue to own Git safety, canonical session facts, and
cross-worktree conflict ordering. This document connects them into one
worktree lifecycle without making a Git checkout, an Orca card, or a chat
session authoritative by itself.

## Operating Outcome

Before a writer starts or resumes, answer one question from current evidence:

```text
may this assignment continue in the observed worktree?
  -> yes: acquire one conflict-free scoped claim and refresh its checkpoint
  -> shared resource conflict: serialize that resource or integration lease
  -> different base or isolatable broad/destructive effect: select a child
  -> no, ownership is unknown: fence mutation and resolve ownership
  -> no, lifecycle diverged: reconcile canonical facts before source work
```

Generated runtime clients, registries, schemas, and other tool outputs are
filesystem effects even when Git ignores them. Runtime necessity does not make
them committed source: the assignment records whether they are reproducible
ignored output, non-reproducible evidence, or explicitly tracked source.

## Task-Root-First Topology

The **Task Root Worktree** is the one explicitly selected worktree for a task;
it is the default surface for the coordinator, researchers, conflict-free
scoped source writers, read-only validators, and a serialized integration
owner. These are separate terminals or dispatches in the same worktree, not
reasons to create children.
A **Delegated Child Worktree** is an exception-only isolated descendant: use it
only for actual concurrent-writer isolation, a different accepted Git base,
broad/destructive tooling isolation, immutable-checkpoint recovery, or
long-running availability isolation. Semantic and shared-resource conflicts
serialize even across worktrees; use a child only when physical isolation
removes the collision. Role, model, review, research, convenience, ordinary
commits, and ordinary cross-module scope are not child reasons; unknown
ownership stops.

**Vertical Integration** accepts an already-reviewed child only into its direct
parent. **Subtree Acceptance** means every leaf contribution and claim beneath
that parent has settled bottom-up. **Horizontal Integration** is task-root-only
fan-in and may push or create/update an external PR only under an explicit Git
delivery contract. Orca organizational lineage, Git base/HEAD lineage,
task/dispatch lineage, and semantic contribution lineage are independent facts;
none may be inferred from another.

Use an exact non-empty `id:` or `path:` worktree selector and worker-start
receipt to prove the requested root. `current`, `active`, empty, and other
ambiguous selectors are forbidden where the coordinator is attached elsewhere;
any selector/receipt mismatch fences mutation. At most
three active delegated children are allowed, normally at depth 1. The closed
child reasons are an isolatable writer collision, different accepted Git base,
broad/destructive tooling, immutable checkpoint recovery, and long-running
availability; depth 2 permits only the
broad/destructive or immutable-recovery reasons, never fan-out. A root or parent cannot
promote, integrate horizontally, retire, abandon, or deliver while any
descendant is active, unknown, unreviewed, claim-owning, or unsettled.

Each child record names its task root, direct parent, depth, closed reason code,
parent checkpoint ref/HEAD/digest, selected Git base ref/full commit, actual
child HEAD, exact path/domain claims, predecessor, validator, and integration
owner. Base and checkpoint are separately evidenced even when their commits
truthfully match. A child may vertically integrate an accepted leaf into its
direct parent only; it cannot horizontally fan in, push, or open/update a PR.

The default is not to prohibit useful work in the current checkout. The
default is to prove that the current checkout is the correct execution
surface. A current checkout may host multiple writers when every dirty path is
attributed and their read/write paths, semantic domains, mutable resources,
generated-output groups, and tool effects are conflict-free. Broad claims,
unknown owners, different bases, and effects that cannot be serialized safely
route the assignment away from the checkout.

## Separate State Axes

Never collapse these state axes into one `done` or `active` label:

| Axis             | Examples                                                        | Authority                      |
| ---------------- | --------------------------------------------------------------- | ------------------------------ |
| Git worktree     | clean, dirty, conflicted, detached, target drift                | observed Git state             |
| Contribution     | working, committed unreviewed, accepted, integrated, superseded | accepted delivery facts        |
| Work session     | active, paused, blocked, interrupted, completed                 | canonical session ledger       |
| Assignment       | queued, running, waiting, failed, cancelled, completed          | canonical assignment lifecycle |
| Control plane    | terminal working/done, task status, workspace card, comment     | non-authoritative evidence     |
| External effects | none, pending, settled, unknown                                 | accepted effect receipts       |

A commit does not complete a session. A terminal exit does not release a
claim. A workspace card marked complete does not prove integration. A clean
worktree does not prove that its contribution is reachable. A stale comment
does not change Git state.

## Current Worktree Eligibility

A writer may continue in the observed worktree only when all of these facts
are true:

- every active writer owns an atomic exact-scope claim;
- every dirty path has a current owner;
- the proposed exact write and read sets do not overlap dirty paths owned by
  another assignment;
- no other assignment claims an overlapping write/read path, semantic domain,
  mutable resource, or generated-output group;
- Git index/ref and other workspace-global effects have an exclusive lease;
- the observed HEAD and dirty-state digest match the accepted checkpoint;
- canonical and projected lifecycle state agree;
- no external effect has an unknown outcome;
- the assignment authority, validation, and stop conditions remain current;
- the work has a bounded checkpoint and recovery policy.

Read-only inspection may continue when write eligibility is unresolved, as
long as the inspection does not run mutating formatters, fix commands,
generators, setup hooks, or tests with write side effects.

## Isolated Child Routing

Create or select an isolated child when:

- dirty ownership or scope isolation cannot be established;
- another tracked writer owns an overlapping path, dependency, domain,
  generated output, or mutable resource that cannot be serialized;
- a broad or destructive effect cannot be bounded by an exclusive lease;
- the current integration checkout must remain available for fan-in;
- the writer needs a different accepted base or governing-contract revision;
- a requirement change preserves the current contribution but starts a new
  plan generation.

Record Orca lineage and Git lineage separately. A parent worktree id describes
workspace organization; it does not prove the child's Git base. After child
creation, verify its actual full HEAD against the selected base commit before
dispatch.

Use an explicit integration predecessor when the child is stacked on an
accepted but not yet integrated contribution. Do not conceal the dependency by
describing the child as independent.

## Multiple Chat Sessions

Two chats may observe the same worktree, but they must not become concurrent
writers by accident.

- A second chat defaults to read-only discovery.
- Starting a terminal or receiving a prompt does not acquire source claims.
- A new chat becomes a writer after it acquires a conflict-free exact claim;
  overlapping claims still require checkpoint, release, transfer, or child
  isolation.
- A normal transfer uses the Session Handoff And Resume contract.
- If the prior chat ended without a sealed handoff, use an observer-generated
  interruption snapshot and Worktree Settlement. Do not invent the prior
  agent's intent or completion.
- Reusing the same worktree still requires HEAD, dirty digest, lifecycle, and
  external-effect freshness checks.
- A provider continuation token, terminal handle, Task id, or worktree comment
  is evidence, not resume authority.

## Checkpoint Boundaries

Record generated effects that may be invisible to `git status`: producer
assignment and command, source HEAD, output roots, ignore/tracking policy,
reproducibility, settlement policy, current state, and evidence refs. Before a
checkout, switch, rebase, reset, or equivalent ref change, require every
present effect to be removed, checkpointed, or committed according to that
policy. Otherwise a destination ref can expose an ignored output as anonymous
untracked work and sever it from the producing assignment.

Capture a worktree-aware checkpoint:

- before writer activation;
- after the first mutation and after each meaningful output boundary;
- before and after mutating generators or migrations;
- before validation when validation can modify files;
- before and after commit creation;
- before and after integration;
- before context compaction, chat handoff, pause, cancellation, or expected
  terminal shutdown;
- immediately after interruption is detected;
- before rollback, abandonment, or retirement.

The checkpoint records full HEAD and tree refs, base and target refs, staged,
unstaged, and untracked path manifests, a dirty-state digest, exact ownership,
session and control-plane refs, validation, external effects, and continuation
material. Sensitive untracked content is referenced only through an accepted
classified content store; it is never copied into a checkpoint report by
default.

## Interrupted And Unfinished Work

Classify the observed result before acting:

| Condition                               | Classification                 | Next safe action                                            |
| --------------------------------------- | ------------------------------ | ----------------------------------------------------------- |
| Clean, no contribution                  | empty interrupted worktree     | settle lifecycle, then retire                               |
| Dirty, owner known                      | interrupted dirty contribution | safety checkpoint, then resume, transfer, fork, or preserve |
| Dirty, owner unknown                    | dirty unowned                  | quarantine and resolve ownership                            |
| Bounded commit, no reviewer             | orphaned contribution          | preserve commit and perform read-only review                |
| Accepted commit, not integrated         | integration pending            | recheck target drift and predecessors                       |
| Integrated output, lifecycle incomplete | lifecycle divergence           | reconcile ledger; do not reimplement                        |
| External effect unknown                 | uncertain outcome              | reconcile the effect before retry                           |
| Requirement superseded the slice        | preserved supersession         | fence successors and start a new plan generation            |

Interruption is not failure. Requirement-driven pause, contract drift, and
operator-requested transfer do not consume an implementation retry budget.

## Recovery And Rollback

Rollback is a recovery plan, not a destructive Git shortcut.

```text
fence mutation
  -> select an explicit recovery anchor
  -> inspect current drift
  -> create a safety checkpoint
  -> obtain required authority
  -> execute bounded restore or compensation
  -> revalidate
  -> append outcome and new recovery epoch
```

Prefer `fork_from_checkpoint` when unrelated drift exists or preservation is
requested. `restore_owned_paths` is limited to digest-bound owned resources.
Published history uses a bounded revert or compensating commit rather than
history rewrite. Database, deployment, message, and provider effects use their
own idempotent compensators and operator gates.

Never remove a worktree to implement rollback. Never use reset, clean, branch
deletion, or worktree removal to settle unknown ownership.

## Settlement And Retirement

A worktree is retirement-ready only when:

- Git status is clean;
- no active writer, task-owned process, port, tunnel, or terminal remains;
- every claim is released or explicitly transferred in canonical facts;
- external effects are settled;
- the contribution is integrated, explicitly superseded, or reachable through
  a retained branch, tag, or remote ref;
- review and integration predecessors are settled;
- canonical and projected lifecycle state agree;
- parent and child worktree relationships have no hidden unfinished successor.

Terminal release, claim release, contribution retention, and worktree removal
are four separate operations. Record each one.

Use the following provider-resource combinations without collapsing their
axes:

| Dispatch            | Terminal | Release outcome           | Classification             |
| ------------------- | -------- | ------------------------- | -------------------------- |
| active              | present  | not attempted             | active owned resource      |
| terminal            | present  | pending or unknown        | settlement blocking        |
| terminal            | absent   | accepted                  | released only with receipt |
| stopped or inactive | absent   | rejected                  | lifecycle divergence       |
| terminal            | absent   | explicit retained receipt | intentional retention      |

`worker-stop` is containment and terminal closure is a liveness observation;
neither creates completion, release, or claim-settlement evidence. A release
rejected because its Dispatch is inactive remains divergence even when the
terminal is absent. Reclassify it as stale provider metadata only after an
owner-bound reconciliation proves no live process or claim, preserves the
rejection receipt, and names a wake condition. Unknown release or terminal
state always blocks retirement.

`abandon_preserving_evidence` is a terminal contribution disposition, not
permission to delete dirty state. Preserve an approved checkpoint, retained
ref, or classified artifact before lifecycle closure.

## Improvement Feedback

Operational problems must improve the smallest reusable control that could
have prevented recurrence.

1. Record a closed problem fingerprint and evidence refs.
2. Classify whether the gap belongs to documentation, a contract field, a
   hook trigger, a checker, a runtime adapter, or a product invariant.
3. Add a failing fixture before strengthening an automated rule.
4. Keep the rule report-only until false positives and recovery behavior are
   understood.
5. Promote only with a named owner, migration path, rollback path, and explicit
   decision.

Examples include stale worktree comments, read-only validator mutation,
terminal/canonical lifecycle divergence, unknown dirty ownership, duplicate
review worktrees, target drift, generated-output provenance loss, and resource
leaks. Do not grow `AGENTS.md`
with incident history; route stable guidance here and encode repeated defects
in fixtures.

## Relationship To Active Work Changes

When a new requirement arrives during active repository work, apply the Active
Work Change Impact Review before changing assignments. Its accepted plan delta
then flows through this lifecycle:

```text
change impact review
  -> affected-owner checkpoint
  -> human plan decision when material
  -> worktree settlement or claim transfer
  -> renewed readiness
  -> shared-worktree preflight
  -> writer activation
```

The new request can authorize a new outcome, but it does not silently grant
source, transfer, integration, rollback, or retirement authority.
