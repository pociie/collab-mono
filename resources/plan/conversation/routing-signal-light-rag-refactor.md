# Routing Signal / LightRAG Refactor Plan

작성일: 2026-06-29

## 배경

`features/conversation`은 초기에는 사용자 문장을 빠르게 분류하기 위해 `instruction-intent.ts` 내부의 고정 phrase set을 사용했다.
이 방식은 단순한 `status_query`, `workspace_edit_plan`, `model_response` 분기에는 효과적이었지만, 현재 애플리케이션은 다음 구조로 확장되었다.

- LightRAG 기반 routing knowledge evidence
- structured route judgement
- route contract / policy governor
- agent capability와 workflow topology 선택
- context / handoff / approval surface 연결

따라서 conversation 모듈의 책임은 "문장에 포함된 특정 단어로 의미를 확정하는 것"이 아니라,
요청 표면에서 안전하게 계산 가능한 신호를 만들고, RAG evidence와 structured judgement를 route contract로 수렴시키는 것이다.

## 현재 문제

### 1. 의미 판단이 phrase set에 과도하게 묶여 있음

`features/conversation/domain/input/instruction-intent.ts`는 다음과 같은 고정 term 배열을 가진다.

- `STATUS_TERMS`
- `EXPLANATION_TERMS`
- `PLAN_TERMS`
- `REVIEW_TERMS`
- `CONTEXT_TERMS`
- `AGENT_CONFIGURATION_TERMS`
- `WORKFLOW_MANAGEMENT_TERMS`
- `FAILURE_RECOVERY_TERMS`

이 배열들은 사용자 문장의 특정 표현에 강하게 결합된다. LightRAG 도입 이후에는 이러한 표현이 route 판단의 중심이 되면 안 된다.
새로운 표현, 팀별 관례, 이전 plan 문서의 맥락, handoff 상태는 RAG evidence와 structured judgement로 계산되어야 한다.

### 2. safety signal과 semantic signal이 섞여 있음

같은 classifier 안에서 다음 두 종류의 신호가 함께 계산된다.

- 안전하게 deterministic으로 다뤄야 하는 신호
  - 명시적 취소
  - 명시적 승인/거절
  - 쓰기 금지
  - workspace path / attachment / target reference
  - 고위험 action marker
- 맥락에 따라 의미가 달라지는 신호
  - review 요청
  - workflow 관리 요청
  - failure recovery 요청
  - context 재사용 요청
  - agent 설정 요청

앞의 신호는 conversation domain 안에 남아야 하지만, 뒤의 신호는 LightRAG evidence와 structured router가 중심이 되어 계산해야 한다.

### 3. route contract가 legacy intent 이름에 의존함

`AgentWorkflowRouteContract`는 이미 route 중심 계약으로 확장되었지만, 내부 계산에는 아직 `InstructionIntent.kind`가 많이 남아 있다.
이 때문에 "review", "plan", "failure recovery" 같은 표현이 비즈니스 개념처럼 보이지만 실제로는 phrase classifier의 결과에 의존하는 구간이 남아 있다.

## 리팩토링 원칙

1. LightRAG는 route를 직접 결정하지 않는다.
   - LightRAG는 routing knowledge evidence를 제공한다.
   - 최종 route는 structured judgement와 policy governor를 거쳐 결정한다.

2. conversation domain은 외부 RAG 구현체를 import하지 않는다.
   - `features/conversation`은 `RoutingKnowledgeEvidence` 같은 중립 contract만 다룬다.
   - LightRAG adapter와 retrieval 실행은 `chat-gateway` 또는 외부 adapter에서 담당한다.

3. deterministic classifier는 safety / surface signal로 축소한다.
   - 취소, 승인/거절, 쓰기 권한, 경로 참조, 첨부, 고위험 표식은 deterministic하게 유지한다.
   - review/workflow/failure/context 같은 의미 범주는 structured judgement의 입력 또는 fallback hint로만 사용한다.

4. phrase-specific business logic은 knowledge source로 이동한다.
   - 특정 표현이 반복적으로 route 성공과 연결되면 code phrase array가 아니라 routing knowledge fixture 또는 LightRAG 문서에 반영한다.
   - 테스트도 특정 단어 포함 여부가 아니라 route contract 결과와 evidence trace를 검증한다.

5. safety는 RAG와 LLM보다 우선한다.
   - RAG evidence가 write route를 추천해도 명시적 write denied가 있으면 쓰기 route로 가지 않는다.
   - high-risk marker는 approval/human interrupt policy를 유지한다.

## 목표 구조

