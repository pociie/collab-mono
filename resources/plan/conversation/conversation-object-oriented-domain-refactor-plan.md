# Conversation Object-Oriented Domain Refactor Plan

## 목적

`features/conversation` 모듈의 도메인 모델을 `typescript-interface-usecase-design.md` 지침에 맞춰 객체지향적으로 리팩토링한다.

목표는 기능 변경이 아니라 다음 구조로 점진 이행하는 것이다.

- 조건문 기반 도메인 판단을 객체 메서드와 다형성으로 이동한다.
- Aggregate Root와 Entity/Value Object가 자신의 불변식과 생명주기 규칙을 캡슐화한다.
- 기존 public function export는 호환성을 위해 유지하되 내부 구현은 도메인 객체에 위임한다.
- repository/API 경계에서는 snapshot DTO를 유지하고, 도메인 내부에서는 class 기반 객체를 사용한다.
- 새 class/interface/factory 이름에는 `Entity`, `Aggregate`, `ValueObject` 같은 DDD 구성요소명을 붙이지 않고, `Session`, `Message`, `Channel`, `InstructionExchange`처럼 도메인 개념만 표현한다.

## 현재 문제

### AdjustmentSurface

현재 `requiresSelection`, `requiresInput`은 `kind` 조건문으로 판단한다.

문제:

- 새 surface kind가 추가될 때마다 외부 조건문을 수정해야 한다.
- selection/input/blocking 규칙이 surface 객체가 아니라 helper 함수에 흩어진다.
- `AdjustmentSurface`가 조정 UI/응답 정책을 가진 도메인 개념이 아니라 단순 DTO처럼 사용된다.

목표:

- `AdjustmentSurface`를 polymorphic domain object로 전환한다.
- `SingleSelectAdjustmentSurface`, `VisualSelectAdjustmentSurface`, `CodeDirectionAdjustmentSurface`, `QaReviewAdjustmentSurface`, `FormAdjustmentSurface`가 각자의 `requiresSelection`, `requiresInput`, `isBlocking` 규칙을 제공한다.
- 기존 `requiresSelection(surface)` 함수는 제거하지 않고 `surface.requiresSelection()`으로 위임한다.

### Channel

현재 `policyOf`, `openedChannel`, `canAccept`, `isForkedChannel`은 plain object와 helper 함수로 흩어져 있다.

문제:

- channel policy와 channel 상태 전이가 `Channel` 객체 안에 캡슐화되지 않는다.
- dispatch policy가 map 기반 값으로 표현되어 정책 객체로 확장하기 어렵다.
- use-case가 `canAccept(channel)` 같은 외부 helper에 의존한다.

목표:

- `Channel`이 채널 상태와 dispatch 방식을 캡슐화한다.
- dispatch 판단은 `NoDispatch`, `BlockingDispatch`, `ForkingDispatch` 객체로 분리한다.
- repository/API 경계는 `ChannelSnapshot`을 사용하고, application/use-case는 `Channel` 객체 메서드를 사용한다.
- 기존 `openedChannel`, `canAccept`, `policyOf`, `isForkedChannel`은 호환 wrapper로 유지한다.

## 단계별 계획

## 진행 현황

