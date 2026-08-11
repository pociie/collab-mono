# Lifecycle Ledger Reconciliation

Apply this reference when external execution evidence reports completion but
the canonical runtime lifecycle ledger does not prove delivery completion.

## Required Sequence

1. Classify external and canonical states; preserve detected missing fact kinds
   separately from the still-outstanding subset.
2. Set lifecycle alignment to `diverged`, commit outcome to
   `reconciliation_required`, next action to `blocked`, and fence successors.
3. Open a human gate with only:
   `reconcile_existing_immutable_output`, `replay_from_checkpoint`,
   `fork_from_checkpoint`, or `abandon_delivery`.
4. Execute only the selected action through canonical runtime ports.
5. For existing immutable output, acquire current exact-path verification
   claims, verify commit/base/tree/path/validation digests, append reconciliation
   events, and release the current claims atomically.
6. Rebuild the projection from canonical events and record offset, revision,
   and evidence refs.
7. Request a fresh independent readiness decision before successor dispatch.

Do not represent current verification claims as historical implementation
claims. Retain an unprovable historical gap as a residual code for the fresh
decision owner.

## Structured Privacy Boundary

Records contain closed statuses, action codes, missing-fact codes, residual-gap
codes, typed reconciliation events, opaque refs, digests, revisions, and
timestamps. Every recovery attempt carries a divergence ref and idempotency
key. Do not store a
free-form Reason, chain-of-thought, hidden reasoning, raw prompt, or a narrative
reconstruction of private deliberation.

## Completion Gate

`completion_candidate` and `next_slice` require alignment `aligned` or
`reconciled`, no missing fact kinds, no pending human gate, reconciliation
`not_required` or `completed`, and projection `fresh` or `reconciled`.
The successor fence must be `not_required` or explicitly `released` by a fresh
accepted decision.
