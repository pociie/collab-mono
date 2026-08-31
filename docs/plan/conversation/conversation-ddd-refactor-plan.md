# Conversation DDD Refactor Plan

## 목적

`features/conversation` 모듈을 [typescript-interface-usecase-design.md](../../../artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md)의 지침에 맞춰 점진적으로 리팩토링한다.

이번 리팩토링의 목표는 동작 변경이 아니라 다음 구조를 향해 수렴하는 것이다.

- 도메인 Aggregate Root가 내부 Entity와 Value Object 변경을 캡슐화한다.
- use-case는 구체 구현이 아니라 port와 domain 협력 객체의 조합으로 비즈니스 흐름을 표현한다.
- domain 파일은 역할이 명확한 Aggregate / Entity / Value Object / Domain Event / Domain Policy로 분류된다.
- 기존 public API와 테스트를 깨지 않으면서 파일명 거버넌스와 fitness 적용 준비를 한다.

## 현재 구조 진단

### Aggregate 후보

| 파일                                  | 현재 역할                | 목표 분류                       | 진단                                                           |
| ------------------------------------- | ------------------------ | ------------------------------- | -------------------------------------------------------------- |
| `domain/channel/channel.ts`           | 채널 mode/policy/status  | Aggregate Root                  | `openedChannel`, `canAccept` 등 비즈니스 규칙이 있음           |
| `domain/conversation/conversation.ts` | 메시지와 exchange 컬렉션 | Aggregate Root                  | 현재 컬렉션 변경 함수가 부족해 repository가 직접 배열을 조작함 |
| `domain/thread/thread.ts`             | thread replies/status    | Aggregate Root                  | thread 내부 reply 추가 규칙 보유                               |
| `domain/execution/execution.ts`       | single execution         | Aggregate Root                  | 실행 생명주기와 terminal 판단 보유                             |
| `domain/execution/execution-plan.ts`  | plan execution/step      | Aggregate Root + Entity         | plan/step 협력과 진행률 계산 보유                              |
| `domain/memory/memory.ts`             | turn history/snapshot    | Aggregate Root 또는 Snapshot VO | 저장 생명주기와 fork context 규칙 보유                         |

### Entity / Value Object 후보

| 파일                                           | 목표 분류                      | 진단                                          |
| ---------------------------------------------- | ------------------------------ | --------------------------------------------- |
| `domain/conversation/exchange.ts`              | Entity                         | `ExchangeStatus` 생명주기와 ID가 있음         |
| `domain/conversation/message.ts`               | Value Object                   | 메시지 상태 변경보다 게시 시점의 값 생성 중심 |
| `domain/input/*`                               | Value Object / Domain Policy   | 입력 표면 분석과 모델 선택 규칙 보유          |
| `domain/execution/workflow-control-surface.ts` | Value Object + Surface Factory | control surface variant 생성 규칙 보유        |
| `domain/execution/adjustment-surface.ts`       | Value Object                   | 조정 표면과 응답 값                           |
| `domain/events/workflow-adjustment-settled.ts` | Domain Event                   | 이벤트 payload 타입                           |

### 리팩토링 신호

- `ConversationRepository`가 `addMessage`, `addExchange`, `settleExchange`, `substituteMessage`로 Aggregate 내부 배열 조작을 노출한다.
- `agent-workflow-route-contract.ts`가 route contract 타입, judgement, governance, compiler, control-plane 생성 정책을 한 파일에 함께 포함한다.
- `workflow-control-surface.ts`, `coordination-request.ts`, `coordination-adjustment-template.ts`는 surface/coordination 협력이 커지고 있어 조합 객체 또는 policy 분리가 필요하다.
- 파일명은 아직 DDD suffix 거버넌스를 따르지 않지만, 일괄 rename은 import churn이 크므로 후순위로 둔다.

## 단계별 계획

## 진행 현황

- Phase 1 완료: `Conversation` Aggregate에 메시지/교환 변경 함수를 추가하고, `InMemoryConversationRepository`가 직접 배열을 조작하지 않도록 변경했다.
- Phase 2 완료: `publish`, `receive`, `halt`, `confirm`, `submit-adjustment` 유스케이스에서 conversation 조회/도메인 함수 적용/save 흐름을 사용하도록 전환했다. 기존 `ConversationRepository`의 세부 mutation 메서드는 호환성을 위해 유지한다.
- Phase 3 완료: LLM route judgement 변환, route governance, route control-plane 조립 정책을 별도 `*.domain-policy.ts` 파일로 분리했다. Route contract 타입과 compile orchestration은 public API 영향이 있으므로 `agent-workflow-route-contract.ts`에 유지한다.
- Phase 4 진입 완료: `WorkflowControlPlane`의 surface/artifact expectation을 `CoordinationRequest`로 조합하는 `coordinationRequestsForControlPlane` 정책을 추가했다. 이를 통해 control surface가 UI 값으로만 머무르지 않고 coordination aggregate의 구성 요소로 연결된다.

