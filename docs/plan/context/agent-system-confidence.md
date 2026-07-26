# Agent System Confidence 설계 계획

이 문서는 Collab의 Orchestrator / Subagent 시스템에서 **언제 단일 agent로 처리하고, 언제 등록 agent와 dynamic agent로
워크플로를 구성하며, 언제 사용자 확인을 거쳐야 하는지**를 결정하기 위한 신뢰도 산정 모델을 정의한다.

참고:

- Building AI Systems: RAG to Agents — https://blakecrosley.com/ko/blog/building-ai-systems-rag-to-agents
- `resources/plan/context-engineering.md`
- `resources/plan/develop-chat-prompting.md`
- `features/agent-runtime/README.md`
- `features/agent-runtime/domain/quality/`
- `features/agent-runtime/domain/preset/harness-metric-config.ts`
- `apps/web/react/src/pages/preset/`

---

## 1. 문제 정의

RAG와 단일 LLM 호출은 “검색한 정보를 바탕으로 답한다”는 문제에는 유효하지만, Collab의 작업 흐름은 더 복잡하다.

```text
사용자 요청
  → 어떤 작업 범주인가?
  → 필요한 context가 충분한가?
  → 파일/쉘/저장소/브라우저 도구를 써도 되는가?
  → 어떤 agent가 가져가야 하는가?
  → 단일 agent로 충분한가?
  → Review/QA/Security/Design agent가 더 필요한가?
  → 결과를 어떻게 검증할 수 있는가?
```

따라서 Collab의 confidence는 “모델 답변 확률”이 아니라 **오케스트레이션 안전도**다.

> 신뢰도 = 현재 요청을 주어진 context, 권한, agent 구성, 검증 수단 아래에서 안전하게 실행할 수 있는 정도

---

## 2. 외부 자료에서 가져올 원칙

해당 글은 RAG에서 agent system으로 넘어갈 때 중요한 문제가 “agent를 많이 만드는 것”이 아니라
**신뢰도에 따라 심의와 위임을 트리거하는 것**이라고 본다.

Collab에 가져올 원칙:

- 낮은 신뢰도일 때 multi-agent deliberation을 트리거한다.
- spawn depth보다 spawn budget을 관리한다.
- agent consensus는 단순 다수결이 아니라 검증 가능한 합의여야 한다.
- 신뢰도 평가 기준은 모호성, 도메인 복잡성, 위험도, context 의존성을 포함한다.
- 실행 결과는 다시 품질 루프와 설정 개선 후보로 연결한다.

Collab에서는 여기에 다음 두 축을 추가한다.

- 실행 준비도: 모델 인증, tool policy, workspace root, 저장소 연결 상태
- 검증 가능성: 테스트, diff, 산출물 schema, review 기준의 존재

---

## 3. Confidence Dimensions

Collab의 신뢰도는 6개 축으로 계산한다.

| 축 | 질문 | 낮아지는 조건 |
|---|---|---|
| Ambiguity | 요청 해석이 하나로 수렴되는가? | “적절히”, “좋게”, “알아서”, 범위 불명확 |
| Domain Complexity | 전문 agent가 필요한가? | 아키텍처, 저장소, 인증, 데이터, 디자인, 배포가 섞임 |
| Risk | 잘못 실행했을 때 되돌리기 어려운가? | 파일 삭제, schema 변경, 인증/권한, 배포, 외부 write |
| Context Sufficiency | 필요한 context가 로드됐는가? | 관련 파일/문서/이전 응답/미션 상태 누락 |
| Execution Readiness | 실행 환경이 준비됐는가? | 모델 미인증, shell disabled, workspace root 없음 |
| Verifiability | 결과를 검증할 수 있는가? | 테스트 없음, 출력 계약 없음, 성공 기준 불명확 |

점수는 0~1 범위로 둔다. 높을수록 단일 agent 실행 가능성이 높다.

```text
confidence =
  ambiguityScore           * 0.20
+ domainComplexityScore    * 0.15
+ riskScore                * 0.20
+ contextSufficiencyScore  * 0.25
+ executionReadinessScore  * 0.10
+ verifiabilityScore       * 0.10
```

