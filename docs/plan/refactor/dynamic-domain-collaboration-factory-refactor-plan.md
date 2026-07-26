# Dynamic Domain Collaboration Factory Refactor Plan

## 1. 목적

`chat-gateway`, `conversation`, `agent-runtime` 세 모듈은 점진적으로 헥사고날 아키텍처와 DDD 구조를 갖추고 있지만, 아직 다음 문제가 남아 있다.

- application 계층이 도메인 협력의 내부 절차를 많이 알고 있다.
- Factory가 단순 고정 조립으로만 이해되어, 비즈니스 맥락에 따라 다형 구현체를 동적으로 선택하는 구조가 약하다.
- `WorkspaceEditCompanionReviewer`, `WorkspaceEditConsensusGate`처럼 특정 1차 사용처에 묶인 포트 이름을 만들 위험이 있다.
- `chat-gateway`가 `conversation`, `agent-runtime`을 조합하는 orchestrator 역할을 하지만, orchestration language가 application helper에 흩어져 있다.
- 도메인 계층에 value object/projection/settlement는 많지만, 재사용 가능한 협력과 aggregate root가 충분히 드러나지 않는다.

이 계획의 목표는 세 모듈을 다음 방향으로 정렬하는 것이다.

- 도메인 계층은 aggregate root, policy, domain service를 통해 업무 협력을 표현한다.
- application 계층은 inbound port 구현체로서 domain collaboration과 outbound port를 연결한다.
- Factory는 concrete 구현체를 조합하되, 조건 기반 다형 선택을 지원한다.
- 비즈니스 판단은 Factory가 아니라 domain policy, aggregate, application selection request에 둔다.
- composition 계층은 NestJS DI와 feature composition factory를 통해 구현체 선택과 provider wiring을 담당한다.

## 2. 설계 원칙

### 2.1 Factory는 판단자가 아니라 조립자다

Factory는 조건에 따라 구현체를 선택할 수 있다. 다만 조건의 의미를 직접 판단하지 않는다.

나쁜 예:

```ts
if (route === 'workspace_edit_plan' && consensus.score < 0.7) {
  return new StrictWorkspaceEditReviewer(...);
}
```

좋은 예:

```ts
const selection = reviewPolicy.selectCompanionReview({
  route,
  confidence,
  toolPolicy,
  runtimeProfile,
});

return companionReviewFactory.create(selection);
```

여기서 `reviewPolicy`는 도메인 또는 application policy로서 비즈니스 판단을 수행한다. `companionReviewFactory`는 `selection`에 맞는 구현체를 조립한다.

### 2.2 재사용 가능한 capability port를 우선한다

1회성 포트 이름은 피한다.

피해야 할 이름:

- `WorkspaceEditCompanionReviewer`
- `WorkspaceEditConsensusGate`
- `WorkspaceEditNegotiationOpener`

우선할 이름:

- `CompanionWorkReviewer`
- `RunConsensusAssessor`
- `CoordinationNegotiationOpener`
- `RuntimeContextPreparer`
- `PromptRunJournal`
- `PromptRunClientNotifier`

workspace edit approval은 위 capability를 사용하는 하나의 협력 시나리오다.

### 2.3 Aggregate Root는 협력의 진입점이다

application이 여러 도메인 객체를 직접 조립하지 않는다. 협력 단위마다 Aggregate Root 또는 Domain Service가 진입점을 제공한다.

예:

```ts
const review = WorkspaceEditApprovalReviewSession.open(input);

const companionReview = await companionWorkReviewer.review(
  review.companionWorkRequest(),
);

const consensus = await runConsensusAssessor.assess(
  review.consensusAssessmentRequest(companionReview),
);

const negotiation = await negotiationOpener.open(
  review.negotiationRequest({ companionReview, consensus }),
);

const outcome = review.afterNegotiation({
  companionReview,
  consensus,
  negotiationSessionId: negotiation.id,
});
```

application은 외부 포트를 호출하지만, 요청 객체와 결과 해석은 aggregate root가 담당한다.

### 2.4 동적 선택은 Selection Object로 표현한다

Factory가 여러 구현체 중 하나를 선택해야 할 때는 primitive 조건을 직접 받지 않고 selection object를 받는다.

