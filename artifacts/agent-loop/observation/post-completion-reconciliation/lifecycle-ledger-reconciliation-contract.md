# Lifecycle Ledger Reconciliation Contract

## Purpose

This contract governs recovery when an external execution system reports work
as completed while the canonical runtime lifecycle ledger is missing, stale, or
contradictory. External completion is evidence to inspect, not authority to
invent lifecycle facts or advance a dependent slice.

## Authority Boundary

- The append-only runtime lifecycle ledger is canonical for assignment,
  validation acceptance, ownership, delivery, release, and completion.
- Task boards, terminal status, worker exit, Git commits, and generated
  projections are external observations.
- A projection may be rebuilt only from accepted canonical events. Editing a
  projection does not repair the ledger.
- Historical claim acquisition, transfer, release, handoff, or acceptance must
  never be fabricated. A recovery claim describes only the current verification
  interval.
- Reconciliation has `authorityEffect: none` until a named human gate is
  resolved and the accepted runtime ports append the required events.

## Divergence Record

Record a structured divergence when external and canonical states do not align:

- external execution state: `completed`, `not_completed`, or `unknown`;
- canonical lifecycle state: `completed`, `in_progress`, `missing`,
  `contradictory`, or `unknown`;
- alignment: `aligned`, `diverged`, `reconciled`, or `blocked`;
- external completion and canonical event refs;
- accepted canonical ledger-read ref and typed event evidence resolved by that
  read;
- detected missing fact kinds and the still-outstanding subset;
- human gate, reconciliation, projection, and successor-fence states;
- residual gap codes and `authorityEffect: none`.

Allowed missing fact kinds are:

- `delivery_checkpoint`;
- `claim_acquisition`;
- `claim_transfer`;
- `claim_release`;
- `commit_reconciliation`;
- `projection_reconciliation`;
- `validation_acceptance`;
- `handoff_acceptance`;
- `canonical_event_position`;
- `session_revision`;
- `worktree_identity`.

The record stores closed codes, opaque refs, digests, revisions, timestamps, and
bounded facts only. It must not store a free-form Reason, hidden reasoning,
chain-of-thought, raw prompt, or reconstructed private deliberation.
Storage that requires a narrative rationale is incompatible with this contract.
Use a closed-code decision event through an accepted port or perform a separately
authorized schema migration before reconciliation.

## Human Gate

When external execution is `completed` and canonical lifecycle is not, stop
dependent dispatch and open a human gate with exactly these actions:

1. `reconcile_existing_immutable_output` — verify the existing immutable
   output and append truthful current recovery events;
2. `replay_from_checkpoint` — rerun the missing lifecycle from an accepted
   checkpoint;
3. `fork_from_checkpoint` — preserve the current branch and continue in an
   isolated recovery branch or worktree;
4. `abandon_delivery` — retain evidence, release current recovery resources,
   and do not deliver the output.

The gate records a gate ref, selected action, decision ref, decision owner, and
decision time. It does not record narrative reasoning. A policy code or evidence
ref may explain the selection without exposing private reasoning.

## Reconcile Existing Immutable Output

This action is safe only when commit, base, tree, path, and validation digests
are still verifiable. The recovery owner must:

1. append `lifecycle_gap_detected` with external evidence refs and missing fact
   kinds;
2. acquire a current, exact-path verification claim without representing it as
   a historical implementation claim;
3. verify the immutable commit and accepted paths against expected digests;
4. append the delivery or commit reconciliation event through accepted runtime
   ports;
5. atomically release the current verification claims;
6. rebuild the projection from the canonical ledger and record its offset and
   revision;
7. retain any irrecoverable historical gap as a residual code, such as
   `historical_claim_acquisition_unrecorded`;
8. request a fresh independent readiness or E4 decision.

Reconciliation does not retroactively prove implementation-time ownership.
Fresh E4 decides whether the remaining residual risk is acceptable.

## Completion And Resume Rules

A slice may become a completion candidate or activate a successor only when:

- alignment is `aligned` or `reconciled`;
- no required lifecycle fact remains missing;
- the human gate is not pending;
- reconciliation is `not_required` or `completed`;
- projection state is `fresh` or `reconciled`;
- successor fence is `not_required` or explicitly `released` by the fresh
  readiness decision;
- ownership claims are released or transferred by explicit canonical events;
- a fresh independent decision accepts the resulting immutable evidence.

Worker completion, task completion, a commit, or a fresh projection alone is
insufficient. While divergence is unresolved, the only valid continuation is
`blocked`, `pause`, or `rescope`.

## Runtime Port Requirements

Implementations expose separate ports for:

- external execution evidence intake;
- canonical event read and append;
- exact-path verification claim acquire and release;
- immutable Git and digest verification;
- projection rebuild and reconciliation evidence;
- human gate creation and resolution;
- successor dispatch fencing.

A completed canonical state or successor activation must be checked against a
typed snapshot produced by the accepted canonical-event reader. Its trusted
port verifier re-reads or authenticates the reader binding, durable receipt,
ledger digest, and latest offset before returning typed events. JSON Schema
validates only the untrusted transfer shape. Record-local state labels, ref
names, mutually consistent invented refs, or a hand-written local snapshot are
not authority. If either the snapshot or verifier is unavailable, completion
validation fails closed.

The operation is idempotent by divergence ref and selected action. Retrying
records an attempt ref, idempotency key, and optional superseded-attempt ref. It
must reuse or supersede the prior recovery attempt explicitly and must not
duplicate completion, claim-release, or projection-reconciliation events.

## Required Evidence

- divergence ref and closed missing fact kinds;
- external completion refs and canonical event position;
- gate and human decision refs;
- selected recovery action;
- immutable output verification refs;
- current verification claim and release refs, when used;
- appended reconciliation event refs;
- projection offset, revision, and rebuild evidence;
- residual gap codes;
- fresh readiness or E4 ref before dependent dispatch.
