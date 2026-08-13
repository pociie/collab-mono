# Harness PreHook

## Purpose

Apply this archetype before one declared harness operation when the operation
needs bounded context, readiness, policy, authority, ownership, or safety
evidence. Select a concrete hook protocol through a validated
`harness-hook-set/v1` binding; this document does not replace that protocol.

## Checkpoint

1. Resolve the hook set, binding ID, revision/digest, owner, lifecycle boundary,
   trigger, and deterministic order.
2. Verify that the observed operation has not crossed the boundary.
3. Load only the declared input contracts and content-safe evidence refs.
4. Confirm handler capability, timeout, failure policy, idempotency keys, and
   current authority mode.
5. Run or manually apply the concrete report-only protocol.
6. Normalize its result to `continue`, `hold`, `stop`, `request_hitl`, or
   `record_only` without applying the recommended effect by implication.
7. Publish a receipt binding input digest, handler revision, result, limitation,
   and decision ref when required.
8. Re-read the canonical source before the operation proceeds.

## Guardrails

- A PreHook may not claim rollback because the selected effect has not run.
- Missing Tier 0/1 evidence routes to `hold`, `stop`, or `request_hitl`, not an
  empty success.
- Report-only results do not grant permission, dispatch, source ownership,
  merge, deployment, or provider mutation authority.
- A provider command-hook adapter must be separately reviewed and promoted.

## Report

Record the hook set/binding revision, boundary, trigger, input digest, protocol,
outcome, warning/blocker, failure policy, and next authorized operation.
