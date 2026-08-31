# Distributed Collaboration Contract

## Purpose

This package provides report-only, provider-neutral contracts for:

- bounded moderated debate and independent or iterative group consultation;
- digest-, claim-, lease-, epoch-, and fencing-bound active-owner transfer;
- checkpointed synthesis-owner continuity with manual or provider-backed
  successor selection; and
- paired central fan-in versus hierarchical local-synthesis shadow comparison.

The contracts compose with the six canonical workflow kernels. They do not add
a kernel, operate a runtime, elect a real leader, move a claim, replicate a
control log, accept an output, or promote a gate.

This package is the canonical reusable owner of the bounded collaboration,
active-owner transfer, synthesis continuity, and shadow-comparison semantics
below. A Skill may guide one repeatable preparation or validation procedure;
it must not become the owner of protocol topology, ownership, fencing,
authority, or acceptance policy.

## Record Kinds

| Kind                               | Responsibility                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `collaboration-protocol/v1`        | participants, rounds, speaking, claims, termination, dissent, and checkpoints                                |
| `active-owner-transfer/v1`         | exact bounded scope ownership transition and stale-owner fencing                                             |
| `synthesis-owner-continuity/v1`    | checkpoint, eligibility, election/selection, failover, and safe-stop evidence                                |
| `hierarchical-delegation-pilot/v1` | real ownership levels, local synthesis, capability/settlement evidence, failure scenarios, and pilot metrics |
| `workflow-shadow-comparison/v1`    | comparable workload, control/treatment variants, safety gates, metrics, and disposition                      |

## Rubric

[`distributed-collaboration-rubric.json`](vocabularies/distributed-collaboration-rubric.json)
separates mandatory, qualifying, comparative, and observational criteria. It
uses `non_compensatory_no_scalar_total`: failed authority, boundedness,
evidence/dissent retention, fencing, recovery, privacy, or settlement cannot
be offset by lower latency, cost, or coordinator load.

`structurally_valid_only` is the highest disposition available without actual
paired measurements. `eligible_report_only` requires every mandatory gate to
pass, comparable workload evidence, all required metrics, and no live authority
effect. A later owner decides whether a measured result warrants another pilot;
the checker cannot activate anything.

## Protocol Mapping

- `independent_panel` binds to `fan_out_fan_in` with one round and independent
  speakers;
- `moderated_debate` and `iterative_consultation` bind to
  `generator_validator` with finite rounds and independent validation;
- ownership and synthesis continuity remain lifecycle contracts, not workflow
  patterns or collaboration protocols.

## Runtime Pilot Boundary

The examples are deterministic fixtures. A real hierarchical pilot must emit
runtime capability, dispatch, acknowledgement, handoff, validation, checkpoint,
claim, lease, settlement, trace, and observation evidence from the selected
execution surface. Do not copy example receipts into a runtime result.

## Validation

```sh
node artifacts/agent-loop/meta/agent-coordination-policy/distributed-collaboration/scripts/check_distributed_collaboration_contract.cjs \
  --input artifacts/agent-loop/meta/agent-coordination-policy/distributed-collaboration/examples/moderated-debate.example.json --pretty

node artifacts/agent-loop/meta/agent-coordination-policy/distributed-collaboration/scripts/test_distributed_collaboration_contract.cjs
```

The test suite includes invalid role collapse, unbounded debate, missing
dissent retention, invalid ownership epochs, absent fencing, unsafe resumption,
incomparable variants, missing pilot metrics, and compensatory eligibility.

## References

- [Adaptive Agent Architecture Transition Contract](../../../improvement/reusable-artifact-capability-lifecycle/adaptive-agent-architecture-transition/contract.md)
- [Workflow Pattern Registry Contract](../../../work/workflow-pattern-execution/pattern-kernel-compatibility/contract.md)
- [Runtime Work Session Governance](../../../work/session-handoff-resume/runtime-work-session-governance.md)
- [Operational Observability Contract](../../../observation/execution-supervision/operational-observability/contract.md)
- [Source synthesis](../../../../knowledge/sources/distributed-agent-collaboration-and-consensus.md)
