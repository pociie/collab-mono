# Collab 애플리케이션 문서

Collab은 문서 기반 작업 공간에서 미션을 만들고, AI 에이전트 워크플로우를 실행하며, 실행 결과와 품질 신호를 추적하는 협업 애플리케이션입니다. 이 저장소는 웹 UI, 백엔드 런타임 서비스, 도메인 feature package, 계약 package, 엔진 package를 하나의 TypeScript 모노레포로 관리합니다.

## 핵심 목표

- 사용자가 작업 문서나 대화에서 미션과 목표를 만들 수 있게 한다.
- 채팅 인터페이스를 통해 오케스트레이터와 전문 에이전트가 협업하도록 한다.
- 에이전트 정의, 워크플로우 선언, 실행 정책, 품질 지표를 명시적인 도메인 모델로 관리한다.
- 실행 이력, 보고서, provenance, 품질 관찰 데이터를 서비스 경계별로 분리해 추적한다.
- 웹 프론트엔드는 프레임워크 독립 계약 레이어와 React 구현체를 분리해 유지한다.

## 저장소 구조

```text
Collab/
├── apps/
│   ├── web/
│   │   ├── shared/              # 프레임워크 독립 라우팅, 레이아웃, 디자인 토큰 계약
│   │   ├── react/               # React 기반 웹 앱 구현체
│   │   └── metrix-observer/     # 품질/관찰 보조 UI
│   └── services/
│       ├── chat-gateway/        # 채팅 WebSocket, AI 실행 라우팅, 승인 워크플로우
│       ├── workspace-api/       # Workspace feature 런타임 API
│       ├── team-api/            # 팀/개인 설정 API
│       ├── report/              # 보고서 서비스 앱
│       ├── provenance-app/      # 실행 근거와 추적 서비스 앱
│       └── plugin-catalog-app/  # 플러그인 카탈로그 서비스 앱
├── features/
│   ├── conversation/            # 채팅, 입력 구성, 실행 조정 도메인
│   ├── workspace-model/         # 문서, 미션, 목표, workspace view model 도메인
│   ├── agent-runtime/           # 에이전트 정의, 워크플로우 선언, 품질 루프 도메인
│   └── team-collaboration/      # 팀 협업 도메인
├── services/
│   ├── workspace-contracts/     # Workspace API 계약
│   ├── team-contracts/          # Team API 계약
│   ├── reporting/               # 보고서 도메인/서비스 패키지
│   ├── provenance/              # provenance 도메인/서비스 패키지
│   └── plugin-catalog/          # 플러그인 카탈로그 도메인/서비스 패키지
├── engine/                      # 프롬프트, 그래프, AST 등 실행 엔진 기반 패키지
├── plugins/                     # 플러그인 관련 리소스
├── resources/                   # fixture, 보조 문서, 실행 리소스
└── docs/                        # 사람이 읽는 제품/개발 문서
```

## 주요 애플리케이션 흐름

### 1. Workspace에서 미션을 만든다

`features/workspace-model`은 문서와 미션, 목표를 하나의 작업 공간 흐름으로 묶습니다. 문서 그래프를 기반으로 Mission draft를 만들고, Goal 실행 상태와 산출물을 Workspace view model로 투영합니다.

관련 경계:

- 도메인과 use case: `features/workspace-model`
- 런타임 API: `apps/services/workspace-api`
- 계약 package: `services/workspace-contracts`
- 웹 표시: `apps/web/react`

### 2. 채팅으로 AI 실행을 요청한다

`features/conversation`은 채팅 채널, 입력 구성, 메시지 이력, 실행 조정 흐름을 담당합니다. 채널 모드에 따라 realtime, comment, sequential, concurrent 실행 방식을 조립합니다.

관련 경계:

- 도메인과 use case: `features/conversation`
- WebSocket gateway: `apps/services/chat-gateway`
- 웹 채팅 클라이언트: `apps/web/react/src/lib/chat-client`

### 3. 에이전트 런타임이 워크플로우를 수행한다

`features/agent-runtime`은 에이전트 정의, 워크플로우 선언, 실행 정책, handoff, 품질 관찰과 개선 루프를 관리합니다. Chat Gateway는 사용자 요청과 런타임 컨텍스트를 조립해 적절한 에이전트 워크플로우로 전달합니다.

