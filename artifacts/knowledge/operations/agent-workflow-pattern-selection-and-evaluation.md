# Agent Workflow Pattern Selection And Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `selection and report-only evaluation of single- and multi-agent workflow patterns`
- Owners: `agent-operation and operational-observability owners`
- Tags: `agent-pattern, pipeline, parallel, routing, evaluator, supervisor, hierarchy, observability`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on orchestration lifecycle/cost contract change`
- Content revision: `workflow-pattern-evaluation/v1`
- Reuse role: `portable selection, evidence, attribution, and evaluation procedure`

## Summary

Choose the lowest-complexity workflow that reliably satisfies the output and
authority boundaries. Treat pattern names as hypotheses until the run produces
pattern-specific evidence. Evaluate a pattern through five distinct states:
`selected`, `activated`, `completed`, `accepted`, and `converged`. Attribute
tokens, cost, and time only through an exact join from usage to an accepted
outcome, and prevent nested patterns from double-counting the same execution.

## Scope And Applicability

Apply this procedure to engineering work that may use a deterministic pipeline,
parallel review, specialist routing, generate/validate revision, dynamic worker
supervision, or multi-level delegation. It applies before dispatch and again at
fan-in and final delivery. It does not require multi-agent execution, prescribe
a provider, or authorize a runtime effect. A small or well-defined task should
remain coordinator-only when added orchestration cannot show a measurable
quality, latency, authority, or context benefit.

## Knowledge Claims

| Claim ID                                | Epistemic kind | Reusable roles       | Statement                                                                                                                                                                                                                                                                                                            | Confidence | Source refs                                                                                                              |
| --------------------------------------- | -------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| `claim:pattern:simplest-reliable`       | procedure      | rule, constraint     | Start with the least complex execution shape that reliably satisfies acceptance; multi-agent coordination adds latency, cost, and failure modes that need an explicit benefit.                                                                                                                                       | high       | `source:anthropic:effective-agents`, `source:microsoft:orchestration-patterns`                                           |
| `claim:pattern:workflow-agent-boundary` | fact           | rationale            | Deterministic code paths are workflows, while model-directed routing is agentic; recording which side owns the next step is necessary for reproducibility.                                                                                                                                                           | high       | `source:anthropic:effective-agents`, `source:openai:agent-orchestration`                                                 |
| `claim:pattern:pattern-specific-signal` | procedure      | rule                 | Select sequential/pipeline for ordered dependencies, parallel fan-in for independent work with aggregation, routing/expert pool when the specialist is selected by capability, evaluator-optimizer for measurable iterative refinement, and supervisor/hierarchy only for dynamic or naturally decomposed ownership. | high       | `source:microsoft:orchestration-patterns`, `source:openai:agent-orchestration`, `source:microsoft:orchestrator-subagent` |
| `claim:pattern:five-stage-evidence`     | inference      | procedure, interface | Pattern evaluation must separate selection, activation, worker completion, output acceptance, and cross-system convergence; no earlier state implies a later one.                                                                                                                                                    | high       | `source:local:workflow-resolution`, `source:local:post-completion`                                                       |
| `claim:pattern:output-contract-proof`   | procedure      | rule                 | A pattern is activated only when its pattern-specific inputs, role outputs, aggregation or routing decision, and validation evidence materialize. Role names, worktree lineage, and completion events are insufficient.                                                                                              | high       | `source:local:workflow-resolution`, `source:anthropic:effective-agents`                                                  |
| `claim:pattern:parallel-economics`      | procedure      | rationale, risk      | Parallel execution is appropriate only for independent work when saved critical-path time or improved coverage exceeds duplicated context, model calls, and synthesis cost.                                                                                                                                          | high       | `source:anthropic:workflow-patterns`, `source:microsoft:orchestration-patterns`                                          |
| `claim:pattern:routing-evidence`        | procedure      | interface            | Expert-pool/routing evidence includes candidate capabilities, a selected route and reason, rejected candidates, and proof that non-selected specialists did not execute equivalent work.                                                                                                                             | high       | `source:openai:agent-orchestration`, `source:microsoft:orchestration-patterns`                                           |
| `claim:pattern:supervisor-evidence`     | procedure      | interface            | Supervisor evidence requires dynamic assignment, a worker cap, bounded Task contracts, interruption policy, result aggregation, and a final owner; static coordinator/worker naming is not enough.                                                                                                                   | high       | `source:anthropic:effective-agents`, `source:openai:agent-orchestration`                                                 |
| `claim:pattern:hierarchy-evidence`      | procedure      | interface            | Hierarchical delegation is justified only by natural domain or functional decomposition and requires ownership boundaries, local synthesis at each level, escalation, and final synthesis.                                                                                                                           | high       | `source:microsoft:orchestrator-subagent`, `source:google:agent-pattern-selection`                                        |
| `claim:pattern:handoff-receipt-chain`   | inference      | interface, risk      | Reliable handoff observation separates intent, capability binding, send acceptance, receiver acknowledgement, state reconciliation, and fallback; a local send attempt or worker completion alone is not delivery.                                                                                                   | high       | `source:local:event-supervision`, `source:openai:handoffs`                                                               |
| `claim:pattern:outcome-attribution`     | procedure      | rule, constraint     | Token, cost, and worker-time efficiency is valid only when usage joins exactly through session, Dispatch, Task, phase revision, pattern execution, and acceptance; partial joins remain coverage observations.                                                                                                       | high       | `source:local:observability`, `source:microsoft:orchestration-patterns`                                                  |
| `claim:pattern:nested-allocation`       | inference      | rule                 | Nested patterns are non-exclusive. Use one root-total view for end-to-end cost or one declared exclusive allocation for component comparison; never sum both as total cost.                                                                                                                                          | high       | `source:local:observability`, `source:anthropic:workflow-patterns`                                                       |

## Sources And Provenance

| Source ID                                 | Authority        | Locator                                                                                                                                | Revision or observation                   | Supports                                                                   | Limitations                                                            |
| ----------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `source:anthropic:effective-agents`       | primary-external | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)                                           | published 2024-12-19, observed 2026-08-12 | simplest solution, workflow/agent distinction, composable patterns         | Product-neutral guidance, not this repository's lifecycle authority.   |
| `source:anthropic:workflow-patterns`      | primary-external | [Common workflow patterns for AI agents](https://claude.com/blog/common-workflow-patterns-for-ai-agents-and-when-to-use-them)          | published 2026-03-05, observed 2026-08-12 | sequential, parallel, evaluator tradeoffs and measurable baseline          | Focuses on three frequent patterns rather than the full local catalog. |
| `source:microsoft:orchestration-patterns` | primary-external | [AI agent orchestration patterns](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns)           | observed 2026-08-12                       | complexity spectrum, sequential/concurrent/handoff/dynamic tradeoffs, cost | Azure examples do not define local evidence schemas.                   |
| `source:microsoft:orchestrator-subagent`  | primary-external | [Orchestrator and subagent patterns](https://learn.microsoft.com/en-us/agents/architecture/multi-agent-orchestrator-sub-agent)         | observed 2026-08-12                       | natural domain/functional hierarchy applicability                          | Platform terminology differs from local pattern names.                 |
| `source:openai:agent-orchestration`       | primary-external | [Agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                                                      | observed 2026-08-12                       | agents-as-tools, handoffs, code-driven pipeline/parallel/evaluator choices | SDK examples are implementation guidance, not local runtime proof.     |
| `source:openai:handoffs`                  | primary-external | [Handoffs](https://openai.github.io/openai-agents-python/handoffs/)                                                                    | observed 2026-08-12                       | structured handoff input, routing ownership, context filtering             | A same-run SDK handoff differs from Orca cross-worker delivery.        |
| `source:google:agent-pattern-selection`   | primary-external | [Choose a design pattern for an agentic AI system](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system) | observed 2026-08-12                       | parallel gather overhead and pattern selection tradeoffs                   | Cloud-specific examples require local mapping.                         |
| `source:local:workflow-resolution`        | owner-document   | [Pre-route workflow resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                         | current repository baseline               | local patterns, binding, execution evidence                                | Report-only until lifecycle promotion.                                 |
| `source:local:event-supervision`          | owner-document   | [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)                                                    | event supervision v1                      | delivery acknowledgement, liveness and completion separation               | Provider adapters own actual delivery.                                 |
| `source:local:post-completion`            | owner-document   | [Post-completion reconciliation](post-completion-reconciliation.md)                                                                    | current repository baseline               | accepted output and final convergence boundary                             | Does not define provider event fields.                                 |
| `source:local:observability`              | owner-document   | [Operational observability contract](../../agent-loop/observation/execution-supervision/operational-observability/contract.md)                     | snapshot and pattern observation v1       | data quality, join coverage, report-only metric boundary                   | A valid observation cannot mutate lifecycle state.                     |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `agent-operation contract reviewer`
- Method: `official-source comparison, local owner-contract mapping, representative-run contradiction review, schema regression`
- Residual uncertainty: `pattern-level benefit thresholds require a larger exact-join cohort after runtime correlation fields exist`

## Transformation And Evaluation

The external vocabularies were normalized as follows: sequential becomes local
`pipeline`; concurrent/parallel becomes `fan_out_fan_in`; routing becomes
`expert_pool`; evaluator-optimizer becomes `generator_validator`; orchestrator-
workers or dynamic manager maps to `supervisor`; naturally decomposed nested
ownership maps to `hierarchical_delegation`. This transformation is lossy:
vendor-specific group-chat, magentic, tool-agent, and conversation-control
semantics are not claimed to be equivalent to local lifecycle entities.

Evaluate a candidate using the same acceptance criteria as the simplest viable
baseline. Record expected quality, critical-path, context, authority, and
failure-mode benefits before activation. After execution, report activation,
acceptance, convergence, wall time, worker time, rework, token, and join quality.
No threshold becomes enforcement through this knowledge page.

## Relationships

- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:post-completion-reconciliation`
- [Pre-route workflow resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Operational observability contract](../../agent-loop/observation/execution-supervision/operational-observability/contract.md)
- [Project operating projection](../../../docs/reference/operations/agent-workflow-pattern-reliability-and-observability.md)

