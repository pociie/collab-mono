# Phase 23 Shared Evidence

## before

- The governance ledger reserved `plan.budget.maxCandidates`.
- Final settlement used:
  `initial request candidate count + planned regeneration count`.
- `ImageGenerationOperationProjection` already retained unique
  `startedCandidateIds`, but the orchestrator ignored it for settlement.
- `startDesignImageOperation` prematurely projected the entire initial
  candidate count as dispatched.

## after contract

- Reservation still uses the complete configured ceiling.
- An active operation starts with observed dispatch count zero.
- Explicit `candidate-started` records a unique candidate inside a dispatch.
- Candidate success/failure implies start for defensive adapter compatibility.
- Initial and regeneration dispatch counts are added, so regenerating the same
  candidate is a new unit.
- Settlement, durable governance, ledger totals, and generation metrics use the
  same observed count.
- Terminal replay performs no second dispatch or settlement.

## safety

No image or critic provider credential was used. Tests use fake ports and
in-memory governance only for the accounting matrix.
