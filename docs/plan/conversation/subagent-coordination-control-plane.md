# Subagent Coordination & Permission Negotiation Plan

작성일: 2026-06-28

## 배경

이 문서는 작업 지시가 들어왔을 때 Orchestrator와 subagent가 권한, 작업 범위, 도구 사용, 컨텍스트 부족,
agent 간 의견 불일치를 구조적으로 조정할 수 있도록 하는 계획이다.

참조 지침:

- `artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md`
- `resources/plan/conversation/agent-workflow-routing-plan.md`
- `resources/plan/context/context-runtime-workflow-tools-plan.md`

현재 Collab에는 이미 다음 기반이 있다.

- `engine/prompt`
  - `AdjustmentProposal`과 `RunAdjustment`가 사용자 또는 agent에게 질문/선택/폼/리뷰 요청을 만들 수 있다.
- `features/conversation`
  - instruction intent, route contract, approval/coordination 도메인의 기준점이 될 수 있는 구조가 있다.
- `features/agent-runtime`
  - handoff package, runtime policy hook, context inspection, confidence, consensus report가 있다.
- `apps/services/chat-gateway`
  - run registry, approval registry, workspace approval workflow, socket event publisher가 있다.
- `apps/web/react/src/pages/subagent`
  - 승인 대기 큐, live reasoning, runtime trace, MCP/Skill surface 표시 기반이 있다.

현재 부족한 것은 `ApprovalRequest`보다 앞에서 작동하는 **조정 세션 모델**이다.
approval은 "실행해도 되는가"에 답하지만, 실제 workflow에는 그 전에 다음 질문이 필요하다.

- 어떤 agent가 어떤 권한을 요청했는가?
- 다른 agent는 그 권한 요청에 동의하는가?
- 더 작은 권한 범위나 다른 작업 범위를 제안할 수 있는가?
- 컨텍스트가 부족해 추가 입력이 필요한가?
- tool/MCP/handoff policy가 block/warn/modify를 냈을 때 어떻게 사용자 또는 Orchestrator에게 전달할 것인가?

따라서 이 계획은 approval을 확장하는 것이 아니라, approval 앞단에
`CoordinationRequest` / `AgentCoordinationProposal` 계층을 추가하는 방향을 제안한다.

---

## 목표

1. subagent가 권한/작업 범위/도구 사용에 대해 명시적인 의견을 낼 수 있게 한다.
2. Orchestrator가 여러 subagent 의견을 모아 조정 요청을 만들 수 있게 한다.
3. 사용자 또는 Orchestrator가 조정 결과를 선택하면 approval, 재계획, 컨텍스트 요청, 중단 중 하나로 이어지게 한다.
4. 모든 조정 상태를 WebSocket snapshot/event로 subagent UI에서 실시간 표시한다.
5. 구현 중 `refactoring-guidelines.md`의 구조 원칙을 지켜 god gateway/component와 discriminator 분산을 늘리지 않는다.

## 비목표

- 기존 `ApprovalRequest`를 모든 조정 상태를 담는 거대 타입으로 만들지 않는다.
- `apps/services/chat-gateway`의 gateway/controller에 조정 도메인 규칙을 직접 추가하지 않는다.
- `apps/web/react/src/pages/subagent/index.tsx`를 더 비대한 god component로 키우지 않는다.
- LLM에게 권한 결정을 무조건 맡기지 않는다. LLM은 제안하고 policy/사용자/Orchestrator가 결정한다.
- 첫 단계에서 완전한 multi-round autonomous negotiation loop를 구현하지 않는다.

---

## 리팩토링 지침 반영

`artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md` 기준으로 이번 작업은 다음 안티패턴을 특히 경계한다.

### 패턴 A — discriminator switch/if 체인 분산 방지

새로운 `coordination.kind`, `proposal.stance`, `resolution.action`이 추가되면 UI, gateway, runtime에 switch가 퍼질 위험이 있다.

대응:

- union 타입은 `features/conversation/domain` 또는 `apps/services/chat-gateway/application/services/types.ts`에 모은다.
- kind별 동작은 `Record<Kind, handler>` 또는 도메인 함수로 모은다.
- UI label/color/action mapping은 `apps/web/react/src/application/selectors` 또는 작은 presenter map으로 분리한다.
- exhaustive check를 적용할 수 있는 곳에는 `assertNever`를 둔다.

### 패턴 B — God Gateway / Controller 방지

