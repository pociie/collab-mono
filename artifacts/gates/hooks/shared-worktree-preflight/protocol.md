# Shared Worktree Preflight

> Native protocol companion for
> [`hook:shared-worktree-preflight`](./hook.json). Gate definitions attach this
> reusable protocol; consumers select the attachment through an exact Gate
> binding.

## Responsibility Boundary

This file is the reusable timing adapter for requesting shared-worktree
preflight at a named lifecycle boundary. The functional work-coordination Loop,
schema, policy, and deterministic evaluator under
`artifacts/agent-loop/work/shared-worktree-coordination/**` own the inputs,
decision semantics, and reason codes. A resource-fence or write-admission Gate
binding owns whether a protected successor remains open or held.

The Hook does not own those Gate conditions and its report is not writer
admission. It owns the trigger, ordering, failure behavior, idempotent receipt,
and the requirement to present the evaluator result to the separately bound
Gate or operation owner.

## Trigger

Run this hook before starting or resuming a parallel assignment, before adding a
writer to an existing run, before independent review, and before integrating a
worker commit into a target branch.

## Inputs

- current branch, HEAD, worktree identity, and porcelain status;
- repository id, integration target ref, observed target HEAD, and expected
  target HEAD;
- active run consumer, assignments, dispatches, and lifecycle state;
- proposed collaboration mode, exact write paths, semantic conflict domains,
  and integration predecessors;
- governing contract ids, expected digests, and currently observed digests;
- contribution commit, parent, and state when a contribution already exists;
- retained branch, tag, or remote ref for worktree retirement;
- integration owner, reviewer, dependency gate, retry budget, and commit policy;
- filesystem-producing commands with source HEAD, generated-output roots,
  ignore/tracking rule, reproducibility, settlement policy, and evidence refs;
- queued accepted contributions and unresolved lifecycle events.
- task-root id, exact non-empty `id:` or `path:` selector resolution,
  worker-start receipt, and
  delegated-child record (when exceptional).

## Procedure

1. Capture one immutable baseline. Reuse it throughout preflight instead of
   repeatedly rediscovering a changing dirty tree.
2. Reject a writer whose write/read scope intersects incompatible dirty paths
   or another active claim in the same worktree. Compare write/write,
   read/write, semantic domains, mutable resources, generated-output groups,
   and tool-effect class.
3. Across all worktrees with the same repository and integration target, reject
   exact-path or semantic conflict-domain overlap unless a settled predecessor
   makes the integration order explicit.
4. Fence review, integration, and next-phase successors when a governing
   contract digest or expected target HEAD has changed. Preserve an existing
   bounded commit; do not count the fence as a correction retry.
5. For scoped integration, resolve the accepted commit locally and verify it is
   non-merge, based directly on the expected target HEAD, and changes exactly
   the declared paths.
6. Default all roles to the task root: allow concurrent readers and
   conflict-free scoped writers; review immutable subjects after the subject
   writer releases; mutate Git index/ref or integration only under an exclusive
   lease after acceptance. Route to a child only for a named
   isolation/recovery/base/global-effect exception, never for writer count,
   role, or convenience.
7. Reject ambiguous selectors, selector/receipt mismatch, orphan lineage,
   invalid reason/depth, non-leaf promotion, and child external delivery.
8. Verify there is one canonical coordinator consumer and that workers do not
   receive coordinator-only lifecycle commands.
9. Verify the reviewer is independent, the next phase depends on accepted
   revalidation and scoped integration, and the failure fingerprint has retry
   budget remaining.
10. Apply review/integration backpressure before opening another write lane.
    A frozen or accepted subject blocks reacquisition of its own scope;
    unrelated immutable backlog blocks only when declared capacity is
    exhausted.
11. For a new generation-aware writer, bind the preflight baseline digest into
    one closed generation-baton v1 packet and run the separate report-only
    baton checker. Preflight does not perform or attest the CAS.
12. Permit isolated child candidate preparation while a known parent owner is
    active only when observed parent drift has no path, semantic-domain, or
    governing-contract overlap. Parent settlement remains mandatory before
    rebase or integration.
13. Require canonical repository-relative POSIX paths. Reject aliases instead
    of normalizing them into a disjoint comparison, and treat every non-empty
    parent path/domain/contract evidence set as drift.
14. Before review, require the subject writer/scope to be released and a closed
    validator-eligibility record bound to the exact freeze and criteria. Other
    disjoint scoped writers may remain active.
15. Persist the input and output under assignment-and-HEAD-specific ignored
    runtime names; generic shared packet names are invalid for coordination.
16. After an allowed writer decision, acquire the repository-shared atomic
    claim before source mutation. A preflight without that claim remains
    read-only, and a failed compare-and-swap requires a registry reread.
17. Reject worker claims for fan-in-only index or registry paths. The worker
    records an integration intent; only the integration owner may claim and
    apply the aggregate edit.
18. Emit a report-only decision with reason codes and the baseline digest.

