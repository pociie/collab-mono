# Team/Workspace Hexagonal Boundary Refactor Plan

이 문서는 `apps/services/team-api`, `apps/services/workspace-api`,
`features/team-collaboration`, `features/workspace-model` 네 모듈을 같은 구조와 같은 경계 원칙으로 정렬하기 위한 실행 계획이다.

참고 기준:

- 사용자 첨부 문서: `Hexagonal Inbound Port and Domain Boundary Refactor Plan`
- `typescript-design.md`
- `resources/plan/storage-schema-di-refactor.md`
- `resources/plan/service-app-responsibility-refactor.md`
- `resources/plan/module-responsibility-naming-refactor.md`

핵심 목표는 다음과 같다.

- feature package는 일반 소비자에게 inbound port, read model, composition contract만 공개한다.
- app service는 NestJS composition root와 transport adapter 역할에 집중한다.
- app service의 provider/use-case 구현 중 feature 고유 규칙은 feature/application으로 이동한다.
- storage, query, projection, writer, tester 같은 런타임 협력 객체는 명명과 위치가 team/workspace에서 일관되게 보인다.
- domain 규칙은 application service나 NestJS handler가 아니라 domain object, domain policy, application use-case가 책임진다.
- public export와 package subpath는 “일반 API”, “composition API”, “server adapter API”, “migration surface”로 분류한다.
- storage adapter 선택에는 기본값을 두지 않는다. 설정이 없으면 `NoStorageReader`/empty snapshot과 `current: undefined` 상태로 표현한다.
- Dapr 실행, sidecar spawn, service topology, monitoring smoke check는 app service 내부 package가 아니라 `apps/infra`에서 관리한다.
- `apps/services/service-mesh` shared package는 사용하지 않는다. Dapr concrete client는 service code에서 직접 확산시키지 않고 infra/runtime orchestration 책임으로 분리한다.

---

## 1. 현재 진단

### 1-1. Feature root public surface가 너무 넓다

`features/team-collaboration/index.ts`는 domain type, domain policy/helper, application port, outbound port를 root에서 함께 export한다.

현재 root에서 노출되는 예:

- `Team`, `Project`, `HarnessConfig`
- `teamFounded`, `memberEnrolled`, `projectArchived`
- `isOwner`, `memberOf`, `isConfigurable`
- inbound port type
- outbound repository/read port type

`features/workspace-model/index.ts`도 domain model과 application inbound/outbound port, use-case factory를 함께 export한다.

현재 root에서 노출되는 예:

- `Document`, `Mission`, `GoalWorkspace`
- `mission-policy`, `workflow-output`, `adjustment-request`
- inbound port type
- outbound reader port type
- `createCompileDocumentUseCase`, `createMissionDraftUseCase`

문제:

- 일반 소비자가 aggregate, domain helper, use-case factory에 직접 결합될 수 있다.
- root `index.ts`가 inbound facade인지, internal SDK인지, composition surface인지 구분되지 않는다.
- 내부 domain 구조 변경이 외부 API 안정성에 영향을 준다.

목표:

- root `index.ts`는 feature id, `inbound.ts`, `read-model.ts`, `composition/index.ts`만 재노출하는 얇은 facade가 된다.
- domain/application/use-case factory는 일반 root export에서 제거하고 migration surface로만 둔다.
- 필요한 경우 `server.ts`, `engine.ts`, `react.ts`, `rsc.ts`, `testing.ts`는 용도가 명확한 subpath로 유지하되 fitness로 소비자 범위를 제한한다.

### 1-2. Composition API와 server adapter API가 섞여 있다

현재 `team-collaboration`은 `server.ts`에서 Obsidian/Notion adapter, personal settings adapter, runtime artifact adapter를 공개한다.

현재 `workspace-model`은 `composition.ts`, `engine.ts`, `server.ts` 등 여러 public subpath를 갖고 있다.

문제:

- app service가 feature use-case factory와 adapter 구현체를 직접 import하기 쉽다.
- “composition root가 사용할 조립 재료”와 “일반 애플리케이션이 호출할 inbound port”가 구분되지 않는다.
- `server.ts`가 migration surface인지, 안정 API인지 불명확하다.

목표:

- `composition/index.ts`는 framework-neutral composition descriptor와 dependency contract를 제공한다.
- `server.ts`는 app service adapter factory가 임시로 사용하는 migration/server-only surface로 표시한다.
- 일반 app handler/controller는 feature composition/server subpath를 직접 import하지 않는다.

### 1-3. App service provider/use-case가 feature application 역할을 일부 맡고 있다

최근 `storage-schema-di-refactor.md` 작업으로 다음 구조가 도입되었다.

Team API:

- `TeamStorageSession`
- `TeamProjectionReader`
- `TeamStorageTester`
- `TeamAgentSettingsStorage`
- `team-query.use-cases.ts`
- `team-storage.use-cases.ts`

Workspace API:

- `WorkspaceStorageSession`
- `WorkspaceProjectionReader`
- `WorkspaceStorageTester`
- `WorkspaceStorageWriter`
- `workspace-query.use-cases.ts`
- `workspace-storage.use-cases.ts`

좋아진 점:

- controller/handler가 repository를 직접 보지 않는다.
- storage repository facade가 제거되었다.
- storage test, projection, writer, session 책임이 분리되었다.

남은 문제:

- `apps/services/*/providers/*use-cases.ts`가 feature/application에 있어야 할 inbound use-case 구현처럼 보인다.
- app service가 feature package의 composition root가 아니라 feature application logic 일부를 소유한다.
- team/workspace의 query/storage use-case token 구조는 app-local이라 feature package public inbound contract와 완전히 연결되지 않는다.

목표:

- app-local use-case 구현은 점진적으로 feature/application use-case 또는 feature composition descriptor로 이동한다.
- app service는 NestJS token/provider binding, runtime config adapter, HTTP/CQRS/RSC adapter만 담당한다.

### 1-4. Query projection reader가 feature outbound/read model과 완전히 일치하지 않는다

Team:

- `TeamProjectionReader`가 team navigation, dashboard, work area, workspace context DTO를 만든다.

Workspace:

- `WorkspaceProjectionReader`가 workspace data, dashboard overview, deadlines, mission summary DTO를 만든다.

문제:

- projection reader가 app service에 있어 feature read model boundary와 중복된다.
- projection DTO는 transport contract와 feature read model 사이에서 어느 레이어 책임인지 모호하다.

목표:

- feature package에 read model contract를 명시한다.
- app projection reader는 feature read model port 구현체인지, HTTP DTO adapter인지 분류한다.
- 가능하면 projection 계산은 feature adapter/application으로 이동하고 app service는 DTO 변환만 담당한다.

---

## 2. 목표 구조

### 2-1. Feature package 표준 구조

두 feature는 같은 공개 skeleton을 목표로 한다.

```text
features/<feature>/
  index.ts
  inbound.ts
  read-model.ts
  composition/
    index.ts
    <requirement>.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
    services/
  domain/
    <bounded-context-or-aggregate>/
  adapters/
    inbound/
    outbound/
  fitness/
  README.md
  package.json
  tsconfig.json
```

규칙:

- `index.ts`는 feature id, inbound, read-model, composition facade만 재노출한다.
- `inbound.ts`는 일반 외부 소비자가 호출하는 inbound port와 input/output contract만 공개한다.
- `read-model.ts`는 외부 조회, event, UI/API projection에 필요한 immutable read contract만 공개한다.
- `composition/index.ts`는 app service composition root가 사용할 dependency contract와 composition descriptor를 공개한다.
- `domain/**`, `application/use-cases/**`, `adapters/**`는 root에서 직접 export하지 않는다.

### 2-2. App service 표준 구조