주의:

- `riskScore`는 위험도가 낮을수록 높다.
- `domainComplexityScore`는 복잡도가 낮을수록 높다.
- 모델이 스스로 “자신 있다”고 말하는 값은 직접 사용하지 않는다.

---

## 4. Confidence Decision Policy

### 4.1 기본 판정

| Confidence | 처리 |
|---:|---|
| `0.85+` | 단일 agent 실행 가능 |
| `0.70 ~ 0.84` | 실행하되 Review/Trace note를 남김 |
| `< 0.70` | multi-agent 심의, 추가 context 요청, 또는 사용자 확인 |

### 4.2 작업 유형별 Threshold

| 작업 유형 | Threshold | 기본 정책 |
|---|---:|---|
| 단순 설명/요약 | 0.55 | 단일 agent |
| 문서 초안 작성 | 0.60 | 단일 agent + 필요 시 review |
| UI 시안/스타일 | 0.65 | Design agent + Review 선택 |
| 코드 수정 | 0.75 | Code agent + Review gate |
| 저장소 schema/동기화 | 0.80 | Plan + Code + Review |
| 인증/권한/보안/삭제/배포 | 0.85 | 사용자 승인 + specialist review |

### 4.3 Low Confidence 처리

낮은 신뢰도는 실패가 아니라 **오케스트레이션 전환 신호**다.

```text
confidence < threshold
  ├─ context 부족     → 추가 context hydration 또는 사용자에게 @ 참조 요청
  ├─ 위험도 높음      → approval gate
  ├─ 도메인 복합      → specialist agent spawn
  ├─ 검증 불충분      → Review/Test agent 추가
  └─ 실행 준비 부족   → Preset 설정 또는 저장소 연결 안내
```

### 4.4 Dynamic Workflow Planning

낮은 confidence 또는 복합 작업에서 런타임이 해야 할 일은 "고정된 Review Agent를 붙이는 것"이 아니다.
사용자가 설정/등록한 agent pool과 현재 context를 기반으로, AI가 적절한 workflow topology를 판단하고
필요하면 임시 dynamic agent를 추가로 제안해야 한다.

핵심 원칙:

- Preset workflow는 기본 경로이지만 hardcoded graph가 아니다.
- 사용자가 등록한 team/personal agent가 우선 후보가 된다.
- AI planner는 사용자 지시, context inspection, selected artifact, tool policy, confidence report를 보고 필요한 역할을 판단한다.
- 기존 agent가 충분하면 그 agent들로 workflow를 구성한다.
- 기존 agent가 부족하면 `dynamic` tier의 임시 agent를 생성할 수 있다.
- dynamic agent는 session/run 범위에서만 유효하며, 자동으로 `.collab.artifact`나 team preset에 영속 등록하지 않는다.
- dynamic agent가 반복적으로 유용하면 quality loop에서 "preset/agent 개선 후보"로 제안한다.
- agent 선택과 dynamic 생성은 AI 추천이며, runtime policy가 spawn budget, context boundary, approval, handoff sufficiency를 검증한다.

계획 결과는 다음처럼 표현한다.

```typescript
export interface DynamicWorkflowPlan {
  readonly id: string;
  readonly status: 'planned' | 'validated' | 'materialized' | 'running' | 'completed' | 'blocked';
  readonly trigger: 'low_confidence' | 'complex_task' | 'user_requested_team' | 'risk' | 'output_contract';
  readonly decision: 'single_agent' | 'use_registered_agents' | 'create_dynamic_agents' | 'request_context' | 'request_approval' | 'stop';
  readonly rationale: string;
  readonly nodes: readonly DynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly rejectedOptions: readonly { role: string; reason: string }[];
  readonly policy: {
    readonly spawnBudget: number;
    readonly requiresApproval: boolean;
    readonly maxParallelism: number;
  };
}

export interface DynamicWorkflowNode {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier: 'team' | 'personal' | 'dynamic';
  readonly role: string;
  readonly purpose: string;
  readonly source: 'registered-agent' | 'ai-generated';
  readonly requiredContextKinds: readonly string[];
  readonly expectedOutput: 'implementation_plan' | 'workspace_edit_plan' | 'risk_review' | 'test_plan' | 'design_feedback' | 'context_request' | 'final_answer';
}

export interface DynamicWorkflowEdge {
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly handoffStrategy: 'selected_context' | 'output_summary' | 'diff_summary' | 'review_gate' | 'context_request';
  readonly reason: string;
}
```

