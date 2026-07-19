# Dependency Ownership Finding Packet

## role

dependency-ownership-reviewer

## scope

Review root runtime dependency ownership, package-local dependency ownership,
obvious missing/extraneous manifest drift, and validation commands required
before moving dependency declarations.

## execution_provenance

- execution_mode: codex_subagent
- executor: dependency-ownership-reviewer
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-4b7d-71d2-836b-26cddbfb29c3`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/07-dependency-ownership-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/dependency-ownership-reviewer.yaml`
- `package.json`
- `package-lock.json`
- all workspace `package.json` files
- `npm ls --workspaces --depth=0`
- source bare import scan across `apps`, `shared`, `config`, and `e2e`

## accepted_findings

- Root manifest currently satisfies the no-root-runtime-dependencies contract:
  `package.json` has workspace/toolchain `devDependencies` only and no root
  `dependencies`.
- `package-lock.json` matches the root manifest shape: the root lockfile package
  has `devDependencies` only.
- `shared` imports `yaml` from
  `shared/ast/adapters/outbound/sidecar/yaml-sidecar-codec.ts`, but
  `shared/package.json` declares only `remark-parse`, `unified`, and
  `@types/mdast`. `yaml` should be owned by `@collab/engine` unless this source
  moves out of `shared`.
- Several workspaces run or import Vitest without package-local `vitest`
  ownership, relying on root transitive availability:
  - `@collab/feature-agent-runtime`
  - `@collab/feature-conversation`
  - `@collab/app-chat-gateway`
  - `@collab/tool-agent-runtime-observer`
  - `@collab/tool-design-editor`
- `@collab/tool-design-editor` imports `playwright` in source but does not
  declare it. Either add package-local ownership or route the import through the
  owning runtime package if intentional.
- `@collab/app-chat-gateway` imports `@collab/engine` but does not declare it.
  Add local ownership if the import is part of runtime/test source rather than
  removable drift.
- `@collab/app-admin` imports `@collab/service-plugin-catalog` and `zod` but
  does not declare either. Confirm whether these are test-only,
  composition-only, or runtime dependencies before moving.

## rejected_findings

- Root `devDependencies` for repository tools such as `typescript`, `eslint`,
  `prettier`, `turbo`, `vitest`, and `@collab/config` are not root runtime
  dependency drift.
- `@collab/service-plugin-catalog` declaring `@grpc/grpc-js` and
  `@grpc/proto-loader` as peers is acceptable because its public gRPC surface
  imports those packages and runtime apps provide concrete ownership.
- Declared packages without direct static imports are not automatically
  extraneous: examples include Nest platform packages, `reflect-metadata`,
  `rxjs`, `react-dom`, `vite`, and build/runtime CLIs used by scripts or
  framework loading.
- Path aliases such as `@/features` and `@shared/layout` in `@collab/app-web`
  are local Vite/TS aliases, not npm dependency findings.

## unresolved_decisions

- Whether package-local `vitest` should be required for every workspace with a
  `test` script, or whether root Vitest remains the repository-wide test
  toolchain contract.
- Whether `@collab/app-chat-gateway` should directly own `@collab/engine` or
  receive engine types only through feature package exports.
- Whether `@collab/app-admin` should directly own `@collab/service-plugin-catalog`
  and `zod`, or whether those imports should move behind an existing
  feature/service boundary.
- Whether `playwright` belongs directly to `@collab/tool-design-editor`, or
  whether the existing optional `playwright` ownership in
  `@collab/feature-agent-runtime` should be the only package-local owner.

## validation_refs

Before moving dependency declarations, run:

```sh
npm install --package-lock-only
npm ls --workspaces --depth=0
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run typecheck
npm run test
npm run build
npm run fitness
```

Focused package checks recommended for accepted findings:

```sh
npm --workspace @collab/engine run typecheck
npm --workspace @collab/engine run build
npm --workspace @collab/feature-agent-runtime run test
npm --workspace @collab/feature-conversation run test
npm --workspace @collab/app-chat-gateway run test
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-admin run typecheck
npm --workspace @collab/tool-agent-runtime-observer run test
npm --workspace @collab/tool-design-editor run test
npm --workspace @collab/tool-design-editor run typecheck
```

## residual_risk

- Static import scanning can miss dynamic framework loading and script-owned CLI
  dependencies.
- Some undeclared imports are test-only and may be intentionally covered by root
  tooling today; changing that policy should be coordinated with package
  manifest fitness.
- Dependency moves require a lockfile refresh and full validation before
  acceptance.