`team-api`, `workspace-api`는 feature package와 같은 계층 원칙을 따르되,
NestJS DI와 CQRS 조립은 service의 **consumer composition root** 안에 둔다.
루트 1-depth에 `modules/`, `providers/`, `cqrs/`를 만들지 않는다.
헥사고날 아키텍처는 폴더 이름을 흉내 내는 방식이 아니라,
transport adapter, NestJS composition, application port, outbound adapter의
의존 방향을 고정하는 governance로 적용한다.

목표 service skeleton:

```text
apps/services/<service>/
  index.ts
  inbound.ts
  read-model.ts
  app.module.ts
  main.ts
  composition/
    index.ts
    <service>.module.ts
    <service>.tokens.ts
    <capability>.composition.ts
    <capability>.providers.ts
  adapters/
    inbound/
      http/
        <capability>.controller.ts
      cqrs/
        <domain-capability>/
          commands.ts
          queries.ts
          command-handlers.ts
          query-handlers.ts
          index.ts
      rsc/
      dapr/
    outbound/
      storage/
      cache/
      monitoring/
  store/
    local-cache.service.ts
  fitness/
```

`app.module.ts`는 가능한 한 얇은 bootstrap facade로 유지하고, 실제 NestJS
module/provider graph는 `composition/<service>.module.ts`와 capability composition
파일이 담당한다.

서비스 실행, Dapr sidecar, component manifest, local spawn profile은 app service
package 안에 두지 않고 infra package에서 관리한다.

```text
apps/infra/
  dapr/
    components/
    subscriptions/
    services.manifest.json
  local/
    spawn-profile.json
    run-dev.mjs
  monitoring/
    health-checks.mjs
    pipeline-smoke.mjs
```

구조 원칙:

- `composition/`는 NestJS runtime module boundary다. capability 단위로 provider graph를 묶고 export surface를 통제한다.
- `composition/*.tokens.ts`, `composition/*.providers.ts`, `composition/*composition.ts`는 NestJS DI token, provider factory, runtime option, module-local binding을 둔다.
- 루트 1-depth `modules/`, `providers/`, `cqrs/`, `controllers/`는 migration surface로만 취급하고 신규 파일을 추가하지 않는다.
- HTTP controller는 `adapters/inbound/http/**`, NestJS CQRS handler는 `adapters/inbound/cqrs/**`, Dapr subscription controller는 `adapters/inbound/dapr/**`에 둔다.
- `adapters/inbound/cqrs/**`는 `commands/queries/handlers`를 최상위 분류로 두지 않고, 먼저 도메인 capability를 폴더로 표현한다.
- 각 CQRS capability 폴더 안에 `commands.ts`, `queries.ts`, `command-handlers.ts`, `query-handlers.ts`, `index.ts`를 둔다.
- `adapters/inbound/**`는 RSC, Dapr subscription, 외부 gateway bridge처럼 inbound adapter가 필요할 때 사용한다.
- `adapters/outbound/**`는 app service가 직접 소유해야 하는 외부 시스템 adapter만 둔다. projection 계산, mission overlay, prepared graph state처럼 feature read/application에 가까운 책임은 feature package로 이동한다.
- Dapr concrete client와 sidecar 실행 설정은 app service source tree에 두지 않는다. `adapters/inbound/dapr/**`는 Dapr HTTP route payload를 command/query로 변환하는 얇은 inbound adapter만 담당한다.
- `store/`는 전환기 local cache 구현 위치로만 유지한다. storage credential/config persistence는 최종적으로 `composition/**`의 runtime option/provider와 infra secret injection으로 이동한다.
- feature composition descriptor와 concrete adapter import는 `composition/**`에서만 허용한다.
- controller/handler는 command/query bus 또는 provider token으로 주입받은 inbound port만 호출한다.
- app service 내부에서 기술 중심 폴더를 루트에 늘리지 않는다. 대신 `composition/**`, `application/**`, `adapters/**`, `store/**`의 import governance로 “누가 무엇을 import할 수 있는지”를 고정한다.

NestJS 구조와 헥사고날 역할의 대응:

| NestJS 위치 | 헥사고날 역할 | governance |
|---|---|---|
| `adapters/inbound/http/**` | inbound HTTP adapter | feature internals, concrete adapter import 금지 |
| `adapters/inbound/cqrs/<capability>/**` | inbound CQRS adapter | token/inbound port만 주입 |
| `adapters/inbound/dapr/**` | Dapr HTTP inbound route adapter | Dapr route payload를 command/query로 변환, concrete Dapr SDK import 금지 |
| `composition/<service>.module.ts` | runtime composition root | capability provider export 통제 |
| `composition/*.tokens.ts` | DI contract | public token과 internal token 분리 |
| `composition/*.providers.ts` | DI binding/composition | feature composition, concrete adapter import 허용 |
| `application/use-cases/**` | app-local application service | NestJS/transport DTO 의존 최소화 |
| `store/*config.service.ts` | outbound persistence adapter | token 뒤에 숨김 |
| `store/*session.ts` | runtime session/cache manager | lifecycle provider로 관리 |
| `store/*tester.ts` | storage diagnostic use-case | controller 직접 생성 금지 |
| `store/*projection.reader.ts` | read model provider | transport DTO 변환과 분리 |

CQRS capability 분류 기준:

- 파일명은 `team-storage.commands.ts`처럼 기술/대상 혼합 이름을 쓰지 않는다.
- 최상위 CQRS 폴더는 도메인 관심사를 표현한다.
- command/query/handler는 같은 capability 안에서 함께 이동한다.
- 한 handler 파일이 서로 다른 aggregate 또는 lifecycle의 상태 변경을 함께 다루면 capability를 나눈다.

권장 분류:

```text
apps/services/team-api/adapters/inbound/cqrs/
  team-storage/
    commands.ts
    queries.ts
    command-handlers.ts
    query-handlers.ts
    index.ts
  team-membership/
  project-portfolio/
  collaboration-harness/

apps/services/workspace-api/adapters/inbound/cqrs/
  workspace-storage/
  workspace-document/
  mission-workflow/
  goal-workspace/
  document-graph-runtime/
```

예를 들어 `SetWorkspaceStorageCommand`, `ConfigureWorkspaceStorageCommand`,
`ReloadWorkspaceStorageCommand`, `ReadWorkspaceStorageStatusQuery`는
`workspace-storage/` capability에 속한다. `AssignMissionCommand`,
`ExtractMissionsCommand`, `ConfirmMissionDeployCommand`는 `mission-workflow/`에
속한다. `ReadGoalWorkspaceQuery`, `ReadMissionGoalsWorkspaceQuery`,
`ReadMissionSummaryQuery`는 `goal-workspace/`에 속한다.

### 2-3. Team module 목표 구조

Feature:

```text
features/team-collaboration/
  inbound.ts
  read-model.ts
  composition/
    index.ts
    team-storage.ts
    team-query.ts
    agent-settings.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
  domain/
    team/
    project/
    harness/
```

App:

```text
apps/services/team-api/
  app.module.ts
  composition/
    team-api.module.ts
    team-api.tokens.ts
    team-runtime.composition.ts
    team-storage.composition.ts
    team-query.composition.ts
    team-settings.composition.ts
  adapters/
    inbound/
      http/
        team.controller.ts
        admin.controller.ts
        local-tools.controller.ts
      cqrs/
        team-storage/
        team-membership/
        project-portfolio/
        collaboration-harness/
      dapr/
    outbound/
      storage/
      monitoring/
  store/
    local-cache.service.ts
```

현재 app store 객체 분류:

| 객체 | 현재 책임 | 목표 분류 |
|---|---|---|
| `StorageConfigService` | runtime credential/config persistence | `composition/**` runtime storage options/provider로 이동, 기본 adapter 없음 |
| `TeamStorageSession` | reload/cache/status/bootstrap | feature storage read model dependency 또는 app-local lifecycle cache로 축소 |
| `TeamStorageTester` | storage connection/schema test | feature/application use-case 후보 |
| `TeamProjectionReader` | navigation/dashboard/workspace-context projection | `features/team-collaboration/read-model.ts` 또는 feature application read-model service로 이동 |
| `TeamAgentSettingsStorage` | agent settings read/write | outbound storage adapter 후보 |
| `TeamStorageAdapterFactory` | Notion/Obsidian concrete adapter creation | app `composition/**` dynamic provider factory. adapter 미설정 시 `NoTeamStorageReader` bind |

### 2-4. Workspace module 목표 구조

Feature:

```text
features/workspace-model/
  inbound.ts
  read-model.ts
  composition/
    index.ts
    workspace-storage.ts
    workspace-query.ts
    mission-workspace.ts
  application/
    ports/
      inbound/
      outbound/
    use-cases/
  domain/
    document/
    mission/
    goal-workspace/
    workflow/
```

App:

```text
apps/services/workspace-api/
  app.module.ts
  composition/
    workspace-api.module.ts
    workspace-api.tokens.ts
    workspace-runtime.composition.ts
    workspace-storage.composition.ts
    workspace-query.composition.ts
    workspace-cqrs.composition.ts
  adapters/
    inbound/
      http/
        workspace.controller.ts
        admin.controller.ts
      cqrs/
        workspace-storage/
        workspace-document/
        mission-workflow/
        goal-workspace/
        document-graph-runtime/
      dapr/
        subscription.controller.ts
    outbound/
      storage/
      monitoring/
  store/
    local-cache.service.ts
```

현재 app store 객체 분류:

| 객체 | 현재 책임 | 목표 분류 |
|---|---|---|
| `WorkspaceStorageConfigService` | runtime credential/config persistence | `composition/**` runtime storage options/provider로 이동, 기본 adapter 없음 |
| `WorkspaceStorageSession` | snapshot reload/cache/status | feature storage read model dependency 또는 app-local lifecycle cache로 축소 |
| `WorkspaceStorageTester` | Obsidian/Notion test/schema ensure | feature/application use-case 후보 |
| `WorkspaceStorageWriter` | document/manifest/sidecar write | outbound storage writer adapter 후보 |
| `WorkspaceProjectionReader` | dashboard/workspace data projection | `features/workspace-model/read-model.ts` 또는 feature application read-model service로 이동 |
| `MissionOverlayService` | mission/goal overlay runtime state | `features/workspace-model/application` 또는 `features/workspace-model/composition`으로 이동 |
| `PreparedGraphService` | prepared document graph runtime state | `features/workspace-model/application` 또는 `features/workspace-model/composition`으로 이동 |
| `WorkspaceStorageAdapterFactory` | concrete adapter creation | app `composition/**` dynamic provider factory. adapter 미설정 시 `NoWorkspaceStorageReader` bind |

---

## 3. Public API 전환 계획

### 3-1. Export surface 분류

각 feature public export를 다음 태그로 분류한다.

| 태그 | 의미 |
|---|---|
| `general-inbound` | 일반 소비자가 호출 가능한 inbound port |
| `read-model` | 외부 조회/API/UI에 노출 가능한 immutable contract |
| `module-composition` | app composition root만 사용하는 조립 API |
| `server-only` | app service adapter factory가 임시로 사용하는 server adapter API |
| `runtime-only` | engine/runtime integration 전용 API |
| `migration-surface` | 기존 소비자 호환을 위한 임시 공개 surface |
| `internal-candidate` | 최종적으로 public export에서 제거할 후보 |

Team 후보:

- `general-inbound`: team command ports, team storage ports
- `read-model`: navigation/dashboard/work area/workspace context read contract
- `module-composition`: team storage/query/agent settings composition descriptor
- `server-only`: Obsidian/Notion/team storage adapters
- `migration-surface`: `engine`, `commands`, `contracts`, broad root exports
- `internal-candidate`: domain policy helper, domain mutation function, raw repository type

Workspace 후보:

- `general-inbound`: compile document, create mission draft, storage ports, goal workspace ports
- `read-model`: dashboard overview/deadline/document/category/mission summary contract
- `module-composition`: workspace storage/query/mission composition descriptor
- `server-only`: Obsidian/Notion workspace adapters
- `runtime-only`: engine/goal workspace runtime adapters
- `migration-surface`: `composition.ts`, `engine`, `commands`, `contracts`, broad root exports
- `internal-candidate`: domain policy helper, use-case factory root export

### 3-2. 신규 public entry

추가할 entry:

```text
features/team-collaboration/inbound.ts
features/team-collaboration/read-model.ts
features/team-collaboration/composition/index.ts

features/workspace-model/inbound.ts
features/workspace-model/read-model.ts
features/workspace-model/composition/index.ts
```

package exports 추가:

```json
{
  "./inbound": {
    "import": "./dist/inbound.js",
    "types": "./dist/inbound.d.ts"
  },
  "./read-model": {
    "import": "./dist/read-model.js",
    "types": "./dist/read-model.d.ts"
  },
  "./composition": {
    "import": "./dist/composition/index.js",
    "types": "./dist/composition/index.d.ts"
  }
}
```

전환 중에는 기존 subpath를 제거하지 않는다. 대신 fitness에서 신규 코드의 mixed public subpath import를 warning으로 추적한다.

### 3-3. App-owned contracts 전환

`services/team-contracts`, `services/workspace-contracts`는 각 app API 모듈로 흡수한다.
단, contracts가 단순 DTO 저장소가 되지 않도록 app 내부에서도 domain language,
application contract, adapter contract를 분리한다.

Team API contract 목표:

```text
apps/components/team-api/contracts/
  index.ts
  domain/
    work-area.ts
  application/
    storage/
      storage.ts
    team-read-model/
      team-navigation.ts
      team-dashboard-summary.ts
      workspace-context.ts
    agent-settings/
      agent-settings.ts
      default-model-providers.ts
    personal-settings/
      personal-settings.ts
    plugin-settings/
      plugin-settings.ts
  adapters/
    outbound/
      http-client/
        index.ts
        team-service-client.ts
```

Workspace API contract 목표:

```text
apps/components/workspace-api/contracts/
  index.ts
  domain/
    project-workspace-snapshot.ts
  application/
    storage/
      storage.ts
    workspace-read-model/
      workspace-data.ts
      dashboard-overview.ts
      dashboard-deadline.ts
    mission-workflow/
      mission-workspace-summary.ts
    workspace-document/
      create-document.ts
  adapters/
    outbound/
      http-client/
        index.ts
        workspace-service-client.ts
```

전환 순서:

1. app 내부에 `contracts/domain`, `contracts/application`, `contracts/adapters` 구조를 먼저 추가한다.
2. 기존 `services/*-contracts`의 top-level entry와 `client` entry는 app contracts/client를 재노출하는 compatibility facade로 전환한다.
3. app 내부 import는 `@collab/app-team-api/contracts`, `@collab/app-team-api/client`,
   `@collab/app-workspace-api/contracts`, `@collab/app-workspace-api/client`를 사용하도록 바꾼다.
4. React와 다른 외부 소비자는 compatibility facade를 통해 유지한 뒤, 별도 slice에서 app-owned contracts로 전환한다.
5. `services/*-contracts/contracts/**`의 잔여 파일은 모든 소비자 이동이 끝난 뒤 제거한다.

---

## 4. App service 전환 계획

### 4-1. Team API

현재 완료된 기반:

