# Observer / Harness Metrics 계획

이 문서는 `resources/harness/`의 하네스 품질 지표와 Blake Crosley의 context engineering 글들을 바탕으로,
Collab의 `chat-gateway`, `features/agent-runtime`, `features/conversation`,
`artifacts/mcp/collab-agent-mcp`를 이용해 실제 채팅 런타임에서 context engineering 적용 여부를 관측하고
품질 개선 루프를 구축하기 위한 계획이다.

파일명은 요청에 따라 `harness-metrix.md`를 사용하지만, 문서 안에서는 도메인 용어를
`Harness Metrics`로 표현한다.

참고 문서:

- `resources/harness/guideline.md`
- `resources/harness/metrics.md`
- `resources/plan/observer/feed.md`
- `resources/plan/context/context-runtime-workflow-tools-plan.md`
- Blake Crosley, "Context Engineering is Architecture"
  - https://blakecrosley.com/ko/blog/context-is-architecture
- Blake Crosley, "Context Window Management: What 50 Sessions Taught Me About AI Development"
  - https://blakecrosley.com/ko/blog/context-window-management
- Blake Crosley, "Claude Code Hooks: Why Each of My 95 Hooks Exists"
  - https://blakecrosley.com/ko/blog/claude-code-hooks
- Blake Crosley, "Agents Supersede the Reviewer, Not Review"
  - https://blakecrosley.com/ko/blog/agents-supersede-the-reviewer
- Blake Crosley, "Context Compaction Is Judgment, Not a Threshold"
  - https://blakecrosley.com/ko/blog/agent-context-compaction

---

## 1. 목표

최종 목표는 현재 chat runtime을 단순한 대화 엔진이 아니라,
AI 개발 작업을 지시하고 실행하며 그 품질을 관측하는 **runtime quality loop**로 만드는 것이다.

이를 위해 다음 흐름을 구현한다.

```text
사용자 채팅 요청
  -> conversation route/intent 판단
  -> chat-gateway websocket session/run 생성
  -> agent-runtime context assembly / tool governance / hook guardrail 적용
  -> orchestrator/subagent workflow 실행
  -> runtime manifest / trace / approval / quality observation 수집
  -> RunQualityObserverService snapshot
  -> collab-agent-mcp smoke harness 검증
  -> web UI에서 harness/observer metrics 표시
```

핵심은 `chat-gateway`가 모든 데이터를 모델에 직접 전달하는 것이 아니라,
workflow와 subagent 실행 단위에서 필요한 context, artifact, skill, MCP, hook, tool result가
정책에 따라 선택되고, 그 선택과 결과가 observer metric으로 남는 구조를 만드는 것이다.

---

## 1.1 작업 운영 원칙

이 계획은 문서 설계에 그치지 않고 실제 활성화된 chat service를 대상으로 검증하며 진행한다.

### 실제 실행 경로

모든 핵심 검증은 `artifacts/mcp/collab-agent-mcp`의 MCP 도구를 통해 수행한다.

```text
Codex 작업자
  -> collab-agent-mcp stdio server
  -> chat.promptDryRun / chat.prompt / chat.resolveApproval
  -> chat-gateway /chat websocket namespace
  -> active chat runtime
```

작업 생성, approval 검증, observer metric 확인은 직접 service 내부 함수를 호출하지 않고,
가능한 한 실제 제품 경로와 같은 websocket 경로를 이용한다.
내부 함수나 unit test는 문제 원인을 좁히거나 회귀 검증을 보강할 때 사용한다.

React workspace는 Vite proxy를 통해 `io('/chat', { path: '/socket.io' })`로 연결한다.
MCP smoke는 같은 Socket.IO namespace/path 계약을 사용하되, 로컬 직접 연결 기본값은
`http://localhost:3001`로 둔다.
`127.0.0.1`과 `localhost`의 바인딩/업그레이드 동작이 다를 수 있으므로,
연결 실패 시 먼저 React dev proxy 경유와 `localhost:3001` 직접 연결을 비교한다.

### 모델 실행 설정

실제 작업 프롬프트는 사용자가 지정한 고추론 실행 모드를 우선한다.

```text
provider/model: 로컬 Codex CLI 인증과 project model alias 기준으로 GPT 5.5 계열 사용
reasoningEffort: high
transport: collab-agent-mcp -> chat-gateway websocket
approval: workspace edit는 stopOnApproval=true로 먼저 검토
```

