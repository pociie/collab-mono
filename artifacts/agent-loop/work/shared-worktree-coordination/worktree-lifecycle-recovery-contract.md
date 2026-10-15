# Worktree Lifecycle And Recovery Contract

## Purpose

This contract defines provider-neutral evidence and decisions for selecting a
current worktree, routing a writer to an isolated child, settling interrupted
work, and retiring a completed worktree.

It applies [Worktree Lifecycle Governance](worktree-lifecycle-governance.md)
without making Git, Orca, a terminal, or a chat provider the canonical work
session store. Use the [Worktree Settlement Hook](../../../gates/hooks/worktree-settlement/hook.json)
at activation, resume, interruption, integration, abandonment, and retirement
boundaries.

## Identity And Lineage

Record these identities independently:

- repository id and integration target ref;
- full worktree id and filesystem path;
- branch ref, full HEAD, tree, selected base ref, and base commit;
- parent worktree id and instance id when a workspace manager provides them;
- actual Git parent or merge-base evidence;
- session, run, assignment, task, dispatch, and terminal refs;
- governing-contract ids and digests.

Workspace lineage describes organizational ownership. Git lineage describes
source ancestry. Session lineage describes retries, handoffs, and recovery
epochs. No one lineage substitutes for another.

Task-root topology adds semantic contribution lineage: root roles share one
selected root, while a child names its direct parent and settles bottom-up.
Exact selector resolution and worker-start receipt must equal the requested
root; ambiguous `current`/`active` selectors cannot prove it. Root horizontal
delivery waits for every descendant to be settled, reviewed, and claim-free.

## Worktree State

Use this operational vocabulary independently from session and contribution
state:

```text
provisioning -> ready -> active -> checkpointing -> paused
paused -> active
active -> review_pending -> integration_pending -> retirement_ready -> retired
```

Exceptional states are:

- `suspected_interrupted`;
- `dirty_unowned`;
- `orphaned`;
- `fenced_contract_drift`;
- `lifecycle_diverged`;
- `quarantined`;
- `abandoned_preserved`.

An observer may recommend an exceptional state. A canonical decision records
pause, transfer, abandonment, or retirement.

## Snapshot Contract

A worktree snapshot contains:

- observation id and time;
- repository, worktree, branch, full HEAD, tree, base, and target refs;
- porcelain-v1 `-z` manifest digest with rename and copy source/destination;
- staged, unstaged, conflicted, and untracked exact path sets;
- classified immutable content refs for safe untracked material;
- generated-effect records with producer assignment/command, source HEAD,
  output roots, ignore policy, reproducibility, settlement policy, state, and
  evidence refs, including effects currently hidden by ignore rules;
- exact dirty-path owners and unresolved paths;
- active writer, reader, session, task, dispatch, and terminal refs;
- path and semantic-domain claims;
- contribution, review, integration, and reachability state;
- canonical lifecycle offset, projection revision, and divergence state;
- external effects and task-owned resource state;
- validation, toolchain, continuation, and governing-contract refs.

The snapshot is stale when the HEAD, index, dirty manifest, claim set, target
HEAD, contract digest, canonical offset, or external-effect status changes.
Worktree comments and workspace cards may be included as observed metadata but
never participate in the snapshot authority digest.

Before changing the checked-out ref, use settlement operation `change_ref`.
Any generated effect in `planned`, `present`, or `unknown` state requires a safe
settlement receipt. Reproducible ignored output may be removed; non-reproducible
output requires an immutable checkpoint; generated source may be committed only
when the assignment explicitly selected and claimed it. A destination ref's
ignore rules are not evidence of origin or ownership.

## Writer Eligibility Decision

The report-only decision vocabulary is:

- `allow_current_writer`;
- `allow_disjoint_writer`;
- `allow_read_only`;
- `require_shared_resource_serialization`;
- `require_isolated_child`;
- `require_serialized_predecessor`;
- `require_safe_checkpoint`;
- `require_owner_resolution`;
- `require_lifecycle_reconciliation`;
- `require_external_effect_reconciliation`;
- `require_revalidation`;
- `allow_recovery_planning`;
- `allow_orphaned_commit_review`;
- `allow_retirement`;
- `deny_retirement`;
- `preserve_and_abandon`.

`allow_current_writer` admits the first scoped writer. `allow_disjoint_writer`
admits an additional writer only when dirty ownership is complete and its
write/read paths, semantic domains, mutable resources, generated-output groups,
and tool effects have no conflict edge. Long-running, cross-module, resumable,
or commit-producing work requires bounded checkpoints and serialized Git
state; those properties alone do not require a child.

`require_isolated_child` is a routing decision, not a failure. It preserves the
current checkout and records the selected Git base separately from parent
worktree lineage.

## Multiple Session Contract

The same worktree may have multiple observing sessions and multiple active
writer assignments with disjoint atomic claims.

When a distinct session proposes writes:

1. identify the current writer and exact claims;
2. compare write/write, read/write, semantic-domain, mutable-resource,
   generated-output, and tool-effect edges;
