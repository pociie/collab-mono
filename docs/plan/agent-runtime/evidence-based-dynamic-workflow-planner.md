# Evidence-Based Dynamic Workflow Planner Refactor Plan

작성일: 2026-06-29

## 목적

`features/agent-runtime`의 dynamic workflow planner와 confidence 판단을 특정 문장 구조나 키워드에 강하게 결합된 방식에서
LightRAG / route contract / context inspection / capability card 기반의 evidence-driven 구조로 전환한다.

핵심 변경은 다음이다.

- 사용자 문장에 `리뷰`, `보안`, `배포`, `테스트`가 포함되었는지로 subagent를 결정하지 않는다.
- confidence dimension, route contract, tool policy, context sufficiency, verification evidence를 조합해 필요한 역할을 계산한다.
- 등록 agent가 충분하면 등록 agent를 우선 사용하고, coverage가 부족할 때만 run/session 범위 dynamic agent를 제안한다.
- planner는 제안만 만들고, materializer/validator가 spawn budget, approval, handoff, sandbox boundary를 검증한다.

이 계획은 [agent-system-confidence.md](../context/agent-system-confidence.md)의 신뢰도 모델을 구현 구조로 구체화한다.

## 참고 자료

- Blake Crosley, “AI 시스템 구축: RAG에서 에이전트까지”
  - RAG/파인튜닝은 검색과 추론을 해결하지만 orchestration은 별도 문제라고 설명한다.
  - confidence trigger, spawn budget, consensus validation, context isolation이 agent orchestration의 핵심으로 제시된다.
  - https://blakecrosley.com/ko/blog/building-ai-systems-rag-to-agents
- Anthropic, “Building effective agents”
  - 단순하고 composable한 pattern을 우선하고, 복잡도는 성능상 필요할 때만 추가하라고 권장한다.
  - routing, parallelization, orchestrator-workers, evaluator-optimizer를 작업 성격에 맞게 선택해야 한다.
  - agent는 tool/environment feedback과 guardrail이 있어야 한다.
  - https://www.anthropic.com/engineering/building-effective-agents
- LangChain Multi-agent docs
  - multi-agent가 필요한 이유를 context management, distributed development, parallelization으로 설명한다.
  - subagents, handoffs, skills, router, custom workflow를 구분하며, context engineering을 중심 개념으로 둔다.
  - https://docs.langchain.com/oss/javascript/langchain/multi-agent
- OpenAI Agents SDK docs
  - SDK 경로는 application server가 orchestration, tools, state, approvals를 직접 소유할 때 적합하다.
  - sandbox, orchestration/handoffs, guardrails/human review, observability/evals를 별도 concern으로 다룬다.
  - https://developers.openai.com/api/docs/guides/agents
- “Agentic AI with Orchestrator-Agent Trust”
  - trust-aware orchestration과 RAG-based reasoning을 결합해 agent confidence를 조정하는 연구 방향을 보여준다.
  - https://arxiv.org/abs/2507.10571
- “Reinforced Agent: Inference-Time Feedback for Tool-Calling Agents”
  - reviewer agent를 실행 루프 안에 넣어 tool selection/scope 오류를 사전에 줄이는 구조를 제안한다.
  - https://arxiv.org/abs/2604.27233

## 현재 문제

### 1. Dynamic workflow role need가 문장 keyword에 묶여 있음

현재 [plan-dynamic-workflow-use-case.ts](../../../apps/components/core-domain/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts)는 다음 방식으로 역할을 고른다.

```ts
if (
  includesAny(text, ['risk', '리스크', '검토', 'review', '위험', '보안', '권한', '삭제', '배포'])
) {
  role = 'risk_reviewer';
}

if (includesAny(text, ['test', '테스트', '검증', 'verification', 'regression'])) {
  role = 'test_planner';
}
```

이 방식은 다음 문제가 있다.

