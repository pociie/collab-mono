# Execution Strategies

> Generated projection. Strategy registration grants no capability, authority, validation, acceptance, delivery, or settlement effect.

| Strategy                            | Surface category        | Supported canonical kernels                                                                                 | Fallback                                                                           | Example                                                                                                           |
| ----------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `strategy.local.coordinator/v1`     | `local_coordinator`     | `pipeline`, `expert_pool`, `generator_validator`                                                            | none                                                                               | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json)                |
| `strategy.openai.codex_subagent/v1` | `delegated_subagent`    | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, `hierarchical_delegation` | `strategy.local.coordinator/v1` (`pipeline`, `expert_pool`, `generator_validator`) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/strategy-codex-subagent.example.json) |
| `strategy.orca.orchestration/v1`    | `orchestration_runtime` | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, `hierarchical_delegation` | `strategy.local.coordinator/v1` (`pipeline`, `expert_pool`, `generator_validator`) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json)        |

## Registered Context Extensions

- `delivery.context.moderated_debate.v1` extends `delivery.generator_validator.v2` for kernel `generator_validator` on `orchestration_runtime`.
