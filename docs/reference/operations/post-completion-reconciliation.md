# Post-Completion Reconciliation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:post-completion-reconciliation-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab issue execution after worker, phase, PR, merge, verification or close events`
- Owners: `agent-operation coordinator and delivery/lifecycle capability owners`
- Tags: `completion, pr-review, post-merge, knowledge, github, settlement, close`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on runtime/provider completion-contract change`
- Content revision: `post-completion-snapshot/v1`

## Summary

After a completion or delivery event, freeze one normalized snapshot and route
the next owned lane. Keep worker settlement, candidate acceptance, PR review,
merge, target verification, knowledge publication, GitHub reconciliation,
resource settlement and canonical session close separate until their receipts
converge.

## Scope And Applicability

Use this procedure with the issue execution loop. It begins after
`worker_done`, phase acceptance, PR publication/update, merge, post-merge
observation or a close request, and repeats whenever a relevant fact changes.

## Knowledge Claims

| Claim ID                             | Kind      | Statement                                                                                                         | Source refs                                                              |
| ------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `claim:post-completion:always-route` | procedure | Every configured completion/delivery event produces a fresh report-only route before another completion claim.    | `source:contract:post-completion`, `source:contract:issue-orchestration` |
| `claim:post-completion:review-state` | procedure | PR publication moves work to review/settlement; it does not complete the issue or session.                        | `source:contract:branch-operation`                                       |
| `claim:post-completion:post-merge`   | procedure | Merge opens target verification; only verified target state opens required follow-up lanes.                       | `source:contract:branch-operation`, `source:contract:post-completion`    |
| `claim:post-completion:fan-in`       | procedure | Knowledge, work-item and resource lanes use distinct owners and serialize before close.                           | `source:contract:post-completion`                                        |
| `claim:post-completion:hitl`         | guardrail | Merge, public contract, production, destructive cleanup, legal hold and canonical recovery remain explicit gates. | `source:contract:post-completion`, `source:contract:runtime-convergence` |

## Sources And Provenance

| Source ID                             | Authority                 | Locator                                                                                                                                               | Revision or observation | Supports                     | Limitations                               |
| ------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ---------------------------- | ----------------------------------------- |
| `source:contract:post-completion`     | executable owner contract | [Post-completion loop](../../../artifacts/agent-loop/observation/post-completion-reconciliation/post-completion-reconciliation-governance-structure.md) | snapshot v1             | axes, lane routing and roles | Report-only; adapters perform effects.    |
| `source:contract:issue-orchestration` | owner document            | [Issue orchestration](../../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)      | loop v2                 | always-on composition        | Runtime materialization remains separate. |
| `source:contract:branch-operation`    | owner document            | [Branch operation governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)                                               | current baseline        | PR and post-merge delivery   | Provider facts need current observation.  |
| `source:contract:runtime-convergence` | owner document            | [Runtime convergence](../../../artifacts/agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)                                         | current baseline        | session close                | Canonical reader is external.             |
| `source:knowledge:portable`           | curated source            | [Portable post-completion knowledge](../../../artifacts/knowledge/operations/post-completion-reconciliation.md)                                       | 2026-08-12              | provider-neutral claims      | Project adapters specialize it.           |

## Operating Flow

```text
completion or delivery event
  -> exact Dispatch settlement
  -> candidate materialization and validation
  -> PR delivery / review correction / merge HITL
  -> target reachability and smoke/deploy verification
  -> bounded parallel follow-up
       knowledge publication
       GitHub work-item reconciliation
       resource/worktree settlement
  -> lifecycle convergence and close checkpoint
  -> completed or explicit continuation owner
```

The router is deterministic and report-only:

```sh
python3 artifacts/agent-loop/observation/post-completion-reconciliation/scripts/post_completion_router.py \
  --input <post-completion-snapshot.json> --format markdown
```

## Storage And Publication

| Location                 | Responsibility                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| SQLite/runtime ledger    | append-only completion, gate, verification, publication, work-item, settlement and close receipts |
| artifact store           | policy-approved detailed or encrypted content bytes                                               |
| `.collab/memory/**`      | regenerable active snapshot and lane projection                                                   |
| `artifacts/knowledge/**` | provider-neutral reusable completion procedure                                                    |
| `docs/reference/**`      | this project procedure and source mapping                                                         |
| `docs/plan/**`           | selected phase contracts and completed history                                                    |
| GitHub                   | sanitized PR, review, decision, validation and follow-up projection                               |

## Metrics

Use cataloged PR review wait, merge-to-post-merge verification, follow-up
reconciliation, worktree retirement and post-completion convergence coverage
with source/join quality. Metrics recommend improvement; they cannot close,
merge, release or publish.

## Relationships

- [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)
- [Issue execution pre-route lane](issue-execution-pre-route-lane.md)
- [Implementation roadmap](../../plan/agent-operation/post-completion-reconciliation/00-roadmap.md)

## Retrieval Cues

`완료 이후 lane`, `PR review 후`, `merge 후`, `knowledge 반영`, `issue 종료`,
`session close`, `worktree settlement`, `후속 issue`, `post-merge verification`.

## Unknowns And Conflicts

The current router does not materialize its snapshot directly from Orca,
GitHub, Git, knowledge or worktree adapters. A provider may expose merged state
before target/check projections converge; re-read the owning source and keep
unknown state non-terminal.

## Invalidation And Refresh

Refresh when Orca completion/settlement, GitHub review/merge, Woodpecker status,
deployment verification, knowledge publication, work-item, worktree or
canonical close contracts change.

## Non-Authority Boundary

This page and router cannot acknowledge Deliveries, accept output, change
source, push, merge, publish knowledge, mutate/close issues, close sessions,
release resources, delete branches or remove worktrees.

## Change History

- 2026-08-12: Added the project mapping for post-completion lanes and close
  convergence.
