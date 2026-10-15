# Post-Completion Reconciliation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:post-completion-reconciliation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `accepted execution output through delivery, follow-up settlement and canonical close`
- Owners: `agent-operation, delivery, knowledge, work-item and runtime lifecycle owners`
- Tags: `completion, pull-request, post-merge, knowledge, issue, settlement, session-close`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on completion, provider, knowledge, or lifecycle contract change`
- Content revision: `post-completion-snapshot/v1`

## Summary

Treat completion as convergence across Dispatch, candidate, delivery,
post-merge, knowledge, work-item, resource and canonical-session axes. Route
each effect through its owner and use a report-only snapshot to select the next
lane; never collapse `worker_done`, Task completion, PR merge, issue closure or
workspace-card state into end-to-end completion.

## Scope And Applicability

Apply after a supervised worker completes, a phase is accepted, a PR changes,
a merge is observed, post-merge evidence arrives, or a session close is
requested. A one-off command whose process exit is its complete declared
contract still needs only the evidence and cleanup named by that contract.

## Knowledge Claims

| Claim ID                              | Kind      | Statement                                                                                                                            | Confidence | Source refs                                                           |
| ------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------- |
| `claim:completion:separate-axes`      | procedure | Dispatch, candidate, PR, target, knowledge, work-item, resources and session state are independent completion axes.                  | high       | `source:local:runtime-convergence`, `source:local:session-checkpoint` |
| `claim:completion:event-driven`       | procedure | Re-evaluate after canonical or provider events; do not use sleep/status polling as a completion workflow.                            | high       | `source:local:event-supervision`, `source:local:post-completion-loop` |
| `claim:completion:merge-boundary`     | fact      | PR merge requires target reachability and required smoke/deploy evidence before follow-up close convergence.                         | high       | `source:local:branch-operation`                                       |
| `claim:completion:parallel-followups` | procedure | Knowledge, work-item and resource follow-up lanes may run in bounded parallel only with distinct owners and non-overlapping targets. | high       | `source:local:post-completion-loop`, `source:local:knowledge`         |
| `claim:completion:close-fan-in`       | procedure | Session close requires terminal follow-up lanes, fresh canonical/projection state, a close checkpoint and final report.              | high       | `source:local:runtime-convergence`, `source:local:session-checkpoint` |
| `claim:completion:authority`          | guardrail | Metrics and report-only routes cannot accept output, merge, close, publish, release or retire resources.                             | high       | `source:local:observability`, `source:local:post-completion-loop`     |

## Sources And Provenance

| Source ID                           | Authority      | Locator                                                                                                                                                      | Revision or observation  | Supports                               | Limitations                            |
| ----------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------------------------- | -------------------------------------- |
| `source:local:post-completion-loop` | owner-document | [Post-completion reconciliation](../../agent-loop/observation/post-completion-reconciliation/post-completion-reconciliation-governance-structure.md)         | snapshot v1, report-only | axes, lane DAG, roles and router       | Performs no effects.                   |
| `source:local:runtime-convergence`  | owner-document | [Runtime operation convergence](../../agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)                       | current baseline         | close convergence                      | Adapter read authenticity is external. |
| `source:local:session-checkpoint`   | owner-document | [Session checkpoint hook](../../gates/hooks/session-checkpoint/hook.json)                                                                                    | current baseline         | settlement and close checkpoint        | Hook is report-only.                   |
| `source:local:branch-operation`     | owner-document | [Branch operation governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)                                             | current baseline         | review, merge and post-merge cleanup   | Provider state must be re-read.        |
| `source:local:knowledge`            | owner-document | [Knowledge governance](../governance/knowledge-governance.md)                                                                                                | current baseline         | validation and publication ownership   | Publication is a separate effect.      |
| `source:local:observability`        | owner-document | [Operational observability governance](../../agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md) | current baseline         | metrics and anti-gaming                | Metrics do not decide completion.      |
| `source:local:event-supervision`    | owner-document | [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)                                                                          | 2026-08-12               | canonical events and worker settlement | Does not accept output.                |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `agent-operation contract reviewer`
- Method: `owner-contract comparison, closed-schema review, deterministic regression suite`
- Residual uncertainty: `runtime and provider adapters have not yet shadow-materialized every snapshot axis`

## Relationships

- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:evidence-cross-validation`
- `tooling/workspace-agent-operations`
- [Issue worktree orchestration](../../agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Session slice delivery](../../agent-loop/work/session-slice-delivery/session-slice-delivery-governance-structure.md)

## Retrieval Cues

`작업 완료 후`, `worker_done 이후`, `PR 생성 후`, `PR merge 이후`,
`후속 lane`, `knowledge publication`, `issue close`, `session close`,
`worktree cleanup`, `resource settlement`, `post-merge smoke`.

## Unknowns And Conflicts

Current schemas consume normalized facts but do not read SQLite, GitHub, Git,
knowledge adapters or worktree state directly. Provider check visibility and
post-merge deployment availability may be unknown; unknown remains non-terminal
and needs an owner or continuation policy rather than a fabricated pass.

## Invalidation And Refresh

Refresh when worker settlement, phase acceptance, PR review/merge, deployment,
knowledge publication, GitHub issue, worktree retirement, close checkpoint or
runtime convergence contracts change. Re-run router, schema, composition,
loop/link, knowledge and repository fitness.

## Non-Authority Boundary

This procedure does not authorize source mutation, acceptance, Git push, PR
merge, production effect, knowledge publication, issue/session closure,
resource release, branch deletion or worktree removal.

## Change History

- 2026-08-12: Extracted the post-completion axes, bounded parallel follow-up
  lanes, close convergence and report-only router contract.