### Phase 1 — 동작 고정과 Aggregate 캡슐화 진입점 추가

목표:

- 기존 테스트를 기준선으로 삼는다.
- `Conversation` Aggregate에 메시지/교환 변경 함수가 존재하도록 한다.
- adapter/repository 내부에서 직접 배열 조작 대신 Aggregate 함수를 사용하게 한다.
- `ConversationRepository` 포트 변경은 아직 하지 않는다.

작업:

1. `conversation.ts`에 다음 함수 추가
   - `messageRecorded`
   - `messageSubstituted`
   - `exchangeRecorded`
   - `exchangeSettled`
2. `InMemoryConversationRepository`가 위 함수를 사용하도록 변경
3. `conversation aggregate` 테스트 추가
4. `npm test --workspace @collab/feature-conversation`
5. `npm run typecheck --workspace @collab/feature-conversation`

### Phase 2 — Use Case가 Aggregate 단위 저장을 사용하도록 점진 이행

목표:

- use-case가 repository의 세부 mutation 메서드보다 Aggregate를 조회/변경/save하는 흐름으로 이동한다.
- 포트는 기존 메서드를 유지하되, 새 Aggregate 저장 흐름을 먼저 도입한다.

후보:

- `publish-message-use-case.ts`
- `receive-instruction-use-case.ts`
- `halt-execution-use-case.ts`

### Phase 3 — Route Contract 파일 책임 분리

목표:

- `agent-workflow-route-contract.ts`를 한 번에 rename하지 않고 책임별 domain policy/helper로 추출한다.

분리 후보:

- `routeForLlmRouteJudgement` → route judgement policy
- `governRouteDecision` → route authority policy
- `controlPlaneFor` → route control-plane policy
- contract 타입은 현재 파일에 유지하거나 `agent-workflow-route-contract.value-object.ts` 후보로 기록

### Phase 4 — Coordination/Surface 조합 모델 정리

목표:

- 상속이 필요한 경우가 아니라면 surface variant는 `interface + composition`으로 표현한다.
- `NegotiationSession` 또는 coordination 관련 Aggregate가 surface/policy/artifact expectation을 조합하도록 모델링한다.

대상:

- `workflow-control-surface.ts`
- `coordination-request.ts`
- `coordination-adjustment-template.ts`
- `adjustment-surface.ts`

### Phase 5 — DDD 파일명 governance 준비

목표:

- 신규 파일부터 suffix 정책을 적용한다.
- 기존 파일은 legacy allowlist 후보로 문서화한다.
- 루트 fitness 관리 도구에서 강제할 정책 JSON을 설계한다.

예상 target:

- `message.ts` → `message.value-object.ts`
- `exchange.ts` → `exchange.entity.ts`
- `conversation.ts` → `conversation.aggregate.ts`
- `workflow-adjustment-settled.ts` → `workflow-adjustment-settled.domain-event.ts`

## 검증 정책

각 phase는 다음을 만족해야 한다.

- 동작 변경이 없으면 기존 테스트 결과가 동일해야 한다.
- public export 변경은 alias/deprecated 기간 없이 바로 제거하지 않는다.
- 파일 rename은 import 수와 public API 노출 여부를 확인한 뒤 별도 작은 PR 단위로 수행한다.
- `dist/`와 `.turbo/`는 리팩토링 대상에서 제외한다.

## 다음 작업 단위

다음 작업에서는 Phase 4의 coordination/surface 조합 모델을 더 구체화하고, Phase 5의 fitness 준비로 넘어간다.

후보:

- `AgentWorkflowRouteContract` 타입은 public API 영향이 있으므로 rename하지 않고 유지한다.
- `coordinationWithAdjustmentTemplate`가 `CoordinationRequest` 단일 항목뿐 아니라 control-plane에서 생성된 여러 request에 일괄 적용될 수 있도록 조합 함수를 추가한다.
- `CoordinationRequest`가 surface, artifact expectation, adjustment template을 포함하는 aggregate root 역할을 더 명확히 드러내도록 테스트를 보강한다.
- 기존 `ConversationRepository` 세부 mutation 메서드는 호출처가 정리된 뒤 deprecated 후보로 표시하고, adapter contract 축소는 별도 단계에서 진행한다.
- DDD suffix 정책은 기존 파일 rename 대신 신규 `*.domain-policy.ts` 파일부터 적용하고, legacy allowlist 기반 fitness 규칙으로 강제하는 방안을 설계한다.
