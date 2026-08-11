# Model Cost Selection Hook

## Purpose

Use this hook after the phase, capability envelope, composition, and role bounds
are known and before an assignment is activated. It selects a report-only or
effective model execution decision with explicit cost, compatibility, and
escalation evidence.

The hook follows
[Model Cost Routing Governance](../core/model-cost-routing-governance.md) and
[Model Execution Cost Policy Contract](../package/model-execution-cost-policy-contract.md).

## Selection Checkpoint

For each model-backed assignment:

1. Materialize the bounded workload facts and output-contract ref.
2. Load the role's allowed quality and reasoning bounds.
3. Load the provider capability and pricing snapshot selected for the run.
4. Remove candidates that fail endpoint, tool, modality, context, service-tier,
   data, or execution-surface compatibility.
5. Estimate full assignment cost, including required validation and the allowed
   retry/escalation path.
6. Rank viable candidates by expected cost per successful task.
7. Record the selected and rejected candidate refs, reasons, estimate
   classification, price snapshot, and budget state.
8. Confirm `authorityEffect: none` and retain every existing human and
   capability gate.
9. If a required user-owned budget, latency, quality, or compatibility choice
   is missing, record `ask_human`; do not start broader discovery.
10. Activate only after the session checkpoint references the accepted model
    decision and cost envelope.

## Running Checkpoint

After every model response or model-backed worker completion, record:

- requested and returned model identity;
- canonical effort and any surface-only preset;
- endpoint, service class, attempt, and pricing snapshot;
- input, cached-input, cache-write, output, reasoning, tool, container, and
  other metered usage when available;
- estimated and actual cost classification;
- latency, output-contract result, validation refs, and failure fingerprint;
- assignment and phase budget remaining.

Do not declare exact cost while a priced component is unknown.

## Escalation Checkpoint

Escalation is permitted only when:

- the failure is attributable to model quality or reasoning rather than missing
  requirements, tools, authority, context, or broken validation;
- the next candidate stays inside role and hard budget bounds;
- the phase has not consumed its one automatic escalation;
- the strategy changes and the same failure fingerprint is not repeated;
- expected quality benefit is supported by evaluation or bounded evidence.

Otherwise ask the human owner, allow an explicitly degraded outcome, rescope,
or stop. `xhigh`, `max`, pro, or a surface-specific premium preset is never a
default readiness action.

## Report

Report:

- assignment and workload refs;
- selected provider/model/quality/effort/endpoint/service class;
- catalog, pricing, cost envelope, and capability-snapshot refs;
- estimate and actual usage classification;
- selected/rejected reasons;
- validation result and cost per successful task when available;
- escalation, human decision, degradation, or stop action;
- remaining phase budget and next action.

## Stop Conditions

Stop before dispatch when:

- the provider or price snapshot is unavailable or stale by policy;
- the candidate violates endpoint, role, context, modality, tool, or budget
  constraints;
- a surface preset is treated as a canonical effort;
- model selection is being used as an authority decision;
- required validation would be weakened for cost;
- an unchanged failed strategy would be retried;
- actual model identity or usage cannot be observed well enough for the
  accepted rollout stage.
