# Package Manifest Structural Completion Loop Plan

## Purpose

이 계획은 현재 운영되는 프로젝트 구조에 맞춰 루트
[`package.json`](../../../package.json)과 모든 non-generated workspace
`package.json`을 역할별 manifest 계약으로 완성하기 위한 후속 루프를 정의한다.

이 계획은
[`package-manifest-contract-loop-plan.md`](./package-manifest-contract-loop-plan.md)
의 실행 결과를 이어받는다. 특히
[`package-manifest-contract/`](./package-manifest-contract/)에 남은
`deferred_findings`, `unresolved_decisions`, validation report의 residual risk를
실제 후속 slice로 전환한다.

목표는 다음 다섯 가지다.

1. 루트 `package.json`을 저장소 운영자가 쓰는 구조적 command contract로
   축소하고, CI/CD와 tool 세부 문맥을 소유 모듈로 응집시킨다.
2. 모든 workspace `package.json`을 역할별 계약으로 분류하고, 각 역할의
   필수/허용/금지 manifest 필드를 명시한다.
3. package name, source path, runtime id, TypeScript/Vite alias, Dapr profile,
   deploy target, lockfile, CI 문서가 같은 현재 구조를 가리키게 한다.
4. package-local dependency ownership과 test/tool dependency ownership을
   report-only에서 strict governance로 단계적으로 강화한다.
5. `loop-architecture`의 fan-out/fan-in, subagent provenance, materialized
   evidence, validation report 원칙에 맞춰 실행 증거를 남긴다.

이 계획은 기능 동작 변경을 목표로 하지 않는다. manifest, script surface,
dependency placement, docs/governance 표현을 정리하되 현재 통과하는 build,
typecheck, tests, deploy validation, Woodpecker validation, fitness 동작을
보존한다.

## Source Documents And Evidence

계획 작성과 후속 실행은 다음 파일을 직접 증거로 사용한다.

