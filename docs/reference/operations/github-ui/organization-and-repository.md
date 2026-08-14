# Organization And Repository UI

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-organization-repository`
- Knowledge type: `procedure`
- Status: `current`
- Last reviewed: `2026-08-13`
- Content revision: `github-ui-organization-repository/v1`

## Summary

Maps domain/platform ownership cells and repository collaboration screens to
their durable responsibilities without conflating provider access and work roles.

## Scope And Applicability

Applies to `pociie` teams and `pociie/collab-mono` CODEOWNERS, issue forms, PR
template, repository access, and Project access. Membership changes still need
a current human identity decision.

## Knowledge Claims

| Claim ID                                | Statement                                                                                          | Source                                                       |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `claim:github-ui-org:domain-team`       | Durable teams represent bounded ownership cells rather than temporary work roles.                  | `source:local:domain-team-model`                             |
| `claim:github-ui-org:access-separation` | Team membership, repository access, work assignment, review, and effect authority remain separate. | `source:local:domain-team-model`, `source:local:github-flow` |

## Sources And Provenance

- `source:local:domain-team-model`: Domain Team Operating Model, selected 2026-08-13.
- `source:local:github-flow`: GitHub organization and integration operating flow.

## Organization Teams

Navigate to `Organization > Teams`. Each visible child team is a durable domain
or platform ownership cell, not a function pool. The `Collab` parent carries
read-only umbrella access; child repository roles are explicit in the desired
state.

| Team surface                                 | Owned outcome                                   | Repository role | Project role |
| -------------------------------------------- | ----------------------------------------------- | --------------- | ------------ |
| `GH-ORG-TEAM-01` `domain-agent-runtime`      | agent execution/session/runtime policy          | write           | write        |
| `GH-ORG-TEAM-02` `domain-conversation`       | conversation and coordination flow              | write           | write        |
| `GH-ORG-TEAM-03` `domain-team-collaboration` | team, membership, role, collaboration           | write           | write        |
| `GH-ORG-TEAM-04` `domain-workspace`          | workspace, board, project-space behavior        | write           | write        |
| `GH-ORG-TEAM-05` `domain-evidence`           | provenance, reporting, trustworthy observation  | write           | write        |
| `GH-ORG-TEAM-06` `platform-extensions`       | plugin/tool catalog and extension runtime       | write           | write        |
| `GH-ORG-TEAM-07` `product-experience`        | administration, web, display and interaction    | write           | write        |
| `GH-ORG-TEAM-08` `platform-engineering`      | repository, CI/CD, integration, shared platform | maintain        | admin        |

Team membership provides provider access and a durable routing address. It does
not assign Delivery DRI, Review Partner, Product Decision Owner, Integration
Owner, or Effect Owner for an item. `judangs` remains the declared bootstrap
maintainer until another person accepts a durable stewardship responsibility.

## Repository Surfaces

### `GH-REPO-OWNERSHIP-01` — CODEOWNERS

Navigate to repository `Code` and inspect `.github/CODEOWNERS`, or observe the
requested owning team on a pull request. The module boundary map wins when a
CODEOWNERS line is stale. A request routes attention; it is not review approval.

### `GH-REPO-ISSUE-01` — Issue forms

Navigate to `Issues > New issue`. The form captures a durable outcome and
handoff. The primary assignee is Delivery DRI. Project fields are the portfolio
projection; a checker or explicit operator reconciliation must detect when the
issue contract and Project values diverge.

### `GH-REPO-PR-01` — Pull request template

Navigate to `Pull requests > New pull request`. The PR records Domain Team,
Work Category, affected domains, role assignments, exact Git target, validation,
effect boundary, and settlement. Ordinary work targets `integration`; only
promotion or hotfix targets `main`.

## Change Owner And Validation

- Domain boundaries: accepted architecture/context-map change.
- Repository permission and Project access: organization owner plus platform
  engineering read-back.
- CODEOWNERS: platform engineering and affected Domain Steward.
- Issue/PR contracts: GitHub work-item governance and repository fitness.
- Membership: current human identity decision; never inferred from source history.

## Relationships

- [UI operating projection](./README.md)
- [Surface map](./surface-map.md)
- [Domain Team Operating Model](../../../architecture/domain-team-operating-model.md)

## Retrieval Cues

`GitHub team`, `CODEOWNERS`, `repository role`, `Project access`, `issue form`,
`PR template`, `domain ownership`.

## Unknowns And Conflicts

Future staffing and effective cognitive load are unknown. The bootstrap owner
does not prove independent review or eight staffed teams.

## Invalidation And Refresh

Refresh on membership, parent hierarchy, repository role, Project access,
CODEOWNERS, module boundary, or GitHub plan change.

## Non-Authority Boundary

This page does not add/remove a person, grant access, assign work, approve a PR,
or authorize integration/effects.

## Change History

- 2026-08-13: Mapped eight ownership teams and three repository UI surfaces.
