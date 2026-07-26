# Feature Service Surface Finding Packet

## role

feature-service-surface-reviewer

## scope

Read-only Wave 1 review of feature, service, and shared package manifests:

- `shared/package.json`
- `apps/components/core-domain/*/package.json`
- `apps/components/generic-sub-domain/{reporting,provenance,plugin-catalog}/package.json`
- public export/import fitness scripts under `governance/public-surfaces`

Focus: public exports, `main`/`types` pairing, private/public intent, and
package-local dependency ownership.

## execution_provenance

- execution_mode: codex_subagent
- executor: feature-service-surface-reviewer
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-4a6c-7a41-b80d-0265d8ff3041`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/04-feature-service-surface-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/feature-service-surface-reviewer.yaml`
- reviewed package manifests for `@collab/engine`, four `@collab/feature-*`
  packages, and three `@collab/service-*` packages
- `governance/public-surfaces/package-export-surface-fitness.mjs`
- `governance/public-surfaces/package-public-import-fitness.mjs`
- `governance/lib/boundary-governance.mjs`
- `config/project-structure/module-boundary-map.mjs`
- source import graph signals for reviewed packages and their consumers

## accepted_findings

- All reviewed packages declare paired `main` and `types` entries pointing at
  `./dist/index.js` and `./dist/index.d.ts`.
- All reviewed packages declare package `exports`, and every declared export
  pairs `import` with `types`.
- Feature packages expose the expected public feature surfaces. `agent-runtime`
  adds approved `./runtime-orchestration`; the other feature packages expose
  `.`, `./inbound`, `./read-model`, and `./composition`.
- Current public consumers use declared feature/service surfaces;
  `npm run fitness:package-export-surface` and
  `npm run fitness:public-import-audit` both pass.
- `@collab/engine` is an intentional shared engine package with public root and
  `./prompt/runner` exports.
- `@collab/service-plugin-catalog` has explicit public service surfaces and
  declares gRPC/proto-loader as optional peer dependencies, matching its
  optional client/grpc export contract.
- Package-local dependency ownership needs fixes for service packages:
  - `@collab/service-reporting` imports `@grpc/grpc-js`,
    `@grpc/proto-loader`, `@nestjs/common`, `@nestjs/core`, `@nestjs/cqrs`,
    `@nestjs/microservices`, `@vitejs/plugin-rsc`, and `vite`, but its manifest
    only declares `@collab/engine`.
  - `@collab/service-provenance` imports `@grpc/grpc-js` in `main.ts`, but its
    manifest only declares `@collab/engine` and `@collab/service-reporting`.

## rejected_findings

- Do not remove feature `./inbound`, `./read-model`, or `./composition`
  exports; active app, web, and e2e imports depend on them.
- Do not remove `@collab/feature-agent-runtime/runtime-orchestration`; active
  chat-gateway imports depend on it and boundary governance allows it.
- Do not remove service `./client`, `./engine`, `./grpc`, `./grpc-client`,
  `./dapr`, or `./ui` surfaces during this contract slice; current consumers
  and service runtime wiring use them.
- `private: unspecified` is not a failure for reviewed feature, service, or
  shared packages. Their manifest shape indicates intentionally consumable
  internal/public workspace packages.

## unresolved_decisions

- Whether `@collab/service-reporting` gRPC/Nest/Vite imports should be owned as
  direct `dependencies`, split between `dependencies` and `devDependencies`, or
  moved behind narrower runtime app/package ownership.
- Whether `@collab/service-provenance` should follow `service-plugin-catalog`
  and declare gRPC as an optional peer, or own it as a direct runtime dependency
  because `main.ts` starts a gRPC server.
- Whether broad root service barrels for `reporting` and `provenance` should
  remain domain/application export surfaces or be constrained later by explicit
  `allowedExports` policy.
- Whether all feature/service/shared packages should explicitly set a publish
  intent field such as `private: false` or continue using omitted `private`.

## validation_refs

```sh
npm run fitness:package-export-surface
npm run fitness:public-import-audit
```

Observed results:

```text
[package export surface] ok
[package public import] ok
```

## residual_risk

- This was read-only; no dependency manifest fixes were applied.
- Public import fitness verifies `@collab/*` package subpaths, but does not catch
  undeclared external package imports inside each workspace.
- Dependency ownership findings are source-import based; a later implementation
  slice should confirm intended runtime/dev/peer placement before changing
  manifests and lockfile.