```ts
export type CompanionWorkReviewSelection = {
  readonly route: PromptRuntimeRoute;
  readonly mode: 'skip' | 'materialize_dynamic_workflow' | 'review_existing_outputs';
  readonly requiresRuntimeExecution: boolean;
  readonly requiredEvidence: readonly string[];
};
```

Factory는 이 selection을 구현체 조합으로 투영한다.

```ts
export interface CompanionWorkReviewerFactory {
  create(selection: CompanionWorkReviewSelection): CompanionWorkReviewer;
}
```

### 2.5 composition만 concrete를 안다

application use-case는 다음을 직접 하지 않는다.

- concrete adapter 생성
- SDK/CLI 구현체 선택
- concrete domain service 구현체 생성
- runtime env 기반 조건 분기

composition은 다음을 담당한다.

- provider token 정의
- concrete adapter 선택
- factory 구현체 구성
- NestJS provider wiring
- 환경 변수, 실행 옵션, runtime profile 기반 조립

## 3. 모듈별 목표 구조

## 3.1 chat-gateway

`chat-gateway`는 소비자이자 orchestrator다. `conversation`과 `agent-runtime`이 서로 의존하지 않도록 유지하고, 두 feature의 public surface를 application/composition에서 조합한다.

### 3.1.1 Domain Concepts

현재:

```text
domain/
  prompt-run/
  coordination/
  run-quality/
```

목표:

```text
domain/
  prompt-run/
    prompt-run-session/
    route-execution/
    runtime-context/
    companion-work/
    consensus/
    workspace-edit-approval/
  coordination/
  run-quality/
```

단기적으로 실제 디렉터리를 모두 옮기지 않아도 된다. 먼저 새 concept 안에 aggregate root와 reusable value object를 추가하고, 기존 파일은 wrapper 또는 legacy migration target으로 남긴다.

### 3.1.2 chat-gateway Aggregate 후보

#### PromptRunSession

책임:

- orchestrator run 시작
- sub-agent run 위임
- trace 기록 의도 생성
- final answer/failure/cancellation 상태 전이
- quality observation 가능 상태 판단

기존 흡수 대상:

- `PromptRunStart`
- `PromptRunTransition`
- `PromptRunLifecycle`
- `PromptRunFinalAnswerSettlement`
- `PromptRunFailureSettlement`

#### RouteExecution

책임:

- conversation route를 prompt runtime route로 해석
- route별 실행 요구사항 생성
- workspace edit, status query, model response 공통 실행 요청 생성

기존 흡수 대상:

- `PromptRoute`
- `RouteExecutionAuthorityAssessment`
- `PromptRunRouteExecutionProjection`
- `RouteCoordinationPlan`

#### RuntimeContextPreparation

책임:

- runtime manifest와 context assembly 결과를 prompt-run 관점으로 해석
- pre-execution interruption 판단
- context sufficiency review request 생성
- handoff reload loaded/deferred/requested 상태 생성

기존 흡수 대상:

- `PromptRunRuntimePreparationSettlement`
- `PromptRunManifestProjection`
- `PromptRunContextAssemblySettlement`
- `PromptRunContextEvidence*`

#### CompanionWorkReview

책임:

- primary run 결과를 바탕으로 companion work 필요 여부 표현
- companion review request 생성
- companion 결과를 prompt-run 도메인 결과로 정규화

재사용 대상:

- workspace edit approval
- model response quality review
- status report validation
- handoff revision review

#### RunConsensusAssessment

책임:

- primary run + companion outputs에 대한 consensus assessment request 생성
- proceed, stop, request_context, proceed_with_approval 같은 결과 해석
- consensus trace intent 생성

재사용 대상:

- workspace edit approval gate
- model response final answer merge
- dynamic workflow consensus

#### WorkspaceEditApprovalReviewSession

책임:

- workspace edit plan approval review 협력의 aggregate root
- companion work request 생성
- consensus assessment request 생성
- coordination negotiation request 생성
- after negotiation outcome 생성
- approval request command 또는 closed gate command 생성

기존 흡수 대상:

- `WorkspaceEditApprovalReviewOutcome`
- `WorkspaceEditApprovalGateOutcome`
- `WorkspaceEditApprovalWaitingSettlement`
- `WorkspaceEditApprovalReadinessSettlement`
- `WorkspaceEditApprovalRequestProjection`

