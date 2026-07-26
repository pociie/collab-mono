# Shared Package Manifest Inventory

## role

Workspace Inventory Agent.

## scope

Provide the shared inventory for role-based review in
[`package-manifest-structural-completion-loop-plan.md`](../package-manifest-structural-completion-loop-plan.md).

This packet is read-only evidence. It does not accept or implement findings by
itself.

## execution_provenance

- execution_mode: `local_coordinator_only`
- executor: Loop Coordinator
- task_or_agent_ref: Phase 0 shared inventory
- started_at: 2026-07-19T19:40:52+0900
- completed_at: 2026-07-19T19:40:52+0900
- files_written:
  `docs/plan/project-structure/package-manifest-structural-completion/01-shared-package-manifest-inventory.md`
- provenance_check: coordinator local execution recorded from current
  `package.json`, workspace manifests, caller searches, and status checks

## inventory_rules

- Include source manifests under root `workspaces`.
- Exclude generated manifests under `node_modules/**`, `.vite/**`, caches, and
  build output.
- Treat package role classification as current-run evidence. Later fan-in may
  accept role changes.
- Treat old names in historical planning documents separately from active
  package/operator surfaces.

## root_manifest_summary

- root package name: `collab`
- private: `true`
- runtime dependencies: none
- workspace count: 26
- package manager: `npm@10.9.2`
- engines: Node `22.x`, npm `10.x`

Root script groups observed from current `package.json`:

| Group                     | Count | Examples                                                                   |
| ------------------------- | ----- | -------------------------------------------------------------------------- |
| repository core           | 8     | `build`, `typecheck`, `test`, `lint`, `format`, `fitness`                  |
| `fitness:*`               | 24    | `fitness:package-manifest`, `fitness:script-surface`, `fitness:opa:report` |
| `ci:*`                    | 40    | `ci:validate-woodpecker`, `ci:woodpecker:bootstrap`, `ci:coverage`         |
| `deploy:*`                | 1     | `deploy:validate-target`                                                   |
| `vercel:*`                | 4     | `vercel:env:validate`, `vercel:env:audit`, `vercel:env:run`                |
| runtime dev               | 10    | `dev`, `dev:admin`, `dev:board`, `dev:chat`, `dev:web`                     |
| build/serve/start aliases | 20    | `build:admin`, `serve:board`, `start:plugin-catalog`                       |
| smoke                     | 1     | `smoke:mcp-chat`                                                           |
| other                     | 2     | `observer:visual-audit`, `chat:cli`                                        |

Primary pressure:

- Root scripts still expose many provider/detail commands as root public
  surface, especially Woodpecker, Vercel, smoke/audit, and profile-specific CI
  commands.
- The root manifest has a structurally correct field order and no runtime
  dependencies, but its script surface still behaves like an implementation
  catalog.

## workspace_manifest_inventory

| Workspace                                           | Package                               | Role                            | Private | Main               | Types                | Exports | Script count |
| --------------------------------------------------- | ------------------------------------- | ------------------------------- | ------- | ------------------ | -------------------- | ------- | ------------ |
| `config`                                            | `@collab/config`                      | `private_config`                | yes     | none               | none                 | yes     | 0            |
| `shared`                                            | `@collab/engine`                      | `shared_engine`                 | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 5            |
| `apps/agent/collab-agent-mcp`                       | `@collab/artifact-collab-agent-mcp`   | `agent_artifact`                | yes     | `./dist/server.js` | `./dist/server.d.ts` | no      | 4            |
| `apps/components/core-domain/agent-runtime`         | `@collab/feature-agent-runtime`       | `core_feature`                  | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 8            |
| `apps/components/core-domain/conversation`          | `@collab/feature-conversation`        | `core_feature`                  | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 8            |
| `apps/components/core-domain/team-collaboration`    | `@collab/feature-team-collaboration`  | `core_feature`                  | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 8            |
| `apps/components/core-domain/workspace`             | `@collab/feature-workspace-model`     | `core_feature`                  | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 8            |
| `apps/components/generic-sub-domain/reporting`      | `@collab/service-reporting`           | `generic_service`               | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 10           |
| `apps/components/generic-sub-domain/provenance`     | `@collab/service-provenance`          | `generic_service`               | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 7            |
| `apps/components/generic-sub-domain/plugin-catalog` | `@collab/service-plugin-catalog`      | `generic_service`               | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 2            |
| `e2e`                                               | `@collab/e2e`                         | `e2e_validation`                | yes     | none               | none                 | no      | 11           |
| `apps/infra`                                        | `@collab/app-infra`                   | `infra_app`                     | yes     | none               | none                 | yes     | 11           |
| `apps/infra/woodpecker-gateway`                     | `@collab/woodpecker-gateway`          | `infra_app`                     | yes     | none               | none                 | no      | 4            |
| `apps/components/generic-sub-domain/chat-gateway`   | `@collab/app-chat-gateway`            | `runtime_app`                   | yes     | `./dist/main.js`   | none                 | no      | 15           |
| `apps/components/generic-sub-domain/admin`          | `@collab/app-admin`                   | `runtime_app`                   | yes     | `./dist/main.js`   | `./dist/index.d.ts`  | yes     | 9            |
| `apps/components/generic-sub-domain/board`          | `@collab/app-board`                   | `runtime_app`                   | yes     | `./dist/main.js`   | `./dist/index.d.ts`  | yes     | 9            |
| `apps/components/supporting-domain/plugin-catalog`  | `@collab/app-plugin-catalog`          | `runtime_process_app_exception` | yes     | `./dist/main.js`   | none                 | no      | 7            |
| `apps/components/supporting-domain/design-preview`  | `@collab/app-design-preview`          | `supporting_package`            | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 5            |
| `apps/components/supporting-domain/design-tooling`  | `@collab/app-design-tooling`          | `supporting_package`            | no      | none               | none                 | yes     | 4            |
| `apps/components/supporting-domain/display-system`  | `@collab/app-display-system`          | `supporting_package`            | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 5            |
| `apps/components/supporting-domain/tool-runtime`    | `@collab/app-tool-runtime`            | `supporting_package`            | no      | `./dist/index.js`  | `./dist/index.d.ts`  | yes     | 6            |
| `apps/web/shared`                                   | `@collab/web-shared`                  | `web_shared`                    | no      | none               | none                 | yes     | 4            |
| `apps/web/react`                                    | `@collab/app-web`                     | `web_app`                       | yes     | none               | none                 | no      | 8            |
| `apps/web/metrix-observer`                          | `@collab/app-metrix-observer`         | `web_app`                       | yes     | none               | none                 | no      | 6            |
| `apps/tools/agent-runtime-observer`                 | `@collab/tool-agent-runtime-observer` | `tool_app`                      | yes     | none               | none                 | no      | 48           |
| `apps/tools/design-editor`                          | `@collab/tool-design-editor`          | `tool_app`                      | yes     | none               | none                 | no      | 35           |

