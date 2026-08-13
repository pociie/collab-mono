# Option O4: External Effect Receipts And Reconciliation

## Status And Selection Trigger

- Status: `not-selected; effect-family-required`.
- Target level: L5.
- Select for one named mutation family when timeouts, duplicates, partial
  completion, stale reads or owner-axis disagreement can leave outcome unknown.

## Outcome

Record normalized pre-effect intent and post-effect owner evidence, then
reconcile requested, observed, duplicate and unknown outcomes without treating
one system's success as total lifecycle completion.

## Entry Gate And Owners

- exact provider/tool/effect family and canonical item identity selected;
- effect authority, provider reread and reconciliation owners named;
- request fingerprint and duplicate-equivalence semantics defined;
- private receipt retention/classification accepted;
- terminal, retryable, duplicate, rejected and unknown states agreed.

## Implementation Slices

1. Define an effect-specific intent and receipt schema bound to context digest,
   authority ref, exact target, request fingerprint and observation revision.
2. Capture a fresh pre-read, one effect attempt, and authoritative post-read.
3. Normalize provider-specific responses without erasing raw uncertainty.
4. Implement duplicate lookup and `unknown_before_retry` reconciliation.
5. Project independent Git, GitHub, Orca, validation, review and resource axes
   where relevant.
6. Route unresolved unknowns to one accountable owner and feedback loop.

## Acceptance And Telemetry

- success, validation rejection, auth loss, timeout-before-effect,
  timeout-after-effect, duplicate, delayed consistency, wrong target and
  provider-unavailable fixtures;
- assert that blind retry never follows an unknown result;
- measure unknown rate/age, duplicate detection, reconciliation latency,
  target mismatch and manual resolution;
- independent effect-owner acceptance for each supported mutation family.

## Rollback, Settlement And Replan

Disable new receipt-driven automation while preserving outstanding unknown
outcomes and evidence under retention policy. Reconcile or explicitly hand off
every in-flight effect before declaring resource settlement. Replan after the
same unknown fingerprint repeats or provider semantics change.

## Non-Scope And Successor Decision

No restart-safe delivery or generic provider abstraction is implied. If losing
accepted intent across restart is unacceptable and apply can be idempotent or
reconciled, O5 may be selected for this same effect family.
