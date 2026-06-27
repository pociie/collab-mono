# 07. Agent System Confidence 현재 작업 정리 · 보강 계획

## 목표

`resources/plan/agent-system-confidence.md`를 기준으로 현재 구현된 내용을 정리하고,
이후 보강되어야 할 작업을 별도 추적한다.

이 문서는 기존 supplementary 문서의 세부 트랙과 독립적으로 읽히는 **현재 작업 마감용 보강 계획**이다.

---

## 현재 완료된 작업

### 1. Confidence 도메인 기반

`features/agent-runtime`에 실행 신뢰도를 계산하기 위한 도메인과 use-case가 추가되었다.

완료 범위:

- `ExecutionConfidenceReport`
- confidence dimension 및 가중치
- 작업 유형별 threshold
- spawn budget 기본값
- `EvaluateExecutionConfidence` inbound port
- `EvaluateExecutionConfidenceUseCase`

의미:

- Orchestrator가 단일 agent로 처리할지, 추가 검토가 필요한지 판단할 수 있는 기반이 생겼다.
- 신뢰도는 모델의 “자신감”이 아니라 context, 위험도, 실행 준비도, 검증 가능성에 기반한 오케스트레이션 판단값이다.

### 2. Consensus 도메인 기반

여러 agent 응답을 비교하고 합의 품질을 판단하기 위한 구조가 추가되었다.

완료 범위:

- `ConsensusReport`
- `ValidateAgentConsensus` inbound port
- `ValidateAgentConsensusUseCase`
- agreement score, dissent count, unresolved risk, decision 산출

의미:

- 여러 agent 결과를 단순히 합치는 대신, 합의 여부와 남은 위험을 별도 판단할 수 있다.

### 3. Chat Gateway 통합 v1

`apps/services/chat-gateway`의 Gateway 실행 흐름에 confidence / consensus trace가 연결되었다.

완료 범위:

- 요청 처리 중 confidence report 생성
- confidence trace emit
- 낮은 confidence일 때 handoff trace emit
- subagent 결과가 2개 이상일 경우 consensus report 생성
- consensus trace emit
- 실행 관찰 정보에 confidence / consensus 일부 기록

의미:

- Workspace의 Worked 패널에서 confidence 흐름을 확인할 수 있는 기반이 생겼다.
- 낮은 confidence가 단순 로그가 아니라 orchestration 전환 신호로 사용될 수 있는 위치까지 연결되었다.

### 4. Preset 설정 연결 v1

Preset의 협업 흐름 설정에 confidence 관련 설정이 추가되었다.

완료 범위:

- threshold
- spawn budget
- low confidence action
- confidence 관련 harness metric 항목

의미:

- 사용자 또는 팀 설정을 통해 어떤 수준에서 추가 검토, context 요청, 승인 요청, 중단 등을 할지 조정할 수 있는 표면이 생겼다.

### 5. Quality Observation 확장

workflow 품질 관찰 모델이 confidence / consensus 정보를 받을 수 있도록 확장되었다.

완료 범위:

- `WorkflowObservation.confidence`
- `WorkflowObservation.consensus`
- low confidence ratio metric
- confidence recovery rate metric
- consensus approval ratio metric
- consensus dissent count metric

의미:

- 단일 실행 결과뿐 아니라 반복되는 낮은 신뢰도나 합의 실패를 품질 개선 루프로 연결할 수 있는 데이터 구조가 생겼다.

### 6. 검증

현재까지 확인한 빌드:

```text
npm run build --workspace @collab/feature-agent
npm run build --workspace @collab/app-chat
npm run build --workspace @collab/app-web
```

---

## 아직 완료되지 않은 보강 작업

### 1. 낮은 confidence action의 실제 실행 강제

현재 `lowConfidenceAction`은 설정과 trace에 반영되지만, 모든 실행 흐름을 강제하지는 않는다.

보강해야 할 동작:

- `request_context`
  - 모델 실행 전에 부족한 context를 사용자에게 요청하거나 `@` 추천 항목으로 제안한다.
- `request_approval`
  - 승인 요청을 생성하고 승인 전까지 위험 작업을 보류한다.
- `add_review_agent`
  - spawn budget 안에서 Review Agent 또는 적절한 specialist agent를 추가한다.
- `stop`
  - 신뢰도가 너무 낮고 위험도가 높은 경우 실행을 중단한다.

완료 기준:

- low confidence action이 단순 표시가 아니라 실제 Gateway 실행 분기와 연결된다.

### 2. 자동 agent spawn

현재 confidence report는 `recommendedAgents`를 산출할 수 있지만, 자동으로 agent 실행을 구성하는 단계는 제한적이다.

보강해야 할 동작:

- confidence가 threshold 미만인 경우 candidate agent를 선별한다.
- Preset의 협업 흐름 설정과 spawn budget을 함께 적용한다.
- Review / Plan / Design / Code 등 agent 역할을 작업 범주에 맞춰 선택한다.
- 자동 spawn은 재귀적으로 확산되지 않도록 요청 단위 budget을 강제한다.

완료 기준:

- 낮은 confidence가 실제 병렬 또는 순차 agent 실행으로 이어진다.
- spawn budget 초과 시 추가 agent 실행이 차단된다.