## active_stale_reference_scan

Search patterns:

- `team-api`
- `workspace-api`
- `plugin-settings`
- `@collab/app-team-api`
- `@collab/app-workspace-api`
- `@collab/app-plugin-settings`
- old Dapr runtime paths:
  `apps/components/admin/dist/main.js`,
  `apps/components/board/dist/main.js`
- provider/detail root script prefixes:
  `ci:woodpecker:`, `vercel:env:`

Current observations:

- Root `package.json` still exposes `ci:woodpecker:*` and `vercel:env:*`
  commands directly.
- `Makefile` still calls root `ci:woodpecker:*` and `vercel:env:*` aliases.
- `config/cicd/scripts/**` help text and README files mention root
  `ci:woodpecker:*` and `vercel:*` commands as current runbook commands.
- Multiple `docs/plan/**` files contain historical `team-api` and
  `workspace-api` references. These require historical/current classification,
  not blind rewriting.
- Product/runtime vocabulary such as `/team/plugin-settings`,
  `PluginSettingsDto`, and plugin settings workflow files is still active and
  should not be renamed by package manifest cleanup alone.
- `apps/components/generic-sub-domain/board/README.md` still uses `team-api` in
  prose to describe collaboration. That is a current module README and should
  be reviewed by the Documentation Reference Agent.
- `apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/personal-settings/personal-settings-plugin-adapter.ts`
  still mentions old `apps/services/team-api` internals in a comment. That is
  source-adjacent documentation and should be reviewed.

## classification_notes

- `@collab/app-plugin-catalog` is located under
  `apps/components/supporting-domain/plugin-catalog`, but current runtime
  evidence treats it as a private runtime process app wrapper. The reusable
  package API remains `@collab/service-plugin-catalog`.

## prior_deferred_findings

Carried forward from
[`../package-manifest-contract/09-package-manifest-fan-in-report.md`](../package-manifest-contract/09-package-manifest-fan-in-report.md):

- Root CI/Woodpecker/Vercel script surface contraction.
- `@collab/app-chat-gateway` typed export/composition decision.
- `@collab/app-plugin-catalog` typed export/composition decision.
- Supporting `@collab/app-*` public/private policy.
- Tool package oversized script catalog contraction.
- Role finding packet/provenance checks in governance.
- `@collab/service-provenance` gRPC direct vs optional/peer decision.
- package-local `vitest` ownership policy.
- `@collab/app-admin` direct `zod` and service-plugin-catalog import boundary.

## validation_refs

Initial inventory commands:

```sh
npm ls --workspaces --depth=0
rg -n "team-api|workspace-api|plugin-settings|@collab/app-team-api|@collab/app-workspace-api|@collab/app-plugin-settings|apps/components/(admin|board)/dist/main\\.js|ci:woodpecker:|vercel:env:" package.json package-lock.json Makefile .woodpecker config apps docs --glob '!**/node_modules/**' --glob '!**/.vite/**'
```

## residual_risk

- The broad stale reference scan includes historical planning evidence. Fan-in
  must distinguish active runbooks/source-adjacent comments from historical
  records before editing.
- Tool package script contraction has high caller risk because many scripts may
  be used by local workflows but not CI.
- The root script surface cannot be safely contracted until Makefile,
  Woodpecker, config docs, and script help text are migrated together.
