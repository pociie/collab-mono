# Minimal Phase Entry

Use this compact record for an ordinary bounded phase. Keep it in the canonical
runtime ledger; do not create a tracked readiness document unless guarded
readiness is triggered.

- Contract version: `minimal-phase-entry/v1`
- Phase ref and generation:
- Plan ref and digest:
- Previous phase delivery ref:
- Objective and boundary owner:
- Owned paths:
- Dependency result and evidence refs:
- Authority result and evidence refs:
- Human decision: `not_required` / `required` / `resolved`
- Focused validation and escalation triggers:
- Stop conditions:
- Readiness passes: `1`
- Document correction cycles: `0` / `1`
- Context curator runs: `0` / `1`
- Declared successor and maximum successor audits:
- Commit granularity: `phase_atomic`
- Commit policy and authority:
- Decision: `execute_now` / `ask_human` / `blocked`
- Next action:

When the decision is `ask_human`, include one consolidated request with the
known facts, missing decision, why it changes execution, recommended choice,
alternatives when material, and the exact resume action. Do not dispatch an
auditor or broaden discovery to infer the user's intent.
