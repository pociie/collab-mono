# Worktree Settlement Hook

> Native protocol companion for
> [`hook:worktree-settlement`](./hook.json). Gate definitions attach this
> reusable protocol; consumers select the attachment through an exact Gate
> binding.

## Responsibility Boundary

This file is the reusable timing adapter for requesting worktree settlement at
a named lifecycle boundary. The functional Loop, lifecycle/recovery contract,
schemas, and deterministic evaluator under
`artifacts/agent-loop/work/shared-worktree-coordination/**` own capture,
reconciliation, and decision semantics. A postcondition, resource-settlement,
integration, ref-change, or retirement Gate binding owns whether its protected
successor remains open or held.

The Hook owns only the trigger, ordering, failure behavior, receipt, and the
requirement to route the evaluator result to the separately bound Gate or
operation owner. A settlement report or Hook receipt does not itself authorize
mutation, integration, release, retirement, or cleanup.

## Trigger

Run this hook:

- before starting or resuming a writer in an observed worktree;
- when a second chat or session requests write access;
- after a terminal, worker, task, or session interruption;
- when a requirement change pauses, supersedes, or transfers active work;
- before integration, abandonment, or worktree retirement;
- before checkout, switch, rebase, reset, or another ref-changing operation
  after a filesystem-producing command;
- when Git, Orca, task, terminal, session, or contribution state disagree.

Apply the
[Worktree Lifecycle And Recovery Contract](../../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-recovery-contract.md)
and reuse [Shared Worktree Preflight](../shared-worktree-preflight/protocol.md) for
cross-worktree path and semantic-domain conflicts.

## Capture

1. Freeze new mutation in the observed worktree.
2. Capture one Git snapshot with full HEAD, tree, base, target, staged,
   unstaged, conflicted, and untracked paths plus the NUL-manifest digest.
3. Capture workspace-manager evidence: full worktree id, parent/child lineage,
   card status, comment, terminals, and agent state.
4. Capture canonical session, assignment, claim, checkpoint, lifecycle, and
   projection facts.
5. Capture contribution, review, integration, reachability, validation,
   external-effect, and task-owned resource state.
6. Capture each generated effect even when it is ignored: producer assignment
   and command, source HEAD, output roots, ignore policy, reproducibility,
   settlement policy, state, and evidence refs.
7. Map every dirty path and semantic conflict domain to a current owner or mark
   it unresolved.
8. Record mismatches as closed improvement fingerprints; do not repair state
   during capture.
9. When generation-baton evidence exists, capture current generation, holder
   assignment revision, exact scope/preflight/predecessor digests, frozen
   candidate, closed validator eligibility, exact review subject, frozen-review
   and accepted-integration backlog digests, waiter key/cursor, and last
   canonical wake-event sequence. Keep owner proofs and runtime tokens outside
   tracked evidence.

For `change_ref`, return `require_safe_checkpoint` while a generated effect is
planned, present, or unknown. The next action must name the recorded removal,
checkpoint, or commit policy and preserve its receipt before the ref changes.

## Decide Current Or Child

For a proposed writer:

1. Allow the current worktree when every writer has an atomic exact-scope
   claim, dirty ownership is complete, the checkpoint is fresh, effects are
   settled, and no write/write, read/write, semantic-domain, mutable-resource,
   generated-output, or tool-effect conflict exists.
2. Keep the task root as the default for scoped writing, immutable read-only
   review, and serialized accepted integration. Route to a child only for a
   different base, recovery boundary, or broad/global effect that cannot be
   safely leased; writer count alone is not an isolation reason.
3. Require ownership resolution instead of child routing when dirty ownership,
   writer tracking, or claim authority is unknown. A child does not make an
   unresolved conflict disappear.
4. Record both the Orca parent and selected Git base. Verify the created
   child's actual HEAD before activation.
5. Record an explicit integration predecessor when the selected base contains
   an accepted but not integrated contribution.
6. Block parent/root promotion, retirement, abandonment, horizontal fan-in, or
   delivery until every descendant settles leaf-to-direct-parent; children do
   not push or operate external PRs, though an accepted leaf may vertically
   integrate into its exact direct parent with external delivery disabled.
7. Do not use an active but known parent as a blanket blocker to candidate
   preparation in an already admitted isolated child when drift is demonstrably
   disjoint. Keep parent settlement and target/contract revalidation as
   mandatory predecessors to rebase and integration, and fence immediately if
   the drift overlaps an owned path, semantic domain, or governing contract.
8. Treat non-empty parent drift path, semantic-domain, or governing-contract
   evidence as drift even when target commit/tree/dirty scalars are unchanged.
   Recompute overlap from canonical relative paths and exact domain/contract
   identities; do not trust an alias-normalized or scalar-only classification.
9. Before exact review, require the subject writer and scope to settle and
   require validator-eligibility evidence bound to the immutable freeze and
   criteria. Unrelated scoped writers may continue.