실행 전에는 반드시 다음 projection을 거친다.

```typescript
export interface AgentCapabilityCard {
  readonly id: string;
  readonly name: string;
  readonly tier: 'team' | 'personal';
  readonly scope: readonly string[];
  readonly skills: readonly string[];
  readonly mcps: readonly string[];
  readonly assistantHooks: readonly string[];
  readonly preferredRoutes: readonly string[];
  readonly outputKinds: readonly string[];
}

export interface MaterializedDynamicWorkflowPlan {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly status: 'materialized' | 'blocked';
  readonly nodes: readonly MaterializedDynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly validation: DynamicWorkflowValidationReport;
}
```

즉 AI planner나 heuristic planner가 만든 `DynamicWorkflowPlan`은 제안일 뿐이며,
런타임은 capability card와 validator를 통해 spawn budget, 등록 agent 존재 여부, dynamic agent 권한 경계,
handoff edge 정합성을 검사한 뒤 materialized plan만 실행 대상으로 삼는다.

---

## 5. Spawn Budget

agent 실행 수는 depth limit보다 **요청 단위 spawn budget**으로 제한한다.
이 budget은 등록 agent와 dynamic agent를 모두 포함한다.

| 요청 유형 | 기본 budget | 예시 agent |
|---|---:|---|
| 단순 답변 | 1 | Orchestrator |
| 문서 작성 | 1~2 | Doc / Review |
| UI 디자인 | 2 | Design Draft / Review |
| 코드 수정 | 3 | Code / Test / Review |
| 아키텍처 변경 | 4 | Plan / Code / Review / Risk |
| 저장소/보안/배포 | 5 | Plan / Security / Code / Review / Test |

Preset의 협업 흐름 설정은 이 budget의 기본값을 조정할 수 있어야 한다.
AI planner는 budget 안에서 workflow graph를 제안하고, runtime은 초과 node를 거부하거나 사용자 approval/context request로 전환한다.

```text
Harness Flow
├─ trigger
├─ fromAgent
├─ toAgent
├─ maxCoordination
├─ maxSessionWait
└─ spawnBudgetHint
```

---

## 6. Consensus Validation

여러 agent가 실행된 경우 결과를 그대로 합치지 않고 합의 품질을 검증한다.

검증 항목:

- 필요한 agent 역할이 모두 참여했는가?
- 각 agent가 독립된 context와 관점으로 판단했는가?
- 반대 의견이 기록됐는가?
- 합의 결과가 실제 산출물과 연결되는가?
- 너무 빠른 동의 또는 내용 없는 동의가 아닌가?
- 검증 가능한 diff/test/output contract가 있는가?

예상 출력:

```text
ConsensusReport
├─ quorum
├─ agreementScore
├─ dissentCount
├─ unresolvedRisks[]
├─ acceptedRecommendations[]
└─ decision: proceed | proceed_with_approval | request_context | stop
```

---

## 7. features/agent-runtime 구조

신뢰도 산정은 `features/agent-runtime`의 application capability로 둔다.

```text
features/agent-runtime/
  domain/
    confidence/
      execution-confidence.ts
      confidence-dimension.ts
      consensus-report.ts

  application/
    ports/inbound/
      evaluate-execution-confidence.ts
      validate-agent-consensus.ts

    ports/outbound/
      context-manifest-repository.ts
      session-recall-port.ts
      harness-quality-signal-port.ts

    use-cases/
      evaluate-execution-confidence-use-case.ts
      validate-agent-consensus-use-case.ts
```

### 7.1 EvaluateExecutionConfidence

입력:

```text
EvaluateExecutionConfidenceInput
├─ requestRef
├─ userInstruction
├─ route
├─ workAreaIds[]
├─ agentCandidates[]
├─ runtimeManifest?
├─ contextInspectionReport?
├─ toolPolicy
├─ presetHarnessSettings
├─ sessionRecallSummary?
└─ verificationSignals?
```

출력:

```text
ExecutionConfidenceReport
├─ score
├─ threshold
├─ decision
├─ dimensions
│  ├─ ambiguity
│  ├─ domainComplexity
│  ├─ risk
│  ├─ contextSufficiency
│  ├─ executionReadiness
│  └─ verifiability
├─ spawnBudget
├─ recommendedAgents[]
├─ requiredApprovals[]
├─ missingContext[]
└─ traceSummary
```

### 7.2 ValidateAgentConsensus

입력:

```text
ValidateAgentConsensusInput
├─ requestRef
├─ participatingAgents[]
├─ agentOutputs[]
├─ dissentNotes[]
├─ verificationArtifacts[]
└─ confidenceReport
```

출력:

```text
ConsensusReport
├─ agreementScore
├─ quorumStatus
├─ dissentCount
├─ unresolvedRisks[]
├─ decision
└─ recommendations[]
```

---

## 8. Chat Gateway 적용 흐름

Confidence는 Chat Gateway 안에서 독립적으로 계산되는 값이 아니라, **Context Runtime Pipeline**의 마지막 판단 단계다.
즉 `context-engineering.md`의 흐름과 같은 런타임 상태를 공유해야 한다.

```text
사용자 요청
  → ChatContextRef 수집 (@파일, @디렉터리, @문서, @미션, @이전 응답, @세션 검색)
  → hydrateContextRefs
  → compactContextRefs
  → RuntimeManifestSnapshot 생성
  → inspectContext
  → evaluateContextSufficiency (필요 시 비동기 reviewer)
  → EvaluateExecutionConfidence
  → OrchestrationDecision
      ├─ 단일 Orchestrator 실행
      ├─ Subagent 위임
      ├─ Review/Test agent 추가
      ├─ 사용자 승인 요청
      └─ 추가 context 요청
  → stream trace + final response
  → session store append
  → quality observation 기록
```

### 8.1 책임 경계

| 레이어 | 책임 | 금지 |
|---|---|---|
| React UI | 컨텍스트 참조 선택, 진행 상태 표시, Worked timeline 렌더 | 파일 전문 hydration, `.collab.artifact` 직접 쓰기, session DB 접근 |
| Chat Gateway | request/run/session 생성, hydration 조합, manifest 생성, trace emit, orchestration decision | confidence 규칙 자체 소유, 저장소 schema 직접 해석 |
| `features/agent-runtime` | context inspection, sufficiency 판단, confidence 산정, consensus 검증, workflow 정책 | React 상태 참조, 특정 transport/DB 구현 의존 |
| Workspace Service | 문서/미션/프로젝트 컨텍스트 조회와 저장 | agent 실행 정책 판단 |
| Team Service | Preset, 개인/팀 agent 설정, harness 설정 저장 | chat run 상태 소유 |
| MCP | 기존 서비스 기능을 호출하는 얇은 inbound adapter | 비즈니스 로직 보유, 애플리케이션 기능의 필수 의존성 |

이 경계를 지켜야 서버 Chat Gateway와 로컬 Agent Runtime을 나중에 transport로 분리해도
`features/agent-runtime`의 판단 use-case와 React UI projection을 재사용할 수 있다.

### 8.2 RuntimeManifestSnapshot과 연결

Confidence 입력은 사용자의 자연어만으로 만들지 않는다. 아래 런타임 산출물을 함께 사용한다.

```text
EvaluateExecutionConfidenceInput
├─ requestRef
├─ userInstruction
├─ task profile / route / workAreaIds
├─ agentCandidates
├─ RuntimeManifestSnapshot
│  ├─ provider / model
│  ├─ workspacePath
│  ├─ toolPolicy
│  ├─ agentProfile
│  ├─ loadedContext
│  └─ handoff
├─ ContextInspectionReport
├─ ContextSufficiencyVerdict?
├─ sessionRecallSummary?
└─ verificationSignals
```