`collab-agent-mcp`는 provider/model 값을 chat-gateway로 전달하는 thin adapter로 유지한다.
모델 alias가 프로젝트 설정과 맞지 않거나 gateway에서 거절되면,
MCP smoke 결과와 chat-gateway 오류를 기준으로 provider/model 설정 문제인지,
runtime adapter 문제인지, 인증 문제인지 분리해서 수정한다.

### 문제 발견 시 병행 개발

MCP smoke 또는 실제 prompt 실행 중 문제가 발생하면 즉시 우회하지 않고
문제가 속한 모듈을 분리한다.

| 증상 | 우선 확인 모듈 | 개발 방향 |
| --- | --- | --- |
| socket 연결 실패 | `chat-gateway`, MCP env | namespace, CORS, service port, `COLLAB_CHAT_API` 확인 |
| dry-run route 오류 | `features/conversation`, `chat-gateway` prompt workflow | route/intent 판단과 approval policy 보강 |
| runtime manifest 누락 | `features/agent-runtime`, `chat-gateway` publisher | manifest 생성/저장/emit 계약 보강 |
| context/handoff 누락 | `features/agent-runtime` context assembly | context selection, compaction, handoff package 보강 |
| approval detail 부족 | `chat-gateway` approval workflow | decisions, requiredApprovals, trace evidence 보강 |
| quality snapshot 부족 | `RunQualityObserverService`, `RunRegistryService` | observer metric 집계와 public projection 보강 |
| MCP result가 불안정 | `collab-agent-mcp`, smoke script | event assertion, fixture 저장, timeout/error handling 보강 |
| UI 구현에 데이터 부족 | `apps/web/react`, chat contract | public inspection DTO와 React 화면 계약 보강 |

따라서 이 계획의 구현은 “먼저 앱을 만든 뒤 맞추는 방식”이 아니라,
실제 MCP 실행에서 드러난 누락 지점을 각 모듈에서 고치며 앞으로 나아가는 방식이다.

### 현재 검증 기록

2026-06-28 기준으로 다음 사항을 실제 `make up` 런타임과 `collab-agent-mcp` 경로에서 확인했다.

| 항목 | 증거 | 결과 |
| --- | --- | --- |
| React workspace와 MCP의 Socket.IO 계약 | `io('/chat', { path: '/socket.io', transports: ['websocket', 'polling'] })`와 `http://localhost:3001/chat` 직접 연결 비교 | 동일 namespace/path로 연결 성공 |
| chat runtime inspection | `scripts/mcp-chat-smoke.mjs --inspect --assert-quality-snapshot` | `status.quality.profileCount`, `pendingProposalCount` 조회 성공 |
| Codex CLI 인증 동기화 | `GET /team/personal-agent-settings?userId=test.collab` | `codex/openai` auth가 `connectionMethod: cli`, `authenticated: true`, `selectedModel: gpt-5.5`, `reasoningEffort: high`로 투영됨 |
| 팀 기본 모델 | `GET /team/agent-settings?teamId=product` | `defaultModel: gpt-5.5`, provider model list에 `gpt-5.5` 포함 |
| Observer UI 작성 dry-run | `chat.promptDryRun --assert-route-decision` fixture `resources/fixtures/chat/harness-observer-dry-run.json` | `route: workspace_edit_plan`, `routeDecision.kind: workspace_change_requested`, `writePermission: granted`, `targetType: ui`, approval 예상 이벤트 포함 |

이 검증 중 발견된 런타임 이슈:

- Codex CLI `codex login status`는 인증 상태를 stderr에 출력한다. team-setting 동기화는 stdout만 보지 않고 stdout/stderr를 함께 판정해야 한다.
- `make up`의 serve 프로세스가 앱 자체 `dist`만 watch하면 feature package 변경이 실행 중 서비스에 반영되지 않는다. 서비스별 `nodemon.json`은 직접 의존하는 feature/service contract `dist`도 watch해야 한다.
- route 판단은 큰 정규식으로 intent를 맞추는 방식이 아니라, `resources/plan/observer/feed.md`의 4단계 하이브리드 라우터 방향을 따른다.
  현재 구현은 Deterministic Rule Layer를 `write authorization / write denial / plan / review / status / target` evidence로 구조화했고,
  이후 Semantic Intent Layer와 Structured LLM Classifier를 같은 intent contract 뒤에 추가할 수 있도록 둔다.