조정 요청 생성/해결 로직을 websocket handler에 직접 넣으면 gateway가 다시 커진다.

대응:

- gateway는 `resolve_coordination`, `submit_coordination_response`, `request_run_status` 같은 command를 use-case에 위임만 한다.
- `apps/services/chat-gateway/application/use-cases/coordination/` 아래에 registry/workflow service를 둔다.
- socket publish는 outbound port 또는 기존 publisher adapter에 모은다.

목표 구조:

```text
apps/services/chat-gateway/
  application/
    use-cases/
      coordination/
        coordination-registry.service.ts
        coordination-workflow.service.ts
        coordination-resolution.service.ts
    ports/outbound/
      chat-prompt-ports.ts
  adapters/
    inbound/websocket/chat.gateway.ts       # command routing only
    outbound/socket/*.service.ts            # event publish only
```

### 패턴 C — God Component 방지

subagent 페이지는 이미 runtime/approval/live trace를 표시한다. 여기에 coordination UI를 그대로 넣으면 파일이 빠르게 비대해진다.

대응:

- `CoordinationQueue`, `CoordinationCard`, `AgentProposalList`, `CoordinationResolutionControls`를 별도 컴포넌트로 분리한다.
- runtime store selector는 `application/selectors` 또는 `lib/chat-client`의 selector 함수로 분리한다.
- page 컴포넌트는 session 연결과 slot composition만 담당한다.

목표 구조:

```text
apps/web/react/src/pages/subagent/
  components/
    CoordinationQueue.tsx
    CoordinationCard.tsx
    AgentProposalList.tsx
    CoordinationResolutionControls.tsx
  index.tsx

apps/web/react/src/application/selectors/
  subagent-runtime-selectors.ts
  coordination-view-model.ts
```

### 패턴 D — 같은 도메인의 다른 표현 방지

`Approval`, `Adjustment`, `Consensus`, `Handoff`, `Coordination`이 각 영역에서 다른 이름으로 중복 구현될 위험이 있다.

대응:

- `features/conversation`을 coordination 도메인의 기준점으로 둔다.
- `engine/prompt`의 `AdjustmentProposal`은 "질문 UI/상호작용 materialization"으로만 사용한다.
- `features/agent-runtime`은 policy/consensus/handoff 판단을 만들고, coordination 저장/해결은 소유하지 않는다.
- `chat-gateway`는 runtime 판단을 coordination event로 변환하는 application layer를 담당한다.

---

## 핵심 도메인 모델

### 1. CoordinationRequest

approval보다 넓은 조정 단위다.

```ts
export type CoordinationKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type CoordinationStatus = 'open' | 'resolved' | 'rejected' | 'expired';

export type CoordinationRequiredDecision = 'user' | 'orchestrator' | 'quorum' | 'single_agent';

export interface CoordinationRequestDto {
  id: string;
  orchestratorRunId: string;
  subAgentRunIds: readonly string[];
  requestRefId: string;
  taskRefId?: string;
  kind: CoordinationKind;
  status: CoordinationStatus;
  title: string;
  summary: string;
  requiredDecision: CoordinationRequiredDecision;
  proposals: readonly AgentCoordinationProposalDto[];
  adjustmentRequestId?: string;
  approvalRequestId?: string;
  createdAt: number;
  resolvedAt?: number;
}
```

### 2. AgentCoordinationProposal

각 subagent 또는 Orchestrator가 내는 의견이다.

```ts
export type AgentCoordinationStance =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export interface AgentCoordinationProposalDto {
  id: string;
  agentRunId: string;
  agentLabel: string;
  stance: AgentCoordinationStance;
  confidence: number;
  rationale: string;
  requestedPermissions?: readonly string[];
  suggestedChanges?: unknown;
  risks?: readonly string[];
  traceEventIds?: readonly string[];
  createdAt: number;
}
```

### 3. CoordinationResolution

조정 결과가 다음 workflow transition으로 이어진다.

```ts
export type CoordinationResolutionAction =
  | 'promote_to_approval'
  | 'apply_scope_change'
  | 'request_context'
  | 'resume_without_approval'
  | 'reject_and_cancel';

export interface CoordinationResolutionDto {
  coordinationId: string;
  action: CoordinationResolutionAction;
  selectedProposalIds: readonly string[];
  response?: unknown;
  resolvedBy: {
    kind: 'user' | 'orchestrator' | 'policy';
    id: string;
  };
}
```

---

## Runtime Trigger Matrix