- `TeamStorageModule`
- `TeamStorageSession`
- `TeamStorageTester`
- `TeamProjectionReader`
- `TeamAgentSettingsStorage`
- query/storage token use-case
- controller의 repository 직접 의존 제거
- HTTP controllers are located under `adapters/inbound/http/**`
- NestJS CQRS handlers are located under `adapters/inbound/cqrs/<domain-capability>/**`
- team storage, read model, agent settings, personal workspace settings endpoints dispatch through `CommandBus`/`QueryBus`
- NestJS runtime/capability modules are located under `composition/**`
- NestJS token/provider bundles are located under `composition/**`

다음 단계:

1. `team-query.tokens.ts`와 `team-storage.tokens.ts`를 feature `inbound.ts` contract와 일치시킨다.
2. app-local query/storage use-case 구현 중 순수 feature 흐름을 `features/team-collaboration/application/use-cases/`로 이동한다.
3. `TeamProjectionReader`의 navigation/dashboard/workspace-context projection 계산을 feature read-model service로 이동한다.
4. `features/team-collaboration/read-model.ts`에 app query handler가 주입받을 read port와 immutable projection contract를 둔다.
5. app `team-query.use-cases.ts`와 CQRS query handler는 feature read port만 호출하고, HTTP/RSC DTO mapper만 app에 남긴다.
6. `TeamAgentSettingsStorage`를 feature outbound port 구현체로 선언한다.
7. `TeamStorageAdapterFactory`는 app composition root에서만 concrete adapter를 생성하도록 fitness를 유지한다.
8. storage adapter 선택은 `composition/team-storage.composition.ts`의 dynamic provider로 처리한다. 선택값이 없으면 `NoTeamStorageReader`를 bind하고 `current`는 비워둔다.
9. `composition/team-storage.composition.ts`와 `composition/team-query.composition.ts`는 feature composition descriptor를 Nest provider로 변환하는 역할로 축소한다.
10. app-local query/storage use-case 구현을 feature/application으로 이동할 수 있는지 분류한다.
11. root `modules/**`, `providers/**`, `controllers/**`, `cqrs/**` 신규 생성을 fitness error로 유지한다.

### 4-2. Workspace API

현재 완료된 기반:

- `WorkspaceStorageModule`
- `WorkspaceStorageSession`
- `WorkspaceStorageTester`
- `WorkspaceStorageWriter`
- `WorkspaceProjectionReader`
- query/storage token use-case
- CQRS handler의 repository 직접 의존 제거
- HTTP controllers are located under `adapters/inbound/http/**`
- Dapr subscription controller is located under `adapters/inbound/dapr/**`
- workspace CQRS is split by `workspace-storage`, `workspace-document`, `mission-workflow`, `goal-workspace`, `document-graph-runtime`
- NestJS runtime/capability modules are located under `composition/**`
- NestJS token/provider bundles are located under `composition/**`

다음 단계:

1. `workspace-query.tokens.ts`와 `workspace-storage.tokens.ts`를 feature `inbound.ts` contract와 일치시킨다.
2. `WorkspaceStorageTester`의 Notion schema ensure/test 흐름을 feature application use-case 후보로 이동한다.
3. `WorkspaceStorageWriter`를 feature outbound writer port 구현체로 선언한다.
4. `WorkspaceProjectionReader`의 workspace data/dashboard/deadline/mission summary projection 계산을 feature read-model service로 이동한다.
5. `features/workspace-model/read-model.ts`에 app query handler가 주입받을 read port와 immutable projection contract를 둔다.
6. app `workspace-query.use-cases.ts`와 CQRS query handler는 feature read port만 호출하고, HTTP/RSC DTO mapper만 app에 남긴다.
7. `MissionOverlayService`, `PreparedGraphService`는 app outbound adapter가 아니므로 `features/workspace-model/application` 또는 `features/workspace-model/composition`의 runtime collaboration 객체로 이동한다.
8. app은 mission overlay/prepared graph 구현체를 직접 소유하지 않고 NestJS provider token으로 feature composition을 조립한다.
9. storage adapter 선택은 `composition/workspace-storage.composition.ts`의 dynamic provider로 처리한다. 선택값이 없으면 `NoWorkspaceStorageReader`를 bind하고 empty snapshot을 반환한다.
10. `composition/workspace-storage.composition.ts`와 `composition/workspace-query.composition.ts`는 feature composition descriptor를 Nest provider로 변환하는 역할로 축소한다.
11. CQRS handlers는 app token 또는 feature inbound port만 주입받는다.
12. 루트 `cqrs/commands`, `cqrs/queries`, `cqrs/handlers`는 migration surface로 유지하되, 실행 경로는 `adapters/inbound/cqrs/<domain-capability>/`를 사용한다.
13. root `modules/**`, `providers/**`, `controllers/**`, `cqrs/**` 신규 생성을 fitness error로 유지한다.

---

## 5. NestJS DI와 런타임 모듈 계획

### 5-1. 런타임 모듈의 역할

`team-api`, `workspace-api`의 NestJS module은 서비스 내부 DI, lifecycle, runtime provider graph를 관리하는 1급 모듈로 다룬다.
헥사고날 아키텍처는 NestJS 구조를 대체하지 않고, NestJS provider graph가 지켜야 하는 의존 방향과 export surface를 고정하는 governance로 적용한다.

런타임 모듈이 책임지는 것:

- process/env/config를 runtime option provider로 변환한다.
- concrete adapter를 생성한다.
- feature composition descriptor 또는 feature inbound factory를 호출해 feature inbound port bundle을 만든다.
- feature inbound port를 NestJS DI token에 bind한다.
- HTTP/RSC/CQRS inbound adapter와 Dapr HTTP route adapter가 사용할 app-local port를 export한다.
- startup 시 storage configuration status, snapshot reload, schema validation, health readiness 같은 lifecycle hook을 실행한다.
- storage adapter 선택을 dynamic provider로 처리한다. adapter가 없으면 no-storage reader를 bind해 empty snapshot/status를 반환한다.

런타임 모듈이 책임지지 않는 것:

- domain 규칙 판단
- feature use-case 내부 조립 세부 공개
- controller DTO validation 이상의 application 흐름
- Notion/Obsidian concrete adapter를 feature application에 직접 전달하는 deep import
- Dapr sidecar spawn, component yaml, service topology, monitoring smoke check
- Dapr concrete client 또는 service mesh wrapper package 소유

### 5-2. DynamicModule 형태

최종적으로 각 app service는 NestJS `DynamicModule` 기반 runtime module factory를 가진다.
이 factory는 service process가 어떤 외부 컴포넌트를 사용할지 결정하고, 그 결과를 DI token으로 고정한다.

Team:

```ts
export interface TeamApiRuntimeModuleOptions {
  readonly storageAdapter?: 'notion' | 'obsidian';
  readonly bootstrapOnStart?: boolean;
}

export class TeamApiRuntimeModule {
  static forRoot(options: TeamApiRuntimeModuleOptions = {}): DynamicModule;
  static forRootAsync(options: TeamApiRuntimeModuleAsyncOptions): DynamicModule;
}
```

Workspace:

```ts
export interface WorkspaceApiRuntimeModuleOptions {
  readonly storageAdapter?: 'notion' | 'obsidian';
  readonly bootstrapOnStart?: boolean;
}

export class WorkspaceApiRuntimeModule {
  static forRoot(options: WorkspaceApiRuntimeModuleOptions = {}): DynamicModule;
  static forRootAsync(options: WorkspaceApiRuntimeModuleAsyncOptions): DynamicModule;
}
```

전환기에는 기존 `AppModule`이 이 runtime module을 import한다.

```ts
@Module({
  imports: [TeamApiRuntimeModule.forRoot()],
})
export class AppModule {}
```

