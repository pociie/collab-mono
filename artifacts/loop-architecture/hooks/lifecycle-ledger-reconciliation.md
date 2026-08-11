# Lifecycle Ledger Reconciliation Hook

## Purpose

Use this hook when a task system, worker, terminal, Git history, or other
external source reports completion but the canonical runtime lifecycle ledger
does not contain the facts required to close the slice.

Apply the
[Lifecycle Ledger Reconciliation Contract](../package/lifecycle-ledger-reconciliation-contract.md).

## Detect And Fence

1. Read external completion refs and obtain a typed snapshot plus read ref from
   the accepted canonical-event reader at the latest event offset. Require the
   trusted reader verifier to authenticate or re-read its binding, durable
   receipt, ledger digest, and offset; never trust a local JSON file by shape.
2. Compare assignment, validation, handoff, ownership, delivery, release,
   projection, and session revision facts.
3. Append `lifecycle_gap_detected` with a divergence ref and closed detected
   missing fact kinds; track the still-outstanding subset separately.
4. Fence dependent dispatch. Do not let a task dependency graph bypass the
   canonical lifecycle dependency.
5. Create a human gate with the four contract actions.

## Resolve

After the human selects an action:

- execute only the selected bounded recovery;
- bind the recovery attempt to the divergence ref, idempotency key, and any
  explicitly superseded attempt;
- never add historical ownership or handoff facts that cannot be proved;
- use current exact-path verification claims when inspecting existing output;
- append through canonical runtime ports rather than editing projections;
- atomically release or transfer current claims;
- rebuild the projection and compare offset and revision;
- retain irrecoverable gaps as residual codes;
- request fresh independent readiness before successor activation.

## Stop Conditions

Stop and keep the successor fenced when:

- the human gate is pending;
- commit, tree, path, base, or validation evidence changed;
- the recovery would require a fabricated historical fact;
- the canonical append or claim release is not atomic;
- projection rebuild does not match the latest canonical offset;
- the fresh readiness decision is absent or not accepted.

## Report

Record only structured operational evidence:

- external and canonical states, alignment, detected facts, and outstanding
  missing fact kinds;
- gate, decision, decision-owner, decision-time, and selected action refs;
- recovery attempt and idempotency refs;
- immutable verification and current claim refs;
- reconciliation event refs;
- accepted canonical ledger-read ref and resolved event kinds/subjects;
- projection offset, revision, and evidence refs;
- residual gap codes and fresh readiness ref;
- successor fence state.

Do not store a free-form Reason, hidden reasoning, chain-of-thought, or raw
prompt in the ledger, gate, projection, or report.