| Trigger                                      | Source                             | Coordination kind                           | 기본 결정자       | 후속 action                                     |
| -------------------------------------------- | ---------------------------------- | ------------------------------------------- | ----------------- | ----------------------------------------------- |
| tool/MCP가 승인 필요                         | runtime policy hook / tool planner | `permission_gate`                           | user              | `promote_to_approval`                           |
| workspace edit 계획 생성                     | chat-gateway workspace route       | `permission_gate`                           | user              | `promote_to_approval`                           |
| consensus decision = `proceed_with_approval` | agent-runtime consensus            | `agent_disagreement` 또는 `permission_gate` | user/quorum       | `promote_to_approval`                           |
| consensus decision = `request_context`       | agent-runtime consensus            | `context_request`                           | user              | `request_context`                               |
| handoff package = `needs_context`            | agent-runtime assembly             | `handoff_review`                            | orchestrator/user | `request_context`                               |
| runtime hook decision = `warn`               | runtime policy hook                | `tool_policy_adjustment`                    | orchestrator      | `apply_scope_change` 또는 `promote_to_approval` |
| runtime hook decision = `block`              | runtime policy hook                | `tool_policy_adjustment`                    | user/policy       | `reject_and_cancel` 또는 `request_context`      |
| subagent가 범위 축소 제안                    | subagent output contract           | `scope_adjustment`                          | orchestrator/user | `apply_scope_change`                            |

---

## 이벤트와 Snapshot 계약

### Inbound command

```ts
export type ChatInboundCommand =
  | {
      kind: 'submit_coordination_response';
      coordinationId: string;
      response: unknown;
      responderId: string;
    }
  | { kind: 'resolve_coordination'; resolution: CoordinationResolutionDto };
```

### Outbound event

```ts
export type ChatOutboundEvent =
  | { kind: 'coordination_requested'; coordination: CoordinationRequestDto }
  | { kind: 'coordination_updated'; coordination: CoordinationRequestDto }
  | { kind: 'coordination_resolved'; coordination: CoordinationRequestDto };
```

### RunStatusSnapshot 확장

```ts
export interface RunStatusSnapshotDto {
  // existing fields...
  activeCoordinations: CoordinationRequestDto[];
  recentResolvedCoordinations: CoordinationRequestDto[];
}
```

---

## 구현 계획

### Phase 1 — 도메인/계약 추가

목표: 동작 변경 없이 타입과 저장소 기반을 추가한다.

작업:

1. `features/conversation/domain/execution/coordination-request.ts` 추가
   - `CoordinationKind`, `CoordinationStatus`, `AgentCoordinationProposal`, `CoordinationResolution` 정의
   - 상태 전이 함수: `coordinationOpened`, `coordinationProposalAdded`, `coordinationResolved`
2. `features/conversation/domain/index.ts` export 추가
3. `apps/services/chat-gateway/application/services/types.ts`와 web `chat-session-contract.ts`에 DTO projection 추가
4. `RunStatusSnapshotDto`에 coordination snapshot 필드 추가

리팩토링 지침:

- 패턴 D 방지: 도메인 원형은 `features/conversation`에 둔다.
- 패턴 A 방지: kind/status label mapping은 별도 함수로 둔다.

검증:

- `features/conversation` coordination domain unit test
- `npm run typecheck --workspace @collab/feature-conversation`
- `npm run typecheck --workspace @collab/app-web`
- `npm run typecheck --workspace @collab/app-chat-gateway`

### Phase 2 — Chat Gateway coordination registry/use-case

목표: approval과 분리된 coordination lifecycle을 gateway application layer에 추가한다.

작업:

1. `CoordinationRegistryService` 추가
   - open/update/resolve/list snapshot
2. `CoordinationWorkflowService` 추가
   - runtime policy/consensus/handoff 결과를 coordination으로 변환
   - resolution action을 approval 생성, run 재개, context request, cancel로 연결
3. socket publisher에 coordination event 추가
4. `request_run_status` snapshot에 active/recent coordination 포함

리팩토링 지침:

- 패턴 B 방지: websocket handler는 registry/use-case 호출만 한다.
- 패턴 A 방지: resolution action handler를 `Record<CoordinationResolutionAction, handler>`로 둔다.

검증:

- registry unit test
- resolution action별 service test
- 기존 approval smoke test 회귀 확인

### Phase 3 — Runtime trigger 연결

목표: agent-runtime의 판단 결과가 coordination으로 승격되도록 연결한다.

