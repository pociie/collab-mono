# Project Knowledge Index

Use this index to find the smallest source set for a task. Search stable IDs,
tags, retrieval cues, and relationships before reading every page.

## Concepts

No project-wide concept pages have been published yet.

## Systems

| Knowledge ID                                    | Type     | Status  | Tags                                                                      | Page                                                                                |
| ----------------------------------------------- | -------- | ------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `knowledge:system:backend-persistence-baseline` | `system` | current | NestJS, persistence, Notion, Obsidian, SQLite, PostgreSQL, Testcontainers | [Backend runtime and persistence baseline](systems/backend-persistence-baseline.md) |

## Decisions

No standalone decision-context pages have been published yet.

## Operations

| Knowledge ID                                                 | Type        | Status  | Tags                                                         | Page                                                                                           |
| ------------------------------------------------------------ | ----------- | ------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `knowledge:operation:issue-execution-pre-route-lane`         | `procedure` | current | github-issue, pre-route, knowledge, readiness, orchestration | [Issue execution pre-route lane](operations/issue-execution-pre-route-lane.md)                 |
| `knowledge:operation:bounded-parallel-lane-planning`         | `procedure` | current | component, parallel-lane, capacity, worktree, fan-in         | [Bounded parallel lane planning](operations/bounded-parallel-lane-planning.md)                 |
| `knowledge:operation:event-driven-orchestration-runtime`     | `procedure` | current | orca, event-wait, inspector, checkpoint, hitl                | [Event-driven orchestration supervision](operations/event-driven-orchestration-supervision.md) |
| `knowledge:operation:post-completion-reconciliation-runtime` | `procedure` | current | completion, pr-review, post-merge, knowledge, settlement     | [Post-completion reconciliation](operations/post-completion-reconciliation.md)                 |

## Sources

No standalone source-analysis pages have been published yet.

## Work Items

| Knowledge ID                                | Type                 | Status  | Tags                                              | Page                                                                                       |
| ------------------------------------------- | -------------------- | ------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `knowledge:work-item:issue-63`              | `work-item-research` | current | engineering-governance, operating-model, issue-63 | [Issue 63 engineering operating model](work-items/issue-63-engineering-operating-model.md) |
| `knowledge:snapshot:open-issues:2026-08-11` | `snapshot`           | current | github, triage, priority, dependencies            | [Open issue triage snapshot](work-items/open-issue-triage-2026-08-11.md)                   |

## Retrieval Rules

- Follow direct relationships first, then tags and retrieval cues.
- Prefer `current` pages. Include `draft` or stale snapshots only with an
  explicit reason and mark their limitations in the context packet.
- Verify the cited owner document, issue, PR, commit, or observed date before
  relying on a material claim.
- Record missing coverage as an unknown or knowledge change request; do not
  fabricate a page from conversational memory.
