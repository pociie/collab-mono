# Module Responsibility & Naming Refactor Plan

이 문서는 `engine/`, `features/`, `services/`, `apps/services/`의 책임을 재정렬하면서
서로 다른 레이어가 같은 이름을 공유해 생기는 혼동을 줄이기 위한 실행 계획이다.

기준 문서:

- `artifacts/agents/refactor/skill/domain-collaboration-refactor/references/collaboration-first-modeling.md`
- `artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md`
- `resources/plan/micro-service-components.md`

이 문서는 이후 리팩토링의 기준 문서로 사용한다. 모듈 이름, public API, fitness 규칙, 삭제 판단은
이 문서의 목표 이름과 책임 경계를 먼저 확인한 뒤 진행한다.

---

## 0. 실행 원칙과 현재 진행 현황

작업 순서는 항상 다음을 따른다.

```text
정리 → 경계 고정 → 로직 이동 → 삭제
```

삭제를 먼저 하지 않는다. 어떤 파일이 진짜 불필요한지, 아니면 책임 위치가 틀린 것인지가 분리된 뒤에만 삭제한다.

판단 기준:

- `concept-modeling.md`: `domain`은 순수 규칙, `application`은 port/use-case, `adapters`는 외부 연결, `composition`은 feature 간 ACL이다.
- `refactoring-guidelines.md`: 기본 `index.ts`는 `domain + application`만 공개하고, SDK/engine/UI/gRPC 같은 adapter는 별도 진입점으로 분리한다.
- `dist/`, `.turbo/`는 빌드 산출물이다. 소스 정리 대상이 아니라 로컬 생성물 정리 대상이다.

현재 진행 현황:

| 단계       | 상태    | 내용                                                                                                          |
| ---------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| Phase 0    | 완료    | 이 문서를 기준 계획으로 추가                                                                                  |
| Phase 1    | 완료    | `npm run fitness`, Turbo fitness task, 이름 중복 검사, `engine/graph` stale fitness 복구                      |
| Phase 2-a  | 완료    | `features/agent-runtime` adapter export를 `./engine`, `./model-execution`, `./session-store`로 분리           |
| Phase 2-b  | 완료    | `services/plugin-catalog` adapter/composition export를 `./engine`으로 분리                                    |
| Phase 2-c  | 완료    | `features/conversation`, `features/workspace-model`, `engine/prompt`의 composition export를 명시 entry로 분리 |
| Phase 4-a  | 완료    | 현재 디렉터리는 유지한 채 target package name과 내부 import/dependency를 전환                                 |
| Phase 4-b  | 완료    | `module-boundary-map`, contract writer, UI boundary, package/fitness 경로 registry화 완료                     |
| Phase 5-a  | 완료    | directory rename 및 workspace/tsconfig/proto/RSC 경로 정렬                                                    |
| Phase 5-b+ | 진행 중 | deprecated path/shim 삭제, 문서 sweep                                                                         |

---

## 1. 문제 정의

현재 레포에는 같은 단어가 서로 다른 레이어에서 반복된다.

```text
features/conversation          apps/services/chat-gateway
features/team-collaboration          services/team-contracts          apps/services/team-api
features/workspace-model     services/workspace-contracts     apps/services/workspace-api
services/reporting        apps/services/report
services/provenance       apps/services/provenance-app
services/plugin-catalog apps/services/plugin-catalog-app
```

이 이름들은 모두 필요한 모듈일 수 있지만, 이름만 보면 다음을 구분하기 어렵다.

- 도메인 capability인지
- contract/client 패키지인지
- 사이드카 도메인 서비스인지
- NestJS/gRPC/WebSocket 배포 앱인지

따라서 리팩토링 목표는 단순히 파일을 줄이는 것이 아니라, 이름만 보고 책임과 의존 방향을 알 수 있게 만드는 것이다.

---

## 2. 명명 원칙

### 2-1. 레이어별 이름 규칙