작업:

1. `prepareRuntimeExecution` trace projection 중 다음 항목을 coordination 후보로 변환
   - `guardrail` block/warn
   - `handoff` needs_context/needs_approval
   - `confidence` low action = request_approval/request_context
2. consensus 결과 연결
   - `proceed_with_approval` → `permission_gate`
   - `request_context` → `context_request`
   - `stop` → `agent_disagreement`
3. workspace edit route는 기존 approval 직행 대신 coordination을 먼저 만들 수 있도록 옵션화
   - 초기에는 feature flag: `COLLAB_COORDINATION_BEFORE_APPROVAL=true`

리팩토링 지침:

- 패턴 D 방지: agent-runtime은 coordination registry를 import하지 않고, chat-gateway use-case가 projection을 변환한다.
- 동작 보존: feature flag off에서는 기존 approval flow 유지.

검증:

- dry-run expectedEvents에 `coordination_requested` 추가
- 기존 `approval_requested` 경로 회귀 확인

### Phase 4 — Web runtime store와 selectors

목표: UI가 coordination 상태를 받을 수 있게 하되 page component 비대를 막는다.

작업:

1. `chat-runtime-store.ts`에 coordination state/action 추가
   - `coordinationRequests`
   - `upsertCoordinationRequest`
   - `resolveCoordination`
2. `use-chat-session.ts`에 coordination event handler 추가
3. `application/selectors/subagent-runtime-selectors.ts` 추가
   - 선택 미션 기준 run/approval/coordination filtering
4. `application/selectors/coordination-view-model.ts` 추가
   - stance label/color, action label, grouped proposals 생성

리팩토링 지침:

- 패턴 C 방지: page에서 `useMemo`로 복잡한 grouping을 직접 만들지 않는다.
- 패턴 A 방지: stance/action UI mapping은 selector/presenter map으로 모은다.

검증:

- selector unit test
- `npm run typecheck --workspace @collab/app-web`

### Phase 5 — Subagent UI

목표: 승인과 조정을 같은 화면에서 구분해서 표시한다.

작업:

1. `CoordinationQueue` 추가
   - 상단 승인 큐 옆 또는 위에 "조정 대기" band로 표시
2. `CoordinationCard` 추가
   - title/summary/kind/status
   - agent별 stance/rationale/risk 표시
   - linked trace ids 또는 recent trace 표시
3. `CoordinationResolutionControls` 추가
   - 승인으로 진행
   - 범위 수정
   - 추가 컨텍스트 요청
   - 거절/중단
4. `AdjustmentProposal` interaction을 가진 coordination은 form/select/review UI로 표시

리팩토링 지침:

- 패턴 C 방지: `subagent/index.tsx`에는 새 카드 세부 렌더링을 넣지 않는다.
- 기존 `PendingApprovalQueue`와 역할을 섞지 않는다.

검증:

- typecheck/build
- Playwright 또는 smoke fixture 기반 UI state 확인

### Phase 6 — AdjustmentProposal materialization

목표: 조정 요청이 단순 승인/거절을 넘어 구조화된 사용자 선택을 받을 수 있게 한다.

작업:

1. coordination kind별 prompt template 정의
   - permission gate
   - context request
   - agent disagreement
   - scope adjustment
2. `engine/prompt`의 `RunAdjustment`를 chat-gateway coordination workflow에서 호출할 수 있는 outbound port로 연결
3. materialized `AdjustmentRequestAny`를 `CoordinationRequest.adjustmentRequestId`에 연결
4. 사용자 응답을 `submit_coordination_response`로 받아 resolution 후보로 변환

리팩토링 지침:

- 패턴 D 방지: `engine/prompt`는 interaction 생성만 담당하고 coordination 상태 전이는 conversation/gateway가 담당한다.
- 패턴 B 방지: prompt 실행과 socket event 발행을 gateway handler에 직접 넣지 않는다.

검증:

- adjustment proposal validation test
- coordination response decode test

---

## 데이터 흐름

```text
User Instruction
  ↓
Conversation Route Contract
  ↓
Chat Gateway Runtime Preparation
  ↓
Agent Runtime
  - context inspection
  - confidence
  - runtime policy hooks
  - handoff package
  - consensus
  ↓
CoordinationWorkflowService
  ↓
CoordinationRequest
  ↓
Subagent UI
  ↓
User/Orchestrator Resolution
  ↓
Approval / Replan / Context Request / Cancel
  ↓
RunRegistry + Trace + Quality Observation
```

