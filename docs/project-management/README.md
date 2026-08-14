# Project Management

This directory owns how Collab classifies, assigns, schedules, routes, reviews,
integrates, observes, and reconciles project work through GitHub. It consumes
durable team/people responsibility from `docs/human-resources/**` without
copying mutable assignments into Markdown.

## Start Here

- [Work routing and role assignment](./work-routing-and-role-assignment.md)
- [Task assignment and local execution](./task-assignment-and-local-execution.md)
- [Capacity and scheduling](./capacity-and-scheduling.md)
- [Team knowledge mediation](./team-knowledge-mediation.md)
- [Metrics and reconciliation](./metrics-and-reconciliation.md)
- [Human resources](../human-resources/README.md)
- [GitHub Project UI operation](../reference/operations/github-ui/README.md)

## Authority Split

| Information                              | Operational record                                    |
| ---------------------------------------- | ----------------------------------------------------- |
| team and bootstrap stewardship           | `docs/human-resources/**` and GitHub Teams            |
| work outcome and relationships           | GitHub Issue                                          |
| primary team/category/readiness/schedule | GitHub Project item                                   |
| current roles                            | Issue assignee/body, Project role fields, PR reviewer |
| selected knowledge and mediation         | Issue/PR knowledge-context section                    |
| live execution                           | Orca assignment/worktree/terminal                     |
| contribution and integration             | Git commit/tree/branch/PR                             |
| effect                                   | owning effect gate and receipt                        |

Automatic routing is a command-scoped operation, not the default behavior.
Only exact explicit `/task-assignment` or `$task-assignment` invocation uses
the team admission planner. All other requests remain requester-owned inside
the requester's team and do not fan out into Orca Tasks automatically.

GitHub is the project-management system of record for mutable work metadata.
It does not replace the canonical source for Git ancestry, Orca execution,
knowledge claims, review independence, or external effects.
