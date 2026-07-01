# Agent Runtime Aggregate Collaboration Refactor Plan

## 목적

이 문서는 `features/agent-runtime` 모듈을 현재 기능을 유지한 상태에서 점진적으로 리팩토링하기 위한 실행 계획이다.

기준 문서는 다음 두 가지다.

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)

리팩토링의 목적은 application use-case가 절차적으로 모든 판단과 조립을 수행하는 구조를 줄이고, 도메인 계층의 애그리게이트 루트, 엔티티, 값 객체, 정책, 도메인 서비스가 각자의 역할로 협력하도록 만드는 것이다.

설계 변경이 필요한 지점이 발견되면 즉시 구현을 멈추고, 어떤 개념 모델을 수정해야 하는지 먼저 설명한 뒤 다음 작업을 진행한다.

## 리팩토링 원칙

### 1. 기능 유지가 우선이다

- public inbound contract와 read model은 가능한 한 유지한다.
- 기존 테스트가 표현하는 동작은 깨뜨리지 않는다.
- 새 도메인 객체를 도입하더라도 application output shape는 단계적으로만 바꾼다.
- SDK, CLI, MCP, filesystem, storage, framework 세부 구현은 도메인으로 올리지 않는다.

### 2. 외부 use-case에서 출발한다

현재 클래스나 파일을 기준으로 도메인을 나누지 않는다.
먼저 외부 소비자가 `agent-runtime`에게 요구하는 실행 능력을 기준으로 협력을 식별한다.

핵심 use-case는 다음 범주로 본다.

- 작업 실행 가능성 판단
- runtime execution package 준비
- context deficiency 해결
- 이전 작업 또는 handoff 이어가기
- runtime capability configuration 수립
- single-agent / multi-agent 실행 판단
- dynamic workflow 준비
- companion 또는 sub-agent turn 준비
- execution plan/result trust 판단
- multi-agent consensus 판단
- approval, negotiation, review 필요성 식별
- prepared runtime request 실행
- runtime trace와 explanation 기록
- runtime engineering quality 평가
- improvement proposal, apply, rollback

### 3. 애그리게이트 루트가 협력의 입구다

- 하나의 bounded context는 하나의 대표 애그리게이트 루트를 통해 협력을 제공한다.
- application use-case는 내부 엔티티를 직접 조율하지 않는다.
- 루트 애그리게이트는 내부 엔티티와 값 객체에게 메시지를 보내 협력을 구성한다.
- 다른 애그리게이트와의 관계는 ref, snapshot, domain event, decision value object로 표현한다.
- 한 애그리게이트가 다른 애그리게이트의 내부 엔티티를 보관하거나 변경하지 않는다.

### 4. Factory는 애그리게이트 루트 생성과 복원만 담당한다

Factory는 concrete 구현체 조합이나 root 생성 재료를 받아 애그리게이트 루트를 생성하거나 복원한다.

허용:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

금지:

```ts
export interface ConfigurationFactory {
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
  policy(): ConfigurationPolicy;
}
```

판단은 policy 또는 domain service가 담당한다.
Factory는 판단 결과를 받아 올바른 애그리게이트 루트를 구성한다.

### 5. 도메인 객체의 반환 규칙

- 상태를 변경하는 애그리게이트 메서드는 `void`를 반환한다.
- 조회 메서드는 도메인 이름을 가진 VO, snapshot, ref, decision object를 반환한다.
- 재사용되는 판단을 public boolean으로만 노출하지 않는다.
- 기존 boolean 메서드가 호환성 때문에 필요하면 VO를 감싸는 wrapper로 유지한다.
- 외부 전달, projection, persistence에는 snapshot을 사용한다.
- 모듈 내부 재사용 판단에는 VO를 우선한다.

예:

```ts
const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return readiness.snapshot();
}
```

### 6. `else` 없이 guard clause로 흐름을 표현한다

use-case와 domain service 예시는 단방향 진행을 기본으로 작성한다.

권장:

```ts
const validation = resultValidation.validate({
  result,
  contract: configuration.contract(),
});

if (!validation.accepted()) {
  const failure = failureInterpretation.interpret(validation.failure());
  run.fail(failure);
  return run;
}

run.complete(validation.result());
return run;
```

피한다:

```ts
if (validation.accepted()) {
  run.complete(validation.result());
} else {
  run.fail(failureInterpretation.interpret(validation.failure()));
}
```

### 7. 불변식은 의도가 드러나는 private method로 표현한다

public 메서드 내부에 복잡한 collection check를 그대로 두지 않는다.

권장:

```ts
private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
  if (!this.hasLoadedItem(loadRequest.itemRef())) {
    throw new DomainInvariantViolation('Reload request targets unknown context item.');
  }
}

private hasLoadedItem(itemRef: ContextItemRef): boolean {
  return this.items.some((item) => item.matches(itemRef));
}
```

피한다:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  throw new DomainInvariantViolation('Reload request targets unknown context item.');
}
```

## 목표 bounded context

현재 12개 협력 도메인은 물리 디렉터리 12개로 즉시 나누지 않는다.
제공해야 하는 협력과 불변식 응집도를 기준으로 다음 bounded context를 우선 목표로 한다.

| Bounded context | Root aggregate | 참여 객체/애그리게이트 | 제공 협력 |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | 실행 가능성 판단, 실행 재료 수집, runtime package 준비 |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | context 적재, 이전 작업 이어가기, reload/revision 판단 |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | tool/skill/MCP/hook/sandbox/output contract 정합성 판단 |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | single-agent, companion, multi-agent workflow 협력 구성 |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | proceed, pause, approve, review, revise, negotiate, block 판단 |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | provider-neutral 실행 lifecycle, result, failure, retry 표현 |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | runtime event, evidence trail, trace normalization |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | quality, regression, harness metric, finding 평가 |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | improvement 제안, 적용, 관찰, reject, rollback |

## 단계별 실행 계획

### Phase 0. Baseline 확인

작업:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- public surface 확인:
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
  - `features/agent-runtime/application/ports/inbound/*`

완료 기준:

- 현재 실패가 있다면 리팩토링 실패와 구분해서 기록한다.
- public API를 먼저 바꾸지 않는다.

### Phase 1. Application helper 분류

다음 파일을 먼저 분류한다.

- `application/chat-runtime-assembly.ts`
- `application/chat-runtime-manifest.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-task-profile-deriver.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/runtime-preparation-trace-projector.ts`
- `application/runtime-capability-load-planning.ts`
- `application/context-load-planning.ts`
- `application/runtime-driver-session.ts`

분류 기준:

| 질문 | 이동 후보 |
|---|---|
| 상태 전이를 수행하는가? | Aggregate root method |
| 권한, 충분성, 신뢰, 위험, 품질을 판단하는가? | Policy |
| 여러 aggregate snapshot이나 policy 결과를 조합하는가? | Domain service |
| root aggregate를 생성/복원하는가? | Factory |
| domain state를 외부 output으로 바꾸는가? | Projector/read model |
| SDK, CLI, MCP, filesystem, provider 세부사항을 다루는가? | Adapter 또는 composition |

완료 기준:

- 각 helper가 어떤 DDD 구성요소로 이동하거나 유지되어야 하는지 기록한다.
- 애매한 helper는 바로 이동하지 않고 모델 검토 대상으로 표시한다.

### Phase 2. 안전한 VO read seam부터 정리

이미 존재하는 aggregate root의 public boolean이나 raw collection 노출을 우선 찾는다.

작업 방식:

1. raw boolean/read method를 찾는다.
2. 해당 판단이 재사용되는지 확인한다.
3. 재사용된다면 도메인 이름을 가진 VO를 도입한다.
4. 기존 boolean method는 compatibility wrapper로 유지한다.
5. application consumer를 가능하면 VO 기반으로 전환한다.

완료 기준:

- 동작 변화 없이 domain meaning이 풍부해진다.
- 테스트는 기존 테스트를 유지하고, VO behavior test를 추가한다.

### Phase 3. Runtime Preparation root 강화

`PrepareRuntimeExecution` 계열 use-case가 직접 수행하던 판단을 `RuntimePreparation` 협력으로 옮긴다.

목표:

- plan admission
- material attachment
- capability attachment
- gate result 반영
- clearance 반영
- runtime package readiness 판단

주의:

- `RuntimePreparation`은 모든 객체를 소유하는 god aggregate가 아니어야 한다.
- 다른 애그리게이트는 ref, snapshot, VO decision으로만 참조한다.
- 실제 context item, tool capability, handoff evidence 내부 엔티티는 각 원래 애그리게이트가 소유한다.

완료 기준:

- application use-case는 재료를 로드하고, policy/domain service를 호출하고, root aggregate에 transition을 요청하는 형태가 된다.
- public output은 기존과 호환된다.

### Phase 4. Runtime Material 정리

`ContextPackage`와 `HandoffPackage`의 협력을 정리한다.

작업:

- context sufficiency와 reload/revision 판단을 VO와 policy로 분리한다.
- handoff evidence gate 결과를 missing evidence warning이 아니라 revision/reload 협력으로 표현한다.
- continuation은 summary patch가 아니라 reload 가능한 material plan으로 표현한다.

완료 기준:

- context 부족, handoff 부족, reload 필요성이 각자의 도메인 언어로 표현된다.
- application layer가 context/handoff 내부 list를 직접 검사하지 않는다.

### Phase 5. Runtime Capability 정리

`CapabilityManifest`와 `Configuration` 사이의 역할을 분리한다.

역할:

- `CapabilityManifest`: agent/tool/skill/MCP/hook/sandbox 후보와 선언을 표현한다.
- `Configuration`: 실제 실행에 허용된 capability, output contract, approval requirement, provider projection boundary를 표현한다.

작업:

- tool/skill/MCP projection 판단을 policy 또는 domain service로 분리한다.
- SDK/CLI별 projection은 adapter/composition으로 내린다.
- domain은 provider-neutral capability와 configuration만 다룬다.

완료 기준:

- OpenAI Agents SDK, Strands SDK, CLI 세부사항이 domain 객체에 들어오지 않는다.
- application helper는 capability projection 결과를 domain VO나 snapshot으로 소비한다.

### Phase 6. Runtime Collaboration 정리

dynamic workflow와 companion/sub-agent turn 준비를 `Collaboration` 중심으로 정리한다.

작업:

- keyword 기반 reviewer 판단을 evidence 기반 collaboration policy로 옮긴다.
- step, participant, checkpoint, handoff edge를 entity/ref로 표현한다.
- workflow composition read result는 VO로 유지한다.
- application use-case는 step 내부 관계를 직접 연결하지 않는다.

완료 기준:

- single-agent, companion, multi-agent 판단이 하나의 협력 언어로 표현된다.
- dynamic workflow plan은 provider나 chat-gateway orchestration 세부사항을 알지 않는다.

### Phase 7. Runtime Governance 정리

`Gate`, `Clearance`, `Assessment`가 실행 진행 여부와 revision/review/approval 필요성을 표현하도록 정리한다.

작업:

- gate progress, approval requirement, review requirement를 VO로 표현한다.
- policy는 판단만 하고 state mutation은 aggregate root가 담당한다.
- `blocked`, `needs review`, `needs approval`, `needs revision`을 raw string 분기로 흩뿌리지 않는다.

완료 기준:

- application layer가 gate 상태 문자열을 직접 비교하지 않는다.
- 진행 불가 사유는 domain decision object로 전달된다.

### Phase 8. Runtime Execution / Observation 도입 검토

`Run`과 `Timeline`은 현재 코드에 안정적인 domain root로 충분히 표현되어 있는지 먼저 확인한다.

작업:

- `runtime-driver-session.ts`와 driver result normalization 흐름을 분석한다.
- provider-neutral lifecycle이 필요한지 확인한다.
- 현재 trace/projector 수준이면 root를 도입하지 않고 classification note로 남긴다.
- root 도입이 필요하면 `Run`은 실행 lifecycle, `Timeline`은 관찰 event trail을 담당하게 한다.

중단 기준:

- 현재 모델에 없는 새로운 lifecycle state가 필요하다면 바로 구현하지 않는다.
- 먼저 `Run` 또는 `Timeline` 모델 변경 제안서를 작성한다.

완료 기준:

- 실행과 관찰의 책임이 application helper에 과도하게 섞여 있는지 판단이 끝난다.
- safe slice가 있으면 테스트와 함께 도메인으로 이동한다.

### Phase 9. Runtime Quality / Improvement 정리

`Assessment`와 `Proposal` 중심으로 quality와 improvement loop를 정리한다.

작업:

- quality finding, harness metric, heatmap, regression 판단을 `Assessment` 협력으로 표현한다.
- improvement는 `Proposal`을 root aggregate로 시작한다.
- 모든 improvement가 apply되는 것은 아니므로 proposal lifecycle을 우선 모델링한다.
- apply, observe, rollback은 proposal lifecycle 일부로 다룬다.

완료 기준:

- 품질 판단과 개선 제안이 application 절차 코드가 아니라 domain collaboration으로 표현된다.
- 자동 적용 여부는 policy가 판단하고, proposal transition은 root가 수행한다.

### Phase 10. Public facade와 governance 정리

작업:

- 외부 모듈이 내부 domain/application 파일을 직접 import하지 않도록 facade를 정리한다.
- public facade 후보:
  - `features/agent-runtime/index.ts`
  - `features/agent-runtime/inbound.ts`
  - `features/agent-runtime/read-model.ts`
  - `features/agent-runtime/composition/index.ts`
- domain 내부에서는 `domain/<concept>/index.ts`가 해당 bounded context에서 공개할 root, VO, event, policy contract를 관리한다.

완료 기준:

- chat-gateway는 agent-runtime 내부 파일이 아니라 public facade와 inbound port를 통해서만 협력한다.
- conversation과 agent-runtime은 서로 직접 의존하지 않는다.
- 필요한 조합은 chat-gateway composition/orchestration에서 수행한다.

## 우선순위

가장 먼저 수행할 작업은 코드 이동이 아니라 classification이다.

추천 순서:

1. Baseline typecheck/test 확인
2. application helper classification 작성
3. boolean/read method를 VO seam으로 전환하는 안전한 작업 수행
4. Runtime Preparation root가 감당할 협력만 작게 강화
5. Runtime Material, Runtime Capability, Runtime Collaboration 순으로 절차 로직 이동
6. Runtime Execution/Observation은 현재 모델이 충분할 때만 도입
7. Quality/Improvement는 observation evidence가 안정된 뒤 진행
8. public facade와 import governance 정리

## 작업 중단 조건

다음 경우에는 구현을 멈추고 설계 변경을 먼저 설명한다.

- 새로운 root aggregate가 필요하지만 현재 use-case와 테스트로 lifecycle을 검증할 수 없는 경우
- 기존 public output contract를 바꿔야 하는 경우
- application helper가 policy인지 domain service인지 분류되지 않는 경우
- 하나의 root aggregate가 모든 객체를 소유하는 god aggregate가 될 위험이 있는 경우
- provider-specific SDK/CLI 개념이 domain 객체로 올라와야 할 것처럼 보이는 경우
- chat-gateway나 conversation의 책임을 agent-runtime 안으로 끌어와야만 구현되는 경우

## 검증

각 safe slice마다 다음을 수행한다.

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

변경 범위가 특정 bounded context에 한정되면 관련 테스트를 먼저 실행하고, 마지막에는 전체 agent-runtime 테스트를 실행한다.

검토 질문:

- application use-case가 여전히 business decision을 직접 하고 있지 않은가?
- aggregate root가 내부 entity를 통해 협력을 제공하는가?
- policy가 state mutation을 하지 않는가?
- factory가 root 생성/복원 외의 판단을 하지 않는가?
- public read method가 raw reusable primitive 대신 domain VO를 제공하는가?
- cross-aggregate 관계가 ref, snapshot, event, VO로 표현되는가?
- provider/framework detail이 domain으로 들어오지 않았는가?
