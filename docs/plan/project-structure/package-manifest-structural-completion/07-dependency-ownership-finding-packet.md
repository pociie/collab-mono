# Dependency Ownership Finding Packet

## role

Dependency Ownership Agent.

## scope

Read-only dependency ownership review for package manifests, lockfile, direct
imports in workspace source surfaces, and shared inventory.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Dependency Ownership Agent
- task_or_agent_ref: `019f79f8-de7a-79e2-97e3-d1b18748ff08`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- root `package.json`
- `package-lock.json`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)
- all workspace `package.json` files
- direct imports from workspace `src/**`, `index.ts`, `main.ts`,
  `composition/**`
- targeted scans for `vitest`, `reflect-metadata`, gRPC, proto-loader, and RSC
  imports

## current_findings

- `@collab/service-reporting` directly imports `reflect-metadata` from runtime
  files but does not declare it locally.
- Package-local `vitest` ownership is inconsistent. Packages with direct
  `vitest` or `vitest/config` imports but no local `vitest` include:
  `@collab/engine`, `@collab/feature-agent-runtime`,
  `@collab/feature-conversation`, `@collab/service-reporting`,
  `@collab/app-admin`, `@collab/app-chat-gateway`,
  `@collab/tool-agent-runtime-observer`, and `@collab/tool-design-editor`.
- `@collab/service-provenance` directly imports `@grpc/grpc-js` and already
  declares it directly.
- `@collab/service-plugin-catalog` directly imports `@grpc/grpc-js` and
  `@grpc/proto-loader` while declaring them as optional peers.
- Several packages import `@vitejs/plugin-rsc/*` from runtime source while
  owning it only in `devDependencies`; this needs policy classification.

## accepted_candidates

- Add local `reflect-metadata` ownership to `@collab/service-reporting`
  runtime dependencies.
- Keep `@collab/service-provenance` gRPC ownership as direct dependency.
- Add report-only dependency ownership fitness before deciding strict policy.

## rejected_candidates

- Do not treat `@/...` or `@shared/...` imports in `@collab/app-web` as missing
  packages; they are Vite/TS aliases.
- Do not add `mdast` runtime dependency to `@collab/engine`; inspected import is
  type-only and `@types/mdast` is present.
- Do not add self-dependencies for admin or board self type imports.

## deferred_candidates

- `vitest` package-local ownership policy.
- `@vitejs/plugin-rsc/browser` and `@vitejs/plugin-rsc/rsc` runtime-import vs
  devDependency policy.
- `react` runtime imports in RSC server/component files currently owned as
  devDependencies.
- `@collab/plugin-document-viewer` import in board RSC plugin registry without
  package manifest.

## unresolved_decisions

- Confirm whether root-hoisted test runner is allowed or every package with
  direct test/config imports must declare `vitest`.
- Confirm optional peer vs direct dependency policy for optional transport
  clients.
- Confirm whether RSC plugin imports in shipped source are runtime dependencies
  or build/dev-only implementation details.

## proposed_changes

- Add `reflect-metadata` to `@collab/service-reporting`.
- Add a report-only dependency ownership check for runtime imports satisfied
  only by devDeps, optional-peer gRPC imports, and alias-backed plugin imports
  without workspace manifests.
- Do not apply broad `vitest` or RSC dependency policy until fan-in accepts the
  repository-wide rule.

## validation_refs

```sh
npm install --package-lock-only --ignore-scripts
npm ls --workspaces --depth=0
npm --workspace @collab/service-reporting run typecheck
npm run typecheck
rg -n "vitest|reflect-metadata|@grpc/grpc-js|@grpc/proto-loader|@vitejs/plugin-rsc" apps shared e2e --glob '!**/node_modules/**'
```

## residual_risk

Broad scans included files beyond entry/composition surfaces to identify
report-only candidates. Accepted dependency changes are intentionally narrower
than policy-gated candidates.
