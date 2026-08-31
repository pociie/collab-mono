# Harness PostHook

> Native protocol companion for
> [`hook:harness-post-hook`](./hook.json). Gate definitions attach this reusable
> protocol; consumers select the attachment through an exact Gate binding.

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
9. For a material non-communication operation, emit one
   `loop-step-receipt/v1` bound to the current context/tool/memory digest. Record
   precheck, operation, and post-read refs; settled or unknown effect state;
   before/after context digests and transformations; canonical event cursor;
   memory candidates; validation; limitations; checkpoint decision; and the
   next loop decision.
10. Append accepted episodic facts through the canonical session ledger before
    advancing its cursor. Reassemble or invalidate execution context from
    sourced observations. Do not publish semantic or procedural memory without
    destination-owner validation and admission.
11. When user-support items were consumed, record their refs and recipient,
    explicit corrections, support-item invalidations, disclosure omissions,
    false-proceed or false-ask candidates, and exact accepted-outcome join when
    available. Do not turn silence, tool use, speed, completion, or one outcome
    into a durable persona trait.

## Guardrails

- A PostHook cannot prevent or rewrite an operation that already ran.
- A PostHook does not prove rollback, cleanup, integration, issue closure, or
  activation without the owning canonical receipt.
- Handler failure or timeout follows the binding failure policy and is not an
  empty successful observation.
- Report-only results cannot manufacture retries or apply their own advice.
- An unknown material effect remains unsettled, fences successors, and cannot
  be hidden by a successful model response or memory write.
- A successful output cannot promote its persona, support projection, rubric,
  metric threshold, or personalization policy.

## Report

Record the hook set/binding revision, boundary, operation/read-back digests,
protocol, result, drift, unsettled resources/effects, and recovery or HITL ref.
When applicable, include the digest-bound loop-step receipt described by the
[AI Execution Envelope Contract](../../../agent-loop/spec/ai-execution-envelope/contract-overview.md#context-tool-and-memory-join).
Include user-support observations only as opaque refs, metric records, and
limitations; exclude identities, prompts, transcripts, private reasoning, and
content-bearing preference text.