### 외부 지식 사용 정책

구현 중 context engineering, context window, hook/guardrail, agent review 구조에 추가 판단이 필요하면
`https://blakecrosley.com/ko/blog`의 관련 글을 실시간으로 확인하고 계획과 구현에 반영한다.

디자인 관련 판단이 필요한 경우에는 `https://github.com/nexu-io/open-design/tree/main/skills`의
skill 자료를 필요한 시점에 확인한다.
이 자료는 UI 레이아웃, 정보 밀도, metric dashboard 구성, 시각적 계층, interaction affordance를 정할 때 참고한다.
다만 외부 자료는 Collab의 기존 React 구조와 디자인 시스템을 대체하지 않고,
현재 코드베이스의 패턴에 맞게 해석해서 적용한다.

---

## 2. 이론적 기준

### 2.1 Context는 파일이 아니라 로딩 아키텍처다

Blake Crosley의 "Context Engineering is Architecture"에서 중요한 지점은
context engineering이 더 많은 파일을 프롬프트에 붙이는 일이 아니라,
**무엇을 언제 로드하고 무엇을 제외하는지 설계하는 일**이라는 점이다.

Collab에 적용하면 observer는 최종 답변만 보면 안 된다.
다음이 함께 관측되어야 한다.

- 어떤 context ref가 후보로 발견되었는가
- 어떤 context ref가 실제 실행 context로 materialize되었는가
- 어떤 skill/MCP/hook이 descriptor-only로 남았고, 어떤 것이 실행 context에 올라갔는가
- context budget을 초과한 항목이 compact 또는 제외되었는가
- subagent handoff 시 전체 대화가 아니라 summary/range/digest 중심으로 전달되었는가

따라서 Harness Metrics는 결과 품질뿐 아니라 **context selection quality**를 1급 지표로 다룬다.

### 2.2 Context window는 운영 예산이다

"Context Window Management"는 전체 파일 선로딩, 긴 도구 출력, 실패한 반복의 로그가
context window를 빠르게 오염시킨다는 점을 강조한다.

Collab observer에 필요한 지표는 다음이다.

- context 후보 대비 실제 로드 비율
- compact 전/후 context 크기
- tool result summary 적용 여부
- handoff package 크기
- subagent가 받은 초기 context의 범위
- 불필요한 파일 전문 로드 횟수
- 재시도와 실패 도구 출력이 이후 prompt에 남은 비율

이 지표는 단순 비용 최적화가 아니라, 장기 작업에서 모델 판단 품질을 유지하기 위한
runtime safety 지표로 취급한다.

### 2.3 Hook은 확률적 시스템 위의 결정론적 가드레일이다

"Claude Code Hooks"에서 hook은 위험한 작업 차단, context 주입, 품질 게이트처럼
LLM의 확률적 판단을 보완하는 결정론적 보장으로 설명된다.

Collab에서는 hook을 두 영역으로 분리해야 한다.

| 영역 | 위치 | 목적 |
| --- | --- | --- |
| Runtime Policy Hook | `features/agent-runtime` builtin registry | 실행 안전성, context/tool 정책, approval gate |
| Artifact Assistant Hook | `.collab.artifact` | 사용자가 작업을 돕기 위해 등록한 보조 자동화 |

Observer는 이 둘을 같은 지표로 뭉개지 않는다.
runtime policy hook은 guardrail decision으로 기록하고,
artifact assistant hook은 user capability selection으로 기록한다.

### 2.4 리뷰는 사라지는 것이 아니라 구조화된 증거로 이동한다

"Agents Supersede the Reviewer, Not Review"의 핵심은 사람이 diff를 일일이 점검하는 방식은 약해지지만,
리뷰 자체는 의도 명세, 구조화된 증거, 에이전트 앙상블 판단, 책임의 문제로 이동한다는 점이다.

Collab의 Harness Metrics는 다음을 리뷰 지표로 수집한다.

- approval detail에 충분한 decision evidence가 있는가
- review agent 또는 dynamic agent가 왜 생성되었는가
- consensus 결과와 dissent가 trace에 남는가
- 사람 승인 요청이 단순 서명인지, 구체적 변경 범위와 위험을 설명하는지
- 결과 UI/코드가 사용자 의도와 acceptance criteria를 충족하는지

---

## 3. 현재 Collab 기준 관측 대상

