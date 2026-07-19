# Documentation Reference Finding Packet

## role

Documentation Reference Agent.

## scope

Read-only review of documentation and source-adjacent stale references related
to package manifest structural completion.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Documentation Reference Agent
- task_or_agent_ref: `019f79fc-a288-7fb3-8aba-24ac63dc978c`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)
- `docs/plan/project-structure/package-manifest-contract/*.md`
- `docs/operations/agent-workflow.md`
- `config/cicd/README.md`
- `config/cicd/woodpecker/README.md`
- `config/deploy/README.md`
- current module READMEs under `apps/components/**`
- `apps/plugins/README.md`
- `apps/web/README.md`
- source comments matching `team-api`, `workspace-api`, and `plugin-settings`

## current_findings

- `apps/components/generic-sub-domain/board/README.md` is an active module
  README for `@collab/app-board`, but prose still says it composes `team-api`
  and repeats `team-api` in read-model collaboration wording.
- `apps/plugins/README.md` reads like a current plugin-system reference but
  still uses old structural paths such as `apps/services/*/rsc`,
  `apps/services/workspace-api/rsc/plugin-registry.ts`, and
  `apps/services/workspace-api/rsc/service-contract.ts`.
- `apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/personal-settings/personal-settings-plugin-adapter.ts`
  has a source-adjacent comment saying it is decoupled from
  `apps/services/team-api` internals.
- Active runbooks inspected under `docs/operations`, `config/cicd`, and
  `config/deploy` did not contain stale `team-api` or `workspace-api` package
  aliases after excluding historical plan docs and the active README/comment
  findings above.

## accepted_candidates

- Update `board/README.md` stale `team-api` prose.
- Update or explicitly mark `apps/plugins/README.md` as historical. If it
  remains current plugin-system reference, prefer current-path examples.
- Update plugin-catalog adapter comment away from `apps/services/team-api`.
- Keep `/team/plugin-settings`, `PluginSettingsDto`, `getPluginSettings`, and
  `/team/plugin-settings` source comments as active runtime/API vocabulary.

## rejected_candidates

- Do not rewrite `plugin-settings` broadly.
- Do not edit prior packet evidence in
  `docs/plan/project-structure/package-manifest-contract/*`.
- Do not treat `config/cicd/woodpecker/README.md` root `ci:woodpecker:*` or
  `vercel:env:*` examples as stale package aliases; that belongs to the root
  script surface contraction decision.

## deferred_candidates

- Root CI/Woodpecker/Vercel script-surface contraction and runbook command
  migration.
- Broader cleanup of old paths in historical `docs/plan/**` outside selected
  current docs.
- Full modernization of `apps/plugins/README.md` beyond stale path/package
  aliases.

## unresolved_decisions

- Whether `apps/plugins/README.md` remains active plugin-system reference or is
  marked historical and replaced by a shorter current README.
- Preferred replacement wording for `team-api` in `board/README.md`.
- Whether docs should call the board service "Workspace API" as product/runtime
  vocabulary or consistently use `@collab/app-board`.

## proposed_changes

- In `board/README.md`, replace `team-api` references with current
  package/boundary wording.
- In `apps/plugins/README.md`, add a historical notice or update examples to
  current paths such as
  `apps/components/generic-sub-domain/board/adapters/inbound/rsc/plugins/plugin-registry.ts`
  and `apps/components/generic-sub-domain/reporting/rsc/plugin-registry.ts`.
- In `personal-settings-plugin-adapter.ts`, replace
  `apps/services/team-api internals` with current admin/team runtime wording.

## validation_refs

```sh
rg -n "team-api|workspace-api|@collab/app-team-api|@collab/app-workspace-api|@collab/app-plugin-settings" apps config docs/operations docs/architecture
npm run fitness:module-docs
```

## residual_risk

The repository has many historical `docs/plan/**` hits by design. A broad
search will remain noisy unless future checks distinguish active docs/runbooks
from evidence archives.