### 3.1.3 Reusable Application Ports

`application/ports/outbound/run/run-collaboration.ts`의 low-level port는 유지하되, 상위 use-case는 가능한 high-level port를 사용한다.

새 포트 후보:

```ts
export interface CompanionWorkReviewer {
  review(request: CompanionWorkReviewRequest): Promise<CompanionWorkReviewResult>;
}

export interface CompanionWorkReviewerFactory {
  create(selection: CompanionWorkReviewSelection): CompanionWorkReviewer;
}

export interface RunConsensusAssessor {
  assess(request: RunConsensusAssessmentRequest): Promise<RunConsensusAssessment>;
}

export interface RunConsensusAssessorFactory {
  create(selection: RunConsensusAssessmentSelection): RunConsensusAssessor;
}

export interface CoordinationNegotiationOpener {
  open(request: CoordinationNegotiationRequest): Promise<CoordinationNegotiationSession>;
}

export interface RuntimeContextPreparer {
  prepare(request: RuntimeContextPreparationRequest): Promise<RuntimeContextPreparationResult>;
}

export interface PromptRunJournal {
  record(transitions: readonly PromptRunTransitionIntent[]): Promise<void>;
}

export interface PromptRunClientNotifier {
  notify(events: readonly PromptRunClientNotification[]): Promise<void>;
}
```

포트는 `workspace-edit` 전용이 아니라 prompt-run route 전반에서 재사용 가능한 용어로 둔다.

### 3.1.4 Dynamic Factory Pattern

Factory는 selection object를 받아 구현체를 조합한다.

```ts
export interface PromptRunCollaborationFactory {
  companionWorkReviewer(selection: CompanionWorkReviewSelection): CompanionWorkReviewer;
  consensusAssessor(selection: RunConsensusAssessmentSelection): RunConsensusAssessor;
  negotiationOpener(selection: CoordinationNegotiationSelection): CoordinationNegotiationOpener;
}
```

selection은 domain/application policy가 만든다.

```ts
const review = WorkspaceEditApprovalReviewSession.open(input);
const companionSelection = review.companionWorkSelection({
  runtimeProfile,
  dynamicWorkflow,
  toolPolicy,
});
const companionReviewer = collaborationFactory.companionWorkReviewer(companionSelection);
```

Factory 내부는 concrete adapter나 helper를 조합할 수 있다.

```ts
class DefaultPromptRunCollaborationFactory implements PromptRunCollaborationFactory {
  companionWorkReviewer(selection: CompanionWorkReviewSelection): CompanionWorkReviewer {
    if (selection.mode === 'skip') return this.noopCompanionReviewer;
    if (selection.mode === 'materialize_dynamic_workflow') return this.dynamicWorkflowReviewer;
    return this.existingOutputReviewer;
  }
}
```

조건 분기는 허용된다. 단, `selection.mode`가 이미 비즈니스 판단을 담고 있어야 한다.

### 3.1.5 Composition Layout

현재:

```text
composition/
  chat-gateway.tokens.ts
  chat-gateway.providers.ts
```

목표:

```text
composition/
  index.ts
  tokens.ts
  prompt-run/
    prompt-run.providers.ts
    prompt-run-collaboration.factory.ts
  runtime/
    runtime.providers.ts
  coordination/
    coordination.providers.ts
  approvals/
    approval.providers.ts
  quality/
    quality.providers.ts
```

NestJS provider는 capability token을 제공한다.

```ts
{
  provide: PROMPT_RUN_COLLABORATION_FACTORY,
  useFactory: (
    dynamicWorkflowReviewer,
    noopCompanionReviewer,
    consensusAssessor,
    negotiationOpener,
  ) => new DefaultPromptRunCollaborationFactory({
    dynamicWorkflowReviewer,
    noopCompanionReviewer,
    consensusAssessor,
    negotiationOpener,
  }),
  inject: [
    DYNAMIC_WORKFLOW_COMPANION_REVIEWER,
    NOOP_COMPANION_WORK_REVIEWER,
    RUN_CONSENSUS_ASSESSOR,
    COORDINATION_NEGOTIATION_OPENER,
  ],
}
```