따라서 Chat Gateway는 `context_inspection` trace 이후 `confidence` trace를 생성해야 한다.
WorkflowAgentPanel은 이 trace와 manifest snapshot을 기반으로 "왜 이 agent가 선택되었는지"를 표시한다.

`Worked for` timeline에는 다음 이벤트가 표시된다.

```text
Confidence
  score 0.68
  reason context 부족 + schema 변경 위험
  action dynamic workflow planning

Spawn Budget
  3 agents allowed
  selected: registered Plan, dynamic Risk Reviewer, registered Code

Consensus
  agreement 0.78
  dissent 1
  decision proceed_with_approval
```

---

## 9. Preset UI 적용

Preset은 confidence 정책을 사용자가 조정할 수 있는 표면이 된다.

### 9.1 엔지니어링 설정 — Harness Flow

추가할 설정:

- 작업 유형별 confidence threshold
- flow별 spawn budget hint
- low confidence 시 처리 방식
  - 추가 context 요청
  - dynamic workflow planning
  - 사용자 승인 필요
  - 실행 중단
- consensus quorum
- max dissent tolerance

UI 예시:

```text
협업 흐름 설정
├─ Trigger: Design → Code
├─ Confidence Threshold: 0.72
├─ Spawn Budget: 3
├─ Low Confidence Action: Dynamic Workflow Planning
├─ Consensus: 2/3 이상 동의
└─ Dissent Handling: 반대 의견이 있으면 사용자 확인
```

### 9.2 개인 환경 설정

개인 설정에서는 사용자 작업 스타일에 맞춰 기본 정책을 조정한다.

- 내가 담당하는 작업 범주
- low confidence일 때 workflow planner가 우선 고려할 agent/역할
- shell/workspace edit 권한과 confidence threshold의 관계
- 모델별 기본 reasoning effort
- dynamic workflow planning을 항상 켤 작업 범주

예:

```text
개인 환경
├─ 담당 범주: design, front
├─ 코드 수정 threshold: 0.78
├─ UI 디자인 threshold: 0.65
├─ low confidence action: 먼저 context 요청
├─ workspace edit: proposalOnly
└─ dynamic workflow planning: front 리스크/테스트 작업에는 항상 활성
```

### 9.3 품질 설정

기존 `HarnessMetricConfig`에 confidence 관련 metric을 추가한다.

후보 metric:

```text
workflow.low_confidence_ratio
workflow.confidence_recovery_rate
workflow.unresolved_dissent_count
workflow.over_budget_spawn_count
workflow.context_insufficiency_ratio
workflow.approval_due_to_risk_count
workflow.consensus_validation_failures
```

이 metric은 다음 개선 루프에 사용한다.

- 특정 flow가 자주 low confidence가 되면 handoff/context rule 개선 후보 생성
- 특정 agent가 자주 dissent를 만들면 agent instruction 개선 후보 생성
- context insufficiency가 반복되면 `@` 추천 또는 자동 hydration rule 개선

---

## 10. 엔지니어링 품질 향상 루프

현재 `features/agent-runtime`에는 품질 관찰과 개선 루프가 이미 있다.

```text
WorkflowObservation
  → QualitySignal
    → QualityHeatmap
      → ImprovementProposal
        → Apply / AutoApply
```

confidence는 이 루프의 실행 전 신호로 들어간다.

```text
Before Run
  EvaluateExecutionConfidence
  → ConfidenceReport

During Run
  RunTraceEvent
  → tool / context / approval / consensus trace

After Run
  RecordWorkflowObservation
  → QualitySignal
  → ImprovementProposal
```

품질 개선 예:

| 반복 문제 | 개선 후보 |
|---|---|
| contextSufficiency 낮음 | 특정 flow에 required context 추가 |
| risk 낮음 | approval policy 강화 |
| verifiability 낮음 | Test/Review 역할을 등록 agent 또는 dynamic agent로 계획 |
| ambiguity 낮음 | Orchestrator clarification prompt 개선 |
| consensus 실패 반복 | agent role 분리 또는 handoff rule 수정 |

---