관련 경계:

- 에이전트 도메인: `features/agent-runtime`
- 실행 조립: `apps/services/chat-gateway/application/use-cases/chat-prompt`
- 런타임 artifact: `apps/services/chat-gateway/adapters/outbound/agent-artifact`

### 4. 결과와 근거를 추적한다

보고서와 provenance는 실행 결과, 근거, 관찰 데이터를 별도 서비스 경계로 분리합니다. 품질 관찰은 agent-runtime의 품질 모델과 report/provenance 파이프라인으로 이어집니다.

관련 경계:

- 보고서 앱: `apps/services/report`
- provenance 앱: `apps/services/provenance-app`
- 보고서 package: `services/reporting`
- provenance package: `services/provenance`

## 주요 패키지 책임

| 영역 | 위치 | 책임 |
|---|---|---|
| 웹 앱 | `apps/web/react` | Workspace, 채팅, 에이전트 패널, 설정 화면을 렌더링 |
| 웹 계약 레이어 | `apps/web/shared` | 라우트, 레이아웃, 디자인 토큰, navigation 계약 관리 |
| Chat Gateway | `apps/services/chat-gateway` | 채팅 세션, WebSocket 이벤트, AI 라우팅, 승인 워크플로우 처리 |
| Workspace API | `apps/services/workspace-api` | Workspace feature composition root와 API 경계 제공 |
| Team API | `apps/services/team-api` | 팀/개인 설정, 로컬 CLI 인증, team read model 제공 |
| Conversation feature | `features/conversation` | 채팅 채널, 입력, 메시지, 실행 조정 도메인 |
| Workspace feature | `features/workspace-model` | 문서, Mission, Goal, Workspace projection 도메인 |
| Agent runtime feature | `features/agent-runtime` | AgentDefinition, WorkflowDeclaration, 품질 루프 도메인 |
| Engine | `engine` | 프롬프트, 그래프, AST 등 실행 기반 구성 요소 |

## 개발 시작

저장소 루트에서 실행합니다.

```bash
npm install
npm run typecheck
npm run test
```

웹 앱만 실행하려면 다음 명령을 사용합니다.

```bash
npm run dev:web
```

백엔드 서비스들을 개발 모드로 실행하려면 다음 명령을 사용합니다.

```bash
npm run dev:backend
```

개별 서비스만 실행할 수도 있습니다.

```bash
npm run dev:chat
npm run dev:workspace
npm run dev:team
npm run dev:report
npm run dev:tracker
npm run dev:plugin-settings
```

빌드와 fitness 검사는 다음 명령을 사용합니다.

```bash
npm run build
npm run fitness
npm run format:check
```

## 런타임과 환경

- 패키지 매니저는 `npm@10.9.2`입니다.
- 모노레포 orchestration은 Turborepo를 사용합니다.
- 서버 앱은 NestJS 기반 패키지가 많고, 일부 production start script는 Dapr 실행을 전제로 합니다.
- 로컬 개발에서는 `dev:*` script가 각 package의 watch/dev command를 Turborepo filter로 실행합니다.
- 환경 변수 예시는 루트의 `.env.example`을 기준으로 확인합니다.

## 코드 작성 원칙

이 저장소는 feature 중심 경계를 유지합니다.

- feature package는 도메인과 application use case를 소유합니다.
- app package는 런타임 조립, transport adapter, composition root를 소유합니다.
- contract package는 프로세스 경계를 넘는 DTO와 schema를 소유합니다.
- Web client는 service 내부 구현이 아니라 공개 계약과 view model을 소비합니다.
- 도메인 코드에서는 기술 동작 이름보다 비즈니스 이벤트와 도메인 언어를 우선합니다.

## 문서를 갱신해야 하는 경우

다음 변경이 생기면 이 문서를 함께 갱신합니다.

- 새로운 app, service, feature package가 추가될 때
- Mission, Goal, chat, agent workflow의 책임 경계가 바뀔 때
- 개발 실행 명령이나 필수 환경 변수가 바뀔 때
- 웹 앱 구조나 shared 계약 레이어의 책임이 바뀔 때
- report, provenance, quality observation 흐름이 달라질 때