---

## 대안

### 대안 A — ApprovalRequest 확장

`ApprovalRequestDto.detail`에 agent proposals와 adjustment를 모두 넣는다.

장점:

- 구현이 빠르다.
- 기존 UI/registry를 재사용할 수 있다.

단점:

- approval이 permission gate 외의 context/scope/disagreement까지 떠안는다.
- 거절/수락 외의 resolution action이 늘어날수록 타입과 UI가 혼란스러워진다.
- `refactoring-guidelines` 패턴 A/B/C를 악화시킬 가능성이 높다.

판단: 단기 실험용으로만 적합하다.

### 대안 B — CoordinationRequest 별도 모델

approval 앞단에 조정 세션을 둔다.

장점:

- approval, adjustment, consensus, handoff의 책임이 분리된다.
- UI가 "조정 대기"와 "승인 대기"를 명확히 구분한다.
- 장기적으로 multi-round negotiation으로 확장 가능하다.

단점:

- 계약, registry, UI state가 새로 필요하다.

판단: 권장안.

### 대안 C — Agent Runtime 내부 NegotiationSession

agent-runtime이 여러 round의 agent 의견 교환을 직접 수행한다.

장점:

- 완전한 autonomous negotiation에 가깝다.
- Orchestrator가 더 적은 판단으로도 작업을 이어갈 수 있다.

단점:

- timeout, token budget, quorum, safety, persistence가 복잡해진다.
- 현재 chat-gateway/run registry와 책임 경계가 흐려질 수 있다.

판단: Phase 6 이후의 고급 확장으로 남긴다.

---

## 리팩토링 후보와 우선순위

### 후보 1: `apps/services/chat-gateway/adapters/inbound/websocket/chat.gateway.ts`

- 매칭 패턴: B
- 탐지 신호: WebSocket command가 늘어날수록 gateway가 lifecycle/use-case를 직접 품을 위험
- 목표 구조: `coordination/*use-case`로 위임하고 gateway는 thin adapter 유지
- 우선순위: 높음

### 후보 2: `apps/web/react/src/pages/subagent/index.tsx`

- 매칭 패턴: C
- 탐지 신호: approval/live/runtime grid가 이미 한 파일에 응집
- 목표 구조: coordination 컴포넌트와 selector 분리
- 우선순위: 높음

### 후보 3: `apps/web/react/src/lib/chat-client/chat-session-contract.ts`

- 매칭 패턴: A/D
- 탐지 신호: inbound/outbound union이 커지고 DTO projection이 중복될 수 있음
- 목표 구조: coordination DTO를 별도 section으로 명확히 분리하고 mapping 함수를 모음
- 우선순위: 중간

### 후보 4: `apps/services/chat-gateway/application/use-cases/approvals/*`

- 매칭 패턴: D
- 탐지 신호: approval이 coordination 책임까지 흡수할 위험
- 목표 구조: approval은 최종 permission gate로 유지, coordination workflow가 approval로 승격
- 우선순위: 중간

---

## 검증 전략

1. Domain/unit
   - coordination 상태 전이
   - proposal 추가/중복/해결
   - resolution action routing

2. Gateway/application
   - runtime trigger → coordination 생성
   - coordination resolution → approval/replan/context/cancel
   - snapshot hydration

3. Web/selectors
   - 선택 미션 기준 coordination filtering
   - stance/action label mapping
   - approval/coordination 동시 표시

4. Smoke/MCP
   - `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs --dry-run --via-react-app`
   - expectedEvents:
     - `coordination_requested`
     - `approval_requested`
     - `sub_agent_run_updated:waiting_approval`

5. Regression
   - feature flag off에서 기존 approval path 동일성 확인
   - workspace edit approval 수락 후 파일 적용 흐름 유지

---

## 완료 기준

- subagent UI에서 승인 대기와 조정 대기를 구분해서 볼 수 있다.
- 각 조정 요청에 agent별 stance, rationale, risk, requested permission이 표시된다.
- 사용자는 조정 요청에서 승인 진행, 범위 수정, 추가 컨텍스트 요청, 거절을 선택할 수 있다.
- 조정 결과가 approval, run resume, context request, cancel 중 하나로 이어진다.
- coordination 상태가 run status snapshot과 live WebSocket event로 복원된다.
- `refactoring-guidelines.md` 기준으로 gateway/page component에 새 god object가 생기지 않는다.
