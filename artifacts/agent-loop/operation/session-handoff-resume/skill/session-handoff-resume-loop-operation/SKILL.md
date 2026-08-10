---
name: session-handoff-resume-loop-operation
description: Use when unfinished work must move from the current session to a new chat or runtime session through a sealed Resume Capsule, explicit acceptance, ownership transfer, freshness reconciliation, and retry-safe resume.
---

# Session Handoff Resume Loop Operation

## Use This Skill When

- the user asks to continue or retry work in a new session;
- context exhaustion or session replacement requires a durable handoff;
- a Resume Capsule must transfer ownership, not only summarize work;
- provider or Orca session state must be reconciled before resume.

## Procedure

1. Read the common session-handoff contract and both handoff hooks.
2. Pause source mutation and select an explicit reconciled checkpoint.
3. Build a bounded capsule using the local schema.
4. Persist exposed narrative/reasoning material through managed content refs;
   never invent unavailable hidden provider reasoning.
5. Canonically digest, seal, and offer the capsule while retaining source
   ownership.
6. In a distinct target session, verify and accept or reject the exact digest.
7. Build a read-only resume plan with a newer recovery epoch.
8. Settle source claims and target claims as separate receipts.
9. Reconcile canonical lifecycle with optional provider and Orca refs.
10. Run the checker. Resume only on `ready_to_resume`.
11. Report target lineage, preserved work, validation, and residual risk.

## Required References

- `../../../../../loop-architecture/package/session-handoff-resume-contract.md`
- `../../../../../loop-architecture/hooks/session-handoff.md`
- `../../../../../loop-architecture/hooks/session-resume-acceptance.md`
- `references/handoff-protocol.md`

## Guardrails

- Receipt is not acceptance; acceptance is not resume.
- The source retains ownership until accepted transfer settlement.
- Do not accept a different or expired digest.
- Do not retry settled work or reuse an attempt id.
- Do not infer canonical state from worker completion or external task status.
- Keep provider and control-plane refs non-authoritative.
- Stop on unresolved human gates, unknown outcomes, or claim conflicts.
