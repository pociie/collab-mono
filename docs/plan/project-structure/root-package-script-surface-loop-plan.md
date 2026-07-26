# Root Package And Script Surface Loop Plan

## Purpose

이 계획은 현재 운영되는 프로젝트 구조에 맞춰 루트
[`package.json`](../../../package.json), [`Makefile`](../../../Makefile),
CI/CD 명령 별칭, 패키지별 manifest, 관련 문서의 책임을 다시 응집시키는
반복 작업 루프를 정의한다.

목표는 다음 세 가지다.

1. 루트 `package.json`은 저장소 전체에서 자주 쓰는 안정적인 공개 진입점만
   제공한다.
2. CI/CD, 배포, 로컬 런타임, governance 구현 세부사항은 각 소유 디렉터리와
   패키지 내부로 이동한다.
3. 이전 작업 문맥, 호환 계층, 임시 cutover 문서, 오래된 패키지 이름에 묶인
   스크립트와 문서 참조를 제거한다.

이 계획은 기능 변경을 목표로 하지 않는다. 명령 표면과 책임 배치를 정리하되,
현재 통과하는 빌드, 타입체크, governance fitness, Woodpecker 검증, deploy/env
검증 동작을 보존한다.

## Source Documents And Evidence

- [`config-cicd-responsibility-consolidation-plan.md`](./config-cicd-responsibility-consolidation-plan.md)
- [`root-scripts-cleanup-plan.md`](./root-scripts-cleanup-plan.md)
- [`package.json`](../../../package.json)
- [`Makefile`](../../../Makefile)
- [`config/cicd/`](../../../config/cicd/)
- [`config/deploy/`](../../../config/deploy/)
- [`config/project-structure/`](../../../config/project-structure/)
- [`governance/module-boundaries/package-manifest-fitness.mjs`](../../../governance/module-boundaries/package-manifest-fitness.mjs)
- [`artifacts/loop-architecture/core/loop-execution-guardrails.md`](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [`artifacts/loop-architecture/core/pre-route-workflow-resolution.md`](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [`artifacts/loop-architecture/core/agent-composition-governance.md`](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [`artifacts/loop-architecture/core/branch-operation-governance.md`](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [`artifacts/loop-architecture/skill/loop-plan-generation/references/pre-route-workflow-plan-section.md`](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/pre-route-workflow-plan-section.md)

## Current Baseline

이 계획은 다음 정리 이후의 상태를 기준으로 한다.

- 루트 workspace 목록은 현재 운영 패키지를 포함하도록 확장되었다.
- 루트 런타임 의존성은 패키지 소유 manifest로 내려갔다.
- runtime-only app 패키지는 publish surface가 되지 않도록 `private: true`가
  적용되었다.
- `@collab/app-report`, `@collab/app-provenance` 기반의 오래된 루트 별칭은
  `@collab/service-reporting`, `@collab/service-provenance`로 교체되었다.
- `config/ci/**`의 committed 구현 파일은 `config/cicd/**`로 통합되었다.
- `fitness:package-manifest`가 추가되어 workspace, dependency, publish
  boundary를 검증한다.

아직 남은 압력은 루트 command surface에 있다. `package.json`은 저장소 전체
기본 명령뿐 아니라 CI/CD 구현 스크립트, Woodpecker 운영 명령, smoke profile
별칭, Vercel env 조작, deploy 검증, governance toolchain 설치 명령까지 직접
노출한다. `Makefile`은 이 npm alias들을 다시 거의 1:1로 감싼다. 이 상태에서는
명령을 찾기는 쉽지만, 루트가 소유하지 않아야 할 작업 문맥과 구현 세부사항까지
루트 계약처럼 보인다.

## Execution Record

2026-07-19 execution:

- Root `ci:*` scripts were reduced from broad profile/report/cleanup variants to
  durable CI/CD contracts and representative operator entrypoints.
- `.woodpecker/runtime-component-readiness.yml` now calls
  `config/cicd/scripts/**` directly for profile-specific readiness report paths.
- `Makefile` no longer mirrors the full CI/CD npm script catalog; it keeps local
  ergonomic targets for validation, representative smoke checks, Woodpecker
  local operation, and Vercel env audit.
- `governance/module-boundaries/root-script-surface-fitness.mjs` was added and
  connected through `governance/governance-fitness.mjs` and
  `fitness:script-surface`.
- Active CI/CD docs now describe the root/config command ownership split.
- Historical CI/CD and governance plans with removed aliases or `config/ci/**`
  examples were marked as historical evidence instead of rewritten as current
  runbooks.

## Module Role

루트 `package.json`은 저장소 운영자가 기억해야 하는 공통 명령 계약을 소유한다.

루트가 소유하는 것은 다음뿐이다.

- 저장소 전체 build, test, typecheck, lint, format
- 저장소 전체 fitness 실행과 대표적인 governance 진입점
- 현재 운영 서비스의 dev/build/serve/start 진입점
- CI/CD에서 외부 파이프라인이 호출하는 안정적인 npm contract
- workspace 목록, package manager, engines, shared dev dependency

## Non-Responsibilities

루트 `package.json`과 `Makefile`은 다음을 소유하지 않는다.

- `config/cicd/scripts/**` 내부 구현 파일의 모든 실행 조합
- profile별 report path, local smoke report 파일명, provider 세부 플래그
- 이전 GitHub Actions cutover, 마이그레이션 감사, 특정 복구 작업 문맥
- 패키지 내부 개발/CLI/smoke 명령의 구현 세부사항
- 배포 target 파일의 내부 구조
- secret sync, tunnel, provider audit의 일회성 운영 절차 전체
- 호환 wrapper 또는 오래된 alias 보존 계층

## Current Pressure

현재 정리해야 할 문제는 증상이 여러 위치에서 나타난다.

- 루트 `package.json`에 `ci:audit-*`, `ci:cleanup-*`, `ci:*:report`,
  `ci:*:validate-report`, `ci:woodpecker:*`, `vercel:env:*` 등이 넓게 노출되어
  있다.
- `Makefile`은 npm script를 다시 감싸는 target이 많아, 명령 변경 시 두 파일을
  함께 갱신해야 한다.
- 일부 문서는 `config/ci/**`와 제거된 cutover 계열 명령을 여전히 설명한다.
- `dev:plugin-catalog`, `serve:plugin-catalog`, `start:plugin-catalog`처럼 현재
  패키지 이름과 일치하는 운영 alias만 남기고, 이전 설정 중심 명칭은 실행
  표면에서 제거해야 한다.
- CI/CD profile 실행은 profile data와 runner script가 있는데도 루트 alias가
  profile별 조합을 반복한다.
- command surface를 검증하는 fitness가 아직 없다. `package-manifest-fitness`는
  패키지 manifest 책임을 다루지만, 루트 script taxonomy와 Makefile mirroring은
  별도 규칙으로 표현되어야 한다.

## Target State

루트 명령 표면은 네 계층으로 정리한다.

| Layer             | Owner                                           | Public shape                                                   |
| ----------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| Repository core   | root `package.json`                             | `build`, `typecheck`, `test`, `lint`, `format`, `fitness`      |
| Governance        | `governance/**` and root representative aliases | `fitness:*` for stable rule families only                      |
| Runtime operation | packages and root service aliases               | `dev:*`, `build:*`, `serve:*`, `start:*` for current services  |
| CI/CD operation   | `config/cicd/**`, `config/deploy/**`            | small stable aliases plus script-level direct commands in docs |

CI/CD 세부 실행은 profile 기반 명령으로 수렴시킨다. 예를 들어 root에 profile마다
`audit`, `report`, `validate-report`, `cleanup`, `cleanup:apply`를 모두 두는 대신
다음 기준 중 하나로 축소한다.

- 외부 CI가 직접 호출하는 명령은 root에 유지한다.
- 운영자가 자주 쓰는 대표 명령은 root에 유지한다.
- 조합이 많은 명령은 `node config/cicd/scripts/... --profile <name>` 직접 호출이나
  `config/cicd/README.md`의 profile table로 이동한다.
- 호환 목적의 alias는 만들지 않는다.

## Contract Placement And Ownership

| Contract                    | Owner                    | Rule                                                                           |
| --------------------------- | ------------------------ | ------------------------------------------------------------------------------ |
| Root npm scripts            | root `package.json`      | Durable repository and operator entrypoints only                               |
| Package scripts             | package `package.json`   | Package-local build/dev/start/test/smoke details                               |
| CI/CD script implementation | `config/cicd/scripts/**` | Woodpecker, local smoke, reports, remote cache, Vercel env implementation      |
| Deploy target validation    | `config/deploy/**`       | Deploy target schema, local runtime deploy, deploy reports                     |
| Make targets                | `Makefile`               | Local ergonomic shortcuts, not a full npm script mirror                        |
| Governance checks           | `governance/**`          | Fitness scripts and structural policy                                          |
| Historical plans            | `docs/plan/**`           | Planning evidence; stale command examples must be marked historical or updated |

## Refactor Rules

- 작업은 behavior-preserving slice로 진행한다.
- 루트에 새 compatibility alias를 추가하지 않는다.
- alias 제거 전에는 `.woodpecker`, `Makefile`, `docs`, `config`, package scripts에서
  호출자를 검색한다.
- CI/CD provider state, secret handling, tunnel lifecycle은 기능 변경 없이 명령
  표면만 정리한다.
- 패키지 이름 변경은 command taxonomy 정리와 분리한다. 단, 이미 stale한 이름의
  alias나 문서 참조는 같은 slice에서 정리할 수 있다.
- `Makefile`은 npm script를 모두 노출하는 catalog가 아니라 로컬 운영 편의 계층으로
  유지한다.
- 문서에서 과거 계획 자체를 삭제하지 않는다. 완료된 계획이 현재 명령처럼 읽히는
  부분만 "historical" 또는 현재 경로로 갱신한다.

## Agent Workflow Architecture

### Phase Candidate Extraction

| Phase                    | Source evidence                                                          | Evidence signal                                       | Boundary                                        | Output contract                              |
| ------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------- | -------------------------------------------- |
| Command inventory        | root `package.json`, `Makefile`, `.woodpecker`, docs                     | Same command appears across multiple owners           | Read-only repository command surface            | Command classification matrix                |
| CI/CD surface decision   | `config/cicd/**`, Woodpecker workflow refs, root `ci:*` scripts          | Many independent profile and provider commands        | CI/CD public contract vs implementation details | Keep/remove/move proposal                    |
| Runtime surface decision | package manifests, root `dev:*`, `build:*`, `serve:*`, `start:*` scripts | Service aliases represent current project topology    | Runtime operator convenience                    | Runtime alias contract                       |
| Makefile decision        | `Makefile`, root scripts                                                 | 1:1 mirroring creates update burden                   | Local shell convenience                         | Reduced target map                           |
| Governance hardening     | `package-manifest-fitness`, root scripts                                 | No rule checks command taxonomy                       | Structural fitness                              | Script surface fitness proposal              |
| Documentation cleanup    | `docs/plan/**`, `config/**/README.md`                                    | Historical commands still look current                | Runbook and planning evidence                   | Current-vs-historical doc patch set          |
| Fan-in validation        | all changed files                                                        | Independent findings must become one command contract | Integration                                     | Final command contract and validation report |

### Pattern Selection

| Phase             | Primary pattern  | Nested pattern        | Selection reason                                                                                        |
| ----------------- | ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------- |
| Inventory         | `pipeline`       | `generator_validator` | Inventory must run before removal decisions, then be checked against callers.                           |
| Surface decisions | `fan_out_fan_in` | `expert_pool`         | CI/CD, runtime, Makefile, docs, governance can be reviewed independently from the same evidence packet. |
| Implementation    | `pipeline`       | `generator_validator` | Accepted decisions should be applied in small ordered slices and validated after each slice.            |
| Final synthesis   | `fan_out_fan_in` | `generator_validator` | Role findings are merged into one contract, then command and search validations prove the result.       |

### Role And Communication Policy

| Role                        | Responsibility                                                                  | Communication method          | Expected output                                                 |
| --------------------------- | ------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| Loop Coordinator            | Maintain shared evidence packet, assign slices, own fan-in synthesis            | `parallel_report_aggregation` | Accepted command contract, unresolved issues, validation ladder |
| Script Surface Cartographer | Inventory root scripts, package scripts, Makefile targets, workflow/doc callers | `finding_packet`              | `keep`, `move`, `delete`, `rename`, `historical` classification |
| CI/CD Owner Agent           | Decide which `ci:*`, `vercel:*`, `deploy:*` aliases remain public               | `finding_packet`              | CI/CD command taxonomy and root alias reduction list            |
| Runtime Operator Agent      | Review `dev:*`, `build:*`, `serve:*`, `start:*` against current packages        | `finding_packet`              | Runtime alias contract and stale package-name cleanup list      |
| Makefile Owner Agent        | Reduce Makefile to local ergonomic targets                                      | `finding_packet`              | Target keep/delete/rename map                                   |
| Governance Fitness Agent    | Add or extend checks for root script taxonomy and Makefile mirroring            | `finding_packet`              | Report-only or strict fitness proposal with command examples    |
| Documentation Agent         | Update current runbooks and mark stale plans as historical where needed         | `finding_packet`              | Documentation patch list and stale reference report             |
| Validation Coordinator      | Run validation ladder and reconcile failures                                    | `fan_in_report`               | Passing commands, known limitations, residual risk              |

### Parallelization And Fan-In

- Fan-out work:
  CI/CD surface, runtime surface, Makefile surface, documentation references, and
  governance fitness can run in parallel after the shared inventory is prepared.
- Shared evidence packet:
  root scripts list, Makefile target list, direct caller scan, known completed
  baseline, non-responsibility list, validation command list.
- Fan-in owner:
  Loop Coordinator.
- Aggregation rule:
  A command can be removed only when the Cartographer reports no active caller
  or every active caller is updated in the same slice.
- Disagreement policy:
  If one role wants to delete an alias and another role finds it is an external
  CI or operator contract, keep the alias for the current slice and record the
  removal as a later explicit decision.
- Stop condition:
  Stop if the fan-out reports cannot distinguish public command contract from
  implementation convenience.

### Improvement Targets

| Dimension            | Baseline problem                                                          | Workflow improvement                                                        | Measurement                                              |
| -------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------- |
| Root-cause discovery | Script sprawl appears as many aliases but the owner is unclear            | Role-specific review maps each command to an owner and reason               | Every removed/kept alias has owner and caller evidence   |
| Speed                | CI/CD, Makefile, docs, and runtime references would be inspected serially | Fan-out lets independent surfaces be audited in parallel                    | Inventory and role reports can be produced independently |
| Quality              | Deleting aliases can silently break workflows or runbooks                 | Fan-in requires caller scan and validation before removal                   | Search checks and command smoke tests pass               |
| Governance safety    | Command taxonomy is not enforced                                          | Fitness proposal makes drift visible before it becomes another cleanup loop | `fitness:script-surface` or equivalent report exists     |

### Hook, Skill, And Tool Binding

| Phase           | Hooks                                                    | Skills                        | Tool grants                        | Validation refs                |
| --------------- | -------------------------------------------------------- | ----------------------------- | ---------------------------------- | ------------------------------ |
| Plan generation | pre-route workflow resolution, loop execution guardrails | loop-plan-generation          | read-only plus docs write          | Prettier markdown check        |
| Inventory       | evidence-first guardrail, fan-in gate                    | loop-operation                | read-only                          | `rg`, package script inventory |
| Implementation  | one-slice guardrail, branch operation governance         | loop-operation                | file edit, local command execution | focused command checks         |
| Governance      | report-only-first where a new rule is introduced         | governance fitness management | file edit, local command execution | governance fitness scripts     |
| Delivery        | branch operation contract                                | branch operation governance   | git read/write only when requested | PR evidence checklist          |

### Report-Only Policy

- Report-only findings:
  new command taxonomy findings, broad Makefile reduction ideas, and historical
  doc cleanup candidates remain report-only until caller evidence is collected.
- Hard gates:
  existing build/typecheck/test/fitness and commands directly invoked by
  Woodpecker remain hard gates.
- Lifecycle hardening required before:
  a new `fitness:script-surface` blocks the full `fitness` command. Add it first
  as focused validation, then promote after one successful cleanup slice.

### Agent Architecture Stop Conditions

- Stop if ownership remains ambiguous for a root script that an external system
  may call.
- Stop if fan-out work lacks a fan-in synthesis report.
- Stop if validation cannot map a failure to the alias removal, caller update, or
  package manifest change that caused it.
- Stop if a proposed role only renames a generic worker without a distinct output
  contract.
- Stop if a tool grant or workflow decision would widen repository policy beyond
  this plan.

## Phase Plan

### Phase 0. Shared Inventory

Intent:

- Build a current command evidence packet before editing.

Work:

1. Export root script names and commands from `package.json`.
2. Export Makefile targets and their mapped npm commands.
3. Search active callers in `.woodpecker`, `Makefile`, `config`, `docs`, package
   manifests, and scripts.
4. Classify docs as current runbook, historical plan, or stale task context.

Stop if:

- A command is referenced by generated or external provider configuration that
  cannot be safely updated in the repo.

Validation:

```sh
node -e "const p=require('./package.json'); for (const k of Object.keys(p.scripts||{})) console.log(k)"
rg -n "npm run (ci:|vercel:env|deploy:)|config/ci|config/cicd" package.json Makefile .woodpecker config docs -g '!node_modules'
```

Exit criteria:

- A command classification matrix exists in the working notes or implementation
  summary.

### Phase 1. Root Command Taxonomy Decision

Intent:

- Decide what the root command contract should expose.

Work:

1. Keep repository core commands: `build`, `typecheck`, `test`, `lint`,
   `lint:fix`, `format`, `format:check`, `fitness`.
2. Keep stable package operation aliases only for current packages and services.
3. Reduce CI/CD aliases to external CI contracts and high-value operator
   commands.
4. Move low-level profile/report/cleanup variants to direct script usage in
   `config/cicd/README.md`.
5. Keep package operation aliases aligned to current package names, such as
   `plugin-catalog`, instead of keeping compatibility aliases.

Stop if:

- Removing an alias would require changing public CI behavior or deployment
  workflow semantics.

Validation:

```sh
npm run fitness:package-manifest
npm run ci:validate-woodpecker
npm run deploy:validate-target
npm run vercel:env:validate
```

Exit criteria:

- Every root script has an owner category and no root script exists only as a
  compatibility wrapper.

### Phase 2. Parallel Surface Cleanup

Intent:

- Apply independent cleanup slices without losing ownership evidence.

Work:

1. CI/CD Owner Agent removes or demotes redundant `ci:*` aliases and updates
   Woodpecker/docs callers.
2. Runtime Operator Agent verifies `dev:*`, `build:*`, `serve:*`, `start:*`
   aliases against current workspace package names.
3. Makefile Owner Agent removes low-value npm mirrors and keeps local ergonomic
   targets.
4. Documentation Agent updates current docs and marks old task-context docs as
   historical instead of letting stale commands read as current guidance.
5. Governance Fitness Agent adds a script surface check, initially focused and
   optionally report-only.

Stop if:

- Two agents propose conflicting ownership for the same command.
- A stale command appears in an active workflow file and cannot be replaced with
  an existing command.

Validation:

```sh
rg -n "config/ci|ci:cutover|ci:audit-github-actions-migration|ci:woodpecker:sync-turbo-secrets|start:tracker|build:tracker|dev:tracker|@collab/app-report|@collab/app-provenance" package.json Makefile .woodpecker config docs -g '!node_modules'
make -n ci-validate
make -n build
```

Exit criteria:

- No active command points to removed paths or removed package names.

### Phase 3. Governance Fitness Hardening

Intent:

- Prevent command responsibility drift from returning.

Work:

1. Add `governance/module-boundaries/root-script-surface-fitness.mjs` or extend an
   existing module-boundary fitness script if that better fits local patterns.
2. Check that root scripts do not point to removed `config/ci/**` implementation
   paths.
3. Check that root scripts do not define known stale alias names.
4. Check that Makefile does not mirror every CI/CD implementation command.
5. Add `fitness:script-surface` only after the check has focused, actionable
   output.
6. Add the check to aggregate `fitness` after it passes in focused mode.

Stop if:

- The rule would encode temporary cleanup state instead of stable ownership
  policy.

Validation:

```sh
npm run fitness:script-surface
npm run fitness:package-manifest
node governance/governance-fitness.mjs
```

Exit criteria:

- Command taxonomy drift has an automated check or a documented reason why it
  remains report-only.

### Phase 4. Documentation And Runbook Convergence

Intent:

- Make current docs match the command contract while preserving historical plans
  as evidence.

Work:

1. Update `config/cicd/README.md` with public aliases and direct implementation
   command examples.
2. Update deploy/env docs so `config/deploy/**` and `config/cicd/**` ownership is
   clear.
3. Update project-structure plans that present old commands as current work.
4. For large historical CI/CD plans, add a short status note instead of rewriting
   all historical content.

Stop if:

- A doc describes an unfinished migration whose outcome is no longer true and
  requires a separate model-change decision.

Validation:

```sh
rg -n "config/ci|ci:cutover|ci:audit-github-actions-migration|ci:woodpecker:sync-turbo-secrets" docs config -g '!node_modules'
npx prettier --check docs/plan/project-structure/root-package-script-surface-loop-plan.md
```

Exit criteria:

- Current docs no longer direct operators to removed paths or aliases.

### Phase 5. Fan-In Validation And Delivery

Intent:

- Prove the consolidated command surface still supports current project
  operation.

Work:

1. Merge agent findings into a single command contract summary.
2. Run validation ladder from focused checks to broader checks.
3. Record removed aliases, moved documentation, unresolved commands, and
   residual risk.
4. Keep commits split by reviewable meaning if source control delivery is
   requested.

Validation:

```sh
npm run fitness:package-manifest
npm run fitness:workspace-boundary
npm run fitness:package-export-surface
npm run fitness:config-script-ownership
npm run ci:validate-woodpecker
npm run deploy:validate-target
npm run vercel:env:validate
npm run typecheck
node governance/governance-fitness.mjs
npm ls --workspaces --depth=0
```

Exit criteria:

- The root command surface, Makefile, CI/CD docs, and governance checks agree on
  ownership.

## Slice Rules

- Slice 1: inventory only, no edits.
- Slice 2: root `package.json` and caller updates only.
- Slice 3: Makefile cleanup only.
- Slice 4: governance check only.
- Slice 5: docs/runbook cleanup only.
- Slice 6: fan-in validation and residual-risk report.

Avoid combining command deletion, script implementation changes, and doc rewrite
in the same slice unless the caller evidence proves they are one atomic change.

## Stop Conditions

Stop and write a model-change note when:

- an alias must remain for external compatibility but no owner can be identified;
- a CI/CD script mixes deploy ownership and CI report ownership in one
  implementation file;
- package-local behavior cannot be invoked without a root alias;
- a stale doc appears to be the only source for an active operational procedure;
- validation fails in a way that suggests behavior changed rather than command
  placement changed.

## Validation Commands

Focused checks:

```sh
npm run fitness:package-manifest
npm run fitness:config-script-ownership
npm run ci:validate-woodpecker
npm run deploy:validate-target
npm run vercel:env:validate
npm ls --workspaces --depth=0
```

Broader checks:

```sh
npm run fitness:workspace-boundary
npm run fitness:package-export-surface
npm run typecheck
node governance/governance-fitness.mjs
```

Search checks:

```sh
rg -n "config/ci|ci:cutover|ci:audit-github-actions-migration|ci:woodpecker:sync-turbo-secrets" package.json Makefile .woodpecker config docs -g '!node_modules'
rg -n "start:tracker|build:tracker|dev:tracker|@collab/app-report|@collab/app-provenance" package.json Makefile .woodpecker config docs -g '!node_modules'
```

Makefile dry-run checks:

```sh
make -n build
make -n serve-backend
make -n ci-validate
make -n deploy-validate-target
```

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `infra/root-package-script-surface`
- Source-control mode: `continue_current_branch` when continuing this current
  reorg branch; otherwise `new_worktree_from_remote_base`
- Worktree policy: use a dedicated worktree for parallel or long-running cleanup
  if the current checkout has unrelated changes
- Branch scope: one bounded script-surface consolidation slice
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval
- Commit policy: split by root package, Makefile, governance, docs, and
  validation boundaries
- Required checks: Woodpecker PR checks, loop validation, package manifest
  fitness, script surface fitness when added
- PR evidence: this plan, command classification, removed aliases, updated
  callers, validation commands, compatibility status, residual risk

## Governance And Fitness Rules

- Root scripts must be stable public contracts, not an exhaustive list of
  implementation scripts.
- `config/cicd/**` owns CI/CD implementation and profile handling.
- `config/deploy/**` owns deploy target validation and local deploy execution.
- Package-local scripts belong in package manifests unless they are common
  repository entrypoints.
- Makefile must not become a duplicate npm script registry.
- No root command may point to `config/ci/**`.
- No root command may preserve deleted task-context aliases solely for
  compatibility.
- Stale docs must be explicitly historical or updated to current paths.

## Completion Criteria

The loop is complete when:

- every root script has a current owner category;
- removed aliases have caller-search evidence;
- Makefile exposes only local ergonomic targets;
- current CI/CD and deploy docs reference `config/cicd/**` and
  `config/deploy/**`;
- stale task-context commands are removed from active docs or marked historical;
- package manifest and command surface fitness pass;
- Woodpecker, deploy target, Vercel env, typecheck, and governance validations
  pass or have documented limitations.