## Decisions

- `allow_read_only`: worktree inspection may proceed without writes.
- `allow_single_writer`: a bounded coordinator-owned write may proceed.
- `allow_disjoint_writer`: another conflict-free scoped writer may proceed in
  the same checkout without Git index/ref or fan-in effects.
- `allow_isolated_writer`: the current checkout is the clean, claimed child
  worktree for this assignment.
- `allow_scoped_integration`: an independently accepted commit may enter the
  target through a commit-preserving operation and its exact paths do not
  overlap target dirty paths.
- `require_isolated_child`: create a child worktree before dispatch.
- `require_shared_resource_serialization`: wait for and acquire the exclusive
  Git index/ref, workspace-global, or integration lease.
- `deny_overlap`: write or dirty-path ownership intersects.
- `deny_read_write_overlap`: a writer would invalidate an active declared read
  or consume a concurrently changing path.
- `deny_resource_overlap`: mutable-resource or generated-output ownership
  intersects.
- `deny_cross_worktree_overlap`: another worktree targeting the same branch
  owns an intersecting exact path.
- `deny_semantic_overlap`: another worktree targeting the same branch owns an
  intersecting semantic conflict domain.
- `fence_contract_drift`: an expected governing contract digest changed.
- `require_revalidation`: the observed integration-target HEAD changed after
  the assignment baseline.
- `allow_retirement`: a clean child has settled lifecycle and a reachable
  integrated, superseded, or retained contribution.
- `deny_retirement`: dirty state, unsettled lifecycle, or unreachable
  contribution evidence prevents child removal.
- `deny_lifecycle`: coordinator, capability, or settlement state is invalid.
- `deny_backpressure`: review or integration capacity is exhausted.
- `deny_retry`: the same failure fingerprint exhausted its bounded retry budget.
- `deny_claim_drift`: the atomic registry changed or a competing claim won
  between baseline capture and admission.
- `deny_fan_in_owner`: a non-integration worker requested a fan-in-only path.

## Output

Record the decision, reason codes, baseline commit and dirty digest, write-set
claims, conflict-domain claims, governing-contract digests, integration target,
active consumer, reviewer, integration owner, contribution state, and required
next action. Do not mutate Git, create or retire a worktree, stop a worker,
acknowledge an event, or change a task from this report-only hook.

An `allow_single_writer`, `allow_disjoint_writer`, or
`allow_isolated_writer` decision is not generation proof. A generation-aware
composition also evaluates the
[`generation-fenced physical write baton`](../../../agent-loop/work/shared-worktree-coordination/contract.md#generation-fenced-physical-write-baton)
against this exact preflight digest. Both results retain report-only authority.
An unsettled semantic predecessor still denies write admission, but it may
register one deduplicated `semantic_predecessor_settled` waiter so canonical
settlement can trigger full preflight recomputation.

Private-overlay preparation composes preflight by digest and remains available
when direct scoped writing is unsuitable. Before report-only preparation, bind
the exact preflight base commit/tree, canonical path/blob-or-absence read/write
sets, semantic domains, governing contracts, generated-output policy,
predecessors, path-lease observations, private materialization boundary,
expiry, and forbidden-effect receipts into the separate
[`private-overlay-preparation/v1`](../../../agent-loop/work/shared-worktree-coordination/schemas/private-overlay-preparation.schema.json)
packet. An overlay locator, path lease, matching wake event, or
`preparation_candidate` report cannot produce `allow_single_writer` or any
other write admission.

After live writer A settles, rerun settlement and this preflight against the
current target before considering overlay promotion. A separately authorized
integration owner must then acquire exactly the next generation and revalidate
the entire overlay subject before mutation. The overlay checker cannot perform
that acquisition or promotion. The current repository has no accepted runtime
adapter for private storage, complete mutation interception, leases, wake
delivery, promotion, or GC. Direct disjoint writers instead require the
repository-shared atomic claim registry, scope-local baton, and serialized
shared-effect leases.

The report-only reference implementation is
[`shared_worktree_preflight.py`](../../../agent-loop/work/shared-worktree-coordination/scripts/shared_worktree_preflight.py).
Its current input schema is v5. Version 4 remains readable but does not require
the complete read/resource/effect footprint; version 3 cannot prove generated-
output provenance, and version 2 additionally cannot prove task-root topology.
Legacy inputs preserve their prior decision and append migration findings
rather than silently inferring missing evidence.

The bounded post-preflight effect is
[`worktree_claim_registry.py`](../../../agent-loop/work/shared-worktree-coordination/scripts/worktree_claim_registry.py).
It exposes `acquire`, `list`, and settlement-bound `release`; stores its blob
behind `refs/collab/worktree-claims/v1`; and uses an expected-old ref update so
linked worktrees cannot both win an overlapping claim.

All decision details above describe the native evaluator consumed at this
timing boundary. They do not make this Hook the semantic owner of the
preflight policy or the Gate that controls mutation.
