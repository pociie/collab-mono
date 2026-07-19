# Agent Runtime Interface & Use Case Refactor Plan

## 목적

`features/agent-runtime` 모듈을 `artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md` 지침에 맞춰 리팩토링한다.
목표는 현재 기능을 유지하면서 use case가 구체 구현과 절차적 조립에 과하게 결합된 부분을 줄이고, 도메인 개념을 협력 인터페이스로 표현하는 것이다.

## 현재 문제 지도

### 1. 중심 use case가 너무 많은 협력을 직접 생성한다

`prepare-runtime-execution-use-case.ts`는 runtime 실행 준비의 중심 흐름을 담당한다. 현재 이 파일은 다음 협력을 파일 상단에서 직접 생성한다.

- context inspection
- execution confidence evaluation
- runtime task profile derivation
- dynamic workflow planning
- dynamic workflow materialization

이 구조는 기능은 동작하지만, use case가 협력 객체의 구체 생성 방식에 묶인다. 테스트 대역, 정책 교체, LightRAG evidence 실험, SDK별 runtime behavior 분리 작업이 어려워진다.

### 2. application 레이어의 역할 이름이 아직 충분히 계약 중심이 아니다

`DynamicWorkflowEvidenceCompiler`, `AgentCapabilityMatcher`, `RuntimeTaskProfileDeriver`처럼 역할이 분리된 객체가 생겼지만, 일부 use case는 여전히 함수와 helper 조합으로 긴 절차를 구성한다.
리팩토링에서는 다음처럼 역할이 드러나는 인터페이스를 우선 사용한다.

- `RuntimeContextInspector`
- `RuntimeConfidenceEvaluator`
- `RuntimeTaskProfileDeriver`
- `RuntimePolicyHookDispatcher`
- `RuntimeWorkflowPlanner`
- `RuntimeWorkflowMaterializer`
- `RuntimePreparationTraceProjector`

### 3. tool planning은 추천 evidence 생성과 정책 적용이 섞일 여지가 있다

`tool-runtime/tool-planner.ts`는 자연어 trigger를 제거하고 recommendation evidence 기반으로 개선되었다. 다음 단계에서는 이를 더 명확하게 나눠야 한다.

- `ToolCapabilityRecommender`: LightRAG, MCP descriptor, tool descriptor에서 capability recommendation evidence 생성
- `AgentToolPlanner`: recommendation evidence와 policy를 받아 실제 tool plan 생성
- `ToolPolicyResolver`: workspace/session/provider 정책을 runtime policy로 정규화

### 4. SDK/CLI adapter factory가 선택과 생성 책임을 함께 가진다

OpenAI Agents SDK, Strands SDK, CLI driver는 같은 runtime driver contract 뒤로 이동했다. 그러나 factory와 adapter 일부는 여전히 선택, credential 해석, 구현체 생성을 한 곳에서 수행한다.
이후에는 다음 경계를 명확히 해야 한다.

- `AgentExecutionSelector`: 요청과 설정을 기준으로 실행 surface 선택
- `AgentRuntimeDriverFactory`: 선택된 surface에 맞는 driver port 반환
- 각 SDK/CLI adapter: 외부 SDK/CLI 타입 변환과 호출만 담당

## 리팩토링 원칙

1. 기능 동작은 유지한다.
2. public factory API는 가능한 한 호환성을 유지한다.
3. 먼저 중심 use case의 dependency injection 구조를 만들고, 이후 세부 협력 객체를 이동한다.
4. adapter나 SDK 타입은 application use case 밖에 둔다.
5. 새 인터페이스는 DTO 장식이 아니라 협력 역할이 분명한 경우에만 추가한다.

## 단계별 계획

### Phase 1. Runtime preparation use case DI 전환

대상:

- `application/use-cases/prepare-runtime-execution-use-case.ts`
- `application/ports/inbound/prepare-runtime-execution.ts`
- `application/index.ts`

작업:

- `PrepareRuntimeExecutionDependencies`를 정의한다.
- 기존 내부 singleton 생성 코드를 default dependency factory로 이동한다.
- `createPrepareRuntimeExecutionUseCase(deps?)` 형태로 변경한다.
- 기존 호출자는 인자를 넘기지 않아도 동일하게 동작하게 한다.
- 테스트에서는 필요한 협력 객체를 대역으로 교체할 수 있게 한다.

완료 기준:

- agent-runtime typecheck/test 통과
- chat-gateway typecheck/test 통과
- e2e route/runtime 테스트 통과

### Phase 2. Runtime workflow planning 협력 정리

대상:

