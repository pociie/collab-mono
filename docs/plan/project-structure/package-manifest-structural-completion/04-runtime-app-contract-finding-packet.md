# Runtime App Contract Finding Packet

## role

Runtime App Contract Agent.

## scope

Read-only review of runtime app manifest contracts for admin, board,
chat-gateway, plugin-catalog runtime process, root runtime aliases, Dapr/local
deploy targets, TypeScript/Vite aliases, and shared inventory.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Runtime App Contract Agent
- task_or_agent_ref: `019f79f8-81c1-7480-870b-c49994225b90`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `tsconfig.base.json`
- `Makefile`
- `apps/components/generic-sub-domain/admin/**`
- `apps/components/generic-sub-domain/board/**`
- `apps/components/generic-sub-domain/chat-gateway/**`
- `apps/components/generic-sub-domain/plugin-catalog/**`
- `apps/components/supporting-domain/plugin-catalog/**`
- `apps/infra/dapr/profiles/local-dev.json`
- `config/deploy/targets/macbook-local.json`
- `config/cicd/env/develop.env`
- `config/cicd/env/dapr-smoke.env`
- `apps/web/react/vite.config.ts`
- `apps/web/react/tsconfig*.json`
- `config/project-structure/module-boundary-map.mjs`
- manifest/export/script fitness scripts
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)

## current_findings

- `@collab/app-admin` and `@collab/app-board` are valid private runtime
  composition app contracts: `private: true`, `main: ./dist/main.js`,
  `types: ./dist/index.d.ts`, and exports for `.` plus `./composition`.
- Consumer evidence supports keeping admin and board exports.
- No consumer evidence supports adding public exports, `types`, or
  `./composition` to `@collab/app-chat-gateway`.
- No consumer evidence supports adding public exports, `types`, or
  `./composition` to `@collab/app-plugin-catalog`; reusable plugin catalog
  contract belongs to `@collab/service-plugin-catalog`.
- The shared inventory classified `apps/components/supporting-domain/plugin-catalog`
  as `supporting_package`, but runtime evidence treats `@collab/app-plugin-catalog`
  as a runtime process wrapper. This is classification drift.
- Old package aliases `@collab/app-team-api` and `@collab/app-workspace-api`
  were not found in active manifests, lockfile workspace names, root scripts,
  deploy target, or active TypeScript references.
- Remaining `TEAM_*`, `WORKSPACE_*`, `/team`, `/workspace`, `team-rsc`, and
  `workspace-rsc` vocabulary appears to be active runtime/API vocabulary, not
  merely stale package aliasing.

## accepted_candidates

- Accept `@collab/app-admin` and `@collab/app-board` manifests as current
  private runtime composition app contracts.
- Accept root runtime aliases for `dev/build/serve/start:{admin,board,chat,plugin-catalog}`
  as structurally current.
- Accept `@collab/service-plugin-catalog` as reusable plugin catalog API/export
  owner.
- Accept `@collab/app-chat-gateway` and `@collab/app-plugin-catalog` as
  process-only private runtime apps for now.
- Correct the run inventory or fan-in classification for
  `@collab/app-plugin-catalog` from generic supporting package to private
  runtime process app exception.

## rejected_candidates

- Do not add exports or composition surface to `@collab/app-chat-gateway`
  without a real external consumer.
- Do not add exports or composition surface to `@collab/app-plugin-catalog`;
  reusable contract belongs to `@collab/service-plugin-catalog`.
- Do not blindly rename `/team`, `/workspace`, `TEAM_*`, and `WORKSPACE_*`.
- Do not rename `PluginSettingsDto` or `/team/plugin-settings` as part of
  package manifest cleanup.

## deferred_candidates

- Decide whether `PLUGIN_SETTINGS_GRPC_URL` remains a compatibility env alias
  or migrates fully to `PLUGIN_CATALOG_GRPC_URL`.
- Decide whether deploy service IDs `team`/`workspace` eventually become
  `admin`/`board`.
- Decide whether Dapr app IDs should converge: root `start:board` uses
  `app-workspace`, while `local-dev.json` uses `board`.
- Documentation cleanup for current README/comment stale-name references.

## unresolved_decisions

- Whether `apps/components/supporting-domain/plugin-catalog` should stay under
  `supporting-domain` while acting as a runtime app process.
- Whether admin and board DTO/client surfaces remain in runtime app packages
  long term.
- Whether runtime process naming should keep product vocabulary while package
  names use app vocabulary.

## proposed_changes

- Update this run's classification for `@collab/app-plugin-catalog` as a
  runtime process app exception.
- Keep chat-gateway and app-plugin-catalog process-only for this loop.
- Keep admin/board exports unchanged.
- Add future compatibility note for `PLUGIN_SETTINGS_GRPC_URL` vs
  `PLUGIN_CATALOG_GRPC_URL`.
- Route stale README/comment cleanup to Documentation Reference Agent.

## validation_refs

Observed by subagent as passing:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run deploy:validate-target
npm run fitness:script-surface
```

## residual_risk

Current runtime env/service names preserve `team` and `workspace` vocabulary.
Future rename work must treat them as compatibility or product contracts rather
than stale aliases.
