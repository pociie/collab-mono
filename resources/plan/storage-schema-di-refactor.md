# Storage Schema & NestJS DI Refactor Plan

이 문서는 `apps/services/team-api`, `apps/services/workspace-api`, `features/team-collaboration`,
`features/workspace-model`, `services/team-contracts`, `services/workspace-contracts`,
`apps/web/react`에 흩어진 저장소 설정, 저장소 스키마, 저장소 타입, 저장소 로딩 책임을 정리하기 위한 실행 계획이다.

기준 문서:

- `typescript-design.md`
- `resources/skills/concept-modeling.md`
- `resources/skills/refactoring-guidelines.md`
- `resources/plan/service-app-responsibility-refactor.md`
- `resources/plan/module-responsibility-naming-refactor.md`

목표는 저장소별 조건문과 DTO 중복을 줄이고, NestJS 앱은 DI wiring만 담당하며,
실제 저장소 역할은 feature/application port와 adapter 구현으로 분리하는 것이다.

---

## 0. 현재 진단

### 0-1. 저장소 연결 상태 문제

현재 React 앱은 저장소 상태를 다음 두 서비스에서 동시에 읽는다.

- `GET /team-admin/storage`
- `GET /workspace-admin/storage`

`apps/web/react/src/application/resources/storage-status-resource.ts`는 두 응답을 병합하며,
`obsidianConfigured`와 `notionConfigured`를 양쪽 서비스의 AND 조건으로 계산한다.

문제:

- 한 서비스만 설정이 누락되어도 React에서는 전체 저장소가 미설정처럼 보인다.
- team/workspace 각각의 실패 원인이 UI와 타입에서 충분히 보존되지 않는다.
- 저장소 설정은 `.collab-storage.json` 같은 로컬 config 파일을 사용하지 않는다. 서비스는 환경변수/runtime option과 React admin API를 통해 주입된 현재 프로세스 메모리 상태만 사용한다.

### 0-2. Notion 문서 스키마 중복

`features/workspace-model/adapters/outbound/notion/workspace-notion.adapter.ts`의 문서 DB 스키마는 현재 다음 필드를 필수 또는 생성 대상으로 취급한다.

- `Title`
- `Type`
- `Category`
- `Status`
- `DueDate`
- `DocId`
- `TeamId`
- `Source`
- `SyncedAt`
- `manifest`
- `ProjectId`
- `WorkAreaId`

삭제 또는 정리 대상:

- `Title`: 실제 Notion title property는 `Name`을 canonical로 사용한다. `Title` 스키마 요구는 제거한다.
- `Type`: 문서 종류와 work area fallback 의미가 섞여 있다. 새 스키마와 새 읽기 경로에서 제거한다.
- `Category`: `WorkAreaId`와 중복된다. legacy fallback으로도 남기지 않고 새 adapter 읽기 경로에서 제거한다.
- `Source`: source는 adapter와 page id에서 계산 가능하다. 저장 필수 필드에서 제거한다.
- `SyncedAt`: Notion page의 edited time 또는 adapter sync timestamp로 계산 가능하다. 저장 필수 필드에서 제거한다.
- 오타/잔재 property: `anifest` 같은 잘못 생성된 필드는 마이그레이션 점검 대상으로만 둔다.

남길 canonical 문서 DB 필드:

- `Name`
- `DocId`
- `TeamId`
- `ProjectId`
- `WorkAreaId`
- `DueDate`
- `Status`
- `manifest`

### 0-3. Notion 팀 저장소 구조 불일치

현재 `TeamNotionAdapter`는 다음 흐름을 우선한다.

- YAML code block이 들어 있는 roster DB 탐색
- 단일 Teams DB의 page property fallback
- Documents DB의 `WorkAreaId` 또는 `Category` select option을 work area fallback으로 사용

하지만 실제 목표 저장소 구조는 정규화된 DB 조합에 가깝다.

- `Collab Teams`
- `Collab Users`
- `Collab Memberships`
- `Collab Projects`
- `Collab Personal Settings`
- 선택적으로 `Collab Work Areas`

문제:

- `TeamNotionAdapter`가 정규화 DB 묶음을 조립하는 port/adaptor로 설계되어 있지 않다.
- 팀, 사용자, 멤버십, 프로젝트, 작업영역의 생명주기가 한 팀 snapshot으로 함께 읽혀야 하는데 adapter 내부 fallback 흐름에 흩어져 있다.

