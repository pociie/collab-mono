# Package Manifest Contract Loop Plan

## Purpose

이 계획은 현재 운영되는 프로젝트 구조에 맞춰 루트
[`package.json`](../../../package.json)과 workspace 내부의 모든
`package.json`을 역할별 계약으로 정리하는 반복 작업 루프를 정의한다.

목표는 다음 네 가지다.

1. 루트 `package.json`은 저장소 운영자가 직접 쓰는 안정적인 명령, workspace
   graph, 공통 toolchain 계약만 표현한다.
2. 각 workspace `package.json`은 해당 패키지가 제공하는 기능과 소비 표면을
   정확한 npm manifest 문법으로 표현한다.
3. package name, source path, runtime alias, deploy target, TypeScript/Vite
   해석, lockfile이 같은 프로젝트 구조를 가리키게 한다.
4. 구조가 다시 흐트러지지 않도록 package manifest fitness와 script surface
   fitness를 강화한다.

이 계획은 기능 변경을 목표로 하지 않는다. manifest 구조와 명령/의존성 배치를
정리하되, 현재 통과하는 build, typecheck, public import/export fitness, deploy
target validation, Woodpecker validation, 전체 fitness 동작을 보존한다.

## Source Documents And Evidence

- [`package.json`](../../../package.json)
- [`package-lock.json`](../../../package-lock.json)
- [`Makefile`](../../../Makefile)
- [`config/package.json`](../../../config/package.json)
- [`config/project-structure/module-boundary-map.mjs`](../../../config/project-structure/module-boundary-map.mjs)
- [`config/deploy/targets/macbook-local.json`](../../../config/deploy/targets/macbook-local.json)
- [`apps/infra/dapr/profiles/local-dev.json`](../../../apps/infra/dapr/profiles/local-dev.json)
- [`governance/module-boundaries/package-manifest-fitness.mjs`](../../../governance/module-boundaries/package-manifest-fitness.mjs)
- [`governance/module-boundaries/root-script-surface-fitness.mjs`](../../../governance/module-boundaries/root-script-surface-fitness.mjs)
- [`governance/module-boundaries/package-naming-fitness.mjs`](../../../governance/module-boundaries/package-naming-fitness.mjs)
- [`governance/public-surfaces/package-export-surface-fitness.mjs`](../../../governance/public-surfaces/package-export-surface-fitness.mjs)
- [`governance/public-surfaces/package-public-import-fitness.mjs`](../../../governance/public-surfaces/package-public-import-fitness.mjs)
- [`root-package-script-surface-loop-plan.md`](./root-package-script-surface-loop-plan.md)
- [`target-layout.md`](./target-layout.md)
- [`reorg-inventory.md`](./reorg-inventory.md)
- [`artifacts/loop-architecture/README.md`](../../../artifacts/loop-architecture/README.md)
- [`artifacts/loop-architecture/core/pre-route-workflow-resolution.md`](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [`artifacts/loop-architecture/core/agent-composition-governance.md`](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [`artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md`](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)

## Current Baseline

현재 루트 workspace 목록은 다음 패키지군을 포함한다.

| Role                            | Workspace examples                                                             |
| ------------------------------- | ------------------------------------------------------------------------------ |
| Private config package          | `config`                                                                       |
| Shared engine                   | `shared`                                                                       |
| Agent artifact                  | `apps/agent/collab-agent-mcp`                                                  |
| Core domain features            | `apps/components/core-domain/*`                                                |
| Generic sub-domain services     | `apps/components/generic-sub-domain/reporting`, `provenance`, `plugin-catalog` |
| Runtime apps                    | `apps/components/generic-sub-domain/admin`, `board`, `chat-gateway`            |
| Supporting apps                 | `apps/components/supporting-domain/*`                                          |
| Infra apps                      | `apps/infra`, `apps/infra/woodpecker-gateway`                                  |
| Web apps and shared web package | `apps/web/react`, `apps/web/metrix-observer`, `apps/web/shared`                |
| Tools                           | `apps/tools/agent-runtime-observer`, `apps/tools/design-editor`                |
| E2E validation                  | `e2e`                                                                          |

최근 정리로 다음 결정이 이미 반영되어 있다.

- `@collab/config`는 runtime entry가 없는 private config package로 사용한다.
- `@collab/app-admin`과 `@collab/app-board`는 private runtime app이며
  `.`와 `./composition` export surface를 제공한다.
- `@collab/app-plugin-catalog`는 package name과 root alias 모두
  `plugin-catalog`로 맞춘다.
- root runtime aliases는 `admin`, `board`, `chat`, `reporting`,
  `provenance`, `plugin-catalog`, `web`처럼 현재 package vocabulary를 따른다.
- `plugin-settings`, `team-api`, `workspace-api` 같은 compatibility package
  aliases는 root/Makefile/active package manifest surface에서 제거한다.
- 단, `/team/plugin-settings` route, `PluginSettingsDto`, domain event처럼
  product/runtime contract로 쓰이는 `plugin-settings` 문맥은 package alias
  cleanup 대상이 아니다. package manifest와 operator alias에서만 현재
  `plugin-catalog` naming contract를 적용한다.

## Current Completion Status

이 계획은 아직 전체 완료 상태가 아니다. 아래 기록은 package manifest contract
loop의 일부 slice가 완료되었음을 나타내며, 계획의 전체 완료 기준인 모든
non-generated package manifest 분류, 역할별 finding packet, fan-in report,
validation report를 대체하지 않는다.

현재 완료된 범위:

- root governance detail alias encapsulation
- root manifest field order and core script prefix enforcement
- local TypeScript build preservation for affected workspace apps
- selected package rename and compatibility alias cleanup slices

아직 완료로 주장할 수 없는 범위:

- 모든 non-generated `package.json`의 역할별 inventory packet
- 선택된 에이전트 역할별 finding packet
- accepted/rejected/deferred/unresolved finding을 합성한 fan-in report
- 계획 완료 기준과 검증 명령을 매핑한 validation report

## Completed Slice Record

2026-07-19 governance surface encapsulation slice:

- Root `fitness:governance-*` detail aliases were removed from
  [`package.json`](../../../package.json).
- [`governance/ci/run-governance-policy-tooling.mjs`](../../../governance/ci/run-governance-policy-tooling.mjs)
  now owns the governance policy sequence directly instead of calling root npm
  aliases for catalog, inventory, profile, waiver, completion, and scorecard
  details.
- [`.woodpecker/ci-governance-policy.yml`](../../../.woodpecker/ci-governance-policy.yml)
  now calls the governance policy runner as one workflow command.
- Woodpecker workflow validation, OPA governance evidence, and governance
  completion evidence now treat the runner as the public CI contract.
- `root-script-surface-fitness` prevents the removed governance detail aliases
  from returning to root `package.json`.
- `package-manifest-fitness` now checks that the root manifest stays private,
  keeps the pinned package manager, and does not own runtime dependency fields.

2026-07-19 root manifest contract slice:

- Root [`package.json`](../../../package.json) now starts its public script
  surface with repository-level core commands: `build`, `typecheck`, `test`,
  `lint`, `lint:fix`, `format`, `format:check`, and `fitness`.
- Root top-level manifest fields are ordered as repository identity, toolchain
  contract, workspace graph, public scripts, development toolchain, overrides,
  and pinned package manager.
- [`package-manifest-fitness`](../../../governance/module-boundaries/package-manifest-fitness.mjs)
  now enforces the root top-level field order and the core script prefix so the
  root manifest remains structurally readable instead of drifting into an
  implementation-detail catalog.
- Focused validation passed:

```sh
npm run fitness:package-manifest
npx prettier --check --ignore-unknown package.json governance/module-boundaries/package-manifest-fitness.mjs
```

2026-07-19 build preservation slice:

- Removed deprecated TypeScript `baseUrl` usage and the invalid
  `ignoreDeprecations: "6.0"` suppressions from
  [`apps/tools/agent-runtime-observer/tsconfig.app.json`](../../../apps/tools/agent-runtime-observer/tsconfig.app.json)
  and [`apps/web/react/tsconfig.app.json`](../../../apps/web/react/tsconfig.app.json).
- This keeps the root `build` contract compatible with the current local
  TypeScript toolchain while preserving package manifest responsibilities.
- Validation passed:

```sh
npm --workspace @collab/tool-agent-runtime-observer run build
npm --workspace @collab/app-web run build
npm run build
```

## Required Execution Evidence Artifacts

`Agent Workflow Architecture`가 `fan_out_fan_in` 또는 role-based review를
선택한 경우, 실행 완료 증거는 다음 산출물로 남겨야 한다.

```text
docs/plan/project-structure/package-manifest-contract/
  01-shared-manifest-inventory.md
  02-root-manifest-finding-packet.md
  03-runtime-app-surface-finding-packet.md
  04-feature-service-surface-finding-packet.md
  05-config-infra-finding-packet.md
  06-web-tool-e2e-finding-packet.md
  07-dependency-ownership-finding-packet.md
  08-governance-fitness-finding-packet.md
  09-package-manifest-fan-in-report.md
  10-package-manifest-validation-report.md
```

역할 표, 후보 phase, pattern 이름, 통과한 개별 validation 명령은 단독으로
에이전트 아키텍처 실행 증거가 아니다. 계획에 선언된 역할이 위 산출물을
생성하지 않았다면 `09-package-manifest-fan-in-report.md`에서
`declared_not_executed`로 분류하고 이유와 다음 slice를 기록한다.

각 finding packet은 다음 섹션을 포함한다.

- `role`
- `scope`
- `execution_provenance`
- `evidence_inspected`
- `accepted_findings`
- `rejected_findings`
- `unresolved_decisions`
- `validation_refs`
- `residual_risk`

`execution_provenance`는 다음 필드를 포함한다.

- `execution_mode`: `orca_orchestration`, `codex_subagent`,
  `local_coordinator_only` 중 하나
- `executor`: role profile name 또는 coordinator name
- `task_or_agent_ref`: Orca task/dispatch id, Codex subagent id, 또는 local
  coordinator note
- `started_at`
- `completed_at`
- `files_written`
- `provenance_check`: `dispatch-show verified`, `wait_agent completed`,
  `coordinator local execution recorded` 같은 확인 방식

## Module Role

루트 `package.json`은 저장소 전체 운영 계약을 소유한다.

루트가 소유하는 것은 다음이다.

- package manager, engines, workspace graph
- 저장소 전체 build, typecheck, test, lint, format, fitness
- governance fitness와 representative audit/report entrypoint
- 현재 운영 runtime package의 dev/build/serve/start alias
- 외부 CI/CD나 운영자가 안정적으로 호출해야 하는 root npm contract
- root-level devDependencies와 overrides

각 workspace `package.json`은 자기 패키지의 기능 계약을 소유한다.

- package name과 publish/private 의도
- public exports 또는 private runtime entry
- package-local scripts
- package-local dependencies, peerDependencies, optionalDependencies,
  devDependencies
- TypeScript declaration entry와 runtime entry의 관계

## Non-Responsibilities

루트 `package.json`은 다음을 소유하지 않는다.

- runtime package가 직접 사용하는 application dependency
- profile별 CI/CD report path 조합 전체
- 개별 package의 internal smoke, CLI, RSC 구현 detail 전체
- compatibility alias 보존 계층
- generated artifact package manifest
- `node_modules/**` 또는 tool cache 아래 생성된 `package.json`

각 workspace `package.json`은 다음을 소유하지 않는다.

- 다른 package의 script catalog mirror
- root CI/CD public contract
- 다른 bounded context의 public type warehouse
- source path 이동을 감추기 위한 deprecated package name
- 실제 소비자가 없는 과도한 export subpath

## Current Pressure

현재 작업 압력은 다음 지점에서 나타난다.

- 루트 `package.json`은 명령 surface가 많아 역할별 구조가 눈에 잘 들어오지 않는다.
- package별 manifest가 제공하는 기능을 역할 기준으로 한눈에 비교하기 어렵다.
- public package, private runtime app, private config package, tool/web/e2e
  package가 서로 다른 규칙을 가져야 하는데 일부 규칙은 fitness로만 부분 표현되어
  있다.
- package name 변경 시 `package.json`, `package-lock.json`, Vite alias,
  TypeScript paths, deploy target, Dapr profile, docs가 함께 바뀌어야 한다.
- `node_modules` 아래 generated package manifests가 inventory에 섞이면 실제
  workspace manifest 감사와 혼동될 수 있다.
- package manifest 정리는 root script surface 정리, module boundary map,
  public import/export fitness, deploy target validation과 함께 fan-in되어야 한다.

## Target State

### Root Manifest Shape

루트 manifest는 다음 순서와 의미를 가진다.

```json
{
  "name": "collab",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "engines": {},
  "workspaces": [],
  "scripts": {},
  "devDependencies": {},
  "overrides": {},
  "packageManager": "npm@10.9.2"
}
```

Root script taxonomy는 다음 계층으로 정리한다.

| Script group      | Examples                                                  | Owner                                        |
| ----------------- | --------------------------------------------------------- | -------------------------------------------- |
| Repository core   | `build`, `typecheck`, `test`, `lint`, `format`, `fitness` | Root                                         |
| Governance        | `fitness:*`                                               | `governance/**`, root representative aliases |
| CI/CD and deploy  | `ci:*`, `deploy:*`, `vercel:*`                            | `config/cicd/**`, `config/deploy/**`         |
| Runtime operation | `dev:*`, `build:*`, `serve:*`, `start:*`                  | Runtime packages with root operator aliases  |
| Tooling and smoke | `observer:*`, `smoke:*`                                   | Owning tool or artifact package              |

루트 manifest에는 runtime dependencies를 두지 않는다. 저장소 전체 toolchain만
`devDependencies`에 둔다.

### Workspace Manifest Shape

| Package role                              | Required shape                                                                                | Forbidden or constrained fields                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Private config package                    | `private: true`, config-only `exports`                                                        | `main`, `types`, `scripts`, runtime deps             |
| Private runtime app + composition surface | `private: true`, `main`, `types`, `exports["."]`, `exports["./composition"]`, runtime scripts | publish compatibility aliases                        |
| Public feature/domain package             | explicit `exports`, declaration surface, package-local tests                                  | unexported cross-package deep imports                |
| Service package                           | service-owned runtime or engine surface, required peer/runtime deps                           | app package naming, unrelated UI deps                |
| Web app                                   | `private: true`, app scripts, UI deps                                                         | published package surface unless explicitly consumed |
| Tool package                              | `private: true`, tool scripts and tool deps                                                   | production runtime ownership                         |
| E2E package                               | `private: true`, validation scripts                                                           | app runtime dependency ownership                     |
| Infra package                             | infra scripts and infra runtime deps                                                          | domain feature ownership                             |

### Package Naming Contract

- `apps/components/generic-sub-domain/admin` -> `@collab/app-admin`
- `apps/components/generic-sub-domain/board` -> `@collab/app-board`
- `apps/components/supporting-domain/plugin-catalog` -> `@collab/app-plugin-catalog`
- `apps/components/generic-sub-domain/plugin-catalog` -> `@collab/service-plugin-catalog`
- old names must not return as root scripts, workspace dependencies, package
  names, or active docs.

### Lockfile And Runtime Resolution

Every manifest edit must fan into:

- `package-lock.json`
- `node_modules` workspace symlink refresh when local validation requires
  package resolution
- TypeScript paths and project references
- Vite aliases
- deploy target package fields
- Dapr profile workspace commands
- public import/export fitness

## Capability Or Collaboration Classification

This plan is a project-structure governance loop.

- External capability protected: reliable repository operation through npm
  workspace contracts.
- Owning module: root package manifest plus package-local manifests.
- Supporting modules: `config/project-structure`, `governance/module-boundaries`,
  `governance/public-surfaces`, `config/cicd`, `config/deploy`.
- Collaboration being strengthened: root operation, package ownership, and
  public import/export compatibility.

## Contract Placement And Ownership

| Contract               | Owner                                                  | Rule                                                                           |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Workspace membership   | root `package.json`                                    | Must match actual workspace package manifests and lockfile root workspace list |
| Package name           | owning package manifest and `config/project-structure` | Must match current source path vocabulary and naming fitness                   |
| Runtime entry          | runtime app package                                    | `main` must point to built runtime entry                                       |
| Type declaration entry | public or consumed package                             | `types` must match exported declaration surface                                |
| Public exports         | owning package                                         | Only explicit package-owned surfaces                                           |
| Root runtime alias     | root `package.json`                                    | Current package names only; no compatibility aliases                           |
| Make target            | `Makefile`                                             | Local ergonomic shortcut, not full npm mirror                                  |
| Deploy package target  | `config/deploy/**`                                     | Must reference current package names                                           |
| Dapr RSC command       | `apps/infra/dapr/**`                                   | Must reference current package names                                           |
| Structural enforcement | `governance/**`                                        | Fitness checks must encode accepted package roles                              |

## Refactor Rules

- Work is behavior-preserving unless a phase explicitly declares a model change.
- Do not add compatibility package names to hide rename work.
- Do not remove a package export until all active imports are migrated or a
  public compatibility decision is written.
- Do not move dependencies to root to make TypeScript or build errors disappear.
- Do not treat generated `node_modules/**/package.json` as workspace manifest
  evidence.
- Keep root alias rename work synchronized with `Makefile`, deploy targets,
  Dapr profiles, docs, and lockfile.
- Keep package-local dependencies in the package that imports them.
- Preserve `@collab/config` as a private config-only package.
- Preserve `@collab/app-admin` and `@collab/app-board` as private runtime apps
  with composition surface unless a later model-change proposal says otherwise.
- Public route names such as `/team/*` and `/workspace/*` are runtime API
  contracts, not package naming aliases; do not rename them as part of manifest
  cleanup.

## Agent Workflow Architecture

This work requires agent architecture because package manifest cleanup touches
many independent surfaces that can be reviewed in parallel but must fan into one
coherent package contract.

### Execution Mode

The coordinator must choose and record one execution mode before a role-based
slice starts.

| Mode                     | When to use                                                                    | Execution evidence                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `orca_orchestration`     | Preferred when supervised multi-agent provenance is required.                  | Orca task id, dispatch id, `worker_done`, and `dispatch-show` or task-list verification.              |
| `codex_subagent`         | Use when Codex built-in subagents can review independent evidence in parallel. | Subagent id, delegated prompt summary, `wait_agent` completion summary, and files or report returned. |
| `local_coordinator_only` | Use only when parallel workers are unavailable or the slice is too small.      | Coordinator note explaining why workers were not used and which role outputs were locally produced.   |

The selected mode does not replace artifact evidence. A role counts as executed
only when its output artifact exists and the artifact's `execution_provenance`
records how it was produced.

For `orca_orchestration`, the validation report should include the relevant
`orca orchestration task-list --json` and `orca orchestration dispatch-show
--task <task_id> --json` result summary.

For `codex_subagent`, the validation report should include the agent id and the
completion summary returned by `wait_agent`.

For `local_coordinator_only`, the fan-in report should classify the role as
`coordinator_executed`, not as independently executed.

### Phase Candidate Extraction

| Phase                      | Source evidence                                                  | Evidence signal                                | Boundary                            | Required artifact ref                                                    |
| -------------------------- | ---------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------ |
| Manifest inventory         | all workspace `package.json`, root `workspaces`, lockfile        | Many manifests with different roles            | Read-only inventory                 | `01-shared-manifest-inventory.md`                                        |
| Root manifest design       | root `package.json`, root script fitness, Makefile               | Root exposes mixed operation layers            | Root public npm contract            | `02-root-manifest-finding-packet.md`                                     |
| Package role design        | package manifests, boundary map, export/import fitness           | Different package roles need different fields  | Package-local ownership             | role-specific finding packets                                            |
| Runtime resolution audit   | Vite aliases, TS paths, deploy target, Dapr profile              | Package names appear outside manifests         | Runtime and build tooling           | `03-runtime-app-surface-finding-packet.md`                               |
| Dependency placement audit | source imports, package deps, npm graph                          | Missing/extraneous deps expose ownership drift | Package-local dependency ownership  | `07-dependency-ownership-finding-packet.md`                              |
| Governance hardening       | package-manifest fitness, script-surface fitness, naming fitness | Rules partially encode accepted decisions      | Report-only or strict governance    | `08-governance-fitness-finding-packet.md`                                |
| Documentation update       | plan docs, runbooks, module READMEs                              | Old package names read as current guidance     | Current docs vs historical evidence | fan-in documentation decisions in `09-package-manifest-fan-in-report.md` |
| Fan-in validation          | changed files and command outputs                                | Independent edits must resolve together        | Integration                         | `09-package-manifest-fan-in-report.md`, `10-...validation...`            |

### Pattern Selection

| Phase                    | Primary pattern       | Nested pattern        | Selection reason                                                                           |
| ------------------------ | --------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| Inventory                | `pipeline`            | `generator_validator` | Inventory must precede decisions and be validated against root workspaces and lockfile.    |
| Role design              | `fan_out_fan_in`      | `expert_pool`         | Config, runtime app, feature/service, web/tool/e2e packages can be reviewed independently. |
| Runtime resolution audit | `fan_out_fan_in`      | `generator_validator` | Vite, TS, deploy, Dapr, docs can be searched in parallel, then validated together.         |
| Governance hardening     | `generator_validator` | `pipeline`            | Generate rules, run checks, revise until the rule catches the intended drift only.         |
| Implementation           | `pipeline`            | `generator_validator` | Manifest edits must be applied in small ordered slices and checked after each.             |
| Final synthesis          | `fan_out_fan_in`      | `generator_validator` | All reviewers fan in to one package contract, then validation proves it.                   |

### Role And Communication Policy

| Role                          | Responsibility                                                         | Communication method | Required output artifact                       |
| ----------------------------- | ---------------------------------------------------------------------- | -------------------- | ---------------------------------------------- |
| Loop Coordinator              | Own evidence packet, split slices, fan in decisions                    | `fan_in_report`      | `09-package-manifest-fan-in-report.md`         |
| Workspace Inventory Agent     | Inventory all non-generated package manifests                          | `finding_packet`     | `01-shared-manifest-inventory.md`              |
| Root Manifest Architect       | Classify root fields and scripts                                       | `finding_packet`     | `02-root-manifest-finding-packet.md`           |
| Runtime App Surface Agent     | Review `@collab/app-*` runtime apps                                    | `finding_packet`     | `03-runtime-app-surface-finding-packet.md`     |
| Feature/Service Surface Agent | Review `@collab/feature-*`, `@collab/service-*`, `shared`              | `finding_packet`     | `04-feature-service-surface-finding-packet.md` |
| Config/Infra Agent            | Review `@collab/config`, infra, deploy, Dapr, CI/CD package references | `finding_packet`     | `05-config-infra-finding-packet.md`            |
| Web/Tool/E2E Agent            | Review web apps, tools, e2e package manifests                          | `finding_packet`     | `06-web-tool-e2e-finding-packet.md`            |
| Dependency Ownership Agent    | Review package-local dependency ownership                              | `finding_packet`     | `07-dependency-ownership-finding-packet.md`    |
| Governance Fitness Agent      | Encode accepted manifest rules                                         | `finding_packet`     | `08-governance-fitness-finding-packet.md`      |
| Validation Coordinator        | Run validation ladder and classify failures                            | `validation_report`  | `10-package-manifest-validation-report.md`     |

Reusable role profiles live under
[`artifacts/agents/project-structure/agents/`](../../../artifacts/agents/project-structure/agents/).
The profiles are reusable capability contracts. A role counts as executed only
when its required output artifact is produced for the current run.

### Execution Evidence Gate

Before implementation starts for a role-based slice:

1. `01-shared-manifest-inventory.md` must exist or be created first.
2. The selected role list must name each required finding packet.
3. The fan-in gate must name its synthesis artifact and conflict policy.
4. The execution mode must be recorded for the slice.

Before the plan can be called complete:

1. every selected role packet exists, or the fan-in report records
   `declared_not_executed` with a reason and follow-up slice;
2. `09-package-manifest-fan-in-report.md` classifies findings as accepted,
   rejected, deferred, or unresolved;
3. `10-package-manifest-validation-report.md` maps validation commands to this
   plan's completion criteria.
4. each completed role packet has `execution_provenance` that can be checked
   against the selected execution mode.

Fan-in conflict policy:

- If two packets disagree on package role, dependency owner, script owner, or
  runtime caller meaning, stop implementation for that surface until the fan-in
  report records an accepted owner.
- If a packet proposes removing a public export, route, deploy target, or CI
  contract and the caller evidence is incomplete, keep it deferred.
- If validation fails for an accepted finding, keep the finding unresolved or
  split a smaller follow-up slice.

### Parallelization And Fan-In

Parallel fan-out can start after the shared inventory packet is prepared.

### Parallel Dispatch Plan

Use this dispatch wave structure for the package manifest contract run.

| Wave | Owner                         | Can run in parallel | Required output                                                                 |
| ---- | ----------------------------- | ------------------- | ------------------------------------------------------------------------------- |
| 0    | Workspace Inventory Agent     | No                  | `01-shared-manifest-inventory.md`                                               |
| 1    | Role reviewers                | Yes                 | `02` through `08` finding packets for selected roles                            |
| 2    | Loop Coordinator              | No                  | `09-package-manifest-fan-in-report.md` with execution matrix and decisions      |
| 3    | Coordinator or selected owner | Slice-dependent     | manifest, lockfile, config, docs, or governance patches accepted by fan-in      |
| 4    | Validation Coordinator        | No                  | `10-package-manifest-validation-report.md` mapping commands to completion rules |

Wave 1 can use either `orca_orchestration` or `codex_subagent` for independent
reviewers. The coordinator must not start Wave 3 implementation for a surface
whose Wave 1 findings conflict or lack required provenance.

The fan-in report must include this execution matrix:

```md
## execution_matrix

| Role | Expected artifact | Execution mode | Task or agent ref | Status |
| ---- | ----------------- | -------------- | ----------------- | ------ |
```

Allowed status values:

- `completed`: artifact exists, provenance is recorded, and the finding is
  synthesized by fan-in;
- `coordinator_executed`: coordinator produced the role output without an
  independent worker;
- `declared_not_executed`: role was declared but not run, with reason, owner,
  and next slice;
- `blocked`: role could not complete because required evidence or execution
  mechanism was unavailable;
- `deferred`: role is intentionally moved to a later slice.

Parallel work groups:

1. Root manifest and Makefile script taxonomy.
2. Runtime app manifest and runtime caller resolution.
3. Feature/service package manifest and export surface.
4. Config/infra/deploy/Dapr package references.
5. Web/tool/e2e package manifest and dependency placement.
6. Governance fitness hardening.
7. Documentation update.

Fan-in rules:

- A package name can change only when manifest, imports, package-lock,
  TypeScript/Vite aliases, deploy targets, Dapr profiles, docs, and fitness
  expectations agree.
- A dependency can move only when source imports and `npm ls --workspaces
--depth=0` prove package-local ownership.
- A root script can be removed only when caller search finds no active caller or
  every active caller is updated in the same slice.
- A fitness rule can become strict only after it passes on the current accepted
  state and does not flag historical/generated files.
- A declared role can be reported as executed only when its output artifact is
  present and synthesized by the fan-in report.

### Improvement Targets

| Dimension            | Target improvement                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| Root-cause discovery | Separate package role drift, dependency drift, naming drift, and generated artifact noise.                |
| Token use            | Reuse one inventory packet so each role does not reread every manifest.                                   |
| Speed                | Run independent package-role audits in parallel.                                                          |
| Quality              | Require fan-in validation across npm, TypeScript, public imports/exports, deploy, and CI workflow checks. |
| Governance safety    | Keep new checks report-only until the accepted package contract is stable, then promote selectively.      |
| Reusability          | Produce a manifest role contract that future package additions can follow.                                |

### Report-Only First

The first version of new or expanded manifest rules should be report-only or run
as a focused fitness command. Promote to strict `npm run fitness` only after:

- current repository state passes;
- the rule excludes generated `node_modules/**` manifests;
- the rule has clear failure messages;
- rollback is a simple rule or manifest patch.

## Phase Plan

### Phase 1. Inventory And Classification

Intent:

- Build a complete, non-generated package manifest inventory.
- Classify every workspace by package role.

Work:

1. List all `package.json` outside `node_modules`, `dist`, coverage, and cache
   directories.
2. Compare root `workspaces` against actual workspace package manifests.
3. Record package name, role, private/public status, scripts, exports, main,
   types, dependencies, peerDependencies, optionalDependencies, devDependencies.
4. Identify generated manifests that must stay out of governance scans.

Risk:

- Generated package manifests under nested `node_modules` can pollute the
  inventory.

Stop if:

- A package manifest exists outside root workspaces and is not generated or
  intentionally excluded.

Validation:

```sh
npm run fitness:package-manifest
npm ls --workspaces --depth=0
```

### Phase 2. Root Manifest Structure

Intent:

- Make the root manifest read like repository operation structure.

Work:

1. Group scripts by repository core, governance, CI/CD/deploy, runtime
   operation, tool/smoke.
2. Keep root `devDependencies` to repository toolchain only.
3. Keep root runtime aliases aligned to current package names.
4. Keep `packageManager`, `engines`, workspaces, and overrides consistent.
5. Update `Makefile` only as local ergonomic shortcuts.

Risk:

- Root script reordering or rename can break Woodpecker, deploy, or Makefile
  callers.

Stop if:

- A root script is used by external CI and no replacement command is available.

Validation:

```sh
npm run fitness:script-surface
npm run ci:validate-woodpecker
npm run deploy:validate-target
```

### Phase 3. Package Role Manifest Contracts

Intent:

- Align each package manifest to its actual role.

Work:

1. Confirm `@collab/config` remains private config-only.
2. Confirm private runtime apps declare runtime and composition surfaces.
3. Confirm public feature/service packages expose explicit public subpaths.
4. Confirm web, tool, e2e, and infra packages are private unless there is an
   explicit consumer-facing reason.
5. Remove unused or misleading manifest fields.
6. Ensure `main` and `types` are paired where runtime or public package entry is
   declared.

Risk:

- Removing an export or dependency can break active consumers.

Stop if:

- A public import depends on a surface that the proposed role contract would
  remove.

Validation:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run typecheck
```

### Phase 4. Dependency Placement

Intent:

- Put dependencies in the package that imports and owns them.

Work:

1. Search imports by package and compare with each manifest dependency set.
2. Move root runtime dependencies into owning workspace packages.
3. Keep test/build/dev tools in `devDependencies`.
4. Keep adapter SDKs near adapter-owning packages.
5. Keep peer dependencies only where the package expects host-provided runtime
   packages.

Risk:

- Moving dependencies based only on names can hide transitive runtime reliance.

Stop if:

- A dependency is imported by multiple roles and ownership is unclear.

Validation:

```sh
npm install --package-lock-only --ignore-scripts
npm install --ignore-scripts
npm ls --workspaces --depth=0
npm run typecheck
```

### Phase 5. Runtime Resolution And Caller Updates

Intent:

- Ensure package manifest decisions are reflected wherever the package is
  resolved.

Work:

1. Update TypeScript paths and project references.
2. Update Vite aliases.
3. Update deploy target package fields and commands.
4. Update Dapr profile workspace commands.
5. Update root scripts and Makefile aliases.
6. Update active docs and READMEs.
7. Refresh package lock and local workspace symlinks if validation needs them.

Risk:

- Package names can be correct in manifests but stale in runtime config.

Stop if:

- Any active runtime/deploy/CI config still references a deprecated package
  name.
- A `plugin-settings` hit is a runtime/API contract rather than a deprecated
  package alias. In that case, record it as rejected cleanup evidence instead
  of renaming it.

Validation:

```sh
rg -n "@collab/app-team-api|@collab/app-workspace-api" \
  package.json package-lock.json Makefile config apps docs/plan/project-structure
rg -n "plugin-settings" \
  package.json package-lock.json Makefile config .woodpecker docs/operations || true
npm run typecheck
npm run deploy:validate-target
```

The second search is a classification check, not an automatic failure. Active
package aliases, package names, workspace dependencies, Makefile targets, CI/CD
commands, deploy targets, and current operator docs must use `plugin-catalog`.
Runtime route names, DTO names, historical evidence, and domain concepts may
retain `plugin-settings` when they are not package manifest contracts.

### Phase 6. Governance Hardening

Intent:

- Make accepted manifest rules repeatable.

Work:

1. Extend `package-manifest-fitness` for role-specific manifest shapes.
2. Extend `root-script-surface-fitness` for root alias contract.
3. Keep package naming fitness aligned with `module-boundary-map`.
4. Add focused failure messages for stale package names and missing workspace
   lock entries.
5. Avoid scanning generated or historical-only artifacts as hard failures.

Risk:

- A strict rule can block unrelated historical evidence or generated files.

Stop if:

- The rule catches more than the accepted active surface.

Validation:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
node governance/module-boundaries/package-naming-fitness.mjs
node governance/governance-fitness.mjs
```

### Phase 7. Documentation And Completion Evidence

Intent:

- Keep current docs aligned with accepted package contract.

Work:

1. Update current plan/runbook docs that read as active guidance.
2. Mark historical plans as historical instead of rewriting all past evidence.
3. Update module READMEs when package names or public surfaces change.
4. Record selected role finding packets and the fan-in report.
5. Record validation commands, environment warnings, and completion criteria
   mapping.

Risk:

- Rewriting generated evidence or old run logs can create unnecessary churn.

Stop if:

- A document is clearly historical evidence and not active guidance.

Validation:

```sh
npx prettier --check --ignore-unknown <changed-files>
npm run fitness
test -f docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md
test -f docs/plan/project-structure/package-manifest-contract/09-package-manifest-fan-in-report.md
test -f docs/plan/project-structure/package-manifest-contract/10-package-manifest-validation-report.md
```

## Slice Rules

- Keep inventory and decision documents separate from manifest edits when the
  decision is not yet accepted.
- Keep package rename, dependency move, and export removal as separate slices
  when possible.
- Update lockfile in the same slice as manifest changes.
- Refresh local `node_modules` symlinks only when validation requires package
  resolution.
- Do not add deprecated package aliases as a shortcut.
- Do not move public API route names as part of package manifest cleanup.
- Do not edit generated artifacts unless they are the owning source of truth.

## Stop Conditions

Stop and write a model-change proposal if:

- a public package export must be removed before consumers migrate;
- a runtime API route name must change;
- a package role is unclear between app, service, feature, and tool;
- dependency ownership spans multiple bounded contexts without an explicit
  shared owner;
- a fitness rule must scan historical artifacts as hard failures to pass;
- root scripts need to preserve a compatibility alias for external users.

## Validation Commands

Focused validation:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness:package-export-surface
npm run fitness:public-import-audit
node governance/module-boundaries/package-naming-fitness.mjs
node governance/governance-fitness.mjs
npm run deploy:validate-target
npm run ci:validate-woodpecker
npm run typecheck
npm ls --workspaces --depth=0
```

Full validation:

```sh
npm run fitness
npx prettier --check --ignore-unknown <changed-files>
```

Lockfile and local workspace resolution after manifest edits:

```sh
npm install --package-lock-only --ignore-scripts
npm install --ignore-scripts
```

Environment note:

- The repository declares `node: 22.x` and `npm: 10.x`. Running install commands
  with newer local Node/npm may emit `EBADENGINE` warnings even when the manifest
  and lockfile update succeeds. Treat this as an environment warning unless the
  command exits non-zero.

## Source Control And Delivery

- Base branch: current project-structure reorg branch unless a future slice
  explicitly starts from `origin/main`.
- Source-control mode: continue current branch/worktree.
- Worktree policy: use a dedicated worktree for long-running or parallel
  implementation slices.
- Commit policy: split by reviewable meaning:
  - manifest contract and governance;
  - package rename or dependency placement;
  - docs and validation evidence.
- PR evidence: plan reference, changed package manifests, lockfile update,
  governance changes, validation command output, compatibility status, residual
  risk.

## Governance And Fitness Rules

Accepted rules to encode or preserve:

- Root workspace list must match lockfile root workspace list.
- Root top-level manifest fields must follow the accepted repository contract
  order.
- Root scripts must start with repository-level core commands before exposing
  specialized audit, CI/CD, runtime, and tool aliases.
- Every workspace package must have a lockfile package entry and workspace link.
- Public workspace packages must declare `exports`.
- Packages with `main` must declare `types`.
- Runtime-only app packages must be private.
- `@collab/config` must remain private config-only with config exports only.
- `@collab/app-admin` and `@collab/app-board` must remain private runtime apps
  with `.` and `./composition` surfaces.
- Root runtime aliases must use current package vocabulary.
- Makefile must not reference missing root npm scripts.
- Deprecated package names must not appear in active package manifests.
- Public imports must use approved package exports rather than internal
  `domain`, `application`, or `adapters` subpaths.

Candidate rules to add after report-only evidence:

- Role-specific script name set for runtime apps, services, web apps, tools, and
  e2e.
- Dependency ownership audit comparing source imports against package manifest
  dependencies.
- Generated manifest exclusion check for governance inventory.
- Role finding packet presence check for role-based plan completion.
- Finding packet provenance check for `orca_orchestration`, `codex_subagent`,
  and `local_coordinator_only` execution modes.

## Completion Criteria

The loop is complete when:

- `01-shared-manifest-inventory.md` classifies every non-generated package
  manifest by role and explicitly excludes generated manifests;
- every selected reviewer role has a finding packet, or
  `09-package-manifest-fan-in-report.md` records it as
  `declared_not_executed` with reason, owner, and next slice;
- every `completed` role in the fan-in execution matrix has
  `execution_provenance` with execution mode, executor, task or agent ref,
  files written, and provenance check;
- `09-package-manifest-fan-in-report.md` synthesizes accepted, rejected,
  deferred, and unresolved findings across all selected roles;
- subagent or Orca worker output is materialized into the required evidence
  artifact before it is used as completion evidence;
- root `package.json` expresses repository operation structure clearly;
- package manifests match their role contracts;
- package names, root aliases, boundary map, lockfile, TypeScript/Vite
  resolution, deploy targets, Dapr profiles, and active docs agree;
- old compatibility package names do not appear in active package surfaces, with
  `plugin-settings` runtime/API contract hits explicitly classified outside
  package alias cleanup;
- `10-package-manifest-validation-report.md` maps focused and full validation
  commands to the completion criteria above;
- `10-package-manifest-validation-report.md` records Orca task/dispatch
  verification for `orca_orchestration`, Codex agent id and completion summary
  for `codex_subagent`, or coordinator execution notes for
  `local_coordinator_only`;
- focused and full validation commands pass, or any residual failure is recorded
  as an explicit stop condition with owner and next slice.

The completed slice records in this document are useful evidence, but they do
not satisfy these completion criteria unless the required inventory, finding
packet, fan-in, and validation artifacts are present.
