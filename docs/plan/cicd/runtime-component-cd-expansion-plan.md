# Runtime Component CD Expansion Plan

Status: historical CD expansion evidence. Current command ownership is defined
by `docs/plan/project-structure/root-package-script-surface-loop-plan.md`: root
npm scripts expose only durable CI/CD entrypoints, while profile-specific report
paths, cleanup variants, deploy report validation, and removed `config/ci/**`
paths are historical examples unless repeated by current `config/cicd/**` or
`config/deploy/**` documentation.

## Purpose

이 문서는 MacBook 로컬 CD가 현재 `web-only` 서비스만 안정적으로 재시작하는
상태에서, 실제 런타임 컴포넌트로 분류되는 `apps/components/`, `tools/`,
`plugins/` 범위를 단계적으로 CD 관리 대상으로 확장하기 위한 계획이다.

목표는 다음과 같다.

- `main` 병합 이후 Woodpecker CD가 로컬 MacBook에서 필요한 런타임 서비스를
  stop-then-restart 정책으로 재기동한다.
- `apps/components/`의 HTTP/gRPC 서비스와 `tools/`의 Vite UI 도구를 명시적인
  deploy target/profile로 관리한다.
- `plugins/`는 현재 별도 장기 실행 프로세스가 아니라 RSC/렌더링 파이프라인에
  붙는 manifest 기반 확장이므로, CD에서는 "서비스 실행"이 아닌 "런타임 등록
  검증" 대상으로 우선 분류한다.
- 향후 MCP sidecar, plugin worker, socket bridge처럼 플러그인이 실제 프로세스를
  소유하게 될 경우를 위한 승격 기준을 미리 둔다.
- `loop-architecture`의 pre-route workflow resolution, branch operation,
  bounded slice 원칙을 따라 병렬 작업과 fan-in 검증이 가능하도록 한다.

## Source References

