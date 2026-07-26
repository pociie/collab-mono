# Shared Manifest Inventory

## role

Workspace Inventory Agent.

## scope

Inventory every non-generated `package.json` in the current repository state and
classify root and workspace manifests by package role before role-based
fan-out/fan-in review starts.

## execution_provenance

- execution_mode: local_coordinator_only
- executor: workspace-inventory-reviewer
- task_or_agent_ref: coordinator local execution for Wave 0
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- provenance_check: coordinator local execution recorded

## evidence_inspected

- `package.json`
- `package-lock.json`
- all `package.json` files outside generated folders
- root `workspaces`
- lockfile `packages` entries
- package manifest role signals: path, package name, `private`, `main`,
  `types`, `exports`, scripts, dependency fields

Generated or non-source folders excluded from the inventory:

- `node_modules`
- `dist`
- `coverage`
- `.turbo`
- `.git`
- `.collab.artifact`

## inventory_summary

- root workspace count: 26
- non-generated manifest count including root: 27
- missing workspace manifests: 0
- missing lockfile workspace entries: 0
- missing lockfile node module links: 0

Role counts:

| Role                     | Count |
| ------------------------ | ----: |
| root repository manifest |     1 |
| private config package   |     1 |
| shared engine            |     1 |
| agent artifact           |     1 |
| core domain feature      |     4 |
| generic service          |     3 |
| runtime app              |     3 |
| supporting app/library   |     5 |
| infra app                |     2 |
| web app                  |     2 |
| shared web package       |     1 |
| tool package             |     2 |
| e2e validation           |     1 |

## manifest_inventory

| Manifest                                                         | Package                               | Role                     | Private     | Main | Types | Exports | Scripts | Deps | Dev deps | Flags                               |
| ---------------------------------------------------------------- | ------------------------------------- | ------------------------ | ----------- | ---- | ----- | ------- | ------: | ---: | -------: | ----------------------------------- |
| `package.json`                                                   | `collab`                              | root repository manifest | true        | no   | no    | no      |     110 |    0 |       17 | none                                |
| `config/package.json`                                            | `@collab/config`                      | private config package   | true        | no   | no    | yes     |       0 |    0 |        0 | none                                |
| `shared/package.json`                                            | `@collab/engine`                      | shared engine            | unspecified | yes  | yes   | yes     |       5 |    2 |        1 | none                                |
| `apps/agent/collab-agent-mcp/package.json`                       | `@collab/artifact-collab-agent-mcp`   | agent artifact           | true        | yes  | yes   | no      |       4 |    4 |        2 | none                                |
| `apps/components/core-domain/agent-runtime/package.json`         | `@collab/feature-agent-runtime`       | core domain feature      | unspecified | yes  | yes   | yes     |       8 |    3 |        0 | none                                |
| `apps/components/core-domain/conversation/package.json`          | `@collab/feature-conversation`        | core domain feature      | unspecified | yes  | yes   | yes     |       8 |    3 |        0 | none                                |
| `apps/components/core-domain/team-collaboration/package.json`    | `@collab/feature-team-collaboration`  | core domain feature      | unspecified | yes  | yes   | yes     |       8 |    4 |        1 | none                                |
| `apps/components/core-domain/workspace/package.json`             | `@collab/feature-workspace-model`     | core domain feature      | unspecified | yes  | yes   | yes     |       8 |    5 |        1 | none                                |
| `apps/components/generic-sub-domain/admin/package.json`          | `@collab/app-admin`                   | runtime app              | true        | yes  | yes   | yes     |       9 |    8 |        5 | none                                |
| `apps/components/generic-sub-domain/board/package.json`          | `@collab/app-board`                   | runtime app              | true        | yes  | yes   | yes     |       9 |   12 |        5 | none                                |
| `apps/components/generic-sub-domain/chat-gateway/package.json`   | `@collab/app-chat-gateway`            | runtime app              | true        | yes  | no    | no      |      15 |   12 |        6 | `private_main_without_types_review` |
| `apps/components/generic-sub-domain/plugin-catalog/package.json` | `@collab/service-plugin-catalog`      | generic service          | unspecified | yes  | yes   | yes     |       2 |    0 |        0 | none                                |
| `apps/components/generic-sub-domain/provenance/package.json`     | `@collab/service-provenance`          | generic service          | unspecified | yes  | yes   | yes     |       7 |    2 |        0 | none                                |
| `apps/components/generic-sub-domain/reporting/package.json`      | `@collab/service-reporting`           | generic service          | unspecified | yes  | yes   | yes     |      10 |    1 |        0 | none                                |
| `apps/components/supporting-domain/design-preview/package.json`  | `@collab/app-design-preview`          | supporting app/library   | unspecified | yes  | yes   | yes     |       5 |    0 |        1 | `app_prefix_not_private_review`     |
| `apps/components/supporting-domain/design-tooling/package.json`  | `@collab/app-design-tooling`          | supporting app/library   | unspecified | no   | no    | yes     |       4 |    1 |        0 | `app_prefix_not_private_review`     |
| `apps/components/supporting-domain/display-system/package.json`  | `@collab/app-display-system`          | supporting app/library   | unspecified | yes  | yes   | yes     |       5 |    0 |        2 | `app_prefix_not_private_review`     |
| `apps/components/supporting-domain/plugin-catalog/package.json`  | `@collab/app-plugin-catalog`          | supporting app/library   | true        | yes  | no    | no      |       7 |    8 |        0 | `private_main_without_types_review` |
| `apps/components/supporting-domain/tool-runtime/package.json`    | `@collab/app-tool-runtime`            | supporting app/library   | unspecified | yes  | yes   | yes     |       6 |    2 |        1 | `app_prefix_not_private_review`     |
| `apps/infra/package.json`                                        | `@collab/app-infra`                   | infra app                | true        | no   | no    | yes     |      11 |    0 |        0 | none                                |
| `apps/infra/woodpecker-gateway/package.json`                     | `@collab/woodpecker-gateway`          | infra app                | true        | no   | no    | no      |       4 |    0 |        0 | none                                |
| `apps/web/metrix-observer/package.json`                          | `@collab/app-metrix-observer`         | web app                  | true        | no   | no    | no      |       6 |    4 |        4 | none                                |
| `apps/web/react/package.json`                                    | `@collab/app-web`                     | web app                  | true        | no   | no    | no      |       8 |   18 |        6 | none                                |
| `apps/web/shared/package.json`                                   | `@collab/web-shared`                  | shared web package       | unspecified | no   | no    | yes     |       4 |    1 |        0 | none                                |
| `apps/tools/agent-runtime-observer/package.json`                 | `@collab/tool-agent-runtime-observer` | tool package             | true        | no   | no    | no      |      48 |    7 |        5 | none                                |
| `apps/tools/design-editor/package.json`                          | `@collab/tool-design-editor`          | tool package             | true        | no   | no    | no      |      35 |    8 |        4 | none                                |
| `e2e/package.json`                                               | `@collab/e2e`                         | e2e validation           | true        | no   | no    | no      |      11 |    2 |        3 | none                                |