- “보안 리뷰만 해줘” 같은 read-only 작업도 위험 실행처럼 과대평가할 수 있다.
- “토큰 rotation 자동화”처럼 단어는 적지만 실제 risk가 높은 작업을 놓칠 수 있다.
- LightRAG가 제공하는 route/context evidence를 사용하지 못한다.
- 등록 agent capability와 output contract가 충분한지 평가하지 않고 문자열 유사도로 matching한다.

### 2. Confidence 평가가 문장 keyword에 묶여 있음

[evaluate-execution-confidence-use-case.ts](../../../apps/components/core-domain/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts)는 `AMBIGUOUS_WORDS`, `RISK_WORDS`를 직접 검사한다.

이것은 conversation에서 제거한 semantic phrase set과 같은 종류의 문제다.
agent-runtime은 “무슨 의미인가?”를 다시 분류하지 않고,
route contract와 runtime evidence를 보고 “현재 실행해도 안전한가?”를 평가해야 한다.

### 3. Agent matching이 keyword matching에 묶여 있음

현재 planner는 agent id/name/scope/skill/mcp/hook 문자열을 합친 뒤 `need.keywords`와 비교한다.
이 방식은 capability contract가 아니라 문자열 표면 유사도다.

### 4. Quality gate가 특정 파일 구조에 묶여 있음

[quality-gate-adapter.ts](../../../apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/quality-gate-adapter.ts)는 `src/modules/([a-z-]+)` pattern으로 scope boundary를 판단한다.
현재 Collab은 `RuntimeFilesystemMount`, workspace root, artifact/session/temp mount를 갖고 있으므로 경로 검증은 파일시스템 sandbox policy로 이동해야 한다.

## 설계 원칙

### 1. Agent-runtime은 의미 분류기가 아니다

`agent-runtime`은 사용자 문장의 route 의미를 판단하지 않는다.
그 책임은 `conversation`, structured router, LightRAG routing knowledge에 있다.

agent-runtime의 책임:

- context / handoff / tool / MCP / skill이 충분한지 판단
- 실행 권한과 sandbox가 적절한지 판단
- 단일 agent로 충분한지, registered agent가 필요한지, dynamic agent가 필요한지 판단
- 실행 전/중/후 guardrail과 trace를 남김

### 2. Confidence는 orchestration safety다

문서의 정의를 따른다.

```text
confidence = 현재 요청을 주어진 context, 권한, agent 구성, 검증 수단 아래에서 안전하게 실행할 수 있는 정도
```

따라서 confidence 계산은 다음 evidence를 사용한다.

- Route contract: route kind, topology, approval policy, tool policy, required capabilities/context
- Context inspection: missing/risky/misplaced context
- Runtime manifest: model, provider, workspace, loaded context count
- Sandbox/mount: read/write boundary, native tool allowance
- Verification evidence: tests, diff, output contract, review criteria
- Agent capability coverage: required role/output/capability를 등록 agent가 만족하는지
- LightRAG evidence: 관련 plan/context/handoff/quality 문서에서 가져온 근거

### 3. Dynamic workflow planner는 role need를 evidence로 만든다

planner는 문장 keyword를 role로 변환하지 않는다.
다음 evidence에서 role need를 도출한다.

```text
confidence.dimensions.risk.score < threshold
  -> risk_reviewer 후보

confidence.dimensions.verifiability.score 낮음
  -> test_planner 또는 review agent 후보

confidence.dimensions.contextSufficiency.score 낮음
  -> context_scout 또는 request_context

confidence.dimensions.domainComplexity.score 낮음
  -> registered specialist agent 우선

registered agent coverage 부족
  -> dynamic agent 제안
```

### 4. Registered agent 우선, dynamic agent는 보완

- 사용자가 등록한 team/personal agent pool을 우선한다.
- 등록 agent가 required capability/output/context를 만족하지 못할 때만 dynamic agent를 만든다.
- dynamic agent는 run/session 범위에서만 유효하다.
- 반복적으로 유용한 dynamic role은 quality loop에서 preset 개선 후보로 제안한다.

### 5. Planner와 Validator를 분리한다

planner는 가능한 workflow graph를 제안한다.
validator는 다음을 검증한다.

