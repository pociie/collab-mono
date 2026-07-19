# Package Manifest Fan-In Report

## role

Loop Coordinator.

## scope

Synthesize Wave 0 inventory and Wave 1 role finding packets for the package
manifest contract loop. Classify findings before implementation proceeds.

## execution_provenance

- execution_mode: codex_subagent plus local_coordinator_only
- executor: Loop Coordinator
- task_or_agent_ref: Wave 1 subagents plus coordinator materialization
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-contract/09-package-manifest-fan-in-report.md`
- provenance_check: role packets materialized and synthesized

## execution_matrix

| Role                          | Expected artifact                              | Execution mode           | Task or agent ref                             | Status                 |
| ----------------------------- | ---------------------------------------------- | ------------------------ | --------------------------------------------- | ---------------------- |
| Workspace Inventory Agent     | `01-shared-manifest-inventory.md`              | `local_coordinator_only` | coordinator Wave 0                            | `coordinator_executed` |
| Root Manifest Architect       | `02-root-manifest-finding-packet.md`           | `codex_subagent`         | `019f79e6-49f1-7943-b4a1-32b5c9380f14`        | `completed`            |
| Runtime App Surface Agent     | `03-runtime-app-surface-finding-packet.md`     | `codex_subagent`         | `019f79e6-4a33-7c63-a451-274a8faa45ec`        | `completed`            |
| Feature/Service Surface Agent | `04-feature-service-surface-finding-packet.md` | `codex_subagent`         | `019f79e6-4a6c-7a41-b80d-0265d8ff3041`        | `completed`            |
| Config/Infra Agent            | `05-config-infra-finding-packet.md`            | `codex_subagent`         | `019f79e6-4ae5-7f61-84a0-18c713095bb4`        | `completed`            |
| Web/Tool/E2E Agent            | `06-web-tool-e2e-finding-packet.md`            | `codex_subagent`         | `019f79e6-4b38-7423-a14e-1759433dabba`        | `completed`            |
| Dependency Ownership Agent    | `07-dependency-ownership-finding-packet.md`    | `codex_subagent`         | `019f79e6-4b7d-71d2-836b-26cddbfb29c3`        | `completed`            |
| Governance Fitness Agent      | `08-governance-fitness-finding-packet.md`      | `local_coordinator_only` | thread limit prevented an additional subagent | `coordinator_executed` |

## accepted_findings

Implementation-ready findings accepted for this slice:

- Update committed CI env defaults from old `team-api`/`workspace-api` app ids
  to current `admin`/`board` app ids:
  - `config/cicd/env/develop.env`
  - `config/cicd/env/dapr-smoke.env`
- Update `apps/infra/dapr/profiles/local-dev.json` runtime commands that still
  point to old `apps/components/admin/dist/main.js` and
  `apps/components/board/dist/main.js` paths. The profile already names
  `TEAM_APP_ID=admin` and `WORKSPACE_APP_ID=board`; command paths should match
  the current `apps/components/generic-sub-domain/admin` and
  `apps/components/generic-sub-domain/board` locations.
- Add package-local dependency ownership for direct runtime/source imports that
  are confirmed by local search:
  - `@collab/engine` should own `yaml`;
  - `@collab/service-reporting` should own direct Nest, gRPC, and RSC/Vite
    imports used by its source;
  - `@collab/service-provenance` should own `@grpc/grpc-js`;
  - `@collab/app-chat-gateway` should own `@collab/engine`;
  - `@collab/app-admin` should own `@collab/service-plugin-catalog` and `zod`;
  - `@collab/tool-design-editor` should own `playwright` for package-local
    smoke scripts.

Accepted as current contract, no implementation in this slice:

- Root `package.json` field order, private status, no root runtime dependencies,
  root core script prefix, and current runtime aliases are accepted.
- `@collab/config` remains a private config-only package.
- `@collab/app-admin` and `@collab/app-board` remain private runtime apps with
  `.` and `./composition` exports.
- `@collab/app-chat-gateway` and `@collab/app-plugin-catalog` may remain
  private runtime-only packages for this slice unless later consumer evidence
  requires composition exports.
- Feature, service, shared, web, tool, e2e, and supporting package public/private
  intent remains as currently observed unless a follow-up policy slice changes
  it.
- `plugin-settings` runtime/API vocabulary is not a package alias cleanup target.

## rejected_findings

- Do not contract the root script surface merely because it is large. Additional
  contraction requires caller evidence and a separate script-surface slice.
- Do not rename `/team/plugin-settings`, DTO/domain names, or
  `PLUGIN_SETTINGS_GRPC_URL` as part of package manifest cleanup.
- Do not force all `@collab/app-*` supporting libraries to `private: true` based
  only on their package prefix. Some are intentionally consumed through exported
  internal package surfaces.
- Do not remove existing feature/service exports during this package manifest
  contract slice.
- Do not treat missing package-local `vitest` ownership as implementation-ready.
  Test tool ownership needs a repository-wide test tooling policy decision.

## deferred_findings

- Root CI/Woodpecker/Vercel script surface contraction remains deferred to a
  dedicated script-surface loop.
- `@collab/app-chat-gateway` typed package exports and composition surface remain
  deferred until consumer evidence requires them.
- `@collab/app-plugin-catalog` typed export/composition surface remains
  deferred because current evidence supports runtime-only service intent.
- Supporting `@collab/app-*` public/private intent remains deferred to a
  publish-policy or supporting-package contract slice.
- Tool package oversized script catalogs remain deferred to a package-local
  script runner or tool script surface slice.
- Role finding packet/provenance checks in governance should start report-only
  after this run and only become strict after the evidence format stabilizes.

## unresolved_decisions

- Whether `@collab/service-provenance` should declare gRPC as a direct
  dependency or optional peer. For this implementation slice, direct ownership is
  preferred because `main.ts` imports and starts gRPC runtime behavior.
- Whether every workspace with a `test` script should declare package-local
  `vitest`, or root `vitest` remains the repository-level test toolchain.
- Whether `@collab/app-admin` should keep direct `zod` and
  `@collab/service-plugin-catalog` imports or route them through another
  feature/service boundary later.

## validation_refs

Validation required after implementation:

```sh
npm install --package-lock-only --ignore-scripts
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness:package-export-surface
npm run fitness:public-import-audit
node governance/module-boundaries/package-naming-fitness.mjs
npm run deploy:validate-target
npm run ci:validate-woodpecker
npm run typecheck
npm ls --workspaces --depth=0
```

Additional focused checks if feasible:

```sh
npm --workspace @collab/engine run typecheck
npm --workspace @collab/service-reporting run typecheck
npm --workspace @collab/service-provenance run typecheck
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-admin run typecheck
npm --workspace @collab/tool-design-editor run typecheck
```

## residual_risk

- Dependency placement uses static import evidence and may miss dynamic framework
  loading. Full typecheck and lockfile refresh are required before acceptance.
- Several deferred findings are real design questions, not implementation
  failures. They should not block this slice after accepted drift is fixed and
  validated.