3. acquire a disjoint atomic claim, or request a safe checkpoint for an
   overlapping claim;
4. use a sealed handoff when an overlapping writer is available;
5. otherwise record an observer interruption snapshot;
6. release or transfer claims through canonical decisions;
7. revalidate the worktree snapshot and activate, serialize, or isolate the
   new writer.

Unknown owner, untracked writer, stale claim, or expired heartbeat does not
authorize claim stealing. A disjoint writer is attributable only through its
own preflight, claim generation, checkpoint, and settlement evidence; an
unclaimed direct write remains prohibited.

## Interruption Contract

Interruption detection records observations rather than inventing failure:

- last heartbeat and terminal state;
- Git snapshot and dirty ownership;
- task/dispatch and canonical lifecycle state;
- contribution and validation refs;
- external effects with `settled`, `pending`, or `unknown` status;
- the last accepted checkpoint and continuation material.

Use these dispositions:

| Observed condition                                     | Required decision                        |
| ------------------------------------------------------ | ---------------------------------------- |
| Dirty, owner known, checkpoint stale or absent         | `require_safe_checkpoint`                |
| Dirty, owner unknown or untracked writer               | `require_owner_resolution`               |
| Clean bounded commit, no active writer, review pending | `allow_orphaned_commit_review`           |
| External completion and canonical gap                  | `require_lifecycle_reconciliation`       |
| Unknown external outcome                               | `require_external_effect_reconciliation` |
| Fresh owned dirty checkpoint                           | `allow_recovery_planning`                |
| Preserved accepted evidence and abandonment approval   | `preserve_and_abandon`                   |

An observer snapshot may preserve bytes or digests under an accepted content
policy. It cannot claim that the absent writer completed, approved a handoff,
released ownership, or intended a particular implementation.

## Recovery Plan

Recovery planning is read-only and selects one bounded disposition:

- resume the same assignment in place;
- transfer to a new session in the same worktree;
- fork an isolated child from an accepted checkpoint;
- restore digest-bound owned paths;
- adopt and review an existing immutable commit;
- preserve evidence and abandon delivery.

The plan records current and target recovery epochs, safety checkpoint,
changed and preserved resources, invalidated validation, external
compensators, authority, expiry, and stop conditions. Mutation rechecks the
entire snapshot. Drift creates a new plan rather than widening the old one.

## Retirement Contract

`allow_retirement` requires:

- a clean observed Git state;
- no active writer, active claim, unresolved lifecycle event, or unknown
  external effect;
- no task-owned process or terminal that still requires retention;
- a settled contribution state;
- an integrated or explicitly retained reachable commit for any material
  contribution;
- fresh target and governing-contract evidence;
- a canonical close, supersession, or abandonment decision.

Worktree removal is an adapter operation after `allow_retirement`. The checker
does not remove worktrees, close terminals, delete branches, release claims, or
mutate Git.

## Problem And Improvement Record

Every operational problem record contains:

- closed fingerprint;
- observation and evidence refs;
- affected state axis and lifecycle boundary;
- containment decision;
- recovered or residual outcome;
- candidate improvement surface;
- fixture ref when automation is proposed;
- governance owner and promotion status.

Initial closed fingerprints include:

- `worktree.comment_git_state_drift`;
- `worktree.read_only_mutation_detected`;
- `worktree.terminal_lifecycle_divergence`;
- `worktree.unknown_dirty_owner`;
- `worktree.stale_checkpoint`;
- `worktree.target_drift`;
- `worktree.duplicate_retained_contribution`;
- `worktree.task_resource_leak`.
- `worktree.generated_output_provenance_gap`.
- `worktree.input_transport_without_task_ack`.
- `worktree.release_rejected_after_dispatch_stop`.
- `worktree.terminal_absent_retained_row`.

The last two fingerprints remain lifecycle divergence until a provider/runtime
owner proves final disposition. `worker-stop` and terminal absence never create
a release receipt. An owner-bound reconciliation may classify stale provider
metadata only after it proves no live process or claim and records the exact
rejection plus wake condition.

The report may recommend documentation, contract, hook, checker, adapter, or
runtime changes. It must not automatically strengthen a policy from one
incident.

## Provider Adapter Boundary

An Orca adapter may discover worktree ids, lineage, workspace status,
comments, terminals, agent state, Runs, Tasks, and Dispatches. A Git adapter
discovers source state and reachability. A runtime adapter reads canonical
session, assignment, claim, and lifecycle facts.

The provider-neutral checker consumes their captured evidence. Missing Orca or
runtime evidence becomes `unknown`; it never silently becomes clean,
read-only, released, or complete.

## Promotion

The first checker remains report-only. Hard-gate promotion requires fixtures
for clean current work, same-slice dirty work, unrelated dirty work, second
writer, untracked writer, interrupted dirty work, orphaned commit, target
drift, lifecycle divergence, unknown external effects, read-only mutation,
retirement denial, preserved abandonment, generated-effect attribution, and
ref-change settlement, followed by successful real runs and an explicit
governance decision.