### 0-4. 타입/계약 중복

중복 위치:

- `services/team-contracts/client/team-service-client.ts`
- `apps/web/react/src/application/resources/storage-status-resource.ts`
- `apps/web/react/src/pages/preset/panels/storage/types.ts`
- `apps/services/team-api/admin.controller.ts`
- `apps/services/workspace-api/admin.controller.ts`

문제:

- 저장소 상태, 테스트 결과, 설정 요청 DTO가 앱/React/contract에 중복 정의되어 있다.
- 테스트 결과의 `missingProperties`, `notionTypeOptions`, `foundDbId`는 workspace 구현 세부가 React 타입에 노출된 형태다.
- team/workspace status shape이 다르지만 이를 표현하는 공식 contract가 없다.

---

## 1. 목표 구조

### 1-1. 레이어 책임

| 레이어 | 책임 |
|---|---|
| `features/team-collaboration/domain` | Team, User, Membership, Project, WorkArea 저장 모델과 조립 규칙 |
| `features/team-collaboration/application` | 팀 저장소 조회/설정/검증 inbound use-case, outbound storage port |
| `features/team-collaboration/adapters/outbound/*` | Obsidian/Notion 저장소 adapter 구현 |
| `features/workspace-model/domain` | Document, Mission, Goal 저장 모델과 projection 규칙 |
| `features/workspace-model/application` | workspace 저장소 조회/설정/검증/use-case, outbound storage port |
| `features/workspace-model/adapters/outbound/*` | Obsidian/Notion 문서 저장소 adapter 구현 |
| `services/team-contracts` | Team HTTP DTO, storage status/test/configure contract |
| `services/workspace-contracts` | Workspace HTTP DTO, storage status/test/configure contract |
| `apps/services/team-api` | NestJS controller, module, provider wiring, runtime config adapter |
| `apps/services/workspace-api` | NestJS controller, CQRS adapter, module, provider wiring |
| `apps/web/react` | contract client 호출, UI 상태 표시, mutation orchestration |

### 1-2. NestJS DI 방향

NestJS 앱은 구체 저장소 class를 직접 new 하지 않는다.

목표 provider 흐름:

```text
Controller
  -> Application use-case token
    -> StorageRegistry / StorageGateway port
      -> Obsidian adapter or Notion adapter
        -> SDK/API client adapter
```

예시 token:

```typescript
export const TEAM_STORAGE_CONFIG = Symbol('TEAM_STORAGE_CONFIG');
export const TEAM_STORAGE_REGISTRY = Symbol('TEAM_STORAGE_REGISTRY');
export const READ_TEAM_STORAGE = Symbol('READ_TEAM_STORAGE');

export const WORKSPACE_STORAGE_CONFIG = Symbol('WORKSPACE_STORAGE_CONFIG');
export const WORKSPACE_STORAGE_REGISTRY = Symbol('WORKSPACE_STORAGE_REGISTRY');
export const READ_WORKSPACE_STORAGE = Symbol('READ_WORKSPACE_STORAGE');
```

규칙:

- controller는 repository 구현체를 직접 주입받지 않는다.
- handler/use-case는 port token에 의존한다.
- adapter 선택은 `StorageRegistry` 또는 `StorageAdapterFactory` 한 곳으로 모은다.
- Notion/Obsidian SDK client는 adapter 내부 또는 adapter 전용 provider에서만 생성한다.
- API key/token은 plan 문서와 테스트 fixture에 기록하지 않는다.

### 1-3. Use-case 이름

`typescript-design.md`에 맞춰 use-case는 `conduct()`를 가진 inbound port로 표현한다.

Team 후보:

- `ReadTeamStorageStatus`
- `ConfigureTeamStorage`
- `TestTeamStorage`
- `SwitchTeamStorage`
- `ReloadTeamStorage`
- `ReadTeamSnapshot`

Workspace 후보:

- `ReadWorkspaceStorageStatus`
- `ConfigureWorkspaceStorage`
- `TestWorkspaceStorage`
- `SwitchWorkspaceStorage`
- `ReloadWorkspaceStorage`
- `ReadWorkspaceSnapshot`
- `CreateWorkspaceDocument`
- `SyncWorkspaceManifests`

