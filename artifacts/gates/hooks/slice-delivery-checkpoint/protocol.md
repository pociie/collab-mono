# Slice Delivery Checkpoint Hook

> Native protocol companion for
> [`hook:slice-delivery-checkpoint`](./hook.json). Gate definitions attach this
> reusable protocol; consumers select the attachment through an exact Gate
> binding.

## Purpose

Bind checkpoint capture to the boundary after a slice's delivery output is
frozen. This Hook does not own contribution reconciliation, commit policy,
phase acceptance, successor activation, or delivery settlement.

## Trigger

Invoke only when an owning Loop binds this Hook to an exact stage and provides:

- slice, subject, and immutable output revision/digest;
- delivery and integration-owner refs;
- validation and ownership evidence refs;
- declared checkpoint destination and idempotency key; and
- timeout, retry, failure, authority, and effect policies.

Inter-Loop placement and successor order belong to the selected descriptor
under `artifacts/workflows/**`. There is no implicit sequence from this file's
name.

## Procedure

1. Verify the binding, subject revision, required evidence refs, destination,
   and idempotency key.
2. Capture the frozen delivery refs without changing the delivery result.
3. Emit one receipt with captured, held, failed, or not-applicable disposition.
4. Hold the bound edge when a required receipt cannot be produced.

The runtime adapter must not create or amend a commit, reconcile contributions,
open a successor, resolve a Gate, or infer settlement while executing this
Hook.

## Receipt

Record the binding, Loop/Workflow stage, slice and output refs, revision/digest,
delivery and validation refs, started/completed timestamps, idempotency key,
disposition, failure fingerprint, and unresolved facts.

Receipt presence proves only that the timing protocol ran against the declared
subject. Acceptance and settlement remain independent.

## Related Owners

- [Session slice delivery](../../../agent-loop/work/session-slice-delivery/session-slice-delivery-governance-structure.md)
- [Semantic contribution reconciliation](../../../agent-loop/work/semantic-contribution-reconciliation/contract.md)
- [Phase acceptance governance](../../phase-acceptance/phase-acceptance-gate-governance.md)
- [Successor activation](../../../agent-loop/work/successor-activation/contract.md)
