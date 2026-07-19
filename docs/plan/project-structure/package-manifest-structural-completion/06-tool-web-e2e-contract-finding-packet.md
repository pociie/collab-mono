# Tool Web E2E Contract Finding Packet

## role

Tool Web E2E Contract Agent.

## scope

Read-only review of web app, tool app, agent artifact, infra app, e2e package
manifests, root tool/runtime aliases, and shared inventory.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Tool Web E2E Contract Agent
- task_or_agent_ref: `019f79f8-c13a-7411-b3c6-1594b0664a33`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- root `package.json`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)
- `apps/web/*/package.json`
- `apps/tools/*/package.json`
- `apps/tools/*/scripts/*.mjs`
- `apps/agent/collab-agent-mcp/package.json`
- `apps/infra/package.json`
- `apps/infra/woodpecker-gateway/package.json`
- `e2e/package.json`
- targeted scans for `tools/*`, package callers, and root provider aliases

## current_findings

- Tool script catalogs are oversized and directly exposed through package
  manifests: 48 scripts for `@collab/tool-agent-runtime-observer` and 35
  scripts for `@collab/tool-design-editor`.
- Tool scripts may have stale top-level `tools/*` path assumptions after active
  workspaces moved under `apps/tools/*`.
- All 63 tool scripts reportedly use `path.resolve(scriptDir, '../../..')`,
  which resolves to `repo/apps` from the new location instead of repo root.
- Several scripts invoke old `tools/...` paths directly.
- `refresh-design-editor-run.mjs` already demonstrates a natural grouped
  runner model and should be promoted before deleting leaf aliases.
- Web/tool/e2e private/public package intent is mostly consistent. Private
  executable/validation packages have no public exports.
- `@collab/web-shared` is public with wildcard `exports: { "./*": "./*" }`,
  exposing broad source and asset surface.

## accepted_candidates

- Accept private executable role for `apps/web/react`, `apps/web/metrix-observer`,
  `apps/tools/*`, `apps/agent/collab-agent-mcp`, `apps/infra/*`, and `e2e`.
- Accept tool script catalog contraction as needed, with temporary compatibility
  aliases.
- Accept stale `tools/*` path correction as prerequisite to script runner
  cleanup.
- Accept e2e as private/no-export; its scripts can remain for now.

## rejected_candidates

- Do not make web/tool/e2e packages public or add exports just because they are
  workspaces.
- Do not delete tool leaf scripts in one pass.
- Do not remove root Woodpecker/Vercel aliases without migrating Makefile,
  config help text, and CI docs together.

## deferred_candidates

- Decide whether `@collab/web-shared` should keep wildcard source exports or
  move to explicit subpath exports.
- Decide whether design-editor artifact ownership moves from observer-prefixed
  scripts into `@collab/tool-design-editor`.
- Decide whether e2e priority/live variants need `scripts/run-e2e.mjs`
  grouping.

## unresolved_decisions

- Canonical package script policy: stable operator entrypoints only vs
  package-local full task catalog.
- Canonical path vocabulary for artifact/source references: current
  `apps/tools/*` paths vs compatibility strings in generated artifacts.
- Whether root runtime aliases should gain tool-specific aliases or continue
  relying on workspace commands and deploy targets.

## proposed_changes

- Add package-local runners before migrating aliases.
- Centralize repo-root resolution for tool scripts and update stale `tools/*`
  executable paths to `apps/tools/*`.
- Keep compatibility npm aliases during one migration window.
- Replace `@collab/web-shared` wildcard export with explicit subpaths if
  consumers are narrow.

## validation_refs

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
npm --workspace @collab/tool-agent-runtime-observer run typecheck
npm --workspace @collab/tool-design-editor run typecheck
npm --workspace @collab/tool-agent-runtime-observer run build
npm --workspace @collab/tool-design-editor run build
npm --workspace @collab/e2e run test
```

## residual_risk

Generated artifact references may intentionally preserve historical `tools/*`
paths. Source/runtime script path fixes should be separated from historical
artifact rewriting.
