# Execution Strategies

> Generated projection; lifecycle `report_only_candidate`; authority effect `none`. Generated pages never own meaning.
> Source: `artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json` @ `sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf`.
> Source: `artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json` @ `sha256:151661e7fd4ac50af9710245655803b08c532b481314a54b5d5a7241231b2a99`.
> Source: `artifacts/loop-architecture/package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json` @ `sha256:e4fc8fec6d1644e7b380bec60bbe078a9dc56d4abbd7ad09373a997568b8af52`.
> Source: `artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json` @ `sha256:b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57`.
> Source: `docs/report/README.md` @ `sha256:8a085f8f188af0531bf573a1b1cc8983b99f9d9d4ab94ccfd380ecab65191602`.

| Strategy                            | Surface category        | Supported canonical kernels                                                                                 | Fallback                                                                           | Example                                                                                                           |
| ----------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `strategy.local.coordinator/v1`     | `local_coordinator`     | `pipeline`, `expert_pool`, `generator_validator`                                                            | none                                                                               | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/pipeline.example.json)                |
| `strategy.openai.codex_subagent/v1` | `delegated_subagent`    | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, `hierarchical_delegation` | `strategy.local.coordinator/v1` (`pipeline`, `expert_pool`, `generator_validator`) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/strategy-codex-subagent.example.json) |
| `strategy.orca.orchestration/v1`    | `orchestration_runtime` | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, `hierarchical_delegation` | `strategy.local.coordinator/v1` (`pipeline`, `expert_pool`, `generator_validator`) | [example](../../agent-loop/operation/workflow-pattern-execution/examples/v2/moderated-debate.example.json)        |

## Registered Context Extensions

- `delivery.context.moderated_debate.v1` extends `delivery.generator_validator.v2` for kernel `generator_validator` on `orchestration_runtime`.