- `dynamic-workflow-evidence-compiler.ts`
- `agent-capability-matcher.ts`
- `plan-dynamic-workflow-use-case.ts`

작업:

- planner가 evidence compiler와 capability matcher를 생성하지 않고 주입받게 한다.
- `RuntimeWorkflowPlanner` 개념을 명확히 한다.
- registered agent coverage, dynamic agent 제안, rejected option 생성을 별도 책임으로 분리할지 평가한다.

### Phase 3. Tool planning 포트화

대상:

- `application/tool-runtime/tool-planner.ts`
- `application/tool-runtime/tool-runtime.ts`

작업:

- `AgentToolPlanner` 인터페이스를 도입한다.
- recommendation evidence 생성과 tool plan 생성을 분리한다.
- LightRAG, MCP descriptor, provider tool descriptor는 `ToolCapabilityRecommender` 후보로 연결한다.

### Phase 4. SDK/CLI execution factory 정리

대상:

- `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
- `adapters/outbound/model-execution/workflow-ai-client-factory.ts`
- `adapters/outbound/model-execution/*runtime-driver.ts`

작업:

- selector, credential resolver, driver creation 책임을 분리한다.
- SDK/CLI 구현체는 application port만 구현하게 유지한다.
- NestJS DI에서는 port token 기준으로 driver factory를 교체할 수 있게 한다.

### Phase 5. Barrel export 정리

대상:

- `application/index.ts`
- `index.ts`
- `model-execution.ts`

작업:

- 도메인 타입, application port, adapter factory export를 구분한다.
- 불필요하게 adapter 구현체가 root export로 노출되는지 점검한다.

## 구현 상태

### 완료: Phase 1. Runtime preparation use case DI 전환

`createPrepareRuntimeExecutionUseCase()`는 기존 인자 없는 호출을 유지하면서 `PrepareRuntimeExecutionDependencies`를 주입받을 수 있게 변경한다.
이로써 context inspector, confidence evaluator, task profile deriver, policy hook dispatcher, dynamic workflow planner/materializer, trace projector를 테스트 대역이나 다른 정책 구현체로 교체할 수 있다.

### 진행: Phase 2. Runtime workflow planning 협력 정리

`createPlanDynamicWorkflowUseCase()`도 `PlanDynamicWorkflowDependencies`를 통해 evidence compiler와 capability matcher를 주입받을 수 있게 변경한다.
이 작업은 planner가 자체적으로 협력 객체를 생성하지 않고, workflow planning 흐름만 담당하도록 만드는 단계다.

### 진행: Phase 3. Tool planning 포트화

`tool-runtime/tool-planner.ts`는 `AgentToolPlanner` 계약을 제공한다.
기존 `planAgentTools()`는 호환 wrapper로 유지하고, 새 `createAgentToolPlanner()`는 `ToolPolicyResolver`를 주입받을 수 있게 한다.
이 단계의 목적은 tool recommendation evidence 생성과 policy 적용을 이후 별도 협력으로 분리할 수 있는 경계를 만드는 것이다.

### 진행: Phase 4. SDK/CLI execution factory 정리

`agent-runtime-driver-factory.ts`는 모델 설정 해석, 실행 surface 선택, surface별 driver build 책임을 주입 가능한 협력으로 분리한다.
기존 `createAgentRuntimeDriverForModel()` 호출은 유지하되, 다음 계약을 통해 NestJS DI와 테스트 대역을 연결할 수 있게 한다.

- `ExecutableModelResolver`
- `AgentExecutionSelector`
- `AgentRuntimeDriverBuilder`
- `WorkflowAIClientFactory`

이 단계는 OpenAI Agents SDK, Strands SDK, Local CLI 구현체를 바꾸지 않고 factory coordination 구조만 분리한다.

### 진행: Phase 5. Barrel export 정리

export 경계는 다음 규칙을 따른다.

- root `@collab/feature-agent-runtime`: domain 모델, application port, use case factory, runtime planning 계약을 노출한다.
- `@collab/feature-agent-runtime/model-execution`: NestJS composition root와 integration test가 사용할 concrete SDK/CLI adapter와 factory를 노출한다.
- adapter 구현체는 root export로 끌어올리지 않는다.
- application use case 조립에 필요한 dependency contract는 root export로 노출해 상위 모듈이 구현 파일 경로를 알 필요 없게 한다.

이번 단계에서는 Phase 1~3에서 추가된 `AgentToolPlanner`, `PlanDynamicWorkflowDependencies`, `PrepareRuntimeExecutionDependencies` 계열 계약을 root export에 보강하고, `model-execution.ts`를 integration surface로 명시한다.
