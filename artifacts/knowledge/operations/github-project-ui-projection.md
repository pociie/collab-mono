# GitHub Project UI Projection And Reconciliation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-project-ui-projection`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `GitHub organization teams, repository collaboration surfaces, and organization Project UI`
- Owners: `organization owner, platform engineering, domain stewards`
- Tags: `GitHub, Projects, UI, desired-state, view, workflow, reconciliation`
- Last reviewed: `2026-08-13`
- Review cadence: `30 days or on GitHub API, plan, Project schema, team, or workflow change`
- Content revision: `github-project-ui-projection/v1`

## Summary

GitHub UI is an operational projection, not the semantic authority for domain
ownership, work categories, roles, scheduling, review, or effects. A stable UI
surface ID connects the owning semantic document, tracked desired state, live
provider resource, operator procedure, and canonical read-back receipt. This
allows changes to be reviewed as repository diffs and detects manual provider
drift without pretending that a checker decides semantic truth.

## Scope And Applicability

Apply this procedure to GitHub organization teams, repository collaboration
surfaces, and organization Project configuration when an accepted local model
must be visible and reconcilable in GitHub. It requires an exact organization,
repository, Project ID/number/title, authenticated capability reread, and a
reviewed desired-state manifest. It excludes staffing decisions, item-value
inference, review acceptance, destructive migration, branch integration, and
provider features not exposed by the current plan/API.

## Knowledge Claims

| Claim ID                              | Kind        | Statement                                                                                                                                                                       | Confidence | Source                                                                                                                                     |
| ------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `claim:github-ui:multiple-views`      | fact        | A Project can retain multiple saved table, board, and roadmap views with filters and visible fields.                                                                            | high       | `source:github:customizing-views`                                                                                                          |
| `claim:github-ui:filter-limit`        | constraint  | Same-field values can express OR, but filters do not provide arbitrary OR across different fields; purpose-specific views are clearer than one compound view.                   | high       | `source:github:filtering`                                                                                                                  |
| `claim:github-ui:auto-add-boundary`   | constraint  | Auto-add evaluates new or updated matching items and does not backfill the existing inventory; plan limits also constrain the number of workflows.                              | high       | `source:github:auto-add`                                                                                                                   |
| `claim:github-ui:insight-retention`   | constraint  | Archived Project items are excluded from Insights, so archive policy and historical reporting must be decided together.                                                         | high       | `source:github:insights`                                                                                                                   |
| `claim:github-ui:template-boundary`   | constraint  | Project templates copy views, fields, most workflows, and insights, but auto-add requires separate configuration.                                                               | high       | `source:github:templates`                                                                                                                  |
| `claim:github-ui:public-mutation-gap` | observation | The observed public GraphQL schema supported Project header, field, and view mutations but did not expose view grouping/sort or workflow creation/update mutations.             | high       | `source:provider:graphql-introspection-2026-08-13`                                                                                         |
| `claim:github-ui:roadmap-field-gap`   | observation | The observed ProjectV2 API rejected visible-field configuration for a roadmap view; roadmap display-field intent therefore remains UI-only.                                     | high       | `source:provider:graphql-roadmap-rejection-2026-08-13`                                                                                     |
| `claim:github-ui:projection-decision` | decision    | Track semantic ownership separately from provider desired state; apply only supported idempotent mutations, retain manual UI steps for unsupported settings, and always reread. | high       | `source:local:loop-governance`, `source:provider:graphql-introspection-2026-08-13`, `source:provider:graphql-roadmap-rejection-2026-08-13` |

## Projection Pattern

```text
owner semantic document
  -> tracked desired-state manifest
  -> pre-effect live read and diff
  -> bounded provider mutation
  -> canonical live read-back
  -> report-only fitness and receipt
```

Every surface record names its UI path, user question, semantic owner,
desired-state locator, provider identity strategy, change owner, mutation mode,
validation, limitation, and refresh trigger. Screenshots are optional evidence,
not the contract.

## Sources And Provenance

| Source ID                                              | Authority           | Locator                                                                                                                                                                                           | Supports                                 | Limitations                                          |
| ------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| `source:github:customizing-views`                      | primary-external    | [Customizing views](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project)                                                                      | saved layouts and views                  | Current account capability still requires live read. |
| `source:github:filtering`                              | primary-external    | [Filtering Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/filtering-projects)                                                  | filter grammar and composition           | Saved literal filters need provider read-back.       |
| `source:github:auto-add`                               | primary-external    | [Adding items automatically](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically)                                            | auto-add operation and backfill boundary | Limits depend on current plan.                       |
| `source:github:insights`                               | primary-external    | [About Insights](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/about-insights-for-projects)                                            | chart and archive behavior               | Does not select project metrics.                     |
| `source:github:templates`                              | primary-external    | [Managing Project templates](https://docs.github.com/en/enterprise-cloud@latest/issues/planning-and-tracking-with-projects/managing-your-project/managing-project-templates-in-your-organization) | copied Project configuration             | Auto-add remains project-specific.                   |
| `source:provider:graphql-introspection-2026-08-13`     | runtime-observation | authenticated public GraphQL schema for `pociie`                                                                                                                                                  | observed mutation/read capability        | Mutable and not a future guarantee.                  |
| `source:provider:graphql-roadmap-rejection-2026-08-13` | runtime-observation | rejected `CreateProjectV2ViewInput` with roadmap visible-field configuration, followed by provider reread                                                                                         | roadmap mutation limitation              | One dated public-schema observation.                 |
| `source:local:loop-governance`                         | owner-document      | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md) and loop worktree/effect governance                                                                      | authority separation and reconciliation  | Does not define GitHub product capability.           |

## Failure And Recovery Rules

- Stop on target Project ID/title/repository drift or missing update access.
- Never infer a person, role, readiness state, priority, or schedule.
- Do not delete a field, view, workflow, team, or item as rollback.
- Treat verify-act-read as three observations, not an atomic transaction.
- On partial success, reread and create a new diff; do not blindly retry.
- Start fitness report-only and promote enforcement only after accepted evidence.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `platform engineering validation role`
- Method: `official-source comparison, live GraphQL capability probe, bounded apply/read-back, and repository fitness`
- Residual uncertainty: `UI-only grouping, sorting, slicing, WIP, roadmap display configuration, workflow mutation, and future GitHub plan/API behavior`

## Relationships

- `knowledge:operation:domain-team-work-category-role-model`
- `knowledge:operation:github-organization-repository-collaboration`
- `knowledge:operation:github-organization-integration-flow`
- `docs/architecture/domain-team-operating-model.md`
- `docs/reference/operations/github-ui/README.md`

## Retrieval Cues

`GitHub UI`, `Project view`, `Project README`, `desired state`, `surface ID`,
`Effect Owner`, `view drift`, `workflow drift`, `manual UI`, `ProjectV2`,
`reconciliation receipt`, `GitHub organization operation`.

## Unknowns And Conflicts

The public schema does not currently expose all settings available in the web
UI. The Project plan limit and future mutation surface can change. Auto-add
activation and historical item migration remain separate decisions. The one
member organization cannot provide non-author review, irrespective of UI
configuration.

## Invalidation And Refresh

Refresh when the GitHub plan, Project schema/API, team hierarchy, repository
permission, CODEOWNERS, saved views, workflows, templates, insight retention,
or local semantic model changes.

## Non-Authority Boundary

This page does not mutate GitHub, accept a role assignment, schedule work,
approve review, authorize integration/effects, or declare provider convergence.

## Change History

- 2026-08-13: Established surface identity, desired-state reconciliation,
  public-mutation limits, partial-effect recovery, and canonical read-back.
