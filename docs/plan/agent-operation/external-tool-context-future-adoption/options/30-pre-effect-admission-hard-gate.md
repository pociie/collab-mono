# Option O3: Pre-Effect Admission Hard Gate

## Status And Selection Trigger

- Status: `not-selected; blocked-on-runtime-owner-and-evidence`.
- Target level: L4.
- Select only when a concrete unsafe-start or unsafe-mutation class must be
  prevented consistently and shadow evidence shows an enforceable signal.

## Outcome

Immediately before a selected effect, compare portable context, fresh private
binding, authority, target and provider state; produce allow, deny or unknown.
Only allow can reach the existing effect owner. The receipt records what was
compared without claiming provider atomicity.

## Entry Gate And Owners

- O1 shadow evidence and its false-selection analysis accepted;
- O2 available if private mutable facts are required;
- exact enforcement point and bypass owner selected;
- authority source and fail-open/fail-closed policy explicit per effect class;
- feature flag, rollback, latency budget and outage behavior accepted;
- required comparison cannot race beyond the stated guarantee, or the result
  is described as advisory rather than atomic.

## Implementation Slices

1. Define admission input/output and reason codes at the application boundary.
2. Implement fresh capability, target, context-digest, authority and provider
   revision comparisons through ports.
3. Add deny/unknown handling and a human escalation path without silent bypass.
4. Integrate one narrow effect behind a disabled-by-default feature flag.
5. Shadow first, then canary with explicit promotion record.
6. Emit admission receipts and correlate them with actual effect/outcome.

## Acceptance And Telemetry

- stale context, changed HEAD/item, revoked auth, missing capability, unknown
  provider, timeout, concurrent change and unauthorized bypass fixtures;
- measure false allow, false block, unknown, bypass, latency and post-effect
  divergence;
- demonstrate that disabling the gate restores the previous owner path without
  fabricating acceptance;
- independent runtime and effect-owner review.

## Rollback, Settlement And Replan

Disable enforcement through the approved flag and return to L1/L2 advisory
evidence. Preserve deny/unknown/divergence receipts. If the same race remains
after fresh compare, stop retries and evaluate O6/O7 instead of tightening a
sequential CLI check.

## Non-Scope And Successor Decision

No durable delivery, automatic retry, product atomicity or widened mutation
authority. Select O4 for effect outcome reconciliation; select O6/O7 only if
the required correctness property is genuinely atomic.
