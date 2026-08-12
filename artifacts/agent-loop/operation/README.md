# Operation Agent Loop Artifacts

## Purpose

This directory contains reusable operational loop packages for work that must
turn accepted execution evidence into durable session state, source-control
delivery, recovery material, and observability reports.

Packages here are execution protocols. They do not replace product-domain
ownership, source-control approval, or runtime adapters.

## Packages

| Package                                                                                                             | Use                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [session-slice-delivery](./session-slice-delivery/session-slice-delivery-governance-structure.md)                   | Normalize any selected or inferred agent architecture, validate its accepted contributions, create or record a commit set, checkpoint the slice, and summarize final session metrics.                                    |
| [github-issue-planning](./github-issue-planning/github-issue-planning-governance-structure.md)                      | Research, classify, relate, and publish executable GitHub issue handoffs before live issue-driven orchestration.                                                                                                         |
| [issue-worktree-orchestration](./issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md) | Run an always-on knowledge/reuse/readiness pre-route lane, then reconcile prioritized work items into isolated assignments, propagate objective revisions, fan in contributions, and publish one validated PR candidate. |
| [execution-supervision](./execution-supervision/execution-supervision-governance-structure.md)                      | Evaluate digest-bound active-work snapshots and event checkpoints, recommend bounded intervention, and conditionally request one read-only bottleneck inspection without runtime effects.                                |

## Relationship To Common Loop Architecture

- [Loop Architecture](../../loop-architecture/README.md)
- [Slice Delivery And Observability Governance](../../loop-architecture/core/slice-delivery-observability-governance.md)
- [Runtime Work Session Governance](../../loop-architecture/core/runtime-work-session-governance.md)
- [Source Control Governance](../../loop-architecture/core/source-control-governance.md)
