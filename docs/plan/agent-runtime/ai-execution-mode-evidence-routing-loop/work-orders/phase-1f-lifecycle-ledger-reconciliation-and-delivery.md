# Phase 1F Lifecycle Ledger Reconciliation And Delivery Work Order

## Status And Authority

- Status: `blocked_pending_schema_v5_migration_authority_and_clean_base`
- Recovery action: `reconcile_existing_immutable_output`
- Decision source: the 2026-08-10 user request to add human-in-the-loop
  reconciliation and continue the current work
- Governing contract:
  [Lifecycle Ledger Reconciliation Contract](../../../../../artifacts/agent-loop/observation/post-completion-reconciliation/lifecycle-ledger-reconciliation-contract.md)
- Governing hook:
  [Lifecycle Ledger Reconciliation Hook](../../../../../artifacts/loop-architecture/hooks/lifecycle-ledger-reconciliation.md)
- Governing execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Source implementation commit:
  `5509ea10d6582917d5f1440530224d788cdfcb9b`
- Runtime Run: `run_d6842b9f6a82`
- Recovery authority: current verification, canonical append, projection
  rebuild, delivery publication, and fresh E4 request only
- Phase 1G source authority: `none`

This work order does not claim that Phase 1F's implementation-time lifecycle
was complete. It preserves the distinction between completed Orca task records
and the stale canonical runtime lifecycle ledger.

## Current Orca Bindings

- Phase 1G successor fence: `gate_254fec2918d9` on
  `task_f0096acdd8a9`; status `pending`;
- recovery human gate: `gate_477491a97109`; status `resolved`; selected action
  `reconcile_existing_immutable_output`;
- R1 canonical reconciliation: `task_b66a2c6e8dba`; initial supervised dispatch
  `ctx_de5bb34463b0` was fenced after agent startup failure; supervised retry
  `ctx_ef3b3e31415b` was fenced after agent authentication expired; R1 is
  `blocked` with code `canonical_closed_decision_append_unavailable`;
- R2 delivery publication: `task_a3a470140819`, depends on R1;
- R3 fresh E4: `task_45d07f828337`, depends on R2.
- closed-code port readiness: `task_04cb07ed1c3c`, dispatch
  `ctx_9e0da5b65fac`; result `NARROWED` in `msg_1227034b1704` and
  `msg_23301a9bff8a`;
- schema 5 migration carrier: `task_eab9bd054b07`, gated by pending
  `gate_9c1a02e22ea8`;
- replacement R1-V2: `task_b8b6b42eca42`, depends on the migration carrier;
- replacement R2-V2: `task_dacc7dc4439a`, depends on R1-V2;
- replacement R3-V2: `task_9f810cb8a3b6`, depends on R2-V2.

These refs describe the current Run only and do not belong in the reusable
loop-architecture contract. The successor gate is resolved only after R3
returns `ACCEPTED`.

## Detected Divergence

External execution evidence reports the Phase 1F generator, validator, and
integration tasks complete:

- generator task `task_54b87324cb2f`, message `msg_64ca36f316b5`;
- validator task `task_af51977e76ef`, message `msg_3157460696bc`;
- integration task `task_7bde55158dc6`, message `msg_9f995e231f76`;
- immutable source commit
  `5509ea10d6582917d5f1440530224d788cdfcb9b`.

The canonical `.collab/memory` ledger stops at event offset `235` and does not
contain the new Run's delivery checkpoint, implementation-time ownership
claims, atomic release, or projection reconciliation. The Phase 1G E4 task
`task_bf5169ff3e0c` therefore returned `NARROWED` in
`msg_1d7338e35d5b`. This is a lifecycle dependency failure, not a six-mode
policy-quality failure.

Closed missing fact kinds are:

```text
delivery_checkpoint
claim_acquisition
claim_release
commit_reconciliation
projection_reconciliation
canonical_event_position
session_revision
```

`claim_acquisition` is historical and may remain only as residual code
`historical_claim_acquisition_unrecorded`; it must not be backfilled as if it
occurred during implementation.

## Human Gate Decision

The user selected recovery and continuation, mapped to
`reconcile_existing_immutable_output`. The other closed alternatives remain
available only for a later superseding human decision:

```text
replay_from_checkpoint
fork_from_checkpoint
abandon_delivery
```

