# Workflow Patterns

> Generated projection. Pattern names are selection hypotheses, not execution evidence.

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
