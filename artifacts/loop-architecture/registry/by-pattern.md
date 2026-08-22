# Workflow Patterns

> Generated projection; lifecycle `report_only_candidate`; authority effect `none`. Generated pages never own meaning.
> Source: `artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json` projection `domains, contextMapEdges, conflicts` (canonical_route_input_projection_sha256) @ `sha256:86598c44f95d0fc93f372bfede923430843186369e5a2b7979f6a2eb88aaa406`.
> Source: `artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json` projection `$rawBytes` (raw_sha256) @ `sha256:151661e7fd4ac50af9710245655803b08c532b481314a54b5d5a7241231b2a99`.
> Source: `artifacts/loop-architecture/package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json` projection `$rawBytes` (raw_sha256) @ `sha256:e4fc8fec6d1644e7b380bec60bbe078a9dc56d4abbd7ad09373a997568b8af52`.
> Source: `artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json` projection `$rawBytes` (raw_sha256) @ `sha256:b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57`.
> Source: `docs/report/README.md` projection `$rawBytes` (raw_sha256) @ `sha256:896711e17ae419042e8c5ebcdf38f3890fcc78b5de5e9b59041bf40fc37c6d77`.

| Pattern                   | Select when                                                                     | Protocol                                                                                                                          | Checked example                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pipeline`                | Ordered outputs become later inputs.                                            | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json)                |
| `fan_out_fan_in`          | Static independent lanes share one immutable input and require lossless fan-in. | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/fan-out-fan-in.example.json)          |
| `expert_pool`             | One capability-specific specialist must be selected from alternatives.          | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/expert-pool.example.json)             |
| `generator_validator`     | A bounded candidate is produced, independently checked, and revised or stopped. | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/generator-validator.example.json)     |
| `supervisor`              | Assignments must change from runtime observations within finite caps.           | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/supervisor.example.json)              |
| `hierarchical_delegation` | Real nested ownership requires local synthesis at each level.                   | [protocol](../../agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/hierarchical-delegation.example.json) |

Selection owner: [artifacts/loop-architecture/core/pre-route-workflow-resolution.md](../core/pre-route-workflow-resolution.md).

Execution owner: [artifacts/agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md](../../agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md).

## Extension Decision Boundary

The six rows above are the closed canonical kernel set for this framework revision. Context delivery adapters may extend a compatible canonical parent; providers, runtimes, transports, and composition modifiers are not additional patterns.
