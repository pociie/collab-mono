# GitHub UI Surface Map

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-surface-map`
- Knowledge type: `system`
- Status: `current`
- Last reviewed: `2026-08-13`
- Content revision: `github-ui-surface-map/v3`

## Summary

Provides stable identities between managed GitHub screens, displayed questions,
tracked desired state, and operating documents.

## Scope And Applicability

Applies only to surfaces declared in `config/github/project-ui.json`. Provider
database IDs are observations in receipts and do not replace semantic surface IDs.

## Knowledge Claims

| Claim ID                        | Statement                                                                                                           | Source                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `claim:github-ui-map:stable-id` | A stable surface ID connects semantic and provider configuration without treating a mutable provider ID as meaning. | `source:local:github-ui-manifest` |
| `claim:github-ui-map:receipt`   | Provider IDs and last-observed values belong in canonical read-back receipts.                                       | `source:local:change-procedure`   |

## Sources And Provenance

- `source:local:github-ui-manifest`: tracked UI desired-state record.
- `source:local:change-procedure`: provider read-back and reconciliation procedure.

Every row maps one UI resource to its tracked desired state and operating
contract. Provider IDs are retained in canonical read-back receipts rather than
hard-coded as semantic identity.

| Surface ID               | GitHub location                           | Information shown                           | Desired state / contract                            |
| ------------------------ | ----------------------------------------- | ------------------------------------------- | --------------------------------------------------- |
| `GH-ORG-TEAM-01`         | Org Teams / domain-agent-runtime          | agent runtime ownership and access          | manifest teams; HR `domain-agent-runtime` home      |
| `GH-ORG-TEAM-02`         | Org Teams / domain-conversation           | conversation ownership and access           | manifest teams; HR `domain-conversation` home       |
| `GH-ORG-TEAM-03`         | Org Teams / domain-team-collaboration     | collaboration ownership and access          | manifest teams; HR `domain-team-collaboration` home |
| `GH-ORG-TEAM-04`         | Org Teams / domain-workspace              | workspace ownership and access              | manifest teams; HR `domain-workspace` home          |
| `GH-ORG-TEAM-05`         | Org Teams / domain-evidence               | evidence ownership and access               | manifest teams; HR `domain-evidence` home           |
| `GH-ORG-TEAM-06`         | Org Teams / platform-extensions           | extension-platform ownership and access     | manifest teams; HR `platform-extensions` home       |
| `GH-ORG-TEAM-07`         | Org Teams / product-experience            | product experience ownership and access     | manifest teams; HR `product-experience` home        |
| `GH-ORG-TEAM-08`         | Org Teams / platform-engineering          | repository/integration platform ownership   | manifest teams; HR `platform-engineering` home      |
| `GH-REPO-OWNERSHIP-01`   | Repository / CODEOWNERS                   | source path to owning team                  | manifest `repositorySurfaces`; CODEOWNERS           |
| `GH-REPO-ISSUE-01`       | Repository / New issue                    | work handoff and knowledge mediation        | issue forms; Project Management                     |
| `GH-REPO-PR-01`          | Repository / Pull request                 | candidate, roles, mediation, integration    | PR template; Project Management                     |
| `GH-PROJECT-HEADER-01`   | Project #1 / header and README            | purpose, HR/PM start links, operating rules | manifest `project`; HR and Project Management       |
| `GH-PROJECT-FIELD-01`    | Project settings / Domain Team            | durable primary owner                       | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-02`    | Project settings / Work Category          | dominant lifecycle outcome                  | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-03`    | Project settings / Role Readiness         | category-role completeness                  | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-04`    | Project settings / Domain Steward         | language/boundary steward                   | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-05`    | Project settings / Review Partner         | non-author review identity/vacancy          | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-06`    | Project settings / Integration Owner      | target and fan-in owner                     | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-07`    | Project settings / Product Decision Owner | priority/tradeoff owner                     | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-08`    | Project settings / Effect Owner           | provider/runtime effect owner               | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-09`    | Project settings / Iteration              | capacity timebox                            | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-10`    | Project settings / Target Date            | forecast/coordination date                  | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-11`    | Project settings / Estimate               | relative work size                          | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-12`    | Project settings / Assignment Mode        | explicit automatic or requester-owned mode  | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-13`    | Project settings / Admission Decision     | requester/gap/HITL/execute admission        | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-14`    | Project settings / Capacity State         | required-lane availability summary          | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-15`    | Project settings / Schedule Health        | current forecast quality                    | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-16`    | Project settings / Missing Requirement    | exact role or capacity gap                  | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-FIELD-17`    | Project settings / Execution Ref          | local decision or actual runtime ref        | manifest `requiredFields`; field dictionary         |
| `GH-PROJECT-VIEW-01`     | Project / 01 Portfolio                    | active portfolio                            | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-02`     | Project / 02 Intake & Ownership           | intake and missing ownership                | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-03`     | Project / 03 Delivery Board               | delivery flow and WIP                       | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-04`     | Project / 04 Schedule                     | ready timeboxes and dates                   | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-05`     | Project / 05 Review & Integration         | review and settlement queue                 | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-06`     | Project / 06 Operations & Recovery        | effect and recovery ownership               | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-07`     | Project / 07 My Work                      | current assignee portfolio                  | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-08`     | Project / 08 Reconciliation               | drift and blocker queue                     | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-09`     | Project / 09 Staffing & Capacity Gaps     | unavailable role/capacity queue             | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-10`     | Project / 10 Local Execution Queue        | admitted manual-start queue                 | manifest `views`; view runbook                      |
| `GH-PROJECT-VIEW-99`     | Project / 99 History                      | terminal history                            | manifest `views`; view runbook                      |
| `GH-PROJECT-WORKFLOW-01` | Project workflows / sub-issues            | sub-issue intake                            | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-02` | Project workflows / auto-close            | issue close behavior                        | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-03` | Project workflows / item added            | initial Project state                       | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-04` | Project workflows / item closed           | terminal Project state                      | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-05` | Project workflows / PR linked             | issue/PR relationship                       | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-06` | Project workflows / PR merged             | merge projection                            | manifest `workflows`; workflow runbook              |
| `GH-PROJECT-WORKFLOW-07` | Project workflows / auto-add              | repository Issue intake                     | manifest `workflows`; manual pending decision       |

## Relationships

- [UI operating projection](./README.md)
- [Change procedure](./change-procedure.md)
- [Desired state](../../../../config/github/project-ui.json)
- [Human resources](../../../human-resources/README.md)
- [Project management](../../../project-management/README.md)

## Retrieval Cues

`surface ID`, `GitHub screen mapping`, `UI document mapping`, `provider ID`,
`Project view ID`, `team UI`.

## Unknowns And Conflicts

Provider IDs can change if a resource is recreated. Unsupported UI-only settings
cannot yet be fully compared by the public adapter.

## Invalidation And Refresh

Refresh on manifest surface add/remove/rename, provider recreation, or UI
navigation/product change.

## Non-Authority Boundary

A surface mapping does not authorize provider mutation or accept the semantics,
work, review, integration, or effect shown there.

## Change History

- 2026-08-13: Published the organization, repository, Project field, view, and
  workflow surface inventory.
- 2026-08-13: Connected team, Issue, PR, and Project-header surfaces to their
  Human Resources and Project Management document counterparts.
- 2026-08-14: Mapped explicit task-assignment admission, staffing/capacity, and
  local-execution surfaces without introducing webhook execution authority.
