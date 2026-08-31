# Harness PreHook

> Native protocol companion for
> [`hook:harness-pre-hook`](./hook.json). Gate definitions attach this reusable
> protocol; consumers select the attachment through an exact Gate binding.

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
9. For a material non-communication operation, resolve the current
   `context-tool-memory-binding/v1`; verify its objective/target revision,
   context digest, event cursor, selected tool, capability/effect constraints,
   authority ceiling, and exact-target/pre-read/idempotency/approval policy.
   Hold when the binding is stale or the operation is absent from it.
10. When a `mode-user-support-projection/v1` is bound, verify its objective,
    target, mode-state, consumer, context, persona, and integrity digests;
    expiry and invalidation state; protected non-effects; and recipient support
    refs. Hold on a stale, whole-persona, unsupported-inference, synthetic-as-
    observed, or authority-bearing projection.

## Guardrails

- A PreHook may not claim rollback because the selected effect has not run.
- Missing Tier 0/1 evidence routes to `hold`, `stop`, or `request_hitl`, not an
  empty success.
- Report-only results do not grant permission, dispatch, source ownership,
  merge, deployment, or provider mutation authority.
- A provider command-hook adapter must be separately reviewed and promoted.
- A context/tool/memory binding is report-only evidence and cannot satisfy a
  missing authority or approval decision.
- Persona or user-support evidence cannot establish identity, permission,
  competence, reviewer independence, effect permission, or acceptance.

## Report

Record the hook set/binding revision, boundary, trigger, input digest, protocol,
outcome, warning/blocker, failure policy, and next authorized operation.
When applicable, include the context/tool/memory binding ref and digest and the
selected tool-policy entry. See the
[AI Execution Envelope Contract](../../../agent-loop/spec/ai-execution-envelope/contract-overview.md#context-tool-and-memory-join).
When personalization is bound, include only the user-support projection
ref/digest, selected item refs, omissions, claim ceiling, expiry, and check
disposition.
