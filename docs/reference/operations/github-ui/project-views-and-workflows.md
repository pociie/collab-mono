# GitHub Project Views And Workflows

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-project-views-workflows`
- Knowledge type: `procedure`
- Status: `current`
- Last reviewed: `2026-08-13`
- Content revision: `github-ui-project-views-workflows/v2`

## Summary

Defines the question, layout, visible data, and automation boundary for each
saved Project view and built-in workflow.

## Scope And Applicability

Applies to Project #1 saved views and built-in workflows. Exact automatable
filters/fields live in the manifest; unsupported web-only configuration remains
manual and explicit.

## Knowledge Claims

| Claim ID                               | Statement                                                      | Source                            |
| -------------------------------------- | -------------------------------------------------------------- | --------------------------------- |
| `claim:github-ui-view:purpose`         | Purpose-specific views are preferred over one compound filter. | `source:github:project-filtering` |
| `claim:github-ui-workflow:no-backfill` | Auto-add does not replace an explicit existing-item migration. | `source:github:auto-add`          |

## Sources And Provenance

- `source:github:project-filtering`: official GitHub Project filtering documentation.
- `source:github:auto-add`: official GitHub auto-add documentation.
- `source:provider:project-view-readback`: nine views and six workflows observed 2026-08-13.

## Saved Views

| Surface              | View                        | Layout  | Question answered                                               | UI-only configuration                            |
| -------------------- | --------------------------- | ------- | --------------------------------------------------------------- | ------------------------------------------------ |
| `GH-PROJECT-VIEW-01` | 01 Portfolio                | table   | What active work exists by domain and category?                 | group Domain Team; sort Priority/Target Date     |
| `GH-PROJECT-VIEW-02` | 02 Intake & Ownership       | table   | What lacks classification or accountable roles?                 | group Role Readiness                             |
| `GH-PROJECT-VIEW-03` | 03 Delivery Board           | board   | What is ready, active, in review, or blocked?                   | columns Status; slice Domain Team; show Estimate |
| `GH-PROJECT-VIEW-04` | 04 Schedule                 | roadmap | Which ready work is committed to a timebox/forecast?            | group Domain Team; use Iteration/Target Date     |
| `GH-PROJECT-VIEW-05` | 05 Review & Integration     | table   | What awaits independent validation or settlement?               | group Work Category                              |
| `GH-PROJECT-VIEW-06` | 06 Operations & Recovery    | table   | Who owns operational effect and recovery?                       | group Work Category                              |
| `GH-PROJECT-VIEW-07` | 07 My Work                  | table   | What does the current assignee drive?                           | group Status                                     |
| `GH-PROJECT-VIEW-08` | 08 Reconciliation           | table   | Which provider/contribution/authority facts diverged?           | group Status                                     |
| `GH-PROJECT-VIEW-09` | 09 Staffing & Capacity Gaps | table   | Which items need a person or bounded capacity before admission? | group Missing Requirement                        |
| `GH-PROJECT-VIEW-10` | 10 Local Execution Queue    | table   | Which admitted items await or show a manual local start?        | group Domain Team; sort Priority/Target Date     |
| `GH-PROJECT-VIEW-99` | 99 History                  | table   | What terminal work and dispositions are retained?               | group Domain Team                                |

The exact filters and visible fields are owned by
`config/github/project-ui.json`. GitHub cannot express arbitrary OR across
different fields, so separate purpose-specific views are intentional.

Grouping, sorting, slicing, roadmap date/display-field selection, and board WIP
are recorded under each manifest view's `uiOnly` section. They must be applied through the UI
and reread where GitHub exposes the configuration; absence of public mutation
support is not permission to silently omit the documented limitation.

## Built-In Workflows

| Surface                  | Workflow                       | Expected state               | Mutation mode     |
| ------------------------ | ------------------------------ | ---------------------------- | ----------------- |
| `GH-PROJECT-WORKFLOW-01` | Auto-add sub-issues to project | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-02` | Auto-close issue               | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-03` | Item added to project          | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-04` | Item closed                    | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-05` | Pull request linked to issue   | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-06` | Pull request merged            | enabled                      | read-back only    |
| `GH-PROJECT-WORKFLOW-07` | Auto-add repository issues     | disabled pending UI decision | manual UI pending |

No built-in or custom workflow consumes Issue webhooks for execution.
`/task-assignment` runs only from an explicit local agent invocation. Project
views show its reviewed result; they do not trigger the planner or Orca.

If auto-add is activated, use the single bounded filter
`repo:pociie/collab-mono is:issue`. It only affects newly created or updated
matching work and does not backfill existing items. Existing open-item migration
is a separate operation.

## Backlog Migration

1. Classify the non-Done inventory first; do not rewrite completed history by
   inference.
2. Bind Domain Team, Work Category, Steward, and primary DRI.
3. Evaluate category-specific roles and set Role Readiness.
4. Schedule only Ready or current Exception items.
5. Set Assignment Mode and Admission Decision only from a reviewed current
   local receipt; never infer them from assignee or team membership.
6. Reread item values and retain a bounded migration receipt.

Do not auto-archive completed items until the Insights retention requirement is
decided, because archived items do not contribute to Project Insights.

## Relationships

- [Project fields](./project-fields.md)
- [Change procedure](./change-procedure.md)
- [Desired state](../../../../config/github/project-ui.json)

## Retrieval Cues

`Portfolio view`, `Delivery Board`, `Schedule roadmap`, `Review queue`,
`Operations Recovery`, `Staffing Capacity Gaps`, `Local Execution Queue`,
`auto-add`, `Project workflow`.

## Unknowns And Conflicts

Grouping, sorting, slicing, WIP, roadmap display fields, and workflow mutations
are not fully available through the observed public API. Auto-add activation is
pending a bounded effect decision.

## Invalidation And Refresh

Refresh on filter grammar, Project view/workflow schema, plan limits, migration,
or insight-retention decision.

## Non-Authority Boundary

Views and workflows do not run task assignment, create a gap Issue, dispatch
Orca, assign roles, prove runtime activity, approve review, or authorize
integration/effects.

## Change History

- 2026-08-13: Established nine views, workflow read-back, and manual UI limits.
- 2026-08-14: Added staffing/capacity-gap and local-execution views while
  explicitly deferring webhook execution.
