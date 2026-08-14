# Human Resources

This directory owns the durable people, team, stewardship, membership, and
role-candidate structure for Collab engineering. It does not own current Issue
assignment, schedule, execution, review acceptance, Git integration, or effects.

## Start Here

- [Team responsibility registry](./team-responsibility-registry.md)
- [Team knowledge homes](./teams/README.md)
- [Project management](../project-management/README.md)
- [Domain Team operating model](../architecture/domain-team-operating-model.md)
- Machine-readable GitHub projection:
  [`config/github/team-responsibility-registry.json`](../../config/github/team-responsibility-registry.json)

## Directory Contract

```text
docs/human-resources/
  README.md                         routing and ownership
  team-responsibility-registry.md  people/team responsibility view
  teams/                            one knowledge home per durable team
```

People and team structure changes are reviewed here and projected to GitHub
Teams and permissions. Work-item roles are materialized only in the owning
GitHub Issue/Project/PR. An Orca or Codex executor is execution evidence, not a
human-resource record or GitHub role owner.

## Authority Boundaries

| Concern                                | Owner                                              |
| -------------------------------------- | -------------------------------------------------- |
| durable team and bootstrap stewardship | this directory plus accepted architecture decision |
| GitHub membership and access           | live GitHub Organization/Team provider state       |
| current work role                      | GitHub Issue, Project item, and PR                 |
| work classification and schedule       | `docs/project-management/**` and Project fields    |
| live execution                         | Orca assignment/worktree/terminal state            |
| contribution                           | Git commit/tree/branch and PR                      |

The current organization member is GitHub login `@judangs`, whose display name
is `judang`. `@judang` is a distinct GitHub account and must never be inferred as
the same member.