## 3.2 conversation

`conversation`은 사용자 입력, channel, execution plan, coordination surface를 다루는 feature다. `agent-runtime`을 몰라야 한다.

### 3.2.1 Domain Concepts

현재 개념:

- conversation
- channel
- input
- execution
- workflow
- thread
- memory

리팩토링 목표:

- `ConversationSession` aggregate가 instruction/exchange/message 상태 전이를 소유한다.
- `Channel` aggregate가 blocking/forking/open/closed dispatch 규칙을 행위로 제공한다.
- `ExecutionPlan` aggregate가 plan proposal/confirmation/coordination/conclusion을 소유한다.
- `CoordinationRequest`와 `CoordinationApproval`이 settled/rejected/resolved 상태를 캡슐화한다.
- route 판단은 `InstructionRoute`와 `RouteGovernancePolicy`로 표현한다.

### 3.2.2 Reusable Ports and Factories

conversation 내부 Factory는 route/workflow 선택 구현체를 조합한다.

```ts
export interface InstructionRoutePlanner {
  plan(request: InstructionRouteRequest): Promise<InstructionRoutePlan>;
}

export interface InstructionRoutePlannerFactory {
  create(selection: InstructionRoutePlannerSelection): InstructionRoutePlanner;
}
```

selection 예:

```ts
export type InstructionRoutePlannerSelection = {
  readonly surface: 'chat' | 'workflow_coordination' | 'approval_resolution';
  readonly knowledgeMode: 'structured_only' | 'knowledge_augmented';
  readonly requiresNegotiationSurface: boolean;
};
```

비즈니스 판단:

- domain policy 또는 route governance가 selection을 만든다.
- factory는 selection에 맞는 planner 구현체를 조합한다.

composition:

```text
features/conversation/composition/
  index.ts
  instruction-routing.ts
  coordination-flow.ts
  workflow-registries.ts
  conversation-module.ts
```

외부 노출:

- `inbound.ts`: use-case port contract
- `read-model.ts`: route/read projection
- `composition/index.ts`: module composition entry

### 3.2.3 chat-gateway와의 관계

chat-gateway는 conversation의 public inbound/composition/read-model만 사용한다.

허용:

```ts
import type { RouteInstructionRequest } from '@collab/feature-conversation/inbound';
import type { ConversationInstructionRoute } from '@collab/feature-conversation/read-model';
```

금지:

```ts
import { RouteGovernancePolicy } from '@collab/feature-conversation/domain/...';
import { ReceiveInstructionUseCase } from '@collab/feature-conversation/application/...';
```

## 3.3 agent-runtime

`agent-runtime`은 context, handoff, tool policy, SDK/CLI runtime execution, dynamic workflow, quality/confidence를 담당한다. `conversation`을 몰라야 한다.

### 3.3.1 Domain Concepts

주요 concept:

- runtime-session
- context-package
- handoff
- tooling
- confidence
- workflow-declaration
- quality
- trace

강화 목표:

- `RuntimeExecutionSession` aggregate가 model driver run, tool projection, trace event를 표현한다.
- `RuntimeContextPackage` aggregate가 loaded context, handoff package, context budget을 표현한다.
- `RuntimeToolCapabilitySet`이 skill/mcp/hook capability를 domain object로 표현한다.
- `DynamicWorkflowPlan`과 `DynamicWorkflowMaterialization`이 evidence 기반 workflow 생성 결과를 표현한다.
- `RuntimeExecutionDriverSelectionPolicy`가 CLI/OpenAI Agents SDK/Strands SDK 선택 판단을 담당한다.

### 3.3.2 Dynamic Runtime Driver Factory

현재 CLI/OpenAI Agents SDK/Strands SDK를 동일한 driver contract 뒤에 두려는 구조가 있다. 이 구조를 selection object 기반으로 정리한다.

```ts
export type RuntimeExecutionDriverSelection = {
  readonly surface: 'cli' | 'openai_agents' | 'strands';
  readonly requiresNativeMcp: boolean;
  readonly requiresNativeHandoff: boolean;
  readonly sandboxMode: 'workspace' | 'artifact' | 'restricted';
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
};

export interface RuntimeExecutionDriverFactory {
  create(selection: RuntimeExecutionDriverSelection): RuntimeExecutionDriver;
}
```