## 11. 단계별 적용 계획

### Phase 1 — Confidence 타입과 규칙 기반 evaluator

- `features/agent-runtime/domain/confidence/`에 confidence report와 dimension 타입 정의
- `features/agent-runtime/application/ports/inbound/evaluate-execution-confidence.ts` 추가
- `evaluate-execution-confidence-use-case.ts`에서 6개 dimension score 계산
- task profile / toolPolicy / contextInspection / sufficiency / verificationSignals 기반 규칙 작성
- Chat Gateway는 후속 증분에서 use-case를 호출하고 `confidence` trace event로 표시

구현 상태:

- `features/agent-runtime/domain/confidence/*`와 `evaluate-execution-confidence-use-case.ts`가 추가되었다.
- Chat Gateway는 `context_inspection` 직후 `confidence` trace를 생성한다.
- WorkflowAgentPanel은 최신 `confidence` trace를 읽어 실행 신뢰도, decision, spawn budget, approval gate를 표시한다.

완료 기준:

- `features/agent-runtime` 단독 빌드가 통과한다.
- 동일 입력에서 동일 confidence report가 생성된다(LLM 호출 없음).
- Gateway는 이 use-case를 호출할 수 있는 public export를 갖는다.
- 후속 Gateway 배선 후 모든 요청에 confidence score와 decision이 생성된다.

### Phase 2 — Preset 정책 연결

- 작업 유형별 threshold 설정
- flow별 spawn budget 설정
- low confidence action 설정
- personal override 지원

구현 상태:

- Preset Harness Flow 상세에 `신뢰도 정책` 탭을 추가한다.
- Flow별 `threshold`, `spawnBudgetHint`, `lowConfidenceAction`은 `LocalWorkflowDeclaration.confidencePolicy`로 저장된다.
- Team Service는 `agents.collab.yaml`의 `workflows[]`에 confidence policy를 함께 영속화한다.
- Chat Gateway는 선택된 handoff flow의 `confidencePolicy.threshold`와 `confidencePolicy.spawnBudgetHint`를 confidence evaluator 입력으로 사용한다.
- `lowConfidenceAction`은 저장/표시까지 연결한다. 실제 자동 spawn/approval 전환은 Phase 3에서 활성화한다.

완료 기준:

- Preset에서 threshold와 budget을 조정할 수 있다.
- Chat Gateway가 Preset 정책을 반영한다.

### Phase 3 — Dynamic Workflow Planning / Agent-led Orchestration

- confidence가 threshold 미만이거나 작업이 복합적이면 AI planner가 workflow topology를 제안
- 등록된 team/personal agent pool에서 적절한 agent 조합 선택
- 기존 agent가 부족하면 session-scoped dynamic agent 후보 생성
- spawn budget 초과 방지
- dynamic agent는 자동 영속 등록하지 않고 quality loop 개선 후보로만 남김
- 각 node에 role, purpose, required context, expected output contract 부여
- 각 edge에 handoff strategy와 전파 가능한 context 범위 명시
- confidence report를 WorkflowAgentPanel에 표시
- v1에서는 `dynamic_workflow_plan` trace와 WorkflowAgentPanel 표시를 먼저 적용한다.
  실제 자동 spawn은 workflow plan policy, Preset low-confidence action, approval 정책이 확정된 뒤 활성화한다.

구현 상태:

- Chat Gateway는 confidence evaluator에 팀 agent 후보 전체를 전달한다.
- confidence가 threshold 미만이면 선택된 handoff flow의 `lowConfidenceAction`을 해석해 실행 전 gate 또는 planning trace를 남긴다.
- trace detail에는 `recommendedAgents`, `missingContext`, `risks`, `spawnBudget`, `lowConfidenceAction`을 포함한다.
- 아직 AI workflow planner와 dynamic agent node 생성은 구현되지 않았다.
- 실제 추가 모델 호출/자동 병렬 spawn은 아직 수행하지 않는다. 비용, 승인 정책, consensus validation, dynamic workflow policy가 확정된 뒤 활성화한다.

완료 기준:

- 낮은 confidence 또는 복합 작업 요청은 AI가 workflow plan을 제안한다.
- plan은 등록 agent 우선, dynamic agent 보완 순서로 구성된다.
- 각 agent node의 호출 이유, expected output, handoff context가 UI에 표시된다.
- spawn budget을 초과하거나 handoff context가 부족하면 request_context/request_approval/stop으로 전환된다.

### Phase 4 — Consensus Validation

- agent output 비교
- dissent 기록
- quorum/agreement 계산
- proceed / approval / stop 결정

구현 상태:

- `features/agent-runtime/application/use-cases/validate-agent-consensus-use-case.ts`를 추가했다.
- consensus는 agent output 간 keyword overlap 기반의 결정론적 agreement score를 계산한다.
- quorum, dissent count, unresolved risks, decision, recommendations를 `ConsensusReport`로 반환한다.
- Chat Gateway는 같은 Orchestrator run 안에 완료된 sub-agent output이 2개 이상 있을 때만 `consensus` trace를 생성한다.
- `workspace_edit` output 또는 unresolved risk가 있으면 합의만으로 진행하지 않고 approval 성격의 decision을 반환한다.
- Workflow timeline과 WorkflowAgentPanel에서 `consensus` trace를 `Agent 합의`로 표시한다.
- 자동 병렬 spawn이 아직 꺼져 있으므로, 현재는 복수 sub-agent output이 생기는 런타임에서만 report가 생성된다.

완료 기준:

- 여러 agent가 실행된 경우 consensus report가 생성된다.
- 위험 작업은 합의만으로 바로 실행되지 않고 approval gate를 통과한다.

### Phase 5 — Harness Metric 통합

- confidence 관련 metric 추가
- WorkflowObservation에 confidence report 저장
- QualitySignal과 ImprovementProposal에 연결

구현 상태:

- `WorkflowObservation`에 선택 필드 `confidence`, `consensus`를 추가했다.
- Harness Metric에 다음 WORKFLOW 지표를 추가했다.
  - `workflow.low_confidence_ratio`
  - `workflow.confidence_recovery_rate`
  - `workflow.consensus_approval_ratio`
  - `workflow.consensus_dissent_count`
- `workflow-quality-profile`의 `assessQuality` 계산에 confidence/consensus 지표를 연결했다.
- Preset Harness Metric 목록에 confidence/consensus 관련 항목을 노출했다.
- Chat Gateway는 sub-agent run 종료 시 confidence observation을, Orchestrator run 종료 시 consensus observation을 `RecordWorkflowObservation` use-case로 기록한다.
- 현재 Chat Gateway의 품질 repo는 인메모리 composition이다. 장기 보존과 개선 제안 UI 연결은 후속 저장소 어댑터에서 다룬다.

완료 기준:

- low confidence 반복 패턴이 Preset 개선 후보로 나타난다.
- context/handoff/agent instruction 개선이 품질 루프에서 제안된다.

---

## 12. Acceptance Criteria

- Confidence는 모델 자기평가가 아니라 Collab의 실행 조건으로 계산된다.
- Chat Gateway는 agent 실행 전에 confidence report를 생성한다.
- 낮은 confidence는 실패가 아니라 orchestration 전환 신호로 쓰인다.
- Preset에서 threshold, spawn budget, low confidence action을 조정할 수 있다.
- Multi-agent 실행은 spawn budget을 넘지 않는다.
- 여러 agent 결과는 consensus validation을 거친다.
- 위험 작업은 confidence가 높아도 tool policy와 approval gate를 우회하지 않는다.
- Confidence 결과는 trace, session store, quality observation에 남는다.
- 반복되는 low confidence 원인은 engineering quality improvement 후보가 된다.

---

## 13. 우선순위

1. `features/agent-runtime`에 confidence domain/use-case 추가
2. Chat Gateway에서 confidence report 생성
3. `Worked for` timeline과 WorkflowAgentPanel에 confidence 표시
4. Preset Harness Flow에 threshold/spawn budget 설정 추가
5. Context Inspection 결과와 confidence 연결
6. Consensus validation 추가
7. HarnessMetricConfig에 confidence metric 추가