| 레이어                 | 위치              | 이름 규칙                                  | 예                                                      |
| ---------------------- | ----------------- | ------------------------------------------ | ------------------------------------------------------- |
| 공유 커널              | `engine/*`        | 기술 capability 명사                       | `ast`, `graph`, `prompt`                                |
| 도메인 capability      | `features/*`      | 제품/도메인 개념 명사. 배포 방식 이름 금지 | `conversation`, `agent-runtime`, `workspace-model`      |
| 사이드카 도메인 서비스 | `services/*`      | 부수 기능 또는 bounded context 명사        | `reporting`, `provenance`, `plugin-catalog`             |
| 계약/클라이언트 패키지 | `services/*`      | `*-contracts` suffix                       | `team-contracts`, `workspace-contracts`                 |
| 배포 앱                | `apps/services/*` | runtime capability 또는 transport suffix   | `chat-gateway`, `workspace-api`, `report`, `provenance` |

### 2-2. 금지 규칙

- `features/*`와 `services/*`가 같은 basename을 공유하지 않는다.
- `features/*`와 `apps/services/*`가 같은 basename을 공유하지 않는다.
- `services/*`와 `apps/services/*`가 같은 basename을 공유하지 않는다.
- `apps/services/*`는 feature/service package와 같은 basename을 공유하지 않는다. HTTP/API나 gateway처럼 transport가 중요한 앱은 `api`, `gateway`, `worker` 같은 suffix를 붙인다.
- Report/Provenance처럼 배포 앱 자체가 런타임 capability를 대표하고 service package가 `reporting`, `provenance`로 이미 분리된 경우, `sidecar` suffix를 쓰지 않는다.
- `features/*/index.ts`는 adapter 구현을 export하지 않는다.
- `services/*/index.ts`는 해당 모듈이 contract/client 패키지가 아닌 한 adapter 구현을 export하지 않는다.

### 2-3. 허용되는 중복

패키지 export subpath에서는 같은 개념이 반복될 수 있다.

```text
@collab/feature-workspace-model/react
@collab/feature-workspace-model/rsc
@collab/workspace-contracts/client
@collab/app-board
```

단, 디렉터리 basename과 package name은 레이어별 역할을 드러내야 한다.

---

## 3. 목표 이름 지도

### 3-1. Engine

`engine`은 런타임 서비스가 아니라 공유 커널이다. 이름 변경 없이 유지한다.

| 현재            | 목표            | 책임                                                |
| --------------- | --------------- | --------------------------------------------------- |
| `engine/ast`    | `engine/ast`    | ActiveDoc canonical model, sidecar/markdown compile |
| `engine/graph`  | `engine/graph`  | 문서 hierarchy/sequence/relation query              |
| `engine/prompt` | `engine/prompt` | AI 응답을 `AdjustmentRequest`로 materialize         |

### 3-2. Features

`features`는 제품 도메인 capability다. 배포 서비스 이름과 겹치지 않도록 capability 중심 이름으로 바꾼다.

| 현재                          | 목표 후보                               | 최종 목표 이름                | 책임                                                             |
| ----------------------------- | --------------------------------------- | ----------------------------- | ---------------------------------------------------------------- |
| `features/conversation`       | `conversation`, `collaboration-channel` | `features/conversation`       | 채널, 대화, 교환, 실행 조정                                      |
| `features/agent-runtime`      | `agent-runtime`, `agent-orchestration`  | `features/agent-runtime`      | agent definition, workflow declaration, confidence, quality loop |
| `features/team-collaboration` | `team-collaboration`, `organization`    | `features/team-collaboration` | 팀/프로젝트/협업 흐름 도메인                                     |
| `features/workspace-model`    | `workspace-model`, `mission-workspace`  | `features/workspace-model`    | document, mission, goal workspace, workflow view-model           |

선택 기준:

- `conversation`: WebSocket 배포 앱인 `chat-gateway`와 구분된다.
- `agent-runtime`: agent 설정 도메인과 실행/품질 루프를 모두 포함하되, 향후 `apps/services/agent-worker`와 구분된다.
- `team-collaboration`: `team-contracts`, `team-api`와 다르게 팀 도메인 규칙을 뜻한다.
- `workspace-model`: `workspace-contracts`, `workspace-api`와 다르게 문서/미션/목표 조회 모델을 뜻한다.

### 3-3. Services

`services`는 두 종류로 나눈다.

1. 사이드카 도메인 서비스: 자체 domain/application/adapters를 가진다.
2. contract/client 패키지: 도메인 없이 contracts + client만 가진다.