---

## 2. Canonical 저장소 계약

### 2-1. Storage status contract

contract 패키지에 공통 shape을 둔다.

```typescript
export type StorageAdapterKind = 'obsidian' | 'notion';

export interface StorageEndpointStatusDto {
  service: 'team' | 'workspace';
  current: StorageAdapterKind;
  available: StorageAdapterKind[];
  configured: Record<StorageAdapterKind, boolean>;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}
```

React는 두 응답을 다음 형태로 병합한다.

```typescript
export interface MergedStorageStatusDto {
  current: StorageAdapterKind;
  available: StorageAdapterKind[];
  endpoints: {
    team: StorageEndpointStatusDto;
    workspace: StorageEndpointStatusDto;
  };
  configured: Record<StorageAdapterKind, boolean>;
  counts: {
    teams?: number;
    documents?: number;
  };
  errors: string[];
}
```

완료 기준:

- React-local `ServiceStorageStatus`, `MergedStorageStatus` 직접 정의를 제거한다.
- `services/team-contracts`와 `services/workspace-contracts` 중복 DTO를 contract export로 통일한다.
- UI는 team/workspace 설정 상태를 따로 표시할 수 있다.

### 2-2. Storage test contract

저장소 테스트 결과는 구현 세부 필드가 아니라 진단 코드 중심으로 통일한다.

```typescript
export interface StorageTestDiagnosticDto {
  code: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
  target?: string;
}

export interface StorageTestResultDto {
  ok: boolean;
  adapter: StorageAdapterKind;
  service: 'team' | 'workspace';
  itemCount?: number;
  discovered?: Record<string, string>;
  diagnostics: StorageTestDiagnosticDto[];
}
```

삭제 대상:

- React가 직접 해석하는 `missingProperties`
- React가 직접 해석하는 `notionTypeOptions`
- workspace 전용 `foundDbId`, `isNewDb` 필드

대체:

- `discovered.documentsDbId`
- `discovered.teamsDbId`
- `diagnostics[]`

---

## 3. Notion 스키마 정리

### 3-1. 문서 DB canonical schema

`WorkspaceNotionAdapter`의 `REQUIRED_PROPERTIES`, `EXPECTED_PROPERTY_TYPES`, `DB_PROPERTY_DEFINITIONS`를 다음 기준으로 축소한다.

남길 필드:

| 필드 | 타입 | 설명 |
|---|---|---|
| `Name` | title | Notion page title |
| `DocId` | rich_text | 앱 내부 문서 ID |
| `TeamId` | rich_text 또는 select migration 후 rich_text | 팀 ID |
| `ProjectId` | rich_text | 프로젝트 ID |
| `WorkAreaId` | select | 작업영역 ID |
| `DueDate` | date | 마감일 |
| `Status` | select | 문서 상태 |
| `manifest` | files | sidecar YAML |

완전히 제거할 필드:

- `Title`
- `Type`
- `Category`
- `Source`
- `SyncedAt`

읽기 경로도 `Category`와 `Type` fallback을 제거한다.

변경 전:

```typescript
const docType = selectName(props, 'Type');
const workAreaId =
  selectName(props, 'WorkAreaId') || selectName(props, 'Category') || docType;
```

변경 후:

```typescript
const workAreaId = selectName(props, 'WorkAreaId');
if (!workAreaId) continue;
```

완료 기준:

- 신규 DB 생성 시 `Title`, `Type`, `Category`, `Source`, `SyncedAt`가 생성되지 않는다.
- 기존 DB에 해당 필드가 있어도 읽기 로직이 사용하지 않는다.
- `checkSchema()`와 `ensureSchema()`가 제거 대상 필드를 누락으로 보고하지 않는다.
- `anifest` 같은 오타 필드는 자동 생성하지 않고 진단에만 표시한다.

### 3-2. Notion Team normalized DB reader

`TeamNotionAdapter`를 정규화 DB reader로 재구성한다.

필요 port:

```typescript
export interface TeamStorageReader {
  readSnapshot(): Promise<TeamStorageSnapshot>;
  testConnection(input: StorageTestInput): Promise<StorageTestResult>;
}
```