- [Pre-Route Workflow Resolution](../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [Loop Plan Document Template](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)
- [MacBook local deploy target](../../../config/deploy/targets/macbook-local.json)
- [Main local smoke workflow](../../../.woodpecker/main-local-smoke.yml)
- [CI category workflow](../../../.woodpecker/ci.yml)
- [Runtime service CD recovery plan](./macbook-runtime-service-cd-recovery-plan.md)
- [Plugins runtime contract overview](../../../plugins/README.md)

## Current Evidence

현재 `config/deploy/targets/macbook-local.json`에는 다음 서비스가 등록되어 있다.

| Service                  | Package                               |           Port | Health                  | Profile                                                              |
| ------------------------ | ------------------------------------- | -------------: | ----------------------- | -------------------------------------------------------------------- |
| `web`                    | `@collab/app-web`                     |         `5173` | `GET /`                 | `web-only`, `runtime-full`                                           |
| `workspace`              | `@collab/app-board`                   |         `3002` | `GET /workspace/health` | `backend-lite`, `components-lite`, `components-full`, `runtime-full` |
| `team`                   | `@collab/app-admin`                   |         `3003` | `GET /team/health`      | `backend-lite`, `components-lite`, `components-full`, `runtime-full` |
| `report`                 | `@collab/app-report`                  | `3004`, `5001` | `GET /report/health`    | `components-lite`, `components-full`, `runtime-full`                 |
| `provenance`             | `@collab/app-provenance`              |         `5002` | gRPC channel ready      | `components-grpc`, `components-full`, `runtime-full`                 |
| `plugin-catalog`         | `@collab/app-plugin-catalog`          |         `5010` | gRPC channel ready      | `components-grpc`, `components-full`, `runtime-full`                 |
| `agent-runtime-observer` | `@collab/tool-agent-runtime-observer` |         `5176` | `GET /`                 | `tools-ui`, `runtime-full`                                           |
| `design-editor`          | `@collab/tool-design-editor`          |         `5180` | `GET /`                 | `tools-ui`, `runtime-full`                                           |
| `chat`                   | `@collab/app-chat-gateway`            |         `3301` | `GET /health`           | `runtime-full`, `dapr-chat`                                          |

현재 `.woodpecker/main-local-smoke.yml`은 `main` push에서 `runtime-full` 프로필을
실행한다.

```text
main push
  -> npm ci
  -> run-main-local-smoke --profile runtime-full
  -> validate-main-local-smoke-report --profile runtime-full --strict
```

최근 확인된 로컬 CD 관리 상태는 `runtime-full` 기준 9개 서비스다. `chat`은
통합 CD에서 `GET /health`로 기동과 기본 health를 검증하고, 외부 모델/Dapr
의존성이 있는 대화 게이트웨이 smoke는 `dapr-chat` 프로필로 분리한다.

## Runtime Inventory

### apps/components

| Component                        | Package                      | Runtime kind                    | Current status | CD decision                                                     |
| -------------------------------- | ---------------------------- | ------------------------------- | -------------- | --------------------------------------------------------------- |
| `apps/components/board`          | `@collab/app-board`          | HTTP + RSC build                | target 등록됨  | `backend-lite` 유지                                             |
| `apps/components/admin`          | `@collab/app-admin`          | HTTP + RSC build                | target 등록됨  | `backend-lite` 유지                                             |
| `apps/components/chat-gateway`   | `@collab/app-chat-gateway`   | HTTP/WebSocket + optional Dapr  | target 등록됨  | `runtime-full` health 포함, Dapr/model smoke는 `dapr-chat` 유지 |
| `apps/components/report`         | `@collab/app-report`         | HTTP `3004` + gRPC `5001` + RSC | target 등록됨  | `components-lite`, `components-full`, `runtime-full` 포함       |
| `apps/components/provenance`     | `@collab/app-provenance`     | gRPC `5002`                     | target 등록됨  | `components-grpc`, `components-full`, `runtime-full` 포함       |
| `apps/components/plugin-catalog` | `@collab/app-plugin-catalog` | gRPC `5010`                     | target 등록됨  | `components-grpc`, `components-full`, `runtime-full` 포함       |
| `apps/components/display-system` | `@collab/app-display-system` | library/runtime styling module  | 서비스 아님    | build/typecheck 대상                                            |
| `apps/components/design-preview` | `@collab/app-design-preview` | library/protocol module         | 서비스 아님    | build/typecheck 대상                                            |
| `apps/components/tool-runtime`   | `@collab/app-tool-runtime`   | library/runtime registry module | 서비스 아님    | build/typecheck 대상                                            |
| `apps/components/design-tooling` | `@collab/app-design-tooling` | library/tool registry module    | 서비스 아님    | build/typecheck 대상                                            |

`report`는 HTTP health endpoint가 있으므로 `components-lite`에 포함한다.
`provenance`와 `plugin-catalog`는 gRPC-only 서비스라서
`config/ci/scripts/wait-on-grpc.mjs`의 gRPC channel readiness로 검증한다.
서비스 본문에는 HTTP health adapter를 추가하지 않고, deploy target의
`healthProtocol: "grpc"` 계약으로 구분한다.

### tools

| Tool                           | Package                               | Runtime kind                         |   Port | CD decision                     |
| ------------------------------ | ------------------------------------- | ------------------------------------ | -----: | ------------------------------- |
| `tools/agent-runtime-observer` | `@collab/tool-agent-runtime-observer` | Vite UI tool                         | `5176` | `tools-ui`, `runtime-full` 포함 |
| `tools/design-editor`          | `@collab/tool-design-editor`          | Vite UI tool + MCP bridge middleware | `5180` | `tools-ui`, `runtime-full` 포함 |

두 도구는 사용자가 `preset` 도구 탭에서 설치/실행하는 도구이지만, CD 관점에서는
로컬에서 장기 실행되는 UI runtime이다. 따라서 `config/deploy/targets`에
다음과 같은 원칙으로 등록한다.

- `service.kind`: `vite-tool` 또는 `http-ui`
- health check: `GET /` 200
- strict port: package script의 `--strictPort` 유지
- profile: `tools-ui`
- profile smoke:
  - 페이지 HTML 응답 확인
  - 필요 시 tool runtime registry가 설치된 도구 목록을 읽을 수 있는지 확인
  - `design-editor`는 `/api/design-editor` middleware smoke를 별도 추가 검토

### plugins

현재 `plugins/`는 별도 `package.json`이나 장기 실행 서버를 갖지 않는다.
확인된 플러그인은 다음처럼 manifest와 React renderer/transform으로 구성된다.

| Plugin                    | Role                               | Runtime process? | CD decision                |
| ------------------------- | ---------------------------------- | ---------------- | -------------------------- |
| `plugins/document-viewer` | workspace RSC block/shell renderer | 없음             | plugin registry smoke 대상 |
| `plugins/document-editor` | document editor manifest           | 없음             | manifest schema 검증 대상  |
| `plugins/report-viewer`   | report RSC renderer/transform      | 없음             | plugin registry smoke 대상 |
| `plugins/design-editor`   | report design block renderer       | 없음             | plugin registry smoke 대상 |

따라서 현재는 `plugins/`를 CD service로 실행하지 않는다. 대신 다음 검증을 CD
profile smoke 또는 CI category에 연결한다.

- manifest shape 검증
- plugin registry import 검증
- RSC endpoint에서 활성 플러그인 ID가 해석되는지 검증
- 없는 플러그인 ID가 들어왔을 때 안전하게 무시되거나 명확히 실패하는지 검증

향후 플러그인이 MCP server, worker, socket bridge, external adapter처럼 실제
프로세스를 소유하면 다음 조건을 만족할 때만 deploy target service로 승격한다.

- 고정 command와 working directory가 있다.
- port, unix socket, stdio, gRPC endpoint 중 하나의 readiness contract가 있다.
- stop-then-restart가 안전하다.
- 로그와 pid가 `.tmp/ci-local-smoke/` 아래에 남는다.
- plugin manifest가 해당 runtime dependency를 선언한다.

## Target Deployment Profiles

프로필은 한 번에 모든 서비스를 켜는 방식이 아니라, 증거가 쌓이는 순서대로
확장한다.

| Profile           | Services                                                                                                                | Purpose                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `web-only`        | `web`                                                                                                                   | rollback baseline                             |
| `backend-lite`    | `workspace`, `team`                                                                                                     | 이미 target에 있는 API 서비스                 |
| `components-lite` | `workspace`, `team`, `report`                                                                                           | HTTP health 기반 component runtime            |
| `components-grpc` | `provenance`, `plugin-catalog`                                                                                          | gRPC channel readiness 기반 component runtime |
| `dapr-chat`       | `chat`                                                                                                                  | Dapr/model-dependent chat gateway smoke       |
| `tools-ui`        | `agent-runtime-observer`, `design-editor`                                                                               | 설치된 UI 도구 runtime                        |
| `components-full` | `components-lite`, `provenance`, `plugin-catalog`                                                                       | gRPC readiness 포함                           |
| `runtime-full`    | `web`, `workspace`, `team`, `chat`, `report`, `provenance`, `plugin-catalog`, `agent-runtime-observer`, `design-editor` | main CD 통합 profile                          |

현재 구현에서는 `main-local-smoke`의 기본값을 `runtime-full`로 승격했다.
`web-only`, `components-lite`, `components-grpc`, `components-full`, `tools-ui`는
원인 분리와 rollback을 위한 보조 프로필로 유지한다.

`runtime-full`에는 두 실행 모드가 있다.

- Smoke mode: `run-main-local-smoke.mjs`가 서비스를 시작하고 health/smoke를
  검증한 뒤 항상 종료한다. PR/개발 검증과 수동 readiness 점검에 사용한다.
- Deploy mode: `deploy-local-runtime.mjs`가 이전 owned 서비스를 종료하고 새
  서비스를 시작한 뒤 health/smoke를 검증한다. 성공하면 서비스를 유지하고,
  실패할 때만 rollback cleanup을 수행한다. main branch push CD는 이 모드를
  사용한다.

## Target Contract Changes

### Deploy Target Schema

`config/deploy/targets/macbook-local.json`은 다음 속성을 표현할 수 있어야 한다.

```json
{
  "id": "design-editor",
  "package": "@collab/tool-design-editor",
  "kind": "vite-tool",
  "command": ["npm", "run", "dev", "--workspace", "@collab/tool-design-editor"],
  "port": 5180,
  "url": "http://127.0.0.1:5180",
  "healthUrl": "http://127.0.0.1:5180/",
  "expectedStatus": 200
}
```

기존 validator가 추가 속성을 허용하지 않으면 `kind`는 첫 slice에서 생략하고,
별도 slice에서 validator와 schema를 확장한다.

### Health Checker

현재 HTTP 기반 서비스는 기존 `wait-on-http.mjs` 또는 동일 기능을 재사용한다.
gRPC-only 서비스는 별도 readiness contract가 필요하다.

후보:

- `config/ci/scripts/wait-on-grpc.mjs`
- `config/ci/scripts/check-grpc-service-ready.mjs`
- 또는 서비스별 smoke command

Process가 살아 있는지만 확인하는 방식은 CD 성공 기준으로 쓰지 않는다.

### Service Ownership

CD가 관리하는 서비스는 반드시 `.tmp/ci-local-smoke/services.json`에 기록되어야
한다. 기존 unmanaged process가 같은 port를 점유하면 `conflictPolicy:
stop-then-restart`가 CI-owned process만 종료할 수 있는지 확인하고, unmanaged
process는 blocker로 보고해야 한다.

## Agent Workflow Architecture

이 계획은 단순 순차 구현보다 fan-out/fan-in 구조가 적합하다. 서비스 종류별
실행 계약이 다르고, 잘못 섞으면 CD가 통과하더라도 원인을 찾기 어려운 실패가
생긴다.

### Evidence Signal And Pattern Selection

| Evidence signal                                                   | Selected pattern      | Reason                                                             |
| ----------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------ |
| 서비스 후보가 `apps/components`, `tools`, `plugins`로 독립 분류됨 | `fan_out_fan_in`      | 각 범주를 병렬 조사하고 fan-in에서 target/profile 계약을 합성한다. |
| target schema와 health checker는 순서 의존성이 있음               | `pipeline`            | schema가 health/report validation의 입력이 된다.                   |
| gRPC-only service readiness는 구현 방식 선택이 필요함             | `expert_pool`         | HTTP adapter와 gRPC checker 중 낮은 침습도를 비교한다.             |
| deploy target 추가 후 smoke report 검증 필요                      | `generator_validator` | target 생성 후 strict report validator로 수정 여부를 판단한다.     |

### Parallel Work Lanes

| Lane                   | Owner role                  | Output contract                                             | Can run in parallel with |
| ---------------------- | --------------------------- | ----------------------------------------------------------- | ------------------------ |
| Runtime inventory lane | Service mapper              | component/tool/plugin runtime matrix                        | all lanes                |
| Target schema lane     | Deploy contract engineer    | service/profile schema diff and validator impact            | smoke lane               |
| Components lane        | Backend runtime engineer    | `components-lite` target additions and health evidence      | tools lane               |
| Tools lane             | Tool runtime engineer       | `tools-ui` target additions and health evidence             | components lane          |
| Plugins lane           | Plugin integration engineer | registry/manifest validation and non-service classification | components/tools lanes   |
| Verification lane      | CD verifier                 | smoke commands, reports, blocker list                       | after lane fan-in        |

Fan-in 기준:

- 모든 lane이 "서비스로 실행", "등록 검증만 수행", "후속 blocker" 중 하나의
  결론을 남긴다.
- deploy target 변경은 하나의 profile contract로 합성한다.
- CD 기본 profile 승격 여부는 smoke report가 두 번 이상 안정적으로 통과한 뒤
  별도 PR에서 결정한다.

### Improvement Targets

| Dimension            | Plan effect                                                                           |
| -------------------- | ------------------------------------------------------------------------------------- |
| Root-cause discovery | runtime category별 health/report evidence를 분리해 실패 원인을 좁힌다.                |
| Token use            | 각 lane이 필요한 파일만 읽고, fan-in 문서가 전체 맥락을 요약한다.                     |
| Speed                | components/tools/plugins 조사를 병렬화하고 최종 target 계약만 합성한다.               |
| Quality              | generator-validator로 target 추가 후 strict smoke report를 요구한다.                  |
| Governance safety    | `web-only` rollback baseline을 유지하면서 main CD는 검증된 `runtime-full`을 실행한다. |
| Reusability          | plugin runtime 승격 기준을 문서화해 새 플러그인에도 같은 기준을 적용한다.             |

## Phase Plan

### Phase 1. Runtime Inventory Contract

Intent:

- 현재 레포에서 실행되어야 하는 런타임 컴포넌트를 증거 기반으로 확정한다.

Work:

1. `apps/components/*/package.json`, `main.ts`, health endpoint를 조사한다.
2. `tools/*/package.json`, Vite port, middleware dependency를 조사한다.
3. `plugins/*/manifest.ts`, registry import 위치를 조사한다.
4. 서비스 실행 대상과 등록 검증 대상을 분리한다.

Stop if:

- plugin이 실제 프로세스를 갖고 있는데 manifest/command/health contract가 없는
  경우.

Validation:

```sh
find apps/components tools plugins -maxdepth 3 -name package.json -print
rg -n "health|listen|PORT|GrpcMethod|manifest" apps/components tools plugins
```

### Phase 2. Components Lite Profile

Intent:

- HTTP health로 검증 가능한 component runtime을 CD target으로 확장한다.

Work:

1. `report` service를 `config/deploy/targets/macbook-local.json`에 추가한다.
2. `components-lite` profile을 `workspace`, `team`, `report`로 정의한다.
3. `REPORT_HTTP_PORT=3004`, `REPORT_GRPC_URL=localhost:5001` 등 필요한 non-secret
   env를 `config/ci/env/develop.env`에 맞춘다.
4. unmanaged process가 3002/3003/3004를 점유할 때 blocker로 보고되는지 확인한다.

Stop if:

- `workspace` 또는 `team` health가 unmanaged process 때문에 재현 불가능하게
  실패한다.

Validation:

```sh
npm run ci:audit-backend-lite-smoke:report
node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile components-lite --report-path .tmp/ci-local-smoke/reports/components-lite-smoke.json
node config/ci/scripts/validate-main-local-smoke-report.mjs --target macbook-local --profile components-lite --report-path .tmp/ci-local-smoke/reports/components-lite-smoke.json --strict
```

### Phase 3. Tools UI Profile

Intent:

- 설치된 UI 도구가 CD-managed runtime으로 기동될 수 있게 한다.

Work:

1. `agent-runtime-observer` service를 port `5176`으로 target에 추가한다.
2. `design-editor` service를 port `5180`으로 target에 추가한다.
3. `tools-ui` profile을 추가한다.
4. 도구별 smoke command를 최소 HTML health에서 시작하고, 필요하면 도구별 API
   endpoint smoke를 확장한다.

Stop if:

- tool runtime이 dev middleware에만 의존해서 preview/serve 방식으로는 동일 기능을
  제공하지 못하는 경우. 이 경우 command를 `npm run dev --workspace ...`로 고정하고
  CD process 관리 범위를 명확히 한다.

Validation:

```sh
node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile tools-ui --report-path .tmp/ci-local-smoke/reports/tools-ui-smoke.json
node config/ci/scripts/validate-main-local-smoke-report.mjs --target macbook-local --profile tools-ui --report-path .tmp/ci-local-smoke/reports/tools-ui-smoke.json --strict
```

### Phase 4. Plugin Runtime Registration Validation

Intent:

- 현재 `plugins/`를 서비스 실행 대상이 아니라 RSC/plugin registry 검증 대상으로
  관리한다.

Work:

1. plugin manifest shape 검증 command를 추가하거나 기존 fitness에 연결한다.
2. workspace/report RSC registry가 plugin import를 해석하는지 검증한다.
3. `plugins/design-editor`와 `plugins/report-viewer` dependency 관계가 문서와
   registry에서 어긋나지 않는지 확인한다.
4. 향후 process-owning plugin을 위한 manifest 필드 후보를 문서화한다.

Stop if:

- plugin registry 검증이 service runtime 시작을 필요로 하는데, 해당 서비스가
  target profile에 포함되지 않은 경우.

Validation:

```sh
npm run fitness
npm run build -- --filter=@collab/app-report...
npm run build -- --filter=@collab/app-board...
```

### Phase 5. gRPC Components Full Profile

Intent:

- `provenance`와 `plugin-catalog`를 process-only가 아닌 readiness 검증 가능한
  runtime으로 승격한다.

Work:

1. `wait-on-grpc.mjs`를 추가한다.
2. `provenance` port `5002`, `plugin-catalog` port `5010` target을 추가한다.
3. `components-grpc` profile로 gRPC-only 서비스만 독립 검증한다.
4. `components-full` profile을 추가한다.
5. Dapr dependency가 필요한 서비스와 순수 gRPC 서비스의 profile을 분리한다.

Stop if:

- readiness 확인이 실제 service method 호출을 필요로 하는데 test fixture가 없다.

Validation:

```sh
node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile components-full --report-path .tmp/ci-local-smoke/reports/components-full-smoke.json
node config/ci/scripts/validate-main-local-smoke-report.mjs --target macbook-local --profile components-full --report-path .tmp/ci-local-smoke/reports/components-full-smoke.json --strict
npm run ci:components-grpc-smoke:report
npm run ci:components-grpc-smoke:validate-report
```

### Phase 6. Main CD Profile Promotion

Intent:

- 안정화된 profile만 `main-local-smoke`의 post-merge CD로 승격한다.

Work:

1. `web-only` baseline을 rollback profile로 유지한 상태에서 `components-lite`,
   `components-grpc`, `components-full`, `tools-ui`를 branch/PR checks로 먼저
   운영한다.
2. 각 profile의 smoke report가 안정화되면 `runtime-full`을 main CD 통합 profile로
   등록한다.
3. main push CD가 `runtime-full` deploy mode를 실행하도록 승격하고, report
   validation도 retained service 기준으로 맞춘다.

Stop if:

- PR check에서 개별 profile status가 GitHub에 표시되지 않아 실패 원인 확인이
  어려운 경우. 이 경우 Woodpecker step 분리를 먼저 해결한다.

Validation:

```sh
npm run ci:validate-woodpecker
npm run ci:audit-local-smoke:report
```

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `infra/runtime-component-cd-expansion`
- Source-control mode: `new_worktree_from_remote_base` for implementation; this
  document may be written on the current branch only as a planning artifact.
- Worktree policy: use a dedicated worktree for implementation because the
  current checkout may contain unrelated local changes.
- Branch scope: one bounded CD/runtime expansion slice per PR.
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase or
  force push without explicit approval.
- Commit policy:
  - inventory/plan updates;
  - deploy target/profile updates;
  - health/smoke script updates;
  - workflow/reporting updates.
- Required checks:
  - `npm run ci:validate-woodpecker`
  - `npm run ci:audit-local-smoke:report`
  - `npm run ci:main-local-deploy:report`
  - `npm run ci:main-local-deploy:validate-report`
  - profile-specific smoke report validation
  - `npm run fitness`
  - affected package typecheck/test/build
- PR evidence:
  - runtime inventory matrix;
  - changed profiles and service list;
  - smoke report paths;
  - unmanaged port blocker status;
  - residual risk.
- Merge policy: PR merge only; no direct push to `main`.
- Post-merge: verify Woodpecker main CD status and active local runtime service
  list from `.tmp/ci-local-smoke/services.json`.

## Governance And Fitness Rules

- Do not add a service to a CD profile without an explicit health/readiness
  contract.
- Do not classify a plugin as a service only because it has runtime behavior
  inside RSC. It must own a process or endpoint.
- Do not keep `runtime-full` as the default main CD profile if smaller profiles
  fail independently; rollback은 `web-only`로 수행한다.
- Keep local secret values out of committed env files.
- Keep deploy target values non-secret and reproducible.
- Preserve `web-only` as rollback baseline.
- Keep Woodpecker as CI/CD owner; do not reintroduce GitHub Actions as a
  parallel CI owner.
- Record any unmanaged port conflict as a blocker rather than silently killing
  unknown processes.

## Completion Criteria

The implementation that follows this plan is complete only when these facts are
true.

- `apps/components`, `tools`, and `plugins` runtime classifications are reflected
  in a committed inventory or deploy target evidence.
- `components-lite` can be audited, started, smoke-tested, and stopped by CD
  scripts.
- `tools-ui` can be audited, started, smoke-tested, and stopped by CD scripts.
- `plugins/` has manifest/registry validation and remains excluded from service
  profiles unless a process-owning plugin contract is added.
- gRPC-only components are validated by a readiness checker in `components-grpc`,
  `components-full`, and `runtime-full`.
- Woodpecker shows separate enough status/report evidence to identify whether a
  failure came from component runtime, tool runtime, plugin registry, or CD
  orchestration.
- Post-merge CD evidence appears in `.tmp/ci-local-smoke/services.json` and
  `.tmp/ci-local-smoke/reports/*.json`.

## Implementation Evidence

현재 slice에서 반영된 상태는 다음과 같다.

| Area                                 | Evidence                                                                                                                                                        | Status      |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `components-lite` target             | `config/deploy/targets/macbook-local.json`에 `workspace`, `team`, `report` profile 등록                                                                         | implemented |
| `tools-ui` target                    | `agent-runtime-observer`, `design-editor` Vite tool profile 등록                                                                                                | implemented |
| `runtime-full` target                | `web`, `workspace`, `team`, `chat`, `report`, `provenance`, `plugin-catalog`, `agent-runtime-observer`, `design-editor` 통합 profile 등록                       | implemented |
| multi-port service contract          | `requiredPorts` target schema, readiness audit, smoke report에 반영                                                                                             | implemented |
| profile payload smoke                | `assert-http-response.mjs`로 `components-lite`, `components-full`, `tools-ui` 응답 payload/title smoke command 등록                                             | implemented |
| plugin runtime contract              | `config/ci/scripts/validate-plugin-runtime-contract.mjs`로 manifest/registry/exclusion 검증                                                                     | implemented |
| plugin fitness enforcement           | `npm run fitness`가 plugin runtime contract를 실행                                                                                                              | implemented |
| stale temp cleanup                   | `config/ci/scripts/cleanup-local-smoke-port-conflicts.mjs`가 repo-local `.tmp` 잔여 프로세스만 정리                                                             | implemented |
| `web-only` rollback baseline         | readiness audit, smoke run, smoke report validation 통과                                                                                                        | verified    |
| separated runtime readiness workflow | `.woodpecker/runtime-component-readiness.yml`에서 plugin/web/components/tools readiness를 별도 step으로 노출하고 각 step이 report-producing strict audit를 실행 | verified    |
| gRPC-only services                   | `wait-on-grpc.mjs`, `components-grpc`, `components-full`, `runtime-full`로 `provenance`, `plugin-catalog` readiness 계약 등록                                   | verified    |
| chat health CD                       | `chat`을 `runtime-full`에 포함하고 `http://127.0.0.1:3301/health` JSON smoke 등록                                                                               | verified    |
| deploy mode retention                | `deploy-local-runtime.mjs`가 성공 시 서비스를 유지하고 `validate-local-deploy-report.mjs`가 pid/port retention을 검증                                           | verified    |
| main CD default promotion            | `.woodpecker/main-local-smoke.yml`과 `package.json` deploy script가 `runtime-full` deploy mode를 실행                                                           | verified    |

검증된 명령:

```sh
npm run deploy:validate-target
npm run ci:validate-woodpecker
npm run ci:validate-woodpecker:strict
npm run ci:validate-plugin-runtime:strict
npm run ci:audit-local-smoke:report
npm run ci:audit-local-smoke:report:strict
npm run ci:main-local-smoke:report
npm run ci:main-local-smoke:validate-report
npm run ci:main-local-deploy:report
npm run ci:main-local-deploy:validate-report
npm run ci:runtime-full-smoke:report
npm run ci:runtime-full-smoke:validate-report
npm run ci:audit-components-grpc-smoke:report
npm run ci:audit-components-grpc-smoke:report:strict
npm run ci:components-grpc-smoke:report
npm run ci:components-grpc-smoke:validate-report
npm run ci:audit-components-lite-smoke:report
npm run ci:audit-components-full-smoke:report
npm run ci:audit-tools-ui-smoke:report
node config/ci/scripts/assert-http-response.mjs --name design-editor-html-live-check --url http://127.0.0.1:5180/ --expect-text "Collab Design Editor"
npm run fitness
```

이전 실행을 막던 unmanaged process port 점유는 작업자 승인 후 정리했다.
현재 readiness audit은 `lsof` owner evidence를 우선 사용하므로, macOS에서
wildcard/listener bind check가 놓칠 수 있는 port 점유도 blocker로 보고한다.

생성된 readiness/smoke evidence:

- `.tmp/ci-local-smoke/reports/web-only-readiness.json`
- `.tmp/ci-local-smoke/reports/components-lite-readiness.json`
- `.tmp/ci-local-smoke/reports/components-full-readiness.json`
- `.tmp/ci-local-smoke/reports/components-grpc-readiness.json`
- `.tmp/ci-local-smoke/reports/tools-ui-readiness.json`
- `.tmp/ci-local-smoke/reports/components-grpc-smoke.json`
- `.tmp/ci-local-smoke/reports/runtime-full-readiness.json`
- `.tmp/ci-local-smoke/reports/runtime-full-smoke.json`
- `.tmp/ci-local-smoke/reports/main-local-smoke.json`
- `.tmp/ci-local-smoke/reports/main-local-deploy.json`

최종 확인 결과 smoke mode의 `runtime-full`과 `main-local-smoke`는 모두 `ok:
true`이며, smoke runner는 실행 후 서비스를 정리한다. deploy mode의
`main-local-deploy`도 `ok: true`이며, 성공 후 `web`, `workspace`, `team`,
`chat`, `report`, `provenance`, `plugin-catalog`, `agent-runtime-observer`,
`design-editor`를 유지한다.

Woodpecker host local backend agent는 현재 `npm run ci:woodpecker:local-agent:up`로
기동되어 있으며 readiness audit에서 통과한다.

이 레포의 `.tmp/ci-local-deploy` 또는 `.tmp/ci-local-smoke` 아래에 남은 이전 CD
프로세스는 다음 명령으로 dry-run 후 정리할 수 있다.

```sh
npm run ci:cleanup-local-smoke-conflicts
npm run ci:cleanup-local-smoke-conflicts:apply
npm run ci:cleanup-components-lite-smoke-conflicts
npm run ci:cleanup-components-lite-smoke-conflicts:apply
npm run ci:cleanup-components-full-smoke-conflicts
npm run ci:cleanup-components-full-smoke-conflicts:apply
npm run ci:cleanup-tools-ui-smoke-conflicts
npm run ci:cleanup-tools-ui-smoke-conflicts:apply
```

CD script가 소유하지 않은 프로세스를 임의 종료하지 않는 governance 정책은
유지한다. 향후 같은 문제가 재발하면 먼저 dry-run으로 점유 프로세스를 확인한 뒤
다음 명령으로 repo-local `.tmp` 잔여 프로세스만 정리한다.

```sh
npm run ci:cleanup-runtime-full-smoke-conflicts
npm run ci:cleanup-runtime-full-smoke-conflicts:apply
```