- spawn budget 초과 여부
- approval 필요 여부
- dynamic agent 권한 boundary
- handoff edge 정합성
- context isolation/sufficiency
- filesystem sandbox compatibility

## 목표 구조

```text
PrepareRuntimeExecutionUseCase
  -> RuntimeTaskProfileDeriver
  -> EvaluateExecutionConfidenceUseCase
  -> DynamicWorkflowEvidenceCompiler
  -> EvidenceBasedDynamicWorkflowPlanner
  -> MaterializeDynamicWorkflowPlanUseCase
  -> ValidateDynamicWorkflowPlanUseCase
```

## 개념 모델

### RuntimeTaskProfile

작업 의미를 문장으로 재분류하지 않고, route/context/runtime evidence를 하나의 실행 profile로 모은다.

```ts
export interface RuntimeTaskProfile {
  readonly routeKind: 'status_query' | 'workspace_edit_plan' | 'model_response';
  readonly outputKind: string;
  readonly actionAuthority: 'read_only' | 'plan_only' | 'write_after_approval' | 'write_granted';
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly toolRisk: RuntimeToolRiskProfile;
  readonly contextRisk: RuntimeContextRiskProfile;
  readonly verification: RuntimeVerificationEvidence;
  readonly capabilityCoverage: AgentCapabilityCoverageReport;
  readonly knowledgeEvidence: readonly RuntimeWorkflowKnowledgeEvidence[];
}
```

### RuntimeWorkflowKnowledgeEvidence

LightRAG 또는 local routing knowledge에서 온 근거다.
agent-runtime은 LightRAG 구현체를 직접 import하지 않고, 이미 정규화된 evidence만 받는다.

```ts
export interface RuntimeWorkflowKnowledgeEvidence {
  readonly id: string;
  readonly source: 'lightrag' | 'local_manifest' | 'handoff' | 'quality_observation';
  readonly supportsRoleNeeds: readonly DynamicWorkflowRole[];
  readonly supportsCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly riskSignals: readonly string[];
  readonly verificationSignals: readonly string[];
  readonly confidence: number;
  readonly summary: string;
}
```

### DynamicWorkflowRoleNeed

`RoleNeed`는 keyword bundle이 아니라 evidence에서 생성되는 value object가 된다.

```ts
export type DynamicWorkflowRole =
  | 'implementation_planner'
  | 'risk_reviewer'
  | 'test_planner'
  | 'design_reviewer'
  | 'context_scout'
  | 'domain_specialist';

export interface DynamicWorkflowRoleNeed {
  readonly role: DynamicWorkflowRole;
  readonly reason: string;
  readonly evidenceIds: readonly string[];
  readonly expectedOutput: DynamicWorkflowExpectedOutput;
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly priority: 'required' | 'recommended' | 'optional';
}
```

### AgentCapabilityCoverageReport

문자열 match 대신 capability coverage를 계산한다.

```ts
export interface AgentCapabilityCoverageReport {
  readonly requiredCapabilities: readonly string[];
  readonly coveredCapabilities: readonly string[];
  readonly missingCapabilities: readonly string[];
  readonly candidateScores: readonly AgentCapabilityScore[];
  readonly coverageRatio: number;
}

export interface AgentCapabilityScore {
  readonly agentId: string;
  readonly score: number;
  readonly matchedCapabilities: readonly string[];
  readonly matchedOutputKinds: readonly string[];
  readonly matchedContextKinds: readonly string[];
  readonly reasons: readonly string[];
}
```

## 판단 기준

초기 기준값은 domain policy로 둔다. 상수는 테스트와 harness metric으로 조정 가능해야 한다.

### Risk reviewer 후보

조건 중 하나가 참이면 `risk_reviewer` need를 만든다.

- `confidence.dimensions.risk.score < 0.62`
- `confidence.requiredApprovals.length > 0`
- `runtimeTaskProfile.toolRisk.shellAllowed === true`
- `runtimeTaskProfile.toolRisk.workspaceWriteAllowed === true` 이고 `verification.hasDiff === false`
- `knowledgeEvidence.riskSignals.length > 0`
- route contract approval policy가 `workspace_edit`, `high_risk`, `agent_config` approval을 요구

