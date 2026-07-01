# Collab Chat Gateway Design

이 문서는 현재 Collab의 Chat Gateway가 어떤 책임을 갖고, 어떤 아키텍처 경계로 구성되어 있는지 설명한다. 대상 코드는 `apps/services/chat-gateway`이다.

## 목적

Chat Gateway는 Collab 채팅 화면과 AI 런타임 사이의 서비스 경계다. 사용자의 채팅 입력을 WebSocket으로 받고, 요청 의도를 분류한 뒤, 에이전트 런타임 컨텍스트와 팀 설정을 조립해 실행한다. 파일 수정처럼 위험한 작업은 승인 워크플로우를 거치고, 실행 상태와 품질 신호는 클라이언트와 세션 저장소로 투영한다.

## 현재 아키텍처 구조

서비스는 헥사고날 아키텍처 형태로 나뉜다.

```text
apps/services/chat-gateway/
├── adapters/
│   ├── inbound/
│   │   ├── websocket/           # Socket.IO 이벤트 수신 경계
│   │   └── cqrs/                # 승인 명령과 이벤트 핸들러
│   └── outbound/
│       ├── agent-artifact/      # 컴파일된 런타임 artifact, MCP 승인 pin 파일 IO
│       ├── context-reviewer/    # 컨텍스트 리뷰 AI 클라이언트
│       ├── memory/              # run 상태 저장소
│       ├── model/               # 서버 AI client factory
│       ├── quality/             # 실행 품질 관찰자
│       ├── session/             # 세션/trace/handoff 영속화
│       ├── socket/              # 클라이언트 이벤트 발행
│       ├── team-settings/       # 팀 모델/에이전트 설정 조회
│       ├── workflow-modification/
│       └── workspace-document/
├── application/
│   ├── ports/outbound/          # 애플리케이션이 의존하는 outbound port 계약
│   ├── services/                # 순수 도메인 보조 서비스
│   └── use-cases/               # 채팅 실행, 승인, 워크플로우 변경 유스케이스
├── composition/                 # Nest DI token과 concrete provider wiring
├── app.module.ts                # Nest module composition root
└── main.ts
```

### 인바운드 어댑터

`adapters/inbound/websocket/chat.gateway.ts`는 `/chat` 네임스페이스의 WebSocket 진입점이다. 세션 열기, 메시지 발행, 런타임 상태 조회, 승인 처리, 실행 취소 같은 Socket.IO 이벤트를 받아 애플리케이션 유스케이스에 위임한다.

승인 처리는 application-facing `WorkspaceApprovalResolutionRequester`가
`WorkspaceApprovalResolutionRequest`를 전달하고, composition의 CQRS adapter가
이를 `ResolveWorkspaceApprovalCommand`로 변환하는 방식으로 CQRS 경계로 들어간다.
Nest `CommandBus` 연결은 `composition/workspace-approval.providers.ts`에만
존재한다. 승인 수락/거절에 따른 상태 변경과 파일 적용은 Gateway 내부에서
직접 처리하지 않고 `WorkspaceApprovalWorkflowService`로 넘긴다.

### 애플리케이션 유스케이스

`application/use-cases/chat-prompt/chat-prompt-workflow.service.ts`가 채팅 프롬프트 실행의 중심 유스케이스다. 이 서비스는 다음 흐름을 조립한다.

- `feature-conversation`의 요청 라우팅으로 사용자 입력 의도를 분류한다.
- `feature-agent-runtime`의 런타임 준비, 컨텍스트 압축, tool policy, dynamic workflow consensus 기능을 사용한다.
- 팀 설정, 모델 client, runtime artifact, workspace document, context reviewer는 outbound port로만 접근한다.
- workspace edit 요청은 바로 적용하지 않고 companion consensus와 runtime approval decision을 거쳐 approval request로 전환한다.

`RunRegistryService`는 orchestrator run, sub-agent run, trace, status snapshot을 관리하는 facade다. 실제 저장, Socket.IO 발행, 세션 영속화, 품질 관찰은 각각 `RunStore`, `RunGatewayPublisher`, `RunSessionPersistence`, `RunQualityObserver` 포트 뒤로 분리되어 있다.

`WorkspaceApprovalWorkflowService`는 승인된 workspace edit plan을 적용하고, MCP descriptor approval pin을 캐시에 기록하며, git diff 요약과 실행 trace를 발행한다.

### 아웃바운드 포트와 어댑터

`application/ports/outbound/chat-prompt-ports.ts`는 Chat Gateway의 외부 의존성을 명시한다. 주요 포트는 다음과 같다.