- Phase 1 완료: `AdjustmentSurface`를 class 기반 polymorphic domain object로 전환했다. 기존 `requiresSelection`, `requiresInput`, `isBlocking` 함수는 호환 wrapper로 유지하고 내부에서는 surface 메서드에 위임한다.
- Phase 2 일부 완료: OpenAI instruction processor의 approval adjustment 생성 지점을 `adjustmentSurfaceFromSnapshot` factory 사용으로 전환했다.
- Phase 3 일부 완료: `Channel` factory namespace와 `ChannelSnapshot`을 추가했다. 기존 `openedChannel`, `policyOf`, `canAccept`, `isForkedChannel`은 compatibility wrapper로 유지하고 `Channel`에 위임한다. 이전 단계에서 사용하던 `ConversationChannel`, `ChannelAggregate` export는 호환 경로로만 남긴다.
- Phase 4 완료: `ConversationDispatch`, `NoDispatch`, `BlockingDispatch`, `ForkingDispatch`를 도입해 channel dispatch 판단을 객체에 위임했다.
- Phase 5 일부 완료: `receive-instruction-use-case`의 channel 수락 판단과 block/fork 분기를 `Channel.fromSnapshot(...)` 메서드 호출로 전환했다.
- Phase 6 일부 완료: `Exchange` 생명주기 규칙을 `InstructionExchange` class로 이동했다. 기존 `instructionReceived`, `replyDelivered`, `instructionWithdrawn`, `isAwaiting`, `isSettled`는 compatibility wrapper로 유지한다.
- Phase 7 일부 완료: `Session`을 도입해 conversation messages/exchanges 컬렉션 변경을 캡슐화했다. `Message` factory namespace를 도입해 메시지 생성 경로를 `Message.participant`, `Message.thinking`, `Message.replyFrom`처럼 표현했다.
- Phase 8 일부 완료: `Plan`을 도입해 계획 제안, 승인, 조정 요청/해결, 단계 완료, 진행률 계산을 객체 메서드로 이동했다. 기존 `createPlanExecution`, `planProposed`, `planConfirmed`, `coordinationRequested`, `coordinationResolvedAt`, `stepConcluded`, `progressOf`, `pendingAdjustments`, `readySteps`는 compatibility wrapper로 유지한다.
- Phase 9 일부 완료: `receive-instruction-use-case`의 sequential/fork orchestration을 업무 사건 단위 함수로 분리했다. 단일 응답 기록 경로는 `Message.replyFromThinking`을 사용해 thinking 메시지 외 입력을 조용히 무시하지 않도록 했다.
- Phase 10 일부 완료: `Step`을 도입하고 `ExecutionStep` snapshot에 optional `coordination` 정보를 추가했다. 조정 요청 시 `adjustmentId`와 step의 연결을 `Plan` 내부에 기록하고, 조정 제출 시 `adjustmentId`로 정확한 step만 재개하도록 전환했다.
- Phase 11 일부 완료: `Coordination`을 도입해 subagent 제안, 사용자 응답, 해결/거절 상태 전이를 객체 메서드로 이동했다. 기존 `coordinationOpened`, `coordinationProposalAdded`, `coordinationResponseSubmitted`, `coordinationResolved`는 compatibility wrapper로 유지한다.
- Phase 12 일부 완료: `ControlSurface` 객체 계층을 도입해 디자인 시안, 추가 지침 요청, 권한 확인, 범위 조정, 검토 체크리스트 surface가 각자 adjustment UI를 생성하도록 전환했다. 기존 surface factory 함수는 compatibility wrapper로 유지한다.
- Phase 13 일부 완료: control surface가 없는 coordination fallback template을 `coordinationAdjustmentFactory` 객체와 kind별 adjustment 객체로 분리했다. `materializeCoordinationAdjustment`는 control surface 우선, 없으면 factory-selected adjustment 객체 경로로 동작한다.
- Phase 14 일부 완료: `ControlPlaneComposer`, `ControlPlaneDraft`, surface need 객체를 도입해 route 결과에서 어떤 control surface를 만들지 결정하는 조건을 객체 협력으로 이동했다. 기존 `composeWorkflowControlPlane`은 compatibility wrapper로 유지한다.
- Phase 15 일부 완료: `RouteContractCompiler`, `DeterministicRouteJudgement`, `RouteContextPlan`, `RouteExecutionPolicy`, `AgentSelection`, `GovernedRoute`를 도입해 route contract 조립과 judgement/context/tool/approval/agent 선택 판단을 객체 협력으로 이동했다. 기존 `compileAgentWorkflowRouteContract`는 compatibility wrapper로 유지한다.
- Phase 16 일부 완료: `RequestSurface`, `RequestTargets`, `RequestAuthority`, `RequestSafety`, `Continuation`, `InstructionSignals`, `InstructionEvidence`, `InstructionIntentDecision`을 도입해 입력 표면 신호와 intent 결정 흐름을 객체 협력으로 이동했다. 기존 `analyzeRequestSurfaceSignal`, `extractContinuationSignal`, `analyzeInstructionSignals`, `classifyInstructionIntent`는 compatibility wrapper로 유지한다.
- Phase 17 일부 완료: `InstructionRoute`, `JudgementRoute`, `RouteGovernance`, `ControlPlaneCoordination`을 도입해 deterministic route fallback, structured judgement route 변환, route governance, control plane coordination 생성을 객체 협력으로 이동했다. 기존 public function은 compatibility wrapper로 유지한다.
- Phase 18 일부 완료: `Workflow`, `ConversationMemory`, `Anchor`, `DiscussionThread`, `PreparedInput`, `SelectedModel`을 도입해 주변 도메인 모델의 상태 전이와 불변식을 객체 협력으로 이동했다. 기존 public function은 compatibility wrapper로 유지한다.