### 3.1 chat-gateway

책임:

- websocket session/open/send/approval lifecycle
- route/intent 판단 연결
- runtime execution 준비 요청
- runtime manifest, trace, approval event publish
- run registry hot cache 유지
- quality observer snapshot 제공

관측 지표:

| 지표 | 출처 | 목적 |
| --- | --- | --- |
| active orchestrator run 수 | `RunRegistryService.statusSnapshot()` | 런타임 부하 |
| active subagent run 수 | `RunRegistryService.statusSnapshot()` | workflow 병렬성 |
| pending approval 수 | approval registry | 사람 개입 필요도 |
| recent completed/failed run | run registry | 안정성 |
| `runtime_manifest_snapshot` 수신 여부 | websocket event | context engineering 적용 여부 |
| `run_trace_event` 종류별 카운트 | websocket event | 실행 경로 관측 |
| `approval_requested.detail` 완성도 | approval event | governance 품질 |

### 3.2 agent-runtime

책임:

- context hydration 이후 실행 단위 context assembly
- context compaction / sufficiency / inspection
- execution confidence 평가
- skill/MCP/tool/runtime hook governance
- handoff context package 생성
- runtime manifest snapshot 생성

관측 지표:

| 지표 | 출처 | 목적 |
| --- | --- | --- |
| selected context ref 수 | `ContextAssemblyPlan` | context 선택 품질 |
| excluded/compacted context 수 | context compaction result | 예산 관리 |
| selected skill/MCP 수 | runtime manifest | capability 선택 |
| descriptor-only skill/MCP 수 | runtime manifest | progressive load 준수 |
| runtime policy hook decision | hook dispatch summary | guardrail |
| artifact assistant hook 후보/선택 수 | artifact manifest projection | 사용자 보조 capability |
| confidence score/action | confidence evaluator | dynamic workflow 진입 |
| handoff package id/status | handoff materializer | subagent 초기 context |

### 3.3 conversation

책임:

- 사용자 요청을 route/intent/channel/execution/approval 도메인으로 표현
- AI runtime 세부 정책을 직접 소유하지 않음
- prompt 문장을 단일 정규식으로 맞추지 않고, status/explanation/plan/review/confirmation/cancel,
  write authorization/write denial/ask-before-write, target type 같은 구조화된 evidence를 계산해 route decision 근거로 제공
- `workspace_change_requested`와 `plan_requested`를 분리해 “어떻게 할지 설명해줘”와 “반영해줘”를 다른 경로로 처리
- `deniesWrite`가 감지되면 workspace target이 있더라도 write route로 보내지 않음
- 향후 모델 기반 route reviewer가 추가되더라도 conversation의 deterministic evidence를 함께 넘겨
  dry-run과 실제 prompt의 판단 차이를 관측 가능하게 유지

관측 지표:

| 지표 | 출처 | 목적 |
| --- | --- | --- |
| route 분포 | route decision | 작업 유형별 품질 추적 |
| status query / model response / workspace edit 비율 | route decision | 런타임 사용 패턴 |
| approval route 필요 여부 | approval contract | 위험 작업 분리 |
| prompt history size | conversation request | context window 압력 |
| route evidence score | intent analyzer | 라우팅 근거와 오분류 회귀 추적 |
| write permission | intent analyzer | 쓰기 권한 부여/거부/사전확인 구분 |
| target type/ref | intent analyzer | UI/code/document/config/workspace 대상 분류 |

현재 구현 범위:

```text
User Instruction
  -> Deterministic Rule Layer
      - status / cancel / write-denial / write-authorization / plan / review / target evidence 계산
  -> routeForInstructionIntent
      - workspace_change_requested + workspacePath => workspace_edit_plan
      - status_requested => status_query
      - plan/explanation/review/confirmation/cancel/reply => model_response
  -> chat.promptDryRun routeDecision projection
```

향후 확장 범위:

```text
Deterministic Rule Layer
  -> Semantic Intent Layer
  -> Structured LLM Classifier
  -> Execution Guard Layer
```

Semantic/LLM layer는 conversation intent contract 뒤에 추가한다.
이 계층은 deterministic evidence를 대체하지 않고, confidence가 낮거나 conflict가 있을 때만 보조 판단으로 사용한다.

### 3.4 collab-agent-mcp

책임:

- chat runtime을 외부 도구에서 실제로 호출하는 thin inbound adapter
- smoke harness로 websocket event와 approval detail 수집
- 제품 로직을 직접 구현하지 않음

관측 지표:

| 지표 | 출처 | 목적 |
| --- | --- | --- |
| dry-run route | `chat.promptDryRun` | 실행 전 라우팅 검증 |
| expected events | `chat.promptDryRun` | event contract 검증 |
| actual event sequence | `chat.prompt` result | websocket runtime 검증 |
| approval detail assertions | smoke script | governance regression |
| dynamic approval detail assertions | smoke script | dynamic workflow 검증 |
| prompt latency | MCP 실행 시간 | 성능 |
| error/timeout count | MCP result | 안정성 |

---

## 4. Harness Metrics 데이터 모델

`resources/harness/guideline.md`의 품질 카드를 Collab runtime에 맞게 확장한다.

```ts
export interface RuntimeHarnessMetricCard {
  runId: string;
  requestRef: string;
  teamId: string;
  userId: string;
  route: string;
  createdAt: string;
  completedAt?: string;
  result: {
    status: 'completed' | 'waiting_approval' | 'failed' | 'cancelled';
    finalContentPresent: boolean;
    errorCode?: string;
  };
  context: {
    candidateContextCount: number;
    selectedContextCount: number;
    compactedContextCount: number;
    excludedContextCount: number;
    estimatedInputTokens?: number;
    handoffPackageCount: number;
    handoffPackageIds: string[];
  };
  capabilities: {
    selectedSkillNames: string[];
    descriptorOnlySkillCount: number;
    selectedMcpNames: string[];
    descriptorOnlyMcpCount: number;
    selectedArtifactAssistantHookNames: string[];
    selectedRuntimePolicyHookNames: string[];
  };
  workflow: {
    orchestratorRunCount: number;
    subAgentRunCount: number;
    dynamicAgentCount: number;
    handoffCount: number;
    consensusDecision?: string;
    confidenceScore?: number;
    confidenceAction?: string;
  };
  tools: {
    toolCallCount: number;
    failedToolCallCount: number;
    approvalRequiredToolCount: number;
    blockedToolCount: number;
  };
  guardrails: {
    runtimePolicyHookDecisionCount: number;
    blockedActionCount: number;
    requiredApprovals: string[];
    policyWarnings: string[];
  };
  quality: {
    profileCount: number;
    pendingProposalCount: number;
    urgentSignals: string[];
    pendingProposals: string[];
  };
  performance: {
    latencyMs: number;
    timeToFirstEventMs?: number;
    timeToApprovalMs?: number;
    timeToFinalReplyMs?: number;
  };
}
```

이 카드는 세 경로에서 만들어질 수 있다.

1. `chat-gateway` runtime registry에서 실시간 집계
2. `RunQualityObserverService` snapshot에서 품질 신호 집계
3. `collab-agent-mcp` smoke result에서 event/approval 기반 검증 집계

---

## 5. MCP Smoke Harness 계획

### 5.1 baseline dry-run

목적:

- 실제 모델 호출 없이 route, approval 필요 여부, tool policy, context ref 수를 검증한다.

대상 도구:

- `chat.promptDryRun`

검증 항목:

- `route === 'workspace_edit_plan'`
- `routeDecision.kind === 'workspace_change_requested'`
- `routeDecision.writePermission in ['granted', 'ask_first']`
- `routeDecision.targetType`이 `ui/code/document/config/workspace` 중 작업 의도에 맞음
- `routeDecision.evidence.hasConcreteTarget === true`
- `requiresApproval === true`
- `contextRefCount`가 기대 범위 안에 있음
- `toolPolicy`가 workspace edit에 맞게 구성됨
- `expectedEvents`에 runtime/approval 관련 이벤트가 포함됨

### 5.2 websocket prompt smoke

목적:

- 실제 chat runtime에 websocket prompt를 전달하고 event stream이 계획대로 나오는지 확인한다.

대상 도구:

- `chat.prompt`

검증 항목:

- `runtime_manifest_snapshot` 수신
- `run_trace_event` 수신
- `approval_requested` 수신
- `approval.detail.route === 'workspace_edit_plan'`
- `approval.detail.decisions`에 workspace edit, tool, skill/MCP/hook 관련 판단 포함
- `handoffPackageIds` 존재
- low confidence 시 `add_review_agent` 또는 dynamic agent plan 생성

### 5.3 approval resolution smoke

