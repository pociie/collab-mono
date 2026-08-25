# Operation Agent Loop Artifacts

## Purpose

This directory contains reusable operational loop packages for work that must
turn accepted execution evidence into durable session state, source-control
delivery, recovery material, and observability reports.

Packages here are execution protocols. They do not replace product-domain
ownership, source-control approval, or runtime adapters.

## Packages

| Package                                                                                                                   | Use                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [agent-coordination-policy](./agent-coordination-policy/agent-coordination-policy-governance-structure.md)                | Bind an accepted workflow to explicit communication topology, delivery semantics, agreement, dissent, deadlock, escalation, and role-scoped input-context budgets without execution or authority effects.  |
| [agent-review](./agent-review/agent-review-governance-structure.md)                                                       | Select deterministic, single, multi-lens, evaluator-optimizer, quorum, or qualified-assurance review; bind read-only reviewers; retain dissent; observe and settle without acceptance effects.             |
| [prompt-how-context-enrichment](./prompt-how-context-enrichment/prompt-how-context-enrichment-governance-structure.md)    | Enrich only the material How-context of an already bounded request through eight provenance-aware facets, typed gaps, selective clarification, an ephemeral rubric, and a minimized projection.            |
| [mode-aware-prompt-assistance](./mode-aware-prompt-assistance/mode-aware-prompt-assistance-governance-structure.md)       | Compile the caller-selected six-mode profile, purpose-bound context, protected and expiring rubrics, advisory reasoning budget, and report-only handoff without mode, execution, or effect authority.      |
| [session-slice-delivery](./session-slice-delivery/session-slice-delivery-governance-structure.md)                         | Normalize any selected or inferred agent architecture, validate its accepted contributions, create or record a commit set, checkpoint the slice, and summarize final session metrics.                      |
| [github-issue-planning](./github-issue-planning/github-issue-planning-governance-structure.md)                            | Research, classify, relate, and publish executable GitHub issue handoffs before live issue-driven orchestration.                                                                                           |
| [issue-worktree-orchestration](./issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)       | Run always-on knowledge and readiness intake, component-derived bounded lane planning, execution supervision, semantic fan-in, one validated PR candidate, follow-up reconciliation and close readiness.   |
| [execution-supervision](./execution-supervision/execution-supervision-governance-structure.md)                            | Evaluate digest-bound active-work snapshots and event checkpoints, recommend bounded intervention, and conditionally request one read-only bottleneck inspection without runtime effects.                  |
| [post-completion-reconciliation](./post-completion-reconciliation/post-completion-reconciliation-governance-structure.md) | Keep worker, candidate, PR, post-merge, knowledge, work-item, resource and session completion separate, route bounded follow-up lanes, and report close convergence without effects.                       |
| [human-decision](./human-decision/human-decision-governance-structure.md)                                                 | Prepare and validate one purpose-specific human decision request and receipt, then return it to the exact waiting operation for fresh re-evaluation without activation effects.                            |
| [engineering-optimization](./engineering-optimization/engineering-optimization-governance-structure.md)                   | Compare eligible alternatives using protected criteria, context-bound preference evidence, robust models, opposing tradeoffs, experiments, and accepted outcomes.                                          |
| [engineering-evaluation](./engineering-evaluation/engineering-evaluation-governance-structure.md)                         | Evaluate one exact work object or reusable artifact with frozen questions, claim-compatible methods, non-compensatory evidence, five perspectives, owner handoff, and evaluator calibration.                |
| [engineering-gate](./engineering-gate/engineering-gate-governance-structure.md)                                           | Bind and evaluate workflow, resource, effect, HITL, wave, and postcondition gate sets while keeping evaluation, authority, activation, and reconciliation distinct.                                        |
| [engineering-calibration](./engineering-calibration/engineering-calibration-governance-structure.md)                      | Compose collection-readiness curation, content-free custody verification, human authorization, canonical run validation, freeze, and existing assurance handoffs without observation or authority effects. |
| [successor-activation](./successor-activation/successor-activation-governance-structure.md)                               | Distinguish generic continuation from explicit outcomes, compose reusable persona/collection/review/delivery actors, and produce one bounded successor handoff without implicit effects.                   |
| [workflow-pattern-execution](./workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)             | Operate an already accepted canonical agent workflow pattern through bounded activation, waves, handoffs, lossless synthesis, recovery, validation evidence, delivery handoff, and resource settlement.    |
| [reusable-artifact-capability-lifecycle](./reusable-artifact-capability-lifecycle/reusable-artifact-capability-lifecycle-governance-structure.md) | Discover and compose reusable context, knowledge, memory metadata, artifacts, Agents, Skills, tools, and MCP candidates; apply non-compensatory gates; and return a report-only reuse, qualification, build, or stop disposition. |

## Relationship To Common Loop Architecture

- [Loop Architecture](../../loop-architecture/README.md)
- [Slice Delivery And Observability Governance](../../loop-architecture/core/slice-delivery-observability-governance.md)
- [Runtime Work Session Governance](../../loop-architecture/core/runtime-work-session-governance.md)
- [Source Control Governance](../../loop-architecture/core/source-control-governance.md)
- [Human-In-The-Loop Decision Governance](../../loop-architecture/core/human-in-the-loop-governance.md)
- [Engineering Optimization Governance](../../loop-architecture/core/engineering-optimization-governance.md)
- [Engineering Gate Governance](../../loop-architecture/core/engineering-gate-governance.md)
- [Engineering Calibration And Independent Review Governance](../../loop-architecture/core/engineering-calibration-and-review-governance.md)
