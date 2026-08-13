# GitHub UI Change Procedure

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-ui-change-procedure`
- Knowledge type: `procedure`
- Status: `current`
- Last reviewed: `2026-08-13`
- Content revision: `github-ui-change-procedure/v1`

## Summary

Provides the reviewable observe–plan–apply–reread loop for changing managed
GitHub UI without losing semantics or masking partial effects.

## Scope And Applicability

Applies to a reviewed change of `config/github/project-ui.json` and its mapped
Project/UI documents. Destructive migrations and unsupported provider settings
require separate plans.

## Knowledge Claims

| Claim ID                          | Statement                                                                                       | Source                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `claim:github-ui-change:pre-post` | Material provider mutation requires current target/capability evidence and canonical read-back. | `source:local:tool-operation`, `source:local:loop-governance` |
| `claim:github-ui-change:partial`  | Verify-act-read is not atomic; partial results require reread and a newly composed diff.        | `source:local:tool-operation`                                 |

## Sources And Provenance

- `source:local:tool-operation`: External Tool Context operation and adapter contract.
- `source:local:loop-governance`: worktree lifecycle, branch operation, and effect reconciliation governance.

## Change Contract

Every change names a stable surface ID, user question, semantic change or
presentation-only change, exact provider target, owner, migration impact,
validation, rollback/compensation, and stop condition.

## Loop

1. **Observe.** Reread Git/Orca settlement, GitHub target identity, viewer
   capability, Project fields/views/workflows, and current item population.
2. **Compose.** Select the smallest current knowledge and owner documents;
   preserve conflicts, unknowns, and API limitations.
3. **Decide.** If meaning changes, update the owning architecture model. If only
   presentation changes, preserve semantic sources and update the surface map.
4. **Plan.** Update `config/github/project-ui.json` and this UI contract in one
   PR. Rename/delete operations require a migration phase.
5. **PreHook.** Run worktree settlement, shared-worktree preflight, static UI
   fitness, live report-only diff, and exact target confirmation.
6. **Act.** Apply only the supported bounded mutation set. UI-only settings are
   changed manually by the named operator. Never infer people or work values.
7. **PostHook.** Reread canonical provider state, compare the receipt to the
   manifest, run repository fitness, and record remaining manual limitations.
8. **Publish.** Commit and push through the selected branch-operation contract;
   update the PR with candidate, checks, provider receipt, and residual risk.

## Commands

```sh
node governance/github/github-ui-fitness.mjs
node config/github/scripts/reconcile-project-ui.mjs --strict
node config/github/scripts/reconcile-project-ui.mjs \
  --apply \
  --confirm pociie/collab-mono#1 \
  --output .collab/memory/github-ui-reconciliation/latest.json
node governance/github/github-ui-fitness.mjs \
  --snapshot .collab/memory/github-ui-reconciliation/latest.json
```

`--apply` is an external effect. The adapter performs read → bounded mutations →
read-back; it is not atomic. On a partial failure, stop and rerun report-only to
compose a new diff. Do not retry an uncertain mutation or delete resources as
rollback.

## UI-Only Steps

Navigate to Project #1 and select each saved view. Apply the `uiOnly` group,
sort, slice, date, or WIP intent from the manifest. Then run read-back. Where
GitHub does not expose that property through the public API, record a dated
manual verification and keep fitness report-only for that property.

Workflow creation/update follows the same rule. Auto-add activation must be a
separate effect decision because plan limits, item scope, and non-backfill
behavior affect the migration.

## Acceptance

- Every manifest surface ID exists in `surface-map.md`.
- Project ID, title, linked repository, and viewer capability match.
- Header, required fields, saved view layout/filter/visible fields, and enabled
  read-back workflows converge.
- Unsupported/manual settings and one-member review limitations remain visible.
- The exact candidate/tree, provider receipt, checks, and PR target are reread.

## Relationships

- [UI operating projection](./README.md)
- [Surface map](./surface-map.md)
- [Desired-state README](../../../../config/github/README.md)

## Retrieval Cues

`change GitHub UI`, `Project drift`, `reconcile Project`, `provider receipt`,
`partial effect`, `surface ID`, `manual UI`.

## Unknowns And Conflicts

GitHub may add, remove, or change public mutations. UI-only state may require a
dated manual verification until an authoritative read/write surface exists.

## Invalidation And Refresh

Refresh on adapter, schema, authentication, target, plan, desired state, or
governing-contract change.

## Non-Authority Boundary

Following this procedure does not itself authorize a mutation, role assignment,
review, merge, effect, or destructive migration.

## Change History

- 2026-08-13: Established exact confirmation, report-only planning, apply, and
  canonical read-back procedure.