우선순위:

- `risk.score < 0.45` 또는 approval required이면 `required`
- 그 외는 `recommended`

### Test planner / review agent 후보

조건 중 하나가 참이면 `test_planner` 또는 review role을 만든다.

- `confidence.dimensions.verifiability.score < 0.60`
- `outputContract.requiresVerification === true`
- `workspace_edit_plan`인데 `verification.hasTests === false`
- `verification.hasOutputContract === false`이면서 output이 downstream contract로 소비됨
- LightRAG evidence가 과거 비슷한 작업에서 verification 실패를 보고

역할 선택:

- 테스트 실행/계획 agent가 등록되어 있으면 `test_planner`
- 테스트 agent가 없고 review capability만 있으면 `risk_reviewer` 또는 `domain_specialist`
- 둘 다 없으면 dynamic `test_planner`

### Context scout / request_context 후보

조건:

- `confidence.dimensions.contextSufficiency.score < 0.68`
- `inspection.status === 'insufficient'`
- `confidence.missingContext.length > 0`
- handoff evidence gate가 reload 또는 review를 요구
- route contract `contextPlan.missingKinds.length > 0`

결정:

- 필수 context가 없고 자동 hydration 후보가 없으면 `decision=request_context`
- 자동 hydration 후보가 있으면 `context_scout` node를 만들고 handoff strategy는 `context_request`

### Registered specialist 우선

조건:

- `confidence.dimensions.domainComplexity.score < 0.72`
- required capabilities가 2개 이상
- route topology가 `orchestrator_worker`, `parallel`, `evaluator_optimizer`
- LightRAG evidence가 specialist role을 지지

선택:

- `AgentCapabilityCoverageReport.candidateScores` 상위 agent 중 coverage가 `0.7+`이면 registered agent 사용
- `0.5 ~ 0.69`이면 registered agent + dynamic reviewer 또는 context scout 보완
- `< 0.5`이면 dynamic agent 제안 또는 context request

### Dynamic agent 제안

조건:

- role need가 `required`인데 registered coverage가 `0.7` 미만
- spawn budget 여유가 있음
- tool policy / sandbox가 dynamic agent에 허용 가능한 최소 권한을 제공
- approval이 필요한 경우 validator가 승인 surface를 만들 수 있음

제약:

- dynamic agent는 `.collab.artifact` 또는 team preset에 자동 저장하지 않는다.
- dynamic agent는 run/session TTL을 가진다.
- dynamic agent는 required context kinds와 allowed tools를 명시해야 한다.

## 인터페이스 설계

`typescript-interface-usecase-design.md` 지침에 따라 use-case가 구체 구현에 직접 의존하지 않게 한다.

### RuntimeTaskProfileDeriver

```ts
export interface RuntimeTaskProfileDeriver {
  derive(input: RuntimeTaskProfileDerivationInput): RuntimeTaskProfile;
}
```

입력:

- `ContextAssemblyPlan`
- route/runtime policy
- context inspection report
- route contract projection
- LightRAG / quality evidence
- runtime filesystem mount

### DynamicWorkflowEvidenceCompiler

```ts
export interface DynamicWorkflowEvidenceCompiler {
  compile(input: DynamicWorkflowEvidenceInput): DynamicWorkflowEvidenceBundle;
}

export interface DynamicWorkflowEvidenceBundle {
  readonly roleNeeds: readonly DynamicWorkflowRoleNeed[];
  readonly capabilityCoverage: AgentCapabilityCoverageReport;
  readonly decisionHints: readonly DynamicWorkflowDecisionHint[];
}
```

### AgentCapabilityMatcher

```ts
export interface AgentCapabilityMatcher {
  match(input: AgentCapabilityMatchInput): AgentCapabilityCoverageReport;
}
```

문자열 keyword가 아니라 다음을 비교한다.