Notion reader 책임:

- `Collab Teams`에서 team rows 읽기
- `Collab Users`에서 user rows 읽기
- `Collab Memberships`에서 membership rows 읽기
- `Collab Projects`에서 project rows 읽기
- `Collab Work Areas`가 있으면 work area rows 읽기
- work area DB가 없으면 `WorkspaceNotionAdapter`의 문서 DB를 보지 않는다

삭제할 fallback:

- Documents DB의 `Category` option을 work area catalog로 사용하는 흐름
- YAML roster DB 자동 탐색을 기본 경로로 사용하는 흐름

legacy 지원 판단:

- legacy YAML roster는 별도 `LegacyTeamNotionRosterReader`로 분리하고 기본 registry에는 넣지 않는다.
- 필요 시 migration command에서만 명시적으로 호출한다.

완료 기준:

- Notion team 로딩은 정규화 DB 묶음으로 팀/프로젝트/멤버십을 조립한다.
- Documents DB schema와 Team DB schema가 서로 의존하지 않는다.
- `Category`/`Type` 제거가 팀 work area 로딩을 깨뜨리지 않는다.

---

## 4. Team API 리팩토링

### 4-1. 현재 문제

`apps/services/team-api/store`는 다음 책임을 동시에 가진다.

- 저장소 설정 파일 읽기/쓰기
- Notion/Obsidian adapter 선택
- team snapshot reload/cache
- bootstrap validation
- personal/plugin settings 저장소 접근

### 4-2. 목표 구조

```text
apps/services/team-api/
  app.module.ts
  admin.controller.ts
  team.controller.ts
  modules/
    team-storage.module.ts
  providers/
    team-storage.tokens.ts
    team-storage.providers.ts
  adapters/
    local-storage-config.adapter.ts
```

feature package:

```text
features/team-collaboration/
  application/
    ports/inbound/read-team-storage-status.ts
    ports/inbound/configure-team-storage.ts
    ports/inbound/test-team-storage.ts
    ports/inbound/reload-team-storage.ts
    ports/outbound/team-storage-reader.ts
    ports/outbound/team-storage-config-store.ts
    use-cases/create-team-storage-use-cases.ts
  adapters/outbound/
    obsidian/team-obsidian-storage-reader.ts
    notion/team-notion-storage-reader.ts
```

### 4-3. 단계

1. `StorageConfigService`를 app runtime adapter로 유지하되 application port `TeamStorageConfigStore`를 구현하게 한다.
2. `TeamReadRepository`의 adapter 선택과 reload 흐름을 `features/team-collaboration/application` use-case로 이동한다.
3. `TeamReadRepository`는 일시적으로 compatibility facade로 남기고 controller는 새 inbound use-case token을 주입받게 바꾼다.
4. `TeamNotionAdapter`를 normalized DB reader와 legacy reader로 분리한다.
5. `TEAM_API_PROVIDERS`를 token 기반 provider 배열로 바꾸고 `TeamStorageModule`을 도입한다.
6. compatibility facade가 더 이상 참조되지 않으면 제거한다.

완료 기준:

- `admin.controller.ts`는 저장소 config/reload/test 로직을 직접 알지 않는다.
- `team-read.repository.ts`에서 `new TeamObsidianAdapter`, `new TeamNotionAdapter`가 사라진다.
- adapter 선택 분기는 registry 한 곳에만 있다.
- team-api fitness가 app 내부 저장소 SDK 직접 import 금지를 검증한다.

---

## 5. Workspace API 리팩토링

### 5-1. 현재 문제

`WorkspaceReadRepository`가 다음 책임을 동시에 가진다.

- 저장소 adapter 선택
- snapshot cache
- storage status 생성
- Notion schema ensure/test
- Obsidian vault init/test
- document creation
- manifest sync
- mission deploy/extraction side-effect write
- workspace projection lookup

### 5-2. 목표 구조

```text
apps/services/workspace-api/
  modules/
    workspace-storage.module.ts
  providers/
    workspace-storage.tokens.ts
    workspace-storage.providers.ts
  adapters/
    local-workspace-storage-config.adapter.ts
```

feature package:

