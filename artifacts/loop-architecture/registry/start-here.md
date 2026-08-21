# Loop Architecture Start Here

> Generated from `documentation-surface-catalog/v1`. Do not edit this projection directly.

Choose one intent. Each route names one entry owner, optional next contracts, and a stop condition.

| Intent                             | Entry owner                                                                                                                                                                                                              | Stop condition                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `understand_documentation_surface` | [artifacts/loop-architecture/package/context-documentation-governance.md](../package/context-documentation-governance.md)                                                                                                | Do not treat generated navigation, candidate evidence, or registration as authority. |
| `operate_loop`                     | [artifacts/loop-architecture/core/loop-governance.md](../core/loop-governance.md)                                                                                                                                        | Stop when the objective, owner, or active slice is unknown.                          |
| `plan_bounded_slice`               | [artifacts/loop-architecture/core/plan-execution-efficiency-governance.md](../core/plan-execution-efficiency-governance.md)                                                                                              | Stop when no accepted active slice exists.                                           |
| `select_workflow_pattern`          | [artifacts/loop-architecture/core/pre-route-workflow-resolution.md](../core/pre-route-workflow-resolution.md)                                                                                                            | Keep the candidate report-only while blockers or capability facts are missing.       |
| `execute_selected_pattern`         | [artifacts/agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md](../../agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md) | Return to pre-route when the accepted candidate or runtime binding is stale.         |
| `review_candidate`                 | [artifacts/loop-architecture/package/agent-review-architecture-contract/README.md](../package/agent-review-architecture-contract/README.md)                                                                              | A reviewer cannot mutate or independently accept its own subject.                    |
| `coordinate_worktrees`             | [artifacts/loop-architecture/core/worktree-lifecycle-governance.md](../core/worktree-lifecycle-governance.md)                                                                                                            | Unresolved dirty ownership permits read-only review only.                            |
| `compose_knowledge`                | [artifacts/loop-architecture/core/knowledge-governance.md](../core/knowledge-governance.md)                                                                                                                              | Retrieval never supplies authority or publication acceptance.                        |
| `observe_and_improve`              | [artifacts/loop-architecture/core/operational-observability-governance.md](../core/operational-observability-governance.md)                                                                                              | Weak joins suppress outcome and efficiency conclusions.                              |
| `deliver_and_integrate`            | [artifacts/loop-architecture/core/slice-delivery-observability-governance.md](../core/slice-delivery-observability-governance.md)                                                                                        | Validation, acceptance, integration, and settlement remain separate decisions.       |
| `create_or_improve_package`        | [artifacts/loop-architecture/package/loop-package-standard.md](../package/loop-package-standard.md)                                                                                                                      | Do not register one-off task state as a reusable package.                            |

## Current Lifecycle Projection

- `candidate`: 11
- `operating`: 130

Candidate means reviewable metadata, not acceptance or integration readiness.

## Deeper Views

- [By intent](./by-intent.md)
- [By lifecycle](./by-lifecycle.md)
- [By workflow pattern](./by-pattern.md)
- [By execution strategy](./by-execution-strategy.md)
- [Exhaustive compatibility registry](./loop-artifact-index.md)