- required capabilities
- outputKinds
- preferredRoutes
- context requirements
- risk profile
- tool/MCP/skill compatibility

### EvidenceBasedDynamicWorkflowPlanner

```ts
export interface DynamicWorkflowPlanner {
  plan(input: EvidenceBasedDynamicWorkflowPlanningInput): DynamicWorkflowPlan;
}
```

기존 `PlanDynamicWorkflow` inbound port는 유지하고, 내부 구현을 교체한다.

## 모듈 배치

```text
features/agent-runtime/
  domain/confidence/
    runtime-task-profile.ts
    workflow-role-need.ts
    agent-capability-coverage.ts
    dynamic-workflow-policy.ts

  application/
    runtime-task-profile-deriver.ts
    dynamic-workflow-evidence-compiler.ts
    agent-capability-matcher.ts
    use-cases/
      plan-dynamic-workflow-use-case.ts
      evaluate-execution-confidence-use-case.ts

  adapters/
    outbound/
      framework/openai-agents/
        quality-gate-adapter.ts
```

## 리팩토링 단계

### Phase 1. Characterization test 추가

현행 planner의 의도한 동작을 보존하되, keyword가 아니라 evidence로 기대값을 표현한다.

테스트 케이스:

- `risk.score < 0.62`이면 risk reviewer role need 생성
- `verifiability.score < 0.60`이면 test planner role need 생성
- `contextSufficiency.score < 0.68`이면 context scout 또는 request_context
- registered agent coverage가 충분하면 registered agent 사용
- coverage 부족 + budget 여유면 dynamic agent 생성
- spawn budget 초과 시 rejected option 생성

### Phase 2. RuntimeTaskProfile 도입

- `inferChatRuntimeTaskClass`의 regex 기반 security 추론 제거
- `RuntimeTaskProfileDeriver` 추가
- `PrepareRuntimeExecutionUseCase`에서 confidence 평가 전에 profile 생성
- `EvaluateExecutionConfidenceInput.task.taskClass`는 profile에서 계산한 값을 사용

기존 API는 유지하되 내부 계산 원천을 바꾼다.

### Phase 3. Confidence keyword 제거

- `AMBIGUOUS_WORDS`, `RISK_WORDS` 제거
- ambiguity는 route judgement confidence, clarification surface, context missing, output contract ambiguity로 계산
- risk는 approval policy, tool policy, sandbox, context risk, knowledge evidence로 계산
- domain complexity는 required capabilities, work areas, capability coverage, topology로 계산

### Phase 4. Evidence compiler 구현

- `DynamicWorkflowEvidenceCompiler`가 confidence dimensions와 task profile을 받아 role need를 만든다.
- 기존 `roleNeeds()`의 keyword list 제거
- role need는 `evidenceIds`와 `reason`을 가진다.

### Phase 5. AgentCapabilityMatcher 구현

- 기존 `normalizedAgentText()` / `need.keywords` matching 제거
- capability/output/context/preferred route 기반 score 계산
- 등록 agent coverage가 낮으면 dynamic agent 후보로 전환

### Phase 6. Planner 교체

- `createPlanDynamicWorkflowUseCase()` 내부에서 evidence compiler + capability matcher를 사용
- planner는 role need priority와 spawn budget 기준으로 node를 만든다.
- edge handoff strategy는 expected output과 context sufficiency evidence로 결정한다.

### Phase 7. Quality gate scope boundary 개선

- `quality-gate-adapter.ts`의 `src/modules/...` regex 제거
- output에서 path-like reference를 추출하되, 검증은 `RuntimeFilesystemSandboxPolicy` / `RuntimeFilesystemMount` 기준으로 수행
- SDK별 adapter는 동일한 sandbox-aware scope validator를 사용

### Phase 8. Harness / observer metric 연결

새 metric 후보:

- `workflow.role_need_source_ratio`
- `workflow.registered_agent_coverage_ratio`
- `workflow.dynamic_agent_created_ratio`
- `workflow.keywordless_planner_ratio`
- `workflow.verification_gap_to_test_agent_ratio`
- `workflow.context_gap_to_context_scout_ratio`