## Settle Interruption

1. Preserve the original terminal, task, session, and Git observations.
2. Do not mark interruption as failure or completion automatically.
3. For dirty owned work, require a safety checkpoint before transfer, restore,
   fork, or abandonment.
4. For dirty unowned work, quarantine mutation and request an owner decision.
5. For an immutable orphaned commit, permit read-only independent review.
6. Reconcile unknown external outcomes before retry.
7. Apply lifecycle-ledger reconciliation when external completion and
   canonical facts diverge.
8. Resume only after checkpoint freshness, claims, lifecycle, and external
   effects agree.
9. Treat `worker-stop`, terminal absence, and worker release as three separate
   observations. Preserve the exact release attempt and typed rejection.
10. When release is rejected after Dispatch stop, return
    `require_lifecycle_reconciliation`; do not mark the resource released or
    stale solely from terminal absence.
11. Permit stale-metadata classification only after a separate owner-bound
    reconciliation proves no live process/claim and names the provider
    limitation plus wake condition.

## Retire Or Preserve

1. Verify clean Git state and contribution reachability.
2. Verify canonical claim release/transfer and lifecycle settlement.
3. Verify no task-owned process, terminal, port, tunnel, or external effect
   remains active or unknown.
4. Verify parent and child lineages contain no hidden unfinished successor.
5. Return `allow_retirement` only after every condition passes.
6. For abandonment, require an approved immutable checkpoint, retained ref, or
   classified artifact before returning `preserve_and_abandon`.
7. Keep worktree removal, terminal closure, branch deletion, and claim release
   outside this report-only hook.

## Improvement Feedback

For every observed operational gap:

1. emit a stable problem fingerprint and evidence refs;
2. name the smallest candidate improvement surface;
3. add or identify a regression fixture;
4. record whether the issue was contained and whether residual risk remains;
5. leave governance promotion to an explicit owner decision.

Repeated problems should become contract fields, fixtures, or runtime checks.
They should not become unbounded incident prose in root context files.

## Decisions

- `allow_current_writer`
- `allow_disjoint_writer`
- `allow_read_only`
- `require_shared_resource_serialization`
- `require_isolated_child`
- `require_serialized_predecessor`
- `require_safe_checkpoint`
- `require_owner_resolution`
- `require_lifecycle_reconciliation`
- `require_external_effect_reconciliation`
- `require_revalidation`
- `allow_recovery_planning`
- `allow_orphaned_commit_review`
- `allow_retirement`
- `deny_retirement`
- `preserve_and_abandon`
- `deny_topology` (selector, lineage, descendant, or delivery violation)

## Output

Record the immutable snapshot digest, state-axis matrix, proposed assignment,
dirty ownership, active writers, selected decision and reason codes,
checkpoint and recovery refs, lifecycle/external-effect status, contribution
retention, improvement fingerprints, and exact next action.
Legacy v1 input preserves its prior decision and appends the findings
`legacy_topology_unavailable` and `topology_migration_required`; it cannot
prove root-only topology readiness or generated-effect provenance. Version 2
adds topology but remains compatible-only for generated effects. Version 3 is
the current input and requires `resources.generatedEffects`.

Settlement v3 does not silently gain generation fields. The separate closed
generation-baton v1 packet composes its snapshot digest with preflight v4 and
classifies any older claim evidence without a generation, freeze, exact review,
and event-wake proof as `legacy_unfenced`.

Settlement v3 also remains byte- and schema-compatible with additive private-
overlay preparation. The separate overlay packet composes this hook's exact
snapshot digest and, after writer A releases, re-observes A's generation,
candidate disposition and release receipt; the current target commit/tree/raw
dirty digest; active-writer and dirty-owner inventories; every bound path and
contract state; predecessor, lease and capacity evidence; expiry; and unchanged
live surfaces. Worker completion, a clean status display, or a wake event does
not substitute for that re-observation.

Overlay settlement records a terminal disposition plus private scratch/index/
object/generated-output state, locator invalidation, waiter and lease release,
process settlement, retained immutable receipts, and unchanged live checkout,
index, `HEAD`, refs and shared caches. GC remains a separate adapter effect.
Pending review, promotion, recovery or legal retention denies it; unknown
locator ownership or private storage outcome is `gc_unknown` and does not
authorize broad discovery or deletion. The report-only overlay evaluator
performs no GC, Git mutation, baton acquisition, promotion, acceptance, or
runtime activation. Disjoint live writers remain a separate future path-lease
capability.

The hook must not edit source, create a child, transfer ownership, acknowledge
a Task, stop a terminal, integrate a commit, or remove a worktree.

The procedures and decisions above describe the native evaluator consumed at
this timing boundary. They do not make this Hook the semantic owner of
settlement policy or of a Gate decision.
