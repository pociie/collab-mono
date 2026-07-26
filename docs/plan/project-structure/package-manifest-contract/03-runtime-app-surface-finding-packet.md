# Runtime App Surface Finding Packet

## role

runtime-app-surface-reviewer

## scope

Review runtime app and composition surface manifest contracts for:

- `@collab/app-admin`
- `@collab/app-board`
- `@collab/app-chat-gateway`
- `@collab/app-plugin-catalog`

## execution_provenance

- execution_mode: codex_subagent
- executor: runtime-app-surface-reviewer
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-4a33-7c63-a451-274a8faa45ec`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/03-runtime-app-surface-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/runtime-app-surface-reviewer.yaml`
- `apps/components/generic-sub-domain/admin/package.json`
- `apps/components/generic-sub-domain/board/package.json`
- `apps/components/generic-sub-domain/chat-gateway/package.json`
- `apps/components/supporting-domain/plugin-catalog/package.json`
- `apps/components/generic-sub-domain/admin/index.ts`
- `apps/components/generic-sub-domain/admin/main.ts`
- `apps/components/generic-sub-domain/admin/composition/index.ts`
- `apps/components/generic-sub-domain/board/index.ts`
- `apps/components/generic-sub-domain/board/main.ts`
- `apps/components/generic-sub-domain/board/composition/index.ts`
- `apps/components/generic-sub-domain/chat-gateway/main.ts`
- `apps/components/generic-sub-domain/chat-gateway/app.module.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/rsc/chat-rsc.composition.ts`
- `apps/components/supporting-domain/plugin-catalog/main.ts`
- `apps/components/supporting-domain/plugin-catalog/app.module.ts`
- `package.json`
- `config/deploy/targets/macbook-local.json`
- `apps/infra/dapr/profiles/local-dev.json`

## accepted_findings

- `@collab/app-admin` matches the private runtime app plus typed composition
  surface contract. Its manifest is private, has `main`, `types`, and exports
  both `.` and `./composition`; its source has public root exports plus
  composition module exports.
- `@collab/app-board` matches the same private runtime app plus typed
  composition surface contract. It exports `.` and `./composition`, and its RSC
  composition imports `createTeamServiceClient` from `@collab/app-admin`,
  confirming the root export is consumed as a package surface.
- `@collab/app-chat-gateway` is a private runtime app with an operational
  `main`, WebSocket/Nest runtime, CLI scripts, RSC dev/build scripts, and
  internal composition providers, but it has no `types` or `exports`. This
  should remain an accepted runtime-only shape only if no external workspace is
  intended to import chat-gateway composition.
- `@collab/app-plugin-catalog` is a private supporting runtime with `main` only.
  It hosts the gRPC microservice and delegates domain behavior to
  `@collab/service-plugin-catalog/engine`, so no composition export is currently
  evidenced.
- Root runtime aliases use current package names for dev/build/serve/start:
  `@collab/app-admin`, `@collab/app-board`, `@collab/app-chat-gateway`, and
  `@collab/app-plugin-catalog`.
- `config/deploy/targets/macbook-local.json` uses current package names for
  workspace/team/chat/plugin-catalog services.
- `plugin-settings` remains only as an environment/runtime compatibility name in
  plugin-catalog startup fallback, not as a package manifest alias.

## rejected_findings

- Do not classify `/team/plugin-settings`, `PLUGIN_SETTINGS_GRPC_URL`, or
  DTO/domain wording as stale package aliases. The loop plan explicitly limits
  cleanup to package/operator alias vocabulary.
- Do not require `@collab/app-plugin-catalog` to expose `./composition` solely
  because it is named `@collab/app-*`; inspected source shows it is a thin gRPC
  runtime over `@collab/service-plugin-catalog`.
- Do not treat `@collab/app-chat-gateway` lacking `types`/`exports` as
  automatically invalid. It is private and has package-local CLI/runtime
  scripts; the decision depends on whether its RSC/composition files are meant
  for package consumers.

## unresolved_decisions

- Decide whether `@collab/app-chat-gateway` should expose typed `.` and/or
  `./composition` surfaces. Evidence: it has internal provider composition and
  `composition/rsc/chat-rsc.composition.ts`, while root `dev:rsc` includes the
  package, but the manifest exposes only `main`.
- Decide whether `@collab/app-plugin-catalog` should stay runtime-only or add
  `types`/exports for a minimal public operational surface.
- Decide whether `apps/infra/dapr/profiles/local-dev.json` should be updated in
  the manifest-contract slice: admin and board service commands still point to
  old `apps/components/admin/dist/main.js` and
  `apps/components/board/dist/main.js` paths, while RSC commands use current
  package names.

## validation_refs

Suggested focused validation after any follow-up implementation:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run deploy:validate-target
npm --workspace @collab/app-admin run typecheck
npm --workspace @collab/app-board run typecheck
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-plugin-catalog run typecheck
```

If Dapr profile paths are changed:

```sh
npm --workspace @collab/infra run health:dapr
npm run ci:audit-dapr-chat-smoke
```

## residual_risk

- This was a read-only review; no validation commands were executed.
- The worktree is heavily dirty, so later implementation must preserve unrelated
  user/prior-agent changes.
- Chat-gateway has composition files without manifest exports. If downstream
  consumers rely on private path imports or future RSC packaging expects a
  package export, the current manifest contract may be under-specified.
- The Dapr local profile contains stale admin/board dist paths that may be
  outside package manifest fitness unless deploy/Dapr validation covers them.