storage adapter 선택에는 fallback을 두지 않는다.

- `storageAdapter` 또는 `STORAGE_ADAPTER`가 없으면 `current`를 비워둔다.
- team은 `NoTeamStorageReader`를 bind해 빈 team list와 unconfigured status를 반환한다.
- workspace는 `NoWorkspaceStorageReader`를 bind해 `source: 'none'`, empty snapshot, unconfigured status를 반환한다.
- `/admin/storage/configure`는 credential뿐 아니라 adapter 선택값도 함께 저장할 수 있다.
- `/admin/storage/test`는 선택 저장 없이 특정 adapter credential을 검증하는 diagnostic entry다.

### 5-3. Provider graph 계층

provider는 한 배열에 모두 두지 않고 `composition/**` 내부에서 다음 계층으로 분리한다.

1. Runtime option providers
   - `TEAM_API_RUNTIME_OPTIONS`
   - `WORKSPACE_API_RUNTIME_OPTIONS`

2. Outbound adapter providers
   - storage config persistence adapter
   - storage adapter factory
   - storage session/cache adapter
   - local cache/event journal adapter

3. Feature composition providers
   - feature composition dependency object
   - feature composition descriptor
   - feature inbound port token binding

4. App application providers
   - app-local use-case
   - app-local read model query
   - app-local lifecycle service

5. Inbound adapter providers
   - HTTP controller
   - CQRS command/query handler
   - RSC entry adapter
   - Dapr HTTP subscription route adapter

규칙:

- feature `composition` import는 `composition/**`에서만 허용한다.
- NestJS `Provider`, `DynamicModule`, `Module` 타입은 app service의 `composition/**` 파일에서 사용한다.
- controller/handler는 3번 계층의 composition descriptor를 직접 보지 않는다.
- controller/handler는 feature inbound port 또는 app-local inbound port token만 주입받는다.
- Dapr client concrete type은 app service에 주입하지 않는다. Dapr sidecar 실행과 component 연결은 `apps/infra`가 관리하고, app service는 HTTP route/controller만 제공한다.
- 루트 1-depth `modules/`, `providers/`, `cqrs/`, `controllers/` 신규 생성은 금지한다.

### 5-4. Team API DI 목표

Target files:

```text
apps/services/team-api/composition/
  team-api.module.ts
  team-api.tokens.ts
  team-runtime.composition.ts
  team-storage.composition.ts
  team-query.composition.ts
  team-settings.composition.ts
apps/services/team-api/adapters/inbound/cqrs/
  team-storage/
  team-membership/
  project-portfolio/
  collaboration-harness/
```

Provider binding 계획:

| Token/provider | 생성 위치 | 역할 |
|---|---|---|
| `TEAM_API_RUNTIME_OPTIONS` | `team-api.tokens.ts` + `team-runtime.composition.ts` | runtime option |
| `TEAM_STORAGE_OPTIONS` | `team-storage.composition.ts` | adapter 선택과 credential option. 기본 adapter 없음 |
| `StorageConfigService` | `team-storage.composition.ts` | storage credential/config persistence. 이후 infra secret injection으로 축소 |
| `TeamStorageAdapterFactory` | `team-storage.composition.ts` | Notion/Obsidian/NoStorage reader dynamic factory |
| `NoTeamStorageReader` | `team-storage.composition.ts` | adapter 미설정 상태의 empty reader |
| `TeamStorageSession` | `team-storage.composition.ts` | snapshot lifecycle/cache |
| `TeamReadModelPort` | feature composition + `team-query.composition.ts` | feature read-model provider |
| `TeamAgentSettingsStorage` | `team-settings.composition.ts` or `team-storage.composition.ts` | feature outbound settings port |
| `READ_TEAM_*` | `team-query.composition.ts` | app/feature read port binding |
| `CONFIGURE/TEST/SWITCH/RELOAD_TEAM_STORAGE` | `team-storage.composition.ts` | storage inbound port binding |

`TeamApiModule`은 runtime, storage, query, settings composition을 import하고, 외부로는 controller/handler가 사용할 안정 token만 export한다.

Lifecycle 계획:

- `bootstrapOnStart`가 true이면 `TeamStorageLifecycleService`가 `OnModuleInit`에서 storage status를 읽고 필요한 snapshot reload를 수행한다.
- startup 실패가 서버 부팅 실패인지 degraded health인지 runtime option으로 결정한다.
- health endpoint는 lifecycle readiness state를 읽는다.
- Dapr sidecar readiness는 app 내부 lifecycle이 아니라 `apps/infra/monitoring`에서 측정한다.

### 5-5. Workspace API DI 목표

Target files:

```text
apps/services/workspace-api/composition/
  workspace-api.module.ts
  workspace-api.tokens.ts
  workspace-runtime.composition.ts
  workspace-storage.composition.ts
  workspace-query.composition.ts
  workspace-cqrs.composition.ts
apps/services/workspace-api/adapters/inbound/cqrs/
  workspace-storage/
  workspace-document/
  mission-workflow/
  goal-workspace/
  document-graph-runtime/
```

Provider binding 계획:

| Token/provider | 생성 위치 | 역할 |
|---|---|---|
| `WORKSPACE_API_RUNTIME_OPTIONS` | `workspace-api.tokens.ts` + `workspace-runtime.composition.ts` | runtime option |
| `WORKSPACE_STORAGE_OPTIONS` | `workspace-storage.composition.ts` | adapter 선택과 credential option. 기본 adapter 없음 |
| `WorkspaceStorageConfigService` | `workspace-storage.composition.ts` | storage credential/config persistence. 이후 infra secret injection으로 축소 |
| `WorkspaceStorageAdapterFactory` | `workspace-storage.composition.ts` | Notion/Obsidian/NoStorage reader dynamic factory |
| `NoWorkspaceStorageReader` | `workspace-storage.composition.ts` | adapter 미설정 상태의 empty snapshot reader |
| `WorkspaceStorageSession` | `workspace-storage.composition.ts` | snapshot lifecycle/cache |
| `WorkspaceStorageWriter` | `workspace-storage.composition.ts` | document/manifest write adapter |
| `WorkspaceReadModelPort` | feature composition + `workspace-query.composition.ts` | feature read-model provider |
| `WORKSPACE_CACHE`, `WORKSPACE_JOURNAL` | `workspace-runtime.composition.ts` | runtime cache/journal binding |
| `READ_WORKSPACE_*` | `workspace-query.composition.ts` | query/read port binding |
| `CONFIGURE/TEST/SWITCH/RELOAD_WORKSPACE_STORAGE` | `workspace-storage.composition.ts` | storage inbound port binding |

`WorkspaceApiModule`은 runtime, storage, query, CQRS composition을 import하고, 외부로는 controller/handler/subscription dispatcher가 사용할 안정 token만 export한다.

Lifecycle 계획:

- `bootstrapOnStart`가 true이면 `WorkspaceStorageLifecycleService`가 `OnModuleInit`에서 storage status와 manifest sync readiness를 준비한다.
- Dapr subscription controller는 app 내부에서 Dapr SDK를 모르고 HTTP route payload를 CQRS command/query 또는 feature inbound port로 변환한다.
- CQRS handlers는 `composition/workspace-cqrs.composition.ts`가 등록하고, handler 내부는 app/feature inbound port token만 본다.
- Dapr sidecar readiness와 pub/sub subscription readiness는 `apps/infra/monitoring`의 smoke check에서 app health와 별도 항목으로 확인한다.

### 5-6. Dapr / infra runtime orchestration 계획

Dapr는 NestJS service 내부 module이 아니라 `apps/infra`가 관리하는 실행/연결 계층으로 둔다.
`team-api`, `workspace-api`는 실행 가능한 NestJS app과 Dapr HTTP route만 제공하고, sidecar spawn, component yaml, service topology, local orchestration, monitoring smoke check는 infra가 책임진다.