| 포트 | 책임 | 대표 어댑터 |
|---|---|---|
| `TEAM_MODEL_SETTINGS_READER` | 팀/개인 모델 설정과 agent entry 조회 | `team-settings-client.ts` |
| `MODEL_CLIENT_FACTORY` | 실행에 사용할 AI client 생성 | `server-ai-clients.ts` |
| `AGENT_RUNTIME_PROFILE_READER` | 개인 agent runtime profile 조회 | `file-agent-runtime-profile-reader.ts` |
| `RUNTIME_ARTIFACT_READER` | 컴파일된 runtime artifact 조회 | `file-runtime-artifact-reader.ts` |
| `MCP_DESCRIPTOR_APPROVAL_CACHE` | MCP descriptor 승인 pin 저장/조회 | `file-mcp-descriptor-approval-cache.ts` |
| `CHAT_PROMPT_CLIENT_PUBLISHER` | 채팅 응답 stream 이벤트 발행 | `chat-prompt-client-publisher.service.ts` |
| `RUN_STORE` | run 상태 저장 | `run-store.service.ts` |
| `RUN_GATEWAY_PUBLISHER` | run 상태/trace Socket.IO 발행 | `run-gateway-publisher.service.ts` |
| `RUN_SESSION_PERSISTENCE` | session manifest, trace, handoff markdown 기록 | `run-session-persistence.service.ts` |
| `RUN_QUALITY_OBSERVER` | quality snapshot과 개선 proposal 생성 | `run-quality-observer.service.ts` |

애플리케이션 레이어는 이 포트 계약에만 의존하고, 파일 시스템, Socket.IO, Dapr, 모델 provider 같은 구체 구현은 adapter와 composition root에 둔다.

### Composition Root

`app.module.ts`는 얇은 Nest module declaration으로 동작한다. `CqrsModule`,
`ChatGateway`, `CHAT_GATEWAY_PROVIDERS`, CQRS handler 묶음만 등록한다.
애플리케이션 서비스와 outbound port 구현체의 실제 provider binding은
`composition/*.providers.ts` 파일들이 소유한다.

`composition/chat-gateway.providers.ts`는 provider group aggregator이며,
conversation, runtime, routing knowledge, prompt run, workspace approval,
coordination, workflow modification provider 묶음을 한 곳에서 모은다. concrete
provider factory는 책임별 `composition/*.providers.ts`에 위치하므로 inbound
adapter와 application use case가 구현체 생성 책임을 갖지 않는다.

## 주요 실행 흐름

### 1. 일반 채팅 또는 상태 조회

1. 클라이언트가 채팅 또는 상태 관련 이벤트를 보낸다.
2. `ChatGateway`가 DTO를 받아 `ChatPromptWorkflowService` 또는 `RunRegistryService`에 위임한다.
3. 유스케이스가 request route와 runtime context를 준비한다.
4. 모델 응답이나 status snapshot을 Socket.IO publisher port를 통해 클라이언트에 발행한다.
5. trace와 handoff 정보는 session persistence adapter로 기록된다.

### 2. Workspace edit 승인 흐름

1. 사용자 입력이 workspace edit plan으로 분류된다.
2. Chat Gateway는 runtime artifact, context refs, tool policy, dynamic workflow companion consensus를 준비한다.
3. 필요한 approval request가 `ApprovalRegistryService`에 등록되고 클라이언트에 발행된다.
4. 사용자가 승인하면 `ResolveWorkspaceApprovalCommand`가 CQRS handler로 전달된다.
5. `WorkspaceApprovalWorkflowService`가 plan을 파일 시스템에 적용하고 git diff 검증 trace를 남긴다.
6. MCP descriptor pin이 있으면 `MCP_DESCRIPTOR_APPROVAL_CACHE`에 저장된다.

### 3. 런타임 품질 관찰

`RunQualityObserverService`는 context assembly, policy decision, runtime hook, handoff package, consensus 결과를 workflow observation으로 투영한다. 이 신호는 `RunRegistryService.statusSnapshot()`을 통해 클라이언트가 조회할 수 있고, 개선 proposal 상태도 함께 노출된다.

## 유지보수 규칙

- `ChatGateway`는 transport adapter로 유지하고, 모델 실행/파일 IO/설정 조회를 직접 수행하지 않는다.
- `application` 아래 코드는 `adapters` 구현체를 import하지 않는다.
- 새 외부 의존성이 필요하면 먼저 `application/ports/outbound`에 포트를 추가하고 adapter를 붙인다.
- Nest DI token은 symbol token을 사용한다.
- workspace edit은 승인 워크플로우와 trace 검증을 거친다.
- runtime artifact와 team settings가 충돌할 때는 diagnostic trace를 남긴다.

## Governance Fitness

Chat Gateway 전용 모듈-local fitness는 두지 않는다. 프로젝트 루트의 `fitness/governance`가 workspace 전체에 같은 구조 규칙을 적용한다. 현재 검증은 다음을 포함한다.

- 기존 legacy directory가 되살아나지 않았는지 확인한다.
- inbound adapter가 outbound infrastructure를 직접 만들지 않는지 확인한다.
- application layer가 adapter 구현체를 import하지 않는지 확인한다.
- `app.module.ts`가 직접 provider binding을 갖지 않고 얇은 module declaration으로 유지되는지 확인한다.
- composition provider가 outbound port를 concrete adapter에 바인딩하는지 확인한다.
- 이 문서가 Chat Gateway의 핵심 경계인 헥사고날 아키텍처, 인바운드 어댑터, 애플리케이션 유스케이스, 아웃바운드 포트, 아웃바운드 어댑터, Composition Root, Governance Fitness를 설명하는지 확인한다.

문서나 구조가 바뀌면 같은 변경 안에서 루트 governance fitness를 갱신한다.