## accepted_findings

- Every non-generated `package.json` is classified by role.
- Root `workspaces` lists 26 workspace manifests, and every listed workspace
  has a manifest.
- `package-lock.json` contains workspace package entries and node module link
  entries for all 26 workspaces.
- `@collab/config` matches the private config package role: private, no runtime
  `main`, no `types`, no scripts, and no dependency fields.
- Deprecated active package names `@collab/app-team-api` and
  `@collab/app-workspace-api` do not appear in the inspected manifest inventory.
- Role review should inspect six manifest-shape flags:
  - `@collab/app-chat-gateway`: private runtime app with `main` but no `types`
    or `exports`;
  - `@collab/app-plugin-catalog`: private supporting runtime with `main` but no
    `types` or `exports`;
  - `@collab/app-design-preview`, `@collab/app-design-tooling`,
    `@collab/app-display-system`, `@collab/app-tool-runtime`: `@collab/app-*`
    supporting packages without explicit `private: true`.

## rejected_findings

- `node_modules`, `dist`, coverage, `.turbo`, `.git`, and `.collab.artifact`
  package manifests are excluded from source manifest governance.
- `private: unspecified` is not automatically a failure for feature, service,
  shared, or supporting library packages. Role reviewers must decide whether the
  package is intended to be public, internal-but-consumed, or private.
- `plugin-settings` runtime/API names are not manifest alias findings in this
  inventory.

## unresolved_decisions

- Whether `@collab/app-chat-gateway` should remain a runtime-only private app
  without `types`/`exports`, or align with the runtime app + composition surface
  shape used by `@collab/app-admin` and `@collab/app-board`.
- Whether `@collab/app-plugin-catalog` should remain runtime-only without
  `types`/`exports`, or expose a composition surface.
- Whether supporting packages named `@collab/app-*` but lacking
  `private: true` are intentionally consumable libraries or should be made
  private.
- Whether the root script count should remain broad as a repository operator
  surface or be further compressed behind owning modules.

## validation_refs

Commands used to produce or check this inventory:

```sh
find docs/plan/project-structure/package-manifest-contract -maxdepth 1 -type f -print | sort
node <inline manifest inventory script>
git status --short package.json package-lock.json docs/plan/project-structure/package-manifest-contract docs/plan/project-structure/package-manifest-contract-loop-plan.md
```

Previously observed focused checks relevant to this inventory:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness:package-export-surface
npm run fitness:public-import-audit
node governance/module-boundaries/package-naming-fitness.mjs
npm run deploy:validate-target
npm run ci:validate-woodpecker
npm run typecheck
npm run fitness
```

## residual_risk

- This inventory classifies manifest roles from current paths, names, and
  manifest fields. Role reviewers must verify behavior-specific intent before
  changing package manifest shape.
- The current worktree already has modified root manifest and lockfile state.
  Later implementation slices must preserve user or prior-agent changes and
  avoid reverting unrelated work.