| 현재                           | 목표 이름                      | 종류                   | 책임                                                          |
| ------------------------------ | ------------------------------ | ---------------------- | ------------------------------------------------------------- |
| `services/reporting`           | `services/reporting`           | 사이드카 도메인 서비스 | Report write side, evidence/publication/review event sourcing |
| `services/provenance`          | `services/provenance`          | 사이드카 도메인 서비스 | tracking graph, provenance path tracing                       |
| `services/plugin-catalog`      | `services/plugin-catalog`      | 사이드카 도메인 서비스 | plugin catalog, slot plugin map 조회                          |
| `services/team-contracts`      | `services/team-contracts`      | contract/client        | team API contract + HTTP client                               |
| `services/workspace-contracts` | `services/workspace-contracts` | contract/client        | workspace API contract + HTTP client                          |

### 3-4. Apps Services

`apps/services`는 배포 가능한 런타임 앱이다. 앱 이름은 feature/service package와 충돌하지 않는 선에서
사용자가 인식하는 런타임 capability를 우선한다. `sidecar`처럼 내부 아키텍처 형태를 드러내는 suffix는
앱 이름과 Dapr app-id에 기본으로 넣지 않는다.

| 현재                               | 목표 이름                          | runtime 역할                                          |
| ---------------------------------- | ---------------------------------- | ----------------------------------------------------- |
| `apps/services/chat-gateway`       | `apps/services/chat-gateway`       | WebSocket gateway, chat transport adapter             |
| `apps/services/team-api`           | `apps/services/team-api`           | Team HTTP/Nest API                                    |
| `apps/services/workspace-api`      | `apps/services/workspace-api`      | Workspace HTTP/Nest API + Dapr subscription           |
| `apps/services/report`             | `apps/services/report`             | Report gRPC/Nest runtime, Dapr app-id `app-report`    |
| `apps/services/provenance-app`     | `apps/services/provenance-app`     | Provenance gRPC runtime, Dapr app-id `app-provenance` |
| `apps/services/plugin-catalog-app` | `apps/services/plugin-catalog-app` | Plugin catalog/settings gRPC runtime                  |

Runtime identifier 정책:

- Dapr app-id는 내부 아키텍처 형태가 아니라 배포 capability를 따른다.
- Report runtime은 `app-report`, Provenance runtime은 `app-provenance`를 사용한다.
- gRPC proto path는 해당 계약을 소유한 service adapter의 물리 경로를 따른다. directory rename 이후 `services/reporting`, `services/provenance`, `services/plugin-catalog`의 inbound gRPC adapter 경로를 따른다.
- `sidecar`는 composition 방식이나 README 설명에는 쓸 수 있지만, package name, app-id, directory target에는 기본으로 넣지 않는다.

---

## 4. Public API 목표

### 4-1. Features

각 feature package는 다음 entry pattern을 따른다.

```text
@collab/feature-<name>
  .          domain + application only
  ./engine   composition root + outbound adapter factory
  ./react    React client adapter
  ./rsc      RSC adapter
  ./ui       framework-agnostic UI action/state types
  ./testing  test fixtures only
```

기본 entry `.`에서 금지되는 것:

- `./adapters/...` export
- SDK factory export
- in-memory repository 구현 export
- local filesystem/session-store 구현 export

### 4-2. Services

사이드카 도메인 서비스는 다음 entry pattern을 따른다.

```text
@collab/service-<name>
  .          domain + application only
  ./engine   service composition root
  ./grpc     gRPC adapter
  ./client   remote client
  ./ui       framework-agnostic UI adapter
```

contract/client 패키지는 다음만 허용한다.

```text
@collab/<name>-contracts
  .          contracts only
  ./client   HTTP/RPC client only
```

---

## 5. 책임 재분배 계획

### Phase 0. 불필요 생성물과 죽은 규칙 정리

- 로컬 생성물 정리: `engine/**/dist`, `features/**/dist`, `services/**/dist`, `.turbo`는 빌드 산출물이므로 소스 판단에서 제외한다.
- `engine/graph/fitness/graph-fitness.mjs`의 과거 `features/mission`, `features/goal` 참조를 현재 `features/workspace-model/adapters/outbound/engine/*` 기준으로 복구한다.
- 루트 `package.json`, `turbo.json`, 각 패키지에 `fitness` script를 연결한다.
- `features/fitness/fitness-helpers.mjs`를 표준 helper로 확장하고, module-specific fitness를 같은 규칙 언어로 정렬한다.

