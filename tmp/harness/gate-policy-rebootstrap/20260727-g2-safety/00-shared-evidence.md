# G2 Agent Runtime Hard-Safety Gap Review — Shared Evidence

## Run Authority

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- G2 decision:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/80-g2-fan-in-report.md`
- Primary owner:
  `apps/components/core-domain/agent-runtime`
- Adjacent consumer:
  `apps/components/generic-sub-domain/chat-gateway`
- Run kind: review-only implementation packet generation
- Product implementation authorization: none
- Public contract change authorization: none
- Runtime capability activation: none
- P1-P4 state: `not_selected`

## Questions

Review the four current source vetoes independently:

1. capability-aware path/shell command, argument, working-directory,
   redirection, network, and result validation at actual hosts;
2. secret-bearing result detection and redaction before context, trace, error,
   or audit admission;
3. provider-native SDK/CLI/MCP tool registration and host enforcement;
4. execution-time consumption of grant/configuration approval compatibility at
   every grant-backed driver/tool edge.

For each veto, determine:

- the authoritative owner and actual invocation/admission edges;
- current enforcement versus advisory metadata;
- the smallest source and test slice that improves hard safety without opening
  a capability;
- whether an existing public type surface must change;
- dependencies and serialization constraints among the four slices;
- exact negative tests and package/fitness commands;
- what remains denied after the slice;
- stop conditions and residual risk.

## Scope Rules

- Prefer owner-internal contracts and existing public surfaces.
- Do not invent a gateway-owned runtime evaluator.
- Do not add a neutral shared gate package.
- Do not select or implement a P1-P4 feature.
- Do not activate shell, provider-native tools, remote MCP, credentials,
  network, external actions, or distributed A2A.
- Do not edit product source, the active plan, root config, public exports, or
  another reviewer packet.
- Materialized findings must distinguish prevention at the host from
  observation after execution.
- Missing evidence produces a stop/defer result, not a permissive default.

## Required Output

The review packet must include:

- execution provenance;
- invocation/admission edge inventory with exact source references;
- owner/non-owner table;
- one bounded implementation packet per veto;
- dependency DAG and file-ownership collision table;
- public-surface impact;
- accepted/rejected behavior;
- exact focused tests and wider validation;
- stop conditions, residual risk, and recommended first slice.

