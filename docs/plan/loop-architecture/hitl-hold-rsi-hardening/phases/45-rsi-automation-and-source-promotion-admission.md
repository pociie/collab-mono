# Phase 45 — RSI Automation And Source Promotion Admission

## Outcome

Add a deterministic admission boundary that can automatically request bounded
candidate generation and independent validation, and can make a source-
promotion operation automatically invocable when exact standing authority and
all lifecycle/effect preconditions are already present.

## Owned Changes

- add an Adaptive Execution Control automation-admission algorithm, schemas,
  Rubric, research trace, fixtures, and tests;
- distinguish `observe_only`, `candidate_and_validation`, and
  `promotion_under_standing_authority` modes;
- emit one provider-neutral action candidate for candidate generation,
  validation, owner acceptance, lifecycle transition, source promotion,
  read-back verification, reconciliation, or promoted-outcome recording;
- bind baseline/candidate digests, separated roles, consumer closure,
  migration/rollback, standing authorization, owner acceptance, lifecycle
  transition, worktree settlement, source pre-read, effect capability, finite
  cycle budget, post-effect receipts, and idempotency.

## Acceptance Evidence

- candidate generation and validation can be automatically invocable inside a
  finite remaining-cycle budget;
- an RSI observation alone cannot promote source;
- source promotion is automatically invocable only when exact authorization,
  acceptance, transition, validation, rollback, settlement, pre-read, and
  capability evidence pass non-compensatory checks;
- applied or unknown effects route to read-back verification or
  reconciliation before replay;
- verified promotion records an outcome for a later RSI cycle and does not
  rewrite historical evidence.

## Non-Goals And Stop Conditions

The algorithm performs no source write and creates no authority receipt. Stop
on stale baseline, role collision, target-root escape, exhausted cycle budget,
missing rollback, unsettled worktree, revoked/stale authorization, rejected
acceptance/transition, unchanged fingerprint, or unresolved effect state.