판단은 policy:

```ts
const selection = RuntimeExecutionDriverSelectionPolicy.from({
  runtimeProfile,
  toolPolicy,
  handoffPackage,
  modelPreference,
}).selection();
```

Factory는 concrete driver를 조합:

```ts
class DefaultRuntimeExecutionDriverFactory implements RuntimeExecutionDriverFactory {
  create(selection: RuntimeExecutionDriverSelection): RuntimeExecutionDriver {
    if (selection.surface === 'openai_agents') return this.openAiAgentsDriver;
    if (selection.surface === 'strands') return this.strandsDriver;
    return this.cliDriver;
  }
}
```

### 3.3.3 Composition Layout

현재 `features/agent-runtime/composition`은 capability별 파일이 이미 존재한다. 이를 dynamic factory 중심으로 정리한다.

목표:

```text
features/agent-runtime/composition/
  index.ts
  runtime-execution-preparation.ts
  runtime-model-adapters.ts
  runtime-execution-policy.ts
  dynamic-workflow-planning.ts
  dynamic-workflow-materialization.ts
  handoff-context-package.ts
  quality-observation.ts
```

각 composition entry는 concrete adapter를 숨기고, inbound use-case 또는 factory contract만 export한다.

## 4. Cross Module Dependency Direction

### 4.1 금지 방향

```text
conversation -> agent-runtime
agent-runtime -> conversation
conversation -> chat-gateway
agent-runtime -> chat-gateway
```

### 4.2 허용 방향

```text
chat-gateway application/composition -> conversation public surface
chat-gateway application/composition -> agent-runtime public surface
chat-gateway adapters -> external protocols
chat-gateway domain -> local value object only
```

chat-gateway domain이 feature read-model을 직접 해석하는 것은 migration target이다. application boundary에서 local value object로 변환한 뒤 domain에 전달한다.

## 5. 단계별 실행 계획

### Phase 1. Collaboration Inventory

작업:

- chat-gateway prompt-run route별 협력 inventory 작성
- conversation instruction routing / coordination inventory 작성
- agent-runtime runtime execution / context / handoff inventory 작성

산출물:

- 각 협력별 Aggregate Root, Policy, Domain Service, Factory, Port 후보표
- 1회성 포트 이름 제거 후보

검증:

- 문서 리뷰
- 중복 포트 이름 및 workspace-edit 전용 이름 탐지

### Phase 2. Reusable Domain Capability 도입

chat-gateway에 다음 도메인 concept를 추가한다.

- `companion-work`
- `consensus`
- `workspace-edit-approval`
- `runtime-context`
- `route-execution`

우선 구현:

- `WorkspaceEditApprovalReviewSession`
- `CompanionWorkReviewRequest`
- `RunConsensusAssessmentRequest`
- `CoordinationNegotiationRequest`
- `WorkspaceEditApprovalReviewOutcome`

검증:

- domain unit test
- domain layer dependency fitness

### Phase 3. Application Ports 정리

추가/정리할 포트:

- `CompanionWorkReviewer`
- `CompanionWorkReviewerFactory`
- `RunConsensusAssessor`
- `RunConsensusAssessorFactory`
- `CoordinationNegotiationOpener`
- `RuntimeContextPreparer`
- `PromptRunJournal`
- `PromptRunClientNotifier`

기존 `run-collaboration.ts`는 low-level run port로 유지하되, 상위 use-case에서 직접 노출되는 범위를 줄인다.

검증:

- typecheck
- 기존 application tests

### Phase 4. Factory Selection Object 도입

각 factory는 selection object를 입력으로 받는다.

- `CompanionWorkReviewSelection`
- `RunConsensusAssessmentSelection`
- `RuntimeExecutionDriverSelection`
- `InstructionRoutePlannerSelection`

Policy는 selection을 만든다. Factory는 selection을 구현체로 변환한다.

검증:

- factory unit test
- selection policy unit test
- concrete implementation import가 composition 밖으로 새지 않는지 fitness

### Phase 5. WorkspaceEditApprovalReview Use-Case 전환

현재 application의 `WorkspaceEditApprovalReview`를 다음 흐름으로 변경한다.

