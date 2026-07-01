# Workspace

`features/workspace-model`는 문서에서 Mission을 만들고, Mission의 Goal과 워크플로우 실행
상태를 조회하는 작업 공간 도메인을 담당한다.

기존의 document, mission, goal 관심사는 이 package 안에서 하나의 사용자 흐름으로
통합되어 있다. Web 페이지는 과거 package 이름을 직접 참조하지 않고
`@collab/feature-workspace`의 공개 진입점을 사용한다.

## 책임

- 문서를 엔진이 사용할 수 있는 구조로 컴파일
- 문서의 anchor를 기준으로 Mission draft 생성 및 저장
- Mission과 Goal의 실행 상태, 산출물, 조정 요청을 workspace view model로 투영
- Agent workflow 실행 상태를 Web UI가 소비할 수 있는 view model로 투영
- workspace cache, event listener, report evidence flush 조합

다음 책임은 이 feature에 포함하지 않는다.

- 팀 구성원과 프로젝트 배속: `features/team-collaboration`
- 에이전트 정의와 workflow preset: `features/agent-runtime`
- 채팅 채널과 AI 상호작용: `features/conversation`
- 보고서와 trace 저장: `services/reporting`, `services/provenance`

## 공개 진입점

| import | 역할 |
|---|---|
| `@collab/feature-workspace-model` | feature id와 public entry namespace |
| `@collab/feature-workspace-model/inbound` | stable inbound port contract |
| `@collab/feature-workspace-model/read-model` | serializable read-model contract |
| `@collab/feature-workspace-model/composition` | concept composition factories and role ports |

root, inbound, read-model, composition 이외의 public subpath는 공개하지 않는다.
NestJS, RSC, HTTP, Dapr 조립은 app component adapter가 소유한다.

## Dashboard 조회 계약

현재 공개된 Dashboard 관련 projection은 다음과 같다.

- `Mission`
- `Document`
- `GoalWorkspace`
- `MissionGoalsWorkspace`
- `createGoalWorkspace`
- `createMissionGoalsWorkspace`

`createMissionGoalsWorkspace`는 하나의 `missionId`와 준비된 document graph를 입력받아
해당 Mission의 Goal 상태를 반환한다. 여러 문서와 여러 Mission을 한 번에 조회하는
Dashboard 전용 query는 아직 공개되어 있지 않다.

Dashboard server rendering이 독립 런타임을 사용할 때는 다음 세 단계를 구분한다.

1. `apps/components/workspace-api`가 feature Composition Root를 호출한다.
2. `@collab/app-workspace-api/read-model`의 직렬화 가능한 DTO로 프로세스 경계를 넘는다.
3. Web의 Server Component가 페이지 전용 Dashboard view model로
   변환한다.

Dashboard 전체 목록이 필요해지면 테스트 fixture를 Web에서 import하지 않는다.
대신 workspace application port와 runtime service 계약에 명시적인 overview query를
추가한다.

## Feature capsule과 server-rendering 경계

```text
apps/components/workspace-api/adapters/inbound/server-rendering/entry.tsx
├── workspace service HTTP client
├── team service HTTP client
└── workspace-api 소유 server component factory
```

- Feature: domain, use case, inbound schema, 재사용 가능한 동기 React 표현 소유
- Runtime service: Composition Root 호출, 요청 검증, DTO 직렬화
- 실행 앱: URL, 인증, 환경 변수, service client와 server component adapter 조립
- Web client: server component payload 소비, drag, resize, collapse와 localStorage 상태 관리

Server와 Client 경계를 넘는 값은 직렬화 가능한 데이터 또는 React Server Component
payload여야 한다. repository, engine session, callback 같은 실행 객체는 Client
Component props로 전달하지 않는다.

core는 `fetch`, `process.env`, `@collab/service-*`를 import하지 않는다. service client와
server-rendering 조립은 app component adapter에서 처리한다.

## Inbound schema 계약

Command schema는 `application/ports/inbound/`에 위치한다. 각 계약은 안정적인 ID와
Zod schema를 가지며, transport adapter는 `bindInbound`로 handler와 결합한다.

```typescript
const createDraft = bindInbound(
  CreateMissionDraftContract,
  input => useCase.conduct(input),
);

await createDraft(rawPayload);
```

검증 전 입력은 `unknown`, 검증 후 handler 입력은 schema에서 추론된 타입이다.
`npm run build`는 계약 registry로부터
`dist/contracts/inbound.schema.json`을 생성하므로 HTTP 또는 message protocol
명세와 application 입력 타입이 같은 원본을 사용한다.

## Pipeline 검증

| config | 포함 범위 |
|---|---|
| `tsconfig.json` | feature 전체 소스 타입 검사 |
| `package.json#exports` | 외부 공개 subpath |
| `package.json#collab.moduleBoundary.publicExports` | fitness가 검증할 공개 표면 메타데이터 |

`npm run typecheck`는 단일 TypeScript 설정으로 검사한다. 구조 fitness 검사는
`package.json`의 공개 표면 메타데이터와 실제 exports가 일치하는지 확인하고,
application의 adapter 역참조와 matching service package 의존을 차단한다.

## 주요 구조

```text
features/workspace-model/
├── domain/
│   ├── document.ts
│   ├── mission.ts
│   ├── goal-workspace.ts
│   └── view-model/
├── application/
│   ├── ports/
│   │   ├── inbound/        # use-case port + protocol schema
│   │   └── outbound/       # runtime이 구현할 reader/repository
│   ├── use-cases/
│   └── workspace-cache.ts
├── adapters/
│   ├── inbound/
│   │   ├── event/
│   │   └── graphql/
│   └── outbound/
├── composition/            # public composition entry + concept composition modules
├── index.ts
├── inbound.ts
└── read-model.ts
```
