# Harness PostHook

## Purpose

Apply this archetype after one declared harness operation to validate,
reconcile, contain successors, route recovery, or publish a content-safe
receipt. Select the concrete protocol through a validated
`harness-hook-set/v1` binding.

## Checkpoint

1. Resolve the hook set, binding ID, revision/digest, owner, lifecycle boundary,
   trigger, and deterministic order.
2. Verify the operation receipt and distinguish API/process acceptance from
   canonical read-back or effect settlement.
3. Load the declared output, validation, target, resource, and authority refs.
4. Apply the concrete report-only validation or reconciliation protocol.
5. Normalize the result to `record_only`, `hold`, `stop`, or `request_hitl`.
6. Fence successors when canonical state, validation, integration, or resource
   settlement diverges.
7. Publish a receipt binding operation and read-back digests, limitations,
   residual effects, and recovery/decision owner.
8. Re-read every canonical surface changed by a separately authorized effect.

## Guardrails

- A PostHook cannot prevent or rewrite an operation that already ran.
- A PostHook does not prove rollback, cleanup, integration, issue closure, or
  activation without the owning canonical receipt.
- Handler failure or timeout follows the binding failure policy and is not an
  empty successful observation.
- Report-only results cannot manufacture retries or apply their own advice.

## Report

Record the hook set/binding revision, boundary, operation/read-back digests,
protocol, result, drift, unsettled resources/effects, and recovery or HITL ref.