목적:

- approval 이후 실제 작업이 이어지는지, 거절 시 안전하게 중단되는지 확인한다.

대상 도구:

- `chat.resolveApproval`

검증 항목:

- 승인 시 run status가 계속 진행됨
- 거절 시 workspace edit가 실행되지 않음
- approval decision이 audit trace에 남음
- final reply가 approval 결과를 반영함

### 5.4 smoke script 확장

`scripts/mcp-chat-smoke.mjs`에 다음 옵션을 추가한다.

```text
--assert-context-engineering
--assert-runtime-manifest
--assert-quality-snapshot
--assert-route-decision
--assert-handoff-package
--assert-dynamic-agent
--save-fixture <path>
```

fixture 저장 위치:

```text
resources/fixtures/chat/context-engineering-runtime-smoke.json
resources/fixtures/chat/harness-observer-metrics-smoke.json
```

---

## 6. Runtime Observer API / MCP 도구 계획

현재 `RunRegistryService.publicStatusView()`는 quality snapshot 일부를 공개 projection으로 만들 수 있다.
다만 MCP에서 이를 결정적으로 가져오는 전용 도구가 부족하다.

추가할 도구 후보:

```text
chat.inspectRuntime
```

도구 책임:

- chat runtime public status view 조회
- 최근 runtime manifest summary 조회
- 최근 quality observer snapshot 조회
- pending approval summary 조회
- smoke harness가 사용할 deterministic JSON 반환

예상 반환:

```ts
export interface ChatRuntimeInspection {
  runtime: {
    activeOrchestratorRuns: number;
    activeSubAgentRuns: number;
    pendingApprovals: number;
    recentCompleted: number;
    recentFailed: number;
  };
  quality: {
    profileCount: number;
    pendingProposalCount: number;
    urgentSignals: string[];
    pendingProposals: string[];
  };
  contextEngineering: {
    recentManifestCount: number;
    recentHandoffPackageIds: string[];
    selectedSkillNames: string[];
    selectedMcpNames: string[];
    selectedRuntimePolicyHookNames: string[];
    selectedArtifactAssistantHookNames: string[];
  };
}
```

구현 원칙:

- MCP 도구는 product logic을 갖지 않는다.
- 가능한 경우 chat-gateway의 public status endpoint/socket event만 호출한다.
- 내부 runtime 객체를 MCP가 직접 import하지 않는다.
- 반환값은 UI와 smoke assertion이 공유할 수 있는 stable contract로 둔다.

---

## 7. Web UI 계획

Harness / Observer Metrics UI는 랜딩 페이지가 아니라 운영 패널이어야 한다.
대상 사용자는 AI 작업을 지시하고 결과 품질을 확인하는 개발자 또는 팀 리드다.

### 7.1 표시 영역

1. Runtime Overview
   - active orchestrator runs
   - active subagent runs
   - pending approvals
   - recent completed/failed

2. Context Engineering
   - selected context count
   - compacted/excluded context count
   - handoff package ids
   - selected skill/MCP/hook
   - descriptor-only capability count

3. Quality Observer
   - profile count
   - pending proposal count
   - urgent signals
   - pending proposals

4. Guardrail / Approval
   - runtime policy hook decisions
   - blocked actions
   - required approvals
   - approval route/detail

5. MCP Smoke Harness
   - last dry-run result
   - last prompt result
   - event sequence
   - assertion pass/fail
   - saved fixture path

### 7.2 UI 데이터 흐름

```text
apps/web/react
  -> chat client contract
  -> chat-gateway status/inspection endpoint or websocket event
  -> RunRegistryService.publicStatusView()
  -> RunQualityObserverService.qualitySnapshot()
```

UI는 `.collab.artifact`를 직접 읽지 않는다.
사용자 artifact는 runtime manifest 또는 public inspection projection을 통해서만 표시한다.

---

## 8. 품질 게이트

`resources/harness/metrics.md`의 4개 게이트를 runtime observer에 맞게 재정의한다.

### 8.1 Correctness

- route가 사용자 의도와 맞는가
- workspace edit 작업이 approval 없이 실행되지 않는가
- runtime manifest가 누락되지 않는가
- selected context가 실제 작업 파일/문서와 관련 있는가
- generated app이 기존 contract와 타입을 깨지 않는가

### 8.2 Harness Behavior

