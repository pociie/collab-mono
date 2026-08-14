# Team Responsibility Registry

## Purpose

Record durable ownership cells and bootstrap role candidates separately from
mutable work assignment. The machine-readable projection is
[`team-responsibility-registry.json`](../../config/github/team-responsibility-registry.json).

## Bootstrap Identity And Roles

The sole current Organization member is `@judangs`. During bootstrap it is the
Domain Steward candidate for all eight teams and the candidate Delivery DRI,
Integration Owner, Product Decision Owner, and Effect Owner when an exact work
item explicitly assigns that role.

| Responsibility         | Bootstrap record                          | Operational limit                                     |
| ---------------------- | ----------------------------------------- | ----------------------------------------------------- |
| Domain Steward         | `@judangs` for every current team         | each work item still names the active steward         |
| Delivery DRI           | `@judangs` candidate                      | becomes current only through primary Issue assignment |
| Contributor            | `@judangs` accountable human              | Codex/agent execution is separate runtime evidence    |
| Integration Owner      | `@judangs` through `platform-engineering` | exact target and candidate required                   |
| Product Decision Owner | `@judangs` candidate                      | material priority/tradeoff must be explicit           |
| Effect Owner           | `@judangs` candidate                      | exact effect boundary and gate required               |
| Review Partner         | vacant                                    | author self-review cannot supply independence         |

The registry does not automatically assign every open Issue. Assignment without
an accepted outcome would manufacture commitment and authority.

## Current Teams

| Team                        | Durable outcome                            | Repository / Project | Steward    | Knowledge home                                             |
| --------------------------- | ------------------------------------------ | -------------------- | ---------- | ---------------------------------------------------------- |
| `domain-agent-runtime`      | agent execution and runtime contracts      | write / write        | `@judangs` | [Agent Runtime](./teams/domain-agent-runtime.md)           |
| `domain-conversation`       | conversation and instruction flow          | write / write        | `@judangs` | [Conversation](./teams/domain-conversation.md)             |
| `domain-team-collaboration` | team, membership, role, collaboration      | write / write        | `@judangs` | [Team Collaboration](./teams/domain-team-collaboration.md) |
| `domain-workspace`          | workspace, board, project-space behavior   | write / write        | `@judangs` | [Workspace](./teams/domain-workspace.md)                   |
| `domain-evidence`           | provenance, reporting, observation         | write / write        | `@judangs` | [Evidence](./teams/domain-evidence.md)                     |
| `platform-extensions`       | plugin/tool platform contracts             | write / write        | `@judangs` | [Extensions](./teams/platform-extensions.md)               |
| `product-experience`        | web/admin/display/interaction              | write / write        | `@judangs` | [Product Experience](./teams/product-experience.md)        |
| `platform-engineering`      | repository, CI/CD, governance, integration | maintain / admin     | `@judangs` | [Platform Engineering](./teams/platform-engineering.md)    |

`engineering-contributors`, `engineering-maintainers`, and
`engineering-reviewers` remain provider-visible but are deprecated function
pools with no repository access. Their deletion is destructive and requires a
separate membership/access decision and provider read-back.

## Change Procedure

1. Verify the GitHub login and current Organization membership.
2. Review boundary, source responsibility, cognitive load, and public contract.
3. Update the team knowledge home and machine registry in one candidate.
4. Validate module/CODEOWNERS/GitHub Project references.
5. Apply a separately authorized GitHub change and reread effective access.
6. Reconcile affected Issue roles without inferring assignments.

Quarterly, review vacant stewards, backup coverage, Review Partner eligibility,
deprecated teams, direct grants, source responsibility drift, and knowledge
freshness.