### Phase 1 — AdjustmentSurface 다형성 도입

작업:

1. `AdjustmentSurfaceSnapshot` DTO를 추가한다.
2. `AdjustmentSurface` interface에 `isBlocking`, `requiresSelection`, `requiresInput`, `toSnapshot` 계약을 추가한다.
3. kind별 class를 추가한다.
4. `adjustmentSurfaceFromSnapshot` factory를 추가한다.
5. 기존 helper 함수는 class 메서드로 위임한다.
6. surface variant별 테스트를 추가한다.

검증:

- `npm test --workspace @collab/feature-conversation`
- `npm run typecheck --workspace @collab/feature-conversation`

### Phase 2 — AdjustmentSurface 사용처 전환

작업:

1. `ExecutionEvent`에서 adjustment surface가 domain object를 받을 수 있는지 확인한다.
2. adjustment 생성 위치가 있다면 factory를 사용하도록 변경한다.
3. 기존 plain object snapshot 입력은 `adjustmentSurfaceFromSnapshot`으로 복원한다.

### Phase 3 — Channel 도입

작업:

1. `ChannelSnapshot`과 `Channel` factory namespace를 추가한다.
2. `Channel.open`, `Channel.fromSnapshot`, `toSnapshot`을 제공한다.
3. `canAcceptInstruction`, `isForked`, `block`, `reopen`, `close` 메서드를 추가한다.
4. 기존 helper 함수는 `Channel` 메서드로 위임한다.
5. channel policy 테스트를 class 중심으로 보강한다.

### Phase 4 — Channel dispatch 다형성 도입

작업:

1. `ConversationDispatch` interface를 추가한다.
2. `NoDispatch`, `BlockingDispatch`, `ForkingDispatch`를 추가한다.
3. `policyOf(mode)`는 dispatch 객체에 위임한다.
4. `Channel.canAcceptInstruction`은 dispatch 객체에 위임한다.
5. `Channel.dispatchesByBlocking`, `Channel.dispatchesByForking`을 제공한다.

현재 상태:

- 완료했다.
- `DispatchPolicy` 값 타입은 snapshot/API 호환을 위해 유지한다.
- 다음 작업에서는 `receive-instruction-use-case` 내부의 sequential/fork orchestration을 더 작은 함수로 분리한다.

### Phase 5 — Use Case와 Repository 경계 정리

작업:

1. repository 저장 경계는 snapshot을 유지한다.
2. application/use-case에서는 `Channel` domain object를 사용하도록 전환한다.
3. 기존 plain object spread 기반 상태 변경은 도메인 메서드로 대체한다.

현재 상태:

- `receive-instruction-use-case`의 수락 판단은 `Channel.fromSnapshot(...).canAcceptInstruction()`으로 전환했다.
- `receive-instruction-use-case`의 block/fork 분기는 `dispatchesByBlocking`, `dispatchesByForking`으로 전환했다.
- `open-chat-session-use-case`는 `Channel.open(...).toSnapshot()` 경로를 사용한다.
- 테스트 fixture, repository contract는 아직 snapshot 중심 호환 구조를 유지한다.

### Phase 6 — InstructionExchange 생명주기 캡슐화

작업:

1. `ExchangeSnapshot`을 추가한다.
2. `InstructionExchange.receive`, `InstructionExchange.fromSnapshot`, `toSnapshot`을 제공한다.
3. `deliverReply`, `withdrawInstruction`, `isAwaiting`, `isSettled`를 객체 메서드로 제공한다.
4. 기존 exchange helper 함수는 `InstructionExchange` 메서드에 위임한다.
5. `receive-instruction-use-case`, `halt-execution-use-case`에서 exchange 상태 전이를 객체 메서드로 전환한다.

현재 상태:

- 완료했다.
- 다음 작업에서는 `Conversation`이 `InstructionExchange` snapshot을 직접 patch하지 않고 객체 메서드 결과를 기록하도록 더 정리한다.

### Phase 7 — Session과 Message 도입

작업:

1. `ConversationSnapshot`을 추가한다.
2. `Session.start`, `Session.fromSnapshot`, `toSnapshot`을 제공한다.
3. `recordMessage`, `replaceMessage`, `recordExchange`, `settleExchange`, `findExchangeById`, `findExchangeOf`, `hasActiveExchange`, `latestExchange`를 객체 메서드로 제공한다.
4. 기존 conversation helper 함수는 `Session` 메서드에 위임한다.
5. `Message` factory namespace를 제공한다.
6. 기존 message helper 함수는 `Message` factory에 위임한다.
7. `receive-instruction-use-case`, `halt-execution-use-case`, `publish-message-use-case`를 `Session`/`Message` 사용 경로로 전환한다.

현재 상태:

- 완료했다.
- `Channel`/`Message`는 기존 snapshot 타입 이름과 충돌하지 않도록 barrel에서는 type export를 유지하고, 값 namespace는 직접 모듈 import 또는 내부 wrapper에서 사용한다.

### Phase 8 — Plan 상태 전이 캡슐화

작업:

1. `Plan.start`, `Plan.fromSnapshot`, `toSnapshot`을 제공한다.
2. `propose`, `confirm`, `requestCoordination`, `resolveCoordination`, `concludeStep`을 객체 메서드로 제공한다.
3. `progress`, `pendingAdjustments`, `readySteps`, `stepAwaitingCoordination`을 객체 계산/조회 메서드로 제공한다.
4. 기존 plan helper 함수는 `Plan` 메서드에 위임한다.
5. `receive-instruction-use-case`, `confirm-execution-plan-use-case`, `submit-adjustment-use-case`를 `Plan` 사용 경로로 전환한다.

현재 상태:

- 완료했다.
- `PlanExecution` 타입은 repository/port/snapshot 호환을 위해 유지한다.
- 다음 작업에서는 `adjustmentId`와 plan step의 연결을 더 명확하게 표현한다.

### Phase 9 — ReceiveInstruction orchestration 분해

작업:

1. sequential 수락 흐름을 `recordAcceptedInstruction`으로 분리한다.
2. 단일 응답 기록 흐름을 `recordSingleReply`로 분리한다.
3. forked instruction 시작 흐름을 `openForkedInstruction`으로 분리한다.
4. plan 제안/조정 요청/단계 완료 이벤트 반영을 각각 `recordProposedPlan`, `recordRequestedCoordination`, `concludePlanStep`으로 분리한다.
5. `Message.replyFromThinking`을 도입해 실제 응답 대체 경로에서 잘못된 source message를 실패로 드러낸다.

현재 상태:

- 완료했다.
- 함수는 아직 use-case 파일 내부에 둔다. 이후 동일한 흐름이 재사용되거나 테스트 필요성이 커지면 application 협력 객체로 승격한다.

### Phase 10 — Step 조정 연결 모델링

작업:

1. `StepCoordination` snapshot을 추가한다.
2. `ExecutionStep` snapshot에 optional `coordination` 정보를 추가한다.
3. `Step`을 도입해 step 상태 판단과 조정 요청/해결을 캡슐화한다.
4. `Plan.requestStepCoordination(stepId, adjustmentId)`를 제공한다.
5. `Plan.resolveStepCoordination(adjustmentId)`를 제공한다.
6. `Plan.stepAwaitingAdjustment(adjustmentId)`를 제공한다.
7. `receive-instruction-use-case`의 조정 요청 반영은 `stepId`와 `adjustmentId`를 함께 기록한다.
8. `submit-adjustment-use-case`는 첫 pending step이 아니라 제출된 `adjustmentId`와 연결된 step만 재개한다.

현재 상태:

- 완료했다.
- 기존 `requestCoordination(stepId)`, `resolveCoordination(stepId)`, `stepAwaitingCoordination()`은 호환 경로로 유지한다.
- 다음 작업에서는 `CoordinationRequest` 자체도 객체화해 subagent 제안, 사용자 응답, 거절/해결 상태 전이를 캡슐화한다.

### Phase 11 — Coordination 생명주기 캡슐화

작업:

1. `Coordination.open`, `Coordination.fromSnapshot`, `toSnapshot`을 제공한다.
2. `addProposal`, `submitResponse`, `resolve`를 객체 메서드로 제공한다.
3. `isOpen`, `isResolved`, `isRejected`를 상태 조회 메서드로 제공한다.
4. open 상태에서만 proposal/response/resolve가 반영되도록 캡슐화한다.
5. `reject_and_cancel`은 rejected, 나머지 resolution action은 resolved로 전환하는 규칙을 객체 안에 둔다.
6. resolution response 자동 기록 규칙을 객체 안에 둔다.
7. 기존 coordination helper 함수는 `Coordination` 메서드에 위임한다.

현재 상태:

- 완료했다.
- `CoordinationRequest` 타입은 chat-gateway DTO 경계를 위해 유지한다.
- 다음 작업에서는 `coordination-adjustment-template`과 `workflow-control-surface`를 검토해 control surface 생성 규칙을 객체/다형성 경로로 이동할 수 있는지 확인한다.

### Phase 12 — ControlSurface adjustment 생성 다형성

작업:

1. `ControlSurface` 계약을 추가한다.
2. `DesignAlternatives`, `Clarification`, `PermissionGate`, `ScopeAdjustment`, `ReviewChecklist`을 추가한다.
3. 각 surface 객체가 `materializeAdjustment(coordination)`을 통해 자신에게 맞는 adjustment UI를 생성한다.
4. `controlSurfaceFromSnapshot` factory를 추가한다.
5. 기존 `designAlternativeGallerySurface`, `clarificationRequestSurface`, `permissionGateSurface`, `scopeAdjustmentSurface`는 compatibility wrapper로 유지한다.
6. `materializeCoordinationAdjustment`는 control surface가 있는 경우 surface 객체에 adjustment 생성을 위임한다.

현재 상태:

- 완료했다.
- control surface가 없는 coordination은 기존 kind 기반 fallback template을 유지한다.
- 다음 작업에서는 fallback template도 별도 객체로 분리하거나, `workflow-control-surface`의 surface 생성 정책을 더 작은 도메인 개념으로 나눌지 검토한다.

### Phase 13 — CoordinationAdjustment fallback factory

작업:

