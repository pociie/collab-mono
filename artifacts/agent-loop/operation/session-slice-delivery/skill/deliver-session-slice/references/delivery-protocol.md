# Delivery Protocol

## Intake

Load one bounded slice and its session, readiness, workflow candidate,
assignments, claims, output, aggregation, validation, branch, worktree, diff,
and prior commit intent evidence. Record unrelated baseline changes before
staging.

## Aggregate Contributions

Apply architecture adapters leaf to root. Classify each contribution as
accepted, rejected, deferred, non-selected, blocked, failed, or monitoring-only.
Record each adapter layer with its parent, input contribution refs, rule,
decision authority, result, output ref, and retained dissent or failure refs.
The outer delivery result is separate from these layer-local results.
Only accepted source-change contributions are commit candidates. Findings,
validation, route decisions, approvals, and monitoring may enable or explain
delivery but do not become source commits by themselves.

Record communication events, normalized lane executions, and execution
provenance separately from contribution acceptance. Record recovery events
with the invalidated layer, smallest scope, resume base, replayed layers,
superseded outputs, and ancestor revalidation. A resumed outer layer cannot
reuse stale inner evidence.

## Audit Delivery

Confirm:

- completion criteria map to accepted evidence;
- required independent validation passed;
- stage paths are explicit and match active ownership claims;
- base revisions and digests remain current;
- delivery and commit authority match readiness;
- unrelated dirty files are excluded;
- commit grouping follows reviewable meaning.

## Commit Or Record No Commit

Supported policies:

- `automatic_after_validation`;
- `approval_required`;
- `manual_only`;
- `no_commit`.

Record commit intent before Git mutation. After Git returns, record actual
commit hashes, parents, files, validation, and integration state. When no
commit is created, record a closed outcome code rather than a narrative reason.
Public commit
messages need not expose local session ids; keep the mapping in the ledger.
For hierarchical delivery, record each subtree commit separately with its
pattern layer, subtree, accepted contributions, paths, validation, and
integration state. A subtree commit is not proof of parent integration.

If a crash separates Git and ledger writes, reconcile expected base/tree/path
facts with actual history. Never amend, reset, or rewrite unrelated history as
automatic recovery.

## Reconcile Lifecycle Divergence

After inspecting Git, compare external execution state with canonical
assignment, validation, handoff, ownership, delivery, release, projection, and
session revision facts returned by an accepted ledger-read port. The delivery
checker resolves every canonical event ref against that typed snapshot; a state
label or internally consistent ref list cannot prove completion. External
completion is not canonical completion.

On divergence, set commit outcome to `reconciliation_required`, block the next
slice, and apply
[lifecycle ledger reconciliation](./lifecycle-ledger-reconciliation.md). A
resolved human gate authorizes only the selected recovery action. It does not
authorize retrospective claim invention or direct projection edits.

## Checkpoint

Generate the slice summary, metric snapshot, residual-risk codes, and next action.
Reapply the session checkpoint only after commit reconciliation or a truthful
`no_commit` decision. Release or transfer claims through explicit session
decisions, not worker completion.

Do not advance to a completion candidate or successor until lifecycle
alignment is `aligned` or `reconciled`, the projection matches the canonical
offset, and fresh independent readiness accepts the immutable result.