### 3. Consensus 정책 설정

현재 consensus validation은 기본 정책 중심이다.

보강해야 할 설정:

- quorum
- 최소 agreement score
- 허용 dissent 수
- dissent 발생 시 approval 필요 여부
- 작업 유형별 consensus 요구 수준

완료 기준:

- Preset 협업 흐름 설정에서 consensus 정책을 조정할 수 있다.
- Gateway가 해당 정책을 `ValidateAgentConsensusUseCase`에 전달한다.

### 4. Durable quality observation 저장소

현재 quality observation은 실행 중 메모리 또는 일시적 경로에 가까운 형태로 다루어진다.

보강 방향:

- `features/agent-runtime`에는 저장소 port만 둔다.
- 실제 저장은 service adapter가 담당한다.
- 저장 대상은 `.collab.artifact`, SQLite, 또는 이후 서비스 저장소 중 하나로 분리한다.

완료 기준:

- 서비스 재시작 후에도 confidence / consensus 관찰 기록이 유지된다.
- 반복되는 낮은 confidence 패턴을 장기적으로 분석할 수 있다.

### 5. Improvement Proposal 루프

현재 metric과 observation 기반은 생겼지만, 반복 문제를 설정 개선 제안으로 연결하는 흐름은 아직 충분하지 않다.

보강해야 할 흐름:

```text
WorkflowObservation
  → QualitySignal
  → ImprovementProposal
  → Preset UI에서 검토
  → 사용자가 승인하면 설정 반영
```

예상 제안:

- 특정 작업 범주에서 Review Agent 자동 추가
- 특정 route에서 필수 context rule 추가
- 특정 agent instruction 보강
- low confidence threshold 상향
- consensus quorum 조정

완료 기준:

- 반복되는 실패나 낮은 confidence가 Preset의 개선 후보로 표시된다.
- 사용자가 승인하기 전에는 자동으로 설정을 바꾸지 않는다.

### 6. Worked Timeline UI 정리

confidence, consensus, shell 실행, 파일 탐색, diff, subagent handoff가 별도 섹션으로 흩어지지 않고
하나의 실행 타임라인 안에서 순서대로 보이는 것이 좋다.

보강 방향:

- `thinking`
- `tool_call`
- `tool_result`
- `confidence`
- `handoff`
- `consensus`
- `edit_summary`
- `error`

를 동일한 timeline event 모델로 정규화한다.

완료 기준:

- 사용자는 어떤 요청에서 어떤 판단과 실행이 이어졌는지 Worked 패널에서 순차적으로 확인할 수 있다.
- Orchestrator와 Subagent의 실행 로그가 섞이지 않고 주체별로 구분된다.

---

## 권장 작업 순서

### Phase A — Runtime 안정화

1. low confidence action을 Gateway 실행 분기에 연결한다.
2. `request_context`, `request_approval`, `stop`부터 강제한다.
3. `add_review_agent`는 spawn budget 확인 후 제한적으로 적용한다.

### Phase B — Agent orchestration 확장

1. confidence report의 `recommendedAgents`를 실제 candidate agent 선택에 연결한다.
2. Preset 협업 흐름 설정과 agent artifact를 함께 읽어 실행 가능한 agent 목록을 만든다.
3. subagent 실행 시 handoff context를 최소화한다.

### Phase C — Consensus 정책화

1. consensus policy 타입을 Preset 설정에 추가한다.
2. Gateway에서 consensus validation 입력으로 전달한다.
3. dissent가 있는 경우 approval 또는 review flow로 연결한다.

### Phase D — Quality loop 영속화

1. quality observation repository port를 정의한다.
2. service adapter에서 durable 저장소를 구현한다.
3. 반복 패턴을 improvement proposal로 변환한다.
4. Preset UI에서 제안 검토/승인 흐름을 제공한다.

### Phase E — UI 정리

1. Worked 패널을 timeline event 중심으로 정리한다.
2. confidence / consensus / handoff를 실행 순서 안에 배치한다.
3. Subagent별 실행 로그와 Orchestrator 로그를 구분한다.

---

## 설계 원칙

- `features/agent-runtime`는 판단 모델과 use-case를 소유한다.
- `apps/services/chat-gateway`은 실행 흐름의 composition root 역할만 한다.
- `apps/web/react`는 상태와 trace를 표현하며, confidence 정책을 직접 계산하지 않는다.
- MCP는 빠른 개발과 외부 agent 호출 표면일 뿐, 핵심 비즈니스 로직을 소유하지 않는다.
- 낮은 confidence는 실패가 아니라 “추가 context, 승인, review, specialist agent가 필요하다”는 전환 신호로 다룬다.

---

## 다음 작업에서 확인할 것

- 현재 Gateway의 in-memory observation을 어떤 durable 저장소로 옮길지
- low confidence action 중 어느 것을 v2의 첫 강제 동작으로 둘지
- Review Agent 자동 추가를 기본 허용할지, approval 후 허용할지
- consensus policy를 팀 설정으로 둘지, workflow 선언 단위로 둘지
- Worked Timeline event 모델을 기존 trace DTO 위에 얹을지, 별도 projection으로 만들지

