# GitHub Project Field Dictionary

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-project-fields`
- Knowledge type: `procedure`
- Status: `current`
- Last reviewed: `2026-08-13`
- Content revision: `github-ui-project-fields/v2`

## Summary

Defines what each DDD ownership, lifecycle, role, and schedule field means when
shown in GitHub Project #1.

## Scope And Applicability

Applies to managed custom fields and native Assignee/author expressions on
`collab-mono Engineering Work`. It does not decide field values for an item.

## Knowledge Claims

| Claim ID                              | Statement                                                                        | Source                           |
| ------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------- |
| `claim:github-ui-field:three-axes`    | Domain Team, Work Category, and exact roles are independent classification axes. | `source:local:domain-team-model` |
| `claim:github-ui-field:schedule-gate` | Only Ready or current Exception work enters an Iteration.                        | `source:local:domain-team-model` |

## Sources And Provenance

- `source:local:domain-team-model`: selected team/category/role model.
- `source:provider:project-field-readback`: Project #1 field schema observed 2026-08-13.

## Field Semantics

| Surface               | Field                  | Meaning                                                   | Required rule                                                 |
| --------------------- | ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| `GH-PROJECT-FIELD-01` | Domain Team            | one durable primary ownership cell                        | every executable item                                         |
| `GH-PROJECT-FIELD-02` | Work Category          | one dominant lifecycle outcome                            | every executable item                                         |
| `GH-PROJECT-FIELD-03` | Role Readiness         | Unassigned, Partial, Ready, Exception, Settled            | derives from explicit role records; never inferred by adapter |
| `GH-PROJECT-FIELD-04` | Domain Steward         | current person plus owning team                           | every executable item                                         |
| `GH-PROJECT-FIELD-05` | Review Partner         | non-author reviewer or explicit vacancy                   | category matrix and exact-current-candidate rules             |
| `GH-PROJECT-FIELD-06` | Integration Owner      | person settling target/base/checks/fan-in                 | integration-ready candidate                                   |
| `GH-PROJECT-FIELD-07` | Product Decision Owner | priority and product tradeoff authority                   | discovery/model/material tradeoff                             |
| `GH-PROJECT-FIELD-08` | Effect Owner           | bounded provider/runtime/data/deployment effect owner     | operate and observe; approved/performed effect                |
| `GH-PROJECT-FIELD-09` | Iteration              | two-week capacity commitment                              | Ready or current Exception only                               |
| `GH-PROJECT-FIELD-10` | Target Date            | forecast or external coordination date                    | optional; does not force status                               |
| `GH-PROJECT-FIELD-11` | Estimate               | relative work size                                        | planning aid, never individual productivity                   |
| `GH-PROJECT-FIELD-12` | Assignment Mode        | Automatic routing or Requester owned                      | derives only from exact explicit command admission            |
| `GH-PROJECT-FIELD-13` | Admission Decision     | Requester owned, Ask human, Create gap issue, Execute now | latest reviewed local planner result                          |
| `GH-PROJECT-FIELD-14` | Capacity State         | Available or Gap across required lanes                    | worker/review/integration/iteration capacity observation      |
| `GH-PROJECT-FIELD-15` | Schedule Health        | current schedule forecast quality                         | derived from iteration, estimate, capacity, and target        |
| `GH-PROJECT-FIELD-16` | Missing Requirement    | role or capacity blocker                                  | required for Create gap issue                                 |
| `GH-PROJECT-FIELD-17` | Execution Ref          | decision digest or actual Run/Task/Dispatch reference     | never synthesize from Issue or Project status                 |

The primary issue assignee is Delivery DRI. Contributor comes from issue/PR
authorship and co-author evidence. These native GitHub expressions are not
duplicated as custom text fields.

`Assignment Mode: Automatic routing` is valid only for an exact explicit
`/task-assignment` or `$task-assignment` invocation. `Admission Decision:
Execute now` means a local workflow may be started manually; it does not prove
that a worker exists. `Create gap issue` points to a local reviewed draft until
a human separately creates or updates the provider Issue.

## Schedule And Capacity Values

| Field              | Values                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| Assignment Mode    | `Automatic routing`, `Requester owned`                                                                 |
| Admission Decision | `Requester owned`, `Ask human`, `Create gap issue`, `Execute now`                                      |
| Capacity State     | `Available`, `Gap`                                                                                     |
| Schedule Health    | `Unscheduled`, `Needs estimate`, `Over capacity`, `Iteration committed/no target`, `Forecast on track` |

Capacity axes remain separate in the local admission receipt even though the UI
shows their summary. `Missing Requirement` carries the exact axis or role when
the summary is `Gap`.

## Category-Role Readiness

`R` is required before Ready, `C` is required when the condition applies, and
`O` is optional.

| Work Category         | Steward | DRI | Contributor | Review | Integration | Product | Effect |
| --------------------- | ------- | --- | ----------- | ------ | ----------- | ------- | ------ |
| Discover and frame    | R       | R   | R           | O      | O           | R       | O      |
| Model and decide      | R       | R   | R           | R      | C           | R       | C      |
| Plan and coordinate   | R       | R   | R           | O      | C           | C       | C      |
| Implement and migrate | R       | R   | R           | R      | C           | C       | C      |
| Validate and review   | R       | R   | R           | R      | C           | O       | C      |
| Integrate and deliver | R       | R   | R           | R      | R           | O       | C      |
| Operate and observe   | R       | R   | R           | R      | C           | C       | R      |
| Recover and learn     | R       | R   | R           | R      | C           | C       | C      |

With one organization member, the same person may separately hold Steward,
DRI, Product, Integration, and Effect roles. That combination does not satisfy
non-author review. Use Partial/Blocked or the documented operator-review bypass;
the bypass is merge authorization, not approval.

## Field Change Rules

- Additive fields may be created after manifest and semantic review.
- Rename, option edit, type replacement, and deletion require item migration,
  provider read-back, and rollback/compensation planning.
- Do not repurpose `Lane`; it remains historical until a separate preservation
  decision retires it.
- No adapter assigns a role value, readiness, admission result, iteration,
  priority, estimate, schedule health, or execution ref.

## Relationships

- [UI operating projection](./README.md)
- [Views and workflows](./project-views-and-workflows.md)
- [Desired state](../../../../config/github/project-ui.json)

## Retrieval Cues

`Domain Team field`, `Work Category`, `Role Readiness`, `Effect Owner`,
`Iteration`, `Assignment Mode`, `Admission Decision`, `Capacity State`,
`Schedule Health`, `Execution Ref`, `Delivery DRI`, `Project field dictionary`.

## Unknowns And Conflicts

Actual Product Decision Owner and future staffing cannot be inferred. One member
cannot fill Review Partner independently.

## Invalidation And Refresh

Refresh on role matrix, field schema/type/option, scheduling, or Project change.

## Non-Authority Boundary

This dictionary does not assign a person, select readiness or admission, create
an Issue, dispatch a worker, schedule a Task, or accept a work item.

## Change History

- 2026-08-13: Added the 11-field UI dictionary including Effect Owner.
- 2026-08-14: Added six explicit-assignment, capacity, schedule, and local
  execution fields; retained manual Issue/runtime boundaries.