### Phase 1. 기준 고정

- 이 문서를 리팩토링 기준으로 삼는다.
- `artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md`의 canonical module shape를 fitness 규칙으로 내린다.
- `artifacts/agents/refactor/skill/domain-collaboration-refactor/references/collaboration-first-modeling.md`의 협력 설계 원칙을 README 업데이트 기준으로 삼는다.

### Phase 2. Fitness 연결 및 경계 고정

- 루트 `package.json`에 `fitness` script 추가.
- `turbo.json`에 `fitness` task 추가.
- 기존 `engine/graph` fitness의 stale path 복구.
- `features/fitness/fitness-helpers.mjs`를 공통 helper로 확장.
- `features/agent-runtime`, `features/conversation`, `features/workspace-model`, `services/plugin-catalog`, contract/client 패키지용 fitness 추가.

완료 기준:

```text
npm run fitness
npm run typecheck
npm run test
```

### Phase 3. 이름 변경 전 public API 분리

디렉터리 rename 전에 소비자 import를 안정화한다.

- `features/agent-runtime/index.ts`에서 adapter export를 별도 entry로 이동.
- `services/plugin-catalog/index.ts`에서 adapter export를 별도 entry로 이동.
- `features/conversation/index.ts`, `features/workspace-model/index.ts`, `engine/prompt/index.ts`의 composition export 정책 결정.
- package exports에 새 entry를 추가하고 기존 entry는 deprecated shim으로 둔다.

완료 기준:

- 기본 `index.ts`에 `adapters/` 문자열이 없다.
- adapter 소비자는 `./engine`, `./grpc`, `./client`, `./ui`, `./react`, `./rsc` 중 하나를 명시한다.

### Phase 4. Package name target 도입

대규모 directory rename의 충격을 줄이기 위해 package name을 먼저 target name으로 전환한다.
현재 레포는 private workspace이고 내부 소비자를 모두 전환할 수 있으므로, 별도 old-name shim을 만들지 않고
소스/설정 import를 target name으로 직접 이전한다. 외부 소비자가 생기면 old-name shim은 이 단계에 다시 추가한다.

예:

```text
@collab/feature-chat              deprecated alias
@collab/feature-conversation      target

@collab/feature-workspace         deprecated alias
@collab/feature-workspace-model   target

@collab/service-tracker           deprecated alias
@collab/service-provenance        target
```

완료 기준:

- 새 package name으로 build/typecheck가 가능하다.
- `package.json` dependency, Turbo filter, RSC alias가 target package name을 사용한다.
- 기존 package name은 source/config에 남지 않는다.

### Phase 5. 디렉터리 rename

alias가 안정화된 뒤 실제 디렉터리를 바꾼다.

```text
features/conversation       -> features/conversation
features/agent-runtime      -> features/agent-runtime
features/team-collaboration       -> features/team-collaboration
features/workspace-model  -> features/workspace-model

services/reporting          -> services/reporting
services/provenance         -> services/provenance
services/plugin-catalog -> services/plugin-catalog
services/team-contracts            -> services/team-contracts
services/workspace-contracts       -> services/workspace-contracts

apps/services/chat-gateway            -> apps/services/chat-gateway
apps/services/team-api            -> apps/services/team-api
apps/services/workspace-api       -> apps/services/workspace-api
apps/services/report          -> apps/services/report
apps/services/provenance-app         -> apps/services/provenance-app
apps/services/plugin-catalog-app -> apps/services/plugin-catalog-app
```

완료 기준:

- `find features services apps/services -maxdepth 1 -type d` 결과에 중복 basename이 없다.
- package names도 중복 의미를 갖지 않는다.
- deprecated alias가 모두 제거되거나 명시된 호환 기간만 남는다.

rename 전 준비 현황:

- `config/project-structure/module-boundary-map.mjs`를 단일 경로 registry로 사용한다.
- `config/project-structure/scripts/write-feature-contracts.mjs`는 `feature-team-collaboration`, `feature-workspace-model` logical key를 입력으로 받는다. 기존 `team`, `workspace` 입력은 transition alias다.
- `governance/module-boundaries/package-naming-fitness.mjs`, `config/project-structure/scripts/check-ui-boundaries.mjs`, 주요 feature/service/engine fitness는 registry를 통해 current path를 읽는다.
- `features/workspace-model/application/ports/outbound/document-viewer-plugin.ts`는 React 타입을 직접 import하지 않는다. React/RSC adapter가 `RenderableNode`를 `ReactNode`로 해석한다.

rename 시 함께 바꿔야 하는 물리 경로:

- root `package.json` workspaces
- root `tsconfig.json` references
- app service `tsconfig.json` references
- RSC `tsconfig.json`/`vite.config.ts` path aliases
- `package.json` `start:*` command cwd
- gRPC proto path: `services/reporting/.../report.proto`, `services/provenance/.../provenance.proto`, `services/plugin-catalog/.../plugin-catalog.proto`
- `config/project-structure/module-boundary-map.mjs`의 `currentPath`

### Phase 6. 불필요 파일 삭제

삭제는 rename과 import 전환 이후에만 한다.

삭제 후보:

- 더 이상 import되지 않는 deprecated root shim
- 책임이 이동된 adapter export 파일
- 실행되지 않는 stale fitness rule
- 오래된 plan에서 언급된 `features/mission`, `features/goal`, `agent-workflow` 전제에 맞춘 코드 조각

삭제 금지:

- public compatibility shim: 소비자 import가 남아 있으면 삭제하지 않는다.
- build artifact 정리와 source deletion을 같은 변경에 섞지 않는다.

## 6. Fitness 규칙

### 6-1. 전역 이름 중복 검사

```text
features/* basename
services/* basename
apps/services/* basename
```

세 집합의 교집합은 비어 있어야 한다.

예외:

- `dist`, `.turbo`, `node_modules`
- deprecated alias 기간 중에는 `allowedDeprecatedNames`에 명시된 항목만 허용

### 6-2. Features 규칙

- `domain/`은 외부 라이브러리, SDK, React, engine, services를 import하지 않는다.
- `application/`은 `adapters/`를 import하지 않는다.
- cross-feature import는 `composition/` 또는 `adapters/*/*-acl/`에서만 허용한다.
- `index.ts`는 `adapters/`를 export하지 않는다.

### 6-3. Services 규칙

- 사이드카 도메인 서비스는 `domain/application/adapters/composition/index.ts/engine.ts/README.md/fitness`를 가진다.
- contract/client 패키지는 `domain/application/adapters`를 갖지 않는다.
- contract/client 패키지는 `contracts/`, `client/`, `index.ts`, `client.ts`만 허용한다.
- `apps/services/*`는 `domain/`과 `application/`을 갖지 않는다.

### 6-4. Apps Services 규칙

- `*.gateway.ts`와 `*.controller.ts`는 transport adapter다.
- 도메인 계산, 상태 전이, variant 분기는 feature/service use-case 또는 domain 함수로 이동한다.
- 앱은 package public API만 import한다. deep import 금지.

---

## 7. 작업 순서

1. 이 계획 문서 추가.
2. fitness pipeline 연결.
3. 이름 중복 fitness 추가.
4. `engine/graph` stale fitness 복구.
5. `features/agent-runtime` public API 분리.
6. `services/plugin-catalog` public API 분리 및 README/fitness 추가.
7. feature/service/app-service package alias 추가.
8. 소비자 import를 target name으로 이전.
9. 디렉터리 rename.
10. deprecated shim 삭제.

---

## 8. 변경 시 체크리스트

- [ ] 이 변경이 어느 레이어의 책임을 줄이거나 명확히 하는가?
- [ ] 새 이름이 같은 basename으로 다른 레이어에 존재하지 않는가?
- [ ] 기본 `index.ts`가 adapter 구현을 노출하지 않는가?
- [ ] domain/application/adapters/composition 의존 방향이 지켜지는가?
- [ ] import 전환 뒤 typecheck/test/fitness가 통과하는가?
- [ ] 삭제 대상이 실제로 `rg`에서 더 이상 참조되지 않는가?