```text
features/workspace-model/
  application/
    ports/inbound/read-workspace-storage-status.ts
    ports/inbound/configure-workspace-storage.ts
    ports/inbound/test-workspace-storage.ts
    ports/inbound/reload-workspace-storage.ts
    ports/inbound/create-workspace-document.ts
    ports/outbound/workspace-storage-reader.ts
    ports/outbound/workspace-storage-writer.ts
    ports/outbound/workspace-storage-config-store.ts
    use-cases/create-workspace-storage-use-cases.ts
  adapters/outbound/
    obsidian/workspace-obsidian-storage-adapter.ts
    notion/workspace-notion-storage-adapter.ts
```

### 5-3. 단계

1. `WorkspaceStorageConfigService`를 application port 구현체로 감싼다.
2. `WorkspaceReadRepository`에서 storage status 생성과 snapshot cache를 `WorkspaceStorageSession` 또는 `WorkspaceStorageSnapshotCache` 협력 객체로 분리한다.
3. CQRS command/query handler는 repository 구현이 아니라 inbound use-case token을 주입받게 바꾼다.
4. Notion schema 로직에서 `Title`, `Type`, `Category`, `Source`, `SyncedAt`를 제거한다.
5. `WorkspaceNotionAdapter`의 read path에서 `Category`/`Type` fallback을 제거한다.
6. manifest sync와 document creation은 writer port로 분리한다.
7. `WorkspaceReadRepository` compatibility facade를 제거한다.

완료 기준:

- `workspace-command.handlers.ts`가 concrete repository를 직접 호출하지 않는다.
- `WorkspaceReadRepository`에서 Notion/Obsidian concrete adapter 생성이 사라진다.
- `workspace-api` module provider는 token wiring만 담당한다.
- workspace-api fitness가 `@notionhq/client`, Obsidian SDK/client 직접 import 금지를 검증한다.

---

## 6. React 저장소 화면 정리

### 6-1. 목표

React는 저장소별 내부 스키마를 알지 않는다.

변경:

- `StorageTestResult` local interface 제거
- `ServiceStorageStatus` local interface 제거
- `MergedStorageStatus` local interface 제거
- contract DTO import로 대체
- team/workspace endpoint 상태를 개별 표시
- Notion schema missing property를 UI에서 필드별로 해석하지 않고 diagnostic list로 표시

### 6-2. UX 기준

저장소 카드 상태는 다음 기준으로 계산한다.

| 상태 | 조건 |
|---|---|
| `active` | team과 workspace의 `current`가 같은 adapter이고 둘 다 configured |
| `ready` | team과 workspace가 둘 다 configured |
| `partial` | 한쪽만 configured |
| `unconfigured` | 둘 다 unconfigured |
| `error` | 한쪽 이상의 endpoint에 error diagnostic 존재 |

완료 기준:

- 저장소 설정 화면에서 "팀 서비스", "워크스페이스 서비스" 상태가 분리되어 보인다.
- Notion/Obsidian test 결과는 diagnostic 중심으로 표시된다.
- 저장 후 refresh/reload 실패 시 어느 endpoint가 실패했는지 보존된다.

---

## 7. 실행 순서

### Phase 1. Contract 고정

작업:

- storage status/test/configure DTO를 contract 패키지에 정의한다.
- React와 app controller의 local DTO를 contract import로 교체한다.
- 기존 응답 shape과 새 응답 shape을 동시에 지원하는 parser를 둔다.

검증:

- `npm run typecheck -- --pretty false` 또는 package별 typecheck
- React storage panel compile

### Phase 2. Notion 문서 스키마 축소

작업:

- `WorkspaceNotionAdapter` canonical schema에서 `Title`, `Type`, `Category`, `Source`, `SyncedAt` 제거
- `fetchDocs()`와 `syncAllManifests()`에서 `Category`/`Type` fallback 제거
- `Name` title property 기준으로 생성/조회 정렬
- schema check result를 diagnostic DTO로 변환

검증:

- 기존 DB에 제거 대상 필드가 있어도 읽기 성공
- 새 DB 생성 시 제거 대상 필드 미생성
- `WorkAreaId` 없는 page는 skip diagnostic 처리

### Phase 3. Team Notion normalized reader

작업:

- 정규화 DB별 reader 객체 도입
- Teams/Users/Memberships/Projects/WorkAreas 조립 use-case 작성
- legacy YAML roster reader 분리
- Documents DB work area fallback 제거