1. fallback coordination adjustment 생성을 함수가 아니라 `coordinationAdjustmentFactory` 객체로 표현한다.
2. `CoordinationAdjustment` 계약을 추가한다.
3. `ContextRequestAdjustment`, `ScopeChangeAdjustment`, `AgentDisagreementAdjustment`, `HandoffReviewAdjustment`, `PermissionDecisionAdjustment`를 추가한다.
4. `coordinationAdjustmentFactory.create(coordination)`이 coordination kind에 맞는 adjustment 객체를 반환한다.
5. `materializeCoordinationAdjustment`는 control surface가 없는 경우 factory-selected adjustment 객체에 위임한다.
6. 기존 public wrapper인 `materializeCoordinationAdjustment`, `coordinationWithAdjustmentTemplate`는 유지한다.

현재 상태:

- 완료했다.
- 다음 작업에서는 `route-control-plane.domain-policy`의 surface 구성 조건을 더 작은 객체로 분리해 control plane composition을 객체지향적으로 정리한다.

### Phase 14 — ControlPlane composition 객체화

작업:

1. `ControlPlaneComposer`를 추가한다.
2. `ControlPlaneDraft`를 추가해 artifact expectation과 surface 누적을 캡슐화한다.
3. `DesignAlternativeNeed`, `ClarificationNeed`, `PermissionNeed`, `WorkspaceEditVisibility`, `ScopeReductionNeed`를 추가한다.
4. 각 need 객체가 자신의 조건과 surface 생성 책임을 갖도록 한다.
5. 기존 `composeWorkflowControlPlane`은 `ControlPlaneComposer.compose`에 위임하는 wrapper로 유지한다.
6. composer 객체 경로 테스트를 추가한다.

현재 상태:

- 완료했다.
- 다음 작업에서는 `agent-workflow-route-contract`에 남아 있는 route/authority/topology 판단 함수를 객체화하거나, agent-runtime의 dynamic workflow planning use-case를 같은 원칙으로 리팩토링할지 선택한다.

### Phase 15 — RouteContract compiler 객체화

작업:

1. `RouteContractCompiler`를 추가한다.
2. `DeterministicRouteJudgement`를 추가해 structured judgement가 없을 때의 fallback judgement 생성을 캡슐화한다.
3. `RouteContextPlan`을 추가해 required/optional/missing context 계산을 캡슐화한다.
4. `RouteExecutionPolicy`를 추가해 governed authority를 tool/approval policy로 변환한다.
5. `AgentSelection`을 추가해 selected agent와 runtime dynamic fallback 선택을 캡슐화한다.
6. `GovernedRoute`를 추가해 governed decision 기반 route kind/topology 보정을 캡슐화한다.
7. 기존 `compileAgentWorkflowRouteContract`는 `RouteContractCompiler.compile`에 위임하는 wrapper로 유지한다.

현재 상태:

- 완료했다.
- 다음 작업에서는 conversation input analyzer 계층 또는 application use-case 내부 helper 승격 여부를 검토한다.

### Phase 16 — Input analyzer 객체화

작업:

1. `Continuation`을 추가해 연속성 표현, scope hint, workflow continuation 판단을 캡슐화한다.
2. `RequestSurface`를 추가해 사용자 요청의 표면 신호 snapshot 생성을 담당한다.
3. `RequestTargets`, `RequestAuthority`, `RequestSafety`를 추가해 대상, 쓰기 권한, 안전성 hint 생성을 각각 객체 메서드로 이동한다.
4. `InstructionSignals`를 추가해 request surface와 intent evidence를 조립한다.
5. `InstructionEvidence`를 추가해 request surface evidence를 instruction intent evidence로 변환한다.
6. `InstructionIntentDecision`을 추가해 쓰기 금지, 승인 요청, workspace change 같은 deterministic decision을 캡슐화한다.
7. 기존 public wrapper인 `analyzeRequestSurfaceSignal`, `extractContinuationSignal`, `isExplicitWorkflowContinuation`, `analyzeInstructionSignals`, `classifyInstructionIntent`는 유지한다.
8. 상태 문의/계획 요청/워크플로 관리 같은 의미 route는 이 계층에서 키워드 기반으로 확정하지 않고 structured router와 route contract가 판단하도록 유지한다.