```text
사용자 요청
  -> RequestSurfaceAnalyzer
       - workspace path
       - attachment/context refs
       - explicit approval/rejection/cancel
       - write authority marker
       - high-risk marker
  -> RoutingKnowledgeRetriever
       - LightRAG / local fixture / plan docs evidence
  -> StructuredRouteJudgement
       - routeKind
       - topology
       - required capabilities
       - required context kinds
       - confidence / evidence refs
  -> Policy Governor
       - safety override
       - approval/context/handoff state transition
  -> AgentWorkflowRouteContract
       - runtime execution contract
```

## 개념 모델 변경

### RequestSurfaceSignal

기존 `InstructionIntent.evidence`에서 deterministic하게 유지할 수 있는 신호만 분리한다.

```ts
interface RequestSurfaceSignal {
  readonly hasTargetReference: boolean;
  readonly targetRefs: readonly string[];
  readonly hasWorkspacePath: boolean;
  readonly explicitCancel: boolean;
  readonly explicitApproval: boolean;
  readonly explicitRejection: boolean;
  readonly writeAuthority: 'granted' | 'denied' | 'ask_first' | 'unspecified';
  readonly highRiskMarkers: readonly string[];
}
```

### RoutingSemanticEvidence

RAG와 structured judgement에서 사용하는 의미 근거를 명시한다.

```ts
interface RoutingSemanticEvidence {
  readonly evidenceId: string;
  readonly source: 'lightrag' | 'local_manifest' | 'structured_router' | 'history';
  readonly supportsRouteKinds: readonly ConversationInstructionRoute[];
  readonly capabilityHints: readonly string[];
  readonly contextHints: readonly string[];
  readonly confidence: number;
  readonly summary: string;
}
```

### RouteDecisionInput

route 판단 입력은 legacy intent가 아니라 surface signal + semantic evidence + available agents로 구성한다.

```ts
interface RouteDecisionInput {
  readonly content: string;
  readonly surface: RequestSurfaceSignal;
  readonly semanticEvidence: readonly RoutingSemanticEvidence[];
  readonly availableAgents: readonly AgentCapabilityDescriptor[];
  readonly previousRouteContract?: AgentWorkflowRouteContract;
}
```

## 제거 또는 축소 대상

### 제거 후보

- route 의미를 확정하는 고정 phrase set
  - `PLAN_TERMS`
  - `REVIEW_TERMS`
  - `CONTEXT_TERMS`
  - `AGENT_CONFIGURATION_TERMS`
  - `WORKFLOW_MANAGEMENT_TERMS`
  - `FAILURE_RECOVERY_TERMS`
- 문장 하나에만 맞는 route special case
- 테스트에서 특정 단어 포함 여부만으로 route를 기대하는 fixture

### 유지 후보

- `CANCEL_TERMS`
- explicit approval/rejection markers
- write denial / write authorization markers
- path/reference extraction
- high-risk action marker

유지 후보도 "intent 의미"가 아니라 policy/safety signal로 이름을 바꾼다.

## 단계별 계획

### Phase 1. 현행 동작 고정

목표는 리팩토링 전 route contract 결과를 안전하게 고정하는 것이다.

- `e2e/resources/conversation-route-cases.json`을 safety case와 semantic case로 분리한다.
- semantic case는 LightRAG 또는 structured judgement evidence가 route 판단에 참여하는지 검증한다.
- safety case는 RAG/LLM이 있어도 override되는지 검증한다.
- conversation unit test에서 phrase array count가 아니라 `routeContract`, `controlPlane`, `trace.evidenceIds`를 검증한다.

완료 기준:

- route coverage 80% 이상 유지
- workspace edit 요청이 전체 route case를 과점하지 않음
- write denied, cancel, approval flow regression 없음

### Phase 2. RequestSurfaceSignal 추출

`instruction-intent.ts`에서 deterministic signal 계산을 별도 모듈로 분리한다.

예상 구조:

```text
features/conversation/domain/input/
  request-surface-signal.ts
  instruction-intent.ts          # compatibility layer
```

작업:

- path/reference/write/cancel/approval/high-risk 계산을 `analyzeRequestSurface`로 이동한다.
- 기존 `InstructionIntent`는 한동안 compatibility DTO로 유지한다.
- `RouteInstructionRequestUseCase`가 surface signal을 routing request에 포함하게 한다.

완료 기준:

- 기존 public export가 깨지지 않는다.
- safety 관련 테스트가 모두 통과한다.
- semantic phrase set 제거 전에도 route 결과가 유지된다.

### Phase 3. Semantic phrase set을 fallback hint로 격하

고정 term 배열을 route 결정의 primary input에서 제거한다.

작업:

- semantic phrase set은 `LegacySemanticHintClassifier` 또는 test fixture 전용 fallback으로 이동한다.
- structured judgement가 있으면 semantic phrase result를 사용하지 않는다.
- structured judgement가 실패하고 LightRAG evidence도 없을 때만 fallback hint로 사용한다.
- fallback 결과는 trace에 `source=legacy_fallback`로 남긴다.

완료 기준:

- `routeForLlmRouteJudgement`가 primary route input이 된다.
- phrase match가 route를 강제로 덮어쓰지 않는다.
- fallback 사용률을 metric으로 확인할 수 있다.

### Phase 4. LightRAG evidence를 route contract trace에 연결

LightRAG evidence가 "왜 이 route가 선택되었는지" 설명 가능한 형태로 route contract에 남아야 한다.

작업:

- `RoutingKnowledgeRetriever` 결과를 `RoutingSemanticEvidence`로 정규화한다.
- `structured-route-judgement.ts` prompt에는 evidence summary와 forbidden override rule을 같이 전달한다.
- `AgentWorkflowRouteContract.trace.evidenceIds`에 LightRAG evidence id를 포함한다.
- runtime trace와 observer metric에서 evidence source별 사용률을 노출한다.

완료 기준:

- LightRAG evidence가 없는 경우에도 fallback route가 가능하다.
- LightRAG evidence가 safety policy를 우회하지 않는다.
- trace에서 `lightrag`, `structured_router`, `policy_governor`, `legacy_fallback` 구분이 가능하다.

### Phase 5. AgentWorkflowRouteContract의 legacy intent 의존도 축소

route contract 계산이 `InstructionIntent.kind`보다 route judgement와 policy signal을 우선하도록 바꾼다.

작업:

- topology, authority, capability, context kind 계산 함수를 route contract 중심으로 재정렬한다.
- `intent.kind === 'review_requested'` 같은 조건은 `routeKind`, `requiredCapabilities`, `semanticEvidence` 기반으로 바꾼다.
- compatibility layer는 외부 API 안정성을 위해 마지막에 제거한다.

완료 기준:

- route contract domain에서 legacy semantic kind 참조가 최소화된다.
- capability/context selection이 agent registry와 evidence를 기준으로 계산된다.
- 기존 e2e route contract 테스트가 모두 통과한다.

### Phase 6. Agent Runtime 구조 리팩토링과 연결

conversation 리팩토링 후 agent-runtime은 route 의미를 다시 해석하지 않고 contract를 실행한다.

작업:

- runtime preparation은 `AgentWorkflowRouteContract`와 `RuntimeFilesystemMount`를 입력으로 받는다.
- context/handoff/tool/skill/MCP 선택은 route contract의 required capabilities와 context plan을 기준으로 한다.
- CLI/OpenAI Agents SDK/Strands SDK driver는 동일한 runtime execution contract를 받아 각 기술 surface로 투영한다.
- driver 내부에서 conversation phrase나 route keyword를 다시 판단하지 않는다.

완료 기준:

- agent-runtime은 `InstructionIntent` 또는 phrase classifier를 import하지 않는다.
- runtime trace는 route contract id, evidence id, context load plan id를 같이 남긴다.
- SDK/CLI 선택은 실행 기술 선택일 뿐 route 판단 결과를 바꾸지 않는다.

## 테스트 계획

### Unit

- `analyzeRequestSurface`
  - path extraction
  - explicit cancel
  - approval/rejection
  - write denied/write granted
  - high-risk marker
- `route-instruction-request-use-case`
  - structured judgement 우선
  - LightRAG evidence trace 연결
  - legacy fallback은 structured judgement 부재 시에만 사용

### E2E

- `e2e/tests/conversation/routes.test.ts`
  - route coverage 80% 이상
  - workspace edit 과점 방지
  - safety override
  - semantic paraphrase case
- LightRAG query e2e
  - plan 문서 기반 route evidence retrieval
  - previous context/handoff evidence retrieval
  - evidence가 route contract trace에 포함되는지 검증

### Regression

- `npm test --workspace @collab/feature-conversation`
- `npm run test --workspace @collab/e2e`
- `npm test --workspace @collab/feature-agent-runtime`
- `npm run build --workspace @collab/app-chat-gateway`

## 비목표

- LightRAG가 route를 단독 결정하게 만들지 않는다.
- `features/conversation`이 LightRAG 구현체에 직접 의존하지 않는다.
- safety/cancel/write-denied guard를 제거하지 않는다.
- phrase set 제거를 한 번에 수행하지 않는다. structured judgement와 evidence trace가 안정화된 뒤 단계적으로 줄인다.

## 다음 작업 순서

1. `instruction-intent.ts`의 term 배열을 safety/surface와 semantic/fallback으로 분류한다.
2. `RequestSurfaceSignal` 도메인 타입과 analyzer를 추가한다.
3. 기존 `InstructionIntent`를 compatibility layer로 유지하면서 route use case 입력에 surface signal을 포함한다.
4. semantic phrase classifier를 fallback 전용으로 이동한다.
5. LightRAG evidence를 route contract trace와 e2e fixture에 연결한다.
6. agent-runtime에서 route phrase를 재해석하는 경로가 있는지 점검하고 제거한다.