```ts
const review = WorkspaceEditApprovalReviewSession.open(command);
const companionReviewer = factory.companionWorkReviewer(review.companionWorkSelection());
const companionReview = await companionReviewer.review(review.companionWorkRequest());
const consensusAssessor = factory.consensusAssessor(review.consensusSelection(companionReview));
const consensus = await consensusAssessor.assess(review.consensusAssessmentRequest(companionReview));
const negotiation = await negotiationOpener.open(review.negotiationRequest({ companionReview, consensus }));
const outcome = review.afterNegotiation({ companionReview, consensus, negotiationSessionId: negotiation.id });
```

검증:

- 기존 workspace edit approval tests 유지
- application test는 port 호출과 outcome 반영 위주로 단순화

### Phase 6. Model Response / Status Query 재사용 검증

workspace edit에서 만든 capability가 다른 route에서도 재사용되는지 검증한다.

- model response dynamic companion review
- model response consensus final answer merge
- status query runtime text response
- status query consensus trace

필요하면 selection policy를 보강한다.

### Phase 7. conversation Factory/Policy 정리

conversation에서 route/workflow/coordination 선택을 factory selection object로 정리한다.

작업:

- `InstructionRoutePlannerSelection`
- `InstructionRoutePlannerFactory`
- `CoordinationFlowPolicy`
- `WorkflowRegistrySelection`

검증:

- conversation tests
- feature 간 직접 의존 없음

### Phase 8. agent-runtime Driver/Context Factory 정리

agent-runtime에서 runtime driver와 context/tool preparation을 selection object 기반으로 정리한다.

작업:

- `RuntimeExecutionDriverSelectionPolicy`
- `RuntimeExecutionDriverFactory`
- `RuntimeToolCapabilitySelection`
- `ContextPackagePreparationSelection`

검증:

- CLI/OpenAI Agents/Strands driver contract tests
- runtime filesystem sandbox tests
- context/handoff tests

### Phase 9. Composition 재구성

chat-gateway composition을 capability별로 나눈다.

```text
composition/
  index.ts
  tokens.ts
  prompt-run/
  runtime/
  coordination/
  approvals/
  quality/
```

NestJS provider는 factory와 port 중심으로 구성한다.

### Phase 10. Governance Fitness 강화

추가할 fitness:

- domain에서 application/adapters/composition import 금지
- application에서 concrete adapter import 금지
- application에서 concrete factory/service 직접 new 금지
- Factory 구현은 composition 또는 domain aggregate 내부 factory method로 제한
- standalone Factory는 composition에서만 생성
- feature 간 직접 import 금지
- chat-gateway domain의 feature read-model import 경고 또는 단계적 실패 전환

## 6. 완료 기준

- `conversation`과 `agent-runtime`은 서로 import하지 않는다.
- `chat-gateway`는 두 feature의 public surface만 사용한다.
- chat-gateway domain은 feature read-model을 직접 해석하지 않고 local value object를 사용한다.
- application use-case는 concrete 구현체를 직접 만들지 않는다.
- Factory는 selection object에 따라 concrete 구현체를 조합한다.
- selection object는 domain/application policy가 만든다.
- workspace edit approval에서 만든 companion/consensus/negotiation capability가 model response 또는 status query에서도 재사용된다.
- `npm run typecheck --workspace @collab/app-chat-gateway`
- conversation/agent-runtime unit tests
- `npm run fitness`

## 7. 첫 구현 권장 범위

처음부터 세 모듈을 동시에 크게 바꾸지 않는다.

1. chat-gateway `WorkspaceEditApprovalReviewSession`을 aggregate root로 확장한다.
2. `CompanionWorkReviewer`, `RunConsensusAssessor`, `CoordinationNegotiationOpener`를 workspace edit 전용이 아닌 재사용 port로 정의한다.
3. 기존 helper를 해당 port 구현체로 감싼다.
4. composition provider에서 factory를 조립한다.
5. workspace edit tests를 유지하며 application object literal 조립을 제거한다.
6. 같은 port를 model response 경로에 적용해 재사용성을 검증한다.

이 순서가 가장 안전하다. 현재 기능을 유지하면서도 도메인 협력이 application helper에서 aggregate root와 reusable capability port로 이동한다.