관리 대상:

- Dapr app id, app port, protocol, component path
- pub/sub, state store, binding component yaml
- declarative subscription yaml과 HTTP route mapping
- local/dev service spawn profile
- sidecar health, app health, subscription route smoke check
- build pipeline에서 실행할 monitoring/check job

목표 구조:

```text
apps/infra/
  dapr/
    components/
      local/
        pubsub.yaml
        statestore.yaml
      dev/
        pubsub.yaml
        statestore.yaml
    subscriptions/
      workspace-events.subscription.yaml
      team-events.subscription.yaml
    services.manifest.json
  local/
    spawn-profile.json
    run-dev.mjs
  monitoring/
    health-checks.mjs
    pipeline-smoke.mjs
    checks/
      app-health.check.ts
      dapr-sidecar.check.ts
      subscription-route.check.ts
      storage-config.check.ts

apps/services/team-api/
  app.module.ts
  main.ts
  composition/**
  adapters/inbound/http/**
  adapters/inbound/cqrs/**
  adapters/inbound/rsc/**

apps/services/workspace-api/
  app.module.ts
  main.ts
  composition/**
  adapters/inbound/http/**
  adapters/inbound/cqrs/**
  adapters/inbound/dapr/**
  adapters/inbound/rsc/**
```

규칙:

- `apps/services/service-mesh` package는 사용하지 않는다.
- `@dapr/dapr` import는 `team-api`, `workspace-api`, `team-collaboration`, `workspace-model`에서 금지한다.
- app service는 Dapr sidecar를 spawn하지 않는다. `nodemon.json`, `dapr run ...` 실행 profile은 `apps/infra/local/**`로 이동한다.
- `adapters/inbound/dapr/**`는 Dapr SDK adapter가 아니라 HTTP inbound adapter다. route payload를 app command/query 또는 feature inbound port input으로 변환한다.
- Dapr subscription은 가능한 한 declarative subscription yaml을 우선한다. NestJS controller는 YAML route가 호출할 HTTP endpoint만 제공한다.
- feature package는 Dapr, sidecar, component name, topic name을 모른다.
- service 간 invocation/pubsub이 필요하면 먼저 integration event contract와 inbound port를 feature/app composition에 정의하고, transport binding은 `apps/infra/dapr/**` manifest에서 연결한다.

`apps/infra/dapr/services.manifest.json` 후보:

```json
{
  "services": [
    {
      "id": "team-api",
      "appId": "app-team",
      "appPort": 3003,
      "protocol": "http",
      "healthPath": "/health"
    },
    {
      "id": "workspace-api",
      "appId": "app-workspace",
      "appPort": 3002,
      "protocol": "http",
      "healthPath": "/health",
      "subscriptionsPath": "/dapr/subscribe"
    }
  ]
}
```

Monitoring/check job 항목:

| Check | 대상 | 성공 기준 |
|---|---|---|
| service boot | `team-api`, `workspace-api` | process가 listen 상태이고 `/health`가 2xx |
| Dapr sidecar health | infra manifest의 app id | sidecar health endpoint 2xx |
| subscription endpoint | `workspace-api` | `/dapr/subscribe` 또는 declarative subscription route가 유효 |
| storage configuration status | `/admin/storage` | adapter 미설정이면 `current` 없음 + configured false, 설정됨이면 선택 adapter와 credential status 일치 |
| Notion adapter configured | team/workspace storage status | token + db id가 있을 때만 configured true |
| Obsidian adapter configured | team/workspace storage status | api url + api key가 있을 때만 configured true |

초기에는 Dapr를 필수 런타임 의존으로 만들지 않는다. local/dev에서는 NestJS app 단독 실행이 가능해야 하고, Dapr smoke는 `apps/infra` job에서 별도로 수행한다.

### 5-7. Runtime module export 정책

각 runtime module은 외부 Nest module이 사용할 수 있는 안정 token만 export한다.

Export 허용:

- app-local inbound port token
- feature inbound port token binding
- read model query token
- health/readiness token

Export 금지:

- concrete Notion/Obsidian adapter
- adapter factory
- storage session concrete class
- feature composition descriptor object
- feature 내부 use-case factory
- Dapr concrete client
- Dapr adapter class
- Dapr sidecar/runtime option object

### 5-8. Migration 순서

1. 기존 `TEAM_API_PROVIDERS`, `workspaceApiProviders`를 capability별 provider bundle로 분리한다.
2. `TeamRuntimeModule`, `WorkspaceRuntimeModule`을 만들고 기존 storage/query module을 import하는 얇은 wrapper로 시작한다.
3. `AppModule`이 runtime module 하나를 import하도록 정리한다.
4. storage runtime option provider를 capability composition 안에 둔다. 기본 adapter fallback은 제거한다.
5. Notion/Obsidian dynamic provider와 `NoStorageReader` fallback을 `team-storage.composition.ts`, `workspace-storage.composition.ts`에 고정한다.
6. `TeamProjectionReader`, `WorkspaceProjectionReader`의 순수 read-model 계산을 feature package로 이동한다.
7. `MissionOverlayService`, `PreparedGraphService`를 `workspace-model` feature runtime collaboration 객체로 이동한다.
8. Dapr subscription controller는 SDK나 shared service mesh token 없이 HTTP route adapter로 유지한다.
9. `apps/infra/dapr/**`에 component/subscription YAML 계획과 service manifest를 둔다.
10. `apps/infra/local/**`에 service spawn profile과 Dapr run orchestration을 둔다.
11. `apps/infra/monitoring/**`에 app health, Dapr sidecar, subscription route, storage configuration smoke check를 둔다.
12. lifecycle service를 추가해 storage readiness와 app readiness를 분리한다. Dapr sidecar readiness는 infra monitoring에서 분리 측정한다.
13. 헥사고날 위반과 Dapr import/export 위반은 폴더 이동이 아니라 fitness로 warning에서 error로 승격한다.

---

## 6. 단계별 실행 계획

### Phase 1. Public surface inventory

작업:

- `features/team-collaboration/index.ts`, `engine.ts`, `contracts.ts`, `commands.ts`, `server.ts`, `testing.ts` export를 분류한다.
- `features/workspace-model/index.ts`, `composition.ts`, `engine.ts`, `contracts.ts`, `commands.ts`, `server.ts`, `testing.ts` export를 분류한다.
- app service import 경로를 조사해 `general-inbound`, `composition`, `server-only`, `migration-surface` 사용처로 나눈다.

산출물:

- feature별 public API inventory 표
- migration surface 목록
- 신규 코드 import allowlist

완료 기준:

- 어떤 export가 최종 공개 API인지, 어떤 export가 migration surface인지 문서화된다.

### Phase 2. Inbound/read-model entry 추가

작업:

- `team-collaboration/inbound.ts`, `read-model.ts` 추가
- `workspace-model/inbound.ts`, `read-model.ts` 추가
- root `index.ts`는 당장 제거하지 않고 신규 entry를 먼저 안정화한다.
- package exports에 신규 subpath를 추가한다.

완료 기준:

- app service의 신규 import는 feature root보다 `inbound`/`read-model`을 우선 사용한다.
- 기존 root broad export는 migration surface로 표시된다.

### Phase 3. Composition descriptor 도입

작업:

- `team-collaboration/composition/index.ts` 추가
- `workspace-model/composition/index.ts` 추가
- NestJS와 무관한 composition dependency/descriptor contract를 정의한다.
- app service provider는 descriptor를 Nest provider token으로 변환한다.

완료 기준:

- app service는 feature 내부 `create*UseCase` factory를 직접 조립하지 않는다.
- composition subpath는 app NestJS provider/module 파일에서만 import된다.

### Phase 4. App-local use-case 이동

작업:

- `team-query.use-cases.ts`, `team-storage.use-cases.ts`를 feature application 후보와 app adapter 후보로 분리한다.
- `workspace-query.use-cases.ts`, `workspace-storage.use-cases.ts`를 feature application 후보와 app adapter 후보로 분리한다.
- feature/application use-case는 NestJS, HTTP DTO, concrete adapter를 import하지 않는다.

완료 기준:

- app service use-case 파일은 orchestration 로직보다 transport/token adaptation만 남긴다.
- 순수 feature 흐름은 feature/application으로 이동한다.

### Phase 5. Projection/read model boundary 정리

작업:

- `TeamProjectionReader` output을 feature read model과 HTTP DTO로 분리한다.
- `WorkspaceProjectionReader` output을 feature read model과 HTTP DTO로 분리한다.
- DTO 변환이 필요하면 app adapter에 `toTeamDto`, `toWorkspaceDto` 같은 명시적 mapper를 둔다.
- `MissionOverlayService`, `PreparedGraphService`는 app outbound adapter에서 제거하고 `workspace-model`의 application/composition runtime collaboration 객체로 이동한다.
- app CQRS query handler는 feature read port 또는 app-local DTO mapper만 호출한다.

완료 기준:

- feature read model은 transport contract에 의존하지 않는다.
- app service는 HTTP/RSC/CQRS DTO 변환 책임만 가진다.
- app `adapters/outbound/**`에는 feature read model 계산이나 mission runtime state가 남지 않는다.

### Phase 6. Public root 축소

작업:

- feature root `index.ts`를 feature id, inbound, read-model, composition facade 중심으로 축소한다.
- domain helper, use-case factory, outbound repository type은 root export에서 제거한다.
- 기존 소비자가 남아 있으면 migration subpath로만 접근하게 한다.

완료 기준:

- root `index.ts`에서 `domain/**`, `application/use-cases/**`, `adapters/**` 직접 export가 사라진다.

### Phase 7. Fitness governance 강화

초기 warning:

- feature 외부의 `domain/**` import
- app service의 feature use-case factory import
- app service controller/handler의 server-only subpath import
- root `index.ts` broad domain export
- app controller/handler의 feature composition import
- app controller/handler의 concrete storage adapter import
- Dapr concrete client가 controller/handler/use-case에 주입되는 경우
- NestJS module export가 concrete adapter/session/factory를 외부로 노출하는 경우
- `@dapr/dapr` import가 app service 또는 feature package에서 발견되는 경우

최종 error:

- domain/application의 runtime SDK import
- application의 adapter import
- app controller/handler의 concrete adapter import
- root export allowlist 위반
- 신규 코드의 migration surface import
- feature 간 domain deep import
- app controller/handler의 feature composition, feature server-only, feature domain deep import
- Dapr concrete client가 app service 또는 feature package에서 import되는 경우
- NestJS module export allowlist 위반
- provider bundle이 capability boundary를 넘어 unrelated provider를 직접 등록하는 경우
- feature package가 Dapr/NestJS/infra runtime component를 import하는 경우
- app service가 Dapr sidecar spawn, component YAML, monitoring smoke orchestration을 소유하는 경우

---

## 7. Fitness 후보

Feature fitness:

- `root-index-export-allowlist`
- `public-inbound-read-model-composition-exists`
- `application-no-adapter-import`
- `domain-no-transport-or-sdk-import`
- `root-no-domain-direct-export`
- `root-no-usecase-factory-export`
- `composition-no-nestjs-import`
- `server-subpath-adapter-only`

App fitness:

- `nestjs-module-export-allowlist`
- `controller-handler-import-boundary`
- `composition-bundle-capability-boundary`
- `runtime-module-imports-composition-only`
- `feature-composition-imports-composition-only`
- `dapr-sdk-import-app-service-feature-forbidden`
- `dapr-infra-files-outside-service-package`
- `subscription-controller-http-route-only`
- `dapr-component-name-from-infra-manifest`
- `no-dapr-in-feature-package`
- `controller-handler-no-feature-server-import`
- `controller-handler-no-concrete-adapter-import`
- `composition-only-feature-composition-import`
- `composition-no-domain-deep-import`
- `no-root-modules-providers-cqrs-controllers`
- `cqrs-domain-capability-layout`
- `app-usecase-no-transport-dto-leak-to-feature`
- `storage-session-writer-tester-projection-boundaries`
- `storage-no-default-adapter`
- `storage-unconfigured-uses-no-storage-reader`
- `feature-read-model-owns-projection`
- `workspace-runtime-state-in-feature`

---

## 8. 검증 계획

각 phase마다 다음 검증을 수행한다.

Team:

- `npm run typecheck --workspace=@collab/feature-team-collaboration`
- `npm run fitness --workspace=@collab/feature-team-collaboration`
- `npm run build --workspace=@collab/feature-team-collaboration`
- `npm run typecheck --workspace=@collab/app-team-api`
- `npm run fitness --workspace=@collab/app-team-api`

Workspace:

- `npm run typecheck --workspace=@collab/feature-workspace-model`
- `npm run fitness --workspace=@collab/feature-workspace-model`
- `npm run build --workspace=@collab/feature-workspace-model`
- `npm run typecheck --workspace=@collab/app-workspace-api`
- `npm run fitness --workspace=@collab/app-workspace-api`

Cross app:

- `npm run typecheck --workspace=@collab/app-web`
- `npm run fitness --workspace=@collab/app-web`

Infra / Dapr:

- `apps/infra/dapr/**` manifest와 subscription YAML을 정적 검증한다.
- `apps/infra/local/**` spawn profile이 `team-api`, `workspace-api` app id/port/health path를 포함하는지 확인한다.
- `apps/infra/monitoring/**` smoke check가 app health, Dapr sidecar health, subscription endpoint, storage configuration status를 분리해 확인한다.
- fitness에서 `@dapr/dapr` import가 `apps/services/team-api`, `apps/services/workspace-api`, `features/team-collaboration`, `features/workspace-model`에 없는지 확인한다.
- fitness에서 `nodemon.json`, `dapr run ...` local spawn 책임이 app service package에서 infra package로 이동했는지 확인한다.

---

## 9. 작업 분할 기준

작업은 네 모듈을 한 번에 크게 뒤집기보다, feature public surface를 먼저 고정하고 app service는 NestJS runtime module/provider graph를 통해 점진 정리한다.

### Slice 1. Inventory와 신규 entry 추가

범위:

- `team-collaboration` public export inventory 작성
- `workspace-model` public export inventory 작성
- `inbound.ts`, `read-model.ts`, `composition/index.ts` 빈 또는 재노출 중심 entry 추가
- package exports 추가

이 단계에서는 기존 root export를 제거하지 않는다.

검증:

- feature typecheck/build
- app typecheck

### Slice 2. App import 경로 전환

범위:

- `team-api` controller/handler/composition import를 `inbound`, `read-model`, composition-only 기준으로 정리
- `workspace-api` controller/handler/composition import를 같은 기준으로 정리
- server-only/migration surface import는 `composition/**`로 제한
- controller/handler에서 concrete storage adapter, Dapr client, feature domain deep import를 제거
- HTTP controllers are moved to `adapters/inbound/http/**`
- Dapr subscription controllers are moved to `adapters/inbound/dapr/**`
- CQRS command/query/handler files are grouped by domain capability under `adapters/inbound/cqrs/**`

검증:

- app typecheck/fitness
- app-web typecheck/fitness

### Slice 3. NestJS runtime module 도입

범위:

- `TeamRuntimeModule`, `WorkspaceRuntimeModule`을 `composition/**` 아래에서 관리한다.
- 기존 provider 배열을 runtime composition이 import하는 capability composition으로 쪼갠다.
- `AppModule`은 여러 capability module을 직접 import하지 않고 runtime composition module을 import한다.
- runtime option token과 lifecycle/readiness provider를 추가한다.
- root `modules/**`와 `providers/**`에는 source file을 남기지 않는다.

검증:

- runtime module export allowlist 확인
- 기존 HTTP/CQRS 동작 typecheck 확인

### Slice 4. Provider bundle과 app-local use-case 정리

범위:

- storage/query/settings/CQRS provider bundle을 capability별로 분리
- feature composition descriptor는 provider bundle에서 NestJS token으로 bind
- app-local pure use-case를 feature/application으로 이동
- `TeamProjectionReader`, `WorkspaceProjectionReader`의 read-model 계산과 HTTP DTO 변환을 분리
- storage tester/writer/settings storage를 feature outbound port 구현체로 명명

검증:

- feature application이 concrete adapter, SDK, HTTP DTO를 import하지 않는지 확인
- app service는 transport/token adaptation만 소유하는지 확인

### Slice 5. Dapr infra orchestration과 monitoring 분리

범위:

- `apps/infra/dapr/components/**`에 local/dev Dapr component YAML 계획을 둔다.
- `apps/infra/dapr/subscriptions/**`에 declarative subscription YAML 계획을 둔다.
- `apps/infra/dapr/services.manifest.json`에 app id, app port, protocol, health path를 둔다.
- `apps/infra/local/spawn-profile.json`과 `run-dev.mjs`가 service process와 Dapr sidecar를 spawn한다.
- app service의 `nodemon.json`, local spawn script, Dapr run command는 infra migration 대상으로 표시한다.
- `workspace-api/adapters/inbound/dapr/**`는 HTTP route adapter로 유지하고 Dapr SDK를 import하지 않는다.
- `apps/infra/monitoring/**`에 service boot, sidecar health, subscription endpoint, storage config status smoke check를 추가한다.
- ESLint 또는 fitness script로 `@dapr/dapr` import가 app service/feature package에 없는지 검증한다.

검증:

- app service typecheck는 Dapr sidecar 없이 통과한다.
- infra smoke는 Dapr sidecar health와 app health를 별도 실패 항목으로 보고한다.
- storage configuration status는 adapter 미설정 상태와 Notion/Obsidian configured 상태를 구분한다.
- app service/feature package에 `@dapr/dapr`, sidecar spawn script, Dapr component YAML이 없다.

### Slice 6. Root 축소와 fitness error 전환

범위:

- root `index.ts` broad export 제거
- migration surface import warning을 신규 코드 error로 전환
- domain/application deep import 금지 규칙 강화
- NestJS module export allowlist와 Dapr boundary rule을 error로 승격

검증:

- 네 모듈 typecheck/build/fitness
- app-web typecheck/fitness

---

## 10. 첫 작업 순서

바로 이어서 리팩토링을 시작한다면 다음 순서가 가장 안전하다.

1. feature public export inventory를 실제 파일 기준으로 작성한다.
2. `team-collaboration/inbound.ts`, `read-model.ts`, `composition/index.ts`를 추가하고 package exports를 연결한다.
3. 같은 작업을 `workspace-model`에 반복한다.
4. app service import 중 feature root/domain/application deep import를 신규 entry로 옮긴다.
5. typecheck가 깨지는 지점을 기준으로 inbound/read-model contract를 정교화한다.
6. provider/module 파일에서만 composition/server-only API를 쓰도록 정리한다.
7. `TeamRuntimeModule`, `WorkspaceRuntimeModule`을 얇은 wrapper로 도입한다.
8. provider 배열을 storage/query/settings/CQRS capability별 module로 분리한다.
9. app-local use-case 중 순수 feature 흐름을 feature/application으로 이동한다.
10. projection reader와 DTO mapper를 분리한다.
11. `MissionOverlayService`, `PreparedGraphService`를 `workspace-model` feature runtime collaboration 객체로 이동한다.
12. storage adapter default fallback을 제거하고 `NoStorageReader` 기반 unconfigured 상태를 고정한다.
13. `apps/infra/dapr/**`, `apps/infra/local/**`, `apps/infra/monitoring/**` 계획을 추가한다.
14. app service의 Dapr subscription controller는 HTTP route adapter로 유지하고 Dapr SDK import를 금지한다.
15. root export를 축소하고 fitness를 강화한다.

초기 작업에서 피해야 할 것:

- root export 제거를 먼저 진행하지 않는다. 소비자 import 전환이 끝나기 전에 제거하면 변경 범위가 불필요하게 커진다.
- NestJS runtime module 구조와 feature application 구조를 한 커밋에서 동시에 크게 바꾸지 않는다.
- Notion/Obsidian concrete adapter 코드를 feature application으로 옮기지 않는다. concrete adapter는 app outbound adapter 또는 feature adapters/outbound에 두고 application은 port만 본다.
- Dapr를 app service 내부 필수 런타임 의존으로 만들지 않는다. Dapr sidecar와 local spawn은 `apps/infra`에서 별도로 관리한다.
- 기존 storage schema 정리 작업과 public API 축소 작업을 같은 변경 단위로 섞지 않는다.

---

## 11. 완료 정의

완료 조건:

- `team-collaboration`과 `workspace-model`에 `inbound.ts`, `read-model.ts`, `composition/index.ts`가 있다.
- feature root `index.ts`는 broad domain/application barrel이 아니라 얇은 facade다.
- app controller/handler는 feature internal domain, use-case factory, concrete adapter를 import하지 않는다.
- app NestJS module/provider 파일만 feature composition/server-only API를 사용한다.
- `TeamRuntimeModule`, `WorkspaceRuntimeModule`이 capability module을 import하고 안정 token만 export한다.
- storage adapter 선택은 기본값 없이 dynamic provider로 처리되고, 미설정 상태는 `NoStorageReader`와 `current: undefined`로 표현된다.
- `TeamProjectionReader`, `WorkspaceProjectionReader`의 순수 projection 계산은 feature read model/application으로 이동한다.
- `MissionOverlayService`, `PreparedGraphService`는 app outbound adapter가 아니라 `workspace-model` feature runtime collaboration 객체로 배치된다.
- Dapr sidecar spawn, component/subscription YAML, service manifest, monitoring smoke check는 `apps/infra`가 관리한다.
- feature package와 app controller/handler는 concrete Dapr client를 모른다.
- storage/query/projection/test/writer 책임은 네 모듈에서 같은 명명 규칙으로 배치된다.
- feature application은 adapter-free이고 domain은 SDK/transport-free이다.
- 관련 typecheck, build, fitness가 통과한다.

비완료 조건:

- root `index.ts`가 domain mutation function, domain helper, use-case factory를 직접 export한다.
- app controller/handler가 `server.ts`, `domain/**`, `adapters/**`를 직접 import한다.
- feature application이 Notion/Obsidian/NestJS/HTTP DTO에 의존한다.
- app service가 feature 내부 use-case factory를 일반 application code에서 직접 import한다.
- Dapr concrete client가 feature package, controller, handler, app-local use-case에 직접 주입된다.
- runtime module이 concrete adapter/session/factory를 외부 module에 export한다.
- `@dapr/dapr`가 app service 또는 feature package에서 import된다.
- app service package가 Dapr sidecar spawn, component YAML, monitoring smoke orchestration을 소유한다.
- storage adapter가 설정되지 않았는데 Obsidian/Notion 기본값으로 암묵 선택된다.
- 신규 코드가 migration surface를 사용한다.