검증:

- Notion에서 team count, project count, membership count가 Obsidian normalized settings와 같은 의미로 로드된다.
- `Category`/`Type` 없이 work area catalog가 구성된다.

### Phase 4. Team API DI 전환

작업:

- `TeamStorageModule` 추가
- token 기반 provider 추가
- controller가 inbound use-case token을 주입받게 변경
- `TeamReadRepository` compatibility 제거 준비

검증:

- `/admin/storage`
- `/admin/storage/test`
- `/admin/storage/configure`
- `/admin/storage/reload`
- `/team/navigation`
- `/team/workspace-context`

### Phase 5. Workspace API DI 전환

작업:

- `WorkspaceStorageModule` 추가
- CQRS handler가 inbound use-case token을 주입받게 변경
- snapshot cache와 writer port 분리
- repository compatibility 제거 준비

검증:

- `/admin/storage`
- `/admin/storage/test`
- `/admin/storage/configure`
- `/admin/storage/reload`
- `/workspace/workspace-data`
- `/workspace/project-snapshot`
- `/workspace/documents`

### Phase 6. React 상태/설정 UX 전환

작업:

- contract DTO import
- endpoint별 status 표시
- diagnostic rendering
- 저장 후 reload/refresh 흐름에서 endpoint별 error 보존

검증:

- 저장소 미설정 상태
- Obsidian만 configured
- Notion만 configured
- team만 실패
- workspace만 실패
- 양쪽 성공

### Phase 7. 삭제와 fitness

작업:

- compatibility facade 제거
- local DTO 제거
- 제거 대상 Notion field 참조 제거
- fitness rule 추가

fitness 후보:

- `workspace-notion.adapter.ts`에 `Category`/`Type` fallback 금지
- `WorkspaceNotionAdapter` schema에 `Title` 금지
- app service 내부에서 Notion SDK 직접 import 금지
- app service 내부에서 Obsidian API client 직접 import 금지
- React storage panel local DTO 금지

---

## 8. 테스트 계획

### 8-1. Characterization tests

리팩토링 전 현재 동작을 고정한다.

- Obsidian normalized settings를 TeamStoreRecord로 조립한다.
- Obsidian document directory를 WorkspaceStoreSnapshot으로 조립한다.
- Notion document DB에서 `WorkAreaId` 기준으로 문서를 읽는다.
- `Category`/`Type`만 있고 `WorkAreaId`가 없는 Notion page는 신규 경로에서 제외된다.

### 8-2. Unit tests

- `TeamStorageRegistry` adapter 선택
- `WorkspaceStorageRegistry` adapter 선택
- `ConfigureTeamStorage` use-case
- `ConfigureWorkspaceStorage` use-case
- Notion schema check diagnostic 변환
- React merged status selector

### 8-3. Integration smoke

민감한 인증값은 환경변수로만 주입한다.

- Obsidian ping
- Obsidian team count
- Obsidian document count
- Notion token auth
- Notion normalized DB discovery
- Notion documents DB schema check
- React dev proxy status endpoint

---

## 9. 마이그레이션 정책

### 9-1. Notion 제거 필드

앱은 제거 대상 필드를 자동 삭제하지 않는다.

이유:

- Notion property 삭제는 사용자 데이터 손실 가능성이 있다.
- 기존 페이지와 외부 뷰가 해당 필드를 참조할 수 있다.

대신:

- 앱은 `Title`, `Type`, `Category`, `Source`, `SyncedAt`를 읽지 않는다.
- schema diagnostic에 "unused property"로 표시할 수 있다.
- 별도 수동 migration 문서에서 삭제 여부를 안내한다.

### 9-2. 저장소 인증값

- plan, test fixture, markdown 문서에 실제 token/key를 기록하지 않는다.
- 저장소 인증값을 로컬 런타임 파일에 기록하지 않는다. 필요한 초기값은 환경변수나 infra secret/runtime option으로 주입한다.
- 노출된 token/key는 재발급 후 교체한다.

---

## 10. 완료 정의

### 10-1. 현재 반영 상태

완료된 항목:

- `services/team-contracts`에 공통 storage status/test DTO를 추가하고 React storage panel과 app admin endpoint가 이를 사용한다.
- React storage 화면은 team/workspace endpoint 상태를 분리해서 병합하고, storage test 결과를 diagnostic 중심으로 표시한다.
- `WorkspaceNotionAdapter`의 canonical 문서 schema에서 `Title`, `Type`, `Category`, `Source`, `SyncedAt`를 제거했다.
- `WorkspaceNotionAdapter`의 문서 읽기 경로와 manifest sync 경로에서 `Category`/`Type` fallback을 제거했다.
- `TeamNotionAdapter`는 `Collab Teams`, `Collab Users`, `Collab Memberships`, `Collab Projects`, 선택적 `Collab Work Areas`를 우선 읽는 normalized DB 경로를 사용한다.
- legacy YAML roster/property fallback은 `LegacyTeamNotionRosterReader`로 분리했고 기본 `TeamNotionAdapter` 경로에서는 호출하지 않는다.
- team Notion work area 로딩에서 Documents DB의 `Category`/`Type` fallback을 제거했다.
- workspace Notion schema check 내부 명칭을 `WorkAreaId` 기준의 `workAreaOptions`, `missingPropertyNames`로 정리했다.
- `TeamStorageModule`, `WorkspaceStorageModule`을 추가하고 저장소 admin controller/CQRS handler가 NestJS DI token 기반 use-case를 주입받도록 전환했다.
- app service repository에서 concrete Notion/Obsidian adapter 직접 생성을 제거하고 adapter factory provider로 모았다.
- `TeamStorageSession`, `WorkspaceStorageSession`을 추가해 reload/cache/status 책임을 compatibility repository 밖으로 분리했다.
- `TeamProjectionReader`, `WorkspaceProjectionReader`를 추가해 navigation/dashboard/workspace data 조회 projection을 storage repository 밖으로 분리했다.
- `TeamReadRepository`, `WorkspaceReadRepository`를 역할별 협력 객체로 분해한 뒤 `TeamStorageRepository`, `WorkspaceStorageRepository` facade까지 제거했다.
- `team.controller.ts`와 workspace query handlers가 조회용 use-case token을 주입받도록 전환해 storage repository 직접 의존을 제거했다.
- `TeamStorageTester`, `WorkspaceStorageTester`를 추가해 storage test 로직을 storage repository 밖으로 분리했다.
- `TeamAgentSettingsStorage`를 추가해 team agent settings read/write 책임을 storage repository 밖으로 분리했다.
- `WorkspaceStorageWriter`를 추가해 workspace document 생성, manifest sync, sidecar write 책임을 storage repository 밖으로 분리했다.
- storage status 외부 계약과 app 내부 storage status는 범용 `itemCount`를 사용한다.
- feature RSC storage config 포트도 `itemCount`로 정리해 `teamCount` 호환 필드를 제거했다.
- fitness rule을 추가해 제거 대상 Notion schema field, React local legacy DTO, 기본 Team Notion reader의 legacy roster fallback, app service storage SDK 직접 의존, HTTP/CQRS entrypoint의 repository 직접 의존을 막는다.

남은 후속 항목:

- repository facade는 제거됐다. 후속 단계는 feature/application 패키지 안에 storage/query use-case factory를 더 많이 끌어올려 app provider가 DI wiring만 하도록 정리하는 것이다.

완료 조건:

- Obsidian 저장소에서 team/workspace 데이터가 React 앱에 로드된다.
- Notion 저장소에서 `Title`, `Type`, `Category` 없이 문서가 로드된다.
- `TeamNotionAdapter`는 정규화 DB 묶음을 기본 경로로 사용한다.
- team-api와 workspace-api controller/handler는 concrete 저장소 adapter에 직접 의존하지 않는다.
- 저장소 status/test/configure DTO가 contract 패키지로 통일된다.
- React 저장소 화면이 endpoint별 설정/오류 상태를 표시한다.
- `npm run typecheck`와 관련 fitness가 통과한다.

비완료 조건:

- `Category` 또는 `Type` fallback이 신규 읽기 경로에 남아 있다.
- `Title` property가 Notion schema required/create list에 남아 있다.
- app service 내부에서 Notion/Obsidian adapter를 직접 생성한다.
- React storage panel이 workspace 내부 schema field를 직접 해석한다.
