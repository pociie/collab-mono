# Phase 5 — Integration And Hardening

## Outcome

Expose accepted session history, checkpoint inspection, rollback dry-run,
approved recovery, resume, and fork controls through runtime adapters and
read-only consumers while preserving module ownership.

## Integration Order

1. Add stable Agent Runtime inbound and read-model exports.
2. Wire concrete persistence/source-control adapters in composition.
3. Add private Gateway command mapping and parity tests.
4. Add explicit user-facing controls only after private parity.
5. Publish bounded completion/recovery summaries to Reporting.
6. Add a Provenance read adapter for plan, slice, assignment, validation,
   checkpoint, commit, rollback, and recovery traversal.
7. Add observer timeline/diff/readiness views.
8. Promote stable report-only checks through warning, strict, then hard-gate
   lifecycle decisions.

## Review And Backpressure

Risk-tier review by effect. Read-only timeline changes use focused checks;
schema, destructive source restore, external compensation, and public controls
require deterministic gates plus declared human/integration acceptance.
Pause new dispatch when recovery review or unvalidated output exceeds the
configured queue boundary.

## Validation

Run affected package checks first, then Gateway build/test, end-to-end recovery
fixtures, `npm run typecheck`, `npm run fitness`, loop checks, and the applicable
runtime smoke. Evidence must include exact commands and results.

## Rollback And Stop

Disable public/runtime bindings while retaining canonical facts and read-only
projections. Stop if Gateway or UI reads projection files as control truth,
Reporting becomes the runtime writer, Provenance mutates the ledger, or public
compatibility cannot be proven.
