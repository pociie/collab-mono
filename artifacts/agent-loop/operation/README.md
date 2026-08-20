# Operation Agent Loop Artifacts

## Purpose

This directory contains reusable operational loop packages for work that must
turn accepted execution evidence into durable session state, source-control
delivery, recovery material, and observability reports.

Packages here are execution protocols. They do not replace product-domain
ownership, source-control approval, or runtime adapters.

## Packages

| Package                                                                                                                   | Use                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [agent-review](./agent-review/agent-review-governance-structure.md)                                                       | Select deterministic, single, multi-lens, evaluator-optimizer, quorum, or qualified-assurance review; bind read-only reviewers; retain dissent; observe and settle without acceptance effects.           |
| [workflow-pattern-execution](./workflow-pattern-execution/workflow-pattern-execution-governance-structure.md)             | Operate an already accepted canonical agent workflow pattern through bounded activation, waves, handoffs, lossless synthesis, recovery, validation evidence, delivery handoff, and resource settlement.  |
| [session-slice-delivery](./session-slice-delivery/session-slice-delivery-governance-structure.md)                         | Normalize any selected or inferred agent architecture, validate its accepted contributions, create or record a commit set, checkpoint the slice, and summarize final session metrics.                    |
| [github-issue-planning](./github-issue-planning/github-issue-planning-governance-structure.md)                            | Research, classify, relate, and publish executable GitHub issue handoffs before live issue-driven orchestration.                                                                                         |
| [issue-worktree-orchestration](./issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)       | Run always-on knowledge and readiness intake, component-derived bounded lane planning, execution supervision, semantic fan-in, one validated PR candidate, follow-up reconciliation and close readiness. |
| [execution-supervision](./execution-supervision/execution-supervision-governance-structure.md)                            | Evaluate digest-bound active-work snapshots and event checkpoints, recommend bounded intervention, and conditionally request one read-only bottleneck inspection without runtime effects.                |
| [post-completion-reconciliation](./post-completion-reconciliation/post-completion-reconciliation-governance-structure.md) | Keep worker, candidate, PR, post-merge, knowledge, work-item, resource and session completion separate, route bounded follow-up lanes, and report close convergence without effects.                     |

## Relationship To Common Loop Architecture

- [Loop Architecture](../../loop-architecture/README.md)
- [Slice Delivery And Observability Governance](../../loop-architecture/core/slice-delivery-observability-governance.md)
- [Runtime Work Session Governance](../../loop-architecture/core/runtime-work-session-governance.md)
- [Source Control Governance](../../loop-architecture/core/source-control-governance.md)
