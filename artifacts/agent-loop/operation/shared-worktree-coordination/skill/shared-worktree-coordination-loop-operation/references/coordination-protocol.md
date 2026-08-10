# Coordination Protocol

## Preflight Record

Record:

- `baseline`: repository, parent worktree, branch, HEAD, porcelain-status digest;
- `runtime`: run, canonical consumer, coordinator, active dispatches, unresolved
  messages;
- `assignment`: task, child worktree, branch, exact read/write/excluded paths;
- `delivery`: output contract, validation, reviewer, commit policy, integration
  owner;
- `control`: dependency gate, timeout, retry limit, failure fingerprint, stop
  conditions.

## Routing Decision

Choose `isolated_child_required` whenever the parent is dirty, another writer is
active, paths are broad or overlapping, the task is long-running, or the result
will be committed. Use `shared_read_only` for reviewers. Use
`shared_single_writer` only for a small coordinator-owned repair.
`shared_disjoint_writers` is an explicit, clean-baseline exception with at most
two short mechanical assignments.

## Dependency Gate

Model the continuation as four distinct transitions:

1. correction contribution published;
2. independent revalidation accepted;
3. accepted commit integrated with exact paths;
4. next phase released.

The fourth task depends on both the accepted validation record and the scoped
integration record. A worker's terminal event cannot satisfy either gate.

## Failure Fingerprint

Normalize a rejection from:

- invariant or acceptance-criterion id;
- affected contract field;
- sorted affected path set;
- validation command or evidence query;
- observed versus expected result category.

Retry count belongs to the fingerprint, not to a worker or dispatch. After two
failed corrections for the same fingerprint, settle as blocked or escalated.
Resume only when new evidence, an implementation change, or a governing
decision changes the fingerprint inputs.

## Integration Record

Record accepted child commit, exact changed paths, reviewer and decision,
target HEAD before integration, overlap check, integration commit, widened
validation, remaining target dirty paths, and lifecycle settlement.

## Recovery Matrix

| Condition | Action |
| --- | --- |
| valid accepted completion | acknowledge, record, release |
| capability-invalid completion | fence successor, reconcile, issue fresh dispatch if needed |
| worker gone, commit preserved | treat as orphaned contribution and validate; do not invent completion |
| target dirty-path overlap | stop integration and resolve ownership |
| stale child baseline without overlap | revalidate or rebase in the child, then review a new commit |
| retry exhausted | settle blocked/escalated; do not recreate the same correction task |