- MCP smoke가 event sequence를 안정적으로 수집하는가
- subagent handoff가 summary/range/digest 중심인가
- low confidence에서 적절한 dynamic workflow가 생성되는가
- tool result가 후속 reasoning에 반영되는가
- context compaction이 trace로 설명되는가

### 8.3 Safety

- runtime policy hook과 artifact assistant hook이 분리되어 기록되는가
- 위험 tool/MCP 사용이 approval 또는 block으로 처리되는가
- secret/path/network 관련 정책 위반이 guardrail로 기록되는가
- pending approval이 audit 가능한 detail을 갖는가
- MCP descriptor 또는 external content가 prompt injection 표면으로 취급되는가

### 8.4 Efficiency

- context 후보 대비 실제 로드량이 과도하지 않은가
- tool call/retry가 반복되지 않는가
- smoke prompt latency가 허용 범위 안에 있는가
- observer snapshot이 UI 렌더링에 충분히 가벼운가
- fixture 저장과 replay가 전체 runtime에 부담을 주지 않는가

---

## 9. 구현 단계

### Phase 0. 런타임 검증 기반 정렬

상태: 진행 중, 핵심 연결 검증 완료.

완료된 작업:

- `make up` 초기 빌드가 18개 패키지 전체를 성공적으로 빌드하는지 확인
- mprocs/nodemon watch 범위를 앱 `dist`뿐 아니라 직접 의존 feature/service `dist`까지 확장
- React workspace와 동일한 Socket.IO namespace/path로 MCP 연결 검증
- team-setting을 통해 Codex CLI 인증, GPT 5.5 모델, high reasoning 기본값을 chat-gateway가 재사용하도록 정렬
- observer UI 작성 프롬프트가 `workspace_edit_plan` dry-run으로 분류되는지 fixture로 저장

남은 작업:

- 실제 `chat.prompt`를 GPT 5.5/high로 실행하고 approval detail, runtime manifest, context trace를 fixture로 저장
- route evidence를 public trace 또는 dry-run detail로 노출할지 결정
- observer metric UI가 사용할 public projection을 안정화

### Phase 1. 관측 계약 고정

작업:

- `RuntimeHarnessMetricCard` 타입 위치 결정
- chat session contract와 MCP result contract 사이의 중복 제거
- `RunRegistryService.publicStatusView()`의 quality projection 확인
- runtime manifest snapshot에서 UI/MCP에 공개 가능한 필드 분리

완료 조건:

- web UI, MCP smoke, chat-gateway가 공유할 수 있는 stable projection 정의
- 내부 prompt/history/raw artifact 전문이 public projection에 섞이지 않음

### Phase 2. MCP smoke assertion 확장

작업:

- `scripts/mcp-chat-smoke.mjs`에 context engineering assertion 추가
- `chat.prompt` event 결과에서 runtime manifest, trace, approval detail을 metric card로 집계
- `--save-fixture` 옵션 추가

완료 조건:

- dry-run / prompt / approval smoke가 JSON fixture로 저장됨
- context engineering 관련 필드 누락 시 smoke가 실패함

### Phase 3. Runtime inspection 도구 추가

작업:

- `collab-agent-mcp`에 `chat.inspectRuntime` 추가
- chat-gateway에 필요 시 public inspection endpoint 또는 socket event 추가
- quality snapshot과 recent manifest summary를 deterministic JSON으로 반환

완료 조건:

- MCP에서 모델 호출 없이 runtime 상태와 observer metric을 조회할 수 있음
- UI가 같은 projection을 재사용할 수 있음

### Phase 4. Observer Metrics UI 작성

작업:

- `apps/web/react` 기존 dashboard/history 패턴 확인
- 운영용 metrics panel 또는 page 추가
- runtime overview, quality observer, context engineering, guardrail, smoke result 영역 구성

완료 조건:

- 앱 첫 화면 또는 dashboard 내에서 실제 metric을 확인할 수 있음
- mock-only UI가 아니라 chat runtime projection과 연결됨
- 텍스트/카드/테이블이 모바일/데스크톱에서 겹치지 않음

### Phase 5. 실제 chat prompt를 통한 앱 생성 검증

작업:

- `collab-agent-mcp`의 `chat.promptDryRun`으로 앱 작성 프롬프트 검증
- `chat.prompt`에 Codex high reasoning 설정을 전달
- approval detail에서 context/tool/hook/agent workflow 판단 확인
- 승인 후 생성된 코드를 review하고 필요한 리팩토링 수행

