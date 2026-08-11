# Session Handoff And Resume Governance Structure

## Purpose

This package operates a durable handoff from the current work session to a new
chat or runtime session. It converts a Resume Capsule from a passive context
summary into a digest-bound ownership and lifecycle protocol.

## Artifact Layout

```text
artifacts/agent-loop/operation/session-handoff-resume/
  loop.yaml
  session-handoff-resume-governance-structure.md
  schemas/
    session-handoff-capsule.schema.json
    session-handoff-acceptance.schema.json
    session-resume-plan.schema.json
  scripts/
    check_session_handoff.py
    test_session_handoff.py
    test_session_handoff_schemas.cjs
  skill/session-handoff-resume-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/handoff-protocol.md
```

## Guaranteed Local References

- [Session Handoff And Resume Contract](../../../loop-architecture/package/session-handoff-resume-contract.md)
- [Session Handoff Hook](../../../loop-architecture/hooks/session-handoff.md)
- [Session Resume Acceptance Hook](../../../loop-architecture/hooks/session-resume-acceptance.md)
- [Work History, Checkpoint, And Recovery Contract](../../../loop-architecture/package/work-history-checkpoint-recovery-contract.md)
- [Runtime Work Session Governance](../../../loop-architecture/core/runtime-work-session-governance.md)
- [Handoff Protocol](skill/session-handoff-resume-loop-operation/references/handoff-protocol.md)

## Discovered Evidence

Each run discovers the selected source session and checkpoint, canonical event
cursor, projection revision, current source and workspace digests, ownership
claims, task and attempt lineage, budgets, human gates, provider capabilities,
Orca or other control-plane state, and intended target constraints. Mutable
run-specific values do not belong in this reusable package.

## Role Separation

| Role                       | Owns                                                              | Must not own                                |
| -------------------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| source handoff coordinator | checkpoint, capsule, seal, offer, source pause                    | target acceptance or implicit claim release |
| target resume coordinator  | exact acceptance, claim reacquisition, retry lineage, resume plan | rewriting source facts or bypassing gates   |
| independent validator      | digest, freshness, lifecycle, ownership, lineage decision         | capsule repair, transfer, or dispatch       |

## Governance And Guardrails

Governance chooses the source checkpoint, handoff mode, target constraint,
retention policy, transfer procedure, retry lineage, and resume gate. Guardrails
reject stale digests, dual ownership, partial acceptance, hidden reasoning
fabrication, provider-local authority, unknown external outcomes, duplicate
attempts, and dispatch before reconciliation.

Narrative and reasoning evidence may be retained when exposed by the source,
but only through managed content refs with classification, access, digest, and
retention. The capsule stays bounded and can be used across providers.

## Workflow

### Phase 0 — Reconcile And Checkpoint

Pause mutation, select the source session, reconcile canonical and projection
state, classify external outcomes, and create a fresh immutable checkpoint.

### Phase 1 — Seal And Offer

Freeze settled work, pending attempts, claim dispositions, next actions,
budgets, gates, evidence refs, and target constraints. Canonically digest the
capsule and offer that exact revision. Source ownership remains active.

### Phase 2 — Accept Or Reject

The distinct target session independently verifies the capsule and persists
one digest-bound acceptance or closed rejection. A rejection leaves the source
state unchanged and can request a fresh capsule.

### Phase 3 — Transfer And Reconcile

Execute source release/authorization and target reacquisition as separate
operations. Reconcile the lifecycle ledger and optional provider, Orca, or
other control-plane evidence. Record a newer recovery epoch and target run.

### Phase 4 — Resume

Create successor attempts only for unfinished work, run the validation ladder,
and resume dispatch only after all semantic checker gates pass. Preserve
accepted outputs and report residual risk.

## Full Transfer And Supervised Continuation

`full_ownership_transfer` is the default for a new chat session: after transfer
settlement the source session stops coordinating. `supervised_continuation`
keeps a parent coordinator and uses normal task/dispatch lifecycle. Both use
the same capsule, acceptance, ownership, freshness, and resume gates.

## Governance Fitness

- Framework layer: work-session, checkpoint/recovery, lifecycle, source-control,
  composition, and evidence governance.
- Context layer: this package's handoff state machine and resume workflow.
- Run layer: concrete session, checkpoint, claims, digests, attempts, and
  external refs.
- Initial control: report-only JSON Schemas and semantic checker.
- Promotion: complete adversarial fixtures, real cross-session trial evidence,
  named runtime owner, migration/recovery procedure, and explicit hard-gate
  acceptance.
- Waivers: no waiver may permit digest mismatch, dual writer ownership,
  fabricated reasoning evidence, or lifecycle-history rewrite.

## Update Rules

Put provider-neutral invariants in the common contract, operating behavior in
this package, and current execution state in the lifecycle ledger or run
artifacts. Provider- or Orca-specific bindings belong in adapters and may not
become canonical authority.

## Reporting Expectations

Report the source and target session refs, capsule digest, checkpoint cursor,
acceptance result, claim settlement, lifecycle reconciliation, retry lineage,
target recovery epoch, validation, resume decision, and residual risk.

Run the report-only checker with:

```sh
python3 artifacts/agent-loop/operation/session-handoff-resume/scripts/check_session_handoff.py \
  --capsule <capsule.json> --digest-only

python3 artifacts/agent-loop/operation/session-handoff-resume/scripts/check_session_handoff.py \
  --capsule <capsule.json> --acceptance <acceptance.json> --plan <resume-plan.json>
```
