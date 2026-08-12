---
name: execution-supervision-loop-operation
description: Use when active multi-agent repository work needs a digest-bound report-only decision to continue, warn, hold integration, checkpoint, request HITL, or stop for a stable safety invariant.
---

# Execution Supervision Loop Operation

Use this skill after active-work discovery or at a meaningful execution,
validation, recovery or integration checkpoint.

## Required Inputs

- immutable repository and integration-target baseline;
- normalized active assignments, owners, access, claims and liveness;
- candidate digests, validation state and integration predecessors;
- lifecycle divergence and queue-capacity observations;
- governing-contract digest and required gates;
- referenced HITL decision packets;
- expected and observed toolchain.
- canonical Delivery state, repeated progress fingerprint, checkpoint count,
  bounded activity or declared wait, and current inspector disposition.

## Procedure

1. Read the common contract and review hook.
2. If a requirement change is unresolved, run Active Work Change Impact first.
3. Materialize one bounded snapshot without secrets or raw reasoning/tool
   payloads.
4. Derive snapshot and assignment-set digests.
5. Run the report-only evaluator.
6. For an orchestration timeout or Delivery, run the checkpoint router. Process
   an unacknowledged Delivery before considering inspection.
7. Activate no more than one inspector only when the router returns
   `dispatch_inspector`; bind it to the exact snapshot and fingerprint.
8. Preserve every reason while selecting the strongest primary decision.
9. Route the report to the existing coordinator or capability owner.
10. After an authorized intervention, capture a new snapshot before resume.

## Guardrails

- Do not call Orca or Git mutation from the evaluator.
- Do not infer ownership from terminal count or filesystem access.
- Do not equate worker completion with validation or integration.
- Do not let HITL widen authority beyond declared capability-owner refs.
- Do not send terminal input, stop workers or resolve gates from a report-only
  result.
- Do not rewrite an earlier snapshot after the workspace changes.
- Do not activate an inspector from elapsed duration or timeout alone.
- Do not redispatch an inspector after the same fingerprint reaches its limit
  or the prior inspector fails without an environment change.

## Output

Return the primary decision, snapshot and assignment-set digests, stable reason
codes, affected refs and required next action.

Read [Supervision Protocol](references/supervision-protocol.md) for snapshot,
decision and routing details.