## Retrieval Cues

`agent architecture pattern`, `fan_out_fan_in`, `generator_validator`,
`expert_pool`, `supervisor`, `hierarchical_delegation`, `pattern completion
rate`, `token per accepted outcome`, `handoff reliability`, `pattern not used`,
`selected activated accepted converged`, `nested pattern cost`.

## Unknowns And Conflicts

Pattern terminology is not standardized across providers. A handoff can mean a
same-run transfer of conversation control, a bounded subagent call, or a
cross-worker runtime message. This page preserves the local meaning through
explicit evidence fields rather than assuming terminology equivalence.

Dynamic patterns may outperform deterministic workflows for open-ended tasks,
but current local evidence cannot attribute tokens or accepted outcomes to a
complete pattern cohort. Until the join chain exists, absence of evidence is
reported as `unmeasured`, not pattern failure.

## Invalidation And Refresh

Refresh when the local pattern vocabulary, Task/Dispatch lifecycle, completion
delivery, Codex usage envelope, cost model, acceptance/convergence contract, or
cited official guidance changes. Re-evaluate thresholds after at least one
representative exact-join cohort exists for a pattern and its baseline.

## Non-Authority Boundary

This knowledge does not select or activate a pattern, create or stop a worker,
accept an output, reconcile state, attribute billing, publish source, or
perform an external effect. Those actions remain with their owning plan,
runtime, validation, source-control, and human decision contracts.

## Change History

- 2026-08-12: Added portable pattern selection, five-stage execution evidence,
  handoff receipt, convergence, and accepted-outcome attribution guidance.