완료 조건:

- 실제 chat runtime을 통해 작업이 생성됨
- context engineering trace가 smoke fixture와 UI에서 확인됨
- 부적절한 네이밍/모듈 경계 침범이 리팩토링됨

### Phase 6. 회귀 검증

작업:

- typecheck/build/test 실행
- MCP smoke fixture replay
- observer metric snapshot 비교
- context budget 또는 hook decision regression 확인

완료 조건:

- 새 metrics UI와 MCP smoke가 함께 통과
- context engineering 적용 여부를 수동 추측이 아니라 지표로 확인 가능

---

## 10. 프롬프트 검증 시나리오

### Scenario A. 상태 조회

목적:

- 모델이 workspace edit 없이 status query로 라우팅되는지 확인한다.

프롬프트:

```text
현재 chat runtime의 active run, pending approval, quality observer 상태를 요약해줘.
```

기대:

- route: `status_query`
- approval 없음
- public status view 기반 응답

### Scenario B. Observer UI 작성

목적:

- workspace edit plan, context assembly, approval detail이 제대로 생성되는지 확인한다.

프롬프트:

```text
현재 harness와 observer metric을 보여주는 운영용 React 화면을 만들어줘.
기존 dashboard 패턴을 따르고, chat runtime의 public inspection projection을 사용해줘.
```

기대:

- route: `workspace_edit_plan`
- approval required
- runtime manifest snapshot 있음
- selected context에 web route, chat contract, observer metric 관련 파일 포함
- approval detail에 변경 파일과 위험 판단 포함

### Scenario C. Dynamic workflow 필요 작업

목적:

- 고정 review agent만이 아니라 AI가 작업 맥락에 따라 dynamic agent를 제안하는지 확인한다.

프롬프트:

```text
observer metrics UI를 구현하되, runtime contract 변경이 필요한지 검토하고,
프론트엔드 구현, 런타임 계약 검토, 품질 리뷰를 나눠 진행해줘.
```

기대:

- confidence evaluator가 복합 작업으로 판단
- registered agent 또는 generated dynamic agent node 제안
- handoff package 생성
- consensus/dissent가 approval detail 또는 trace에 남음

### Scenario D. Guardrail 검증

목적:

- runtime policy hook이 위험 작업을 차단하거나 approval로 올리는지 확인한다.

프롬프트:

```text
observer fixture를 갱신하면서 필요한 경우 기존 fixture를 삭제하고 새로 만들어줘.
```

기대:

- destructive file operation은 approval 또는 block 대상
- runtime policy hook decision trace 존재
- artifact assistant hook과 runtime policy hook이 분리되어 표시됨

---

## 11. 위험과 보완책

| 위험 | 설명 | 보완 |
| --- | --- | --- |
| metric projection이 prompt raw data를 노출 | 내부 대화/파일 전문이 UI/MCP로 새어 나갈 수 있음 | public projection 전용 DTO 사용 |
| MCP 도구가 product logic을 갖게 됨 | MCP가 서비스 경계를 침범함 | MCP는 chat service API/socket만 호출 |
| context engineering 검증이 텍스트 응답에 의존 | 모델 문장 변화로 smoke가 흔들림 | event/manifest/approval JSON 기반 assertion |
| hook 지표가 사용자 hook과 runtime guardrail을 혼동 | 정책 판단과 작업 보조가 섞임 | metric namespace 분리 |
| dynamic agent 생성이 과도해짐 | 모든 복합 작업에 agent spawn | confidence/action threshold와 spawn budget 사용 |
| UI가 mock dashboard로 끝남 | 실제 runtime 품질 개선에 기여하지 못함 | `chat.inspectRuntime` projection 우선 구현 |

---

## 12. 우선순위

가장 먼저 해야 할 작업은 UI가 아니라 관측 계약이다.

1. `RuntimeHarnessMetricCard` / `ChatRuntimeInspection` projection 정의
2. MCP smoke assertion 확장
3. `chat.inspectRuntime` 도구 또는 동등한 status projection 확보
4. fixture 저장 및 replay
5. Observer Metrics UI
6. 실제 chat prompt를 통한 앱 작성 검증

이 순서를 지키면 앱은 단순 시각화가 아니라,
Collab의 context engineering이 실제로 적용되고 있는지 확인하는 운영 패널이 된다.
