# Adaptive Agent Architecture Transition Contract

## Purpose

This report-only package makes active-workflow bottleneck diagnosis,
architecture transition preparation, task redistribution, and same-workload
comparison machine-readable. It distinguishes runtime transition from the
execution strategy registry's pre-activation fallback.

## Records

| Kind                                         | Responsibility                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `workflow-bottleneck-diagnostic/v1`          | bind observation quality, persistence, cause, affected closure, and transitionability           |
| `task-redistribution-protocol/v1`            | classify every in-flight task and bind Contract Net, auction-consensus, or work-stealing details |
| `adaptive-architecture-transition/v1`        | bind source/target topology, guards, safe point, ownership, activation, verification, rollback   |
| `adaptive-architecture-shadow-comparison/v1` | compare two or more architectures under the same frozen workload and noncompensatory gates       |

Examples are structural fixtures, not evidence that a provider supports live
transition.

## Algorithm Boundary

The checker validates closed vocabularies, one-class-per-task partitioning,
dependency closure, safe movement, ownership epochs/fencing, bounded protocol
rounds or steals, anti-oscillation controls, rubric completeness, and
comparison invariance. It does not observe a runtime, calculate a universal
threshold, infer causality, transfer an owner, dispatch work, or activate or
rollback a topology.

Use a consistent snapshot or an adapter-specific equivalent before classifying
in-flight work. `blocked_unsettled` is a valid fail-closed result; silently
dropping an unknown task is not.

## Rubric

[`adaptive-transition-rubric.json`](vocabularies/adaptive-transition-rubric.json)
is noncompensatory. Mandatory failures cannot be offset by latency, cost,
throughput, user-preference fit, or aggregate score. User support applies only
after an eligible set exists and keeps its original projection expiry and
prohibited uses.

## Registry Integration

`execution-strategies.json` retains `fallback.when = before_activation_only`.
Its optional `runtimeTransition` field reports whether an execution strategy is
`unsupported`, a `report_only_candidate`, or `qualified`. No existing strategy
is promoted to `qualified` by this package.

Delivery adapters can bind Contract Net and auction-consensus examples to the
canonical supervisor and hierarchical-delegation kernels. Work stealing is an
execution strategy candidate because it changes scheduling mechanics rather
than the workflow's semantic dependency topology.

## Validation

```sh
node artifacts/loop-architecture/package/adaptive-agent-architecture-transition-contract/scripts/check_adaptive_architecture_transition.cjs --all --pretty
node --test artifacts/loop-architecture/package/adaptive-agent-architecture-transition-contract/scripts/test_adaptive_architecture_transition.cjs
```

## References

- [Adaptive Agent Architecture Transition Governance](../../core/adaptive-agent-architecture-transition-governance.md)
- [Distributed Collaboration And Consensus Governance](../../core/distributed-collaboration-and-consensus-governance.md)
- [Workflow Pattern Registry Contract](../workflow-pattern-registry-contract/README.md)
- [Operational Observability Contract](../operational-observability-contract/README.md)
- [User Understanding Projection Contract](../user-understanding-projection-contract/README.md)