현재 상태:

- 완료했다.
- route 변환과 governance 정리는 Phase 17에서 이어서 진행했다.

### Phase 17 — Route decision과 governance 객체화

작업:

1. `InstructionRoute`를 추가해 deterministic route fallback을 객체 메서드로 이동한다.
2. `JudgementRoute`를 추가해 structured router judgement에서 conversation route를 도출하는 책임을 객체로 이동한다.
3. `RouteGovernance`를 추가해 route authority 보정과 차단 판단을 캡슐화한다.
4. `WriteDenial`, `WorkspaceWriteAccess`, `AgentConfigurationApproval`, `HighRiskApproval`을 추가해 route governance rule을 각각 독립 객체로 분리한다.
5. `ControlPlaneCoordination`을 추가해 workflow control plane surface에서 coordination request를 생성하는 흐름을 객체로 이동한다.
6. 기존 public wrapper인 `deterministicRouteFallback`, `routeForInstructionIntent`, `routeForLlmRouteJudgement`, `governRouteDecision`, `coordinationRequestsForControlPlane`은 유지한다.
7. `ChannelAggregate` alias는 기존 import 호환을 위해 유지하되 deprecated로 표시하고 신규 코드에서는 `Channel`만 사용한다.

현재 상태:

- 완료했다.
- 주변 모델 객체화는 Phase 18에서 이어서 진행했다.

### Phase 18 — 주변 도메인 모델 객체화

작업:

1. `Workflow`를 추가해 entry step, next step, step lookup, approval gate, dependency readiness 판단을 캡슐화한다.
2. `ConversationMemory`를 추가해 sequential memory 생성, turn 조회, fork snapshot 생성, snapshot restore를 캡슐화한다.
3. `Anchor`를 추가해 anchor capture, display description, same target 판단을 캡슐화한다.
4. `DiscussionThread`를 추가해 thread open, reply 추가, resolve 가능 여부, resolve 상태 전이를 캡슐화한다.
5. `PreparedInput`을 추가해 input compose 불변식, attachment/model override 판단을 캡슐화한다.
6. `SelectedModel`을 추가해 session model selection과 default model 비교를 캡슐화한다.
7. `open-chat-session-use-case`, `receive-instruction-use-case`, `publish-message-use-case`, `close-discussion-use-case`가 새 객체 경로를 사용하도록 전환한다.
8. 기존 public wrapper인 `entrySteps`, `nextStepsAfter`, `findStep`, `hasApprovalGates`, `isStepReady`, `createMemory`, `turnsOf`, `forkContextFor`, `restoredFrom`, `anchorCaptured`, `describeAnchor`, `isSameAnchor`, `openThread`, `addReply`, `canResolve`, `inputComposed`, `isReadyToSend`, `hasAttachments`, `hasModelOverride`, `modelSelected`, `isNonDefaultModel`은 유지한다.

현재 상태:

- 완료했다.
- 다음 작업에서는 `ExecutionEvent` type guard, `coordination-adjustment-template`의 fallback switch, test file naming(`*-aggregate.test.ts`)처럼 낮은 우선순위의 잔여 정리를 검토한다.

## 원칙

- class 도입은 도메인 규칙이 있는 객체부터 시작한다.
- 단순 DTO는 class로 바꾸지 않는다.
- 외부 직렬화 경계에서는 snapshot을 유지한다.
- public API 제거는 별도 단계에서 진행한다.
- 기존 helper 함수는 compatibility wrapper로 두고, 내부 구현만 객체 메서드로 이동한다.
- 새 이름은 도메인 언어만 사용한다. `Entity`, `Aggregate`, `ValueObject`, `Manager`, `Handler` 같은 구조/기술 용어는 파일명 정책에 필요한 경우를 제외하고 타입명에 사용하지 않는다.
