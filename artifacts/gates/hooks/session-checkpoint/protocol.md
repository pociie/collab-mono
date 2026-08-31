# Session Checkpoint Hook

> Native protocol companion for
> [`hook:session-checkpoint`](./hook.json). Gate definitions attach this reusable
> protocol; consumers select the attachment through an exact Gate binding.

## Purpose

Bind durable checkpoint capture to one explicit stage boundary. This Hook owns
timing, receipt requirements, idempotency, and failure behavior only. Session
state meaning, recovery decisions, supervision, model selection, and lifecycle
reconciliation remain with their native Loops and contracts.

## Binding Contract

A binding must declare:

- the owning Loop or Workflow and exact stage or edge;
- timing: `before`, `after`, `on_checkpoint`, or `on_failure`;
- subject ref and immutable revision or digest;
- checkpoint contract ref and destination class;
- timeout, retry ceiling, failure policy, and idempotency key;
- effect and authority policy; and
- whether a receipt is required before the next Workflow edge may open.

The Hook may capture refs already produced by the stage. It must not discover a
new owner, select a model, repair a ledger, accept an output, release a claim,
or infer completion.

## Ordering

There is no global checkpoint order. A Gate definition attaches this protocol,
and an exact Loop or Workflow Gate binding selects the attachment for one
boundary. When an edge requires a checkpoint receipt, that dependency is
explicit in the selected Gate binding or runtime realization binding.

## Receipt

The receipt records:

- binding, subject, stage, session, and checkpoint refs;
- subject revision/digest and canonical event cursor, when applicable;
- captured output, validation, blocker, and next-action refs;
- started/completed timestamps and idempotency key;
- disposition: `captured`, `held`, `failed`, or `not_applicable`;
- missing or conflicting facts; and
- the Checker or runtime adapter version that produced the receipt.

A receipt is evidence of timing and capture only. It does not prove semantic
validity, runtime convergence, acceptance, authority, or settlement.

## Failure And Recovery

- `hold` when a required subject, revision, destination, cursor, or owner is
  missing or conflicting.
- Retry only within the declared ceiling and only after a changed failure
  fingerprint or transient adapter disposition.
- Never repair canonical state by editing a projection or checkpoint receipt.
- Route recovery, handoff, supervision, and convergence to their native
  functional Loops.

## Related Owners

- [Runtime work-session governance](../../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)
- [Session handoff and resume](../../../agent-loop/work/session-handoff-resume/session-handoff-resume-governance-structure.md)
- [Execution supervision](../../../agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md)
- [Runtime operation convergence](../../../agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