The selected action authorizes verification of existing immutable output. It
does not authorize direct `.collab/memory` projection edits, retrospective
claim invention, Phase 1G source writes, or acceptance of stale E4.

## Closed-Code Port Readiness Result

Readiness is `NARROWED`, not implementation-complete. Schema 3's generic
`session_event` accepts arbitrary payload JSON and has no typed privacy or
divergence/action idempotency boundary. Its `decision_record` also requires a
free-form rationale. The current schema 4 work-history path adds useful CAS,
digests, receipts, and projection generations, but its event payload is
digest-only and cannot reconstruct the closed lifecycle facts required here.

The migration therefore requires an additive, activation-off schema 5 carrier.
It preserves schema 3 and 4 facts, adds a reconciliation-attempt control table
and a typed closed-fact sidecar covered by the existing event-chain digest, and
supports schema 3-to-5 or schema 4-to-5 migration only after exact fingerprint
inspection. Unsupported or contradictory stores fail before DDL.

Closed readiness blockers are:

```text
canonical_closed_decision_append_unavailable
lifecycle_closed_fact_carrier_missing
runtime_schema_v5_migration_authority_absent
successor_fence_adapter_unbound
projection_reconciliation_finalization_unproven
clean_integration_base_unavailable
node22_npm10_fingerprint_unavailable
```

The exact migration write allowlist is:

```text
apps/components/core-domain/agent-runtime/domain/work-history/lifecycle-ledger-reconciliation.ts
apps/components/core-domain/agent-runtime/domain/work-history/lifecycle-ledger-reconciliation.test.ts
apps/components/core-domain/agent-runtime/domain/work-history/index.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/runtime-lifecycle-reconciliation-port.ts
apps/components/core-domain/agent-runtime/application/use-cases/reconcile-runtime-lifecycle-use-case.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/runtime-ledger-session-port.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/runtime-session-projection-port.ts
apps/components/core-domain/agent-runtime/adapters/outbound/work-history-ledger/runtime-ledger-schema.ts
apps/components/core-domain/agent-runtime/adapters/outbound/work-history-ledger/sqlite-runtime-ledger-inspector.ts
apps/components/core-domain/agent-runtime/adapters/outbound/work-history-ledger/sqlite-work-history-ledger.ts
apps/components/core-domain/agent-runtime/adapters/outbound/work-history-ledger/atomic-runtime-session-projection.ts
apps/components/core-domain/agent-runtime/composition/runtime-lifecycle-reconciliation.ts
apps/components/core-domain/agent-runtime/test/reconcile-runtime-lifecycle-use-case.test.ts
apps/components/core-domain/agent-runtime/test/lifecycle-ledger-reconciliation.test.ts
apps/components/core-domain/agent-runtime/test/work-history-ledger-schema.test.ts
apps/components/core-domain/agent-runtime/test/work-history-ledger-projection.test.ts
```

Everything else is read-only. In particular, exclude `decision_record`,
`.collab/memory`, chat-session persistence, public `composition/index.ts` and
`inbound.ts`, module-boundary configuration, runtime-context-discovery,
Gateway, package manifests, and Phase 1F/1G policy bytes. The new composition
module remains package-private and activation-off until a later gate.

Schema 5 source migration requires human resolution of
`gate_9c1a02e22ea8`. Even an authorized source migration does not authorize a
canonical database operation; R1-V2 requires a separate supervised operation
authority after immutable implementation and independent validation.

## Recovery Slices

### R1 — Canonical lifecycle reconciliation

1. Fence Phase 1G generator `task_f0096acdd8a9` before dispatch.
2. Append a `lifecycle_gap_detected` event through the accepted ledger port.
3. Acquire current exact-path verification claims for only:

   ```text
   apps/components/core-domain/agent-runtime/domain/execution-routing/capability-owner-hard-safety-decision-policy.ts
   apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
   apps/components/core-domain/agent-runtime/test/execution-routing-capability-owner-hard-safety-decision-policy.test.ts
   ```

4. Verify the commit parent, tree, three paths, recorded digests, and accepted
   validation refs without modifying source bytes.
5. Append the Phase 1F delivery/commit reconciliation and current verification
   claim-release events atomically.
6. Rebuild the session projection from canonical events. Record the resulting
   canonical offset, projection revision, and evidence refs.
7. Retain `historical_claim_acquisition_unrecorded` as residual risk for fresh
   E4 rather than fabricating the original claim.

