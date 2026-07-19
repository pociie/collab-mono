# Config Infra Finding Packet

## role

config-infra-reviewer

## scope

Read-only Wave 1 review of config package manifest shape, infra package manifest
shape, CI/CD/deploy/Dapr operational references, stale package names, and the
`plugin-settings` runtime-contract distinction.

## execution_provenance

- execution_mode: codex_subagent
- executor: config-infra-reviewer
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-4ae5-7f61-84a0-18c713095bb4`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/05-config-infra-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/config-infra-reviewer.yaml`
- `config/package.json`
- `apps/infra/package.json`
- `apps/infra/woodpecker-gateway/package.json`
- `config/cicd`
- `config/deploy`
- `apps/infra/dapr`
- `.woodpecker`

## accepted_findings

- `config/package.json` matches the private config package contract: it is
  `private: true`, has no runtime `main`, no `types`, no scripts, and no
  dependency fields. Its exports are limited to config/tooling surfaces:
  formatting, linting, React app linting, and lint rules.
- `apps/infra/package.json` is correctly private and owns infra commands rather
  than runtime app dependencies. Its only export is the typed Dapr invocation
  helper surface, `./dapr/invocation`.
- `apps/infra/woodpecker-gateway/package.json` is correctly shaped as a private
  deploy unit with script-only validation via `node --check`; it does not expose
  package exports or own dependency fields.
- `.woodpecker` workflows call stable root or config-owned operational
  entrypoints such as `npm run fitness`, `npm run ci:coverage`, and
  `node config/cicd/scripts/...`; no stale `@collab/app-team-api`,
  `@collab/app-workspace-api`, or `@collab/*plugin-settings*` package names were
  found there.
- `config/deploy/targets/macbook-local.json` uses current package names for
  deployed package references, including `@collab/app-admin`,
  `@collab/app-board`, `@collab/app-chat-gateway`,
  `@collab/service-reporting`, `@collab/service-provenance`, and
  `@collab/app-plugin-catalog`.
- `apps/infra/dapr/profiles/local-dev.json` uses current Dapr app ids `admin`
  and `board`, and RSC commands target current workspaces `@collab/app-admin`
  and `@collab/app-board`.
- Stale operational app-id defaults remain in `config/cicd/env/develop.env` and
  `config/cicd/env/dapr-smoke.env`: `TEAM_APP_ID=team-api` and
  `WORKSPACE_APP_ID=workspace-api`. These conflict with the current runtime
  alias vocabulary and with the Dapr profile's `admin`/`board` values.
- `apps/infra/dapr/profiles/local-dev.json` still starts built runtime entries
  through stale source paths: `apps/components/admin/dist/main.js` and
  `apps/components/board/dist/main.js`. Current source paths are under
  `apps/components/generic-sub-domain/admin` and
  `apps/components/generic-sub-domain/board`.

## rejected_findings

- `PLUGIN_SETTINGS_GRPC_URL=localhost:5010` in CI env files is not by itself a
  stale package-manifest alias finding. It points at the plugin catalog endpoint
  while preserving a product/runtime compatibility term.
- `plugin-settings` route/API/domain vocabulary should not be cleaned up merely
  because package aliases moved to `plugin-catalog`.
- Woodpecker-specific strings and `woodpecker-gateway` references are legitimate
  infra identifiers, not package contract drift.
- `@collab/config` should not gain scripts or runtime dependency fields just
  because config-owned scripts live under `config/cicd` and `config/deploy`.

## unresolved_decisions

- Whether `TEAM_APP_ID` and `WORKSPACE_APP_ID` in committed CI env defaults
  should be renamed to `admin` and `board`, or preserved as compatibility app
  ids for an older runtime contract.
- Whether Dapr direct `node .../dist/main.js` commands should be updated to
  current generic-sub-domain paths, changed to workspace npm commands, or
  removed in favor of deploy target orchestration.
- Whether `PLUGIN_SETTINGS_GRPC_URL` should remain as a compatibility env var
  indefinitely or be accompanied by a clearer `PLUGIN_CATALOG_GRPC_URL`-first
  migration note.

## validation_refs

Read-only evidence commands used by the reviewer:

```sh
rg --files docs/plan/project-structure artifacts/agents/project-structure config apps/infra .woodpecker
sed -n '1,220p' config/package.json
sed -n '1,220p' apps/infra/package.json
sed -n '1,220p' apps/infra/woodpecker-gateway/package.json
rg -n "@collab/app-(team-api|workspace-api|plugin-settings)|@collab/service-plugin-settings|team-api|workspace-api|plugin-settings" config/cicd config/deploy apps/infra/dapr .woodpecker apps/infra config/package.json
rg -n "apps/components/(admin|board|team-api|workspace-api|plugin-settings)|@collab/app-(admin|board|team-api|workspace-api|plugin-settings|plugin-catalog)|@collab/service-plugin-catalog|plugin-catalog|plugin-settings|TEAM_APP_ID|WORKSPACE_APP_ID" config/cicd config/deploy apps/infra/dapr .woodpecker
```

No mutation or validation command was run in this read-only review.

## residual_risk

- Dapr and local smoke behavior may still pass through environment overrides, so
  the stale committed defaults should be checked against actual runtime
  consumers before changing them.
- The stale Dapr `dist/main.js` paths look structurally invalid after the reorg,
  but this packet did not execute Dapr smoke validation.
- The `plugin-settings` compatibility vocabulary is easy to over-clean; future
  slices should distinguish package/operator aliases from runtime API contracts.