- [`package.json`](../../../package.json)
- [`package-lock.json`](../../../package-lock.json)
- [`Makefile`](../../../Makefile)
- [`config/package.json`](../../../config/package.json)
- [`config/cicd/`](../../../config/cicd/)
- [`config/deploy/`](../../../config/deploy/)
- [`config/project-structure/module-boundary-map.mjs`](../../../config/project-structure/module-boundary-map.mjs)
- [`apps/infra/dapr/profiles/local-dev.json`](../../../apps/infra/dapr/profiles/local-dev.json)
- [`tsconfig.json`](../../../tsconfig.json)
- [`governance/module-boundaries/package-manifest-fitness.mjs`](../../../governance/module-boundaries/package-manifest-fitness.mjs)
- [`governance/module-boundaries/root-script-surface-fitness.mjs`](../../../governance/module-boundaries/root-script-surface-fitness.mjs)
- [`governance/module-boundaries/package-naming-fitness.mjs`](../../../governance/module-boundaries/package-naming-fitness.mjs)
- [`governance/public-surfaces/package-export-surface-fitness.mjs`](../../../governance/public-surfaces/package-export-surface-fitness.mjs)
- [`governance/public-surfaces/package-public-import-fitness.mjs`](../../../governance/public-surfaces/package-public-import-fitness.mjs)
- [`package-manifest-contract-loop-plan.md`](./package-manifest-contract-loop-plan.md)
- [`package-manifest-contract/01-shared-manifest-inventory.md`](./package-manifest-contract/01-shared-manifest-inventory.md)
- [`package-manifest-contract/09-package-manifest-fan-in-report.md`](./package-manifest-contract/09-package-manifest-fan-in-report.md)
- [`package-manifest-contract/10-package-manifest-validation-report.md`](./package-manifest-contract/10-package-manifest-validation-report.md)
- [`root-package-script-surface-loop-plan.md`](./root-package-script-surface-loop-plan.md)
- [`target-layout.md`](./target-layout.md)
- [`reorg-inventory.md`](./reorg-inventory.md)
- [`artifacts/loop-architecture/README.md`](../../../artifacts/loop-architecture/README.md)
- [`artifacts/loop-architecture/core/pre-route-workflow-resolution.md`](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [`artifacts/loop-architecture/core/agent-composition-governance.md`](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [`artifacts/loop-architecture/core/execution-provenance-governance.md`](../../../artifacts/loop-architecture/core/execution-provenance-governance.md)
- [`artifacts/loop-architecture/package/agent-role-profile-contract.md`](../../../artifacts/loop-architecture/package/agent-role-profile-contract.md)
- [`artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md`](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)

## Current Baseline

이 계획은 2026-07-19 기준 다음 상태를 이어받는다.

- 루트 manifest는 `private: true`, `engines`, `workspaces`,
  `packageManager`, root dev toolchain, overrides를 보유한다.
- 루트 manifest에는 runtime `dependencies`가 없다.
- `@collab/config`는 private config package로 유지한다.
- `@collab/app-admin`, `@collab/app-board`는 private runtime app이며 `.`와
  `./composition` export surface를 가진다.
- `@collab/app-chat-gateway`, `@collab/app-plugin-catalog`는 현재 slice에서
  runtime-only private package로 수용되었지만 typed export/composition 여부는
  deferred 상태다.
- `@collab/service-reporting`, `@collab/service-provenance`,
  `@collab/service-plugin-catalog`, feature packages, shared engine, web/shared
  packages는 public internal package surface를 가진다.
- 일부 dependency ownership drift는 1차 slice에서 보강되었다.
- `team-api`, `workspace-api` compatibility app id와 old
  `apps/components/admin|board/dist/main.js` Dapr path는 정리되었다.
- subagent 기반 role review는 실행되었고, 산출물은
  [`package-manifest-contract/`](./package-manifest-contract/)에 materialized
  evidence로 남아 있다.

## Remaining Gaps From Previous Run

이전 결과는 accepted findings를 처리한 slice로 유효하지만 전체 완료는 아니다.
남은 gap은 다음이다.

1. 루트 `package.json` command surface가 여전히 너무 넓다.
   `ci:woodpecker:*`, `vercel:*`, profile별 smoke/audit, provider 운영 명령,
   package-specific 세부 alias가 루트 public contract처럼 보인다.
2. root script contraction은
   [`09-package-manifest-fan-in-report.md`](./package-manifest-contract/09-package-manifest-fan-in-report.md)
   에서 dedicated script-surface loop로 deferred 되었다.
3. `@collab/app-chat-gateway`와 `@collab/app-plugin-catalog`의 runtime-only
   contract가 최종 정책으로 고정되지 않았다.
4. supporting `@collab/app-*` package의 public/private intent가 prefix만으로
   설명되어 있고, 역할별 naming과 publish policy가 불완전하다.
5. tool packages의 많은 smoke/audit/export script가 package-local runner 없이
   manifest script catalog에 직접 노출되어 있다.
6. `vitest` 등 test tooling을 root toolchain으로 둘지 package-local
   devDependency로 둘지 결정되지 않았다.
7. dependency ownership 감사가 static review와 일부 수동 보강에 머물러 있어
   반복 가능한 report-only/strict fitness로 완성되지 않았다.
8. plan completion 표현이 current slice completion과 full plan completion을 더
   명확히 분리해야 한다.

## Module Role

루트 `package.json`은 저장소 수준의 운영 계약을 소유한다.

루트가 소유하는 것은 다음이다.

- repository identity, `private`, `engines`, `packageManager`
- workspace graph
- repository-level build, typecheck, test, lint, format, fitness
- 운영자가 자주 쓰는 current runtime app/service 대표 alias
- 외부 CI/CD가 안정적으로 호출해야 하는 소수의 root-level public contract
- root-level dev toolchain and overrides

각 workspace `package.json`은 해당 package의 기능 계약을 소유한다.

- package name, role, publish/private intent
- public export surface 또는 private runtime entry
- package-local scripts
- package-local dependencies, peerDependencies, optionalDependencies,
  devDependencies
- runtime app composition surface
- package-local test/smoke/tooling entrypoint

## Non-Responsibilities

루트 `package.json`은 다음을 소유하지 않는다.

- CI/CD provider별 모든 운영 명령 조합
- Woodpecker secret, tunnel, gateway, OAuth, public reachability 구현 세부사항
- Vercel env 조작의 provider-specific 세부 명령
- profile별 smoke report path, cleanup, audit 조합 전체
- package 내부 smoke/export/audit script catalog
- runtime package가 직접 사용하는 dependency
- 과거 package name을 살리기 위한 compatibility alias
- generated `node_modules/**`, `.vite/**`, cache manifest

각 workspace `package.json`은 다음을 소유하지 않는다.

- 다른 package의 script mirror
- root CI/CD public contract
- 다른 bounded context의 dependency 또는 public type warehouse
- source path 이동을 감추기 위한 deprecated package name
- 실제 소비자가 없는 과도한 export subpath

## Target State

### Root Manifest Shape

루트 `package.json`은 다음 구조를 표현해야 한다.

```json
{
  "name": "collab",
  "version": "...",
  "private": true,
  "type": "module",
  "engines": {
    "node": "22.x",
    "npm": "10.x"
  },
  "workspaces": ["config", "shared", "apps/..."],
  "scripts": {
    "build": "...",
    "typecheck": "...",
    "test": "...",
    "lint": "...",
    "lint:fix": "...",
    "format": "...",
    "format:check": "...",
    "fitness": "...",
    "fitness:package-manifest": "...",
    "fitness:script-surface": "...",
    "ci:validate": "...",
    "deploy:validate": "...",
    "dev": "...",
    "dev:admin": "...",
    "dev:board": "...",
    "dev:chat": "...",
    "dev:web": "...",
    "serve": "...",
    "start:admin": "..."
  },
  "devDependencies": {},
  "overrides": {},
  "packageManager": "npm@10.9.2"
}
```

정확한 script 이름은 caller inventory 후 결정한다. 위 구조는 방향성이다.
루트에는 stable operator command만 남기고 provider/detail command는 소유
모듈의 runner로 내려간다.

### Workspace Manifest Role Contracts

| Role                 | Required fields                                 | Allowed scripts                                       | Forbidden surface                                    |
| -------------------- | ----------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------- |
| `root_repository`    | `private`, `engines`, `workspaces`, scripts     | repository/operator aliases                           | runtime dependencies, package implementation catalog |
| `private_config`     | `name`, `private`, config exports when needed   | none or validation-only                               | runtime `main`, runtime dependencies                 |
| `shared_engine`      | `main`, `types`, `exports`                      | build, typecheck, dev, lint, format                   | app/server start aliases                             |
| `core_feature`       | `main`, `types`, `exports`                      | build, typecheck, test, coverage, lint, format        | deploy/start/runtime process ownership               |
| `generic_service`    | `main`, `types`, `exports`                      | build, typecheck, dev, serve/start when service-owned | UI app composition unless explicitly exported        |
| `runtime_app`        | `private`, `main`, optional `types`, scripts    | build, dev, serve, start, rsc where applicable        | publishable package surface unless consumer requires |
| `supporting_package` | explicit public/private intent, exports if used | build, typecheck, test, registry generation           | ambiguous `app-*` naming without role decision       |
| `web_app`            | `private`, app scripts                          | dev, serve, build, preview, typecheck                 | public library exports unless it is `web-shared`     |
| `tool_app`           | `private`, tool scripts                         | dev, build, typecheck, test, smoke through runner     | oversized script catalog after runner migration      |
| `agent_artifact`     | `private`, executable entry                     | build, start, dev, smoke                              | public library exports unless separately required    |
| `infra_app`          | `private`, infra scripts                        | dapr/dev/health/build/typecheck                       | feature/service dependency ownership leakage         |
| `e2e_validation`     | `private`, validation scripts                   | test matrix, typecheck, coverage                      | runtime app/package publish surface                  |

### Cross-Artifact Alignment

The following values should converge:

- root `workspaces`
- every workspace `name`
- `package-lock.json` workspace links
- `tsconfig` references and paths
- Vite aliases and RSC aliases
- Dapr app ids and command paths
- deploy target service ids
- Woodpecker workflow command refs
- Makefile target refs
- current docs/runbooks

## Capability Or Collaboration Classification

이 계획은 `project-structure governance`와 `repository operation contract`
정리 작업이다.

외부 사용자는 저장소 운영자, CI/CD pipeline, package consumer, runtime app
operator다. 이들은 루트 manifest에서 안정적인 top-level command와 현재 운영
runtime alias를 기대하고, workspace manifest에서는 package-local capability와
dependency contract를 기대한다.

## Contract Placement And Ownership

| Contract                        | Owner                                 | Placement rule                                                                 |
| ------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| Repository command contract     | root `package.json`                   | stable top-level commands only                                                 |
| CI/CD provider operation        | `config/cicd/**`                      | provider-specific command and profile runner                                   |
| Deploy target validation        | `config/deploy/**`                    | target schema, deploy command, validation runner                               |
| Dapr local runtime profiles     | `apps/infra/dapr/**`                  | app id and command path mapping                                                |
| Runtime app composition         | runtime app package                   | `./composition` export only when app is consumed as composition surface        |
| Feature/service public surface  | feature/service package               | `main`, `types`, `exports`, package-local dependency                           |
| Tool smoke/audit/export catalog | tool package                          | single runner or small grouped aliases, not unbounded script list              |
| Test toolchain policy           | root governance plus package manifest | report-only first, strict only after workspace policy decision                 |
| Package naming policy           | governance/module-boundaries          | current package vocabulary, no compatibility alias in active package surfaces  |
| Plan/run evidence               | `docs/plan/project-structure/**`      | run-specific artifacts, execution provenance, fan-in report, validation report |

## Refactor Rules

- Keep each slice behavior-preserving unless a stop condition explicitly
  proposes a public contract change.
- Do not add compatibility aliases for `team-api`, `workspace-api`,
  `plugin-settings`, or old source paths.
- Do not rename product/runtime vocabulary such as `/team/plugin-settings`,
  DTOs, events, or env vars unless a separate product contract plan accepts it.
- Do not delete a root script until callers in `.woodpecker`, `Makefile`,
  `docs`, `config`, package scripts, and deploy scripts are inventoried.
- Move implementation detail commands to their owning module before deleting
  root aliases.
- Keep package name changes separate from dependency ownership changes when
  review clarity would improve.
- Report-only governance checks must run and stabilize before becoming strict
  hard gates.
- Generated manifests under `node_modules/**`, `.vite/**`, caches, and build
  output are never part of source package classification.

## Agent Workflow Architecture

### Selected Pattern

Use `fan_out_fan_in` with nested `generator_validator` loops.

Reason:

- The remaining work touches independent ownership areas: root scripts,
  CI/CD/deploy config, runtime apps, feature/service/supporting packages,
  dependency ownership, tool packages, docs, and governance.
- Each area can inspect the same shared inventory independently.
- Implementation should happen only after findings are materialized and
  synthesized by fan-in.
- The previous run showed that describing roles is insufficient; each role must
  produce a named artifact with execution provenance.

### Execution Mode

Preferred execution mode:

- `codex_subagent` for independent bounded review roles.
- `local_coordinator_only` only for shared inventory, final fan-in, validation,
  or when a subagent cannot be spawned.
- `orca_orchestration` may be used instead when the run is intentionally
  delegated to Orca-managed tasks and dispatch evidence is available.

The execution mode must be recorded per role. A role is not complete unless its
finding packet exists and is synthesized by fan-in.

### Required Evidence Directory

Each run of this plan writes evidence to:

```text
docs/plan/project-structure/package-manifest-structural-completion/
  00-run-context.md
  01-shared-package-manifest-inventory.md
  02-root-script-surface-finding-packet.md
  03-cicd-deploy-surface-finding-packet.md
  04-runtime-app-contract-finding-packet.md
  05-feature-service-supporting-contract-finding-packet.md
  06-tool-web-e2e-contract-finding-packet.md
  07-dependency-ownership-finding-packet.md
  08-governance-fitness-finding-packet.md
  09-documentation-reference-finding-packet.md
  10-fan-in-decision-report.md
  11-implementation-log.md
  12-validation-report.md
```

### Finding Packet Contract

Every role finding packet must include:

- `role`
- `scope`
- `execution_provenance`
- `evidence_inspected`
- `current_findings`
- `accepted_candidates`
- `rejected_candidates`
- `deferred_candidates`
- `unresolved_decisions`
- `proposed_changes`
- `validation_refs`
- `residual_risk`

`execution_provenance` must include:

- `execution_mode`
- `executor`
- `task_or_agent_ref`
- `started_at`
- `completed_at`
- `files_written`
- `provenance_check`

### Role Matrix

| Role                                      | Parallelizable | Scope                                                                 | Output artifact |
| ----------------------------------------- | -------------- | --------------------------------------------------------------------- | --------------- |
| Workspace Inventory Agent                 | no             | root/workspace manifests, generated manifest exclusions, lockfile     | `01`            |
| Root Script Surface Agent                 | yes            | root scripts, Makefile mirror, stable operator command taxonomy       | `02`            |
| CI/CD Deploy Surface Agent                | yes            | `config/cicd`, `config/deploy`, Woodpecker, Vercel, Dapr callers      | `03`            |
| Runtime App Contract Agent                | yes            | admin, board, chat-gateway, plugin-catalog runtime app contracts      | `04`            |
| Feature/Service/Supporting Contract Agent | yes            | shared, feature, service, supporting packages, public/private policy  | `05`            |
| Tool/Web/E2E Contract Agent               | yes            | web apps, tools, e2e, smoke/audit/export script ownership             | `06`            |
| Dependency Ownership Agent                | yes            | source imports, dependency/devDependency/peer/optional ownership      | `07`            |
| Governance Fitness Agent                  | yes            | report-only and strict fitness checks for manifest/script consistency | `08`            |
| Documentation Reference Agent             | yes            | current runbooks, historical plans, stale package/script references   | `09`            |
| Loop Coordinator                          | no             | fan-in, implementation order, validation report                       | `10`-`12`       |

### Fan-In Decision Rules

- Accepted findings become implementation tasks only when the owning role,
  affected callers, validation command, and rollback path are clear.
- Rejected findings must record why they are not applicable to the current
  project structure.
- Deferred findings must have a follow-up owner, trigger condition, and
  separate slice name.
- Unresolved findings block implementation if they affect public contracts,
  runtime process startup, CI/CD invocation, or package publish behavior.
- A root script can be removed only after direct caller search proves no active
  caller or after active callers are migrated in the same slice.
- A package export can be added only when consumer evidence requires it.
- A package export can be removed only after public import audit and caller
  search prove it is unused or internal-only.

## Phase Plan

### Phase 0. Run Context And Shared Inventory

Intent:

- Produce the evidence base that all parallel reviewers use.

Work:

1. Record current branch, dirty worktree scope, Node/npm versions, and date in
   `00-run-context.md`.
2. List all source `package.json` files, excluding generated manifests under
   `node_modules/**`, `.vite/**`, cache, and build output.
3. Classify each manifest by role.
4. Capture root scripts, Makefile targets, workspace scripts, CI/CD caller refs,
   Dapr/deploy ids, TypeScript/Vite aliases, and lockfile links.
5. Carry forward deferred/unresolved findings from
   [`package-manifest-contract/09-package-manifest-fan-in-report.md`](./package-manifest-contract/09-package-manifest-fan-in-report.md).

Stop if:

- Source package inventory and root workspace inventory disagree.
- A generated manifest cannot be confidently excluded.

Validation:

```sh
find . -path './node_modules' -prune -o -path './.git' -prune -o -name package.json -print
npm ls --workspaces --depth=0
```

### Phase 1. Parallel Role Review

Intent:

- Let independent reviewers identify drift without changing files.

Work:

1. Spawn or assign the parallel roles listed in the Role Matrix.
2. Give every role the shared inventory and bounded file scope.
3. Require each role to materialize its finding packet.
4. Mark any unavailable role as `declared_not_executed`, `blocked`, or
   `coordinator_executed`; do not silently omit it.

Stop if:

- A role needs to change a public contract before fan-in.
- A role cannot produce the required artifact or provenance.

Validation:

```sh
test -f docs/plan/project-structure/package-manifest-structural-completion/02-root-script-surface-finding-packet.md
test -f docs/plan/project-structure/package-manifest-structural-completion/10-fan-in-decision-report.md
```

### Phase 2. Fan-In Decision

Intent:

- Convert role findings into an ordered implementation plan.

Work:

1. Create `10-fan-in-decision-report.md`.
2. Include an execution matrix for all roles.
3. Classify findings as accepted, rejected, deferred, unresolved, or blocked.
4. Split accepted findings into implementation slices.
5. Define validation for each slice before edits begin.

Stop if:

- Two roles disagree about root/public contract ownership.
- An accepted change lacks caller migration evidence.
- A deferred finding is required to make a current change safe.

Validation:

```sh
npx prettier --check --ignore-unknown docs/plan/project-structure/package-manifest-structural-completion/*.md
```

### Phase 3. Root Script Surface Completion

Intent:

- Make root `package.json` a structural repository command contract instead of
  a CI/CD implementation catalog.

Work:

1. Build a root script taxonomy: keep, rename, move-to-owner, delete,
   historical-only.
2. Migrate CI/CD provider details to `config/cicd` runner scripts and docs.
3. Migrate deploy details to `config/deploy` runner scripts and docs.
4. Keep root aliases only for stable repository commands and high-frequency
   current runtime operation.
5. Reduce Makefile mirroring to ergonomic local targets.
6. Update `root-script-surface-fitness.mjs` to enforce the accepted taxonomy.

Stop if:

- A Woodpecker workflow, Makefile target, or documented runbook still calls a
  removed root alias.
- Removing an alias would change CI behavior rather than command placement.

Validation:

```sh
npm run fitness:script-surface
npm run ci:validate-woodpecker
npm run deploy:validate-target
rg -n '"ci:woodpecker:|vercel:env:|fitness:governance-' package.json Makefile .woodpecker config docs
```

### Phase 4. Runtime App Manifest Completion

Intent:

- Finalize runtime app package contracts for admin, board, chat-gateway, and
  plugin-catalog.

Work:

1. Confirm whether `@collab/app-chat-gateway` is runtime-only or also a
   composition surface.
2. Confirm whether `@collab/app-plugin-catalog` remains runtime-only or exposes
   typed composition.
3. Ensure runtime apps have current package names, `private: true`, correct
   `main`, `types` when applicable, and appropriate `exports`.
4. Align root runtime aliases, Dapr profiles, deploy targets, and docs with
   current app names.
5. Add or avoid `./composition` based on actual consumer evidence.

Stop if:

- A consumer imports a private runtime app surface not represented in the
  manifest contract.
- Adding exports would imply a new public package contract not covered by
  current consumers.

Validation:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run typecheck
rg -n '@collab/app-(team-api|workspace-api)|team-api|workspace-api' package.json package-lock.json apps config docs .woodpecker Makefile
```

### Phase 5. Feature, Service, Supporting, Web, Tool, And E2E Completion

Intent:

- Make every workspace manifest express its actual role and consumption
  surface.

Work:

1. Apply the role contracts from `Workspace Manifest Role Contracts`.
2. Decide supporting package `@collab/app-*` naming and public/private policy.
3. Ensure public internal packages expose `main`, `types`, and `exports`
   consistently.
4. Ensure private apps/tools/e2e packages do not accidentally look publishable.
5. Move oversized tool script catalogs behind grouped package-local runners
   where fan-in accepts the change.
6. Keep package-local scripts that are genuinely user-facing for the package.

Stop if:

- A package name change would require broad import migration without a separate
  compatibility strategy.
- A tool script is used by current docs or CI and has no replacement command.

Validation:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run typecheck
npm test -- --runInBand
```

### Phase 6. Dependency Ownership And Test Tooling Policy

Intent:

- Make dependency declarations match direct source/runtime/tool usage.

Work:

1. Generate an import-to-package dependency report for all workspace source
   files.
2. Classify each package dependency as runtime, dev, peer, optional, or root
   toolchain.
3. Decide `vitest` ownership policy: package-local devDependency vs root
   repository test toolchain.
4. Decide gRPC optional/peer/direct ownership for service packages.
5. Add a report-only dependency ownership fitness script.
6. Promote the check to strict only after false positives are resolved.
7. Refresh `package-lock.json`.

Stop if:

- A framework loads dependencies dynamically and static import evidence is not
  enough to classify ownership.
- Moving a dependency changes install or runtime behavior.

Validation:

```sh
npm install --package-lock-only --ignore-scripts
npm ls --workspaces --depth=0
npm run typecheck
npm run test
```

### Phase 7. Governance And Documentation Hardening

Intent:

- Ensure the new manifest and script contracts remain stable.

Work:

1. Extend package manifest fitness to enforce role-specific fields.
2. Extend script surface fitness to enforce root command taxonomy and Makefile
   mirroring rules.
3. Add report-only checks for execution evidence completeness before making them
   strict.
4. Update current README/runbooks to current command names.
5. Mark historical plan examples as historical when they mention removed
   aliases or old paths.
6. Update validation report templates to distinguish current slice completion
   from full plan completion.

Stop if:

- A fitness check would block existing valid packages before policy is
  stabilized.
- A historical document would lose useful decision context if rewritten as a
  current runbook.

Validation:

```sh
npm run fitness
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/loop-architecture
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
npx prettier --check --ignore-unknown docs/plan/project-structure/**/*.md
```

### Phase 8. Final Validation And Completion Audit

Intent:

- Prove the plan is complete against source state and loop evidence.

Work:

1. Write `11-implementation-log.md` with accepted changes and files touched.
2. Write `12-validation-report.md` with command results, limitations, and
   residual risk.
3. Re-run caller scans for removed compatibility aliases and moved scripts.
4. Confirm all non-generated manifests are classified by role.
5. Confirm each role contract is enforced by report-only or strict governance.
6. Confirm no role-based execution is claimed without materialized artifacts.

Stop if:

- Any accepted finding remains unapplied.
- Any required validation command fails.
- Any role artifact is missing provenance.
- Full completion criteria cannot be met without a new model decision.

Validation:

```sh
npm install --package-lock-only --ignore-scripts
npm run build
npm run typecheck
npm run test
npm run lint
npm run fitness
npm run ci:validate-woodpecker
npm run deploy:validate-target
npm ls --workspaces --depth=0
npx prettier --check --ignore-unknown .
```

## Slice Rules

- Execute phases as reviewable slices, not one large patch.
- Do not edit implementation code unless manifest/script movement requires a
  caller update.
- Keep script movement and manifest dependency movement in separate commits when
  source-control delivery begins.
- Each slice must update the evidence directory before code edits.
- Each implementation slice must append to `11-implementation-log.md`.
- Each validation slice must append to `12-validation-report.md`.
- If a validation failure reveals new work, add it as an accepted/deferred
  finding before editing.

## Stop Conditions

Stop and write a model-change proposal when:

- a package must change from private runtime app to public package surface;
- a route, DTO, env var, or domain event name must change;
- CI/CD external callers require a root alias that conflicts with the target
  root script taxonomy;
- dependency ownership cannot be proven without runtime smoke evidence;
- a tool script catalog cannot be contracted without losing active workflow
  coverage;
- subagent/orchestration execution is requested but required artifacts cannot be
  materialized.

## Validation Commands

Minimum validation ladder:

```sh
npx prettier --check --ignore-unknown .
npm install --package-lock-only --ignore-scripts
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness:package-export-surface
npm run fitness:public-import-audit
node governance/module-boundaries/package-naming-fitness.mjs
npm run ci:validate-woodpecker
npm run deploy:validate-target
npm run typecheck
npm ls --workspaces --depth=0
```

Full validation ladder before completion:

```sh
npm run build
npm run test
npm run lint
npm run fitness
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/loop-architecture
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
```

Focused validation should be added for every package whose manifest changes:

```sh
npm --workspace <workspace-name> run typecheck
npm --workspace <workspace-name> run build
npm --workspace <workspace-name> test
```

## Source Control And Delivery

- Base branch: `origin/main`, unless the active reorg branch intentionally uses
  another base.
- Work branch: current project-structure reorg branch or a dedicated follow-up
  branch such as `project-structure/package-manifest-completion`.
- Source-control mode: `continue_current_branch` for the active dirty reorg
  workspace; `new_worktree_from_remote_base` for parallel long-running follow-up
  implementation.
- Worktree policy: do not revert unrelated dirty changes.
- Commit policy: split by reviewable meaning:
  - evidence and plan updates;
  - root script surface movement;
  - workspace manifest role contract changes;
  - dependency ownership changes;
  - governance/fitness changes;
  - docs/runbook cleanup;
  - validation report.
- PR evidence should include plan refs, evidence artifacts, changed manifests,
  validation commands, deferred findings, and residual risk.

## Governance And Fitness Rules

The completion work should add or harden checks in this order:

1. Report-only manifest role classifier.
2. Strict generated-manifest exclusion.
3. Strict root manifest field order and no root runtime dependencies.
4. Report-only root script taxonomy classification.
5. Strict forbidden compatibility aliases in active package/operator surfaces.
6. Report-only Makefile mirroring classification.
7. Report-only dependency ownership audit.
8. Strict dependency ownership after false positives are resolved.
9. Report-only role evidence completeness check for plan artifacts.
10. Strict evidence completeness only after multiple runs prove stable.

Governance must distinguish:

- current runtime/package/operator aliases from product domain vocabulary;
- current runbooks from historical plans;
- source package manifests from generated manifests;
- package-local commands from root public commands;
- report-only warnings from hard gates.

## Completion Criteria

This plan is complete only when all of the following are true.

- Every non-generated `package.json` is classified by role in the current run
  inventory.
- Every selected role produces a finding packet with execution provenance or is
  explicitly marked `declared_not_executed`, `blocked`, `deferred`, or
  `coordinator_executed` in fan-in.
- The fan-in report classifies all findings as accepted, rejected, deferred,
  unresolved, or blocked.
- All accepted findings have been implemented or moved to a named later plan
  with reason.
- Root `package.json` contains only the accepted repository/operator command
  contract.
- CI/CD, deploy, Dapr, Vercel, Woodpecker, Makefile, docs, and package scripts
  call the accepted command owners.
- Runtime app manifests match current names and runtime/composition decisions.
- Feature, service, supporting, web, tool, agent, infra, and e2e manifests match
  their role contracts.
- Package-local dependencies and root dev toolchain policy are either enforced
  or explicitly report-only with owner and promotion criteria.
- Compatibility aliases such as `team-api`, `workspace-api`, and package-level
  `plugin-settings` are absent from active package/operator surfaces.
- `package-lock.json` is synchronized.
- Required validation commands pass, or any failure is documented as a blocking
  stop condition with next owner.
- `12-validation-report.md` distinguishes full plan completion from current
  slice completion.
- No agent architecture or parallel execution is claimed without materialized
  evidence artifacts and fan-in synthesis.