## 테스트 계획

### Unit

- `RuntimeTaskProfileDeriver`
- `DynamicWorkflowEvidenceCompiler`
- `AgentCapabilityMatcher`
- `createPlanDynamicWorkflowUseCase`
- `createEvaluateExecutionConfidenceUseCase`
- `quality-gate-adapter` scope boundary

### E2E / harness

- 동일한 의미의 다른 표현이 같은 role need를 만든다.
- 위험 단어가 없어도 tool/sandbox/approval evidence로 risk reviewer가 붙는다.
- 위험 단어가 있어도 read-only review면 workspace approval로 과승격하지 않는다.
- context 부족은 context scout 또는 request_context로 전환된다.
- 등록 agent coverage가 높으면 dynamic agent를 만들지 않는다.
- 등록 agent coverage가 낮고 budget이 있으면 dynamic agent를 만든다.

## 완료 기준

- `plan-dynamic-workflow-use-case.ts`에서 사용자 문장 keyword list가 제거된다.
- `evaluate-execution-confidence-use-case.ts`에서 `AMBIGUOUS_WORDS`, `RISK_WORDS`가 제거된다.
- dynamic workflow role need는 confidence/context/verification/capability evidence로 생성된다.
- registered agent matching은 keyword가 아니라 capability coverage로 수행된다.
- quality gate scope boundary는 고정 `src/modules` regex에 의존하지 않는다.
- 기존 agent-runtime tests와 e2e route tests가 통과한다.

## 구현 상태

2026-06-29 기준 다음 항목을 구현했다.

- `RuntimeTaskProfile`, `RuntimeToolRiskProfile`, `RuntimeContextRiskProfile`, `RuntimeVerificationEvidence`,
  `DynamicWorkflowRoleNeed`, `AgentCapabilityCoverageReport` 도메인 타입 추가
- `RuntimeTaskProfileDeriver` 추가
- `DynamicWorkflowEvidenceCompiler` 추가
- `AgentCapabilityMatcher` 추가
- `EvaluateExecutionConfidenceInput`에 `runtimeTaskProfile` 연결
- `evaluate-execution-confidence-use-case.ts`의 `AMBIGUOUS_WORDS`, `RISK_WORDS` 제거
- `plan-dynamic-workflow-use-case.ts`의 사용자 문장 keyword 기반 role need 제거
- dynamic workflow planner가 confidence dimensions, runtime task profile, context inspection, capability coverage 기반으로 node를 생성하도록 변경
- registered agent matching을 `need.keywords`가 아니라 capability/output/context coverage 기반으로 변경
- `materialize-dynamic-workflow-use-case.ts`의 output kind 추론을 regex에서 scope alias map으로 변경
- `quality-gate-adapter.ts`의 `src/modules/...` 고정 path regex 제거
- `chat-runtime-policy.ts`의 content regex 기반 work area/review flow 추정을 route/declaration 기반으로 축소
- keyword 없이 confidence evidence만으로 risk reviewer와 test planner가 생성되는 regression test 추가

검증:

- `npm run typecheck --workspace @collab/feature-agent-runtime`
- `npm test --workspace @collab/feature-agent-runtime`
- `npm run test --workspace @collab/e2e`

남은 후속 후보:

- `run-negotiation-session-use-case.ts`의 output summary text 판단을 negotiation trigger/evidence enum으로 전환
- `tool-runtime/tool-planner.ts`의 자연어 tool trigger를 LightRAG/tool capability evidence로 점진 전환
- LightRAG에서 온 `RuntimeWorkflowKnowledgeEvidence`를 chat-gateway runtime preparation 입력으로 실제 연결

## 비목표

- LightRAG adapter를 `features/agent-runtime`에 직접 import하지 않는다.
- dynamic agent를 team/personal preset에 자동 저장하지 않는다.
- 모든 workflow를 multi-agent로 만들지 않는다.
- 단순 작업은 여전히 single agent 또는 direct response로 처리한다.