R1 may use accepted runtime ports or CLI adapters only. It must not write
generated projection JSON directly.

The current canonical database defines `decision_record.rationale` as mandatory
free text. R1 must not use that table to persist this human gate. It may append
a closed-code `human_gate_resolved` session event through an accepted port, or
it must stop with `canonical_closed_decision_append_unavailable` until a
separately authorized schema migration exists. The external Orca gate remains
evidence; it does not replace canonical append.

### R2 — Source-controlled Phase 1F delivery publication

Publish a Phase 1F delivery checkpoint that references the immutable source
commit, exact paths and digests, generator/validator/integration evidence,
canonical reconciliation events, current verification claim release, rebuilt
projection, and residual gap code. Reconcile the Phase 1F work order/readiness,
plan status, plan index, and Phase 1G dependency text in one reviewable
documentation commit.

A context curator must freeze the exact document allowlist and expected base
before write activation. No application, domain, adapter, composition,
Gateway, catalog, schema, or runtime source is part of R2.

### R3 — Fresh Phase 1G E4

Create a successor E4 task that depends on both R1 and R2. It reviews the exact
immutable Phase 1F delivery chain and residual risk. Only `ACCEPTED` may resolve
the Phase 1G generator fence. `NARROWED` or `REJECTED` keeps Phase 1G source
authority at `none` and returns a closed missing-fact set.

The existing NARROWED E4 is retained as evidence and never overwritten.

## Context And Speed Requirements

Every recovery worker receives one bounded context capsule containing:

- this work order and the reconciliation contract/hook;
- exact Run/task/message refs and canonical event offset;
- source commit, expected parent/tree/path digests, and exact three-path scope;
- current projection ref and expected post-rebuild offset/revision;
- Node `22.x`, npm `10.x`, and `npm@10.9.2` toolchain requirements;
- accepted validation commands and content-addressed receipt keys;
- stop conditions, write allowlist, and successor fence ref.

The current coordinator shell reports Node `v26.0.0` and npm `11.12.1`, while
the repository requires Node `22.x`, npm `10.x`, and package manager
`npm@10.9.2`. Recovery workers must record a compliant toolchain fingerprint
before reusing or producing source-validation evidence. Documentation and
architecture checks run under the current shell are reported separately and do
not substitute for Phase 1F/1G source-validation receipts.

Do not reload the entire plan or rerun broad validation when an exact passing
receipt matches command, input digest, config digest, toolchain fingerprint,
environment fingerprint, and upstream commit. Any mismatch invalidates reuse
and runs only the smallest affected validation before broader checks.

Use supervised Orca workers for new tasks so dispatch, heartbeat, terminal
status, and cleanup share one lifecycle. Low-level terminal dispatch alone is
not sufficient completion evidence.

## Privacy And Evidence Boundary

The runtime record stores closed state/action/missing-fact/residual-gap codes,
opaque refs, digests, revisions, timestamps, and validation outcomes only. It
must not store a free-form Reason, rationale, hidden reasoning,
chain-of-thought, raw prompt, or rejected sensitive value. User-facing
explanation is produced from structured facts without writing private
deliberation back into the ledger.

## Validation

Before R3:

- immutable commit/tree/path and digest verification passes;
- canonical append and current verification claim release are present;
- a trusted canonical-ledger reader verifier re-reads or authenticates the
  snapshot binding, durable receipt, ledger digest, and latest offset, then
  resolves every completion, reconciliation, human-decision, and
  successor-release ref to its typed event kind and subjects;
- projection offset and revision match the canonical ledger;
- session-slice delivery schema and semantic checks pass;
- strict loop architecture, registry, and link checks pass;
- delivery documents pass formatting and link checks;
- the Phase 1G generator fence remains active until fresh E4 acceptance.

## Stop Conditions

Stop on changed source bytes, stale base, missing digest, conflicting current
claim, non-atomic release, direct projection edit, fabricated historical fact,
toolchain mismatch without an explicit validation caveat, failed validation,
unresolved human gate, or attempted Phase 1G dispatch before fresh E4.

## Completion

This recovery work order completes only when R1 and R2 are immutable, current
verification claims are released, the projection is reconciled, residual gaps
are explicit, and R3 has produced a fresh independent result. Phase 1G source
implementation begins only after R3 `ACCEPTED` and a separate activation event.
