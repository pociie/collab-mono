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

## Procedure

1. Read the common contract and review hook.
2. If a requirement change is unresolved, run Active Work Change Impact first.
3. Materialize one bounded snapshot without secrets or raw reasoning/tool
   payloads.
4. Derive snapshot and assignment-set digests.
5. Run the report-only evaluator.
6. Preserve every reason while selecting the strongest primary decision.
7. Route the report to the existing coordinator or capability owner.
8. After an authorized intervention, capture a new snapshot before resume.

## Guardrails

- Do not call Orca or Git mutation from the evaluator.
- Do not infer ownership from terminal count or filesystem access.
- Do not equate worker completion with validation or integration.
- Do not let HITL widen authority beyond declared capability-owner refs.
- Do not send terminal input, stop workers or resolve gates from a report-only
  result.
- Do not rewrite an earlier snapshot after the workspace changes.

## Output

Return the primary decision, snapshot and assignment-set digests, stable reason
codes, affected refs and required next action.

Read [Supervision Protocol](references/supervision-protocol.md) for snapshot,
decision and routing details.
