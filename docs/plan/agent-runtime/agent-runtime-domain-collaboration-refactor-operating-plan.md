# Agent Runtime Domain Collaboration Refactor Operating Plan

## 목적

이 문서는 `features/agent-runtime` 모듈을 현재 기능을 유지한 채 DDD/헥사고날 구조에 맞게 리팩토링하기 위한 실행 계획이다.

기준 문서는 다음이다.

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

이 계획의 목표는 새 기능을 추가하는 것이 아니라, 이미 제공되는 런타임 준비, 컨텍스트, 핸드오프, 도구, 동적 워크플로, 신뢰 판단, 관찰, 품질, 개선 흐름을 더 풍부한 도메인 협력으로 표현하는 것이다.

이 문서는 단순한 설계 메모가 아니라 후속 리팩토링을 진행할 때 반복해서 적용할 운영 계획이다.
작업자는 매 slice마다 이 문서와 `domain-collaboration-refactor` skill을 함께 확인하고, 현재 기능을 유지할 수 있는 범위에서만 코드를 변경한다.

## 문서 사용 방식

이 문서를 `features/agent-runtime` 도메인 협력 리팩토링의 현재 실행 계획으로 사용한다.
기존 `resources/plan/agent-runtime/` 안에는 유사한 초안과 이전 계획이 여러 개 존재하지만, 실제 작업을 시작할 때에는 이 문서를 먼저 확인한다.

후속 작업자는 다음 순서로 컨텍스트를 적재한다.

1. [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)을 읽는다.
2. [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)를 읽는다.
3. [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)에서 모듈 책임과 경계 컨텍스트를 확인한다.
4. [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)에서 aggregate, policy, factory, domain service 코드 패턴을 확인한다.
5. 이 문서의 작업 slice, stop condition, 검증 기준을 기준으로 실제 코드를 변경한다.

새 계획 문서가 필요할 때에도 이 문서의 경계와 stop condition을 먼저 따른다.
설계 변경이 필요한 경우에는 코드를 수정하지 않고 별도 proposal 문서를 작성한 뒤 사용자 확인을 받는다.

## 운영 기준

이 문서는 현재 `features/agent-runtime` 도메인 협력 리팩토링의 단일 실행 기준이다.
유사한 이전 계획 문서가 있더라도 실제 리팩토링 착수 시에는 이 문서를 기준으로 작업 범위, 중단 조건, 검증 기준을 판단한다.

작업자는 한 번에 하나의 slice만 수행한다.
slice는 다음 중 하나여야 한다.

- application helper에 남아 있는 하나의 반복 판단을 domain value object, policy, domain service, aggregate root method 중 하나로 이동한다.
- application projection에 섞여 있는 provider-neutral runtime material을 domain material로 분리한다.
- aggregate lifecycle 전이 하나를 root method로 옮기고 public output shape은 유지한다.
- 기존 compatibility wrapper를 유지하면서 내부 구현만 domain collaboration으로 대체한다.

slice가 다음 조건 중 하나를 요구하면 구현을 멈추고 모델 변경 제안을 먼저 작성한다.

- public inbound, read-model, composition export 변경
- 기존 use-case input/output shape 변경
- 새 bounded context 또는 새 root aggregate 도입
- domain 계층의 SDK, CLI, MCP process, filesystem, NestJS, websocket, storage, provider 타입 import
- `conversation` 또는 `chat-gateway` 내부 모델 import
- aggregate root가 다른 aggregate 내부 entity를 저장하거나 변경하는 구조

현재 이어서 실행할 slice는 **Runtime Capability Projection**이다.
목표는 `runtime-tool-projection.ts` 안에 섞인 provider-neutral capability material과 SDK/CLI/env/instruction projection을 분리하는 것이다.

이 slice의 핵심 방향은 다음과 같다.

- `tooling` domain은 skill, MCP, native tool, required approval, capability access를 provider-neutral material로 표현한다.
- application은 domain material을 받아 `COLLAB_RUNTIME_*` env, SDK/CLI instruction, MCP command/transport projection으로 변환한다.
- public `RuntimeToolProjectionManifest` behavior와 기존 test expectation은 유지한다.
- domain에는 `ExecutionSurface`, `WorkflowAIToolPolicy`, `ChatRuntimeManifestSnapshot`, filesystem env, provider command detail이 들어가지 않는다.

## 현재 요청 기준 계획 반영 범위

이 섹션은 2026-07-01 기준 `domain-collaboration-refactor` skill을 적용해
`features/agent-runtime` 리팩토링을 다시 시작하기 위한 기준점이다.

이번 계획은 다음 두 가지를 동시에 만족해야 한다.

1. 현재 제공 중인 기능과 public contract를 유지한다.
2. application 계층에 남아 있는 절차적 판단을 도메인 협력으로 옮긴다.

따라서 이번 작업은 대규모 폴더 이동이나 새 bounded context 도입으로 시작하지 않는다.
먼저 현재 존재하는 도메인 경계 안에서 다음 유형의 코드를 작은 slice로 옮긴다.

| 현재 application 코드에서 발견되는 형태                                            | 리팩토링 후 표현                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------ |
| raw status, optional field, array length, string comparison으로 실행 가능성을 판단 | domain-named value object 또는 policy decision         |
| context, handoff, capability, confidence 결과를 use-case가 직접 조합               | domain service 또는 bounded context root collaboration |
| manifest/read model entry를 application에서 반복적으로 map                         | aggregate root read method 또는 domain read material   |
| lifecycle 상태 전이를 use-case helper가 수행                                       | aggregate root mutating method                         |
| SDK, CLI, MCP, filesystem, provider detail과 runtime 의미가 섞임                   | adapter/application boundary와 domain value 분리       |

### 이번 계획의 입력 문서

작업자는 다음 문서를 같은 세트로 읽고 판단한다.

- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)
- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)

### 우선 적용할 리팩토링 경계

현재 `features/agent-runtime/domain/`에는 이미 다음 도메인 경계가 존재한다.

```text
agent-definition/
confidence/
context-package/
decision-gate/
execution-configuration/
handoff/
quality/
runtime-collaboration/
runtime-preparation/
runtime-session/
tooling/
trace/
workflow-declaration/
```

이번 리팩토링은 이 경계를 우선 재사용한다.
새 도메인 디렉터리를 추가해야 하는 상황은 모델 변경 신호로 보고, 구현을 멈춘 뒤 사용자에게 먼저 설명한다.

### 첫 번째 분류 대상

현재 열린 파일과 최근 작업 흐름을 기준으로 다음 application 파일군을 먼저 분류한다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

각 파일은 다음 질문으로 분류한다.

- 이 코드가 상태 전이와 불변식을 다루는가?
- 이 코드가 실행 허용, 충분성, 위험, 승인, 품질, compatibility를 판단하는가?
- 이 코드가 여러 aggregate snapshot, ref, policy result를 조합하는가?
- 이 코드가 단순히 public output shape으로 projection하는가?
- 이 코드가 SDK, CLI, MCP, filesystem, provider, framework detail을 알고 있는가?

분류 결과에 따라 domain object, policy, domain service, projector, adapter boundary 중 하나로 이동 방향을 정한다.

### 우선 실행 slice 후보

작업은 아래 순서의 작은 slice로 진행한다.
한 slice는 하나의 판단, 하나의 read material, 하나의 lifecycle transition, 하나의 compatibility wrapper만 다룬다.

1. **Runtime Session read material**
   - manifest, profile, handoff, capability entry처럼 application에서 raw field를 반복 map하는 부분을 domain read method로 옮긴다.
   - public manifest output shape은 바꾸지 않는다.

2. **Runtime Material recovery decision**
   - context/handoff missing evidence, reload, revision request 판단을 warning string이 아니라 domain-named decision으로 표현한다.
   - `ContextPackage`와 `HandoffPackage`가 제공하는 read decision을 우선 사용한다.

3. **Runtime Capability policy material**
   - tool, skill, MCP, hook, sandbox exposure 판단 중 provider-neutral한 부분을 tooling 또는 execution-configuration domain으로 옮긴다.
   - SDK/CLI descriptor, env, command, native tool projection은 application/adapters에 남긴다.

4. **Runtime Preparation readiness**
   - `prepare-runtime-execution-use-case.ts`가 직접 비교하는 execution readiness 조건을 `RuntimePreparation` root 또는 관련 readiness value object로 옮긴다.
   - use-case는 load, delegate, persist, project 역할만 갖도록 줄인다.

5. **Dynamic Workflow collaboration**
   - keyword, raw field, ad hoc condition에 가까운 workflow 판단을 `runtime-collaboration`, `decision-gate`, `confidence`, `context-package` 협력으로 이동한다.
   - public `DynamicWorkflowPlan` 또는 기존 inbound output shape은 유지한다.

6. **Observation, Quality, Improvement**
   - trace normalization과 quality/improvement lifecycle에서 반복 판단이 남아 있으면 `trace`, `quality` domain의 value object, policy, aggregate root method로 옮긴다.

### 구현 중단 조건

다음 상황이 발생하면 코드를 수정하지 않고 모델 변경안을 먼저 작성한다.

- public inbound/read-model/composition export 변경이 필요한 경우
- 기존 use-case input/output shape 변경이 필요한 경우
- aggregate root가 다른 aggregate 내부 entity를 직접 보관하거나 변경해야 하는 경우
- factory가 aggregate root가 아닌 decision, policy, service를 반환해야 하는 경우
- domain 계층이 SDK, CLI, MCP process, filesystem, NestJS, websocket, storage, provider 타입을 알아야 하는 경우
- `conversation` 또는 `chat-gateway` 내부 모델을 `agent-runtime/domain`에서 import해야 하는 경우
- 작은 compatibility wrapper로 현재 동작을 보존할 수 없는 경우

### 검증 기준

각 slice는 다음 검증을 통과해야 완료로 기록한다.

```sh
npm --prefix features/agent-runtime test -- <focused-test-file>
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

테스트를 실행하지 못한 경우에는 완료로 기록하지 않고, 실행하지 못한 이유와 남은 위험을 문서와 최종 보고에 남긴다.

## 이번 리팩토링 착수 계획

이번 리팩토링은 [domain-collaboration-refactor](../../skills/domain-collaboration-refactor/SKILL.md) skill을 기준으로 `features/agent-runtime`의 현재 기능을 유지하면서 application 계층에 남아 있는 절차적 판단을 도메인 협력으로 옮기는 작업이다.

작업의 핵심은 파일 이동이 아니라 협력 책임의 재배치다.
현재 `features/agent-runtime/domain/`에는 이미 여러 도메인 경계가 존재하므로, 우선 새 경계를 추가하지 않고 다음 질문으로 작은 slice를 고른다.

- application use-case 또는 helper가 도메인 정책을 직접 판단하고 있는가?
- 같은 판단이 여러 곳에서 raw boolean, status string, array length, optional field presence로 반복되는가?
- aggregate root가 제공해야 할 read decision이 application projection에 흩어져 있는가?
- provider, SDK, CLI, MCP, filesystem, NestJS 같은 외부 세부사항과 순수 runtime 의미가 섞여 있는가?
- public inbound/read-model/composition 계약을 유지하면서 domain value object, policy, domain service로 옮길 수 있는가?

### 보존해야 하는 기능

리팩토링 중 다음 기능은 현재와 동일하게 동작해야 한다.

- runtime execution 준비와 output contract 선택
- agent definition, profile, manifest, team/personal 설정 해석
- context package 적재, budget, inspection, sufficiency 판단
- handoff package, continuation, reload, revision request 판단
- tool, skill, MCP, hook, sandbox capability projection
- dynamic workflow planning, materialization, companion/sub-agent 준비
- execution confidence, consensus, review escalation, approval/revision gate
- runtime preparation trace와 driver event normalization
- quality assessment, harness metric, improvement proposal/apply/rollback 흐름

### 우선 점검할 현재 application surface

현재 열린 파일과 최근 변경 흐름 기준으로 다음 파일군을 먼저 분류한다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-preparation-trace-projector.ts
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

각 파일은 다음 기준으로 분류한 뒤 하나의 작은 변경만 수행한다.

| 발견되는 코드                                           | 이동 또는 유지 위치               |
| ------------------------------------------------------- | --------------------------------- |
| lifecycle 상태 전이, 불변식 보호                        | aggregate root method             |
| 허용, 충분성, 위험, 신뢰, 품질, 승인 판단               | policy와 decision value object    |
| 여러 aggregate snapshot, ref, policy result 조합        | domain service                    |
| aggregate root 생성 또는 rehydrate                      | factory                           |
| domain state를 public output으로 변환                   | application projector/read model  |
| SDK, CLI, MCP, filesystem, provider, framework 세부사항 | adapter 또는 application boundary |

### 첫 번째 실행 순서

1. **Baseline 고정**
   - `npm --prefix features/agent-runtime run typecheck`
   - `npm --prefix features/agent-runtime test`
   - 현재 실패가 있으면 리팩토링 실패와 분리해 기록한다.

2. **Application helper 분류**
   - 위 application surface를 하나씩 확인한다.
   - helper가 projector인지, policy 후보인지, domain service 후보인지, aggregate root method 후보인지 기록한다.
   - 분류가 불명확하면 코드를 옮기지 않고 모델 변경 제안을 먼저 작성한다.

3. **Behavior-preserving slice 선택**
   - raw status 비교, raw boolean 판단, array length 의미화, optional presence 판단처럼 작고 반복되는 판단 하나를 고른다.
   - 이미 존재하는 bounded context 안에서 value object, policy, domain service, aggregate method로 표현한다.
   - public output shape은 변경하지 않는다.

4. **Focused test 작성**
   - domain value object 또는 policy로 옮긴 경우 domain test를 추가한다.
   - use-case projection이 바뀐 경우 focused application test를 추가하거나 기존 테스트를 갱신한다.

5. **전체 검증**
   - focused test
   - `npm --prefix features/agent-runtime run typecheck`
   - `npm --prefix features/agent-runtime test`

6. **운영 계획 갱신**
   - 완료된 slice를 이 문서의 `현재 적용 상태`에 추가한다.
   - 다음 후보를 한 줄로 남긴다.

### 설계 변경 중단 조건

다음 중 하나가 필요해지면 코드를 더 수정하지 않고 사용자에게 모델 변경 제안을 먼저 설명한다.

- public inbound/read-model/composition 계약 변경
- 기존 use-case output shape 변경
- aggregate root가 다른 aggregate의 내부 entity를 저장하거나 변경해야 하는 상황
- factory가 aggregate root가 아닌 decision/result/service를 반환해야 하는 상황
- domain code가 SDK, CLI, MCP, filesystem, NestJS, websocket, storage, provider 타입을 알아야 하는 상황
- `conversation` 또는 `chat-gateway` 내부 모델을 `agent-runtime/domain`에서 import해야 하는 상황
- compatibility wrapper로 현재 기능을 보존할 수 없는 상황

## 계획 문서 작성 범위

이 문서는 `domain-collaboration-refactor` skill의 절차를 `features/agent-runtime`에 적용하기 위한 실행 계획이다.
따라서 현재 소스 파일 이름이나 helper 함수 목록을 그대로 미래 구조로 옮기는 것이 아니라, 외부 소비자가 기대하는 runtime capability를 기준으로 도메인 협력을 식별한다.

계획의 기준 질문은 다음이다.

- 어떤 외부 use case를 보존해야 하는가?
- 그 use case를 만족하기 위해 어떤 aggregate root가 lifecycle과 invariant를 소유해야 하는가?
- application use-case가 직접 판단하고 있는 조건 중 policy, domain service, value object로 옮길 수 있는 것은 무엇인가?
- factory가 aggregate root 생성/rehydrate 외의 일을 하고 있지 않은가?
- domain 객체가 SDK, CLI, MCP, filesystem, storage, framework, websocket, provider 세부사항을 알지 않는가?
- 현재 public inbound/read-model/composition 계약을 유지할 수 있는가?

이 계획은 다음 산출물을 만든다.

- 리팩토링 중 지켜야 할 모듈 경계
- 보존해야 할 public contract
- 대상 bounded context와 root aggregate 후보
- application use-case에서 도메인으로 옮길 판단 유형
- 작은 slice 단위의 실행 순서
- 구현 중단이 필요한 stop condition
- 검증 명령과 완료 기준

## 리팩토링 전략 요약

작업은 대형 구조 변경이 아니라 behavior-preserving slice로 진행한다.

1. application 계층에 남아 있는 반복 판단을 찾는다.
2. 해당 판단이 domain language로 이름 붙일 수 있는지 확인한다.
3. 단순 read material이면 value object로 표현한다.
4. 허용, 충분성, 위험, 승인, 차단 판단이면 policy가 decision value object를 반환하게 한다.
5. 여러 aggregate의 snapshot, ref, policy result를 조합해야 하면 domain service로 분리한다.
6. lifecycle state와 invariant가 필요하면 aggregate root method로 옮긴다.
7. factory는 새 aggregate root 생성 또는 rehydrate에만 사용한다.
8. use-case는 load, delegate, persist, project만 수행하도록 얇게 유지한다.

현재 구조에 이미 `runtime-preparation`, `context-package`, `decision-gate`, `execution-configuration`, `runtime-collaboration`, `confidence`, `handoff`, `trace`, `quality` 등의 도메인 경계가 생겨 있으므로, 우선은 새 디렉터리 생성보다 기존 경계 안의 협력을 풍부하게 만드는 것을 우선한다.

## 상세 작업 후보

위 착수 계획에 따라 application helper와 use-case를 분류한 뒤, 실제 구현 slice는 아래 후보에서 고른다.
계획은 현재 기능을 유지하는 것을 전제로 하며, public contract나 도메인 모델 변경이 필요하면 구현을 멈추고 모델 변경 제안을 먼저 작성한다.

우선 확인할 application 파일군은 다음이다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
```

이 파일들은 한 번에 구조를 바꾸지 않는다.
각 slice는 다음 네 가지 중 하나만 다룬다.

1. application에 있는 반복 판단을 policy 또는 decision value object로 이동한다.
2. application에서 raw field를 조립해 읽는 코드를 aggregate root read method 또는 domain value object로 이동한다.
3. lifecycle state 변경을 aggregate root method로 옮기고 use-case는 저장과 projection만 담당하게 한다.
4. provider, SDK, CLI, MCP, filesystem projection은 domain으로 넣지 않고 adapter/application boundary에 남긴다.

### 착수 순서

1. **Dynamic Workflow 판단 경계 점검**
   - `dynamic-workflow-evidence-compiler.ts`는 이미 domain policy를 일부 사용한다.
   - 남은 작업은 route/output/inspection adapter evidence assembly와 pure role need judgment를 명확히 분리하는 것이다.
   - 판단 결과는 `DynamicWorkflowRoleNeedPortfolio`나 그에 준하는 domain value object로 모으고, application은 public plan projection에 집중한다.

2. **Runtime Material read material 정리**
   - `context-load-planning.ts`와 `chat-runtime-assembly.ts`에서 context budget, loaded material, handoff material을 snapshot raw field로 직접 읽는 부분을 확인한다.
   - reusable read는 `ContextPackage`, `HandoffPackage` root가 domain-named value object로 제공하게 한다.
   - reload/revision/continuation 판단은 warning string이 아니라 material recovery 또는 revision request 개념으로 표현한다.

3. **Runtime Capability projection 정리**
   - `runtime-capability-load-planning.ts`와 `runtime-tool-projection.ts`에서 tool, skill, MCP, hook, sandbox exposure 판단을 확인한다.
   - provider-neutral 판단은 tooling/configuration domain으로 옮기고, SDK/CLI에 투영하는 문자열, env, descriptor 변환은 application/adapters에 둔다.

4. **Runtime Preparation root 사용 확대**
   - `prepare-runtime-execution-use-case.ts`와 `chat-runtime-assembly.ts`가 여러 도메인의 결과를 절차적으로 조합하는 지점을 확인한다.
   - 실행 가능성은 `RuntimePreparation` root 또는 관련 readiness value object가 표현하게 한다.
   - use-case는 aggregate 생성/rehydrate, policy/domain service 호출, 저장, output projection만 담당하게 한다.

5. **Validation과 회귀 방지**
   - 각 slice마다 관련 domain test 또는 focused application test를 추가한다.
   - 최소 검증은 focused test, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test` 순서로 수행한다.
   - 실패가 기존 실패인지 리팩토링 실패인지 분리해서 기록한다.

### 이번 계획의 금지선

- current class/file 이름을 기준으로 미래 구조를 1대1 설계하지 않는다.
- factory가 decision, policy, service를 반환하게 만들지 않는다.
- aggregate root가 다른 aggregate의 entity를 보관하거나 변경하지 않는다.
- public read method가 재사용되는 raw boolean, raw status string, mutable collection을 직접 노출하지 않는다.
- application use-case에서 domain policy가 해야 할 판단을 `if` 조건으로 새로 늘리지 않는다.
- domain 계층에 OpenAI, Strands, CLI, MCP process, filesystem, NestJS, websocket 타입을 넣지 않는다.

## 모듈 경계

`agent-runtime`이 소유하는 책임:

- AI agent 실행을 위한 runtime plan 정규화
- agent capability 해석
- runtime context package 구성과 sufficiency 판단
- handoff continuation과 reload/revision 판단
- tool, skill, MCP, hook, sandbox capability 표현
- execution configuration과 provider-neutral 실행 조건 표현
- dynamic workflow와 companion/sub-agent 협력 계획
- confidence, consensus, approval, review, revision gate 판단
- provider event를 runtime trace와 observation으로 정규화
- quality assessment와 improvement proposal lifecycle

`agent-runtime`이 소유하지 않는 책임:

- conversation intent 분류
- websocket 또는 UI publication
- workspace approval UI 생성
- chat service run registry orchestration
- `conversation` 또는 `chat-gateway` 내부 도메인 import
- OpenAI, Strands, CLI, MCP, filesystem, NestJS 구현 세부사항을 domain 계층에 노출

## 공개 계약

리팩토링 중 다음 공개 표면은 호환성을 유지한다.

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

공개 계약 변경이 필요하면 구현을 멈추고 모델 변경 제안을 먼저 작성한다.

## 리팩토링 진입 순서

초기 작업은 다음 순서로 진행한다.

1. `prepare-runtime-execution-use-case.ts`
   - runtime preparation, context, configuration, gate, confidence material을 조합하는 중심 use-case이므로 먼저 절차적 판단을 식별한다.
   - raw field projection, string ref 생성, optional 배열 정규화, threshold/decision 비교를 domain read method 또는 value object로 옮길 수 있는지 확인한다.

2. `dynamic-workflow-*`
   - workflow 필요성 판단이 keyword나 raw confidence field에 묶이지 않도록 `Collaboration`, `Gate`, `ContextPackage`, `CapabilityManifest` 협력으로 정리한다.
   - public `DynamicWorkflowPlan` output shape은 유지한다.

3. `context-load-planning.ts`와 `handoff-package-planning.ts`
   - context reload, missing evidence, handoff continuation 판단이 application helper에 분산되어 있으면 `ContextPackage`와 `HandoffPackage` read value object로 모은다.

4. `runtime-tool-projection.ts`, `runtime-capability-load-planning.ts`, `tool-runtime/*`
   - tool/skill/MCP/hook/sandbox projection 중 provider-neutral 판단은 `Configuration` 또는 tooling value object로 옮기고, provider-specific projection은 application/adapters에 유지한다.

5. `runtime-driver-session.ts`, trace/quality/improvement use-case
   - provider event normalization은 trace domain value object로, quality 판단은 assessment/proposal lifecycle로 정리한다.

각 단계는 한 번에 끝내지 않는다.
한 번의 변경은 하나의 판단, 하나의 read projection, 하나의 invariant, 하나의 compatibility wrapper만 다룬다.

## 작업 진행 방식

리팩토링은 다음 순서로 진행한다.

1. 현재 slice가 어떤 외부 use case를 보존해야 하는지 확인한다.
2. application 계층에서 business decision, lifecycle transition, reusable read decision, raw status projection을 찾는다.
3. 해당 판단이 이미 존재하는 aggregate root, value object, policy, domain service로 표현 가능한지 확인한다.
4. 표현 가능하면 한 가지 판단만 domain collaboration으로 옮긴다.
5. 표현 불가능하면 코드를 변경하지 않고 필요한 bounded context, aggregate root, policy, value object 변경안을 먼저 작성한다.
6. 기존 public output shape과 inbound/read-model/composition 계약을 유지한다.
7. focused test를 추가하거나 갱신하고, `features/agent-runtime` typecheck/test를 실행한다.
8. 완료된 slice와 다음 후보를 이 문서 또는 [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)에 기록한다.

작업 단위는 작게 유지한다.
한 slice는 하나의 반복 판단, 하나의 projection 중복, 하나의 lifecycle transition, 또는 하나의 application helper만 다룬다.
여러 bounded context를 동시에 재구성해야 하는 경우는 모델 변경에 해당하므로 구현을 멈추고 설명을 먼저 작성한다.

## Skill 적용 체크리스트

매 작업 전에 다음 질문에 답한다.

- 현재 변경은 externally visible use case에서 출발했는가?
- 현재 변경이 current class 또는 folder 구조를 그대로 옮기는 데 그치지 않는가?
- aggregate root가 상태 전이와 불변식을 소유하는가?
- policy가 판단만 수행하고 mutation을 하지 않는가?
- domain service가 여러 aggregate snapshot, ref, value object, policy result만 조합하는가?
- factory가 aggregate root 생성 또는 rehydrate만 담당하는가?
- public read method가 raw reusable primitive 대신 domain-named value object, snapshot, ref, decision object를 반환하는가?
- cross-aggregate collaboration이 mutable entity 공유가 아니라 ref, snapshot, event, value object로 표현되는가?
- SDK, CLI, MCP, filesystem, storage, websocket, NestJS 세부사항이 domain으로 들어오지 않는가?

## 현재 구조 인식

현재 `domain/`에는 다음 경계가 이미 일부 도입되어 있다.

```text
agent-definition/
confidence/
context-package/
decision-gate/
execution-configuration/
handoff/
quality/
runtime-collaboration/
runtime-preparation/
runtime-session/
tooling/
trace/
workflow-declaration/
```

따라서 다음 작업은 새 디렉터리를 대량으로 만드는 것이 아니다.
먼저 application 계층에 남아 있는 절차적 판단을 식별하고, 이미 존재하는 도메인 경계 안에서 협력으로 옮길 수 있는지 판단한다.

## Target Bounded Context

리팩토링은 다음 경계 컨텍스트를 기준으로 진행한다.

| Context               | Root aggregate       | Participating aggregates                                                                                                         | 제공해야 하는 협력                                                                  |
| --------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Runtime Preparation   | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance`                           | 실행 가능한 runtime package를 준비할 수 있는지 판단하고 준비 상태를 기록한다.       |
| Runtime Material      | `ContextPackage`     | `ContextPackage`, `HandoffPackage`                                                                                               | context load, reuse, reload, revision, continuation material을 다룬다.              |
| Runtime Capability    | `Configuration`      | `CapabilityManifest`, `Configuration`                                                                                            | agent/tool/skill/MCP/hook/sandbox/output contract 정합성을 표현한다.                |
| Runtime Collaboration | `Collaboration`      | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate`                                                | single-agent, companion, multi-agent, checkpoint, handoff 협력을 구성한다.          |
| Runtime Governance    | `Gate`               | `Gate`, `Clearance`, `Assessment`                                                                                                | approval, review, revision, consensus, block, proceed 결정을 표현한다.              |
| Runtime Execution     | `Run`                | `Run`, `Configuration`, `Gate`, `Timeline`                                                                                       | provider-neutral 실행 lifecycle, validation, failure, retry, completion을 표현한다. |
| Runtime Observation   | `Timeline`           | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage`                                                                    | runtime event, evidence trail, trace, explanation을 정규화한다.                     |
| Runtime Quality       | `Assessment`         | `Assessment`, `Timeline`, `Gate`                                                                                                 | quality signal, harness metric, finding, heatmap을 판단한다.                        |
| Runtime Improvement   | `Proposal`           | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | proposal, review, apply, observe, reject, rollback lifecycle을 제공한다.            |

## 리팩토링 원칙

### Aggregate Root

- 상태 전이와 불변식은 aggregate root가 소유한다.
- 필드는 private으로 감춘다.
- 내부 entity는 root를 통해서만 변경한다.
- 부수효과가 있는 public method는 `void`를 반환한다.
- 조회 method는 domain-named value object, snapshot, ref, decision object를 반환한다.
- 재사용되는 boolean 판단은 value object로 승격한다.
- 기존 boolean API는 필요한 경우 compatibility wrapper로만 유지한다.
- collection 탐색 조건은 public method에 직접 두지 않고 private intention method로 감춘다.

### Entity

- entity는 하나의 aggregate 안에 속한다.
- application use-case가 entity 사이 협력을 직접 조립하지 않는다.
- entity는 root가 협력을 구성할 수 있도록 작은 역할 메시지를 제공한다.

### Value Object

- immutable이어야 한다.
- score, coverage, readiness, evidence, requirement, boundary, contract, reference 같은 도메인 의미를 담는다.
- module 내부에서 재사용되는 판단 결과는 snapshot보다 value object를 우선한다.
- snapshot은 persistence, projection, cross-module output, adapter boundary에 사용한다.

### Policy

- 판단만 수행하고 aggregate 상태를 변경하지 않는다.
- 결과는 decision value object로 반환한다.
- threshold, preset, workspace/team/runtime option에 따라 교체될 수 있다.

### Domain Service

- 여러 aggregate snapshot, ref, value object, policy result를 조합해야 할 때만 사용한다.
- aggregate 내부 entity를 직접 변경하지 않는다.
- 결과는 value object, aggregate create input, 또는 root가 적용할 domain command object로 반환한다.

### Factory

- aggregate root 생성 또는 rehydrate만 담당한다.
- 판단, policy accessor, service accessor를 제공하지 않는다.
- lower-level owned object factory는 생성 보조자로 받을 수 있지만, public contract의 반환값은 root aggregate로 고정한다.

## Stop Conditions

다음 상황이 발견되면 코드 변경을 중단하고 설계 변경 제안을 먼저 작성한다.

- 공개 inbound/read-model/composition 계약 변경이 필요하다.
- aggregate root가 다른 aggregate의 내부 entity를 저장하거나 변경해야 한다.
- factory가 aggregate root가 아닌 decision/result/service를 반환해야 한다.
- policy가 상태 변경을 해야만 판단이 가능하다.
- domain service가 lifecycle state를 소유해야 한다.
- domain code가 SDK, CLI, MCP, filesystem, NestJS, websocket, storage, provider 타입을 알아야 한다.
- `agent-runtime/domain`이 `conversation` 또는 `chat-gateway` 내부를 import해야 한다.
- 현재 기능을 compatibility wrapper로 보존할 수 없다.

## 1차 리팩토링 범위

현재 열린 파일과 최근 작업 흐름 기준으로 1차 대상은 다음 application logic이다.

```text
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/chat-runtime-context.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

이 파일들을 한 번에 바꾸지 않는다.
각 slice는 public behavior를 유지하면서 하나의 판단 또는 협력을 domain으로 옮기는 방식으로 진행한다.

## Phase 0. Baseline Lock

작업 전 기준 동작을 고정한다.

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

확인 항목:

- 현재 실패가 있는지 기록한다.
- 실패가 있다면 리팩토링 실패와 분리한다.
- public contract 파일의 변경 여부를 확인한다.

## Phase 1. Evidence-Based Dynamic Workflow Judgment 정리

현재 상태:

- `RuntimeWorkflowNeedEvidenceMaterial`이 confidence report와 runtime task profile을 workflow role need 판단 material로 감싼다.
- risk, design, domain specialist 판단은 domain policy로 이동되어 있다.
- verification, context sufficiency 판단은 아직 application rule 안에 route/output/inspection adapter 해석과 섞여 있다.

작업:

1. `VerificationEvidenceRule`에서 순수 판단을 domain policy로 분리한다.
2. route와 output contract에서 오는 adapter 성격의 evidence assembly는 application에 남긴다.
3. `ContextSufficiencyEvidenceRule`에서 inspection status adaptation은 application에 남기고, context scout 필요 여부 판단은 domain policy로 이동한다.
4. policy 결과는 `DynamicWorkflowRoleNeedPortfolio`로 반환한다.

예상 도메인 객체:

- `VerificationRoleNeedPolicy`
- `ContextScoutRoleNeedPolicy`
- 필요한 경우 `VerificationNeedSignal`, `ContextNeedSignal` 같은 value object

검증:

- `runtime-task-profile.test.ts`에 domain policy 테스트 추가
- `dynamic-workflow-evidence-compiler` 기존 behavior 유지 테스트 확인
- typecheck와 agent-runtime test 실행

## Phase 2. Runtime Material 협력 강화

목표:

- context load, inspection, reload, missing evidence, handoff continuation 판단이 application에서 흩어지지 않게 한다.

대상 증상:

- `context-load-planning.ts`가 route requirement와 input field를 직접 조합한다.
- handoff/context 관련 판단이 use-case와 helper에 분산되어 있다.
- context sufficiency와 handoff evidence gate가 서로 유사한 missing evidence 판단을 별도로 구성한다.

작업:

1. `ContextPackage`가 context load/readiness/recovery와 관련해 재사용 가능한 domain read VO를 제공하는지 확인한다.
2. low-level collection 조건이 public method에 노출되어 있으면 private intention method로 숨긴다.
3. `HandoffPackage`와 `ContextPackage` 사이의 연결은 ref, snapshot, transfer observation, revision request VO로 유지한다.
4. application planner는 domain VO를 public read model로 projection하는 역할만 맡도록 좁힌다.

가능한 객체:

- `ContextLoadNeed`
- `ContextRecoveryRequest`
- `MaterialReadiness`
- `ContinuationMaterial`
- `RevisionNeed`

검증:

- context package invariant 테스트
- handoff evidence gate 테스트
- context load plan compatibility 확인

## Phase 3. Runtime Capability와 Execution Configuration 정리

목표:

- tool, skill, MCP, hook, sandbox, output contract, approval requirement가 `Configuration` 협력으로 표현되게 한다.

대상 증상:

- runtime tool projection, capability load planning, sandbox projection이 application helper에 집중된다.
- provider projection과 domain capability 판단이 섞일 위험이 있다.

작업:

1. `Configuration`이 provider-neutral execution boundary를 표현하는지 확인한다.
2. provider-specific SDK/CLI projection은 adapter/application projection으로 유지한다.
3. capability coverage 판단은 policy/domain service로 분리한다.
4. tool exposure, approval exposure, sandbox boundary는 VO로 다룬다.

가능한 객체:

- `CapabilityCompatibility`
- `ToolExposure`
- `ApprovalExposure`
- `SandboxBoundary`
- `OutputExpectation`

검증:

- execution configuration unit test
- runtime filesystem sandbox test
- tool projection compatibility test

## Phase 4. Runtime Preparation Root 사용 확대

목표:

- `prepare-runtime-execution-use-case.ts`가 business decision을 직접 조합하지 않고 `RuntimePreparation` root와 관련 policy/service를 이용하게 한다.

작업:

1. preparation lifecycle에서 plan, context package, handoff package, configuration, gate, clearance가 ref로 연결되는지 확인한다.
2. root read method는 `RuntimePackageReadiness` 같은 domain VO를 반환한다.
3. application use-case는 readiness를 output model로 project한다.
4. 기존 `RuntimeExecutionPreparation` output shape은 유지한다.

검증:

- runtime preparation domain test
- prepare runtime execution use-case test
- public output compatibility 확인

## Phase 5. Runtime Collaboration 계획 구조 강화

목표:

- dynamic workflow planning이 raw role need array와 nodes/edges 조립 절차에 머물지 않고 `Collaboration` root의 협력으로 표현되게 한다.

현재 좋은 흐름:

- `DynamicWorkflowPlanningSession`은 `CollaborationFactory`, `CollaborationPlanning`, `DynamicWorkflowPlanProjection`에 의존한다.
- `Collaboration` root는 workflow nodes와 rejected options를 domain VO로 제공한다.

추가 작업:

1. `DynamicWorkflowPlanningSession`에 남아 있는 edge 연결과 decision projection 중 domain으로 이동 가능한 협력을 식별한다.
2. `Collaboration` 내부 step, participant, checkpoint, link invariant를 root method로 보호한다.
3. application projector는 domain read VO를 public `DynamicWorkflowPlan`으로 변환하는 역할에 집중한다.

검증:

- runtime collaboration invariant 테스트
- dynamic workflow planning 테스트
- 기존 route별 workflow decision behavior 유지

## Phase 6. Runtime Governance 정리

목표:

- confidence, consensus, approval, review, revision, quality gate 판단을 `Gate`, `Clearance`, `Assessment` 협력으로 정리한다.

작업:

1. `ExecutionConfidenceEvidence`처럼 raw report 해석을 VO로 감싼 패턴을 확대한다.
2. gate decision이 confidence report, handoff evidence, quality assessment raw fields를 직접 읽지 않도록 한다.
3. revision request는 warning이 아니라 handoff/context material을 다시 준비하도록 하는 작업 단위로 표현한다.
4. policies는 decision VO를 반환하고 aggregate root가 그 결과를 상태 전이로 기록한다.

검증:

- execution confidence tests
- handoff evidence gate tests
- quality gate tests

## Phase 7. Runtime Execution, Observation, Quality, Improvement 정리

목표:

- provider-neutral run lifecycle, timeline, assessment, proposal이 연결되되 각 aggregate 내부 entity를 직접 공유하지 않게 한다.

작업:

1. execution result validation은 policy 또는 domain service로 분리한다.
2. 실패와 재시도는 `Run` root의 lifecycle method로 표현한다.
3. provider events는 domain `Timeline`에 들어가기 전 application/adapter에서 normalized event로 변환한다.
4. quality assessment는 timeline snapshot, gate decision, context/handoff refs를 기반으로 판단한다.
5. improvement는 `Proposal`을 root로 두고 apply, observe, reject, rollback lifecycle을 표현한다.

검증:

- runtime driver event projection tests
- harness quality assessment tests
- improvement proposal/apply/rollback tests

## Application Use-Case 코드 패턴

use-case는 다음 형태를 지향한다.

```ts
const material = materialService.prepare(input);
const gateDecision = gatePolicy.judge(material);

if (!gateDecision.accepted()) {
  preparation.blockWith(gateDecision);
  return projector.interrupted(preparation);
}

preparation.acceptMaterial(material);

const readiness = preparation.runtimePackageReadiness();
if (!readiness.canPrepareRuntimePackage()) {
  return projector.waiting(preparation, readiness);
}

return projector.ready(preparation);
```

규칙:

- `else` 대신 guard clause를 사용한다.
- use-case는 load, delegate, project, persist에 집중한다.
- business decision은 policy, domain service, aggregate root method에 둔다.
- factory는 aggregate root 생성/rehydrate에만 사용한다.

## Domain Aggregate 코드 패턴

```ts
export class ContextPackage {
  private constructor(
    private readonly id: ContextPackageId,
    private readonly items: ContextItem[],
    private readonly findings: ContextFinding[],
  ) {}

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsLoadedItem(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
  }

  reloadReadiness(): ReloadReadiness {
    return ReloadReadiness.from({
      loadedItemCount: this.items.length,
      unresolvedFindings: this.unresolvedFindings(),
    });
  }

  private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
    if (!this.hasLoadedItem(loadRequest.itemRef())) {
      throw new Error('Reload request targets unknown context item.');
    }
  }

  private hasLoadedItem(itemRef: ContextItemRef): boolean {
    return this.items.some(item => item.matches(itemRef));
  }

  private markRelatedFindingAsReloadRequested(loadRequest: LoadRequest): void {
    const finding = this.findFindingFor(loadRequest.itemRef());

    if (finding === undefined) {
      return;
    }

    finding.markReloadRequested(loadRequest);
  }

  private findFindingFor(itemRef: ContextItemRef): ContextFinding | undefined {
    return this.findings.find(finding => finding.affects(itemRef));
  }

  private unresolvedFindings(): readonly ContextFinding[] {
    return this.findings.filter(finding => !finding.resolved());
  }
}
```

## Governance 후보

후속 작업에서 fitness 함수나 lint rule로 강제할 수 있는 규칙:

- `features/agent-runtime/domain/**`에서 `application/**`, `adapters/**`, `composition/**` import 금지
- `features/agent-runtime/domain/**`에서 `features/conversation/**`, `apps/services/chat-gateway/**` import 금지
- `domain/<concept>/index.ts`를 통해 public domain object를 제한적으로 export
- `new .*Factory`는 composition 또는 같은 aggregate 내부 factory method 테스트에서만 허용
- stand-alone domain service 객체 생성은 composition 또는 테스트에서만 허용
- factory interface public method 반환 타입은 aggregate root 또는 aggregate root collection으로 제한
- policy class public judgment method는 aggregate mutation 금지
- application use-case 내 raw status string 분기, repeated `some/filter/map` domain 판단, nested `else` 후보를 review 대상으로 표시

## 실행 순서

권장 순서:

1. baseline typecheck/test 실행
2. dynamic workflow evidence의 verification/context policy 분리
3. context material과 handoff material의 reusable VO 정리
4. execution configuration과 capability projection 경계 정리
5. runtime preparation root 사용 확대
6. collaboration root invariant와 projection 정리
7. governance/gate decision VO 확대
8. run/timeline/assessment/proposal lifecycle 정리
9. fitness function 또는 architecture check 추가

각 단계는 다음 조건을 만족해야 완료로 본다.

- public contract 변화 없음
- domain test 또는 focused use-case test 추가
- typecheck 통과
- agent-runtime test 통과
- 변경 내용이 `agent-runtime-application-helper-classification.md` 또는 해당 계획 체크리스트에 기록됨

## 현재 적용 상태

이 문서는 장기 리팩토링 운영 계획이므로, 완료된 작은 slice와 다음 실행 후보를 계획 안에 같이 기록한다.
상태 기록은 구현 상세를 대체하지 않고, 다음 작업자가 어떤 협력 경계부터 이어가야 하는지 파악하기 위한 기준으로 사용한다.

### 완료된 slice

1. Evidence 기반 dynamic workflow 판단 일부를 domain policy로 이동했다.
   - `VerificationRoleNeedPolicy`
   - `ContextScoutRoleNeedPolicy`
   - application rule은 adapter evidence assembly와 public projection에 집중한다.

2. Runtime Material의 context load 계획 일부를 domain value object로 이동했다.
   - `ContextPackageLoadPlanSet`
   - `ContextPackageLoadPlan.fromRuntimeMaterial(...)`
   - application planner는 route/input material을 domain VO로 넘기고 public plan으로 project한다.

3. Handoff planning material 일부를 domain value object로 이동했다.
   - `HandoffPackagePlanningMaterial`
   - loaded/reload refs, missing reload kinds, continuation review, budget summary를 handoff domain에서 읽는다.

4. Runtime Capability의 MCP approval exposure 일부를 tooling domain outcome으로 이동했다.
   - `ToolCapabilityProvisioningOutcome.capabilityAccess(...)`
   - `ToolCapabilityProvisioningOutcome.requiredApprovals(...)`
   - runtime projection은 MCP approval id normalization을 직접 계산하지 않고 domain outcome에 naming policy를 전달한다.

5. Runtime Quality의 harness signal 수집 scope 판단을 preset domain value object로 이동했다.
   - `HarnessMetricSelection.signalCollectionScope(...)`
   - `HarnessSignalCollectionScope`
   - `compute-quality-heatmap-use-case.ts`는 enabled metric selection을 gateway fetch input으로 직접 조립하지 않고 domain VO가 제공하는 modules, metric ids, since window를 사용한다.

6. Runtime Improvement proposal 생성 use-case가 `QualityProfile` aggregate root 협력으로 정리되었다.
   - `createProposeImprovementUseCase(...)`는 `proposeImprovements(...)` snapshot wrapper와 재hydrate를 반복하지 않는다.
   - profile root가 improvement proposal transition을 수행하고, `QualityProfileProposalChanges` read value object가 새 proposal output을 제공한다.
   - repository load/save와 missing resource error는 application orchestration에 남긴다.

7. Harness metric configuration use-case가 catalog 변경 결과 value object를 사용한다.
   - `createConfigureHarnessMetricsUseCase(...)`는 요청 update 개수 대신 `HarnessMetricConfigurationChanges.updatedCount()`를 반환한다.
   - 실제 catalog에 존재해 변경된 metric 수를 domain root가 판단하고, application은 저장과 output projection만 수행한다.

8. Runtime Preparation material clearance normalization이 domain으로 이동했다.
   - `RuntimePreparationMaterialPlan`은 `RuntimePreparationClearance`, raw clearance input, 구조적 clearance source를 모두 정규화한다.
   - `DefaultRuntimePreparationLifecyclePreparer`는 `GateClearanceReview`를 raw DTO로 다시 낮추지 않고 material preparation에 그대로 전달한다.
   - application lifecycle orchestration은 gate clearance 값을 재조립하지 않고, runtime-preparation domain이 clearance material을 보존한다.

9. Runtime Capability tool recommendation selection이 tooling domain value object로 이동했다.
   - `ToolCapabilityRecommendationSet`
   - `ToolRecommendationSelection`
   - `tool-planner.ts`는 message/LightRAG/routing evidence source와 policy resolution을 유지하고, confidence filtering, public target validation, capability filtering, dedupe는 tooling domain에 위임한다.
   - 기존 `ToolCapabilityRecommendationEvidence` public type export는 compatibility surface로 유지한다.

10. Runtime Preparation gate confidence material projection이 confidence domain value object로 이동했다.
    - `ExecutionConfidenceGateMaterial`
    - `ExecutionConfidenceOutcome.gateMaterial()`
    - `DefaultRuntimeGatePreparer`는 confidence report의 `decision`, `score`, `threshold`, `missingContext`, `risks`를 직접 펼치지 않고 confidence domain value object snapshot을 gate material preparation에 전달한다.
    - `Decision Gate` domain은 provider/runtime application 타입을 알지 않고 기존 구조적 `GateConfidenceSource` contract를 유지한다.

11. Dynamic workflow review escalation이 confidence posture 역할에 의존하도록 정리되었다.
    - `ReviewEscalationConfidence`
    - `ReviewEscalationConfidenceSource`
    - `DynamicWorkflowReviewEscalationPolicy`는 raw `score >= threshold` 판단을 직접 수행하기 전에 confidence source를 domain value object로 정규화한다.
    - `DefaultRuntimeDynamicWorkflowPreparer`는 raw score/threshold DTO를 새로 만들지 않고 `ExecutionConfidenceOutcome`의 `belowThreshold()` 역할을 policy에 전달한다.
    - 기존 score/threshold 구조 입력은 compatibility source로 유지한다.

12. Dynamic workflow trigger 판단이 confidence posture 역할에 의존하도록 정리되었다.
    - `DynamicWorkflowTriggerConfidence`
    - `DynamicWorkflowTriggerConfidenceSource`
    - `ExecutionConfidenceOutcome.hasRisks()`
    - `DynamicWorkflowTriggerPolicy`는 low-confidence/risk trigger 판단을 raw `score`, `threshold`, `risks.length`에 직접 묶지 않고 confidence posture value object를 통해 수행한다.
    - `DynamicWorkflowPlanningSession`은 `ExecutionConfidenceOutcome`을 trigger policy에 전달하고, `DynamicWorkflowPlanProjector`도 approval policy projection에 `ExecutionConfidenceOutcome.requiresApproval()`을 사용한다.
    - 기존 raw confidence source 입력은 compatibility source로 유지한다.

13. Dynamic workflow planning choice 판단이 confidence decision 역할에 의존하도록 정리되었다.
    - `DynamicWorkflowPlanningConfidenceDecision`
    - `DynamicWorkflowPlanningConfidenceDecisionInput`
    - `DynamicWorkflowDecisionPolicy`는 stop/context/approval wait 판단을 raw decision string에 직접 묶지 않고 confidence decision value object를 통해 수행한다.
    - `DynamicWorkflowPlanningSession`은 이미 생성한 `ExecutionConfidenceOutcome`을 decision policy에도 전달한다.
    - 기존 raw decision string 입력은 compatibility source로 유지한다.

14. Dynamic workflow plan projection의 parallelism 계산이 spawn budget value object로 이동했다.
    - `DynamicWorkflowSpawnBudget.parallelismForNodeCount(...)`
    - `DynamicWorkflowPlanProjector`는 spawn budget과 node count를 직접 `Math.max/Math.min`으로 조합하지 않고 domain read method에 위임한다.
    - public `DynamicWorkflowPlan.policy.maxParallelism` output shape은 유지된다.

15. Runtime Preparation gate guardrail material projection이 decision-gate domain value object로 이동했다.
    - `GateGuardrailMaterial`
    - `DefaultRuntimeGatePreparer`는 blocking guardrail hook result를 직접 `{ hookName, reason }` 객체로 낮추지 않고 decision-gate value object snapshot을 gate material preparation에 전달한다.
    - hook dispatch 결과 자체와 public `blockingGuardrail` output은 application boundary에 남기고, gate에 필요한 material projection만 domain으로 이동했다.

16. Execution confidence decision의 runtime trace status 판단이 confidence domain value object로 이동했다.
    - `ExecutionConfidenceRuntimeStatus`
    - `traceStatusForConfidenceDecision(...)` application wrapper와 `runtime-preparation-trace.ts` 내부 status projection이 동일한 confidence domain value object를 사용한다.
    - decision-to-status 매핑 중복을 제거하면서 기존 trace status output shape은 유지된다.

17. Execution confidence transition summary 조립이 confidence domain value object로 이동했다.
    - `ExecutionConfidenceTransitionSummary`
    - `ExecutionConfidenceLowAction`
    - application `confidenceTransitionSummary(...)` wrapper와 `runtime-preparation-trace.ts` 내부 transition summary projection이 동일한 confidence domain value object를 사용한다.
    - score/threshold rounding, low-confidence action label, recommended agent suffix 조립 중복을 제거하면서 기존 summary text output은 유지된다.

18. Runtime task class inference가 confidence domain value object로 이동했다.
    - `ExecutionTaskClassInference`
    - application `inferChatRuntimeTaskClass(...)` wrapper는 기존 `ContextRequestIntent`/context ref 입력 shape을 유지하되, 실제 intent/scope 기반 task class 판단은 confidence domain value object에 위임한다.
    - confidence domain은 application port 타입을 import하지 않고 구조적 `intent` 문자열과 `agentScope`만 사용한다.

19. Runtime guardrail blocking selection이 decision-gate domain value object로 이동했다.
    - `GateGuardrailMaterial.firstBlockingSource(...)`
    - `GateGuardrailMaterial.fromDecisionSource(...)`
    - `DefaultRuntimeGuardrailPreparer`는 runtime policy hook dispatch와 public `blockingGuardrail` output shape을 유지하되, blocking guardrail 선택을 raw `decision === 'block'` 조건으로 직접 수행하지 않는다.
    - decision-gate domain은 application hook 타입을 import하지 않고 구조적 `hookName`, `reason`, `decision` source만 사용한다.

20. Dynamic workflow review escalation의 blocking guardrail posture가 decision-gate value object를 사용한다.
    - `GateGuardrailMaterial.blocksPreparation()`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 `hasBlockingGuardrail` compatibility input을 유지하되, raw optional hook-result presence를 직접 boolean으로 변환하지 않는다.
    - runtime hook dispatch는 application boundary에 남기고, preparation을 막는 guardrail 의미만 decision-gate domain value object를 통해 읽는다.

21. Runtime Preparation capability manifest material requirement가 runtime-preparation domain value object로 이동했다.
    - `RuntimePreparationCapabilityManifestMaterial`
    - capability material이 존재할 때만 capability manifest ref가 필요하다는 판단과 stable `-capability-manifest` ref naming을 domain value object가 소유한다.
    - `DefaultRuntimePreparationLifecyclePreparer`는 `capabilityCards.length > 0` raw 판단과 ref string 조립을 직접 수행하지 않고 capability card count만 구조적으로 전달한다.

22. Handoff start requirement가 handoff domain value object로 이동했다.
    - `HandoffPackageStartRequirement`
    - runtime material에 handoff package start validation이 필요한지 판단하는 구조적 `assemblyPlan.handoff` presence 판단을 handoff domain value object가 소유한다.
    - `DefaultRuntimeGuardrailPreparer`는 runtime policy hook dispatch를 application boundary에 유지하되, raw `Boolean(assemblyPlan.handoff)` 변환을 직접 수행하지 않는다.

23. Dynamic workflow approval projection이 workflow-declaration decision posture를 사용한다.
    - `DynamicWorkflowPlanningConfidenceDecision.requestsApproval()`
    - `DynamicWorkflowPlanProjector`는 public `policy.requiresApproval` output shape을 유지하되, raw `decision === 'request_approval'` 비교를 직접 수행하지 않는다.
    - confidence approval posture와 planning decision approval posture를 각각 domain value object 역할로 읽어 projection한다.

24. Dynamic workflow plan rationale이 workflow-declaration domain value object로 이동했다.
    - `DynamicWorkflowPlanningRationale`
    - workflow node count에 따라 public `rationale` 문구를 선택하는 판단과 node-count 불변식을 domain value object가 소유한다.
    - `DynamicWorkflowPlanProjector`는 기존 `rationale` output shape을 유지하되, raw `nodes.length > 1` 분기와 문자열 포맷팅을 직접 수행하지 않는다.

25. Runtime MCP approval descriptor projection이 tooling projection status value object를 사용한다.
    - `RuntimeCapabilityProjectionStatus.requiresApproval()`
    - `RuntimeMcpProjectionItem`은 기존 `approvalDescriptor` output shape을 유지하되, descriptor 필요 여부를 raw `mcp.requiresApproval` 및 `mcp.status === 'requires_approval'` 조건 조합으로 직접 판단하지 않는다.
    - MCP projection은 application read model에 남기고, approval posture 의미는 tooling domain value object를 통해 읽는다.

26. Runtime task profile output-contract presence가 runtime-session output contract model read method로 이동했다.
    - `RuntimeOutputContractModel.declaresOutputContract()`
    - `createRuntimeTaskProfileDeriver()`는 기존 `output.hasContract` output shape을 유지하되, `schemaName() ?? outputKindLabel()` primitive 조합으로 contract presence를 직접 계산하지 않는다.
    - output contract presence는 runtime-session domain model이 답하고, task profile derivation은 그 read method를 사용한다.

27. Workspace edit planning need가 runtime-session domain value object로 이동했다.
    - `RuntimeWorkspaceEditPlanningNeed`
    - `WorkspaceEditPlanningRule`은 기존 implementation-planner role need output을 유지하되, route requirement와 output contract를 직접 조합해 workspace edit planning 필요 여부를 계산하지 않는다.
    - route가 workspace edit plan을 산출하거나 output contract가 workspace edit plan을 기대하는지에 대한 결합 판단은 runtime-session value object가 답한다.

28. Context inspection recovery posture가 context-package inspection outcome으로 이동했다.
    - `RuntimeContextInspectionOutcome.requiresContextRecovery()`
    - `ContextSufficiencyEvidenceRule`은 기존 `ContextScoutRoleNeedPolicy` compatibility input shape을 유지하되, inspection report의 raw `status === 'insufficient'` 비교를 직접 수행하지 않는다.
    - context-package domain outcome이 context recovery가 필요한 inspection인지 답하고, application rule은 그 결과를 policy input으로 전달한다.

29. Tool guard allow/block posture가 tooling domain value object로 이동했다.
    - `ToolGuardDecisionPosture`
    - `dispatchRuntimePolicyHooks(...)`는 기존 hook dispatch, `RuntimePolicyHookResult`, blocked tool result output shape을 유지하되, tool guard decision의 raw `decision === 'block'` 비교를 직접 수행하지 않는다.
    - tooling domain value object가 tool use를 차단하거나 허용하는 의미를 답하고, application boundary는 그 결과를 기존 projection에 반영한다.

30. Handoff start hook dispatch가 handoff permission value object를 사용한다.
    - `HandoffPackageStartPermission.allowed()`
    - `dispatchRuntimePolicyHooks(...)`는 기존 `validateHandoffPackage` hook result와 summary output shape을 유지하되, hook result 배열의 raw decision을 다시 훑어 sub-agent start 허용 여부를 계산하지 않는다.
    - handoff domain permission이 start 허용 여부를 답하고, application boundary는 그 결과를 dispatch output으로 투영한다.

31. Runtime driver stream completion과 session output detection이 trace domain value object로 이동했다.
    - `RuntimeDriverStreamCompletion`
    - `RuntimeDriverSessionOutput`
    - `runtime-driver-session.ts`는 기존 provider-neutral driver event/result output shape을 유지하되, stream event의 `completed` 판별과 collected event의 `output_created` 판별을 직접 수행하지 않는다.
    - trace domain value object가 completed text와 session output 존재 여부를 답하고, application boundary는 output contract projection과 result collection만 수행한다.

32. Handoff runtime policy hook provisioning이 tooling domain value object로 이동했다.
    - `ToolCapabilityHandoffProvision`
    - `RuntimeCapabilityLoadPlanner`는 기존 `ToolCapabilityProvisioningInput` output shape을 유지하되, handoff flow presence를 raw `{ required: true }` provisioning input으로 직접 변환하지 않는다.
    - tooling domain value object가 handoff 관련 runtime policy hook provisioning 필요 여부와 provisioning input projection을 답한다.

33. Runtime task profile inspection count projection이 context inspection outcome을 사용한다.
    - `RuntimeContextInspectionOutcome`
    - `createRuntimeTaskProfileDeriver()`는 기존 `RuntimeTaskProfileDerivation` input shape을 유지하되, inspection report의 missing/risky/misplaced 배열 길이를 직접 세지 않는다.
    - context-package domain outcome이 inspection status와 finding counts를 답하고, application boundary는 이를 task profile derivation material로 전달한다.

34. Runtime confidence manifest context count가 context material inventory를 사용한다.
    - `RuntimeLoadedContextInventory`
    - `DefaultRuntimeConfidencePreparer`는 기존 confidence evaluation의 `runtimeManifest.loadedContextCount` output field를 유지하되, manifest의 loaded context 배열 길이를 직접 세지 않는다.
    - context-package domain value object가 loaded runtime context material count를 답하고, application boundary는 이를 confidence evaluation input으로 전달한다.

35. Runtime Preparation capability manifest material이 capability source collection을 직접 받는다.
    - `RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources(...)`
    - `DefaultRuntimePreparationLifecyclePreparer`는 기존 capability manifest ref output shape을 유지하되, dynamic workflow capability card 배열 길이를 직접 세지 않는다.
    - runtime-preparation domain value object가 capability source count와 optional manifest ref 필요 여부를 답한다.

36. Runtime Preparation trace가 deferred handoff reload trace 필요 여부를 판단한다.
    - `RuntimePreparationTrace.deferredHandoffReload(...)`
    - `projectRuntimePreparationTrace(...)`는 기존 trace item output shape을 유지하되, handoff package 부재와 reload material 존재 여부를 직접 조합하지 않는다.
    - trace domain이 handoff reload policy 결과를 사용해 deferred reload trace를 남길지 답한다.

37. Gate guardrail decision posture가 trace status 판단에 재사용된다.
    - `GateGuardrailDecisionPosture`
    - `RuntimePreparationTrace.guardrail(...)`는 기존 guardrail trace output shape을 유지하되, raw `decision === 'block'` / `decision === 'warn'` 비교를 직접 수행하지 않는다.
    - decision-gate domain value object가 preparation을 막는지 또는 warning 상태인지 답하고, trace domain은 그 posture를 trace status로 투영한다.

38. Runtime negotiation evidence가 gate guardrail decision posture를 재사용한다.
    - `GateGuardrailDecisionPosture`
    - `RuntimeNegotiationEvidenceSet.collect(...)`는 기존 negotiation evidence output shape을 유지하되, guardrail `block` / `warn` 문자열을 직접 비교하지 않는다.
    - runtime-session domain은 guardrail posture를 받아 policy-blocking evidence와 warning evidence로 투영한다.

39. Runtime context inspection posture가 confidence와 trace 판단에 재사용된다.
    - `RuntimeContextInspectionPosture`
    - `RuntimeContextInspectionOutcome.warnsContextReadiness()`
    - `RuntimePreparationTrace.contextInspection(...)`와 `ContextSufficiencyConfidenceEvaluator`는 기존 output shape과 scoring semantics를 유지하되, raw `status === 'warning'` / `status === 'insufficient'` 비교를 직접 수행하지 않는다.
    - context-package domain value object가 context readiness warning과 recovery 필요 여부를 답한다.

40. Runtime Observation tool-call profile이 trace source status와 tool name projection을 소유한다.
    - `RuntimeDriverToolCallProfile`
    - `RuntimeDriverTraceEventProfile.from(...)`은 기존 projected trace event output shape을 유지하되, terminal/web/file/tool source event의 tool name과 status normalization을 직접 수행하지 않는다.
    - trace domain value object가 blocked terminal을 failed로, non-failed web fetch를 success로, file action을 file tool profile로 투영한다.

41. Runtime Preparation dynamic workflow trace status가 trace 도메인 VO로 이동했다.
    - `RuntimePreparationDynamicWorkflowTraceStatus`
    - `RuntimePreparationTrace.dynamicWorkflowPlan(...)`은 기존 dynamic workflow trace item output shape을 유지하되, plan/workflow blocked 상태와 request_context/request_approval/stop/single_agent decision을 직접 조합하지 않는다.
    - trace domain value object가 dynamic workflow preparation trace의 failed/running/success posture를 답한다.

42. Runtime Preparation low-confidence transition posture가 trace 도메인 VO로 이동했다.
    - `RuntimePreparationLowConfidenceTransition`
    - `RuntimePreparationTrace.lowConfidenceTransition(...)`은 기존 low-confidence handoff trace output shape과 summary text를 유지하되, score/threshold 비교와 stop action status 판단을 직접 수행하지 않는다.
    - trace domain value object가 transition 필요 여부와 failed/running posture를 답한다.

43. Dynamic Workflow plan execution policy projection이 workflow declaration 도메인 VO로 이동했다.
    - `DynamicWorkflowPlanExecutionPolicy`
    - `DynamicWorkflowPlanProjector`는 기존 `DynamicWorkflowPlan.policy` output shape을 유지하되, spawn budget 값, approval 필요 여부, node count 기반 max parallelism을 직접 조합하지 않는다.
    - workflow-declaration domain value object가 confidence approval posture와 planning decision approval posture를 합쳐 plan execution policy snapshot을 답한다.

44. Dynamic Workflow plan projection이 workflow node count를 collaboration domain read로 사용한다.
    - `DynamicWorkflowPlanningRationale.fromWorkflowNodes(...)`
    - `DynamicWorkflowPlanExecutionPolicy.fromWorkflowNodes(...)`
    - `DynamicWorkflowPlanProjector`는 기존 rationale text와 plan policy output shape을 유지하되, workflow node 배열 길이를 직접 의미화하지 않고 `CollaborationWorkflowNodes`의 `count()` read를 사용한다.

45. Dynamic Workflow context sufficiency evidence가 context-package recovery evidence VO를 사용한다.
    - `RuntimeContextRecoveryEvidence`
    - `ContextSufficiencyEvidenceRule`은 기존 context scout role need output을 유지하되, optional inspection 부재와 insufficient inspection recovery 판단을 application rule 안에서 직접 조합하지 않는다.
    - context-package domain value object가 inspection 존재 여부와 context recovery 필요 여부를 답한다.

46. Runtime Preparation trace projector가 dynamic workflow trace 가능 여부를 trace 도메인에 위임한다.
    - `RuntimePreparationTrace.dynamicWorkflowPreparation(...)`
    - `projectRuntimePreparationTrace(...)`는 기존 dynamic workflow trace output shape을 유지하되, plan과 materialized workflow가 모두 존재하는지 직접 조합하지 않는다.
    - trace domain method가 dynamic workflow preparation trace를 생성할 수 있는지 답하고, application projector는 반환된 trace item만 추가한다.

47. Runtime Preparation hook dispatch trace status가 trace 도메인 VO로 이동했다.
    - `RuntimePreparationHookDispatchPosture`
    - `RuntimePreparationTrace.hookDispatch(...)`는 기존 guardrail trace output shape과 summary text를 유지하되, blocked/warning count 기반 failed/running/success 상태 판단을 직접 수행하지 않는다.
    - trace domain value object가 hook dispatch summary의 blocked/warning posture를 답한다.

48. Runtime Confidence task profile이 workflow knowledge evidence 부재를 정규화한다.
    - `RuntimeTaskProfileDerivation`
    - `createRuntimeTaskProfileDeriver()`는 기존 `RuntimeTaskProfile.knowledgeEvidence` output shape을 유지하되, `knowledgeEvidence ?? []` 기본값 판단을 application에서 수행하지 않는다.
    - confidence domain derivation이 knowledge evidence 부재를 빈 evidence set으로 정규화한다.

49. Runtime Preparation handoff reload request trace status가 trace 도메인 VO로 이동했다.
    - `RuntimePreparationHandoffReloadRequestPosture`
    - `RuntimePreparationTrace.handoffReloadRequested(...)`는 기존 handoff reload requested trace output shape과 summary/detail을 유지하되, reload request severity 기반 failed/running/success 상태 판단을 직접 수행하지 않는다.
    - trace domain value object가 blocking/warning/info severity posture를 답한다.

50. Dynamic Workflow agent capability catalog가 후보 부재를 정규화한다.
    - `DynamicWorkflowAgentCapabilityCatalog.fromCandidates(...)`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 capability card output shape을 유지하되, optional `agentCandidates`를 빈 배열로 바꾸는 판단을 application에서 수행하지 않는다.
    - workflow-declaration domain catalog가 agent candidate 부재를 빈 capability catalog로 표현한다.

51. Runtime loaded context inventory가 inspection input material을 정규화한다.
    - `RuntimeLoadedContextInventory.loadedItems()`
    - `DefaultRuntimeInspectionPreparer`는 기존 inspect-context input shape을 유지하되, optional manifest loaded context를 빈 배열로 바꾸는 판단을 application에서 수행하지 않는다.
    - context-package domain value object가 loaded context count와 loaded item material read를 함께 제공한다.

52. Workflow knowledge evidence set이 preparation read-model evidence를 정규화한다.
    - `WorkflowKnowledgeEvidenceSet`
    - `RuntimeTaskProfileDerivation`과 `createPrepareRuntimeExecutionUseCase(...)`는 기존 `knowledgeEvidence`/`runtimeKnowledgeEvidence` output shape을 유지하되, optional evidence 부재를 application에서 직접 빈 배열로 정규화하지 않는다.
    - confidence domain value object가 workflow knowledge evidence set의 defensive copy와 missing-evidence normalization을 소유한다.

53. Runtime filesystem mount inventory가 sandbox mount 부재를 정규화한다.
    - `RuntimeFilesystemMountInventory`
    - `RuntimeToolProjectionManifest.environmentFor(...)`는 기존 `COLLAB_RUNTIME_MOUNTS` environment output shape을 유지하되, optional runtime sandbox의 mounts를 빈 배열로 바꾸는 판단을 application에서 수행하지 않는다.
    - tooling domain value object가 sandbox policy 부재를 빈 mount inventory로 표현하고 mount snapshot을 defensive copy로 제공한다.

54. Runtime capability projection access가 MCP capability exposure를 소유한다.
    - `RuntimeCapabilityProjectionAccess`
    - `RuntimeMcpProjectionItem.fromLoad(...)`는 기존 allowed/blocked tools, resources, prompts output shape을 유지하되, enabled/requires_approval/blocked status에 따른 exposure 분기를 application projection item 안에서 직접 수행하지 않는다.
    - tooling domain value object가 projection status에 따라 allowed tool surface와 blocked tool surface를 답한다.

55. Tool capability recommendation set이 optional recommendation evidence를 정규화하고 확장한다.
    - `ToolCapabilityRecommendationSet.from(...)`
    - `ToolCapabilityRecommendationSet.withEvidence(...)`
    - `createAgentToolPlanner(...)`는 기존 tool recommendation output shape을 유지하되, request recommendation 부재를 직접 빈 배열로 정규화하거나 evidence 배열 병합을 application에서 수행하지 않는다.
    - tooling domain value object가 missing evidence normalization과 evidence set extension을 소유한다.

56. Tool recommendation request text가 공개 URL target 추출을 소유한다.
    - `ToolRecommendationRequestText`
    - `MessageUrlToolRecommendationEvidenceSource`는 기존 URL 기반 `web.fetch` recommendation output shape을 유지하되, 정규식 URL 추출, trailing punctuation 제거, 중복 제거, public URL 필터링을 application helper에서 직접 수행하지 않는다.
    - tooling domain value object가 요청 텍스트에서 추천 가능한 public URL target을 답한다.

57. Workflow AI text reply가 fallback stream event chunking을 소유한다.
    - `WorkflowAITextReply`
    - `createGenerateAgentReplyUseCase(...)`는 기존 stream 미지원 client의 started/text_delta/completed output shape을 유지하되, generated text를 180자 delta로 나누는 regex chunking을 application use-case 안에서 직접 수행하지 않는다.
    - runtime-session domain value object가 fallback text reply의 delta sequence와 stream event material을 답한다.

58. Dynamic Workflow agent candidate roster가 planner 입력 후보 부재를 정규화한다.
    - `DynamicWorkflowAgentCandidateRoster`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 `PlanDynamicWorkflowInput.availableAgents` shape을 유지하되, optional `agentCandidates`를 빈 배열로 바꾸는 판단을 application에서 직접 수행하지 않는다.
    - workflow-declaration domain value object가 agent candidate roster의 missing-candidate normalization과 defensive copy를 소유한다.

59. Runtime agent manifest assets가 agent skill/MCP/hook ref fallback을 소유한다.
    - `RuntimeAgentManifestAssets`
    - `createChatRuntimeManifestSnapshot(...)`은 기존 manifest `skills`, `mcps`, `assistantHooks`, `initScripts` output shape을 유지하되, explicit ref가 없을 때 shorthand `skills`/`mcps`/`assistantHooks`를 ref로 변환하는 판단과 personal/team source 판단을 application에서 직접 수행하지 않는다.
    - runtime-session domain value object가 manifest asset source, ref fallback, init script label, defensive copy를 제공한다.

60. Harness dashboard recent improvements가 dashboard history 부재를 정규화한다.
    - `HarnessDashboardRecentImprovements`
    - `createAutoApplyImprovementUseCase(...)`는 기존 auto-apply selection input shape을 유지하되, dashboard/history 부재를 빈 recent improvements로 바꾸는 판단을 application에서 직접 수행하지 않는다.
    - quality domain value object가 optional improvement history를 records-only read material로 정규화하고 defensive copy를 제공한다.

61. Workflow AI chat transcript가 runtime context append 규칙을 소유한다.
    - `WorkflowAIChatTranscript`
    - `withAgentToolResultContext(...)`는 기존 message output shape을 유지하되, 마지막 user message 탐색, user message 부재 시 새 user message 추가, context append 포맷을 application helper에서 직접 수행하지 않는다.
    - runtime-session domain value object가 chat transcript에 runtime context를 더한 message material을 제공한다.

62. Tool result context block이 local tool result/inventory prompt material을 소유한다.
    - `ToolResultContextBlock`
    - `ToolInventoryContextBlock`
    - `withAgentToolResultContext(...)`는 기존 Collab local tool context text output을 유지하되, tool result block, target/content/error line, discovered local tool inventory summary, visible limit suffix를 application helper에서 직접 조합하지 않는다.
    - tooling domain value object가 local tool result와 local tool inventory를 prompt context block으로 표현한다.

63. Workflow AI chat transcript가 latest user content read를 소유한다.
    - `WorkflowAIChatTranscript.latestUserContent()`
    - `MessageUrlToolRecommendationEvidenceSource`는 기존 URL 기반 tool recommendation output shape을 유지하되, messages 배열을 reverse 탐색해 마지막 user content를 찾는 판단을 application helper에서 직접 수행하지 않는다.
    - runtime-session domain value object가 chat transcript에서 latest user content를 답한다.

64. Runtime execution surface selection이 provider/connection/workflow evidence 기반 실행 표면 판단을 소유한다.
    - `RuntimeExecutionSurfaceSelection`
    - `DefaultAgentExecutionSelector`는 기존 `AgentExecutionSelection` output shape을 유지하되, preferred surface, CLI/cloud sign-in, dynamic agent workflow, OpenAI API key, native handoff/MCP 요구를 직접 분기하지 않는다.
    - execution-configuration domain value object가 selected surface, framework, fallback surfaces, reasoning effort, selection reason을 답한다.

65. Executable model selection이 provider credential alias와 model fallback 판단을 소유한다.
    - `ExecutionModelProviderAliases`
    - `ExecutionModelCandidate`
    - `resolveExecutableModel(...)`은 기존 executable model resolution output shape을 유지하되, OpenAI/Anthropic/Ollama credential alias 목록과 preferred/selected/default model fallback 판단을 application helper에서 직접 수행하지 않는다.
    - execution-configuration domain value object가 provider credential alias와 실행 가능한 model candidate를 답한다.

66. Executable model connection material이 연결 방식 선택과 connection snapshot 구성을 소유한다.
    - `ExecutionModelConnectionMaterial`
    - `resolveExecutableModel(...)`은 기존 `ExecutableModelConnection` output shape과 local default base URL 주입 방식을 유지하되, apiKey/CLI/cloud sign-in/local HTTP 연결 방식 선택과 connection material 구성을 application helper에서 직접 수행하지 않는다.
    - execution-configuration domain value object가 credential/provider/default local material을 바탕으로 실행 가능한 provider-neutral connection snapshot을 답한다.

67. Executable model provider roster가 preferred provider 후보 선택을 소유한다.
    - `ExecutionModelProviderRoster`
    - `resolveExecutableModel(...)`은 기존 provider resolution behavior를 유지하되, preferred provider가 구성된 경우 해당 provider만 시도하고 일치하는 provider가 없으면 전체 provider 후보를 유지하는 판단을 application helper에서 직접 수행하지 않는다.
    - execution-configuration domain value object가 실행 가능한 provider candidate roster와 provider configuration 부재 여부를 답한다.

68. Workspace edit planning role need가 confidence 도메인 policy로 이동했다.
    - `WorkspaceEditPlanningRoleNeedPolicy`
    - `WorkspaceEditPlanningRule`은 기존 `implementation_planner` role need output shape을 유지하되, workspace-edit planning에 필요한 reason, evidence id, expected output, required capability, required context material을 application rule에서 직접 조합하지 않는다.
    - confidence domain policy가 workspace edit planning 필요 여부를 받아 reusable role need portfolio를 답한다.

69. Dynamic workflow agent roster가 capability card material을 함께 제공한다.
    - `DynamicWorkflowAgentCandidateRoster.capabilityCards()`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 dynamic workflow preparation output shape을 유지하되, request agent candidates를 roster와 capability card로 각각 다시 해석하지 않는다.
    - workflow-declaration domain roster가 candidate defensive copy와 capability card material read를 같은 source에서 제공한다.

70. Tool recommendation policy allowance가 추천 가능한 capability material을 소유한다.
    - `ToolRecommendationPolicyAllowance`
    - `createAgentToolPlanner(...)`는 기존 tool recommendation selection output shape을 유지하되, `webSearch`/`browserFetch` policy 문자열을 직접 분기해 allowed capability 배열을 조립하지 않는다.
    - tooling domain value object가 recommendation selection에 사용할 allowed capability material과 defensive copy를 제공한다.

71. Tool recommendation request text가 공개 URL evidence material을 소유한다.
    - `ToolRecommendationRequestText.publicUrlRecommendationEvidence()`
    - `MessageUrlToolRecommendationEvidenceSource`는 기존 URL 기반 `web.fetch` recommendation evidence output shape을 유지하되, public URL target을 capability/source/confidence/reason evidence object로 직접 매핑하지 않는다.
    - tooling domain value object가 public URL 추출과 해당 URL을 근거로 한 recommendation evidence material을 함께 제공한다.

72. Runtime capability load planner가 provisioning outcome read method를 사용한다.
    - `ToolCapabilityProvisioningOutcome.toolLoads()`
    - `ToolCapabilityProvisioningOutcome.skillLoads()`
    - `ToolCapabilityProvisioningOutcome.mcpLoads()`
    - `ToolCapabilityProvisioningOutcome.assistantHookLoads()`
    - `ToolCapabilityProvisioningOutcome.runtimePolicyHookLoads()`
    - `RuntimeCapabilityLoadPlanner`는 기존 runtime capability load output shape을 유지하되, provisioning snapshot field를 직접 펼치지 않고 tooling domain outcome의 방어적 read method를 사용한다.

73. Runtime negotiation opening snapshot이 response material을 도메인 타입으로 표현한다.
    - `RuntimeNegotiationResponseSnapshot`
    - `RuntimeNegotiationOpeningPlan.snapshot()`
    - `createRunNegotiationSessionUseCase(...)`는 기존 negotiation session output shape을 유지하되, domain opening snapshot의 `responses`를 application에서 다시 빈 배열로 덮어쓰지 않는다.
    - `consensus`는 inbound port가 `ConsensusReport` 전체를 보존해야 하므로 application adapter에서 request consensus를 유지한다.

74. Runtime Preparation clearance material ref 네이밍이 runtime-preparation domain value object로 이동했다.
    - `RuntimePreparationClearanceMaterialRef`
    - `DefaultRuntimePreparationLifecyclePreparer`는 기존 material plan output shape을 유지하되, `${request.id}-clearance` ref id를 application에서 직접 조립하지 않는다.
    - runtime-preparation domain value object가 preparation identity에서 clearance material ref를 파생하고, application boundary는 해당 ref source를 material preparation에 전달한다.

75. Decision Gate material ref 네이밍이 decision-gate domain value object로 이동했다.
    - `GateMaterialRef`
    - `DefaultRuntimeGatePreparer`는 기존 gate creation output shape을 유지하되, `${request.id}-gate` id를 application에서 직접 조립하지 않는다.
    - decision-gate domain value object가 runtime preparation identity에서 gate material ref를 파생하고, application boundary는 해당 id를 gate material preparation에 전달한다.

76. Dynamic Workflow decision policy가 collaboration read value object를 사용한다.
    - `CollaborationWorkflowNodes.requiresDynamicAgents()`
    - `DynamicWorkflowDecisionPolicy.choiceForCollaboration(...)`
    - `DynamicWorkflowPlanningSession`은 기존 plan output shape을 유지하되, raw `nodes`/`rejectedOptions` 배열을 decision policy에 직접 전달하지 않는다.
    - runtime-collaboration root read value object가 node count와 dynamic-agent 필요 여부를 답하고, workflow-declaration policy는 이 domain read source를 통해 decision을 선택한다.

77. Runtime tool projection instruction manifest가 tooling domain value object로 이동했다.
    - `RuntimeToolProjectionInstructionManifest`
    - `RuntimeToolProjectionManifest.instructions()`는 기존 instruction text output shape을 유지하되, skill/MCP/native tool section 조립, 빈 section 표현, required approval label 조립을 application projection 안에서 직접 수행하지 않는다.
    - tooling domain value object가 provider-neutral tool projection instruction material을 답하고, application boundary는 projection snapshot을 전달해 문자열만 사용한다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

78. Runtime filesystem mount inventory가 environment value projection을 소유한다.
    - `RuntimeFilesystemMountInventory.environmentValue()`
    - `RuntimeToolProjectionManifest.environmentFor(...)`는 기존 `COLLAB_RUNTIME_MOUNTS` environment output shape을 유지하되, mount inventory를 application projection에서 직접 `JSON.stringify(...)`하지 않는다.
    - tooling domain value object가 sandbox policy 부재를 빈 mount inventory로 정규화하고, runtime environment에 실을 mount material 문자열을 답한다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-filesystem-sandbox.test.ts runtime-tool-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

79. Runtime capability provisioning request material이 tooling domain value object로 이동했다.
    - `ToolCapabilityProvisioningRequest`
    - `RuntimeCapabilityLoadPlanner.toProvisioningInput(...)`는 기존 runtime capability load output shape을 유지하되, tool policy field copy, route workspace-edit approval hook requirement, handoff provisioning material 조립을 application helper에서 직접 수행하지 않는다.
    - tooling domain value object가 route requirement source와 runtime handoff source를 받아 `ToolCapabilityProvisioningInput`으로 정규화하고, agent refs를 defensive copy로 보존한다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

80. Runtime capability provisioning outcome이 capability manifest read를 직접 제공한다.
    - `ToolCapabilityProvisioningOutcome.capabilityManifest(...)`
    - `ContextAssemblyManifestProjector`의 capability access helper는 기존 manifest projection output shape을 유지하되, provisioning outcome에서 capability access를 바로 만들지 않고 capability manifest read object를 통해 selected, blocked, approval material을 읽는다.
    - tooling domain value object가 capability set snapshot과 handoff approval source를 조합한 manifest를 제공하고, application boundary는 그 manifest의 access만 사용한다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

81. Runtime confidence preparation policy가 assembly policy material projection을 소유한다.
    - `RuntimeConfidencePreparationPolicy.fromHandoff(...)`
    - `RuntimeConfidencePreparationPolicy.preparationPolicyMaterial()`
    - `ContextAssemblyPlanBuilder`는 기존 `ContextAssemblyPlan.policy` output shape을 유지하되, handoff confidence policy optional 분기와 `confidenceThreshold`/`spawnBudgetHint`/`lowConfidenceAction` field mapping을 application에서 직접 수행하지 않는다.
    - confidence domain value object가 handoff confidence policy source를 정규화하고 runtime preparation policy material을 제공한다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

82. Context assembly가 runtime execution aggregate read material을 사용한다.
    - `RuntimeExecutionPlan.agentClaim()`
    - `RuntimeExecutionPlan.orchestrationScope().executionSnapshot()`
    - `ContextAssemblyPlanBuilder`는 기존 `ContextAssemblyPlan.agentClaim`, `ContextAssemblyPlan.orchestrator`, `runtimeExecution` output shape을 유지하되, runtime execution snapshot field나 assembly input의 orchestration 배열을 application에서 직접 다시 projection하지 않는다.
    - runtime-session aggregate root가 agent claim과 orchestration material을 방어적으로 제공하고, context assembly는 해당 read material을 public assembly plan으로 투영한다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

83. Dynamic Workflow plan projector가 불필요한 handoff edge 입력을 받지 않도록 정리했다.
    - `DynamicWorkflowPlanProjection.project(...)`
    - `DynamicWorkflowPlanningSession`은 planned handoff edge를 `Collaboration` root에 연결한 뒤, projector에 같은 edge 배열을 다시 전달하지 않는다.
    - projector는 기존 plan output shape을 유지하되, handoff edges를 `collaboration.handoffLinks()` read value object에서만 투영한다.
    - `nodesFrom(...)` projector helper를 제거해 application session이 aggregate root read method를 직접 사용하고, projector는 public DTO projection에 집중한다.

84. Dynamic Workflow handoff planning 전이가 `Collaboration` aggregate root를 통해 이루어지도록 정리했다.
    - `CollaborationHandoffPlanning`
    - `Collaboration.planHandoffsWith(...)`
    - `DynamicWorkflowPlanningSession`은 기존 plan output shape을 유지하되, workflow nodes를 꺼내 edge policy를 실행하고 edge 배열을 다시 root에 연결하는 절차를 직접 수행하지 않는다.
    - handoff edge 생성 policy는 아직 `workflow-declaration` compatibility surface에 남겨 두고, edge 연결 전이와 target invariant는 runtime-collaboration root가 소유한다.

85. Dynamic Workflow primary expected output이 runtime execution aggregate read를 통해 전달되도록 정리했다.
    - `RuntimeExecutionPlan.outputRequirement().workflowExpectedOutput()`
    - `DynamicWorkflowPlanningSession`은 기존 plan output shape을 유지하되, assembly output contract를 `runtimeOutputContractOf(...)`로 직접 해석하지 않는다.
    - runtime-session aggregate가 runtime execution output requirement를 답하고, collaboration planning은 그 domain read 결과를 primary step expected output으로 사용한다.

86. Runtime Task Profile output 해석이 runtime execution aggregate read를 사용하도록 정리했다.
    - `RuntimeExecutionOutput.kindLabel()`
    - `RuntimeExecutionOutput.declaresContract()`
    - `createRuntimeTaskProfileDeriver()`는 기존 profile output shape을 유지하되, `assemblyPlan.outputContract`를 `runtimeOutputContractOf(...)`로 다시 해석하지 않는다.
    - runtime-session aggregate가 output kind와 contract declaration, verification requirement를 답하고, task profile derivation은 해당 domain read 결과를 runtime evidence로 사용한다.
    - mismatch 방지 테스트를 추가해 assembly-level output contract가 drift되어도 `runtimeExecution` aggregate snapshot이 task profile의 권위 source로 유지되는지 검증했다.

87. Output contract evidence 해석을 runtime-session domain value object로 모았다.
    - `RuntimeOutputEvidence`
    - `WorkspaceEditPlanningRule`과 `VerificationEvidenceRule`은 기존 role need output shape을 유지하되, `runtimeOutputContractOf(...)`를 application rule에서 직접 호출하지 않는다.
    - `HandoffPackagePlanBuilder`는 기존 handoff plan output shape을 유지하되, output kind/schema projection을 `RuntimeOutputEvidence` read method로 수행한다.
    - provider-facing `RuntimeDriverSession`의 `outputFromText(...)` 변환은 execution surface adapter 성격이므로 application boundary에 남겼다.
    - `RuntimeOutputEvidence` 테스트를 추가해 workspace edit planning need, verification evidence, output descriptor read가 재사용 가능한 domain value object로 제공되는지 검증했다.

88. Runtime Preparation capability manifest ref 판단을 material plan normalization으로 이동했다.
    - `RuntimePreparationCapabilityManifestRefInput`
    - `RuntimePreparationMaterialPlan`은 기존 material plan output shape을 유지하되, capability manifest material을 직접 받아 capability count에 따라 ref 생성 또는 생략을 결정한다.
    - `DefaultRuntimePreparationLifecyclePreparer`는 `capabilityManifest.manifestRef()`를 application에서 직접 호출하지 않고, capability manifest material을 material preparation에 전달한다.
    - runtime-preparation domain test를 추가해 capability manifest material이 material plan 안에서 optional ref로 정규화되는지 검증했다.

89. Dynamic workflow review escalation이 guardrail posture source를 사용하도록 정리했다.
    - `ReviewEscalationGuardrailSource`
    - `ReviewEscalationGuardrail`
    - `DynamicWorkflowReviewEscalationPolicy`는 기존 decision output shape을 유지하되, raw `hasBlockingGuardrail` boolean 대신 guardrail posture source를 받아 review escalation을 판단한다.
    - `DefaultRuntimeDynamicWorkflowPreparer`는 `GateGuardrailMaterial.blocksPreparation()`을 application에서 직접 꺼내지 않고, guardrail material을 review escalation policy에 전달한다.
    - workflow-declaration policy test를 추가해 guardrail posture behavior가 raw flag 없이 review escalation을 차단하는지 검증했다.

90. Runtime driver output conversion이 runtime execution output domain read를 사용하도록 정리했다.
    - `RuntimeExecutionOutput.outputFromText(...)`
    - `RuntimeDriverOutputProjector`는 provider-facing output conversion 역할을 application boundary에 유지하되, low-level `runtimeOutputContractOf(...)` helper를 직접 호출하지 않는다.
    - `RuntimeExecutionOutput.from(...)`은 provider/output DTO에서 `requiresVerification`이 생략된 contract도 runtime execution output contract로 정규화한다.
    - text summary, structured schema, approval flag가 정규화 과정에서 손실되지 않도록 output contract clone/normalization을 보강했다.
    - runtime execution output test를 추가해 external output contract snapshot이 runtime output projection으로 안전하게 사용되는지 검증했다.

91. Runtime Capability Projection의 provider-neutral material이 tooling domain으로 이동했다.
    - `CapabilityProjection`
    - `SkillProjection`
    - `McpProjection`
    - `NativeToolProjection`
    - `RuntimeToolProjectionManifest`는 기존 public projection, environment, instruction helper behavior를 유지하되, skill/MCP/native tool projection snapshot과 required approval 계산을 application에서 직접 수행하지 않는다.
    - `COLLAB_RUNTIME_*` environment, SDK/CLI instruction text, MCP command/transport projection은 application boundary에 남겼다.
    - tooling domain은 `ExecutionSurface`, `WorkflowAIToolPolicy`, `ChatRuntimeManifestSnapshot`, filesystem env, provider command registration을 import하지 않는다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts tool-capability-set.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

92. Runtime driver session event collection이 trace 도메인 VO로 이동했다.
    - `RuntimeDriverSessionEventCollection`
    - `DefaultRuntimeDriverResultCollector`는 기존 `AgentRuntimeDriverResult` output shape을 유지하되, 이벤트 배열 복제와 마지막 `output_created` 선택을 application collector에서 직접 수행하지 않는다.
    - trace domain value object가 provider-neutral runtime event 관찰 기록과 session output selection을 소유한다.
    - output이 생성되지 않은 경우 empty output fallback은 runtime driver output projector 책임으로 application boundary에 유지했다.
    - runtime driver event projection test를 추가해 마지막 output 우선, source mutation 격리, read mutation 격리를 검증했다.

93. Dynamic Workflow preparation ref 네이밍이 workflow-declaration 도메인 VO로 이동했다.
    - `DynamicWorkflowPreparationRefs`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 dynamic workflow plan/materialization id output shape을 유지하되, `${request.id}-dynwf`와 `${request.id}-dynwfmat` suffix를 application use-case에서 직접 조립하지 않는다.
    - workflow-declaration domain value object가 runtime preparation source id에서 plan id와 materialization id를 파생한다.
    - dynamic workflow materialization test를 추가해 source id trim, plan id, materialization id, empty source guard를 검증했다.

94. Context Package assembly budget normalization이 context-package 도메인 VO로 이동했다.
    - `ContextPackageBudget`
    - `ContextAssemblyPlanBuilder`는 기존 `ContextAssemblyPlan.budget` output shape을 유지하되, assembly input budget이 없을 때 `{ limits: {} }`를 application에서 직접 조립하지 않는다.
    - context-package root가 assembly budget material의 missing limits와 expected usage를 정규화하고 defensive copy를 제공한다.
    - context package test를 추가해 budget 생략 시 빈 limits로 정규화되고 snapshot mutation이 root 상태를 변경하지 않는지 검증했다.

95. Runtime Capability MCP projection instruction line이 tooling 도메인 VO로 이동했다.
    - `RuntimeMcpProjectionInstruction`
    - `RuntimeMcpProjectionItem.instructionLine()`은 기존 runtime tool projection instruction output shape을 유지하되, allowed tools length check와 approval descriptor fallback 문자열을 application projection item에서 직접 조합하지 않는다.
    - tooling domain value object가 MCP server name, projection status, allowed tool surface, approval descriptor material을 instruction line으로 표현한다.
    - tool capability test를 추가해 allowed tools, approval hash, missing approval hash fallback, source mutation 격리를 검증했다.

96. Runtime Session profile summary가 runtime-session 도메인 VO로 이동했다.
    - `RuntimeAgentProfileSummary`
    - `createChatRuntimeManifestSnapshot(...)`은 기존 `agentProfile` output shape을 유지하되, profile override count와 authenticated model count를 application manifest projector에서 직접 계산하지 않는다.
    - `summarizeAgentRuntimeProfile(...)`도 같은 runtime-session value object를 사용해 missing profile text, work area label, override count, authenticated model count를 표현한다.
    - chat runtime policy test를 추가해 authenticated model count, work area label, missing profile message, snapshot mutation 격리를 검증했다.

97. Runtime Capability skill/native projection instruction line이 tooling 도메인 VO로 이동했다.
    - `RuntimeSkillProjectionInstruction`
    - `RuntimeNativeToolProjectionInstruction`
    - `RuntimeSkillProjectionItem.instructionLine()`과 `RuntimeNativeToolProjectionItem.instructionLine()`은 기존 runtime tool projection instruction output shape을 유지하되, skill load mode/descriptor path segment와 native tool status line 조합을 application projection item에서 직접 수행하지 않는다.
    - tooling domain value object가 skill projection material과 native tool projection material을 instruction line으로 표현한다.
    - tool capability test를 추가해 skill line, native tool line, missing optional segment, source mutation 격리를 검증했다.

98. Runtime Preparation material plan clearance ref 파생이 runtime-preparation 도메인으로 이동했다.
    - `RuntimePreparationMaterialPlanInput.clearanceRef`는 명시 ref를 계속 받을 수 있으나 생략된 경우 `RuntimePreparationClearanceMaterialRef`를 통해 preparation id에서 파생한다.
    - `DefaultRuntimePreparationLifecyclePreparer`는 기존 runtime preparation output shape을 유지하되, `${preparationId}-clearance` ref 조립을 application lifecycle에서 직접 수행하지 않는다.
    - runtime-preparation material plan이 clearance ref naming rule을 소유하고, application은 gate clearance material을 material preparation에 전달하는 역할만 유지한다.
    - runtime preparation test를 추가해 missing clearance ref 정규화와 snapshot output shape을 검증했다.

99. Decision Gate material id 파생이 decision-gate 도메인 material preparation으로 이동했다.
    - `GateMaterialSource.id`는 명시 id를 계속 받을 수 있으나 생략된 경우 `runtimePreparationId`를 통해 `GateMaterialRef`가 gate id를 파생한다.
    - `DefaultRuntimeGatePreparer`는 기존 gate output shape을 유지하되, `${runtimePreparationId}-gate` ref 조립을 application lifecycle에서 직접 수행하지 않는다.
    - decision-gate material preparation이 gate material naming rule을 소유하고, application은 runtime preparation id와 gate evidence material을 전달하는 역할만 유지한다.
    - decision-gate test를 추가해 missing gate material id 정규화, decision preservation, missing id guard를 검증했다.

100. Runtime Preparation capability manifest material 파생이 material plan 정규화로 이동했다.
     - `RuntimePreparationMaterialPlanInput`은 기존 `capabilityManifestRef` 명시 입력을 유지하면서 `capabilityManifest` source material을 받을 수 있다.
     - capability source가 제공되면 material plan normalization이 preparation id와 capability count를 이용해 optional capability manifest ref를 파생한다.
     - `DefaultRuntimePreparationLifecyclePreparer`는 기존 runtime preparation output shape을 유지하되, `RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources(...)`를 application lifecycle에서 직접 호출하지 않는다.
     - runtime preparation test를 추가해 capability source material에서 manifest ref가 파생되고 capability가 없으면 ref가 생략되는지 검증했다.

101. Runtime driver provider-neutral event defensive copy가 trace 도메인 VO로 이동했다.
     - `RuntimeDriverEventRecord`
     - `runtime-driver-session.ts`는 기존 runtime driver event output shape을 유지하되, provider-neutral driver event 복제 방식을 application helper에서 직접 수행하지 않는다.
     - trace domain value object가 runtime driver event record의 source mutation/read mutation 격리를 소유한다.
     - provider output text conversion과 empty output fallback은 runtime driver output projector의 application boundary에 유지했다.
     - runtime driver event projection test를 추가해 runtime driver event record가 source mutation과 read mutation으로부터 격리되는지 검증했다.

102. Runtime assembly policy material이 runtime-session 도메인 VO로 이동했다.
     - `RuntimeAssemblyPolicy`
     - `ContextAssemblyPlanBuilder`는 기존 `ContextAssemblyPlan.policy` output shape을 유지하되, `toolPolicy`와 handoff confidence preparation material을 application에서 직접 spread해 조립하지 않는다.
     - runtime-session domain value object가 provider-neutral generic tool policy와 optional confidence policy source를 assembly policy snapshot으로 정규화하고 defensive copy를 제공한다.
     - `WorkflowAIToolPolicy` concrete 타입은 application boundary에 남기고, domain value object는 generic `toolPolicy`와 structural confidence policy source만 받는다.
     - 검증: `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

103. Runtime driver handoff reload event 선택이 trace 도메인 VO로 이동했다.
     - `RuntimeDriverHandoffEvents`
     - `DefaultRuntimeDriverInitialEventProjector`는 기존 initial runtime driver event output shape을 유지하되, handoff package 생성, loaded reload, deferred reload event 선택을 application projector에서 직접 수행하지 않는다.
     - trace domain value object가 handoff package snapshot과 deferred reload plan material을 provider-neutral runtime driver events로 표현한다.
     - Handoff aggregate의 transfer observation과 reload requirement 판단은 trace 도메인 event projection 안에서 사용하고, provider/SDK output conversion은 application boundary에 유지했다.
     - runtime driver event projection test를 추가해 handoff package reload event, deferred reload event, empty reload suppression, event material mutation 격리를 검증했다.

104. Runtime Confidence runtime manifest material 조립이 confidence 도메인 VO로 이동했다.
     - `RuntimeConfidenceRuntimeManifest`
     - `DefaultRuntimeConfidencePreparer`는 기존 `EvaluateExecutionConfidenceInput.runtimeManifest` output shape을 유지하되, provider/model/workspacePath와 loaded context count 조합을 application use-case에서 직접 수행하지 않는다.
     - confidence domain value object가 runtime manifest material과 loaded context inventory/count source를 confidence evaluation input snapshot으로 표현한다.
     - runtime confidence preparation test를 추가해 loaded context array, inventory-like source, source mutation 격리를 검증했다.

105. Runtime Material loaded context inventory가 nested material mutation 격리를 소유한다.
     - `RuntimeLoadedContextInventory`
     - `DefaultRuntimeInspectionPreparer`와 `DefaultRuntimeConfidencePreparer`는 기존 inspect/confidence input shape을 유지하되, loaded context item의 nested material 방어적 복사를 application use-case에서 책임지지 않는다.
     - context-package domain value object가 source mutation과 read mutation으로부터 loaded context material을 보호한다.
     - runtime context inspection test를 추가해 source nested mutation, read nested mutation, Date material mutation 격리를 검증했다.

106. Runtime Confidence preparation request가 agent material mutation 격리를 소유한다.
     - `RuntimeConfidencePreparationRequest`
     - `DefaultRuntimeConfidencePreparer`는 기존 confidence/dynamic workflow candidate input shape을 유지하되, agent candidate scope와 primary agent skill/MCP/hook material 방어적 복사를 application use-case에서 책임지지 않는다.
     - confidence domain value object가 source mutation과 read mutation으로부터 agent candidate material과 primary agent material을 보호한다.
     - runtime confidence preparation test를 추가해 source array mutation과 read-result array mutation 격리를 검증했다.

107. Runtime Preparation material ref 정규화가 snapshot source ref를 수용한다.
     - `RuntimePreparationMaterialPlan`
     - `RuntimePreparationMaterialRefInput`은 기존 string, snapshot, ref source를 유지하면서 `snapshot(): { id }` source를 추가로 정규화한다.
     - `DefaultRuntimePreparationLifecyclePreparer`는 기존 material plan output shape을 유지하되, `ConfigurationRef`와 `GateRef`를 raw string으로 직접 낮추지 않는다.
     - runtime preparation test를 추가해 snapshot source ref가 configuration/gate material ref로 정규화되는지 검증했다.

108. Decision Gate material preparation이 confidence/guardrail material source를 직접 정규화한다.


    - `GateMaterialPreparation`
    - `GateMaterialSource.confidence`는 기존 raw confidence source를 유지하면서 `snapshot()` source를 추가로 수용한다.
    - `GateMaterialSource.blockingGuardrail`은 기존 raw guardrail source를 유지하면서 `GateGuardrailMaterial`을 추가로 수용한다.
    - `DefaultRuntimeGatePreparer`는 기존 gate output shape을 유지하되, `ExecutionConfidenceGateMaterial.snapshot()`과 `GateGuardrailMaterial.snapshot()`을 application lifecycle에서 직접 호출하지 않는다.
    - decision-gate test를 추가해 domain material source가 gate create input으로 정규화되는지 검증했다.

101. Runtime Confidence preparation request가 selected agent scope material read를 소유한다.


    - `RuntimeConfidencePreparationRequest.agentScope()`
    - `DefaultRuntimeConfidencePreparer`는 기존 confidence evaluation input shape을 유지하되, task class inference와 work area id material을 위해 `input.request.agent?.scope`를 직접 읽지 않는다.
    - confidence domain value object가 selected agent scope의 source mutation과 read mutation 격리를 소유한다.
    - runtime confidence preparation test를 추가해 selected agent scope material read가 안전하게 복제되는지 검증했다.

102. Runtime Confidence runtime manifest가 evaluation manifest read를 제공한다.


    - `RuntimeConfidenceRuntimeManifest.evaluationManifest()`
    - `DefaultRuntimeConfidencePreparer`는 기존 `EvaluateExecutionConfidenceInput.runtimeManifest` shape을 유지하되, `RuntimeConfidenceRuntimeManifest.from(...).snapshot()`을 spread로 다시 DTO 조립하지 않는다.
    - confidence domain value object가 confidence evaluation boundary에 전달할 runtime manifest material read를 명시적으로 제공한다.
    - runtime confidence preparation test를 추가해 evaluation manifest read가 기존 snapshot shape과 호환되는지 검증했다.

103. Runtime filesystem sandbox path access 판단이 tooling 도메인 VO로 이동했다.


    - `SandboxPathAccess`
    - CLI/local AI context adapters는 기존 sandbox read block behavior를 유지하되, raw `decision === 'block'`, `reason`, `target` union field를 직접 해석하지 않는다.
    - tooling domain value object가 allowed/blocked, target, root, reason, labels read와 defensive copy를 제공한다.
    - runtime filesystem sandbox test를 추가해 allowed/block read behavior와 source/read mutation 격리를 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-filesystem-sandbox.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

104. Runtime Preparation capability manifest material source 정규화를 lifecycle application에서 제거했다.


    - `RuntimePreparationMaterialPlanInput.capabilityManifest`
    - `DefaultRuntimePreparationLifecyclePreparer`는 기존 runtime preparation material output shape을 유지하되, capability card count를 직접 `RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources(...)`로 변환하지 않는다.
    - runtime-preparation domain material planning이 preparation id와 capability source를 받아 optional capability manifest ref를 정규화한다.
    - runtime preparation test를 추가해 lifecycle이 capability manifest source를 material preparation에 위임하고, 결과 material ref가 기존과 동일하게 생성되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

105. Runtime driver output defensive copy가 runtime-session 도메인 VO로 이동했다.


    - `RuntimeAgentOutputRecord`
    - `DefaultRuntimeDriverResultCollector`는 기존 driver result output shape을 유지하되, output payload의 deep clone helper를 application session collector 안에 직접 보유하지 않는다.
    - runtime-session domain value object가 runtime agent output의 source mutation과 read mutation 격리를 소유한다.
    - agent runtime driver test를 추가해 structured output payload와 Date material이 source/read mutation으로부터 격리되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

106. Runtime knowledge evidence preparation read가 confidence 도메인 VO로 명명됐다.


    - `WorkflowKnowledgeEvidenceSet.preparationEvidence()`
    - `createPrepareRuntimeExecutionUseCase`는 기존 `RuntimeExecutionPreparation.runtimeKnowledgeEvidence` output shape을 유지하되, generic `evidence()` read를 직접 preparation output 조립에 사용하지 않는다.
    - confidence domain value object가 runtime preparation boundary에 전달할 knowledge evidence read와 mutation 격리를 소유한다.
    - runtime task profile test를 추가해 preparation evidence read가 source/read mutation으로부터 격리되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

107. Runtime Confidence task class 추론이 confidence preparation request read로 이동했다.


    - `RuntimeConfidencePreparationRequest.taskClass()`
    - `DefaultRuntimeConfidencePreparer`는 기존 confidence evaluation input shape을 유지하되, intent, selected agent scope, context refs를 application helper로 직접 조합하지 않는다.
    - confidence domain request value object가 `ExecutionTaskClassInference`를 사용해 evaluation task class를 제공한다.
    - runtime confidence preparation test를 추가해 workspace edit, design/doc scope, default inference가 기존 정책과 동일하게 유지되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

108. Runtime driver initial event collection defensive copy가 trace 도메인 VO로 이동했다.


    - `RuntimeDriverInitialEvents`
    - `DefaultRuntimeDriverInitialEventProjector`는 기존 initial driver event output shape과 순서를 유지하되, event collection defensive copy를 application projector에서 직접 수행하지 않는다.
    - trace domain value object가 initial provider-neutral event collection의 source mutation과 read mutation 격리를 소유한다.
    - runtime driver event projection test를 추가해 initial event collection이 source/read mutation으로부터 격리되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts agent-runtime-driver.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

109. Runtime loaded context material의 inspection/confidence boundary read가 context-package 도메인 VO로 명명됐다.


    - `RuntimeLoadedContextMaterial.inspectionLoadedItems()`
    - `RuntimeLoadedContextMaterial.confidenceInventory()`
    - `DefaultRuntimeInspectionPreparer`와 `DefaultRuntimeConfidencePreparer`는 기존 inspection/confidence input shape을 유지하되, generic `loadedItems()`와 `inventory()` read를 직접 boundary output으로 선택하지 않는다.
    - context-package domain value object가 inspection collaborator와 confidence collaborator에 전달할 loaded context material read와 mutation 격리를 소유한다.
    - runtime context inspection test를 확장해 inspection/confidence boundary read가 source/read mutation으로부터 격리되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-context-inspection.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

110. Dynamic Workflow preparation material의 planning/materialization boundary read가 workflow-declaration 도메인 VO로 명명됐다.


    - `DynamicWorkflowPreparationMaterial.planningCapabilityCards()`
    - `DynamicWorkflowPreparationMaterial.materializationCapabilityCards()`
    - `DynamicWorkflowPreparationMaterial.planningCandidates()`
    - `DynamicWorkflowPreparationMaterial.planningId()`
    - `DefaultRuntimeDynamicWorkflowPreparer`는 기존 dynamic workflow planner/materializer input shape을 유지하되, generic `capabilityCards()`, `candidates()`, `planId()` read를 직접 boundary output으로 선택하지 않는다.
    - workflow-declaration domain material이 planner/materializer boundary에 전달할 candidate/card/id read와 mutation 격리를 소유한다.
    - dynamic workflow materialization test를 확장해 planning/materialization read가 source/read mutation으로부터 격리되고 기존 id derivation을 유지하는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- dynamic-workflow-materialization.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

111. Runtime output task profile material 조립이 runtime-session 도메인 read로 이동했다.


    - `RuntimeOutputEvidence.taskProfileMaterial()`
    - `RuntimeExecutionOutput.taskProfileMaterial()`
    - `RuntimeTaskProfileDeriver`는 기존 task profile derivation input shape을 유지하되, output kind, contract presence, verification evidence를 application에서 직접 object로 조립하지 않는다.
    - runtime-session domain output read가 runtime task profile derivation에 전달할 output material을 제공한다.
    - runtime output contract test를 확장해 task profile material의 kind, contract, verification evidence가 기존 output evidence와 동일한지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-output-contract.test.ts runtime-execution-plan.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

112. Runtime Capability Projection의 runtime projection boundary read가 tooling 도메인 material로 명명됐다.


    - `RuntimeCapabilityProjectionMaterial`
    - `CapabilityProjection.runtimeMaterial()`
    - `RuntimeToolProjectionManifest`는 기존 public projection, environment, instruction helper behavior를 유지하되, capability projection snapshot을 application에서 직접 펼쳐 skill/MCP/native tool/required approval material로 선택하지 않는다.
    - tooling domain material이 runtime tool projection boundary에 전달할 plan id, agent id, skill, MCP, native tool, required approval read와 mutation 격리를 소유한다.
    - `COLLAB_RUNTIME_*` environment, SDK/CLI instruction text, MCP command/transport projection은 application boundary에 남겼다.
    - tool capability test를 확장해 runtime material read가 snapshot shape과 호환되고 source/read mutation으로부터 격리되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

113. Companion agent turn output mutation isolation이 runtime-session 도메인 read에 귀속됐다.


    - `CompanionAgentPreparedTurn.snapshot()`
    - `CompanionAgentTurnChatInput.messages`
    - `createPrepareCompanionAgentTurnUseCase(...)`는 기존 `CompanionAgentTurnPreparation` output shape을 유지하되, prepared turn snapshot의 nested chat message 복사를 application use-case에서 반복하지 않는다.
    - runtime-session domain prepared turn이 execution boundary와 호환되는 chat input snapshot을 제공하고, source/read mutation 격리를 소유한다.
    - companion agent turn preparation test가 prepared turn chat messages isolation을 검증한다.
    - 검증: `npm --prefix features/agent-runtime test -- companion-agent-turn-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

114. Runtime capability handoff selection이 tooling 도메인 material로 명명됐다.


    - `ToolCapabilityHandoffSelection`
    - `RuntimeSelectedCapabilities`는 기존 application compatibility surface를 유지하되, handoff package planning에 전달할 selected capability material을 직접 계산하지 않고 tooling domain material에 위임한다.
    - `ContextAssemblyPlanBuilder`는 기존 handoff plan input shape을 유지하되, capability load material에서 handoff selection을 직접 뽑지 않고 compatibility wrapper를 통해 domain material을 사용한다.
    - tooling domain test를 추가해 handoff selection material의 skill/MCP/hook/tool projection과 read mutation 격리를 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

115. Runtime Preparation context assembly trace summary가 trace 도메인 VO로 이동했다.


    - `RuntimePreparationContextAssemblySummary`
    - `RuntimePreparationTrace.contextAssembly(...)`는 기존 context assembly trace output shape을 유지하되, context load count, skill/MCP/hook count, handoff status, reload count를 직접 문자열로 조합하지 않는다.
    - trace domain value object가 context package material summary와 capability load counts를 받아 trace status와 summary text를 제공한다.
    - runtime preparation trace test를 추가해 context assembly summary status/text가 기존 trace summary와 동일한지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

116. Runtime driver empty output fallback이 runtime-session 도메인 record로 이동했다.


    - `RuntimeAgentOutputRecord.emptyText()`
    - `emptyRuntimeOutput()`은 기존 `AgentRuntimeOutput` output shape과 summary text를 유지하되, empty text output 객체를 application helper에서 직접 생성하지 않는다.
    - runtime-session domain output record가 no-output fallback material과 read mutation 격리를 소유한다.
    - runtime output contract test를 추가해 empty output record의 shape과 read mutation 격리를 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-output-contract.test.ts agent-runtime-driver.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

117. Runtime driver stream completion output text 판단이 trace 도메인 VO read로 명명됐다.


    - `RuntimeDriverStreamCompletion.outputText()`
    - `DefaultWorkflowAIEventRuntimeProjector`는 기존 stream event to runtime event output shape을 유지하되, completed event 여부와 text 존재 여부를 application에서 직접 조합하지 않는다.
    - trace domain value object가 completed stream event에서 runtime output으로 변환 가능한 text material을 답한다.
    - runtime driver event projection test를 확장해 completed/partial stream event의 output text read를 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts agent-runtime-driver.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

118. Mission workflow planner prompt material이 workflow-declaration 도메인 VO로 이동했다.


    - `WorkflowPlannerPrompt`
    - `createGenerateWorkflowPlanUseCase(...)`는 기존 structured generation input shape과 retry behavior를 유지하되, team agent, harness flow, harness settings, personal override, goal summary prompt text를 application use-case에서 직접 조립하지 않는다.
    - workflow-declaration domain value object가 workflow planning input을 prompt material로 표현하고 source mutation 격리를 소유한다.
    - mission workflow plan test를 추가해 prompt rendering, default material, source mutation isolation을 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- mission-workflow-plan.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

119. Runtime Capability Projection material 생성 진입점이 tooling 도메인 material로 정리됐다.


    - `RuntimeCapabilityProjectionMaterial.fromLoads(...)`
    - `RuntimeToolProjectionManifest`는 기존 public projection, environment, instruction helper behavior를 유지하되, capability projection aggregate를 application에서 직접 생성한 뒤 material로 변환하는 절차를 반복하지 않는다.
    - tooling domain material이 provider-neutral capability load를 runtime projection boundary material로 생성하는 진입점을 제공한다.
    - `COLLAB_RUNTIME_*` environment, SDK/CLI instruction text, MCP command/transport projection은 application boundary에 남겼다.
    - tool capability test를 확장해 direct material creation이 skill/MCP projection과 required approval 계산을 유지하는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

120. RuntimePreparation material plan 수락 흐름의 optional material attachment가 root 내부 협력 메서드로 정리됐다.


    - `RuntimePreparation.acceptMaterialPlan(...)`
    - `attachPlannedHandoffPackage(...)`
    - `attachPlannedCapabilityManifest(...)`
    - `RuntimePreparation`은 기존 material plan 수락 behavior를 유지하되, public 협력 메서드 안에서 handoff/capability optional ref 분기를 직접 펼치지 않는다.
    - aggregate root 내부에서 optional handoff package와 capability manifest attachment를 의도 메서드로 분리해 material plan 수락 흐름을 더 읽기 쉽게 만들었다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

121. Runtime driver session result 조립이 trace 도메인 read material로 이동했다.


    - `RuntimeDriverSessionResult`
    - `RuntimeDriverSessionEventCollection.sessionResult(...)`
    - `DefaultRuntimeDriverResultCollector`는 기존 `AgentRuntimeDriverResult` output shape을 유지하되, run id, surface, fallback output, collected event를 application에서 직접 object로 조립하지 않는다.
    - trace domain collection이 provider-neutral session result material과 output/event mutation isolation을 소유한다.
    - runtime driver event projection test를 확장해 session result material의 output, events, fallback source/read mutation 격리를 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts agent-runtime-driver.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

122. ContextPackage reload request 불변식이 aggregate 내부 의도 메서드로 정리됐다.


    - `ContextPackage.requestReload(...)`
    - `ensureReloadRequestIsNew(...)`
    - `nextReloadPlan(...)`
    - `hasReloadRequest(...)`
    - `ContextPackage`는 기존 reload request behavior를 유지하되, public mutating method 안에서 reload plan optional state와 request id 중복 검사를 직접 펼치지 않는다.
    - aggregate root 내부에서 duplicate reload request 불변식과 다음 reload plan 조립을 의도 메서드로 분리했다.
    - context package test를 확장해 duplicate reload request가 aggregate root에서 차단되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- context-package.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

123. ContextPackage finding 중복 불변식이 aggregate 내부 의도 메서드로 정리됐다.


    - `ContextPackage.recordFinding(...)`
    - `ensureFindingIsNew(...)`
    - `hasFinding(...)`
    - `ContextPackage`는 기존 finding record behavior를 유지하되, public mutating method를 받치는 중복 finding 판단을 inline collection 탐색으로 노출하지 않는다.
    - aggregate root 내부에서 duplicate finding 불변식을 의도 메서드로 분리했다.
    - context package test를 확장해 duplicate finding이 aggregate root에서 차단되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- context-package.test.ts chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

124. Runtime Collaboration workflow node material의 step-participant 연결이 의도 메서드로 정리됐다.


    - `CollaborationWorkflowNodes.from(...)`
    - `nodeForStep(...)`
    - `participantForStep(...)`
    - `CollaborationWorkflowNodes`는 기존 workflow node material output shape을 유지하되, step마다 participant를 찾고 unknown participant를 차단하는 협력을 inline mapping으로 노출하지 않는다.
    - runtime-collaboration domain read material이 step-participant 연결 불변식을 내부 의도 메서드로 소유한다.
    - runtime collaboration test를 확장해 unknown participant를 참조하는 step이 workflow node materialization에서 차단되는지 검증했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

125. Execution Configuration grant/approval read VO의 approval exposure 계산이 의도 메서드로 정리됐다.


    - `ConfigurationGrants.approvalRequiredCount()`
    - `ConfigurationApprovals.openApprovalCount()`
    - `approvalRequiredGrants(...)`
    - `openApprovals(...)`
    - `ConfigurationGrants`와 `ConfigurationApprovals`는 기존 snapshot/read behavior를 유지하되, approval required/open count 계산을 inline filter로 노출하지 않는다.
    - execution-configuration read value object 내부에서 grant approval exposure와 open approval exposure 판단을 의도 메서드로 분리했다.
    - 검증: `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

126. Execution Configuration boundary fit의 rejected grant 계산이 의도 메서드로 정리됐다.


    - `ConfigurationBoundaryFit.accepted()`
    - `ConfigurationBoundaryFit.rejectedGrantRefs()`
    - `rejectedGrantFits(...)`
    - `ConfigurationBoundaryFit`은 기존 snapshot/read behavior를 유지하되, rejected grant fit 계산을 accepted 판단과 rejected ref projection에서 각각 반복하지 않는다.
    - execution-configuration boundary fit value object 내부에서 rejected grant fit 판단을 의도 메서드로 분리했다.
    - 검증: `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

127. Decision Gate requirement/revision read VO의 exposure 계산이 의도 메서드로 정리됐다.


    - `GateRequirements.hasOpenBlockingRequirement()`
    - `GateRequirements.openBlockingCount()`
    - `GateRevisions.evidenceRefCount()`
    - `openBlockingRequirements(...)`
    - `evidenceBackedRevisions(...)`
    - `GateRequirements`와 `GateRevisions`는 기존 snapshot/read behavior를 유지하되, open blocking requirement와 evidence-backed revision 계산을 inline collection condition으로 반복하지 않는다.
    - decision-gate read value object 내부에서 blocking requirement exposure와 revision evidence exposure 판단을 의도 메서드로 분리했다.
    - 검증: `npm --prefix features/agent-runtime test -- decision-gate.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

128. Decision Gate progress reason projection이 기존 도메인 질문을 사용하도록 정리됐다.


    - `GateClearanceReview.from(...)`
    - `GatePosture.primaryReason()`
    - `primaryProgressReason(...)`
    - `GateClearanceReview`는 progress snapshot의 `reasons[0]`을 직접 읽지 않고 `GateProgress.primaryReason()`을 사용한다.
    - `GatePosture`는 기존 snapshot/read behavior를 유지하되, primary progress reason projection을 private 의도 메서드로 감쌌다.
    - 검증: `npm --prefix features/agent-runtime test -- decision-gate.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

129. Decision Gate progress policy의 open blocking requirement 판단 재료가 의도 메서드로 정리됐다.


    - `GateProgress.assess(...)`
    - `DefaultGateProgressPolicy.accept(...)`
    - `openBlockingRequirements(...)`
    - `decisionEffect(...)`
    - `GateProgress`와 `DefaultGateProgressPolicy`는 기존 progress decision behavior를 유지하되, requirement fulfillment projection과 decision effect projection을 inline map/filter 조합으로 직접 노출하지 않는다.
    - progress와 progress policy 내부에서 open blocking requirement 판단 재료를 도메인 타입명으로 표현했다.
    - 검증: `npm --prefix features/agent-runtime test -- decision-gate.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

130. Decision Gate material preparation의 signal/reason 조립 흐름이 역할별 private 협력으로 분리됐다.


    - `DefaultGateMaterialPreparation.signalsFrom(...)`
    - `DefaultGateMaterialPreparation.interruptionReason(...)`
    - `confidenceSignal(...)`
    - `includeBlockingGuardrailSignal(...)`
    - `includeMissingContextSignal(...)`
    - `guardrailInterruptionReason(...)`
    - `contextInterruptionReason(...)`
    - `stopInterruptionReason(...)`
    - gate material preparation은 기존 signal order와 decision summary precedence를 유지하되, confidence/guardrail/context signal 생성과 interruption reason 해석을 한 메서드 안에 절차적으로 펼치지 않는다.
    - mutating private helper는 `void`를 반환하고, read helper는 `Signal` 또는 reason string value를 반환한다.
    - 검증: `npm --prefix features/agent-runtime test -- decision-gate.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

131. Runtime Preparation issue/readiness/material presence 계산이 의도 메서드로 정리됐다.


    - `RuntimePreparationIssues.hasBlockingIssue()`
    - `RuntimePreparationIssues.blockingIssueCount()`
    - `RuntimePreparationIssues.primaryBlockingSummary()`
    - `RuntimePackageReadiness.assess(...)`
    - `PreparationMaterialPresence.fromSnapshot(...)`
    - `blockingIssues(...)`
    - `primaryBlockingIssue(...)`
    - `hasRequiredConfiguration(...)`
    - `presentSlots(...)`
    - `missingRequiredSlots(...)`
    - runtime-preparation read value object와 readiness 판단은 기존 snapshot/read behavior를 유지하되, blocking issue filtering, required configuration check, material slot projection을 inline collection condition으로 반복하지 않는다.
    - `prepare-runtime-execution-use-case.ts`의 `reviewEscalation.shouldPlanReview()`는 여전히 모델 변경 후보로 남겨두고 이번 slice에서 다루지 않았다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

132. Runtime Driver trace projection의 source event 변환이 타입별 역할 메서드로 분리됐다.


    - `RuntimeDriverToolCallProfile.from(...)`
    - `RuntimeDriverEventProjection.fromStreamEvent(...)`
    - `toolEventProfile(...)`
    - `terminalEventProfile(...)`
    - `webEventProfile(...)`
    - `fileEventProfile(...)`
    - `terminalStatus(...)`
    - `webStatus(...)`
    - `fileToolName(...)`
    - `modelStartedEvent(...)`
    - `reasoningDeltaEvent(...)`
    - `textDeltaEvent(...)`
    - `outputCreatedEvent(...)`
    - trace domain은 provider-neutral event output shape을 유지하되, source event type별 tool name/status projection과 stream event projection을 한 메서드 안에 절차적으로 펼치지 않는다.
    - `runtime-driver-session.ts` 자체는 provider execution boundary에 남겨두고, domain trace read/projection 내부에서만 정리했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

133. Runtime Tool Projection manifest의 MCP lookup 흐름이 의도 메서드로 정리됐다.


    - `RuntimeToolProjectionManifest.mcpFor(...)`
    - `findMcpProjection(...)`
    - `mcpProjectionItems(...)`
    - runtime tool projection은 기존 public helper와 snapshot shape을 유지하되, MCP projection item 생성과 server lookup을 한 메서드 안에 `map/find`로 직접 펼치지 않는다.
    - 이 slice는 파일 이동이나 public export 변경 없이 application boundary 내부 read object의 협력만 정리했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

134. Runtime Policy Hook dispatch의 event별 실행 흐름이 역할 메서드로 분리됐다.


    - `dispatchRuntimePolicyHooks(...)`
    - `builtinRuntimePolicyHookRefs(...)`
    - `builtinRuntimePolicyHooksFor(...)`
    - `dispatchBeforeSubagentStart(...)`
    - `dispatchBeforeToolUse(...)`
    - `dispatchAfterToolResult(...)`
    - `hookResultFromToolGuard(...)`
    - `hookResultFromToolResultGuard(...)`
    - `blockedToolUseResult(...)`
    - runtime policy hook dispatch는 기존 hook result/summary/blocked result output shape을 유지하되, event별 permission/guard/result 조립을 하나의 dispatch 함수 안에 절차적으로 펼치지 않는다.
    - hook 실행 surface 자체는 application boundary에 남기고, 도메인 정책인 `PolicyHookDispatch`, `ToolGuardDecisionPosture`, `HandoffPackageStartReadiness` 결과를 조합하는 역할만 분리했다.
    - 검증: `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

135. Agent Definition instruction inheritance plan의 update candidate 선정이 의도 메서드로 정리됐다.


    - `DefinitionInstructionInheritancePlan.forBaseDefinition(...)`
    - `updatedPersonalDefinitionsFor(...)`
    - `updatedPersonalDefinitionFor(...)`
    - agent-definition 도메인은 기존 inheritance resolution behavior를 유지하되, personal definition을 updated candidate로 변환하고 undefined를 제거하는 `map/filter` 조합을 public factory method에 직접 노출하지 않는다.
    - 개인 agent instruction 상속 업데이트 대상 선정이 plan 내부 역할 메서드로 분리됐다.
    - 검증: `npm --prefix features/agent-runtime test -- agent-definition.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

136. Agent Trace event log summary 계산이 의도 메서드로 정리됐다.


    - `AgentTraceEventLog.agentIds()`
    - `AgentTraceEventLog.toolCallCount()`
    - `AgentTraceEventLog.handoffCount()`
    - `eventsWithAgentRefs(...)`
    - `toolCallEvents(...)`
    - `handoffEvents(...)`
    - trace 도메인은 기존 observation/snapshot behavior를 유지하되, agent ref extraction 대상 event와 event kind count 계산을 public read method 안에 직접 펼치지 않는다.
    - `AgentTrace` aggregate root의 event recording/streaming lifecycle은 그대로 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- agent-trace.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

137. Harness Metric Catalog의 enabled selection/update lookup이 의도 메서드로 정리됐다.


    - `HarnessMetricCatalog.enabledMetricSelection()`
    - `HarnessMetricCatalog.updateFor(...)`
    - `enabledConfigs(...)`
    - `matchingUpdate(...)`
    - preset 도메인은 기존 metric configuration update와 enabled metric read behavior를 유지하되, enabled config filtering과 update matching을 catalog public method 안에 직접 노출하지 않는다.
    - `HarnessMetricSelection`과 `HarnessSignalCollectionScope`의 snapshot/read behavior는 그대로 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- harness-metric-catalog.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

138. Runtime Collaboration read VO의 agent/dynamic step 계산이 의도 메서드로 정리됐다.


    - `CollaborationAgentUsage.from(...)`
    - `CollaborationWorkflowNodes.requiresDynamicAgents()`
    - `Collaboration.ensureHasAssignedStep()`
    - `agentIdsFrom(...)`
    - `dynamicNodes(...)`
    - `hasAssignedSteps(...)`
    - runtime-collaboration 도메인은 기존 participant/step assignment invariants와 workflow node snapshot behavior를 유지하되, agent id extraction, dynamic node detection, assigned step existence 판단을 public/read method 안에 직접 펼치지 않는다.
    - aggregate root가 participant/step/link/checkpoint lifecycle을 소유하는 구조는 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

139. Quality Profile의 observation/signal/proposal selection이 의도 메서드로 정리됐다.


    - `QualityProfileObservationHistory.completedCount()`
    - `QualityProfileObservationHistory.errorCount()`
    - `QualityProfileSignalReview.failingMetricIds()`
    - `QualityProfileProposalInventory.pendingProposalIds()`
    - `QualityProfileProposalChanges.between(...)`
    - `SettleableImprovementProposals.from(...)`
    - `QualityProfileAssessment.from(...)`
    - `QualityProfile.assess(...)`
    - `observationsWithOutcome(...)`
    - `signalsWithStatus(...)`
    - `proposalsWithStatus(...)`
    - `createdProposalSnapshots(...)`
    - `settleableProposalSnapshots(...)`
    - `blockingMetricIds(...)`
    - `pendingProposalIds(...)`
    - `enabledWorkflowMetrics(...)`
    - quality 도메인은 기존 observation history, signal review, proposal inventory, assessment snapshot shape을 유지하되, outcome/status/proposal settlement selection을 public read method와 aggregate transition 안에 직접 펼치지 않는다.
    - `computeRawValue(...)` 안의 metric별 계산식은 단순 helper extraction이 아니라 quality metric policy 모델링과 관련되므로 이번 slice에서는 변경하지 않고 모델 변경 후보로 유지한다.
    - 검증: `npm --prefix features/agent-runtime test -- quality-profile.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

140. Harness Dashboard와 Auto Apply selection의 urgent/applied selection이 root 행위와 의도 메서드로 정리됐다.


    - `HarnessDashboard.raiseUrgentSignal(...)`
    - `HarnessDashboard.resolveUrgentSignal(...)`
    - `HarnessDashboard.urgentSignalsExcept(...)`
    - `urgentSignalRaised(...)`
    - `urgentSignalResolved(...)`
    - `AutoApplyImprovementSelection.selection()`
    - `appliedImprovementsOn(...)`
    - `lastAppliedAtFrom(...)`
    - quality dashboard 도메인은 urgent signal replacement/removal을 wrapper 함수의 raw filter로 처리하지 않고 aggregate root 행위로 표현한다.
    - auto-apply selection은 오늘 적용된 improvement 조회와 마지막 적용 시각 선택을 selection workflow 안에 직접 펼치지 않는다.
    - 기존 dashboard snapshot, urgent signal wrapper function, auto-apply selection output shape은 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts auto-apply-improvement-selection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

141. Quality Heatmap의 module signal grouping과 focus 계산이 domain helper로 정리됐다.


    - `computeHeatmap(...)`
    - `signalsForModule(...)`
    - `gateBucketsFor(...)`
    - `emptyGateBuckets(...)`
    - `countSignalIntoBucket(...)`
    - `trendFor(...)`
    - `hottestModuleFrom(...)`
    - `criticalSignalsFrom(...)`
    - quality heatmap은 기존 pure domain calculation contract를 유지하되, module별 signal filtering, gate bucket count, trend/focus/critical selection을 한 함수 안에 절차적으로 펼치지 않는다.
    - `QualityHeatmap` public type shape은 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

142. Improvement Policy의 safety/cooling 판단이 정책 의도 메서드로 정리됐다.


    - `autoApplyEligibility(...)`
    - `isSafetyGateProposal(...)`
    - `isSafetyMetricId(...)`
    - `isCoolingPeriodActive(...)`
    - `hoursSince(...)`
    - improvement policy는 기존 `AutoApplyEligibility` decision object와 public wrapper를 유지하되, safety metric matching과 cooling period 계산을 eligibility function 안에 직접 펼치지 않는다.
    - 검증: `npm --prefix features/agent-runtime test -- auto-apply-improvement-selection.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

143. Dynamic Workflow planning policy의 review/choice 조건이 의도 메서드로 정리됐다.


    - `DynamicWorkflowReviewEscalationPolicy.decisionFor(...)`
    - `requestsReviewAgent(...)`
    - `DynamicWorkflowDecisionPolicy.choiceForCollaboration(...)`
    - `hasNoWorkflowNodes(...)`
    - `requiresRegisteredAgentWorkflow(...)`
    - `DynamicWorkflowEdgePolicy.edgesFor(...)`
    - `primaryNodeId(...)`
    - workflow-declaration 도메인은 기존 review escalation, planning choice, edge generation decision snapshot을 유지하되, low-confidence action 비교, workflow node count 비교, primary node 선택을 public policy method 안에 직접 펼치지 않는다.
    - `reviewEscalation.shouldPlanReview()`를 runtime readiness와 dynamic workflow preparation lifecycle로 옮기는 작업은 실행 모델 관계가 바뀔 수 있으므로 이번 slice에서는 변경하지 않고 모델 변경 후보로 유지한다.
    - 검증: `npm --prefix features/agent-runtime test -- dynamic-workflow-planning-policy.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

144. Dynamic Workflow execution preparation의 companion handoff 선택이 의도 메서드로 정리됐다.


    - `DynamicWorkflowExecutionPreparationPlan.companionNodesFor(...)`
    - `isCompanionNode(...)`
    - `incomingEdgesFor(...)`
    - `contextStrategyFor(...)`
    - workflow-declaration 도메인은 기존 prepared execution, companion run plan, handoff package snapshot shape을 유지하되, primary node 제외, incoming edge filtering, handoff strategy fallback을 companion run preparation method 안에 직접 펼치지 않는다.
    - 검증: `npm --prefix features/agent-runtime test -- dynamic-workflow-execution-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

145. Runtime Collaboration capability coverage의 candidate scoring과 missing capability 계산이 의도 메서드로 정리됐다.


    - `DefaultCollaborationCapabilityMatcher.match(...)`
    - `availableAgents(...)`
    - `agentScoresFor(...)`
    - `bestScore(...)`
    - `missingCapabilities(...)`
    - `requiredCapabilitiesFor(...)`
    - runtime-collaboration 도메인은 기존 `AgentCapabilityCoverageReport` shape과 score 계산식을 유지하되, used agent 제외, score sorting, best candidate 선택, missing capability 산출을 matcher public method 안에 직접 펼치지 않는다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

146. Agent Definition compatibility wrapper의 collection removal이 의도 helper로 정리됐다.


    - `agentScopeNarrowed(...)`
    - `skillRemovedFromAgent(...)`
    - `mcpDisconnected(...)`
    - `withoutValue(...)`
    - agent-definition 도메인은 기존 compatibility wrapper contract를 유지하되, scope/skill/MCP 제거의 raw filter 조건식을 wrapper 함수 안에 반복해서 펼치지 않는다.
    - 이 slice는 public wrapper를 제거하지 않는다. wrapper 제거 또는 aggregate root transition으로의 전환은 external compatibility 영향을 검토한 뒤 별도 모델 변경으로 다룬다.
    - 검증: `npm --prefix features/agent-runtime test -- agent-definition.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

147. Runtime Agent Tool Policy의 profile/default resolution과 instruction rendering 조건이 policy question으로 정리됐다.


    - `RuntimeAgentToolPolicyResolution.from(...)`
    - `profileDefaultsFor(...)`
    - `shouldKeepGuidedBrowserFetchEnabled(...)`
    - `RuntimeAgentToolPolicyInstruction.text()`
    - `allowsWebSearch(...)`
    - `allowsBrowserFetch(...)`
    - `readsWorkspaceFiles(...)`
    - `readsApprovedRoots(...)`
    - `allowsReadOnlyShellInspection(...)`
    - `allowsShellCommands(...)`
    - `proposesWorkspaceEdits(...)`
    - `allowsWorkspaceEdits(...)`
    - `allowsProviderNativeTools(...)`
    - tooling 도메인은 기존 resolved policy shape과 instruction text를 유지하되, profile default lookup, guided browser fetch normalization, permission-specific description 조건을 public rendering method 안에 직접 펼치지 않는다.
    - provider native tool 실제 adapter projection은 domain policy가 아니라 application/adapter boundary에 남긴다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`, `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

148. Tool Capability Provisioning의 native tool/hook load 조건이 policy question으로 정리됐다.


    - `ToolCapabilityRuntimePolicyHookRequirement.from(...)`
    - `toolPolicyUsesNetworkContext(...)`
    - `allowsWebSearch(...)`
    - `allowsBrowserFetch(...)`
    - `exposesWorkspaceEditTool(...)`
    - `workspaceEditToolStatus(...)`
    - `isScriptAssistantHook(...)`
    - `assistantHookLoadMode(...)`
    - tooling 도메인은 기존 provisioning plan shape과 selected capability behavior를 유지하되, web/browser/workspace edit tool load 조건과 assistant hook script handling 조건을 provisioning method 안에 직접 펼치지 않는다.
    - 실제 tool 실행, MCP 연결, hook dispatch는 domain provisioning이 아니라 application/adapter boundary에 남긴다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

149. Runtime Filesystem Sandbox resolver의 workspace write/native tool/mount 구성 조건이 의도 메서드로 정리됐다.


    - `RuntimeFilesystemSandboxPolicyResolver.resolve(...)`
    - `allowsWorkspaceWrite(...)`
    - `workspaceMountAccess(...)`
    - `providerNativeToolsMode(...)`
    - `runtimeMounts(...)`
    - `uniqueMounts(...)`
    - tooling 도메인은 기존 sandbox policy shape, mount materialization, read/write decision behavior를 유지하되, workspace write 가능 여부, provider native tool mode, mount 중복 제거를 resolver public method 안에 직접 펼치지 않는다.
    - filesystem path normalization, blocked pattern matching, executable allowlist는 기술 정책 성격이 강하므로 이번 slice에서는 모델 변경 없이 기존 위치를 유지한다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-filesystem-sandbox.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

150. Tool Recommendation의 URL evidence selection과 policy allowance가 tooling policy question으로 정리됐다.


    - `ToolRecommendationRequestText.publicUrlTargets(...)`
    - `publicUrlMatches(...)`
    - `ToolRecommendationPolicyAllowance.from(...)`
    - `allowsWebRecommendation(...)`
    - `allowsBrowserRecommendation(...)`
    - `ToolCapabilityRecommendationSet.select(...)`
    - `canSelectEvidence(...)`
    - `hasSelectableTarget(...)`
    - tooling 도메인은 기존 recommendation evidence, selection snapshot, allowed capability behavior를 유지하되, URL 추출/검증, policy별 추천 capability 허용, confidence/target 기반 evidence selection 조건을 public method 안에 직접 펼치지 않는다.
    - 실제 tool invocation은 여전히 application/adapter boundary에 남기고, domain은 provider-neutral recommendation material만 다룬다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

151. Tool Guard Policy의 result modification 판단이 의도 메서드로 정리됐다.


    - `DefaultToolGuardPolicy.validateResult(...)`
    - `promptInjectionMarkerIn(...)`
    - `exceedsResultContentLimit(...)`
    - `promptInjectionModifiedResult(...)`
    - `sizeCappedResult(...)`
    - `partialStatusFor(...)`
    - tooling 도메인은 기존 tool result guard decision shape과 prompt-injection/size-cap behavior를 유지하되, marker detection과 result modification payload 생성을 validation method 안에 직접 펼치지 않는다.
    - URL input validation의 protocol/private host 정책은 이미 private policy question으로 분리되어 있어 이번 slice에서는 유지했다.
    - 검증: `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

152. Runtime Material의 context package reload/support 판단이 의도 메서드로 정리됐다.


    - `ContextPackageFindings.supportBlockingFindingIds(...)`
    - `blocksContextSupport(...)`
    - `ContextPackage.ensureReloadTargetIsKnown(...)`
    - `reloadRequestTargetsKnownMaterial(...)`
    - `reloadRequestTargetsContinuation(...)`
    - `hasContinuationLink(...)`
    - `RuntimeContextPayloadCoverage.inspect(...)`
    - `includesWorkspaceDirectory(...)`
    - Runtime Material/Context Package 도메인은 기존 support-blocking finding, reload target validation, workspace edit target directory inspection behavior를 유지하되, finding kind 조합과 reload target/loaded context coverage 조건을 public/root method 안에 직접 펼치지 않는다.
    - public context package snapshot, inspection report, sufficiency review output shape은 변경하지 않았다.
    - 검증: `npm --prefix features/agent-runtime test -- context-package.test.ts runtime-context-inspection.test.ts context-sufficiency-review.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

153. Runtime Preparation의 issue/readiness 판단이 의도 메서드로 정리됐다.


    - `RuntimePreparationIssues.hasBlockingIssue(...)`
    - `hasBlockingIssues(...)`
    - `blocksPreparation(...)`
    - `RuntimePackageReadiness.assess(...)`
    - `hasBlockingIssues(...)`
    - `missesRequiredConfiguration(...)`
    - Runtime Preparation 도메인은 기존 blocking issue, primary blocking summary, runtime package readiness behavior를 유지하되, issue 배열 길이와 configuration presence 조건을 readiness/review method 안에 직접 펼치지 않는다.
    - public runtime preparation snapshot, review snapshot, readiness snapshot shape은 변경하지 않았다.
    - 검증: `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`, `npm --prefix features/agent-runtime run typecheck`, `npm --prefix features/agent-runtime test`.

### 다음 실행 후보

다음 작은 slice는 application 계층에 남아 있는 raw status, boolean, string 조합 중 public output shape을 바꾸지 않고 domain value object로 옮길 수 있는 항목을 우선한다.
단, 공개 output shape을 유지해야 하므로 다음 순서로만 진행한다.

1. `prepare-runtime-execution-use-case.ts`와 `runtime-preparation-lifecycle.ts`에서 confidence, readiness, material attachment 판단이 아직 application에 남아 있는지 확인한다.
2. 해당 판단이 이미 `RuntimePreparation`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` 계열 VO로 표현 가능한지 확인한다.
3. `runtime-driver-session.ts`에서 trace 도메인으로 이동한 event collection 외에 provider execution boundary로 남아야 하는 projection과 domain read로 이동 가능한 판단을 구분한다.
4. 표현 불가능하고 새 lifecycle 개념이 필요하면 코드를 멈추고 모델 변경 제안을 먼저 작성한다.
5. focused test를 추가한 뒤 `agent-runtime` typecheck와 test를 실행한다.

현재 확인된 후보 중 `prepare-runtime-execution-use-case.ts`의 `reviewEscalation.shouldPlanReview()` 전환은 단순 raw boolean 이동이 아니라 dynamic workflow planner/materializer 호출 여부를 결정하는 실행 모델 판단이다.
이 항목은 기존 기능을 보존하면서 바꾸려면 review escalation, dynamic workflow preparation, runtime readiness 사이의 모델 관계를 먼저 재검토해야 하므로, 바로 구현하지 않고 모델 변경 후보로 분류한다.

다음 slice에서 특히 확인할 질문:

- readiness, interruption, material attachment, issue reporting 중 application helper가 raw status를 직접 조합하는가?
- root read method가 이미 존재하는데 application이 snapshot field를 다시 계산하는가?
- 여러 aggregate의 snapshot을 조합하는 판단이라면 aggregate root method가 아니라 domain service 또는 value object가 더 적절한가?
- runtime hook dispatch와 provider execution 자체는 application/adapters에 남기되, gate-facing 판단만 domain으로 이동할 수 있는가?
- provider, SDK, CLI, filesystem, storage 타입이 domain으로 새어 들어갈 위험이 있는가?

## 현 시점 리팩토링 계획

이 절은 `domain-collaboration-refactor` skill을 기준으로 다음 구현 pass를 시작하기 위한 작업 계획이다.
목표는 기능 추가가 아니라 현재 기능과 public contract를 유지하면서 application 계층의 절차적 판단을 reusable domain collaboration으로 옮기는 것이다.

## 현재 작업용 상세 계획

이 절은 `features/agent-runtime` 리팩토링을 실제 코드 변경으로 이어가기 위한 현재 작업 기준이다.
이전 절들이 장기 운영 원칙을 제공한다면, 이 절은 다음 구현 pass에서 무엇을 읽고, 무엇을 분류하고, 어떤 순서로 변경할지 정의한다.

### 기준 문서

작업자는 다음 문서를 먼저 확인한다.

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

이 계획은 위 문서의 원칙을 구현 작업으로 옮기기 위한 것이다.
따라서 현재 source file 이름을 미래 구조로 그대로 옮기는 것이 아니라, 외부 use case를 만족하는 협력 단위가 어디에 있어야 하는지를 먼저 판단한다.

### 보존해야 하는 기능

리팩토링 중 다음 기능은 유지되어야 한다.

- runtime execution package preparation
- context package loading and sufficiency review
- handoff continuation and evidence gate
- skill, MCP, hook, tool, sandbox capability projection
- dynamic workflow planning and companion/sub-agent materialization
- confidence, consensus, gate, review, revision 판단
- provider-neutral runtime driver session preparation
- trace, observation, quality, improvement proposal lifecycle
- existing inbound/read-model/composition public contract

새 기능 추가가 목표가 아니므로, public output shape을 변경해야 한다면 구현을 멈추고 모델 변경 제안을 먼저 작성한다.

### 현재 코드에서 먼저 분류할 영역

다음 application 파일들은 절차적 판단이 남아 있을 가능성이 높다.
하지만 모두 domain으로 이동해야 하는 것은 아니다.
각 파일의 로직을 먼저 아래 분류 중 하나로 판정한다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/chat-runtime-context.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
```

분류 기준:

| 분류                           | 남겨야 하는 위치                          | 판단 기준                                                                       |
| ------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------- |
| aggregate lifecycle transition | domain aggregate root                     | 상태 전이, 불변식, entity 협력                                                  |
| reusable read decision         | domain value object 또는 root read method | 여러 곳에서 재사용되는 readiness, sufficiency, compatibility, exposure 판단     |
| policy judgment                | domain policy                             | threshold, preset, option, workspace/team 설정에 따라 달라질 수 있는 판단       |
| cross-aggregate coordination   | domain service                            | 여러 aggregate snapshot/ref/value object를 조합해야 하는 판단                   |
| assembler/projector            | application                               | 외부 input을 domain input으로 조립하거나 domain output을 public output으로 변환 |
| provider projection            | application/adapters                      | SDK, CLI, MCP, filesystem, storage, env, driver event 표현                      |

### 1차 구현 순서

#### 1. Baseline 고정

작업 시작 전 다음을 실행한다.

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

실패가 있다면 리팩토링 실패와 분리해서 기록한다.

#### 2. Application helper classification 갱신

먼저 application helper를 변경하지 않고 읽는다.
각 helper가 domain judgment인지, adapter/application assembly인지, projection인지 분류한다.

우선 확인할 질문:

- output contract, route, inspection, runtime task profile을 직접 읽어서 business decision을 다시 만들고 있는가?
- aggregate root가 이미 제공하는 read VO가 있는데 application이 snapshot field를 재조합하고 있는가?
- 반복되는 boolean/string/status 판단이 domain-named value object로 표현될 수 있는가?
- provider, SDK, CLI, MCP, filesystem, storage 타입이 domain으로 들어갈 위험이 있는가?

이 단계에서 코드 변경은 하지 않는다.
변경 후보와 stop condition만 기록한다.

#### 3. Dynamic Workflow Planning slice

목표:

- `DynamicWorkflowPlanningSession`이 workflow nodes, rejected options, handoff links, primary expected output을 application에서 직접 재해석하지 않도록 한다.
- `Collaboration` root가 협력 invariant를 더 많이 표현하도록 한다.
- `DynamicWorkflowPlanProjector`는 domain read VO를 public `DynamicWorkflowPlan`으로 변환하는 역할에 집중한다.

점검할 협력:

- collaboration participant/node 구성
- rejected option 기록
- planned handoff link 연결
- single-agent vs multi-agent decision input
- primary expected output propagation

구현 가능 조건:

- public `DynamicWorkflowPlan` shape을 유지할 수 있다.
- `Collaboration` root 또는 workflow-declaration policy에 이미 적절한 개념이 있다.
- focused test로 collaboration invariant를 검증할 수 있다.

멈춰야 하는 조건:

- `Collaboration`이 `RuntimeExecutionPlan` 내부 entity를 직접 소유해야 한다.
- dynamic workflow public plan contract 변경이 필요하다.
- factory가 aggregate root가 아닌 decision/result를 반환해야 한다.

#### 4. Dynamic Workflow Evidence slice

목표:

- role need 판단에서 순수 business judgment와 application evidence assembly를 분리한다.
- route/output/inspection adaptation은 application에 남긴다.
- risk, verification, context scout, domain specialist, design review 필요 판단은 domain policy 또는 domain value object로 표현한다.

점검할 협력:

- route requirement가 workspace edit plan을 요구하는지
- output contract가 verification evidence를 요구하는지
- context inspection이 recovery를 요구하는지
- confidence report가 risk/review/specialist need를 발생시키는지
- knowledge evidence가 registered agent coverage를 충분히 제공하는지

구현 가능 조건:

- application rule이 policy input 조립 역할로 축소될 수 있다.
- policy result가 `DynamicWorkflowRoleNeedPortfolio` 또는 domain decision VO로 표현될 수 있다.
- 기존 role need 배열 output shape을 유지할 수 있다.

멈춰야 하는 조건:

- evidence compiler가 chat-gateway 또는 conversation domain type을 직접 알아야 한다.
- policy가 runtime state mutation을 해야만 판단할 수 있다.
- route/output adapter 개념을 domain에 넣어야만 구현 가능하다.

#### 5. Runtime Material slice

목표:

- context load, context recovery, handoff continuation, evidence reload 판단을 `ContextPackage`와 `HandoffPackage` 협력으로 정리한다.
- application planner는 domain result를 public load item으로 projection한다.

점검할 협력:

- workspace root requirement
- context refs reuse
- continuation state material
- missing/reload/revision need
- context sufficiency and handoff evidence relationship

구현 가능 조건:

- load planning이 domain VO를 통해 표현 가능하다.
- existing `ContextLoadPlanItem` output shape을 유지할 수 있다.
- handoff/context 관계는 ref, snapshot, transfer observation, revision request VO로 표현된다.

멈춰야 하는 조건:

- `ContextPackage`가 `HandoffPackage` 내부 entity를 직접 변경해야 한다.
- context session persistence shape 변경이 필요하다.
- application input contract 변경이 필요하다.

#### 6. Runtime Capability and Configuration slice

목표:

- tool, skill, MCP, hook, sandbox, output contract, approval requirement를 provider-neutral `Configuration` 협력으로 정리한다.
- SDK/CLI native projection은 application/adapters에 남긴다.

점검할 협력:

- capability manifest compatibility
- MCP descriptor pin and approval policy
- tool exposure and approval exposure
- sandbox boundary and runtime mount
- output contract compatibility

구현 가능 조건:

- domain은 provider-neutral capability language만 사용한다.
- SDK/CLI/MCP/env/native tool registration은 adapter projection으로 유지된다.
- capability coverage 판단은 policy 또는 value object로 테스트할 수 있다.

멈춰야 하는 조건:

- domain object가 OpenAI, Strands, CLI, filesystem 타입을 알아야 한다.
- runtime driver option 변경 없이는 public behavior를 유지할 수 없다.

#### 7. Runtime Preparation slice

목표:

- `prepare-runtime-execution-use-case.ts`와 `runtime-preparation-lifecycle.ts`에서 material attachment, blocker, readiness, interruption 판단을 root collaboration으로 옮긴다.
- use-case는 load, delegate, project에 집중한다.

점검할 협력:

- plan admission
- material attachment
- context package readiness
- handoff package readiness
- configuration compatibility
- gate and clearance application
- runtime package readiness

구현 가능 조건:

- `RuntimePreparation` root read method 또는 `Clearance`/`Gate` decision VO로 표현 가능하다.
- public runtime preparation output shape을 유지할 수 있다.
- readiness behavior를 domain test로 검증할 수 있다.

멈춰야 하는 조건:

- new bounded context root가 필요하다.
- `RuntimePreparation`이 다른 aggregate의 entity를 직접 소유해야 한다.
- public preparation contract 변경이 필요하다.

### Aggregate 코드 규칙

리팩토링 대상 aggregate는 다음 코드 패턴을 따라야 한다.

- 필드는 private으로 유지한다.
- entity collection을 public getter로 노출하지 않는다.
- mutating method는 `void`를 반환한다.
- query method는 domain-named value object, snapshot, ref, decision object를 반환한다.
- reusable boolean은 value object 내부 메서드로 둔다.
- low-level collection 조건은 private intention method로 감춘다.
- 다른 aggregate와의 관계는 ref, snapshot, event, value object로 표현한다.

예시:

```ts
class ContextPackage {
  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetsKnownMaterial(loadRequest);
    this.markRelatedFindingAsReloadRequested(loadRequest);
  }

  recoveryPosture(): RecoveryPosture {
    return RecoveryPosture.from({
      loadedItemCount: this.items.length,
      unresolvedFindings: this.unresolvedFindings(),
    });
  }

  private ensureReloadTargetsKnownMaterial(loadRequest: LoadRequest): void {
    if (!this.hasLoadedMaterial(loadRequest.itemRef())) {
      throw new Error('Reload request targets unknown context material.');
    }
  }

  private hasLoadedMaterial(itemRef: ContextItemRef): boolean {
    return this.items.some(item => item.matches(itemRef));
  }
}
```

### Use-case 코드 규칙

use-case는 다음 흐름을 유지한다.

```ts
const material = materialService.prepare(input);
const decision = policy.judge(material);

if (!decision.accepted()) {
  root.blockWith(decision);
  return projector.interrupted(root);
}

root.acceptMaterial(material);

const readiness = root.packageReadiness();
if (!readiness.canProceed()) {
  return projector.waiting(root, readiness);
}

return projector.ready(root);
```

규칙:

- `else`를 사용하지 않고 guard clause를 사용한다.
- use-case에서 raw status string을 기준으로 business decision을 만들지 않는다.
- use-case에서 entity collection을 직접 순회해 domain invariant를 판단하지 않는다.
- factory는 aggregate root 생성 또는 rehydrate에만 사용한다.
- policy와 domain service를 composition에서 주입할 수 있도록 계약을 유지한다.

### 검증

각 slice 완료 후 실행한다.

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

가능하면 focused test를 먼저 실행한다.

예:

```sh
npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts
npm --prefix features/agent-runtime test -- context-package.test.ts
npm --prefix features/agent-runtime test -- runtime-preparation.test.ts
```

완료 기록에는 다음을 남긴다.

- 어떤 application 판단을 domain collaboration으로 옮겼는지
- public contract가 유지되었는지
- 추가하거나 갱신한 domain test
- 실행한 검증 명령
- 다음 slice 후보

### 바로 다음 작업 후보

가장 먼저 수행할 후보는 다음 순서다.

1. `runtime-preparation-lifecycle.ts`와 `prepare-runtime-execution-use-case.ts`의 readiness, interruption, material attachment 판단을 분류한다.
2. `runtime-driver-session.ts`의 output conversion은 provider execution surface projection인지, domain run lifecycle 판단인지 확인한다.
3. `RuntimePreparation`, `Gate`, `Clearance`, `Configuration` read method로 대체 가능하면 public input/output shape을 유지한 채 작은 slice로 변경한다.
4. 대체하려면 runtime execution 또는 preparation contract 변경이 필요하면 구현을 멈추고 모델 변경 제안을 작성한다.
5. focused test와 full test를 실행한다.

아래 절은 같은 계획을 수행할 때 계속 적용할 세부 운영 지침이다.
새로 추가한 현재 작업용 계획이 다음 pass의 우선순위를 제공하고, 아래 지침은 slice 선정, 구현 패턴, 검증 기준을 보조한다.

### 1. 시작 기준

작업자는 매 pass마다 다음 순서로 시작한다.

1. [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)에서 해당 slice가 보존해야 하는 외부 use case를 확인한다.
2. [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)에서 aggregate, policy, domain service, factory 코드 규칙을 확인한다.
3. 현재 application helper가 수행하는 판단을 다음 중 하나로 분류한다.
   - aggregate root lifecycle transition
   - owned entity collaboration
   - value object read decision
   - policy judgment
   - domain service coordination
   - application assembler/projector
   - adapter/provider projection
4. domain으로 옮길 수 있는 판단이 하나만 확인되면 작은 slice로 구현한다.
5. 새 lifecycle root, 새 bounded context, public contract 변경이 필요하면 코드를 변경하지 않고 모델 변경 제안을 먼저 작성한다.

### 2. 우선 점검 대상

다음 파일은 현재 리팩토링 압력이 높지만, 모두 domain으로 옮기는 대상은 아니다.
각 파일을 먼저 classification 대상으로 보고, provider/runtime projection인지 domain judgment인지 분리한다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
```

### 3. Slice 선정 기준

다음 조건을 만족하는 항목부터 구현한다.

- public output shape 변경 없이 domain VO, policy, root method로 이동할 수 있다.
- SDK, CLI, MCP, filesystem, storage, websocket, NestJS 타입을 domain으로 옮기지 않아도 된다.
- 하나의 판단 또는 하나의 lifecycle transition만 다룬다.
- focused domain test를 추가할 수 있다.
- 기존 application helper는 필요하면 compatibility wrapper로 남길 수 있다.

다음 조건이면 구현하지 않고 설계를 먼저 설명한다.

- factory가 aggregate root가 아닌 result/decision/service를 반환해야 한다.
- aggregate root가 다른 aggregate의 내부 entity를 저장하거나 변경해야 한다.
- application inbound/read-model/composition contract 변경이 필요하다.
- 현재 9개 bounded context 중 어떤 root가 협력을 소유해야 하는지 불명확하다.

### 4. 1차 후보 Slice

#### 4.1 Dynamic Workflow Planning

확인할 판단:

- `DynamicWorkflowPlanningSession`이 nodes, handoff edges, choice, trigger를 순서대로 조합하는 과정 중 어떤 부분이 `Collaboration` root의 협력인지 확인한다.
- `DynamicWorkflowPlanProjector`가 public plan projection만 수행하는지, 아니면 workflow policy 판단까지 하고 있는지 분리한다.
- `runtimeOutputContractOf(...).workflowExpectedOutput()` 호출은 route/output material adaptation인지, `Plan` 또는 `Collaboration` 협력으로 옮길 수 있는 expected outcome 판단인지 확인한다.

가능한 도메인 이동:

- planned handoff 연결 invariant는 `Collaboration` root method로 유지하거나 강화한다.
- node count, rejected option, handoff link 같은 read는 domain-named VO를 통해 project한다.
- trigger/choice judgment는 policy가 유지하되, raw input 조합이 반복되면 domain service input VO로 묶는다.

#### 4.2 Dynamic Workflow Evidence Compiler

확인할 판단:

- route, confidence, context inspection, output contract, runtime task profile에서 role need를 만드는 rule 중 순수 판단과 application evidence assembly를 분리한다.
- 이미 domain policy로 이동한 risk/design/workspace edit 판단과 중복되는 새 rule이 있는지 확인한다.

가능한 도메인 이동:

- verification/test planner need 판단을 confidence 또는 workflow-declaration policy로 이동한다.
- context collector/scout need 판단을 context-package posture VO와 workflow role policy 조합으로 표현한다.
- application rule은 route/output/inspection material을 policy input으로 조립하는 역할에 머문다.

#### 4.3 Runtime Material

확인할 판단:

- `context-load-planning.ts`가 현재 route requirement를 context package load material로 조립하는 adapter인지, context sufficiency/recovery 판단을 직접 하는지 확인한다.
- handoff continuation, reload, evidence refs, workspace root requirement가 context load plan에 어떤 도메인 의미로 들어가는지 분류한다.

가능한 도메인 이동:

- context load 필요성, missing material, reload target, continuation material은 `ContextPackage` 또는 `HandoffPackage` read VO로 표현한다.
- `RuntimeContextLoadPlanner`는 domain VO를 public `ContextLoadPlanItem`으로 projection하는 application component로 제한한다.

#### 4.4 Runtime Capability

확인할 판단:

- capability load planning, tool projection, MCP approval descriptor, sandbox mount projection이 provider-neutral capability 판단인지 provider-specific projection인지 분리한다.
- tool/skill/MCP/hook capability가 `Configuration` root와 `CapabilityManifest` 사이에서 어떤 compatibility를 표현해야 하는지 확인한다.

가능한 도메인 이동:

- approval exposure, descriptor pin requirement, capability access, sandbox boundary, output contract compatibility는 VO/policy로 유지 또는 보강한다.
- SDK/CLI native tool registration shape과 environment variable projection은 application/adapters에 남긴다.

#### 4.5 Runtime Preparation

확인할 판단:

- `runtime-preparation-lifecycle.ts`와 `prepare-runtime-execution-use-case.ts`가 material attachment, issue reporting, blocker, readiness를 직접 계산하는지 확인한다.
- `RuntimePreparation` root가 이미 제공하는 `RuntimePackageReadiness`와 material plan read methods를 재사용할 수 있는지 확인한다.

가능한 도메인 이동:

- readiness/interruption/blocker material은 root read VO 또는 `Clearance`/`Gate` decision VO로 표현한다.
- use-case는 input load, domain collaborator 호출, output projection으로 좁힌다.

### 5. 구현 패턴

각 slice는 다음 코드 모양을 지향한다.

```ts
const material = materialService.prepare(input);
const decision = policy.judge(material);

if (!decision.accepted()) {
  root.blockWith(decision);
  return projector.interrupted(root);
}

root.acceptMaterial(material);

const readiness = root.runtimePackageReadiness();
if (!readiness.canPrepareRuntimePackage()) {
  return projector.waiting(root, readiness);
}

return projector.ready(root);
```

규칙:

- `else`를 사용하지 않고 guard clause로 흐름을 닫는다.
- mutating aggregate method는 `void`를 반환한다.
- public read method는 domain-named VO, snapshot, ref, decision object를 반환한다.
- low-level collection check는 private intention method로 숨긴다.
- factory는 aggregate root 생성/rehydrate만 담당한다.
- policy는 판단만 수행하고 mutation하지 않는다.

### 6. 검증 계획

매 slice마다 다음 검증을 수행한다.

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

추가 확인:

- public contract 파일의 export shape 변경 여부를 확인한다.
- domain 테스트가 판단의 의미를 설명하는지 확인한다.
- application 테스트 또는 기존 feature 테스트가 compatibility를 보존하는지 확인한다.
- 변경한 slice를 이 문서의 완료된 slice 또는 [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)에 기록한다.

### 7. 다음 pass의 권장 순서

1. baseline typecheck/test를 실행한다.
2. `dynamic-workflow-planning.ts`에서 남은 orchestration 중 domain judgment와 projector 역할을 분리한다.
3. `dynamic-workflow-evidence-compiler.ts`에서 verification/context rule 중 아직 application에 남은 순수 판단을 식별한다.
4. `context-load-planning.ts`와 `runtime-preparation-lifecycle.ts`에서 runtime material/readiness 판단을 확인한다.
5. 가장 작은 하나의 판단만 domain VO/policy/root method로 이동한다.
6. focused test를 추가하고 전체 agent-runtime 검증을 실행한다.

## 최근 진행 slice

### Runtime Observation: driver session event collection

완료 내용:

- `RuntimeDriverSessionEventCollection` value object를 `trace` domain에 추가했다.
- runtime driver event stream에서 수집된 event 복제와 마지막 `output_created` output 선택을 application collector가 직접 수행하지 않도록 정리했다.
- `DefaultRuntimeDriverResultCollector`는 async event stream을 domain collection에 기록하고, 최종 `AgentRuntimeDriverResult` shape으로 project하는 역할만 수행한다.
- 기존 public result shape인 `{ runId, surface, output, events }`는 유지했다.

도메인 의미:

- provider-neutral runtime event 관찰은 Runtime Observation 경계의 책임이다.
- "session에서 생성된 최종 output은 마지막 output-created event가 대표한다"는 판단을 trace domain VO가 캡슐화한다.
- output이 없을 때 empty runtime output을 제공하는 fallback은 application output projector 책임으로 유지했다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts agent-runtime-driver.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 26 tests 통과
- full agent-runtime test 50 files / 465 tests 통과

### Dynamic Workflow: preparation refs

완료 내용:

- `DynamicWorkflowPreparationRefs` value object를 `workflow-declaration` domain에 추가했다.
- dynamic workflow plan id와 materialization id suffix 조립을 `DefaultRuntimeDynamicWorkflowPreparer`에서 제거했다.
- 기존 public id shape인 `<request.id>-dynwf`, `<request.id>-dynwfmat`은 유지했다.

도메인 의미:

- 동적 워크플로 준비 과정에서 plan과 materialization은 같은 preparation source에서 파생되는 관련 ref이다.
- id 파생 규칙은 application orchestration 문자열 조립이 아니라 workflow-declaration 도메인의 naming material로 표현한다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- dynamic-workflow-materialization.test.ts runtime-preparation.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 35 tests 통과
- full agent-runtime test 50 files / 466 tests 통과

### Runtime Material: context package budget normalization

완료 내용:

- `ContextPackageBudget` value object를 `context-package` domain에 추가했다.
- `ContextPackage.fromAssembly(...)`가 optional budget material을 받아 빈 limits와 expected usage를 정규화하도록 변경했다.
- `ContextAssemblyPlanBuilder`에서 `input.budget?.limits ?? {}` 기본값 조립을 제거하고, context package root의 snapshot budget을 public assembly plan budget으로 사용했다.

도메인 의미:

- context package assembly material의 budget 부재는 application orchestration 오류가 아니라 context-package root가 정규화할 수 있는 material state이다.
- budget limits와 expected usage는 snapshot/projector 경계로 나갈 때 방어적으로 복사되어야 한다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- context-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 62 tests 통과
- full agent-runtime test 50 files / 467 tests 통과

### Runtime Capability: MCP projection instruction line

완료 내용:

- `RuntimeMcpProjectionInstruction` value object를 `tooling` domain에 추가했다.
- `RuntimeMcpProjectionItem.instructionLine()`에서 allowed tools segment와 approval segment 조립을 제거했다.
- 기존 runtime tool projection instruction line shape은 유지했다.

도메인 의미:

- MCP projection instruction line은 runtime capability material의 read 표현이다.
- MCP server name, projection status, allowed tools, approval descriptor는 application string 분기가 아니라 tooling domain value object가 답할 수 있다.
- 전체 prompt 문단 구성은 여전히 `RuntimeToolProjectionManifest.instructions()` application projection 책임으로 남겼다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts tool-capability-set.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 27 tests 통과
- full agent-runtime test 50 files / 468 tests 통과

### Runtime Session: profile summary

완료 내용:

- `RuntimeAgentProfileSummary` value object를 `runtime-session` domain에 추가했다.
- `createChatRuntimeManifestSnapshot(...)`에서 `profile.modelConnections.filter(...).length`와 `profile.overrides.length` 직접 계산을 제거했다.
- `summarizeAgentRuntimeProfile(...)`도 같은 value object를 사용하도록 정리했다.
- 기존 `ChatRuntimeManifestSnapshot.agentProfile` output shape과 profile summary text는 유지했다.

도메인 의미:

- runtime profile의 loaded/missing 상태, assigned work area label, override count, authenticated model count는 runtime-session profile material의 read decision이다.
- manifest projection과 runtime policy summary가 같은 도메인 read를 재사용한다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 48 tests 통과
- full agent-runtime test 50 files / 469 tests 통과

### Runtime Material: loaded context inventory defensive material

완료 내용:

- `RuntimeLoadedContextInventory`가 loaded context material을 받을 때와 다시 읽어낼 때 모두 nested material을 복제하도록 강화했다.
- 배열 복사만 수행하던 기존 read를 개선해 nested object, array, `Date` material이 source mutation 또는 read-result mutation으로부터 격리되도록 했다.
- `DefaultRuntimeInspectionPreparer`와 `DefaultRuntimeConfidencePreparer`의 기존 input/output shape은 변경하지 않았다.

도메인 의미:

- loaded context inventory는 runtime material의 reusable value object이므로, application boundary가 방어적 복사 세부사항을 반복해서 소유하지 않아야 한다.
- context-package domain이 loaded context material의 source/read mutation 격리를 소유하고, application use-case는 inventory read를 그대로 inspector/confidence input으로 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-context-inspection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 11 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 478 tests 통과

### Runtime Confidence: preparation request agent material isolation

완료 내용:

- `RuntimeConfidencePreparationRequest.from(...)`이 입력 agent candidate와 selected agent material을 내부에서 복제하도록 강화했다.
- `agentCandidates()`와 `primaryAgentCandidate()`가 scope, skills, MCP, assistant hook 배열을 다시 복제해 반환하도록 정리했다.
- 기존 confidence evaluation과 dynamic workflow primary agent candidate input/output shape은 변경하지 않았다.

도메인 의미:

- confidence preparation request는 confidence/domain collaboration에 들어가는 agent material의 value object boundary이다.
- agent candidate scope와 primary agent capability arrays는 application use-case가 재조립하거나 보호할 material이 아니라 confidence domain read가 안전하게 제공해야 하는 material이다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 6 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 479 tests 통과

### Runtime Preparation: material ref snapshot source normalization

완료 내용:

- `RuntimePreparationMaterialRefInput`이 `snapshot(): { id }` 형태의 ref source를 정규화할 수 있도록 확장했다.
- `DefaultRuntimePreparationLifecyclePreparer`에서 `configuration.ref().toString()`과 `gateClearance.gateRef()` 기반 raw string projection을 제거했다.
- lifecycle preparer는 `ConfigurationRef`와 `GateRef`를 material preparation에 그대로 전달하고, runtime-preparation domain이 material ref id를 정규화한다.
- 기존 runtime preparation material plan snapshot output shape은 유지했다.

도메인 의미:

- runtime preparation material plan은 여러 aggregate ref를 연결하는 material boundary이므로, application orchestration이 외부 aggregate ref를 문자열로 낮추는 책임을 갖지 않아야 한다.
- configuration과 gate aggregate ref의 id 추출은 runtime-preparation material normalization이 소유하고, application은 aggregate root read result를 그대로 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 28 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 479 tests 통과

### Runtime Governance: gate material source normalization

완료 내용:

- `GateMaterialSource.confidence`가 raw confidence source뿐 아니라 `snapshot()`을 제공하는 domain material source도 받을 수 있도록 확장했다.
- `GateMaterialSource.blockingGuardrail`이 raw guardrail source뿐 아니라 `GateGuardrailMaterial`도 받을 수 있도록 확장했다.
- `DefaultGateMaterialPreparation` 내부에 정규화 전/후 source 타입을 분리해, gate create input 조립은 항상 정규화된 confidence/guardrail material만 사용하도록 정리했다.
- `DefaultRuntimeGatePreparer`에서 confidence/guardrail material snapshot을 application lifecycle에서 직접 호출하던 코드를 제거했다.
- 기존 gate id, signal, decision, blocking guardrail output shape은 유지했다.

도메인 의미:

- gate material preparation은 runtime governance boundary이므로 confidence material과 guardrail material을 application이 raw DTO로 낮추지 않아도 된다.
- confidence/guardrail domain material이 `snapshot()` source로 들어오면 decision-gate domain이 gate create input에 필요한 material로 정규화한다.

검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- decision-gate.test.ts runtime-preparation.test.ts
npm --prefix features/agent-runtime test
```

검증 결과:

- typecheck 통과
- focused test 2 files / 56 tests 통과
- full agent-runtime test 50 files / 480 tests 통과

### Runtime Confidence: selected agent scope material read

완료 내용:

- `RuntimeConfidencePreparationRequest.agentScope()` read method를 추가했다.
- `DefaultRuntimeConfidencePreparer`에서 task class inference와 `workAreaIds`에 필요한 selected agent scope를 request raw field가 아니라 confidence preparation request value object에서 읽도록 정리했다.
- 기존 `EvaluateExecutionConfidenceInput.task`, `workAreaIds`, confidence output shape은 유지했다.

도메인 의미:

- selected agent scope는 confidence preparation에서 agent candidate, primary agent candidate, task class inference, work area evidence에 재사용되는 agent material이다.
- application use-case가 raw `input.request.agent?.scope`를 여러 번 직접 읽지 않고, confidence domain value object가 source/read mutation으로부터 보호된 scope material을 제공한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 51 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 481 tests 통과

### Runtime Confidence: evaluation runtime manifest read

완료 내용:

- `RuntimeConfidenceRuntimeManifest.evaluationManifest()` read method를 추가했다.
- `DefaultRuntimeConfidencePreparer`에서 `RuntimeConfidenceRuntimeManifest.from(...).snapshot()`을 spread로 감싸 DTO를 재조립하던 코드를 제거했다.
- 기존 `EvaluateExecutionConfidenceInput.runtimeManifest` public shape은 유지했다.

도메인 의미:

- runtime manifest는 confidence evaluation boundary로 전달되는 runtime material이다.
- application use-case는 runtime manifest material을 raw object spread로 재조립하지 않고, confidence domain value object의 evaluation read를 사용한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 51 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 481 tests 통과

### Runtime Confidence: preparation confidence policy material read

완료 내용:

- `RuntimeConfidencePreparationPolicy` value object를 추가했다.
- `RuntimeConfidencePreparationRequest.confidencePolicy()` read method를 추가해 handoff confidence policy material을 confidence domain boundary에서 읽도록 정리했다.
- `DefaultRuntimeConfidencePreparer`에서 `handoffFlow?.confidencePolicy?.threshold`, `spawnBudgetHint`, `lowConfidenceAction` raw field 접근을 제거했다.
- 기존 `EvaluateExecutionConfidenceInput.task.threshold`, `spawnBudgetHint`, `RuntimeExecutionPreparation.lowConfidenceAction` output shape은 유지했다.

도메인 의미:

- confidence policy는 runtime confidence preparation에서 threshold, spawn budget hint, low-confidence transition action에 재사용되는 material이다.
- application use-case가 handoff flow 내부 구조를 직접 펼치지 않고, confidence domain value object가 source/read mutation으로부터 보호된 policy material을 제공한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 52 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 482 tests 통과

### Runtime Assembly: confidence policy projection reuse

완료 내용:

- `ContextAssemblyPlanBuilder`가 assembly policy를 만들 때 `RuntimeConfidencePreparationPolicy` value object를 재사용하도록 정리했다.
- `handoffFlow?.confidencePolicy?.threshold`, `spawnBudgetHint`, `lowConfidenceAction` raw field projection을 assembly builder에서 제거했다.
- 기존 `ContextAssemblyPlan.policy` output shape은 유지했다.
- `chat-runtime-context.test.ts`에 assembly policy projection 기대값을 명시해 기존 behavior를 고정했다.

도메인 의미:

- handoff confidence policy는 runtime confidence preparation과 context assembly policy projection 모두에서 재사용되는 runtime confidence material이다.
- application builder는 handoff flow 내부 구조를 직접 펼치지 않고, confidence domain value object가 제공하는 read method를 사용해 public assembly plan으로 투영한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 52 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 482 tests 통과

### Runtime Material: handoff package materialization ref read

완료 내용:

- `HandoffPackagePlan.materializationRef(...)` read method를 추가했다.
- `HandoffContextPackageMaterializer`에서 `handoff-${assemblyPlan.id}-${workflowDeclarationId}` package id 문자열 조립을 제거했다.
- materializer는 `HandoffPackagePlan` aggregate가 제공하는 `HandoffPackageRef`를 사용해 기존 package id output shape을 유지한다.
- `handoff-package.test.ts`에 materialization ref 파생 규칙을 고정했다.

도메인 의미:

- handoff package materialization id는 handoff plan의 workflow declaration과 assembly plan identity를 연결하는 domain ref이다.
- application materializer는 문자열 규칙을 알지 않고, handoff aggregate root가 제공하는 ref를 사용해 snapshot을 materialize한다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 60 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 482 tests 통과

### Runtime Material: handoff package plan manifest read

완료 내용:

- `HandoffPackagePlanManifest` value object를 추가했다.
- `HandoffPackagePlan.manifest()` read method를 통해 assembly manifest projection에 필요한 handoff package id, status, approval requirement를 한 번에 읽도록 정리했다.
- `ContextAssemblyManifestProjector`에서 `planReview().workflowDeclarationId()`, `status()`, `requiresApproval()` 세부 read 조합을 제거했다.
- 기존 `ContextAssemblyManifestProjection.handoffPackageId`, `handoffStatus`, `requiredApprovals` output shape은 유지했다.

도메인 의미:

- context assembly manifest가 필요로 하는 handoff 표시 material은 handoff plan의 public read model이다.
- application projector는 handoff review 내부 조립 세부사항을 알지 않고, handoff domain value object가 제공하는 manifest material을 public projection으로 옮긴다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 61 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 483 tests 통과

### Runtime Material: handoff sufficiency snapshot read

완료 내용:

- `HandoffPackageSufficiencySnapshot`을 추가했다.
- `HandoffPackageSufficiency.snapshot()` read method를 추가해 handoff sufficiency status와 blockers를 도메인 객체가 안전하게 제공하도록 했다.
- `HandoffPackagePlanBuilder`에서 `{ status: readiness.status(), blockers: readiness.blockers() }` DTO를 직접 조립하던 코드를 제거하고 domain snapshot을 사용하도록 정리했다.
- 기존 `BuildHandoffContextPackagePlanOutput.sufficiency` output shape은 유지했다.

도메인 의미:

- handoff sufficiency는 handoff planning material의 reusable decision output이다.
- application builder는 sufficiency 내부 상태를 직접 펼치지 않고, handoff domain read contract를 public use-case output으로 투영한다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 61 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 483 tests 통과

### Runtime Capability: handoff approval source projection

완료 내용:

- `ToolCapabilityHandoffApprovalSource` 구조적 contract를 추가했다.
- `ToolCapabilityAccess`, `ToolCapabilitySet`, `ToolCapabilityProvisioningOutcome`이 raw boolean뿐 아니라 `requiresApproval()`을 제공하는 domain read source를 받을 수 있도록 확장했다.
- `ContextAssemblyManifestProjector`와 `RuntimeToolProjectionManifest`가 handoff approval boolean을 먼저 꺼내지 않고 `HandoffPackagePlanManifest`를 tooling capability access에 전달하도록 정리했다.
- 기존 `handoffNeedsApproval` boolean input은 compatibility 경로로 유지했다.

도메인 의미:

- handoff approval requirement는 handoff domain의 decision material이다.
- runtime capability projection은 primitive boolean을 재조립하지 않고, 구조적 domain read source를 통해 required approval 목록에 handoff requirement를 반영한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 3 files / 72 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 483 tests 통과

### Runtime Material: handoff planning result read

완료 내용:

- `HandoffPackagePlanningResult` value object와 `HandoffPackagePlanningResultSnapshot`을 추가했다.
- `HandoffPackagePlanningMaterial.planningResult()` read method를 추가해 continuation review, filtered refs, sufficiency, budget summary를 하나의 domain read boundary로 제공하도록 했다.
- `HandoffPackagePlanBuilder`에서 `material.continuationReview()`, `filteredRefs()`, `sufficiency().snapshot()`, `budgetSummary()`를 각각 호출해 public output을 조립하던 코드를 제거했다.
- 기존 `BuildHandoffContextPackagePlanOutput` shape은 유지했다.

도메인 의미:

- handoff planning result는 handoff planning material이 외부 use-case output으로 투영할 수 있는 reusable read model이다.
- application builder는 handoff planning material 내부 read들을 직접 나열하지 않고, 도메인 value object가 제공하는 result material을 public output에 투영한다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 61 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 483 tests 통과

### Runtime Material: handoff plan aggregate opening

완료 내용:

- `HandoffPackagePlanOpenInput`과 `HandoffPackagePlan.open(...)` aggregate factory method를 추가했다.
- `HandoffPackagePlanningMaterial.reloadRequestIds()` read method를 추가해 summary compose에 필요한 reload request ids를 material이 제공하도록 했다.
- `HandoffPackagePlanBuilder`에서 `HandoffContextPackagePlan` snapshot object literal을 직접 조립하던 코드를 제거했다.
- application builder는 assembly input과 planning material을 `HandoffPackagePlan.open(...)`에 전달하고, aggregate root의 snapshot을 public output으로 투영한다.
- 기존 `BuildHandoffContextPackagePlanOutput.plan` shape은 유지했다.

도메인 의미:

- handoff plan은 handoff package lifecycle의 aggregate root이며, planning material, selected capability, task, continuation/reload material을 받아 root snapshot을 생성하는 책임을 갖는다.
- application builder는 root snapshot의 내부 필드 조립을 직접 수행하지 않고, handoff domain aggregate creation method에 위임한다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 61 tests 통과
- typecheck 통과
- full agent-runtime test 50 files / 483 tests 통과

### Runtime Material: context package budget read

완료 내용:

- `ContextPackage.budget()` read method를 추가했다.
- `ContextAssemblyPlanBuilder`가 `ContextPackage`를 즉시 snapshot으로 낮춘 뒤 `budget` raw field를 읽던 흐름을 제거했다.
- assembly builder는 aggregate root에서 `ContextPackageBudget` value object를 먼저 읽고, public `ContextAssemblyPlan.contextPackage`에는 기존 snapshot shape을 유지한다.
- `ContextPackageBudget`가 외부 mutation으로부터 limits와 expected usage를 격리해서 제공하는 테스트를 추가했다.

도메인 의미:

- context budget은 context material의 reusable read material이다.
- application assembly는 snapshot 내부 필드를 직접 재사용하지 않고, context package root가 제공하는 budget value object를 통해 public plan budget을 투영한다.

검증:

```sh
npm --prefix features/agent-runtime test -- context-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 63 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 487 tests 통과

### Runtime Preparation: confidence evaluation policy material

완료 내용:

- `RuntimeConfidenceEvaluationTaskPolicyMaterial`을 추가했다.
- `RuntimeConfidencePreparationPolicy.evaluationTaskPolicyMaterial()` read method를 추가해 confidence 평가 task에 필요한 `threshold`와 `spawnBudgetHint`를 도메인 VO가 제공하도록 했다.
- `DefaultRuntimeConfidencePreparer`가 `confidencePolicy.threshold()`와 `confidencePolicy.spawnBudgetHint()`를 직접 펼치지 않고 domain read material을 task input에 투영하도록 정리했다.
- `ContextAssemblyPlanBuilder`가 `RuntimeConfidencePreparationPolicy.preparationPolicyMaterial()`을 필드별로 다시 펼치지 않고 public policy output에 투영하도록 정리했다.
- 기존 `RuntimeConfidencePreparationPolicy.preparationPolicyMaterial()`와 public preparation output shape은 유지했다.

도메인 의미:

- confidence evaluation task policy는 runtime preparation 중 confidence 평가에 재사용되는 정책 material이다.
- application use-case는 confidence policy 내부 필드를 직접 재조합하지 않고, domain read material을 evaluation input으로 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-confidence-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 52 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 487 tests 통과

### Dynamic Workflow: workspace edit planning need source

완료 내용:

- `WorkspaceEditPlanningNeedSource` contract를 추가했다.
- `WorkspaceEditPlanningRoleNeedPolicy`가 raw `planningRequired` boolean뿐 아니라 `required()`를 제공하는 planning need material을 직접 판단할 수 있도록 확장했다.
- `WorkspaceEditPlanningRule`이 `RuntimeWorkspaceEditPlanningNeed.required()`를 application에서 boolean으로 풀어 전달하지 않고, runtime-session domain value object를 confidence policy에 전달하도록 정리했다.
- 기존 `planningRequired` boolean 입력은 compatibility 경로로 유지했다.

도메인 의미:

- workspace edit planning 필요성은 route/output evidence가 합쳐진 runtime output planning material이다.
- dynamic workflow evidence compiler는 adapter evidence를 조립하되, role need policy에는 primitive boolean이 아니라 domain read source를 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 56 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 488 tests 통과

### Dynamic Workflow: verification evidence source material

완료 내용:

- `RuntimeOutputVerificationEvidenceSource`와 `RuntimeWorkspaceEditRouteSource` contract를 추가했다.
- `VerificationRoleNeedPolicy`가 raw `outputVerificationRequired`, `outputVerificationEvidenceIds`, `routeProducesWorkspaceEditPlan` 값뿐 아니라 output verification material과 route material을 직접 판단할 수 있도록 확장했다.
- `VerificationEvidenceRule`이 output verification evidence와 route requirement를 application에서 primitive 값으로 풀어 전달하지 않고, domain read source로 policy에 전달하도록 정리했다.
- 기존 primitive 입력은 compatibility 경로로 유지했다.

도메인 의미:

- verification 필요성은 confidence evidence, runtime profile evidence, output contract evidence, route requirement가 함께 만드는 dynamic workflow role need 판단이다.
- application compiler는 evidence source를 조립하되, verification role need policy에는 도메인 read source를 전달해 판단 의미를 보존한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 57 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 489 tests 통과

### Dynamic Workflow: context recovery source material

완료 내용:

- `RuntimeContextRecoveryEvidenceSource` contract를 추가했다.
- `ContextScoutRoleNeedPolicy`가 raw `inspectionInsufficient` boolean뿐 아니라 `requiresContextRecovery()`를 제공하는 context recovery material을 직접 판단할 수 있도록 확장했다.
- `ContextSufficiencyEvidenceRule`이 `RuntimeContextRecoveryEvidence.requiresContextRecovery()`를 application에서 primitive 값으로 풀어 전달하지 않고, context recovery domain read source를 policy에 전달하도록 정리했다.
- 기존 `inspectionInsufficient` boolean 입력은 compatibility 경로로 유지했다.

도메인 의미:

- context scout 필요성은 confidence context sufficiency, inspection recovery, runtime profile context interruption이 함께 만드는 dynamic workflow role need 판단이다.
- application compiler는 inspection report를 recovery evidence로 변환하되, policy에는 primitive boolean이 아니라 도메인 read source를 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 58 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 490 tests 통과

### Runtime Collaboration: dynamic workflow execution route material

완료 내용:

- `DynamicWorkflowExecutionRouteRequirementSource` contract를 추가했다.
- `DynamicWorkflowExecutionPreparationInput.routeRequirement`를 추가하고, 기존 `routeProducesWorkspaceEditPlan` boolean은 compatibility fallback으로 유지했다.
- `DynamicWorkflowExecutionPreparationPlan`이 companion handoff package를 만들 때 route output kind 판단을 route requirement material에서 읽도록 정리했다.
- `createPrepareDynamicWorkflowExecutionUseCase()`가 route requirement를 primitive boolean으로 낮추지 않고 domain plan에 전달하도록 변경했다.

도메인 의미:

- dynamic workflow companion run preparation은 route material을 받아 handoff task output kind를 결정한다.
- application use-case는 route adapter material을 조립하지만, workspace edit plan 여부를 primitive로 풀어 domain input에 넘기지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- dynamic-workflow-execution-preparation.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 52 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 491 tests 통과

### Runtime Preparation: task profile output verification material

완료 내용:

- `RuntimeTaskProfileDerivationInput.output.verification` source를 추가했다.
- `RuntimeTaskProfileDerivation`이 action authority, required capability, verification evidence를 계산할 때 raw `requiresVerification` boolean보다 output verification material을 우선 읽도록 정리했다.
- `createRuntimeTaskProfileDeriver()`가 `RuntimeOutputVerificationEvidence.required()`를 application에서 primitive 값으로 낮추지 않고, derivation input에 output verification source로 전달하도록 변경했다.
- 기존 `output.requiresVerification` boolean 입력은 compatibility fallback으로 유지했다.

도메인 의미:

- runtime task profile의 verification demand는 output contract evidence가 제공하는 read material이다.
- application deriver는 runtime execution output requirement를 조립하지만, verification demand 판단은 domain derivation이 source material을 읽어 수행한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 59 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 492 tests 통과

### Runtime Preparation: handoff start requirement dispatch material

완료 내용:

- `HandoffPackageStartRequirementDispatchMaterial`을 추가했다.
- `HandoffPackageStartRequirement.dispatchMaterial()` read method를 추가해 guardrail hook dispatch에 필요한 `requiresHandoff` material을 도메인 객체가 제공하도록 했다.
- `DefaultRuntimeGuardrailPreparer`가 `startRequirement.required()`를 직접 꺼내지 않고 dispatch material을 hook input에 투영하도록 정리했다.
- 기존 `required()`와 `optional()` read wrapper는 compatibility로 유지했다.

도메인 의미:

- handoff start requirement는 before-subagent-start guardrail에 필요한 runtime preparation material이다.
- application guardrail preparer는 handoff requirement primitive를 직접 계산하지 않고, handoff domain read material을 hook dispatch boundary에 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 61 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 492 tests 통과

### Runtime Capability: projection access material

완료 내용:

- `RuntimeCapabilityProjectionStatus.accessFor()` read method를 추가했다.
- MCP runtime tool projection이 `RuntimeCapabilityProjectionAccess.from({ status, ... })`를 직접 조립하지 않고, projection status value object에 capability access material 생성을 위임하도록 정리했다.
- 기존 `RuntimeCapabilityProjectionAccess` public class와 snapshot shape은 compatibility로 유지했다.
- tooling domain test가 enabled 상태와 approval-required 상태의 allowed/blocked access material을 `status.accessFor(...)` 경로로 검증하도록 갱신했다.

도메인 의미:

- runtime capability projection에서 allowed tools, blocked tools, resources, prompts 노출 방식은 projection status가 결정하는 tooling capability material이다.
- application projection은 SDK/CLI에 전달할 DTO를 만들지만, capability status별 access 판단은 tooling domain value object가 제공한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 30 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 492 tests 통과

### Runtime Preparation: task profile risk and carryover material

완료 내용:

- `RuntimeHandoffCarryoverMaterial`과 `RuntimeContextRiskMaterial`을 confidence domain의 task profile derivation input material로 명명했다.
- `RuntimeContextInspectionOutcome.riskMaterial()`을 추가해 context inspection status와 missing/risky/misplaced context count를 application이 손으로 재조립하지 않도록 했다.
- `HandoffPackagePlanReview.carryoverMaterial()`을 추가해 handoff status를 runtime task profile carryover 판단 material로 제공하도록 했다.
- `createRuntimeTaskProfileDeriver()`가 handoff review와 inspection outcome의 raw method들을 직접 호출해 object literal을 만들지 않고, domain material method를 사용하도록 정리했다.

도메인 의미:

- runtime task profile의 context risk는 context-package domain이 제공하는 inspection material이다.
- runtime task profile의 handoff reload/carryover 필요성은 handoff domain이 제공하는 carryover material이다.
- application deriver는 material을 연결할 뿐, context risk count와 handoff status projection shape를 직접 구성하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- context-package.test.ts handoff-package.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 3 files / 81 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 493 tests 통과

### Runtime Improvement: rollback restoration collections

완료 내용:

- `AppliedImprovementRollbackOutcome.workflowDeclarationRestorations()`, `agentDefinitionRestorations()`, `qualityProfileRestorations()` read methods를 추가했다.
- rollback use-case가 `hasWorkflowRollback()`, `hasAgentRollback()`, `hasProfileUpdate()` 조건 분기로 snapshot을 꺼내지 않고, 도메인 outcome이 제공하는 restoration collection을 순회해 repository에 저장하도록 정리했다.
- 기존 단건 accessor와 `has*` methods는 compatibility로 유지했다.

도메인 의미:

- rollback outcome은 “복원해야 할 대상이 있는가”를 application이 판단하게 하지 않고, 복원 가능한 대상 collection을 직접 제공한다.
- application use-case는 restoration target을 판별하지 않고, domain outcome이 제공한 snapshot을 각 outbound repository에 저장한다.

검증:

```sh
npm --prefix features/agent-runtime test -- applied-improvement.test.ts quality-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 21 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 493 tests 통과

### Runtime Observation: preparation trace evidence trail

완료 내용:

- `RuntimePreparationTraceEvidenceTrail` value object를 추가했다.
- handoff evidence gate에 전달할 trace evidence material을 application projector가 `items.map(...)`으로 직접 조립하지 않고 trace domain이 제공하도록 정리했다.
- evidence trail detail은 clone된 detail을 반환하도록 해, gate 입력을 읽는 과정에서 기존 trace item detail이 오염되지 않도록 했다.

도메인 의미:

- preparation trace item collection은 handoff evidence gate가 읽을 수 있는 evidence trail material을 제공한다.
- application projector는 trace item을 생성하고 gate port에 전달할 뿐, trace kind/status/detail projection shape를 직접 알 필요가 없다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 62 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 494 tests 통과

### Runtime Capability: executable model credential catalog

완료 내용:

- `ExecutionModelCredentialCatalog` value object를 추가했다.
- provider id/kind alias를 이용해 실행 credential을 찾는 판단을 application helper에서 execution-configuration domain으로 옮겼다.
- `resolveExecutableModel()`은 credential alias 매칭을 직접 수행하지 않고 catalog에 위임하도록 정리했다.
- 기존 `resolveExecutableModel()` output shape과 driver/client creation behavior는 유지했다.

도메인 의미:

- provider credential alias는 execution configuration domain이 소유하는 model connection material 판단이다.
- application model resolver는 provider roster를 순회하고 connection/model projection을 구성하지만, provider alias에 맞는 credential 선택 규칙을 직접 알 필요가 없다.

검증:

```sh
npm --prefix features/agent-runtime test -- executable-model-selection.test.ts agent-runtime-driver.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 28 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 496 tests 통과

### Runtime Improvement: application update material

완료 내용:

- `AppliedImprovementApplicationMaterial` value object를 추가했다.
- apply improvement use-case가 `workflowApplication`, `agentApplication`, `profileApplication` optional 필드를 직접 분기하지 않고, domain material이 제공하는 workflow declaration update, agent definition update, quality profile update collection을 순회하도록 정리했다.
- workflow declaration improved event에 필요한 material도 domain material이 제공하게 했다.
- 기존 `AppliedImprovementApplicationSet` shape과 `applyToResolvedTargets()` contract는 유지했다.

도메인 의미:

- improvement application set은 적용 결과의 내부 optional 필드가 아니라, 저장/발행 가능한 update material을 제공하는 Runtime Improvement 협력 결과다.
- application use-case는 어떤 target이 적용됐는지 판별하지 않고, domain material이 제공하는 update 후보를 각 repository/event publisher에 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- applied-improvement.test.ts quality-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 21 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 496 tests 통과

### Runtime Capability: projection approval descriptor material

완료 내용:

- `RuntimeCapabilityProjectionApprovalDescriptorSnapshot`과 `RuntimeCapabilityProjectionStatus.approvalDescriptorFor()` read method를 추가했다.
- MCP projection item이 approval descriptor 노출 여부를 application 내부 `if (!status.requiresApproval())` 분기로 판단하지 않고, projection status value object에 위임하도록 정리했다.
- 기존 `RuntimeMcpApprovalDescriptor`와 runtime tool projection snapshot shape은 유지했다.

도메인 의미:

- runtime capability projection에서 approval descriptor는 status가 `requires_approval`일 때만 노출되는 tooling capability material이다.
- application projection은 MCP descriptor DTO를 구성하지만, descriptor가 노출 가능한 상태인지 판단하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 31 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 497 tests 통과

### Runtime Governance: consensus candidate collection

완료 내용:

- `ConsensusCandidateCollection` value object를 추가했다.
- project consensus outputs use-case가 source run을 순회하며 `if (output)`으로 candidate output을 필터링하지 않고, confidence domain collection이 제공하는 output collection을 반환하도록 정리했다.
- collection은 source run을 clone해 보관하고, scaffold-only run과 빈 output 제외 판단은 `ConsensusCandidate` 도메인 동작을 재사용한다.

도메인 의미:

- 여러 companion run에서 consensus candidate output을 구성하는 일은 confidence/governance domain의 collection projection이다.
- application use-case는 consensus output 후보를 판별하지 않고, domain collection이 만든 후보 목록을 port output으로 반환한다.

검증:

```sh
npm --prefix features/agent-runtime test -- consensus-candidate.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 48 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 498 tests 통과

### Agent Definition: instruction inheritance update material

완료 내용:

- `DefinitionInstructionInheritancePlan` value object를 추가했다.
- sync agent configuration use-case가 개인 에이전트를 순회하며 `effective !== personal.instructions` 또는 `changesPersonalDefinition()` 판단을 직접 수행하지 않고, agent-definition domain material이 제공하는 갱신 대상 정의만 저장하도록 정리했다.
- 팀 에이전트 지시문을 상속해야 하는 개인 에이전트 선별과 updated definition 생성은 도메인 값 객체가 담당하고, use-case는 repository 저장과 public `SyncOutcome` projection만 담당한다.
- 기존 `SyncAgentConfiguration` inbound contract와 `SyncOutcome` shape은 유지했다.

도메인 의미:

- 팀/개인 에이전트 지시문 상속 여부와 갱신 대상 식별은 Agent Definition Management 도메인이 소유하는 설정 동기화 material이다.
- application use-case는 상속 판단을 다시 계산하지 않고, 도메인 material이 제공하는 updated personal definition collection을 저장한다.

검증:

```sh
npm --prefix features/agent-runtime test -- agent-definition.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 8 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 500 tests 통과

### Runtime Capability: tool runtime context material

완료 내용:

- `ToolRuntimeContextMaterial` value object를 추가했다.
- tool result context application helper가 tool inventory/result block 배열을 직접 구성하고 빈 block 여부를 판단하지 않고, tooling domain material이 제공하는 context text와 block collection을 사용하도록 정리했다.
- `WorkflowAIChatTranscript`에 context를 첨부하는 runtime-session/application 조립 책임은 application helper에 유지했다.
- 기존 `withAgentToolResultContext()` input/output contract와 model input message shape은 유지했다.

도메인 의미:

- 로컬 도구 inventory와 runtime tool result를 모델 입력에 올릴 수 있는 context material로 구성하는 일은 Runtime Capability/Tooling 도메인이 소유하는 provider-neutral material projection이다.
- application helper는 tool context material을 재계산하지 않고, 도메인 material이 비어 있지 않을 때 transcript에 첨부한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 29 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 501 tests 통과

### Runtime Material: context budget material

완료 내용:

- `RuntimeContextBudgetMaterial` value object를 추가했다.
- `DefaultRuntimeContextAssemblyPreparer`가 `budgetItemsFromRuntimeContext(input.contextRefs, input.agent?.instructions)`를 직접 조합하지 않고, context-package domain material이 제공하는 budget report를 사용하도록 정리했다.
- 기존 `budgetItemsFromRuntimeContext()` 함수는 compatibility wrapper로 유지했다.
- 기존 `RuntimeExecutionPreparation` assembly budget output shape은 유지했다.

도메인 의미:

- agent instruction과 runtime context refs를 budget usage/report로 해석하는 일은 Runtime Material/Context Package 도메인이 소유하는 provider-neutral material 판단이다.
- application preparer는 budget item 구성 규칙을 알 필요 없이 도메인 material이 제공하는 budget report를 assembly plan에 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 45 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 502 tests 통과

### Runtime Material: loaded context material

완료 내용:

- `RuntimeLoadedContextMaterial` value object를 추가했다.
- `DefaultRuntimeInspectionPreparer`와 `DefaultRuntimeConfidencePreparer`가 `RuntimeLoadedContextInventory.from({ loadedContext })`를 직접 생성하지 않고, context-package domain material이 제공하는 loaded items와 inventory source를 사용하도록 정리했다.
- 기존 `RuntimeLoadedContextInventory`는 하위 compatibility/read value object로 유지했다.
- `RuntimeExecutionPreparation` output shape과 confidence/inspection port input contract는 유지했다.

도메인 의미:

- manifest에 적재된 loaded context를 inspection과 confidence collaborator가 사용할 수 있는 material로 해석하는 일은 Runtime Material/Context Package 도메인이 소유한다.
- application preparer는 loaded context의 clone, count, inventory source 생성 규칙을 직접 알 필요 없이 domain material의 read method를 사용한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-context-inspection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 12 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 503 tests 통과

### Runtime Collaboration: dynamic workflow preparation material

완료 내용:

- `DynamicWorkflowPreparationMaterial` value object를 추가했다.
- `DefaultRuntimeDynamicWorkflowPreparer`가 agent candidate roster와 dynamic workflow plan/materialization id를 각각 직접 조립하지 않고, workflow-declaration domain material이 제공하는 capability cards, candidate list, plan id, materialization id를 사용하도록 정리했다.
- review escalation 정책과 dynamic workflow planner/materializer port contract는 그대로 유지했다.
- 기존 `RuntimeDynamicWorkflowPreparation` output shape은 유지했다.

도메인 의미:

- runtime request id와 agent candidates를 dynamic workflow planning에 사용할 준비 material로 해석하는 일은 Runtime Collaboration/Workflow Declaration 도메인이 소유한다.
- application preparer는 roster/ref 생성 규칙을 알지 않고, domain material을 읽어 planner와 materializer에 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- dynamic-workflow-materialization.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 10 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 504 tests 통과

### Runtime Collaboration: dynamic workflow review escalation material

완료 내용:

- `DynamicWorkflowReviewEscalationMaterial` value object를 추가했다.
- `DynamicWorkflowReviewEscalationPolicy`의 input shape를 `DynamicWorkflowReviewEscalationSource`로 명명해 application 쪽 inline type 재정의를 줄였다.
- `DefaultRuntimeDynamicWorkflowPreparer`가 confidence, blocking guardrail, low-confidence action 조합을 직접 펼쳐서 review escalation policy에 전달하지 않고, workflow-declaration domain material이 제공하는 escalation source를 사용하도록 정리했다.
- 기존 review escalation decision, dynamic workflow planner/materializer port contract, `RuntimeDynamicWorkflowPreparation` output shape은 유지했다.

도메인 의미:

- low-confidence 상태가 review agent planning으로 이어질 수 있는지 판단하기 위한 guardrail/confidence/action 재료 정규화는 Runtime Collaboration/Workflow Declaration 도메인이 소유한다.
- application preparer는 confidence outcome과 guardrail material을 review escalation collaboration에 투입할 뿐, escalation 판단 source shape를 재정의하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- dynamic-workflow-planning-policy.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 17 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 505 tests 통과

### Runtime Preparation: capability manifest material source

완료 내용:

- `DefaultRuntimePreparationLifecyclePreparer`가 dynamic workflow capability cards를 `{ capabilities: ... }` 형태의 느슨한 source object로 직접 만들지 않도록 정리했다.
- 이미 존재하는 `RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources()`를 사용해 capability manifest ref 생성 여부와 ref id 파생을 runtime-preparation 도메인 material에 위임했다.
- 기존 `RuntimePreparationMaterialPreparation`, `RuntimePreparationMaterialPlan`, `RuntimePreparation` aggregate root 계약과 output behavior는 유지했다.

도메인 의미:

- capability manifest가 runtime preparation material plan에 포함될지 여부는 capability source count를 해석하는 Runtime Preparation 도메인 material이 소유한다.
- application lifecycle preparer는 dynamic workflow가 제공한 capability card collection을 material에 전달할 뿐, capability manifest ref 생성 규칙을 직접 표현하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 28 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 505 tests 통과

### Runtime Capability: capability load access material

완료 내용:

- `ToolCapabilityLoadMaterial` value object를 추가했다.
- `chat-runtime-assembly.ts`, `runtime-capability-load-planning.ts`, `runtime-tool-projection.ts`가 capability load collection을 직접 `ToolCapabilityProvisioningOutcome.from(...)`으로 재구성하지 않고, tooling domain material이 제공하는 selected capabilities, access, required approvals를 사용하도록 정리했다.
- handoff approval과 MCP approval name projection은 기존과 동일하게 application caller가 필요한 옵션만 전달하며, provider-specific projection은 application boundary에 유지했다.
- 기존 `ContextAssemblyPlan`, `ContextAssemblyManifestProjection`, `RuntimeSelectedCapabilities`, `RuntimeToolProjectionManifest` output shape은 유지했다.

도메인 의미:

- tool/skill/MCP/hook load collection을 selected capability, blocked capability, required approval view로 해석하는 일은 Runtime Capability/Tooling 도메인이 소유하는 provider-neutral read material이다.
- application layer는 handoff/manifest/projection에 필요한 view를 요청할 뿐, provisioning load collection을 access view로 바꾸는 규칙을 반복해서 표현하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 30 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 506 tests 통과

### Dynamic Workflow: workflow need evidence material

완료 내용:

- `RuntimeWorkflowNeedEvidenceMaterial` value object를 confidence 도메인에 추가했다.
- `dynamic-workflow-evidence-compiler.ts`에 있던 application-side `DynamicWorkflowEvidenceContext` wrapper를 제거하고, confidence domain material이 제공하는 workflow need evidence, confidence evidence, context/verification/specialist/knowledge role support read method를 사용하도록 정리했다.
- dynamic workflow evidence rule, compiler input/output, role need policy contracts는 유지했다.

도메인 의미:

- confidence report와 runtime task profile을 dynamic workflow role need 판단에 사용할 evidence material로 정규화하는 일은 Execution Confidence/Consensus 도메인이 소유한다.
- application evidence compiler는 rule 실행과 route/output/context adapter evidence 전달에 집중하고, confidence/profile 조합 wrapper를 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 16 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 507 tests 통과

### Runtime Capability: MCP projection identity

완료 내용:

- `RuntimeMcpProjectionIdentity` value object를 tooling 도메인에 추가했다.
- `runtime-tool-projection.ts`가 MCP projection의 `serverName ?? name` fallback과 server/name alias matching을 직접 수행하지 않고, tooling domain value object에 위임하도록 정리했다.
- 기존 `RuntimeMcpProjection`, approval descriptor, instruction, environment output shape은 유지했다.

도메인 의미:

- MCP runtime projection에서 어떤 이름이 실행 surface의 server identity가 되는지, 그리고 조회 시 server alias와 declared name 중 무엇으로 매칭할 수 있는지는 Runtime Capability/Tooling 도메인의 provider-neutral 의미다.
- application projection은 public DTO를 구성하되, MCP projection identity 판단을 raw optional field 조합으로 반복하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 31 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 508 tests 통과

### Runtime Confidence: route capability requirement material

완료 내용:

- `RuntimeRouteCapabilityRequirement` value object를 confidence 도메인에 추가했다.
- `RuntimeTaskProfileDerivation`이 route requirement source와 compatibility `routeRequiredCapabilities` 배열을 도메인 material로 정규화하도록 정리했다.
- `runtime-task-profile-deriver.ts`는 route requirement의 capability 배열을 application helper로 펼치지 않고, `chatRuntimeRouteOf(...).requirement()` source를 derivation에 전달한다.
- 기존 `RuntimeTaskProfile.requiredCapabilities`, route/profile output shape, legacy `routeRequiredCapabilities` 입력은 유지했다.

도메인 의미:

- route가 요구하는 capability를 task profile capability demand에 반영하는 일은 Execution Confidence/Consensus 도메인의 runtime profile derivation material이다.
- application deriver는 runtime-session route requirement를 구조적 source로 전달할 뿐, route capability collection을 직접 복사하거나 dedupe하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 17 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 509 tests 통과

### Runtime Capability: agent tool policy resolution

완료 내용:

- `RuntimeAgentToolPolicyResolution` value object와 `DEFAULT_RUNTIME_AGENT_TOOL_POLICY`를 tooling 도메인에 추가했다.
- `application/tool-runtime/tool-policy.ts`는 기존 `DEFAULT_AGENT_TOOL_POLICY`, `resolveAgentToolPolicy`, `agentToolPolicyInstructions` public surface를 유지하되, profile default merge와 guided browser fetch 보정 판단을 tooling domain value object에 위임한다.
- 기존 `WorkflowAIToolPolicy` 기반 application facade와 tool policy instruction output shape은 유지했다.

도메인 의미:

- strict/guided/loosePersonal execution profile에 따라 tool capability policy가 어떻게 해석되는지는 Runtime Capability/Tooling 도메인의 provider-neutral policy resolution이다.
- application boundary는 resolved policy를 지침 문자열로 투영할 뿐, profile default와 compatibility 보정 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 32 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 510 tests 통과

### Runtime Capability: agent tool policy instruction material

완료 내용:

- `RuntimeAgentToolPolicyInstruction` value object를 tooling 도메인에 추가했다.
- `application/tool-runtime/tool-policy.ts`의 `agentToolPolicyInstructions(...)`는 기존 public surface와 instruction text shape을 유지하되, web/browser/file/shell/workspace edit/provider native tool 문구 판단을 tooling domain value object에 위임한다.
- 이전 slice의 `RuntimeAgentToolPolicyResolution`을 재사용해 instruction material이 항상 동일한 resolved policy semantics를 사용하도록 정리했다.

도메인 의미:

- agent runtime tool policy를 모델 실행 전에 어떤 실행 규칙 문구로 표현할지는 Runtime Capability/Tooling 도메인의 provider-neutral instruction material이다.
- application boundary는 instruction text를 요청할 뿐, policy field별 raw string comparison과 문구 선택을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 33 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 511 tests 통과

### Runtime Session: agent manifest asset entries

완료 내용:

- `RuntimeAgentManifestAssets`가 `skillManifestEntries()`, `mcpManifestEntries()`, `assistantHookManifestEntries()` read method를 제공하도록 확장했다.
- `chat-runtime-manifest.ts`는 agent skill/MCP/assistant hook refs를 manifest entry로 직접 map하지 않고 runtime-session domain read method를 사용하도록 정리했다.
- 기존 `ChatRuntimeManifestSnapshot.skills`, `mcps`, `assistantHooks`, `initScripts` output shape은 유지했다.

도메인 의미:

- agent가 제공하는 shorthand/explicit skill, MCP, assistant hook 선언을 runtime manifest entry로 표현하는 일은 Runtime Session 도메인의 manifest asset read material이다.
- application manifest builder는 전체 snapshot을 조립하되, asset source와 explicit ref fallback 규칙을 직접 반복하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-agent-manifest-assets.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 2 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 511 tests 통과

### Runtime Session: agent profile manifest entry

완료 내용:

- `RuntimeAgentProfileSummary.manifestEntry()` read method를 추가했다.
- `chat-runtime-manifest.ts`는 agent runtime profile summary의 loaded 여부, active team/project fallback, assigned work area, override/authenticated model count를 직접 조립하지 않고 runtime-session domain read material을 사용한다.
- 기존 `ChatRuntimeManifestSnapshot.agentProfile` output shape은 유지했다.

도메인 의미:

- 개인 agent runtime profile summary를 runtime manifest의 agent profile entry로 표현하는 일은 Runtime Session 도메인의 provider-neutral read material이다.
- application manifest builder는 전체 snapshot assembly에 집중하고, profile loaded/fallback/count projection 규칙을 직접 반복하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 4 tests 통과
- typecheck 통과
- full agent-runtime test 51 files / 511 tests 통과

### Runtime Session: handoff manifest entry

완료 내용:

- `RuntimeHandoffManifestMaterial` read material을 runtime-session 도메인에 추가했다.
- `chat-runtime-manifest.ts`는 handoff flow의 id, agent refs, spec, policy, confidence policy를 직접 manifest entry로 map하지 않고 runtime-session domain read material을 사용한다.
- 기존 `ChatRuntimeManifestSnapshot.handoff` output shape과 handoff가 있을 때 `policy` 객체를 포함하던 동작은 유지했다.

도메인 의미:

- handoff flow를 runtime manifest의 handoff entry로 표현하는 일은 Runtime Session 도메인의 provider-neutral read material이다.
- application manifest builder는 전체 snapshot assembly에 집중하고, handoff flow field flattening 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-handoff-manifest.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 3 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 514 tests 통과

### Runtime Material: empty handoff planning result

완료 내용:

- `HandoffPackagePlanningResult.empty()`를 handoff 도메인에 추가했다.
- handoff flow가 없을 때 application의 `HandoffPackagePlanBuilder.emptyOutput()`이 직접 빈 filtered refs, ready sufficiency, 0 budget summary를 조립하지 않고 domain planning result를 사용하도록 변경했다.
- 기존 `BuildHandoffContextPackagePlanOutput` shape과 no-handoff case의 의미는 유지했다.

도메인 의미:

- handoff material이 없는 경우에도 “계획할 handoff material이 없어서 빈 planning result를 반환한다”는 의미는 Runtime Material/Handoff 도메인의 read decision이다.
- application은 no-handoff output을 public inbound output으로 투영할 뿐, ready sufficiency와 budget count 기본값을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 18 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 515 tests 통과

### Runtime Capability: runtime policy hook requirement

완료 내용:

- `ToolCapabilityRuntimePolicyHookRequirement` value object를 tooling 도메인에 추가했다.
- `ToolCapabilityProvisioning.runtimePolicyHookLoads(...)`가 handoff 존재 여부, web/browser tool guard 필요 여부, workspace edit approval hook 필요 여부를 raw 조건으로 직접 판단하지 않고 domain requirement에 위임하도록 정리했다.
- 기존 runtime policy hook load 순서와 selected capability output은 유지했다.

도메인 의미:

- runtime policy hook을 어떤 상황에서 provision해야 하는지는 Runtime Capability/Tooling 도메인의 provider-neutral requirement material이다.
- provisioning은 hook load를 조립하되, “handoff package validation이 필요한가”, “tool guard가 필요한가”, “workspace edit approval validation이 필요한가”라는 판단을 domain-named 질문으로 표현한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 34 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 516 tests 통과

### Runtime Preparation: review package readiness value object

완료 내용:

- `RuntimePreparationReview.packageReadiness()` read method를 추가해 `RuntimePackageReadiness` value object를 직접 재사용할 수 있도록 했다.
- 기존 `RuntimePreparationReview.runtimePackageReadiness()` snapshot 반환 메서드는 유지하되, 새 value object read method를 통해 snapshot을 만들도록 정리했다.
- 기존 `RuntimePreparationReviewSnapshot.runtimePackageReadiness` output shape과 `RuntimePreparation.snapshot()` shape은 유지했다.

도메인 의미:

- runtime preparation review가 “runtime package를 준비할 수 있는가”를 답할 때 snapshot만 노출하지 않고, Runtime Preparation 도메인의 readiness value object를 그대로 제공할 수 있게 되었다.
- application 또는 다른 domain collaborator가 raw boolean/snapshot 재해석 대신 `RuntimePackageReadiness`의 도메인 질문을 사용할 수 있는 기반을 만든다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 28 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 516 tests 통과

### Dynamic Workflow: workflow need evidence material selection

완료 내용:

- `RuntimeWorkflowNeedEvidenceMaterial.fromOptional(...)` read material selector를 confidence 도메인에 추가했다.
- `dynamic-workflow-evidence-compiler.ts`의 로컬 `workflowEvidence ?? RuntimeWorkflowNeedEvidenceMaterial.from(...)` 판단을 도메인 value object 메서드로 이동했다.
- 기존 `DynamicWorkflowEvidenceCompiler` input/output contract와 role need compile 결과 shape은 유지했다.

도메인 의미:

- 동적 워크플로 판단에 사용할 workflow need evidence material을 “이미 준비된 material을 쓸지, confidence/runtime task profile에서 새로 만들지” 선택하는 일은 Dynamic Workflow collaboration을 지원하는 Confidence 도메인의 read material 판단이다.
- application evidence compiler는 rule 실행과 portfolio 조립에 집중하고, evidence material fallback 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 17 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 516 tests 통과

### Runtime Quality: observation profile selection

완료 내용:

- `QualityProfile.forDeclaration(...)` aggregate root factory method를 quality 도메인에 추가했다.
- `record-workflow-observation-use-case.ts`가 기존 profile 존재 여부와 신규 profile id 규칙을 직접 분기하지 않고, Quality aggregate root가 observation을 받을 declaration profile을 마련하도록 변경했다.
- 기존 `RecordWorkflowObservation` inbound contract, repository contract, `WorkflowQualityProfile` snapshot shape은 유지했다.

도메인 의미:

- workflow observation을 기록할 때 “기존 quality profile을 이어 쓸지, declaration용 profile을 새로 시작할지”는 Runtime Quality 도메인의 lifecycle entry 판단이다.
- application use-case는 profile을 load하고, aggregate root 협력에 observation 기록과 assessment를 위임한 뒤 저장하는 역할만 수행한다.

검증:

```sh
npm --prefix features/agent-runtime test -- quality-profile.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 14 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 517 tests 통과

### Runtime Observation: session output fallback selection

완료 내용:

- `RuntimeDriverSessionOutput.outputOr(...)` value object read method를 trace 도메인에 추가했다.
- `DefaultRuntimeDriverResultCollector`가 `output ? output : empty` 형태의 optional output 판단을 직접 하지 않고, session output value object에 fallback 선택을 위임하도록 변경했다.
- 기존 `AgentRuntimeDriverResult` output shape과 empty runtime output 의미는 유지했다.

도메인 의미:

- runtime driver event collection에서 “완성된 output이 있으면 사용하고, 없으면 fallback output을 사용한다”는 판단은 Runtime Observation/Trace 도메인의 session output read decision이다.
- application collector는 provider-neutral event를 수집하고 result shape으로 투영하는 역할만 수행한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 13 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 518 tests 통과

### Runtime Material: optional handoff plan manifest material

완료 내용:

- `HandoffPackagePlanManifest.fromOptionalPlan(...)` read material selector를 handoff 도메인에 추가했다.
- `ContextAssemblyManifestProjector`와 `RuntimeToolProjectionManifest.requiredApprovalsFor(...)`가 handoff plan snapshot 존재 여부를 직접 분기하고 `HandoffPackagePlan.fromSnapshot(...).manifest()`를 반복하지 않도록 정리했다.
- 기존 context assembly manifest projection, runtime tool projection, required approval output shape은 유지했다.

도메인 의미:

- application projection에서 필요한 “handoff plan이 있으면 manifest material을 사용하고, 없으면 handoff approval material을 비운다”는 판단은 Handoff/Runtime Material 도메인의 read material 선택이다.
- application은 manifest와 tool projection output을 조립할 뿐, handoff plan 복원 방식이나 manifest 생성 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 19 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 519 tests 통과

### Runtime Collaboration: workflow plan material

완료 내용:

- `CollaborationWorkflowPlanMaterial` value object를 runtime-collaboration 도메인에 추가했다.
- `Collaboration.workflowPlanMaterial()` read method를 추가해 workflow nodes, handoff links, rejected options를 plan projection용 material로 함께 제공하도록 했다.
- `DynamicWorkflowPlanProjector`가 `collaboration.workflowNodes()`, `collaboration.handoffLinks()`, `collaboration.rejectedOptions()`를 흩어 호출하지 않고 workflow plan material을 사용하도록 변경했다.
- 기존 `DynamicWorkflowPlan` output shape과 dynamic workflow planning public contract는 유지했다.

도메인 의미:

- collaboration root가 구성한 workflow를 application이 plan output으로 투영할 때 필요한 nodes, edges, rejected options는 Runtime Collaboration 도메인의 재사용 가능한 read material이다.
- application projector는 runtime collaboration 내부의 여러 read model을 직접 조합하지 않고, root aggregate가 제공하는 material을 사용해 public output을 만든다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 15 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 520 tests 통과

### Runtime Improvement: workflow improvement domain event material

완료 내용:

- `AppliedImprovementApplicationMaterial.workflowDeclarationImprovedEvents()` read method를 quality/improvement 도메인에 추가했다.
- `apply-improvement-use-case.ts`가 `WorkflowDeclarationImproved` event payload를 직접 조립하지 않고 domain material이 제공하는 event를 publish하도록 변경했다.
- 기존 `workflowImprovementEvents()` material, event publisher contract, `ApplyImprovement` outcome shape은 유지했다.

도메인 의미:

- improvement 적용 결과로 어떤 workflow domain event가 발생하는지는 Runtime Improvement/Quality 도메인의 application material이 답할 수 있는 read decision이다.
- application use-case는 event payload의 필드 조립을 소유하지 않고, 도메인이 제공한 event를 outbound publisher로 전달하는 역할만 수행한다.

검증:

```sh
npm --prefix features/agent-runtime test -- applied-improvement.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 8 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 520 tests 통과

### Runtime Quality: dashboard recent improvement material

완료 내용:

- `HarnessDashboardRecentImprovements.fromDashboard(...)` read material selector를 quality 도메인에 추가했다.
- `auto-apply-improvement-use-case.ts`가 dashboard snapshot 존재 여부를 직접 분기하고 improvement history를 복원하지 않고, domain material이 recent improvements를 제공하도록 변경했다.
- 기존 `AutoApplyImprovement` outcome shape과 dashboard repository contract는 유지했다.

도메인 의미:

- auto-apply 판단에 필요한 recent improvements는 dashboard snapshot이 있든 없든 Quality 도메인의 material로 정규화될 수 있다.
- application use-case는 dashboard optional handling을 소유하지 않고, auto-apply selection에 필요한 recent improvement records만 전달한다.

검증:

```sh
npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 3 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 520 tests 통과

### Runtime Material: optional handoff plan review material

완료 내용:

- `HandoffPackagePlanReview.fromOptionalPlan(...)` read material selector를 handoff 도메인에 추가했다.
- `runtime-task-profile-deriver.ts`가 handoff plan snapshot 존재 여부를 직접 분기하고 `HandoffPackagePlan.fromSnapshot(...).planReview()`를 반복하지 않도록 변경했다.
- 기존 runtime task profile derivation output shape은 유지했다.

도메인 의미:

- runtime task profile에 handoff carryover material을 반영할 때 필요한 “handoff plan이 있으면 review material을 사용하고, 없으면 handoff carryover를 비운다”는 판단은 Handoff/Runtime Material 도메인의 read material 선택이다.
- application deriver는 task profile input을 조립할 뿐, handoff plan 복원 방식이나 review 생성 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 20 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 521 tests 통과

### Runtime Quality: optional dashboard improvement selection material

완료 내용:

- `HarnessDashboardImprovementSelection.fromDashboard(...)`와 `none(...)` read material selector를 quality 도메인에 추가했다.
- `rollback-improvement-use-case.ts`가 dashboard snapshot 존재 여부를 직접 분기하고 `HarnessDashboard.rehydrate(...).appliedImprovementSelection(...)`를 반복하지 않도록 변경했다.
- 기존 `RollbackImprovement` outcome shape과 dashboard repository contract는 유지했다.

도메인 의미:

- rollback 대상 applied improvement를 선택할 때 “dashboard가 있으면 dashboard selection을 사용하고, 없으면 빈 selection으로 정규화한다”는 판단은 Runtime Quality 도메인의 read material 선택이다.
- application use-case는 applied improvement selection을 받아 rollback restoration을 실행할지 결정하고 저장소에 반영하는 역할만 수행한다.

검증:

```sh
npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 4 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 522 tests 통과

### Runtime Observation: preparation trace timeline material

완료 내용:

- `RuntimePreparationTraceTimeline` trace domain material을 추가했다.
- preparation trace item 누적, optional trace item 기록, evidence trail 생성을 timeline material이 소유하도록 했다.
- `runtime-preparation-trace-projector.ts`가 raw trace item array를 직접 조작하거나 optional trace item 존재 여부를 직접 분기하지 않고 timeline material을 사용하도록 변경했다.
- 기존 `RuntimePreparationTraceItem` output shape과 `RuntimePreparationTraceEvidenceTrail` evidence shape은 유지했다.

도메인 의미:

- runtime preparation trace를 순서대로 기록하고 evidence trail로 읽는 일은 Runtime Observation/Trace 도메인의 material 협력이다.
- application projector는 preparation event 순서를 조립할 뿐, optional trace item 기록 방식이나 evidence trail 생성 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 19 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 523 tests 통과

### Runtime Observation: continuation driver event material

완료 내용:

- `RuntimeDriverContinuationEvents` trace domain material을 추가했다.
- `DefaultRuntimeDriverInitialEventProjector`가 continuation state 존재 여부를 직접 분기하지 않고 domain material이 provider-neutral runtime driver event를 제공하도록 변경했다.
- 기존 `continuation_loaded` driver event shape과 initial runtime driver event projection contract는 유지했다.

도메인 의미:

- runtime driver 초기 event에서 continuation state를 provider-neutral observation event로 투영하는 일은 Runtime Observation/Trace 도메인의 material 협력이다.
- application projector는 driver selected, manifest, context assembly, tool projection 같은 초기 event 순서를 조립하고, continuation event 생성 규칙은 trace domain material에 위임한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 14 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 524 tests 통과

### Runtime Quality: optional dashboard improvement recording material

완료 내용:

- `HarnessDashboardImprovementRecording.fromDashboard(...)` read material selector를 quality 도메인에 추가했다.
- `apply-improvement-use-case.ts`가 dashboard snapshot 존재 여부를 직접 분기하지 않고, domain material이 제공하는 dashboard update 목록만 저장하도록 변경했다.
- 기존 improvement recording behavior, dashboard repository contract, `ApplyImprovement` outcome shape은 유지했다.

도메인 의미:

- improvement 적용 이후 “기존 dashboard가 있으면 recent improvement를 기록하고, 없으면 기록할 dashboard update가 없다”는 판단은 Runtime Quality/Improvement 도메인의 read material 선택이다.
- application use-case는 improvement 적용 결과를 저장소에 반영할 뿐, dashboard optional handling과 recent improvement 기록 규칙을 직접 소유하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts applied-improvement.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 13 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 525 tests 통과

### Runtime Quality: optional auto-apply profile selection material

완료 내용:

- `AutoApplyImprovementSelection.fromOptionalProfile(...)`와 `AutoApplyImprovementSelectionOutcome.empty()`를 quality 도메인에 추가했다.
- `auto-apply-improvement-use-case.ts`가 quality profile 존재 여부를 직접 분기하지 않고, domain selection이 빈 auto-apply outcome으로 정규화하도록 변경했다.
- 기존 `AutoApplyImprovement` outcome shape, profile repository contract, proposal selection behavior는 유지했다.

도메인 의미:

- auto-apply 대상 quality profile이 없을 때 “적용하거나 건너뛸 proposal이 없다”는 판단은 Runtime Quality/Improvement 도메인의 selection material이다.
- application use-case는 profile을 load하고 selection result를 실행할 뿐, profile absence를 business outcome으로 직접 해석하지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- auto-apply-improvement-selection.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 5 tests 통과
- typecheck 통과
- full agent-runtime test 52 files / 526 tests 통과

### Runtime Capability: executable model selection material

완료 내용:

- `ExecutableModelSelection` read material을 `execution-configuration` 도메인에 추가했다.
- provider 후보 정렬, credential alias matching, connection materialization, model candidate selection, provider별 failure material 보존을 하나의 domain selection으로 표현했다.
- `model-settings-resolver.ts`는 provider/credential/model/connection 판단을 직접 수행하지 않고, `ExecutableModelSelection` snapshot을 기존 `ModelSettingsResolution` public contract로 변환하도록 정리했다.
- 기존 `resolveExecutableModel(...)` API, `ExecutableModelConfig`, failure reason/message contract는 유지했다.

도메인 의미:

- “어떤 provider/model/connection 조합이 실행 가능한가”는 Runtime Capability/Execution Configuration 도메인의 selection material이다.
- application model resolver는 실행 가능한 모델 판단을 소유하지 않고, 외부 adapter가 사용하던 application contract shape만 보존한다.
- provider/framework concrete driver 선택은 여전히 adapter/application 경계에 남겨두고, domain은 SDK/CLI 구현체를 알지 않는다.

검증:

```sh
npm --prefix features/agent-runtime test -- executable-model-resolution.test.ts model-settings-resolver.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 6 tests 통과
- typecheck 통과
- full agent-runtime test 54 files / 532 tests 통과

### Runtime Quality: applied improvement rollback settlement material

완료 내용:

- `HarnessDashboardImprovementRollback`을 quality 도메인에 추가했다.
- `HarnessDashboardImprovementSelection.rollbackRestoration(...)`을 통해 dashboard selection이 rollback settlement로 이어지도록 했다.
- `rollback-improvement-use-case.ts`가 applied improvement 존재 여부를 직접 분기하지 않고, domain settlement가 제공하는 restoration 목록과 `rolledBack()` 결과를 사용하도록 변경했다.
- 기존 rollback repository write order, `RollbackOutcome` shape, `AppliedImprovementRollbackPlan` behavior는 유지했다.

도메인 의미:

- “rollback 대상 applied improvement가 없으면 rollback이 수행되지 않고, 있으면 workflow/agent/profile 복원 material을 만든다”는 판단은 Runtime Quality/Improvement 도메인의 settlement material이다.
- application use-case는 rollback restoration을 저장소에 반영할 뿐, missing selection을 business outcome으로 직접 해석하지 않는다.
- dashboard selection은 applied improvement record를 외부에 던져 주는 역할에 머물지 않고, rollback 협력으로 이어지는 도메인 entry를 제공한다.

검증:

```sh
npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts applied-improvement.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 14 tests 통과
- typecheck 통과
- full agent-runtime test 54 files / 533 tests 통과

### Runtime Observation: handoff preparation trace section

완료 내용:

- `HandoffTraceSection` application collaborator를 추가했다.
- `runtime-preparation-trace-projector.ts`가 handoff evidence gate 호출, reload request trace 기록, handoff summary trace 기록 순서를 직접 소유하지 않고 section collaborator에 위임하도록 정리했다.
- `RuntimePreparationTrace`와 `RuntimePreparationTraceTimeline` domain material에는 inbound port 호출을 추가하지 않았다.
- 기존 `RuntimePreparationTraceItem[]` output shape, handoff evidence gate input shape, handoff reload trace 기록 순서는 유지했다.

도메인/경계 의미:

- handoff trace item 생성은 여전히 Runtime Observation/Trace domain material이 담당한다.
- `EvaluateHandoffEvidenceGate` 호출은 application orchestration 책임으로 남겼다.
- projector는 preparation trace의 전체 순서를 조립하고, handoff 관련 세부 순서는 `HandoffTraceSection`이 담당한다.
- 이 slice는 새 domain model을 추가하지 않고 application collaborator로 비대한 orchestration block을 분리한 작업이다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-preparation-trace-section.test.ts runtime-preparation-trace.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 21 tests 통과
- typecheck 통과
- full agent-runtime test 55 files / 535 tests 통과

### Runtime Material: handoff planning session material

완료 내용:

- `HandoffPlanningSession`, `HandoffPlanningOutcome`, `HandoffMaterialization`을 handoff domain material로 추가했다.
- `HandoffPackagePlanBuilder`가 handoff flow 존재 여부를 직접 empty output으로 해석하지 않고, domain session outcome을 application inbound output shape으로 변환하도록 정리했다.
- `HandoffContextPackageMaterializer`가 optional handoff plan 분기를 직접 처리하지 않고, `HandoffMaterialization.fromOptionalPlan(...)`이 제공하는 package material을 사용하도록 변경했다.
- 기존 `BuildHandoffContextPackagePlanOutput`, `HandoffContextPackage` output shape, `HandoffPackagePlan` 생성 및 materialization behavior는 유지했다.

도메인/경계 의미:

- “handoff flow가 없으면 빈 planning outcome이고, 있으면 plan/result를 함께 제공한다”는 판단은 Runtime Material/Handoff domain material이다.
- application은 `CreateContextAssemblyPlanInput`과 inbound DTO를 domain create input으로 변환하고, domain outcome을 기존 port output으로 변환한다.
- handoff domain은 `chat-runtime-assembly` 타입과 inbound port 타입을 import하지 않는다.
- materialization package id, budget expected usage, compact ratio는 기존 application assembly 값에서 domain materialization input으로 전달된다.

검증:

```sh
npm --prefix features/agent-runtime test -- handoff-package.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 21 tests 통과
- typecheck 통과
- full agent-runtime test 55 files / 536 tests 통과

### Runtime Governance: runtime policy hook dispatch material

완료 내용:

- `PolicyHookDecision`과 `PolicyHookDispatch`를 decision-gate domain material로 추가했다.
- runtime policy hook event, decision kind, trace labels, dispatch summary count를 provider-neutral governance material로 표현했다.
- `runtime-policy-hooks.ts`가 hook dispatch summary count를 직접 계산하지 않고 `PolicyHookDispatch` summary를 사용하도록 변경했다.
- 기존 `RuntimePolicyHookEvent`, `RuntimePolicyHookDecision`, `RuntimePolicyHookResult`, `RuntimePolicyHookDispatchSummary` public type shape은 유지했다.

도메인/경계 의미:

- “hook decision 목록을 block/warn/modify count와 hook dispatch summary로 해석한다”는 판단은 Runtime Governance/Decision Gate 도메인의 material이다.
- elapsed time 측정은 side effect이므로 application dispatch에서 계산해 domain material에 전달한다.
- `AgentToolPlanItem`, `AgentToolResult`, `blockedToolResult(...)`는 application/tool-runtime output adapter이므로 domain으로 이동하지 않았다.
- event별 guard 실행 순서와 tool result 변환은 application orchestration으로 남겼다.

검증:

```sh
npm --prefix features/agent-runtime test -- decision-gate.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 74 tests 통과
- typecheck 통과
- full agent-runtime test 55 files / 537 tests 통과

### Runtime Collaboration: mission workflow plan generation result material

완료 내용:

- `WorkflowPlanGenerationResult`를 workflow-declaration domain material로 추가했다.
- `WorkflowPlanFallback`을 workflow-declaration domain material로 추가했다.
- `generate-workflow-plan-use-case.ts`가 AI structured output body를 `WorkflowPlan`으로 직접 merge하지 않고, domain material에 mission id, generated at, source를 부여하도록 정리했다.
- 기존 `buildFallbackPlan(...)` export는 compatibility wrapper로 유지하고, fallback step 생성 판단은 domain material에 위임했다.
- use-case는 AI 호출, retry, timestamp 생성, output projection 책임을 유지하고, 생성된 plan identity material 조립은 domain value object에 위임했다.
- 기존 `WorkflowPlan` public output shape과 retry behavior는 유지했다.

도메인/경계 의미:

- “LLM이 생성한 workflow plan body에 mission identity와 generation source를 붙여 완성된 plan으로 읽는다”는 판단은 `workflow-declaration` 도메인의 read material이다.
- “LLM을 명시적으로 사용하지 않는 fallback plan을 suggested agent kind와 approval policy로 구성한다”는 판단도 `workflow-declaration` 도메인 material이다.
- `WorkflowPlanGenerationResult`는 SDK/provider detail을 알지 않고, structured output body와 runtime mission identity material만 다룬다.
- `WorkflowPlanFallback`은 현재 fallback role 선택, agent id fallback, trigger/gate 선택 behavior를 유지하되, application use-case가 이를 직접 계산하지 않도록 한다.
- application use-case는 outbound `WorkflowAIClient`와 schema 호출을 계속 소유한다.
- snapshot은 steps, `parallelWith`, risks, warnings를 defensive copy하여 source/read mutation으로부터 domain material을 보호한다.

검증:

```sh
npm --prefix features/agent-runtime test -- mission-workflow-plan.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 8 tests 통과
- typecheck 통과
- full agent-runtime test 56 files / 555 tests 통과

### Runtime Collaboration: dynamic workflow planned output material

완료 내용:

- `DynamicWorkflowPlanDraft`를 workflow-declaration domain material로 추가했다.
- `DynamicWorkflowPlanProjector`가 rationale text와 execution policy snapshot을 직접 조립하지 않고, domain material에 planned workflow output 조립을 위임하도록 정리했다.
- trigger/decision 선택, evidence compilation, collaboration planning orchestration은 application에 남겼다.
- 기존 `DynamicWorkflowPlan` public output shape, plan status, node/edge/rejected option projection behavior는 유지했다.

도메인/경계 의미:

- “collaboration read material, governance decision, spawn budget, confidence posture를 planned workflow output으로 읽는다”는 판단은 `workflow-declaration` 도메인 material이다.
- `DynamicWorkflowPlanDraft`는 SDK/provider/framework detail을 알지 않고, provider-neutral workflow node/edge/rejection material과 policy value object만 다룬다.
- application projector는 request id, selected trigger/decision, collaboration material을 domain material에 전달하는 얇은 projection boundary가 됐다.
- snapshot은 nodes, required context kinds, edges, rejected options, policy를 defensive copy하여 source/read mutation으로부터 planned output material을 보호한다.

검증:

```sh
npm --prefix features/agent-runtime test -- dynamic-workflow-planning-policy.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 64 tests 통과
- typecheck 통과
- full agent-runtime test 56 files / 557 tests 통과

### Runtime Collaboration: dynamic workflow role need portfolio source merge

완료 내용:

- `DynamicWorkflowRoleNeedPortfolioSource`와 `DynamicWorkflowRoleNeedPortfolio.fromSources(...)`를 confidence domain material로 추가했다.
- `DynamicWorkflowRoleNeedPortfolio.asSource()`를 추가해 rule 결과 병합 material을 defensive read로 제공하도록 했다.
- `dynamic-workflow-evidence-compiler.ts`가 여러 rule 결과를 직접 loop로 `acceptAll(...)`하지 않고, domain portfolio source merge에 위임하도록 정리했다.
- 기존 `DynamicWorkflowEvidenceCompiler.compile(...)` output shape과 role 중복 제거/required priority behavior는 유지했다.

도메인/경계 의미:

- “여러 evidence rule 결과를 하나의 role need portfolio로 합치고, 같은 role에서는 required 우선순위를 보존한다”는 판단은 Runtime Collaboration/Confidence 도메인의 reusable material이다.
- application compiler는 rule 실행 순서와 policy input 조립을 유지하지만, role need 병합 판단은 domain portfolio가 소유한다.
- portfolio source와 snapshot은 evidence ids, required capabilities, required context kinds를 defensive copy하여 read mutation으로부터 보호한다.

검증:

```sh
npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 2 files / 63 tests 통과
- typecheck 통과
- full agent-runtime test 56 files / 558 tests 통과

### Runtime Capability: runtime policy hook load set material

완료 내용:

- `ToolCapabilityRuntimePolicyHookLoadSet`을 tooling domain material로 추가했다.
- `ToolCapabilityRuntimePolicyHookRequirement`가 판단한 workspace root, handoff package, tool guard, workspace edit approval, output contract validation 필요성을 hook load 목록으로 읽는 책임을 새 VO가 담당하도록 정리했다.
- `ToolCapabilityProvisioning.runtimePolicyHookLoads(...)`는 hook push 분기와 load shape 조립을 직접 수행하지 않고, requirement material을 load set material로 변환한 결과만 사용한다.
- 기존 provisioning output shape, runtime policy hook 이름/이벤트/순서, selected capability projection behavior는 유지했다.

도메인/경계 의미:

- “runtime capability provisioning에서 어떤 builtin guardrail hook load가 선택되는가”는 Runtime Capability 도메인의 provider-neutral read material이다.
- hook 실행, elapsed time 측정, blocked tool result 생성, SDK/CLI projection은 domain으로 옮기지 않는다.
- `ToolCapabilityRuntimePolicyHookLoadSet.loads()`는 defensive copy를 반환해 caller mutation으로부터 domain material을 보호한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 38 tests 통과
- typecheck 통과
- full agent-runtime test 56 files / 564 tests 통과

### Runtime Capability: native tool load set material

완료 내용:

- `ToolCapabilityNativeToolLoadSet`을 tooling domain material로 추가했다.
- `NativeToolCapabilityPolicy`에서 web fetch, browser fetch, workspace edit builtin tool load를 선택하는 책임을 새 VO가 담당하도록 정리했다.
- `ToolCapabilityProvisioning.toolLoads(...)`는 tool policy별 `items.push(...)` 분기를 직접 수행하지 않고, native tool load set material을 읽도록 변경했다.
- 기존 provisioning output shape, builtin tool id/name/capability/reason/status, workspace edit approval behavior는 유지했다.

도메인/경계 의미:

- “tool policy가 어떤 provider-neutral builtin native tool load를 노출하는가”는 Runtime Capability 도메인의 reusable read material이다.
- OpenAI/Strands/CLI native tool registration, env projection, provider command detail은 domain으로 옮기지 않는다.
- `ToolCapabilityNativeToolLoadSet.loads()`는 defensive copy를 반환해 caller mutation으로부터 domain material을 보호한다.

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

검증 결과:

- focused test 1 file / 39 tests 통과
- typecheck 통과
- full agent-runtime test 56 files / 565 tests 통과

## 다음 모델 변경 제안

아래 항목은 단순한 application 분기 제거로 처리하지 않는다.
현재 코드가 inbound port, application DTO, provider/runtime projection, tool result adapter와 얽혀 있기 때문에
그대로 domain으로 이동하면 `domain-collaboration-refactor` skill의 stop condition을 위반할 수 있다.

따라서 다음 구현에 들어가기 전에 먼저 모델 경계를 다음처럼 정리한다.

### 1. Runtime Policy Dispatch 협력

현재 위치:

- `features/agent-runtime/application/runtime-policy-hooks.ts`

문제:

- `dispatchRuntimePolicyHooks(...)`가 `before_subagent_start`, `before_tool_use`, `after_tool_result`를 직접 분기한다.
- handoff readiness, tool input guard, tool result guard, hook dispatch summary, blocked tool result 생성이 한 함수에 섞여 있다.
- `blockedToolResult(...)`는 application/tool-runtime output adapter 성격이 있으므로 domain으로 이동하면 안 된다.

모델 변경 방향:

- domain은 hook dispatch의 판단 material만 표현한다.
- application은 event별 dispatcher를 조합하고 tool-runtime output shape을 만든다.
- `Runtime Governance` 또는 `Execution Configuration` 내에 다음 도메인 개념을 둔다.

후보 객체:

| 객체                       | 역할                       | 책임                                                           |
| -------------------------- | -------------------------- | -------------------------------------------------------------- |
| `PolicyHookEvent`          | VO                         | runtime lifecycle event를 provider-neutral하게 표현한다.       |
| `PolicyHookDecision`       | VO                         | allow/block/modify/warn 판단과 reason, trace label을 보존한다. |
| `PolicyHookDispatch`       | VO                         | event에 대해 실행된 hook decision 목록과 summary를 제공한다.   |
| `PolicyHookDispatchPolicy` | Policy                     | decision 목록을 blocked/warning/modified count로 해석한다.     |
| `SubagentStartGate`        | Domain service 또는 Policy | handoff start permission을 hook decision으로 변환한다.         |
| `ToolUseGate`              | Domain service 또는 Policy | tool input guard decision을 hook decision으로 변환한다.        |
| `ToolResultGate`           | Domain service 또는 Policy | tool result guard decision을 hook decision으로 변환한다.       |

유지할 경계:

- domain은 `AgentToolResult`, `AgentToolPlanItem` concrete output adapter를 소유하지 않는다.
- tool result를 blocked result로 바꾸는 일은 application/tool-runtime에 남긴다.
- hook elapsed time 측정은 side effect이므로 application dispatch에 남긴다.

구현 slice:

1. `PolicyHookDecision`과 `PolicyHookDispatch`를 domain value object로 추가한다.
2. 기존 hook result summary 계산을 domain policy로 이동한다.
3. `runtime-policy-hooks.ts`는 event별 guard 실행 후 domain dispatch material을 application output으로 변환한다.
4. focused test는 기존 `chat-runtime-context.test.ts` hook dispatch case와 새 domain test를 함께 실행한다.

### 2. Runtime Capability Projection 경계 재정의

현재 위치:

- `features/agent-runtime/application/runtime-tool-projection.ts`

문제:

- `RuntimeToolProjectionManifest`가 사실상 Runtime Capability 도메인 객체처럼 행동한다.
- 그러나 `ExecutionSurface`, `WorkflowAIToolPolicy`, `ChatRuntimeManifestSnapshot`, env var, SDK/CLI instruction projection이 한 클래스에 섞여 있다.
- 그대로 domain으로 옮기면 provider/framework detail과 env projection이 domain에 들어간다.

모델 변경 방향:

- provider-neutral capability 판단과 projection output adapter를 분리한다.
- `tooling` domain은 skill, MCP, native tool, required approval, capability access를 판단한다.
- application은 domain material을 받아 SDK/CLI/env/instruction text로 투영한다.

후보 객체:

| 객체                            | 역할                                | 책임                                                                         |
| ------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------- |
| `CapabilityProjection`          | VO                                  | skill, MCP, native tool projection의 provider-neutral snapshot을 제공한다.   |
| `CapabilityProjectionManifest`  | Aggregate read material             | assembly plan에서 capability projection과 approval refs를 만든다.            |
| `CapabilityApprovalExposure`    | VO                                  | tool/skill/MCP/handoff approval requirement를 provider-neutral하게 설명한다. |
| `CapabilityInstructionMaterial` | VO 또는 application projector input | provider-neutral instruction line 재료를 제공한다.                           |

유지할 경계:

- `COLLAB_RUNTIME_*` env 생성은 application projection에 남긴다.
- SDK/CLI surface별 instruction text는 application 또는 adapter에 남긴다.
- MCP server command, process transport, provider native tool registration은 domain으로 이동하지 않는다.

구현 slice:

1. `RuntimeToolProjectionManifest` 내부의 provider-neutral fields를 `tooling` domain material로 추출한다.
2. application manifest는 domain material을 감싸 env/instruction으로 변환한다.
3. optional projection helpers는 domain이 아니라 application facade compatibility로 남긴다.
4. `runtime-tool-projection.test.ts`와 tooling domain test를 함께 검증한다.

### 3. Handoff Planning Session 협력

현재 위치:

- `features/agent-runtime/application/handoff-package-planning.ts`

문제:

- handoff flow가 없으면 empty output, 있으면 plan/materialization을 만드는 판단이 application builder에 남아 있다.
- 이미 `HandoffPackagePlan`, `HandoffContextLoadSet`, `HandoffContinuationReview`, `HandoffPackagePlanningMaterial`이 있지만,
  inbound port output shape과 `chat-runtime-assembly` 타입이 builder에 결합되어 있다.
- domain으로 그대로 이동하면 application DTO를 handoff domain이 알게 된다.

모델 변경 방향:

- handoff 존재 여부와 planning material 생성을 `Runtime Material`/`Handoff` 협력으로 표현한다.
- application은 assembly input을 domain create input으로 변환하고, domain output을 inbound output shape으로 변환한다.

후보 객체:

| 객체                     | 역할                                   | 책임                                                                              |
| ------------------------ | -------------------------------------- | --------------------------------------------------------------------------------- |
| `HandoffPlanningSession` | Aggregate root 또는 collaboration root | handoff flow 유무, context load, continuation, reload material을 조합한다.        |
| `HandoffPlanningOutcome` | VO                                     | plan, continuation review, filtered refs, sufficiency, budget summary를 제공한다. |
| `HandoffMaterialization` | VO                                     | materialize 가능한 handoff plan과 package ref를 제공한다.                         |

유지할 경계:

- `BuildHandoffContextPackagePlanOutput`은 application inbound contract로 유지한다.
- `HandoffContextPackage` output shape은 application assembly contract로 유지한다.
- domain은 `chat-runtime-assembly` 타입을 import하지 않는다.

구현 slice:

1. `HandoffPlanningOutcome.empty()`와 `HandoffPlanningSession.fromOptionalFlow(...)`를 추가한다.
2. `HandoffPackagePlanBuilder`는 session outcome을 port output으로 변환한다.
3. materializer는 `HandoffMaterialization.fromOptionalPlan(...)`을 사용해 undefined 분기를 제거한다.
4. `handoff-package.test.ts`와 관련 use-case test를 함께 검증한다.

### 4. Preparation Trace Section 분리

현재 위치:

- `features/agent-runtime/application/runtime-preparation-trace-projector.ts`

문제:

- trace timeline 기록은 domain material로 옮겨졌지만, handoff evidence gate 호출 순서가 projector에 남아 있다.
- evidence gate는 inbound port이므로 domain trace 객체가 직접 호출하면 안 된다.
- 단순히 handoff trace block을 domain으로 옮기면 port 호출과 trace material 생성이 섞인다.

모델 변경 방향:

- trace domain은 trace item material과 timeline만 책임진다.
- application은 handoff evidence gate 호출 순서를 orchestration으로 유지한다.
- 다만 handoff 관련 trace section 조립은 작은 application collaborator로 분리해서 projector 비대를 줄인다.

후보 객체:

| 객체                       | 역할                     | 책임                                                                                                   |
| -------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `PreparationTraceSection`  | application collaborator | 특정 preparation section을 timeline에 기록한다.                                                        |
| `HandoffTraceSection`      | application collaborator | handoff package trace, evidence gate, reload request trace, handoff summary trace를 순서대로 기록한다. |
| `PreparationTraceTimeline` | domain material          | trace item 누적과 evidence trail 생성을 제공한다.                                                      |

유지할 경계:

- `EvaluateHandoffEvidenceGate` 호출은 application collaborator에 남긴다.
- `RuntimePreparationTrace`는 port를 알지 않는다.
- trace output shape은 `RuntimePreparationTraceItem[]`로 유지한다.

구현 slice:

1. `HandoffTraceSection` application collaborator를 추가한다.
2. `runtime-preparation-trace-projector.ts`는 section collaborator를 호출하는 얇은 순서 조립자로 줄인다.
3. domain trace 객체에는 port 호출을 추가하지 않는다.
4. `runtime-preparation-trace.test.ts`와 projector focused test를 함께 검증한다.

### 모델 변경 승인 후 실행 순서

다음 순서로 진행한다.

1. `Preparation Trace Section` 분리 — 완료
   - domain 경계를 흔들지 않고 application orchestration을 얇게 만들 수 있다.
   - port 호출 위치를 유지하므로 가장 안전하다.
2. `Handoff Planning Session` — 완료
   - handoff optional planning을 domain material로 표현하되, DTO 변환은 application에 둔다.
3. `Runtime Policy Dispatch` — 완료
   - hook event dispatch를 다형화하되, blocked tool result 생성은 application에 둔다.
4. `Runtime Capability Projection` — 완료
   - provider-neutral capability material과 SDK/CLI/env projection 경계를 분리했다.

각 단계에서 public inbound/read-model/composition contract가 바뀌면 구현을 멈추고 별도 proposal을 작성한다.

### Runtime Capability: agent artifact reference set material

진행 내용:

- `ToolCapabilityAgentReferenceSet`을 tooling domain material로 추가했다.
- agent artifact의 `skillRefs`, `mcpRefs`, `assistantHookRefs`가 있으면 명시 ref를 우선하고, 없으면 `skills`, `mcps`, `assistantHooks` 이름 목록을 fallback ref로 정규화한다.
- `ToolCapabilityProvisioning`이 private fallback 함수로 agent 참조를 직접 계산하지 않고, `ToolCapabilityAgentReferenceSet`이 제공하는 domain material을 사용하도록 정리했다.
- skill, MCP, assistant hook ref 반환값은 defensive copy를 제공해 caller mutation으로부터 domain material을 보호한다.
- provider, SDK, CLI, filesystem projection은 추가하지 않았고 tooling domain 내부의 provider-neutral material 정리에만 한정했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `tool-capability-set.test.ts`: 1 file / 41 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 567 tests passed

### Runtime Observation: stream completion output material

진행 내용:

- `RuntimeDriverEventProjection.fromStreamEvent(...)`가 completed stream output을 truthy 조건으로 직접 판단하지 않도록 정리했다.
- `RuntimeDriverStreamCompletion`이 completed event 여부와 output event 생성을 표현하도록 `outputEvent(...)` 행위를 추가했다.
- completed output은 `undefined`일 때만 absent로 보고, 빈 문자열, `false`, `0` 같은 유효한 output은 `output_created` 이벤트로 보존한다.
- output cloning은 기존 projection clone 규칙을 유지해 caller mutation으로부터 runtime observation material을 보호한다.
- provider, SDK, CLI 이벤트 contract는 변경하지 않았고 Runtime Observation 도메인 내부 projection material 책임만 조정했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-driver-event-projection.test.ts`: 1 file / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 567 tests passed

### Runtime Observation: handoff reload event intention methods

진행 내용:

- `RuntimeDriverHandoffEvents.events()`가 materialized handoff package와 deferred reload plan 분기를 직접 펼치지 않도록 정리했다.
- materialized package event, loaded reload event, deferred reload event 판단을 intention-revealing private method로 분리했다.
- handoff package snapshot과 reload plan은 지역 material로 명시적으로 넘겨 TypeScript narrowing과 clone 경계를 유지했다.
- `HandoffPackage` transfer observation과 `HandoffReloadPlanPolicy` 판단은 기존 domain collaborator를 그대로 사용하고, provider/framework/event adapter contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-driver-event-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-driver-event-projection.test.ts`: 1 file / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 567 tests passed

### Runtime Collaboration: registered agent selection material

진행 내용:

- `CollaborationRegisteredAgentSelection`을 runtime-collaboration domain material로 추가했다.
- `RegisteredCoveragePolicy`가 선택한 candidate score와 실제 agent catalog lookup을 `DefaultCollaborationPlanning`이 raw optional 조합으로 직접 처리하지 않고, domain material이 `selected()`, `selectedCandidate()`, `agent()`, `rejectionReason()`으로 설명하도록 정리했다.
- 선택된 candidate score와 agent candidate는 defensive copy를 반환해 caller mutation으로부터 planning material을 보호한다.
- selected candidate가 존재하지만 agent catalog에 실제 agent가 없는 경우를 selected 상태로 취급하지 않고 명시적인 rejection reason으로 표현한다.
- collaboration aggregate transition, policy threshold, spawn budget, dynamic fallback behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-collaboration.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 569 tests passed

### Runtime Collaboration: primary agent coverage material

진행 내용:

- `CollaborationPrimaryAgentCoverage`를 runtime-collaboration domain material로 추가했다.
- `PrimaryCoveragePolicy`가 만든 decision을 planning service가 raw boolean으로 납작하게 다루지 않고, domain material이 `coversNeed()`, `rejectionReason()`, `snapshot()`으로 설명하도록 정리했다.
- `DefaultCollaborationPlanning`의 primary coverage 판단은 기존 coverage service와 policy를 그대로 사용하되, 최종 판단 material을 통해 companion 필요 여부를 읽도록 변경했다.
- primary coverage threshold, registered selection, spawn budget, dynamic fallback behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-collaboration.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 570 tests passed

### Runtime Collaboration: companion capacity material

진행 내용:

- `CollaborationCompanionCapacity`를 runtime-collaboration domain material로 추가했다.
- `SpawnBudgetPolicy`가 만든 decision을 planning service가 직접 raw 분기로 읽지 않고, domain material이 `canAcceptCompanion()`과 `rejectionReason()`으로 설명하도록 정리했다.
- `DefaultCollaborationPlanning`의 spawn budget 차단 동작과 rejection reason fallback은 유지했다.
- primary coverage, registered selection, dynamic fallback behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-collaboration.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 571 tests passed

### Execution Configuration: approval exposure refs material

진행 내용:

- `ConfigurationGrants`가 approval-required grant를 count로만 표현하지 않고 `approvalRequiredGrantRefs()`로 domain material을 제공하도록 확장했다.
- `ConfigurationApprovals`가 open approval을 count로만 표현하지 않고 `openApprovalGrantRefs()`로 domain material을 제공하도록 확장했다.
- `ConfigurationGrantsSnapshot`과 `ConfigurationApprovalsSnapshot`에 각각 approval-required/open grant refs를 포함해 projection material이 승인 관련 협력 대상을 직접 설명할 수 있게 했다.
- grant/approval aggregate transition, boundary validation, approval requirement 판단은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-configuration.test.ts`: 1 file / 27 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 571 tests passed

### Execution Configuration: missing approval compatibility material

진행 내용:

- `ConfigurationMissingApprovalReasons`를 execution-configuration domain material로 추가했다.
- `DefaultExecutionConfigurationCompatibilityPolicy`가 configuration snapshot의 approvals를 직접 `filter/map`으로 처리하지 않고, missing approval material이 제공하는 `present()`와 `reasons()`를 읽도록 정리했다.
- missing approval reasons는 defensive copy를 반환해 caller mutation으로부터 compatibility material을 보호한다.
- compatibility decision, approval snapshot contract, configuration aggregate transition은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-configuration.test.ts`: 1 file / 27 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 571 tests passed

### Runtime Governance: gate requirement and revision refs material

진행 내용:

- `GateRequirements`가 open blocking requirement를 count로만 표현하지 않고 `openBlockingRequirementRefs()`로 domain material을 제공하도록 확장했다.
- `GateRevisions`가 evidence-backed revision을 count로만 표현하지 않고 `evidenceBackedRevisionRefs()`로 domain material을 제공하도록 확장했다.
- `GateRequirementsSnapshot`과 `GateRevisionsSnapshot`에 각각 open blocking requirement refs와 evidence-backed revision refs를 포함해 governance 협력 대상을 직접 설명할 수 있게 했다.
- gate aggregate transition, requirement fulfillment, revision evidence invariant, decision/progress 판단은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`: 1 file / 29 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 571 tests passed

### Runtime Preparation: package acceptance review material

진행 내용:

- `PreparationPackageAcceptanceReview`를 runtime-preparation domain material로 추가했다.
- `DefaultPreparationPackagePolicy`가 issue/state/material snapshot을 직접 `some`, `map`, `state.kind`, material presence 분기로 펼치지 않고, package acceptance review가 제공하는 도메인 질문을 읽도록 정리했다.
- blocking issue, state readiness, required configuration presence 판단의 기존 결과와 decision kind는 유지했다.
- issue summary와 snapshot은 defensive copy를 반환해 caller mutation으로부터 acceptance review material을 보호한다.
- runtime preparation aggregate transition, material attachment invariant, package readiness snapshot contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 30 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 572 tests passed

### Runtime Collaboration: workflow step references material

진행 내용:

- `WorkflowStepReferences`를 runtime-collaboration domain material로 추가했다.
- `WorkflowComposition.from(...)`이 step count, primary step 존재 여부, link target 검증을 직접 컬렉션 분기로 계산하지 않고, workflow step reference material의 도메인 질문을 읽도록 정리했다.
- step ref material은 입력 ref를 복사해 caller mutation으로부터 composition 판단을 보호한다.
- workflow composition snapshot, collaboration aggregate transition, link/step invariant, multi-agent 판단은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-collaboration.test.ts`: 1 file / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 573 tests passed

### Execution Configuration: grant source review material

진행 내용:

- `CapabilityGrantSourceReview`를 execution-configuration domain material로 추가했다.
- runtime capability source 묶음이 preparable source, approval-required source refs, blocked source refs를 직접 배열 연산으로만 표현하지 않고 collection-level material로 설명하도록 확장했다.
- `CapabilityGrantSourceSet.review()`를 추가해 source set에서 동일한 review material을 재사용할 수 있게 했다.
- `DefaultCapabilityGrantPreparation`이 grant 준비 가능 여부를 직접 `map/filter undefined`로 조합하지 않고, grant source review의 `preparableSources()`를 이용하도록 정리했다.
- grant id, approval requirement, blocked status 처리, configuration aggregate behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-configuration.test.ts`: 1 file / 28 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 574 tests passed

### Runtime Material: context payload coverage material

진행 내용:

- `RuntimeContextPayloadCoverageSnapshot`이 instruction payload 여부뿐 아니라 workspace directory count/presence도 함께 설명하도록 확장했다.
- handoff instruction payload와 workspace directory presence가 같은 loaded context coverage material에서 재사용될 수 있게 했다.
- context inspection status, missing context 판단, budget/report contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-context-inspection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-context-inspection.test.ts`: 1 file / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 574 tests passed

### Runtime Material: subagent context carry material

진행 내용:

- `RuntimeSubagentContextCarry`를 context-package domain material로 추가했다.
- sub agent에 이전 대화/응답 context가 과다하게 실렸는지 판단하는 count/filter 로직을 `misplacedContext`에서 직접 계산하지 않고, context carry material이 제공하는 `previousReplyCount()`, `conversationLimit()`, `exceedsConversationLimit()`로 설명하도록 정리했다.
- 기존 `subagent_carries_conversation` finding code/message와 inspection status 판단은 유지했다.
- loaded context 입력은 material 내부에서 count로 고정되어 caller mutation에 영향을 받지 않는다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-context-inspection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-context-inspection.test.ts`: 1 file / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 575 tests passed

### Runtime Material: context package support material

진행 내용:

- `ContextPackageRequiredLoadState`를 context-package domain material로 추가했다.
- required load가 아직 planned 상태인지, failed 상태인지 판단하는 raw status filter를 `ContextPackageSupport`에서 분리했다.
- `ContextPackageSupportFindingState`를 추가해 missing/stale/unsafe finding이 package support를 막는다는 판단을 이름 있는 material로 표현했다.
- `ContextPackageSupport.assess(...)`는 required load state와 support finding state가 제공하는 질문을 읽도록 정리했다.
- support snapshot contract, finding id, required load id, operator review 판단은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- context-package.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `context-package.test.ts`: 1 file / 23 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 576 tests passed

### Handoff: evidence reload assessment material

진행 내용:

- `HandoffEvidenceReloadAssessment`를 handoff domain material로 추가했다.
- evidence gate evaluator가 reload request 배열에서 missing evidence, blocking/warning count, report status, recommended action을 직접 집계하지 않고 reload assessment material의 질문을 읽도록 정리했다.
- missing evidence는 request 목록에서 중복 제거된 순서를 유지하고, assessment 입력은 clone되어 caller mutation으로부터 보호된다.
- evidence rule, reload request factory, outcome/report contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- handoff-evidence-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `handoff-evidence-gate.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 577 tests passed

### Runtime Trust: approval demand source set material

진행 내용:

- `RuntimeApprovalDemandSourceSet`을 confidence domain material로 추가했다.
- tool, MCP, assistant hook load에서 approval-required capability refs를 source별로 계산하는 raw filter/map 판단을 `RuntimeApprovalDemand`에서 분리했다.
- `RuntimeApprovalDemand`는 source set material의 `capabilityRefs()`를 이용해 기존 demand snapshot을 구성하도록 정리했다.
- approval demand snapshot contract, tool risk profile, runtime task profile derivation behavior는 변경하지 않았다.
- source별 refs와 합산 refs는 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 577 tests passed

### Runtime Observation: handoff readiness trace status material

진행 내용:

- `RuntimePreparationHandoffReadinessTraceStatus`를 trace domain material로 추가했다.
- handoff package readiness와 continuation readiness를 trace status로 변환하는 raw free function 분기를 trace status material로 위임했다.
- package trace status와 continuation trace status가 같은 readiness snapshot에서 서로 다른 관찰 의미를 가질 수 있음을 명시했다.
- RuntimePreparationTrace public API, trace item contract, handoff package readiness contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation-trace.test.ts`: 1 file / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 578 tests passed

### Runtime Quality: assessment basis material

진행 내용:

- `QualityProfileAssessmentBasis`를 quality domain material로 추가했다.
- assessment가 blocking signal과 pending improvement를 자체 raw filter로 다시 계산하지 않고, `QualityProfileSignalReview`와 `SettleableImprovementProposals`가 제공하는 material을 조합하도록 정리했다.
- `QualityProfileAssessment` public snapshot contract와 `QualityProfileState` behavior는 유지했다.
- assessment basis snapshot은 signal review와 settleable proposal material을 defensive copy로 제공해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `quality-profile.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 579 tests passed

### Runtime Improvement: proposal application transition

진행 내용:

- `Proposal.markApplied()`를 improvement proposal aggregate transition으로 추가했다.
- `QualityProfile.markImprovementApplied(...)`가 proposal settlement 상태를 직접 검사하지 않고 proposal aggregate의 application transition에 위임하도록 정리했다.
- `SettleableImprovementProposals.includesSignal(...)`를 추가해 pending proposal 중 특정 metric signal을 포함하는지에 대한 판단을 quality profile helper의 raw rehydrate/filter에서 분리했다.
- `ImprovementProposal` snapshot contract, `WorkflowQualityProfile` snapshot contract, 기존 compatibility wrapper behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-proposal.test.ts quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `improvement-proposal.test.ts`, `quality-profile.test.ts`: 2 files / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 580 tests passed

### Runtime Session: workspace requirement readiness material

진행 내용:

- `RuntimeWorkspaceRequirement.missingRequiredPath()`를 runtime-session domain read decision으로 추가했다.
- `RuntimeExecutionReadiness`가 workspace snapshot의 raw `required`/`workspacePath` 필드를 직접 조합하지 않고 workspace requirement가 제공하는 행위를 읽도록 정리했다.
- `RuntimeExecutionReadinessSnapshot`, readiness issue id, `RuntimeExecutionPlan` public behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-execution-plan.test.ts`: 2 files / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 580 tests passed

### Runtime Preparation: issue review material

진행 내용:

- `PreparationIssueReview`를 runtime-preparation domain material로 추가했다.
- blocking issue count, blocking summary, primary blocking summary 판단을 `RuntimePreparationIssues`와 `RuntimePackageReadiness`에서 각각 다시 계산하지 않고 issue review material로 위임하도록 정리했다.
- `PreparationPackageAcceptanceReview`도 recorded issue summary와 blocking issue 판단을 issue review material로 위임하도록 정리했다.
- `PreparationIssueSnapshot`, `RuntimePreparationIssuesSnapshot`, `RuntimePackageReadinessSnapshot` contract는 변경하지 않았다.
- issue review snapshot은 issue와 blocking summary 배열을 defensive copy로 제공해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 581 tests passed

### Dynamic Workflow: role need priority material

진행 내용:

- `RoleNeedPriority`를 confidence domain value object로 추가했다.
- `DynamicWorkflowRoleNeedPortfolio`가 role need 중복 병합 시 raw priority string 비교를 직접 수행하지 않고 priority material의 `outranks(...)` 판단을 읽도록 정리했다.
- `requiredCount()`도 raw `priority === 'required'` filter 대신 priority material을 사용하도록 변경했다.
- `DynamicWorkflowRoleNeedPortfolio` snapshot contract와 dynamic workflow evidence compiler behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Session: model provider auth aliases material

진행 내용:

- `ModelProviderAuthenticationAliases`를 runtime-session domain value object로 추가했다.
- `authAliasesForModelProvider(...)` compatibility function이 raw provider id 분기를 직접 수행하지 않고 alias material을 사용하도록 정리했다.
- provider-facing alias behavior와 application re-export contract는 변경하지 않았다.
- alias list는 defensive copy로 반환되어 caller mutation으로부터 보호된다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-policy.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Trust: required context load kinds material

진행 내용:

- `RequiredContextLoadKinds`를 confidence domain value object로 추가했다.
- `RuntimeTaskProfileDerivation.contextRequirement()`가 required context load를 raw filter/map으로 직접 계산하지 않고 required context load kinds material에 위임하도록 정리했다.
- required context kind 중복 제거, optional load 제외, empty 판단, requirement 변환을 이름 있는 domain material로 표현했다.
- `RuntimeTaskProfile`, `RuntimeContextRequirement`, runtime profile derivation public contract는 변경하지 않았다.
- required context kind snapshot은 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Trust: verification signal coverage material

진행 내용:

- `RuntimeVerificationSignalCoverage`를 confidence domain value object로 추가했다.
- `RuntimeTaskProfileDerivation.verification()`이 verification signal optional field와 output contract fallback을 직접 조합하지 않고 verification signal coverage material에 위임하도록 정리했다.
- `RuntimeVerificationNeed`는 검증 필요성/부족 판단을 유지하고, 새 material은 입력 signal을 `RuntimeVerificationEvidence`로 정규화하는 역할에 한정했다.
- `RuntimeTaskProfile`, `RuntimeVerificationEvidence`, verification workflow evidence contract는 변경하지 않았다.
- coverage snapshot은 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Trust: action authority grant material

진행 내용:

- `RuntimeActionAuthorityGrant`를 confidence domain value object로 추가했다.
- `RuntimeTaskProfileDerivation.actionAuthority()`가 workspace edit mode와 verification requirement를 직접 if-chain으로 조합하지 않고 action authority grant material에 위임하도록 정리했다.
- write granted, write after approval, plan only, read only 우선순위는 기존 behavior와 동일하게 유지했다.
- `RuntimeTaskProfile.actionAuthority` output contract와 runtime task profile derivation public behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Trust: tool policy risk material

진행 내용:

- `RuntimeToolPolicyRisk`를 confidence domain value object로 추가했다.
- `RuntimeTaskProfileDerivation.toolRisk()`가 workspace edit, shell command, provider native tool mode와 approval demand를 직접 조합하지 않고 tool policy risk material에 위임하도록 정리했다.
- `RuntimeToolExposure`는 profile read material 역할을 유지하고, 새 material은 입력 policy와 approval demand를 `RuntimeToolRiskProfile`로 정규화하는 역할에 한정했다.
- `RuntimeToolRiskProfile`, `RuntimeTaskProfile.toolRisk`, runtime profile derivation public contract는 변경하지 않았다.
- approval-required capability list는 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 582 tests passed

### Runtime Trust: confidence tool policy risk context material

진행 내용:

- `ConfidenceEvaluationContext.toolPolicyRisk()`를 추가해 confidence evaluator의 fallback tool policy 판단도 `RuntimeToolPolicyRisk` material을 통해 읽도록 정리했다.
- `RiskConfidenceEvaluator`, `ExecutionReadinessConfidenceEvaluator`, `ConfidenceApprovalPolicy`가 raw `workspaceEdit`, `shellCommand`, `providerNativeTools` string 비교를 직접 수행하지 않고 tool policy risk material의 질문을 사용하도록 변경했다.
- runtime task profile이 제공하는 `toolExposure()` 기반 판단과 approval-required capability 병합 behavior는 유지했다.
- `ExecutionConfidenceReport`, `requiredApprovals`, decision behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 583 tests passed

### Runtime Trust: confidence verification signal coverage context material

진행 내용:

- `ConfidenceEvaluationContext.verificationSignalCoverage()`를 추가해 confidence evaluator의 fallback verification signal 판단도 `RuntimeVerificationSignalCoverage` material을 통해 읽도록 정리했다.
- `VerifiabilityConfidenceEvaluator`가 raw `verificationSignals` optional field를 직접 확인하지 않고 signal coverage material과 runtime profile verification coverage의 질문을 조합하도록 변경했다.
- runtime task profile 기반 verification coverage와 부족 evidence 판단 behavior는 유지했다.
- `ExecutionConfidenceReport`, verifiability dimension score/reason behavior, decision contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 584 tests passed

### Runtime Trust: confidence context inspection posture material

진행 내용:

- `ConfidenceEvaluationContext.contextInspectionPosture()`를 추가해 confidence evaluator와 decision policy가 context inspection status를 직접 해석하지 않고 `RuntimeContextInspectionPosture` material을 재사용하도록 정리했다.
- `ContextSufficiencyConfidenceEvaluator`가 warning/recovery 판단을 context inspection posture material의 질문으로 읽도록 변경했다.
- `ConfidenceDecisionPolicy`가 request_context 전환 판단에서 raw inspection status를 직접 rehydrate하지 않도록 변경했다.
- context inspection report shape, confidence decision behavior, `ExecutionConfidenceReport` contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 585 tests passed

### Runtime Trust: confidence context finding messages material

진행 내용:

- `ConfidenceContextFindingMessages`를 confidence domain value object로 추가했다.
- `ExecutionConfidenceReportBuilder`가 context inspection report와 sufficiency verdict의 raw finding arrays를 직접 map하지 않고 finding message material을 통해 missing context와 risk messages를 읽도록 정리했다.
- `ConfidenceEvaluationContext.findingMessages()`를 추가해 report projection에서 같은 material을 재사용할 수 있도록 했다.
- `ExecutionConfidenceReport.missingContext`, `ExecutionConfidenceReport.risks`, evidence/gate material behavior contract는 변경하지 않았다.
- finding message snapshot은 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 586 tests passed

### Runtime Trust: confidence agent candidate roster material

진행 내용:

- `ConfidenceAgentCandidateRoster`를 confidence domain value object로 추가했다.
- `DomainComplexityConfidenceEvaluator`가 candidate count를 raw array length로 직접 판단하지 않고 roster material의 `hasBroadCandidateSet()` 질문을 사용하도록 정리했다.
- `ConfidenceDecisionPolicy`가 `spawn_agents` 전환 판단에서 raw agent candidate count를 직접 계산하지 않고 roster material의 `hasMultipleCandidates()` 질문을 사용하도록 변경했다.
- `ConfidenceRecommendedAgentPolicy`가 spawn/review agent id 선택에서 raw slice/filter/map을 직접 수행하지 않고 roster material의 `spawnCandidateIds(...)`, `reviewCandidateIds()`를 사용하도록 정리했다.
- `ExecutionConfidenceReport.recommendedAgents`, decision behavior, recommended agent selection injection contract는 변경하지 않았다.
- candidate scope와 snapshot은 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 587 tests passed

### Runtime Trust: confidence approval set material

진행 내용:

- `ConfidenceApprovalSet`을 confidence domain value object로 추가했다.
- `ConfidenceApprovalPolicy.requiredApprovals(...)`가 approval string dedupe를 raw `Set` 처리로 노출하지 않고 approval set material에 위임하도록 정리했다.
- `ConfidenceDecisionPolicy`가 request_approval 전환 판단에서 raw approval array length를 직접 확인하지 않고 approval set material의 `hasApprovals()` 질문을 사용하도록 변경했다.
- `ExecutionConfidenceReport.requiredApprovals` 배열 contract와 approval id semantics는 변경하지 않았다.
- approval set snapshot은 defensive copy를 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 588 tests passed

### Runtime Trust: confidence execution limits material

진행 내용:

- `ConfidenceExecutionLimits`를 confidence domain value object로 추가했다.
- `ExecutionConfidenceEvaluator.outcome(...)`이 task threshold fallback을 직접 계산하지 않고 execution limits material의 `threshold()`를 사용하도록 정리했다.
- `ExecutionConfidenceReportBuilder`가 spawn budget fallback을 직접 계산하지 않고 execution limits material의 `spawnBudget()`을 사용하도록 변경했다.
- task override와 task class default policy는 기존 `DEFAULT_CONFIDENCE_THRESHOLDS`, `DEFAULT_SPAWN_BUDGETS` behavior를 유지한다.
- `ExecutionConfidenceReport.threshold`, `ExecutionConfidenceReport.spawnBudget`, decision behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 589 tests passed

### Dynamic Workflow: planning node presence material

진행 내용:

- `DynamicWorkflowPlanningNodePresence`를 workflow-declaration domain value object로 추가했다.
- `DynamicWorkflowDecisionPolicy.choiceForCollaboration(...)`가 workflow node count를 raw `count() === 0`, `count() > 1` 비교로 직접 판단하지 않고 node presence material의 `empty()`, `requiresRegisteredAgentWorkflow()` 질문을 사용하도록 정리했다.
- dynamic agent 필요 판단, rejected option 판단, confidence decision 판단은 기존 policy behavior를 유지했다.
- `DynamicWorkflowPlanningChoice`, `DynamicWorkflowDecisionPolicy.choiceFor/decide` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- dynamic-workflow-planning-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `dynamic-workflow-planning-policy.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 590 tests passed

### Runtime Collaboration: workflow node tier presence material

진행 내용:

- `CollaborationWorkflowNodeTierPresence`를 runtime-collaboration domain value object로 추가했다.
- `CollaborationWorkflowNodes.requiresDynamicAgents()`가 dynamic node 배열을 직접 세지 않고 tier presence material의 `requiresDynamicAgents()` 질문을 사용하도록 정리했다.
- dynamic node count를 이름 있는 read material로 제공해 workflow decision policy와 같은 협력에서 재사용할 수 있도록 했다.
- `CollaborationWorkflowNodesSnapshot`, workflow plan material, collaboration aggregate public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-collaboration.test.ts`: 1 file / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 590 tests passed

### Runtime Preparation: unused material helper cleanup

진행 내용:

- `PreparationMaterial` 내부에 남아 있던 미사용 private `has(slot)` helper를 제거했다.
- material presence 판단은 기존처럼 `PreparationMaterialPresence` value object를 통해 수행되도록 유지했다.
- `PreparationMaterialSnapshot`, `PreparationMaterialPresence`, `RuntimePreparation` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 590 tests passed

### Runtime Session: workflow output purpose material

진행 내용:

- `RuntimeWorkflowOutputPurpose`를 runtime-session domain value object로 추가했다.
- `RuntimeWorkspaceEditPlanningNeed.from(...)`이 `workflowExpectedOutput() === 'workspace_edit_plan'` raw string 비교를 직접 수행하지 않고 output purpose material의 `requiresWorkspaceEditPlanning()` 질문을 사용하도록 정리했다.
- workspace edit planning 필요 여부는 route material과 output purpose material의 협력으로 표현된다.
- `RuntimeOutputRequirementSnapshot`, `RuntimeOutputEvidence`, `RuntimeWorkspaceEditPlanningNeed.required()` public behavior contract는 변경하지 않았다.
- output expected kind는 `expectedOutputKind()`로 읽을 수 있게 하되 caller mutation 가능성이 없는 primitive domain value만 반환한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-output-contract.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-output-contract.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 591 tests passed

### Runtime Session: execution readiness issue material

진행 내용:

- `RuntimeExecutionReadinessIssues`를 runtime-session domain value object로 추가했다.
- `RuntimeExecutionReadiness.from(...)`이 workspace issue 배열 길이를 직접 세어 `canStartRuntimeRequest`를 계산하지 않고 readiness issue material의 `canStartRuntimeRequest()` 질문을 사용하도록 정리했다.
- workspace path 누락 issue 생성은 `fromWorkspace(...)`에 캡슐화했다.
- `RuntimeExecutionReadinessSnapshot.issues`, `canStartRuntimeRequest`, `RuntimeExecutionPlan.executionReadiness()` public behavior contract는 변경하지 않았다.
- issue code 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-execution-plan.test.ts`: 2 files / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 592 tests passed

### Runtime Session: workspace requirement reason material

진행 내용:

- `RuntimeWorkspaceRequirementReasons`를 runtime-session domain value object로 추가했다.
- `RuntimeWorkspaceRequirement.from(...)`이 route/path 조건으로 reason 배열을 직접 조립하고 배열 길이로 `required`를 계산하지 않고 reason material의 `required()`, `reasonCodes()` 질문을 사용하도록 정리했다.
- workspace requirement reason semantics는 기존 `workspace_edit_plan_route`, `workspace_path_provided` code를 유지한다.
- `RuntimeWorkspaceRequirementSnapshot`, `required()`, `reasons()`, `missingRequiredPath()` public behavior contract는 변경하지 않았다.
- reason code 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-execution-plan.test.ts`: 2 files / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 593 tests passed

### Runtime Session: model and orchestration presence material

진행 내용:

- `RuntimeModelChoicePresence`를 runtime-session domain value object로 추가했다.
- `RuntimeModelChoice.from(...)`이 provider/model optional field를 직접 비교해 `hasProvider`, `hasModel`을 계산하지 않고 model choice presence material을 사용하도록 정리했다.
- `RuntimeOrchestrationScopePresence`를 runtime-session domain value object로 추가했다.
- `RuntimeOrchestrationScope.from(...)`이 work area/bound flow array length를 직접 비교해 `hasWorkAreas`, `hasBoundFlows`를 계산하지 않고 orchestration presence material을 사용하도록 정리했다.
- 기존 `RuntimeModelChoiceSnapshot`, `RuntimeOrchestrationScopeSnapshot`, `selection()`, `executionSnapshot()` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-execution-plan.test.ts`: 2 files / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 594 tests passed

### Runtime Session: agent assignment origin material

진행 내용:

- `RuntimeAgentAssignmentOrigin`을 runtime-session domain value object로 추가했다.
- `RuntimeAgentAssignment.from(...)`이 `claim.source === 'dynamic-fallback'` raw string 비교를 직접 수행하지 않고 assignment origin material의 `dynamicFallback()` 질문을 사용하도록 정리했다.
- fallback agent claim 생성, `RuntimeAgentAssignmentSnapshot.dynamicFallback`, `RuntimeExecutionProfile.usesDynamicFallbackAgent()` public behavior contract는 변경하지 않았다.
- origin은 source value를 immutable primitive로만 노출해 caller mutation 위험 없이 읽을 수 있다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-execution-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-execution-plan.test.ts`: 2 files / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 595 tests passed

### Runtime Session: agent profile work area and model connection material

진행 내용:

- `RuntimeAgentProfileWorkAreas`를 runtime-session domain value object로 추가했다.
- `RuntimeAgentProfileSummary.from(...)`이 assigned work area 배열을 직접 복사하고 `workAreaLabel()`에서 length/join 판단을 직접 수행하지 않고 work area material의 `assignedWorkAreaIds()`, `label()` 질문을 사용하도록 정리했다.
- `RuntimeAgentProfileModelConnections`를 runtime-session domain value object로 추가했다.
- `RuntimeAgentProfileSummary.from(...)`이 model connection 배열을 직접 filter해 인증 모델 수를 계산하지 않고 model connection material의 `authenticatedCount()` 질문을 사용하도록 정리했다.
- `RuntimeAgentProfileSummarySnapshot`, `manifestEntry()`, `runtimeProfileLoadedText()` public behavior contract는 변경하지 않았다.
- work area 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-policy.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 596 tests passed

### Runtime Session: agent manifest asset ref selection material

진행 내용:

- `RuntimeAgentManifestSkillRefs`를 runtime-session domain value object로 추가했다.
- `RuntimeAgentManifestMcpRefs`를 runtime-session domain value object로 추가했다.
- `RuntimeAgentManifestAssistantHookRefs`를 runtime-session domain value object로 추가했다.
- `RuntimeAgentManifestAssets.fromAgent(...)`이 explicit refs와 shorthand refs 중 어떤 것을 manifest material로 사용할지 직접 분기하지 않고 각 ref selection material의 `refs()` 질문을 사용하도록 정리했다.
- explicit ref 우선, shorthand skill/hook name projection, shorthand MCP `stdio` transport 기본값 semantics는 유지했다.
- `RuntimeAgentManifestAssets`의 `skillRefs()`, `mcpRefs()`, `assistantHookRefs()`, manifest entry public behavior contract는 변경하지 않았다.
- ref 배열과 nested MCP capability snapshot은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-agent-manifest-assets.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-agent-manifest-assets.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 597 tests passed

### Runtime Session: handoff manifest presence and policy material

진행 내용:

- `RuntimeHandoffManifestPresence`를 runtime-session domain value object로 추가했다.
- `RuntimeHandoffManifestMaterial.entry()`가 optional source 존재 여부를 raw `!source` 판단으로만 다루지 않고 handoff manifest presence material의 `available()` 질문을 사용하도록 정리했다.
- `RuntimeHandoffManifestPolicyMaterial`을 runtime-session domain value object로 추가했다.
- handoff policy entry projection이 `entry()` 내부에서 직접 객체를 조립하지 않고 policy material의 `snapshot()`을 사용하도록 정리했다.
- absent handoff material은 기존처럼 manifest entry를 만들지 않으며, policy snapshot은 기존처럼 undefined field를 포함하는 shape을 유지한다.
- `RuntimeHandoffManifestEntry`, `RuntimeHandoffManifestMaterial.fromHandoff(...)`, `entry()` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-handoff-manifest.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-handoff-manifest.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 598 tests passed

### Runtime Session: companion selected context block material

진행 내용:

- `CompanionAgentContextBlock`을 runtime-session domain value object로 추가했다.
- `CompanionAgentContextPresence.message()`가 selected context item을 직접 message block 문자열로 조립하지 않고 context block material의 `text()`를 사용하도록 정리했다.
- context block은 kind/label/path/excerpt/content formatting semantics를 유지한다.
- `CompanionAgentContextPresence.message()`, `CompanionAgentTurnPreparationPlan.prepare()`, prepared turn chat input public behavior contract는 변경하지 않았다.
- context item은 material 생성 시 clone되어 caller mutation으로부터 보호된다.

검증:

- `npm --prefix features/agent-runtime test -- companion-agent-turn-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `companion-agent-turn-preparation.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 599 tests passed

### Runtime Session: companion dynamic agent instruction material

진행 내용:

- `CompanionDynamicAgentInstruction`을 runtime-session domain value object로 추가했다.
- `CompanionAgentTurnProfile.dynamicAgentInstruction()`이 dynamic agent instruction 문자열을 직접 helper로 조립하지 않고 instruction material의 `text()`를 사용하도록 정리했다.
- dynamic agent role, purpose, allowed tools, denied capabilities formatting semantics는 유지했다.
- dynamic agent가 없는 경우 instruction이 생성되지 않는 behavior도 유지했다.
- `CompanionAgentTurnProfile`, `CompanionAgentTurnPreparationPlan.prepare()`, prepared turn system prompt public behavior contract는 변경하지 않았다.
- dynamic agent descriptor는 material 생성 시 clone되어 caller mutation으로부터 보호된다.

검증:

- `npm --prefix features/agent-runtime test -- companion-agent-turn-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `companion-agent-turn-preparation.test.ts`: 1 file / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 600 tests passed

### Runtime Session: chat runtime work area and agent scope material

진행 내용:

- `ChatRuntimeWorkAreaAssignment`를 runtime-session domain value object로 추가했다.
- `selectRuntimeAgentClaim(...)`이 requested/assigned work area 교집합과 fallback work area 계산을 직접 수행하지 않고 work area assignment material의 `effectiveWorkAreas()` 질문을 사용하도록 정리했다.
- `ChatRuntimeAgentScopeCoverage`를 runtime-session domain value object로 추가했다.
- agent work area matching과 assigned profile coverage 판단을 raw `scope.some(...)` 비교로 직접 수행하지 않고 scope coverage material의 `matches(...)`, `hasAssignedCoverage(...)` 질문을 사용하도록 정리했다.
- `inferRequestedWorkAreas(...)`, `selectRuntimeAgentClaim(...)`, `ChatRuntimeAgentClaim` public behavior contract는 변경하지 않았다.
- requested/assigned work area fallback semantics와 dynamic flow selection behavior를 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-policy.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 601 tests passed

### Runtime Session: chat runtime workflow flow selection material

진행 내용:

- `ChatRuntimeWorkflowFlowSelection`을 runtime-session domain value object로 추가했다.
- workflow declaration auto-route filtering, claimed agent 관련 flow 선택, flow id dedupe, dynamic orchestrator flow fallback, primary flow fallback을 flow selection material의 질문으로 분리했다.
- `selectRuntimeAgentClaim(...)`이 declaration flow selection과 primary flow 계산을 직접 수행하지 않고 flow selection material의 `runtimeFlowIds()`, `primaryFlowId()`를 사용하도록 정리했다.
- `ChatRuntimeAgentClaim.flowIds`, `primaryFlowId`, disabled auto-route 제외 semantics는 변경하지 않았다.
- private `selectDeclarationFlows(...)` wrapper는 flow selection material로 대체되어 제거했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-policy.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 602 tests passed

### Runtime Session: chat runtime approved roots material

진행 내용:

- `ChatRuntimeApprovedRoots`를 runtime-session domain value object로 추가했다.
- `resolveChatRuntimeToolPolicy(...)`가 approved root trim, empty filtering, dedupe를 private helper로 직접 수행하지 않고 approved roots material의 `roots()`를 사용하도록 정리했다.
- workspace path를 base approved roots에 병합하는 semantics와 provider native tools 비활성화 behavior는 유지했다.
- `WorkflowAIToolPolicy.approvedRoots` output shape과 `resolveChatRuntimeToolPolicy(...)` public behavior contract는 변경하지 않았다.
- approved roots 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-policy.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 603 tests passed

### Runtime Session: negotiation opening metrics material

진행 내용:

- `RuntimeNegotiationOpeningMetrics`를 runtime-session domain value object로 추가했다.
- `RuntimeNegotiationOpeningSummary.from(...)`이 participant count, proposal count, user decision 필요 여부를 직접 계산하지 않고 opening metrics material의 `participantCount()`, `proposalCount()`, `requiresUserDecision()` 질문을 사용하도록 정리했다.
- proposal count는 기존처럼 모든 round proposal 수 합계로 계산한다.
- decision owner가 `user`일 때 user decision이 필요한 기존 semantics를 유지했다.
- `RuntimeNegotiationOpeningSummarySnapshot`, `RuntimeNegotiationOpeningPlan.openingSummary()`, `participantCount()`, `proposalCount()`, `requiresUserDecision()` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 603 tests passed

### Runtime Session: negotiation round proposal summary material

진행 내용:

- `RuntimeNegotiationRoundProposalSummary`를 runtime-session domain value object로 추가했다.
- negotiation opening의 initial round 생성이 proposal count를 직접 비교해 summary 문자열을 선택하지 않고 proposal summary material의 `text()`를 사용하도록 정리했다.
- proposal count가 0이면 “조정에 필요한 agent 의견이 아직 없습니다.”, 1개 이상이면 “N개 agent 의견을 수집했습니다.”로 표현하는 기존 semantics를 유지했다.
- `RuntimeNegotiationRoundSnapshot.summary`, `RuntimeNegotiationSessionOpening`, `RuntimeNegotiationOpeningPlan.snapshot()` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 604 tests passed

### Runtime Session: negotiation proposal risks material

진행 내용:

- `RuntimeNegotiationProposalRisks`를 runtime-session domain value object로 추가했다.
- proposal 생성이 risk 배열 dedupe와 risk presence 판단을 직접 수행하지 않고 proposal risks material의 `riskItems()`, `hasRisks()` 질문을 사용하도록 정리했다.
- risk dedupe semantics와 confidence policy input의 `hasRisks` behavior는 유지했다.
- `RuntimeNegotiationProposalSnapshot.risks`, proposal confidence 계산, `RuntimeNegotiationOpeningPlan.snapshot()` public behavior contract는 변경하지 않았다.
- risk 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 605 tests passed

### Runtime Session: negotiation requested permissions material

진행 내용:

- `RuntimeNegotiationRequestedPermissions`를 runtime-session domain value object로 추가했다.
- trigger evidence 생성이 `requestedPermissions?.length`와 `join(', ')`로 권한 승인 summary를 직접 만들지 않고 requested permissions material의 `hasPermissions()`, `approvalSummary()` 질문을 사용하도록 정리했다.
- proposal 생성이 trigger permission 배열을 직접 fallback/copy하지 않고 requested permissions material의 `permissionIds()`를 사용하도록 변경했다.
- 권한 승인 evidence summary와 `RuntimeNegotiationProposalSnapshot.requestedPermissions` output shape은 유지했다.
- permission 배열은 defensive copy로 반환해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 606 tests passed

### Runtime Session: negotiation consensus recommendation summary material

진행 내용:

- `RuntimeNegotiationConsensusRecommendationSummary`를 runtime-session domain value object로 추가했다.
- consensus request-context evidence 생성이 recommendation 배열을 직접 `join(' ')`하고 fallback summary를 선택하지 않고 consensus recommendation summary material의 `text()`를 사용하도록 정리했다.
- recommendation이 없을 때 `Consensus requested additional context.` fallback을 사용하는 기존 semantics를 유지했다.
- `RuntimeNegotiationEvidenceSet.collect(...)`와 consensus-derived missing context evidence output shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 607 tests passed

### Runtime Session: negotiation guardrail evidence summary material

진행 내용:

- `RuntimeNegotiationGuardrailEvidenceSummary`를 runtime-session domain value object로 추가했다.
- guardrail evidence 생성이 `reason ?? hookName` summary fallback을 직접 수행하지 않고 guardrail evidence summary material의 `text()`를 사용하도록 정리했다.
- block guardrail은 `policy_blocked`, warn guardrail은 `risk_unresolved` evidence로 남는 기존 semantics를 유지했다.
- guardrail reason이 없을 때 hook name을 summary로 사용하는 기존 fallback도 유지했다.
- `RuntimeNegotiationEvidenceSet.collect(...)` guardrail-derived evidence output shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 608 tests passed

### Runtime Session: negotiation evidence presence material

진행 내용:

- `RuntimeNegotiationEvidencePresence`를 runtime-session domain value object로 추가했다.
- `RuntimeNegotiationEvidenceSet.risks(...)`가 evidence 배열을 직접 filter/map해 unresolved risk summary를 수집하지 않고 evidence presence material의 `riskSummaries()`를 사용하도록 정리했다.
- `RuntimeNegotiationEvidenceSet.stanceDecision(...)`이 evidence kind presence와 blocking policy evidence를 직접 `some(...)`으로 판단하지 않고 evidence presence material의 `hasKind(...)`, `hasBlockingPolicyEvidence()` 질문을 사용하도록 정리했다.
- stance decision 우선순위와 output stance/reason semantics는 유지했다.
- `RuntimeNegotiationEvidenceSet.toArray()`, `risks(...)`, `stanceDecision(...)`, `stance(...)` public behavior contract는 변경하지 않았다.
- evidence 배열은 material 생성 시 clone되어 caller mutation으로부터 보호된다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 56 files / 609 tests passed

### Runtime Session: workflow AI user message cursor material

진행 내용:

- `WorkflowAIUserMessageCursor`를 runtime-session domain value object로 추가했다.
- `WorkflowAIChatTranscript.withUserContext(...)`가 마지막 user message index를 직접 찾아 context를 붙이지 않고 user message cursor material의 `appendContext(...)`를 사용하도록 정리했다.
- `WorkflowAIChatTranscript.latestUserContent()`가 직접 index를 계산하지 않고 cursor material의 `latestContent()`를 사용하도록 변경했다.
- 기존처럼 user message가 없으면 context를 새 user message로 추가하고, user message가 있으면 마지막 user message에 context를 덧붙이는 behavior를 유지했다.
- `WorkflowAIChatTranscript.messages()`, `withUserContext(...)`, `latestUserContent()` public behavior contract는 변경하지 않았다.
- cursor material은 message 배열을 clone해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-ai-interaction.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `workflow-ai-interaction.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 612 tests passed

### Runtime Session: workflow AI text reply chunk material

진행 내용:

- `WorkflowAITextReplyChunks`를 runtime-session domain value object로 추가했다.
- `WorkflowAITextReply.textDeltas(...)`가 chunk regex와 default chunk length 판단을 직접 수행하지 않고 text reply chunk material의 `deltas()`를 사용하도록 정리했다.
- `WorkflowAITextReply.streamEvents(...)`는 기존처럼 `textDeltas(...)` 결과를 text delta event로 투영하되, chunk 계산 책임은 value object가 소유하도록 유지했다.
- 빈 text reply가 하나의 empty delta로 유지되는 기존 semantics를 보존했다.
- `WorkflowAITextReply.text()`, `textDeltas(...)`, `streamEvents(...)` public behavior contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-ai-interaction.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `workflow-ai-interaction.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 615 tests passed

### Runtime Capability: tool projection environment material

진행 내용:

- `RuntimeToolProjectionEnvironmentMaterial`을 tooling domain value object로 추가했다.
- runtime tool projection 환경 변수 serialization이 `RuntimeToolProjectionManifest.environmentFor(...)` 내부에서 직접 수행되지 않고, tooling domain material의 `environment()`를 사용하도록 정리했다.
- `COLLAB_RUNTIME_TOOL_PROJECTION_ID`, `COLLAB_RUNTIME_AGENT_ID`, `COLLAB_RUNTIME_SKILLS`, `COLLAB_RUNTIME_MCPS`, `COLLAB_RUNTIME_NATIVE_TOOLS`, `COLLAB_RUNTIME_REQUIRED_APPROVALS`, `COLLAB_RUNTIME_MANIFEST_ID`, `COLLAB_RUNTIME_MOUNTS` output contract는 유지했다.
- domain material은 projection snapshot source를 clone해 caller mutation으로부터 보호한다.
- application layer는 assembly plan, manifest, sandbox에서 environment source를 조립하는 역할만 유지한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 616 tests passed

### Runtime Observation: handoff trace sequence material

진행 내용:

- `RuntimePreparationHandoffTraceSequence`를 trace domain value object로 추가했다.
- handoff package trace, evidence gate 이후 reload request trace, handoff summary trace의 기록 순서를 trace domain sequence가 표현하도록 정리했다.
- `HandoffTraceSection`은 handoff package가 있을 때 opening trace를 먼저 기록하고, 기존처럼 그 evidence trail을 evidence gate에 전달한 뒤 completion trace를 기록하도록 유지했다.
- evidence gate가 받는 trace ordering과 timeline item ordering은 기존 behavior를 보존했다.
- application section은 evidence gate 호출과 timeline 기록 orchestration만 수행하고, handoff trace bundle 구성은 domain material에 위임한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts runtime-preparation-trace-section.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation-trace.test.ts`, `runtime-preparation-trace-section.test.ts`: 2 files / 24 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 617 tests passed

### Runtime Governance: policy hook catalog material

진행 내용:

- `PolicyHookCatalog`를 decision-gate domain value object로 추가했다.
- builtin runtime policy hook refs 조회가 application 함수 내부에서 직접 event filter를 수행하지 않고 policy hook catalog material의 `refs(...)`를 사용하도록 정리했다.
- hook 목록 자체와 builtin hook metadata는 application boundary에 유지하고, event별 hook 선택 판단만 governance domain material로 이동했다.
- `builtinRuntimePolicyHookRefs(...)` public behavior contract는 변경하지 않았다.
- catalog material은 hook ref 배열을 clone해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`, `chat-runtime-context.test.ts`: 2 files / 75 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 618 tests passed

### Runtime Collaboration: dynamic workflow evidence rule policy injection

진행 내용:

- dynamic workflow evidence rule class들이 concrete policy engine을 기본 생성자로 직접 만들지 않도록 정리했다.
- `DynamicWorkflowRoleNeedAssessor<TInput>` 역할 인터페이스를 추가해 evidence rule이 concrete policy class가 아니라 상위 assessor 계약에 의존하도록 변경했다.
- `WorkspaceEditPlanningRule`, `RiskReviewEvidenceRule`, `VerificationEvidenceRule`, `ContextSufficiencyEvidenceRule`, `DomainComplexityEvidenceRule`, `DesignReviewKnowledgeRule`은 assessor를 생성자 주입으로 받는다.
- concrete policy 조합은 `features/agent-runtime/composition/dynamic-workflow-planning.ts`에서 수행하도록 이동했다.
- compiler의 public `compile(...)` output behavior와 custom rule injection contract는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts dynamic-workflow-planning-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-runtime-driver.test.ts`, `dynamic-workflow-planning-policy.test.ts`: 2 files / 38 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 618 tests passed

### Runtime Collaboration: role need threshold material

진행 내용:

- `DynamicWorkflowRoleNeedPolicyThresholds`를 confidence domain value object로 추가했다.
- dynamic workflow role need threshold 기본값과 override 병합 규칙을 application compiler constant가 아니라 domain material이 소유하도록 정리했다.
- `createDynamicWorkflowEvidenceCompiler(...)`는 기존 `policy?: Partial<DynamicWorkflowEvidencePolicy>` input contract를 유지하되, threshold material의 `snapshot()`을 사용해 policy를 준비한다.
- risk review, verification, context sufficiency, domain complexity, knowledge role confidence threshold 값과 기존 defaults는 유지했다.
- compiler output behavior와 custom evidence rule injection contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`, `agent-runtime-driver.test.ts`: 2 files / 38 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 619 tests passed

### Execution Configuration: local model endpoint material

진행 내용:

- `ExecutionModelLocalEndpoint`를 execution-configuration domain value object로 추가했다.
- Ollama local HTTP 기본 endpoint(`http://localhost:11434/v1`)를 application resolver constant가 아니라 execution configuration domain material이 소유하도록 정리했다.
- `resolveExecutableModel(...)` public application contract는 유지하고, `ExecutableModelSelection.from(...)` 입력으로 전달되는 `defaultLocalBaseUrl` 값만 domain material에서 가져오도록 변경했다.
- 기존 model selection, credential alias, local HTTP fallback semantics는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- executable-model-selection.test.ts model-settings-resolver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `executable-model-selection.test.ts`, `model-settings-resolver.test.ts`: 2 files / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 620 tests passed

### Runtime Collaboration: planning policy material

진행 내용:

- `DynamicWorkflowPlanningPolicyMaterial`을 workflow-declaration domain value object로 추가했다.
- dynamic workflow planning의 primary/registered coverage threshold 기본값과 override 병합을 application session 생성자가 아니라 domain material이 소유하도록 정리했다.
- `DynamicWorkflowPlanningSession`은 기존 `dependencies.policy` input contract를 유지하되, `DynamicWorkflowPlanningPolicyMaterial.from(...).snapshot()`을 사용해 planning policy를 준비한다.
- `DEFAULT_DYNAMIC_WORKFLOW_PLANNING_POLICY` 값과 기존 planning semantics는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- dynamic-workflow-planning-policy.test.ts agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `dynamic-workflow-planning-policy.test.ts`, `agent-runtime-driver.test.ts`: 2 files / 39 tests passed
- `typecheck`: passed
- agent-runtime full test: 57 files / 621 tests passed

### Runtime Plan: workflow generation retry schedule material

진행 내용:

- `WorkflowPlanGenerationRetrySchedule`을 workflow-declaration domain value object로 추가했다.
- workflow plan generation retry attempts와 delay schedule(`0ms`, `1000ms`, `2000ms`)을 application use-case 상수가 아니라 domain material이 소유하도록 정리했다.
- `createGenerateWorkflowPlanUseCase(...)`는 schedule의 attempt material을 순회하며 기존처럼 delay, `onAttempt`, AI 호출, error reporting을 수행한다.
- retry 횟수, delay, `onAttempt(attempt, maxAttempts)` public behavior는 유지했다.
- fallback plan은 여전히 명시 호출 시에만 생성되며 자동 fallback은 추가하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- mission-workflow-plan.test.ts generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `mission-workflow-plan.test.ts`, `generate-workflow-plan-use-case.test.ts`: 2 files / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 623 tests passed

### Runtime Capability: tool result content limit material

진행 내용:

- `ToolResultContentLimit`을 tooling domain value object로 추가했다.
- tool guard의 긴 결과 판단과 축약 길이 계산을 raw number constant가 아니라 domain material이 소유하도록 정리했다.
- `DefaultToolGuardPolicy`는 기존 기본 한도 `24_000`자를 유지하면서 선택적으로 `contentLimit` material을 주입받을 수 있게 했다.
- prompt injection detection, private URL blocking, blocked result, tool result modification semantics는 변경하지 않았다.
- 기존 `validateToolInput(...)`, `validateToolResult(...)`, `blockedToolResult(...)` application compatibility 함수의 public behavior contract는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `tool-capability-set.test.ts`, `chat-runtime-context.test.ts`: 2 files / 88 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 625 tests passed

### Runtime Capability: filesystem sandbox policy snapshot isolation

진행 내용:

- `RuntimeFilesystemSandbox`가 외부에서 전달받은 policy와 외부로 반환하는 snapshot을 그대로 공유하지 않도록 `cloneSandboxPolicy(...)` materialization을 추가했다.
- `readRoots`, `writeRoots`, `mounts`, `blockedPatterns`, `execution.allowedExecutables`를 복제해 caller mutation이 sandbox aggregate 내부 상태를 오염시키지 못하도록 정리했다.
- read/write path decision, mount resolution, environment projection, instruction projection semantics는 변경하지 않았다.
- SDK/CLI execution surface가 같은 sandbox policy snapshot을 재사용하더라도 각 adapter가 내부 domain state를 변경할 수 없도록 캡슐화를 강화했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-filesystem-sandbox.test.ts runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-filesystem-sandbox.test.ts`, `runtime-tool-projection.test.ts`: 2 files / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 626 tests passed

### Runtime Capability: MCP projection catalog

진행 내용:

- `RuntimeMcpProjectionCatalog`를 tooling domain value object로 추가했다.
- MCP projection 목록에서 server identity를 기준으로 대상 projection을 찾는 협력을 application manifest 내부 collection search가 아니라 domain catalog가 담당하도록 정리했다.
- `RuntimeCapabilityProjectionMaterial.mcpFor(...)`를 추가해 projection material이 MCP 조회 협력을 제공하도록 했다.
- `RuntimeToolProjectionManifest.mcpFor(...)`는 기존 public return shape를 유지하면서 domain material에 조회를 위임하도록 변경했다.
- MCP projection snapshot은 catalog input/read 모두 clone해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-tool-projection.test.ts`, `tool-capability-set.test.ts`: 2 files / 48 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 627 tests passed

### Runtime Capability: tool inventory visibility limit material

진행 내용:

- `ToolInventoryVisibilityLimit`을 tooling domain value object로 추가했다.
- local tool inventory context block의 기본 표시 한도 `120`과 hidden tool count 계산을 raw number/inline arithmetic이 아니라 domain material이 소유하도록 정리했다.
- `ToolInventoryContextBlock.text({ visibleLimit })` public API와 기존 출력 문구는 유지했다.
- visible limit 입력은 finite integer로 정규화하고 음수는 `0`, `NaN`은 기본값으로 처리해 inventory material의 불변식을 강화했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `tool-capability-set.test.ts`: 1 file / 44 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 628 tests passed

### Runtime Capability: public tool target material

진행 내용:

- `PublicToolTarget`을 tooling domain value object로 추가했다.
- tool recommendation의 공개 URL 정규화, trailing punctuation 제거, http/https protocol validation을 raw helper 함수가 아니라 domain material이 담당하도록 정리했다.
- `ToolRecommendationRequestText.publicUrlTargets(...)`, `publicUrlRecommendationEvidence(...)`, `ToolCapabilityRecommendationSet.select(...)`의 public behavior는 유지했다.
- 기존 `isPublicToolTarget(...)` 함수는 compatibility wrapper로 유지하되, 내부 판단은 `PublicToolTarget`에 위임하도록 변경했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `tool-capability-set.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 629 tests passed

### Runtime Session: negotiation proposal risks material

진행 내용:

- `RuntimeNegotiationEvidenceSet.proposalRisks(...)`를 추가해 negotiation evidence에서 proposal risk material을 직접 생성하도록 정리했다.
- 기존 `risks(...)` public method는 compatibility wrapper로 유지하되, 내부에서는 `RuntimeNegotiationProposalRisks`의 `riskItems()`를 반환하도록 변경했다.
- `RuntimeNegotiationSessionOpening`의 proposal 생성 흐름은 raw string 배열을 직접 조합하지 않고 evidence set이 제공하는 proposal risk material을 사용한다.
- risk dedupe, trigger/consensus/evidence risk 병합, confidence penalty 판단 semantics는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 630 tests passed

### Runtime Quality: quality signal module material

진행 내용:

- `QualitySignalModule`을 quality domain value object로 추가했다.
- heatmap 계산에서 metric id prefix로 module을 판정하는 규칙을 raw helper 함수가 아니라 domain material이 담당하도록 정리했다.
- `computeHeatmap(...)` public output shape, module names, hottest module calculation, critical signal filtering semantics는 유지했다.
- unknown metric id는 기존처럼 `WORKFLOW` module로 분류한다.

검증:

- `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `harness-quality-assessment.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 631 tests passed

### Runtime Quality: heatmap signal review materials

진행 내용:

- `QualitySignalTrendProfile`을 quality domain value object로 추가했다.
- heatmap module trend 계산에서 degrading/improving/stable 우선순위를 raw `some(...)` helper가 아니라 domain material이 담당하도록 정리했다.
- `CriticalQualitySignalSet`을 추가해 critical signal filtering과 snapshot clone을 domain material이 담당하도록 했다.
- `computeHeatmap(...)` public output shape, hottest module calculation, critical signal semantics는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `harness-quality-assessment.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 632 tests passed

### Runtime Quality: dashboard recent improvement limit material

진행 내용:

- `HarnessDashboardRecentImprovementLimit`을 quality domain value object로 추가했다.
- dashboard recent improvement history의 기본 보존 한도 `50`과 trimming 계산을 raw constant/splice offset이 아니라 domain material이 담당하도록 정리했다.
- `HarnessDashboard.recordImprovement(...)`의 side-effect semantics, newest-first ordering, pending proposal removal behavior는 유지했다.
- limit 입력은 finite integer로 정규화하고 음수는 `0`, `NaN`은 기본값으로 처리해 improvement history material의 불변식을 강화했다.

검증:

- `npm --prefix features/agent-runtime test -- harness-quality-dashboard.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `harness-quality-dashboard.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 633 tests passed

### Runtime Improvement: auto-apply evaluation day material

진행 내용:

- `AutoApplyEvaluationDay`를 quality domain value object로 추가했다.
- auto-apply selection에서 같은 local day의 recent improvement를 찾는 날짜 판단과 마지막 적용 시각 계산을 private helper가 아니라 domain material이 담당하도록 정리했다.
- `AutoApplyImprovementSelection`은 기존 selection semantics를 유지하면서 `AutoApplyEvaluationDay`가 제공하는 applied-today material을 사용한다.
- missing profile empty selection, daily cap, cooling period, safety gate manual review semantics는 변경하지 않았다.
- evaluation day material은 applied improvement snapshot을 clone해 caller mutation으로부터 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `auto-apply-improvement-selection.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 634 tests passed

### Execution Configuration: grant boundary fit review material

진행 내용:

- `ConfigurationBoundaryFit` 내부의 raw `{ grantRef, fit }` pair를 `ConfigurationGrantBoundaryFit` 도메인 객체로 정리했다.
- grant별 boundary fit 판단, rejected 여부, reason 추출, snapshot 생성을 grant fit review material이 담당하도록 캡슐화했다.
- `ConfigurationBoundaryFit` public snapshot/output shape와 `accepted`, `rejectedGrantRefs`, `reasons`, `grantFits` semantics는 유지했다.
- proposed boundary가 기존 grant를 invalidate하지 못하게 막는 기존 invariant와 projection contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-configuration.test.ts`: 1 file / 28 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 634 tests passed

### Execution Configuration: approval exposure evidence material

진행 내용:

- `ConfigurationApprovalEvidence`를 execution configuration domain 내부 material로 추가했다.
- `ConfigurationApprovalRequirement`가 contract/grant/open approval exposure 배열을 직접 `filter/map`하지 않고, approval evidence material이 required exposure reason을 제공하도록 정리했다.
- contract approval, grant approval, open approval reason 병합 순서와 `ConfigurationApprovalRequirement` public snapshot/required semantics는 유지했다.
- `ConfigurationRuntimeSurface`가 제공하는 approval reason output과 projection contract는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-configuration.test.ts`: 1 file / 28 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 634 tests passed

### Agent Definition: definition assignment material

진행 내용:

- `DefinitionAssignmentList`를 agent definition domain 내부 material로 추가했다.
- scope coverage, scope extension/narrowing, skill add/remove, MCP connect/disconnect가 raw array membership/removal logic을 직접 반복하지 않도록 정리했다.
- 기존 exported compatibility helper 함수 이름과 반환 shape는 유지했다.
- scope/skill/MCP assignment 변경은 idempotent하게 동작하고 source agent definition 배열을 mutate하지 않는 semantics를 focused test로 보강했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-definition.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-definition.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 635 tests passed

### Agent Definition: instruction inheritance review material

진행 내용:

- `DefinitionInstructionInheritanceReview`를 agent definition domain 내부 material로 추가했다.
- `DefinitionInstructionInheritancePlan`이 personal definition update 후보를 `undefined`로 흘려보낸 뒤 type guard filter로 제거하지 않고, review material이 update 대상 목록을 제공하도록 정리했다.
- base instruction inheritance 여부, override 보존, updated personal definition snapshot isolation semantics는 유지했다.
- 기존 `DefinitionInstructionInheritancePlan` public API와 compatibility helper는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- agent-definition.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-definition.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 635 tests passed

### Runtime Preparation: material slot inventory

진행 내용:

- `PreparationMaterialSlotInventory`를 runtime preparation domain 내부 material로 추가했다.
- `PreparationMaterialPresence`가 present/missing slot 계산과 slot membership 판단을 직접 수행하지 않고, material slot inventory가 제공하는 결과를 사용하도록 정리했다.
- `PreparationMaterialPresence` public snapshot/output shape와 `hasPlan`, `hasConfiguration`, `hasGate`, `hasClearance`, `missing` semantics는 유지했다.
- required slot input은 inventory가 소유하도록 clone해 caller mutation으로부터 presence 판단을 보호했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 32 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 636 tests passed

### Runtime Preparation: issue collection material

진행 내용:

- `PreparationIssueCollection`을 runtime preparation domain 내부 material로 추가했다.
- `PreparationIssueReview`가 blocking issue filtering, issue count, summary extraction을 직접 수행하지 않고 issue collection material이 제공하는 결과를 사용하도록 정리했다.
- `PreparationIssueReview` public snapshot/output shape와 `hasBlockingIssue`, `blockingSummaries`, `primaryBlockingSummary`, `summaries` semantics는 유지했다.
- readiness와 preparation policy에서 사용하는 issue review API는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 32 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 636 tests passed

### Runtime Preparation: package state readiness material

진행 내용:

- `PreparationStatePackageReadiness`를 runtime preparation domain 내부 material로 추가했다.
- `PreparationPackageAcceptanceReview`가 state snapshot의 raw `kind`를 직접 비교하지 않고, package state readiness material이 package preparation 허용 여부와 rejection reason을 제공하도록 정리했다.
- `DefaultPreparationPackagePolicy`의 accepted/state_not_ready/missing_configuration decision semantics와 snapshot output은 유지했다.
- state readiness 판단은 policy 내부 material로 제한해 aggregate root나 application 계약을 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 32 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 636 tests passed

### Runtime Governance: requirement fulfillment set material

진행 내용:

- `RequirementFulfillmentSet`을 decision gate domain material로 추가했다.
- `GateProgress`와 `DefaultGateProgressPolicy`가 open blocking requirement 목록을 직접 `map/filter`하지 않고 fulfillment set이 제공하는 open blocking summary를 사용하도록 정리했다.
- gate progress/progress policy의 accepted/open_blocking_requirement/decision_waiting semantics와 snapshot output은 유지했다.
- fulfillment set은 requirement snapshot을 기반으로 생성될 수 있어 policy와 aggregate progress 양쪽에서 재사용할 수 있도록 했다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Governance: gate requirement collection material

진행 내용:

- `GateRequirementCollection`을 decision gate aggregate 내부 material로 추가했다.
- `GateRequirements`가 requirement count, open blocking filtering, open blocking requirement ref projection을 직접 수행하지 않고 collection material이 제공하는 결과를 사용하도록 정리했다.
- `GateRequirements` public snapshot/output shape와 `hasOpenBlockingRequirement`, `openBlockingCount`, `openBlockingRequirementRefs` semantics는 유지했다.
- requirement snapshots와 open blocking ref snapshots는 기존처럼 caller mutation으로부터 격리된다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Governance: gate signal and revision collection materials

진행 내용:

- `GateSignalCollection`과 `GateRevisionCollection`을 decision gate aggregate 내부 material로 추가했다.
- `GateSignals`가 signal count, signal kind projection, guardrail blocking signal 판단을 직접 수행하지 않고 signal collection material이 제공하는 결과를 사용하도록 정리했다.
- `GateRevisions`가 revision count, evidence-backed revision filtering/ref projection을 직접 수행하지 않고 revision collection material이 제공하는 결과를 사용하도록 정리했다.
- `GateSignals`와 `GateRevisions` public snapshot/output shape와 snapshot isolation semantics는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Governance: policy hook decision tally material

진행 내용:

- `PolicyHookDecisionTally`를 decision gate domain 내부 material로 추가했다.
- `PolicyHookDispatch`가 hook decision count 집계를 직접 loop로 계산하지 않고 decision tally material이 제공하는 count/block/warn/modify 결과를 사용하도록 정리했다.
- `PolicyHookDispatch` summary/snapshot output shape와 `blocked`, `warnings`, `modified`, `decisions` count semantics는 유지했다.
- runtime policy hook dispatch는 여전히 provider/framework와 무관한 governance material로 남겨두었다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `decision-gate.test.ts`: 1 file / 31 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Trust: knowledge evidence signal set material

진행 내용:

- `RuntimeKnowledgeEvidenceSignalSet`을 confidence domain 내부 material로 추가했다.
- `RuntimeKnowledgeSignals`가 risk evidence id, verification evidence id, risk/verification signal count를 직접 `filter/reduce`로 계산하지 않고 knowledge evidence signal set이 제공하는 결과를 사용하도록 정리했다.
- `RuntimeKnowledgeSignals` public snapshot/output shape와 `hasRiskSignals`, `hasVerificationSignals` semantics는 유지했다.
- evidence signal set은 source evidence를 clone해 caller mutation으로부터 signal calculation을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Trust: knowledge role evidence set material

진행 내용:

- `RuntimeKnowledgeRoleEvidenceSet`을 confidence domain 내부 material로 추가했다.
- `RuntimeKnowledgeRoleSupport`가 role support matching evidence를 직접 `filter/map`하지 않고 role evidence set이 제공하는 matching evidence ids를 사용하도록 정리했다.
- role support의 minimum confidence threshold, supported flag, matching evidence count/id snapshot semantics는 유지했다.
- role evidence set은 source knowledge evidence를 clone해 caller mutation으로부터 support 판단을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Trust: approval demand sources material

진행 내용:

- `RuntimeApprovalDemandSources`를 confidence domain 내부 material로 추가했다.
- `RuntimeApprovalDemandSourceSet`이 tool/MCP/assistant hook load별 approval-required capability ref를 직접 `filter/map`하지 않고 approval demand sources material이 제공하는 결과를 사용하도록 정리했다.
- `requires_approval` 상태만 approval demand로 보는 기존 semantics와 source-specific ref format(`mcp:*`, `assistant_hook:*`)은 유지했다.
- approval demand sources material은 source load input을 clone해 caller mutation으로부터 demand source calculation을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Trust: required context load set material

진행 내용:

- `RequiredContextLoadSet`을 confidence domain 내부 material로 추가했다.
- `RequiredContextLoadKinds`가 context load input에서 required context kind를 직접 `filter/map`하지 않고 required context load set이 제공하는 결과를 사용하도록 정리했다.
- `required === true`인 load만 runtime context requirement로 반영하는 기존 semantics와 dedupe behavior는 유지했다.
- required context load set은 source load input을 clone해 caller mutation으로부터 required context calculation을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 637 tests passed

### Runtime Consensus: consensus output set material

진행 내용:

- `ConsensusOutputSet`을 confidence consensus domain 내부 material로 추가했다.
- `ConsensusEvaluation`이 quorum status, unresolved risks, approval-required output 판단을 직접 raw output array에서 계산하지 않고 consensus output set이 제공하는 결과를 사용하도록 정리했다.
- agreement score/dissent 알고리즘, quorum/request_context/proceed_with_approval/proceed/stop decision semantics는 유지했다.
- consensus output set은 source outputs를 clone해 caller mutation으로부터 quorum/risk/approval 판단을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- consensus-evaluation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `consensus-evaluation.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 638 tests passed

### Runtime Consensus: agreement matrix material

진행 내용:

- `ConsensusAgreementMatrix`를 confidence consensus domain 내부 material로 추가했다.
- `ConsensusEvaluation`이 pair agreement score 평균과 dissent count를 직접 nested loop로 계산하지 않고 agreement matrix material이 제공하는 결과를 사용하도록 정리했다.
- tokenization, pair agreement scoring, dissent threshold `0.35`, average rounding semantics는 유지했다.
- consensus agreement matrix는 source outputs를 clone해 caller mutation으로부터 agreement/dissent calculation을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- consensus-evaluation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `consensus-evaluation.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 638 tests passed

### Runtime Trust: agent candidate set material

진행 내용:

- `ConfidenceAgentCandidateSet`을 confidence domain 내부 material로 추가했다.
- `ConfidenceAgentCandidateRoster`가 candidate count/id projection, spawn candidate selection, review candidate filtering을 직접 수행하지 않고 candidate set material이 제공하는 결과를 사용하도록 정리했다.
- `role === 'review'` 또는 `scope`에 `review`가 포함된 agent를 review candidate로 보는 기존 semantics는 유지했다.
- candidate set은 source candidates를 clone해 caller mutation으로부터 roster selection을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 638 tests passed

### Runtime Trust: context finding collection material

진행 내용:

- `ConfidenceContextFindingCollection`을 confidence domain 내부 material로 추가했다.
- `ConfidenceContextFindingMessages`가 context inspection/verdict의 missing context, risky context, misplaced context message 조립을 직접 수행하지 않고 finding collection material이 제공하는 결과를 사용하도록 정리했다.
- public `ConfidenceContextFindingMessages` API와 snapshot shape은 유지했다.
- finding collection은 source inspection findings와 verdict candidate list에서 message 값을 materialize해 caller mutation으로부터 finding message projection을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 638 tests passed

### Runtime Trust: approval collection material

진행 내용:

- `ConfidenceApprovalCollection`을 confidence domain 내부 material로 추가했다.
- `ConfidenceApprovalSet`이 approval dedupe, blank filtering, count, snapshot 생성을 직접 수행하지 않고 approval collection material이 제공하는 결과를 사용하도록 정리했다.
- public `ConfidenceApprovalSet` API와 snapshot shape은 유지했다.
- approval collection은 source approval list를 materialize해 caller mutation으로부터 approval decision projection을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 638 tests passed

### Runtime Trust: work area classification material

진행 내용:

- `ConfidenceWorkAreaSet`을 confidence domain 내부 material로 추가했다.
- `DefaultExecutionTaskClassifier`와 `DomainComplexityConfidenceEvaluator`가 raw `workAreaIds` 배열을 직접 조회하지 않고 work area material이 제공하는 code change/design/document/multiple area 판단을 사용하도록 정리했다.
- 기존 `DefaultExecutionTaskClassifier` semantics는 유지했다. 특히 현재 classifier에서 `data`, `devops` work area는 계속 `code_change`로 분류한다.
- 기존 `ExecutionTaskClassInference`는 agent scope/intent 기반 value object로 유지했다. 두 모델의 `data/devops` 의미가 다르므로 이번 slice에서는 통합하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 639 tests passed

### Runtime Trust: report finding materialization cleanup

진행 내용:

- `ExecutionConfidenceReportBuilder`가 `ConfidenceContextFindingMessages` material을 한 번만 생성해 report의 `missingContext`, `risks` projection에 사용하도록 정리했다.
- public `ExecutionConfidenceReport` shape과 trace summary semantics는 유지했다.
- confidence report build 경로에서 같은 domain read material을 반복 호출하지 않도록 하여 report materialization 협력을 더 명확하게 만들었다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 639 tests passed

### Runtime Trust: dimension evaluator collection material

진행 내용:

- `ConfidenceDimensionEvaluatorCollection`을 confidence domain 내부 material로 추가했다.
- `ConfidenceDimensionEvaluationSet`이 evaluator list iteration과 id별 evaluated dimension map 생성을 직접 수행하지 않고 evaluator collection material이 제공하는 결과를 사용하도록 정리했다.
- 누락된 dimension은 기존처럼 score `1` fallback dimension으로 채우는 semantics를 유지했다.
- evaluator collection은 source evaluator list를 clone해 caller mutation으로부터 dimension evaluation 구성을 보호한다.

검증:

- `npm --prefix features/agent-runtime test -- execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execution-confidence.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Dynamic Workflow: evidence rule set material

진행 내용:

- `DynamicWorkflowEvidenceRuleSet`을 dynamic workflow evidence compiler application material로 추가했다.
- `createDynamicWorkflowEvidenceCompiler`가 rule array를 직접 `map`해 role need source를 만들지 않고 rule set material이 rule 실행과 `DynamicWorkflowRoleNeedPortfolio` 병합을 조율하도록 정리했다.
- role need priority merge와 dedupe semantics는 기존처럼 confidence domain의 `DynamicWorkflowRoleNeedPortfolio`가 담당한다.
- rule set은 source rule list를 clone해 compiler 생성 이후 caller mutation으로부터 evidence compilation 구성을 보호한다.
- rule 자체는 application 협력 객체로 유지했다. route/output/context recovery adapter detail이 섞여 있어 domain으로 이동하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Dynamic Workflow: planning material

진행 내용:

- `DynamicWorkflowPlanningMaterial`을 dynamic workflow planning application material로 추가했다.
- `DynamicWorkflowPlanningSession.plan()`이 spawn budget, confidence outcome, runtime execution, evidence role needs를 직접 흩어서 만들지 않고 planning material을 통해 읽도록 정리했다.
- collaboration planning, decision policy, trigger policy, plan projection의 기존 협력 순서와 public plan output shape은 유지했다.
- planning material은 role need output을 clone해 downstream planning 과정에서 source evidence result를 직접 노출하지 않도록 했다.
- 이 material은 `RuntimeExecutionPlan`, `ExecutionConfidenceOutcome`, evidence compiler를 조합하는 application orchestration boundary로 유지했다. 새 domain bounded context로 승격하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Context Assembly: manifest material

진행 내용:

- `ContextAssemblyManifestMaterial`을 context assembly application read material로 추가했다.
- `ContextAssemblyManifestProjector`가 handoff manifest, capability access, selected capability projection을 직접 조립하지 않고 manifest material이 제공하는 projection을 사용하도록 정리했다.
- public `ContextAssemblyManifestProjection` shape과 `contextAssemblyManifestProjection(plan)` wrapper는 유지했다.
- capability access 판단은 기존처럼 tooling domain의 `ToolCapabilityLoadMaterial`이 담당하고, handoff status projection은 `HandoffPackagePlanManifest`가 담당한다.
- 이 material은 application read-model projection boundary로 유지했다. SDK/CLI/provider detail 또는 새 domain bounded context를 추가하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Runtime Capability Projection: source material

진행 내용:

- `RuntimeToolProjectionSourceMaterial`을 runtime tool projection application material로 추가했다.
- `RuntimeToolProjectionManifest.from()`이 `RuntimeCapabilityProjectionMaterial`에서 plan id, agent id, skill, MCP, native tool, approval projection을 직접 흩어서 꺼내지 않고 source material을 통해 읽도록 정리했다.
- public `RuntimeToolProjectionManifest`, `projectRuntimeTools`, instruction/environment helper behavior는 유지했다.
- capability projection 판단은 기존처럼 tooling domain의 `RuntimeCapabilityProjectionMaterial`이 담당하고, SDK/CLI/env 변환은 application projection boundary에 남겼다.
- domain 계층에 execution surface, manifest snapshot, filesystem sandbox, provider detail을 추가하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Runtime Trust: task profile derivation material

진행 내용:

- `RuntimeTaskProfileDerivationMaterial`을 runtime task profile deriver application material로 추가했다.
- `createRuntimeTaskProfileDeriver().derive()`가 runtime execution output, route requirement, handoff carryover, context inspection risk material을 직접 흩어서 조립하지 않고 derivation material이 제공하는 input을 사용하도록 정리했다.
- task profile 판단은 기존처럼 confidence domain의 `RuntimeTaskProfileDerivation`이 담당한다.
- public `RuntimeTaskProfileDeriver` API와 returned `RuntimeTaskProfile` snapshot shape은 유지했다.
- 이 material은 `ContextAssemblyPlan`과 inbound inspection/verification/knowledge evidence를 domain derivation input으로 바꾸는 application boundary로 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 640 tests passed

### Handoff: evidence rule set material

진행 내용:

- `HandoffEvidenceRuleSet`을 handoff domain 내부 material로 추가했다.
- `HandoffEvidenceGateEvaluator`가 rule list를 직접 `flatMap`하지 않고 rule set material이 `HandoffEvidenceRuleInput`을 평가해 reload request draft를 산출하도록 정리했다.
- `HandoffReloadRequestFactory`는 기존처럼 draft를 concrete reload request로 생성하는 책임만 유지한다.
- evaluator 생성 이후 caller가 source rule list를 변경해도 evaluation 구성이 흔들리지 않도록 rule list를 materialize한다.
- public `HandoffEvidenceGateEvaluator`, `HandoffEvidenceGateOutcome`, `HandoffEvidenceGateReport` behavior와 shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- handoff-evidence-gate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `handoff-evidence-gate.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Observation: preparation trace sections

진행 내용:

- `GuardrailTraceSection`과 `HookDispatchTraceSection`을 runtime preparation trace application section으로 추가했다.
- `projectRuntimePreparationTrace()`가 guardrail/hook dispatch list를 직접 loop로 기록하지 않고 section object에 위임하도록 정리했다.
- trace item 생성과 status 판단은 기존처럼 trace domain의 `RuntimePreparationTrace`가 담당한다.
- `HandoffTraceSection`과 동일한 section 협력 패턴을 적용해 preparation trace projector가 timeline orchestration에 집중하도록 정리했다.
- public `projectRuntimePreparationTrace`와 `createRuntimePreparationTraceProjector` behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation-trace.test.ts`: 1 file / 22 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Dynamic Workflow: materialization request material

진행 내용:

- `DynamicWorkflowMaterializationRequestMaterial`을 dynamic workflow materialization use-case application material로 추가했다.
- `createMaterializeDynamicWorkflowPlanUseCase().conduct()`가 validation 실행 결과와 materialization input을 직접 조립하지 않고 request material이 제공하는 input을 사용하도록 정리했다.
- plan validation은 기존처럼 injected `ValidateDynamicWorkflowPlan` inbound port가 담당하고, materialization 판단은 `DynamicWorkflowPlanMaterialization` domain object가 담당한다.
- public `MaterializeDynamicWorkflowPlan` input/output shape과 validation/materialization order는 유지했다.
- 새 domain bounded context나 public export를 추가하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Trust: confidence evaluation request material

진행 내용:

- `RuntimeConfidenceEvaluationRequestMaterial`을 runtime confidence preparation application material로 추가했다.
- `DefaultRuntimeConfidencePreparer.prepare()`가 confidence task policy, agent scope, runtime manifest, loaded context inventory, inspection, tool policy, runtime task profile, verification signals를 직접 evaluator input으로 조립하지 않고 request material이 제공하는 input을 사용하도록 정리했다.
- confidence 판단은 기존처럼 `EvaluateExecutionConfidence` inbound port와 confidence domain의 evaluator가 담당한다.
- public `RuntimeConfidencePreparation` shape과 preparation flow order는 유지했다.
- 이 material은 `RuntimeExecutionPreparationInput`, manifest, inspection을 confidence evaluator input으로 변환하는 application boundary로 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: context assembly input material

진행 내용:

- `RuntimeContextAssemblyInputMaterial`을 runtime preparation application material로 추가했다.
- `DefaultRuntimeContextAssemblyPreparer.prepare()`가 `CreateContextAssemblyPlanInput` object literal을 직접 길게 조립하지 않고 assembly input material이 제공하는 input을 사용하도록 정리했다.
- context budget 계산은 기존처럼 `RuntimeContextBudgetMaterial`이 담당하고, assembly plan 생성은 기존 `ContextAssemblyPlanBuilder`가 담당한다.
- public `RuntimeAssemblyPreparation` shape과 context assembly preparation order는 유지했다.
- 이 material은 `RuntimeExecutionPreparationInput`과 budget report를 context assembly builder input으로 변환하는 application boundary로 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Dynamic Workflow: runtime workflow request material

진행 내용:

- `RuntimeDynamicWorkflowRequestMaterial`을 runtime dynamic workflow preparation application material로 추가했다.
- `DefaultRuntimeDynamicWorkflowPreparer.prepare()`가 dynamic workflow planner input과 materializer input을 직접 조립하지 않고 request material이 제공하는 input을 사용하도록 정리했다.
- review escalation 판단은 기존처럼 `DynamicWorkflowReviewEscalationMaterial`과 injected review escalation policy가 담당한다.
- public `RuntimeDynamicWorkflowPreparation` shape과 plan/materialize order는 유지했다.
- 이 material은 runtime request, assembly, confidence, inspection, dynamic workflow preparation material을 dynamic workflow inbound port input으로 변환하는 application boundary로 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: execution preparation result material

진행 내용:

- `RuntimeExecutionPreparationResultMaterial`을 prepare runtime execution use-case application material로 추가했다.
- `createPrepareRuntimeExecutionUseCase().conduct()`가 final `RuntimeExecutionPreparation` object literal을 직접 조립하지 않고 result material이 제공하는 preparation을 사용하도록 정리했다.
- trace projector가 빈 trace projection을 가진 preparation을 받아 최종 trace items를 붙이는 기존 순서는 유지했다.
- runtime knowledge evidence preparation projection은 기존처럼 `WorkflowKnowledgeEvidenceSet`이 담당한다.
- public `RuntimeExecutionPreparation` output shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: manifest and inspection request material

진행 내용:

- `RuntimeManifestInputMaterial`을 prepare runtime execution use-case application material로 추가했다.
- `DefaultRuntimeManifestPreparer.prepare()`가 `createChatRuntimeManifestSnapshot` input object literal을 직접 조립하지 않고 manifest input material이 제공하는 input을 사용하도록 정리했다.
- `RuntimeContextInspectionRequestMaterial`을 context inspection preparation application material로 추가했다.
- `DefaultRuntimeInspectionPreparer.prepare()`가 `InspectContextInput` object literal과 loaded context projection을 직접 조립하지 않고 inspection request material이 제공하는 input을 사용하도록 정리했다.
- manifest snapshot 생성은 기존 `createChatRuntimeManifestSnapshot`이 담당하고, loaded context projection은 기존 `RuntimeLoadedContextMaterial`이 담당한다.
- public `RuntimeManifestPreparer`, `RuntimeInspectionPreparer`, `InspectContext`, `RuntimeExecutionPreparation` 계약과 preparation order는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: guardrail dispatch material

진행 내용:

- `RuntimeGuardrailDispatchMaterial`을 runtime guardrail preparation application material로 추가했다.
- `DefaultRuntimeGuardrailPreparer.prepare()`가 `before_subagent_start` hook dispatch input을 직접 조립하지 않고 guardrail dispatch material이 제공하는 input을 사용하도록 정리했다.
- handoff start requirement 판단은 기존처럼 `HandoffPackageStartRequirement`가 담당하고, blocking source 판단은 기존처럼 `GateGuardrailMaterial`이 담당한다.
- public `RuntimeGuardrailPreparer`, `RuntimePolicyHookDispatcher`, `RuntimeGuardrailPreparation` 계약과 hook dispatch order는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: lifecycle material inputs

진행 내용:

- `RuntimePreparationMaterialInput`을 runtime preparation lifecycle application material로 추가했다.
- `DefaultRuntimePreparationLifecyclePreparer.prepare()`가 preparation material input과 clearance review 조립을 직접 수행하지 않고 material input object에 위임하도록 정리했다.
- `RuntimeConfigurationMaterialInput`을 execution configuration preparation material로 추가했다.
- `DefaultRuntimeConfigurationPreparer.prepare()`가 runtime execution ref, boundary, output contract, grant list를 직접 material input으로 조립하지 않고 configuration material input을 사용하도록 정리했다.
- `RuntimeGateMaterialInput`을 decision gate preparation material로 추가했다.
- `DefaultRuntimeGatePreparer.prepare()`가 confidence/guardrail gate material input을 직접 조립하지 않고 gate material input object에 위임하도록 정리했다.
- factory는 기존처럼 `RuntimePreparationFactory`, `ConfigurationFactory`, `GateFactory`가 aggregate root 생성만 담당하고, 판단은 기존 domain material/policy가 담당한다.
- public lifecycle preparer contracts와 runtime preparation lifecycle order는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 32 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: driver tool projection material

진행 내용:

- `RuntimeDriverToolProjectionMaterial`을 runtime driver session application material로 추가했다.
- `DefaultRuntimeDriverToolProjector.project()`가 `projectRuntimeTools` input object literal을 직접 조립하지 않고 driver tool projection material이 제공하는 input을 사용하도록 정리했다.
- 실제 tool/skill/MCP/native tool projection 판단은 기존처럼 `projectRuntimeTools`와 tooling domain projection 객체가 담당한다.
- public `RuntimeDriverToolProjector`, `projectRuntimeDriverTools`, `RuntimeToolProjection` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: application side-effect writers

진행 내용:

- `AppliedImprovementApplicationWriter`를 improvement application writer로 추가했다.
- `createApplyImprovementUseCase().conduct()`가 workflow declaration, agent definition, quality profile, dashboard update 저장과 workflow event publish loop를 직접 수행하지 않고 application writer에 위임하도록 정리했다.
- improvement 판단과 적용 materialization은 기존처럼 `QualityProfile`, `AppliedImprovementPlan`, `AppliedImprovementApplicationMaterial`, `HarnessDashboardImprovementRecording` domain object가 담당한다.
- `ImprovementRollbackRestorationWriter`를 rollback restoration writer로 추가했다.
- `createRollbackImprovementUseCase().conduct()`가 rollback restoration 저장 loop를 직접 수행하지 않고 restoration writer에 위임하도록 정리했다.
- rollback 판단은 기존처럼 `HarnessDashboardImprovementSelection`과 rollback restoration domain object가 담당한다.
- public `ApplyImprovement`, `RollbackImprovement` 계약과 repository/event side effect 순서는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `applied-improvement.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Capability: tool planning material

진행 내용:

- `AgentToolPlanningMaterial`을 tool runtime application material로 추가했다.
- `createAgentToolPlanner().plan()`이 evidence source 실행, request evidence 병합 대상, policy allowance selection input을 직접 조립하지 않고 planning material에 위임하도록 정리했다.
- tool recommendation 판단은 기존처럼 `ToolCapabilityRecommendationSet`, `ToolRecommendationPolicyAllowance`, `ToolRecommendationRequestText` domain object가 담당한다.
- public `AgentToolPlanner`, `planAgentTools`, `ToolRecommendationEvidenceSource` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Plan: workflow generation request material

진행 내용:

- `WorkflowPlanGenerationRequestMaterial`을 workflow plan generation application material로 추가했다.
- `createGenerateWorkflowPlanUseCase().execute()`가 structured generation input과 generated workflow plan materialization을 직접 조립하지 않고 generation request material이 제공하는 input/result를 사용하도록 정리했다.
- retry schedule과 attempt reporting은 기존처럼 `WorkflowPlanGenerationRetrySchedule`이 담당한다.
- prompt 생성과 plan result normalization은 기존처럼 `WorkflowPlannerPrompt`, `WorkflowPlanGenerationResult` domain object가 담당한다.
- public `createGenerateWorkflowPlanUseCase`, `buildFallbackPlan`, `WorkflowGenerationError` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: agent execution selection material

진행 내용:

- `AgentExecutionSelectionMaterial`을 model execution application material로 추가했다.
- `DefaultAgentExecutionSelector.select()`가 `RuntimeExecutionSurfaceSelection` input object literal을 직접 조립하지 않고 selection material이 제공하는 input을 사용하도록 정리했다.
- execution surface/framework/reasoning 판단은 기존처럼 `RuntimeExecutionSurfaceSelection` domain object가 담당한다.
- public `AgentExecutionSelector`, `selectAgentExecution`, `AgentExecutionSelection` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-execution-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-execution-selection.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Agent Definition: inheritance sync writer

진행 내용:

- `AgentConfigurationInheritanceWriter`를 agent definition sync application writer로 추가했다.
- `createSyncAgentConfigurationUseCase().conduct()`가 personal agent definition 저장 루프를 직접 수행하지 않고 inheritance writer에 위임하도록 정리했다.
- instruction inheritance 판단은 기존처럼 `DefinitionInstructionInheritancePlan` domain object가 담당한다.
- public `SyncAgentConfiguration`, `SyncOutcome` 계약과 repository side effect 순서는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-definition.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-definition.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: auto apply runner

진행 내용:

- `AutoApplyImprovementRunner`를 auto apply improvement application runner로 추가했다.
- `createAutoApplyImprovementUseCase().conduct()`가 selected proposal id를 직접 loop로 적용하지 않고 runner에 위임하도록 정리했다.
- auto-apply 대상 선정은 기존처럼 `AutoApplyImprovementSelection`과 `HarnessDashboardRecentImprovements` domain object가 담당한다.
- 실제 proposal 적용은 기존처럼 `ApplyImprovement` inbound port가 담당한다.
- public `AutoApplyImprovement`, `AutoApplyOutcome` 계약과 apply order는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `applied-improvement.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: generated text reply stream

진행 내용:

- `GeneratedTextReplyStream`을 generate agent reply fallback application material로 추가했다.
- `textReplyEvents()`가 generated text를 직접 `WorkflowAITextReply` stream events로 변환하지 않고 text reply stream object에 위임하도록 정리했다.
- text chunking과 stream event projection 판단은 기존처럼 `WorkflowAITextReply` domain object가 담당한다.
- public `GenerateAgentReply` fallback behavior와 `WorkflowAIClient.streamText` 우선순위는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-agent-reply-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-agent-reply-use-case.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Plan: workflow declaration requirement

진행 내용:

- `RequiredWorkflowDeclaration`을 workflow declaration use-case application requirement helper로 추가했다.
- `createAdjustWorkflowSpecUseCase`, `createAdjustWorkflowPolicyUseCase`, `createRefreshWorkflowArtifactsUseCase`가 declaration 조회 실패 판단을 각 use-case에 반복해서 직접 작성하지 않고 requirement helper에 위임하도록 정리했다.
- workflow declaration transition은 기존처럼 `flowSpecAdjusted`, `flowPolicyAdjusted`, `flowArtifactsRefreshed` domain functions가 담당한다.
- public adjust/refresh use-case 계약과 missing declaration error message는 유지했다.

검증:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Agent Definition: required agent definition

진행 내용:

- `RequiredAgentDefinition`을 workflow declaration use-case application requirement helper로 추가했다.
- `createDeclareWorkflowUseCase().conduct()`가 from/to agent 존재 확인을 직접 repository 분기로 처리하지 않고 requirement helper에 위임하도록 정리했다.
- workflow declaration 생성은 기존처럼 `flowDeclared`, `defaultWorkflowSpec`, `defaultExecutionPolicy` domain functions/material이 담당한다.
- public `DeclareWorkflow`, `WorkflowDeclarationOutcome` 계약과 missing agent error message는 유지했다.

검증:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Quality: required quality profile

진행 내용:

- `RequiredQualityProfile`을 quality improvement use-case application requirement helper로 추가했다.
- `createProposeImprovementUseCase().conduct()`가 quality profile과 workflow declaration missing check를 직접 repository 분기로 처리하지 않고 `RequiredQualityProfile`, `RequiredWorkflowDeclaration`에 위임하도록 정리했다.
- proposal 생성 판단과 중복 방지는 기존처럼 `QualityProfile` aggregate root가 담당한다.
- public `ProposeImprovement`, `ImprovementProposalOutcome` 계약과 missing profile/declaration error message는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- propose-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `propose-improvement-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: executable model resolution material

진행 내용:

- `ExecutableModelResolutionMaterial`을 model execution application material로 추가했다.
- `resolveExecutableModel()`이 executable model selection input과 public `ModelSettingsResolution` output을 직접 조립하지 않고 resolution material에 위임하도록 정리했다.
- provider/model/credential 선택 판단은 기존처럼 `ExecutableModelSelection` domain object가 담당한다.
- public `resolveExecutableModel`, `ModelSettingsResolution`, `ExecutableModelConfig` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- model-settings-resolver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `model-settings-resolver.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Governance: policy hook event dispatchers

진행 내용:

- `BeforeSubagentStartHookDispatcher`, `BeforeToolUseHookDispatcher`, `AfterToolResultHookDispatcher`를 runtime policy hook application dispatchers로 추가했다.
- `dispatchRuntimePolicyHooks()`가 각 event의 hook 실행 세부 절차를 직접 수행하지 않고 이벤트별 dispatcher에 위임하도록 정리했다.
- handoff 시작 판단은 기존처럼 `HandoffPackageStartReadiness`가 담당하고, tool guard posture 판단은 기존처럼 `ToolGuardDecisionPosture`가 담당한다.
- dispatch summary 생성은 기존처럼 `PolicyHookDispatch` domain object가 담당한다.
- public `dispatchRuntimePolicyHooks`, `runBeforeToolUseHooks`, `runAfterToolResultHooks`, `validateBeforeSubagentStart` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Material: context sufficiency review runner

진행 내용:

- `ContextSufficiencyReviewRunner`를 context sufficiency application runner로 추가했다.
- `createEvaluateContextSufficiencyUseCase().conduct()`가 immediate verdict와 external reviewer 호출 흐름을 직접 수행하지 않고 review runner에 위임하도록 정리했다.
- immediate/reviewer/reviewed verdict 판단은 기존처럼 `ContextSufficiencyReviewPlan` domain object가 담당한다.
- public `EvaluateContextSufficiency` 계약과 reviewer invocation behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- context-sufficiency-review.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `context-sufficiency-review.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Collaboration: dynamic workflow execution preparation input material

진행 내용:

- `DynamicWorkflowExecutionPreparationInputMaterial`을 dynamic workflow execution preparation application material로 추가했다.
- `createPrepareDynamicWorkflowExecutionUseCase().conduct()`가 route requirement 계산과 `DynamicWorkflowExecutionPreparationPlan` input 조립을 직접 수행하지 않고 input material에 위임하도록 정리했다.
- route requirement 판단은 기존처럼 `chatRuntimeRouteOf(...).requirement()`가 담당하고, execution preparation 판단은 기존처럼 `DynamicWorkflowExecutionPreparationPlan` domain object가 담당한다.
- public `PrepareDynamicWorkflowExecution` 계약과 output shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Governance: negotiation session material

진행 내용:

- `RuntimeNegotiationSessionMaterial`을 negotiation session application material로 추가했다.
- `createRunNegotiationSessionUseCase().conduct()`가 createdAt 보정, opening plan 생성 input, consensus 포함 output 조립을 직접 수행하지 않고 negotiation session material에 위임하도록 정리했다.
- negotiation opening 판단은 기존처럼 `RuntimeNegotiationSessionOpening`과 injected `RuntimeNegotiationPolicy`가 담당한다.
- public `RunNegotiationSession`, `NegotiationSession` 계약과 consensus projection behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Quality: heatmap computation runner

진행 내용:

- `QualityHeatmapComputationRunner`를 quality heatmap application runner로 추가했다.
- `QualityHeatmapProfileSelection`을 추가해 declaration id filter에 따른 profile selection을 명명된 application selection으로 분리했다.
- `QualityHeatmapMetricSelection`을 추가해 enabled metric selection retrieval을 분리했다.
- `QualityHeatmapAssessmentMaterial`을 추가해 `HarnessQualityAssessment` input과 existing dashboard lookup 조립을 분리했다.
- heatmap/assessment 판단은 기존처럼 `HarnessMetricCatalog`와 `HarnessQualityAssessment` domain object가 담당한다.
- public `ComputeQualityHeatmap` 계약과 dashboard 저장 behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `typecheck`: passed
- `harness-quality-assessment.test.ts`: 1 file / 5 tests passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Quality: observation and metric configuration runners

진행 내용:

- `WorkflowObservationRecordingRunner`를 workflow observation application runner로 추가했다.
- `createRecordWorkflowObservationUseCase().conduct()`가 quality profile rehydrate/create, observation 기록, metric assessment, profile 저장 흐름을 직접 나열하지 않고 recording runner에 위임하도록 정리했다.
- quality profile 상태 전이와 assessment 판단은 기존처럼 `QualityProfile` aggregate root가 담당한다.
- `HarnessMetricConfigurationMaterial`을 harness metric configuration application material로 추가했다.
- `createConfigureHarnessMetricsUseCase().conduct()`가 metric catalog rehydrate, configuration 적용, saveAll side effect를 직접 조립하지 않고 configuration material에 위임하도록 정리했다.
- metric configuration 판단은 기존처럼 `HarnessMetricCatalog` domain root가 담당한다.
- public `RecordWorkflowObservation`, `ConfigureHarnessMetrics`, `HarnessMetricConfigOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- quality-profile.test.ts`
- `npm --prefix features/agent-runtime test -- configure-harness-metrics-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `quality-profile.test.ts`: 1 file / 15 tests passed
- `configure-harness-metrics-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Observation: execution trace recording writer

진행 내용:

- `ExecutionTraceRecordingWriter`를 execution trace application writer로 추가했다.
- `createRecordExecutionTraceUseCase()`가 trace initialize, event append, completion side effect를 직접 repository 호출로 노출하지 않고 writer에 위임하도록 정리했다.
- trace root 생성은 기존처럼 `AgentTrace.start()` domain root가 담당한다.
- public `RecordExecutionTrace` 계약과 repository side effect behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-trace.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-trace.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Capability: load planning material

진행 내용:

- `RuntimeCapabilityProvisioningInputMaterial`을 runtime capability load planning application material로 추가했다.
- `RuntimeCapabilityLoadPlanMaterial`을 추가해 provisioning outcome에서 runtime load plan으로 변환하는 projection을 분리했다.
- `RuntimeCapabilityLoadPlanner.plan()`이 route requirement와 provisioning input 조립, runtime load output projection을 직접 수행하지 않고 material에 위임하도록 정리했다.
- capability provisioning 판단은 기존처럼 `ToolCapabilityProvisioningRequest`와 tooling domain object가 담당한다.
- public `RuntimeCapabilityLoadPlanner`, `RuntimeCapabilityLoadPlan`, `RuntimeSelectedCapabilities` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Material: context load planning material

진행 내용:

- `RuntimeContextLoadPlanningMaterial`을 context load planning application material로 추가했다.
- `RuntimeContextLoadPlanner.plan()`이 route requirement 계산과 `ContextPackageLoadPlan` input 조립을 직접 수행하지 않고 planning material에 위임하도록 정리했다.
- context load 판단은 기존처럼 `ContextPackageLoadPlan` domain object가 담당한다.
- public `RuntimeContextLoadPlanner` behavior와 context assembly output shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Collaboration: dynamic workflow evidence material

진행 내용:

- `DynamicWorkflowEvidenceMaterial`을 dynamic workflow evidence compiler application material로 추가했다.
- `createDynamicWorkflowEvidenceCompiler().compile()`이 optional workflow evidence 보정과 rule input 조립을 직접 수행하지 않고 evidence material에 위임하도록 정리했다.
- 각 evidence rule은 기존처럼 injected role need policy engine에 판단을 위임한다.
- public `DynamicWorkflowEvidenceCompiler`, `DynamicWorkflowEvidenceRule`, evidence rule class 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-runtime-driver.test.ts`, `chat-runtime-context.test.ts`: 2 files / 63 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Plan: workflow plan generation runner

진행 내용:

- `WorkflowPlanGenerationRunner`를 workflow plan generation application runner로 추가했다.
- `createGenerateWorkflowPlanUseCase().execute()`가 retry schedule 순회, attempt callback, AI structured generation 호출, generation error 생성을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- prompt/result material 조립은 기존처럼 `WorkflowPlanGenerationRequestMaterial`이 담당하고, retry attempt source는 기존처럼 `WorkflowPlanGenerationRetrySchedule` domain object가 담당한다.
- public `createGenerateWorkflowPlanUseCase`, `WorkflowGenerationError`, `buildFallbackPlan` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: applied improvement application runner

진행 내용:

- `AppliedImprovementApplicationRunner`를 applied improvement application runner로 추가했다.
- `createApplyImprovementUseCase().conduct()`가 proposal selection, quality profile rehydrate, accepted proposal extraction, target resolution, application material 생성, dashboard recording, writer 호출을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- improvement application 판단과 target별 적용은 기존처럼 `QualityProfile`, `AppliedImprovementPlan`, `AppliedImprovementApplicationMaterial`, `HarnessDashboardImprovementRecording` domain object가 담당한다.
- public `createApplyImprovementUseCase`, `ApplyImprovement`, `ApplyImprovementOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `applied-improvement.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: rollback application runner

진행 내용:

- `ImprovementRollbackApplicationRunner`를 rollback improvement application runner로 추가했다.
- `createRollbackImprovementUseCase().conduct()`가 dashboard improvement selection, rollback restoration 생성, restoration writer 호출을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- rollback 대상 선택과 restoration 판단은 기존처럼 `HarnessDashboardImprovementSelection` domain object가 담당한다.
- public `createRollbackImprovementUseCase`, `RollbackImprovement`, `RollbackOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `applied-improvement.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: auto-apply application runner

진행 내용:

- `AutoApplyImprovementRunner`가 declaration 단위 auto-apply selection, proposal application, outcome projection을 함께 수행하도록 정리했다.
- `createAutoApplyImprovementUseCase().conduct()`가 profile/dashboard 조회, recent improvements material 추출, proposal application 반복을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- auto-apply eligibility와 selection 판단은 기존처럼 `AutoApplyImprovementSelection`, `HarnessDashboardRecentImprovements`, `defaultImprovementPolicy` domain object가 담당한다.
- public `createAutoApplyImprovementUseCase`, `AutoApplyImprovement`, `AutoApplyOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-selection.test.ts applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `auto-apply-improvement-selection.test.ts`, `applied-improvement.test.ts`: 2 files / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Agent Definition: configuration sync runner

진행 내용:

- `AgentConfigurationSyncRunner`를 agent configuration sync application runner로 추가했다.
- `createSyncAgentConfigurationUseCase().conduct()`가 base definition lookup, personal definition lookup, inheritance plan 생성, writer 호출, outcome projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- instruction inheritance 판단은 기존처럼 `DefinitionInstructionInheritancePlan` domain object가 담당한다.
- public `createSyncAgentConfigurationUseCase`, `SyncAgentConfiguration`, `SyncOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-definition.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `agent-definition.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Material: handoff package plan open material

진행 내용:

- `HandoffPackagePlanOpenMaterial`을 handoff package planning application material로 추가했다.
- `HandoffPackagePlanBuilder.plan()`이 optional handoff flow, context load set, continuation review, reload policy, output evidence, selected capability projection을 직접 조립하지 않고 open material에 위임하도록 정리했다.
- handoff planning 판단은 기존처럼 `HandoffPlanningSession`, `HandoffPackagePlanningMaterial`, `HandoffReloadPlanPolicy` domain object가 담당한다.
- public `HandoffPackagePlanBuilder`, `HandoffContextPackageMaterializer` behavior와 handoff package output shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- handoff-package.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `handoff-package.test.ts`, `chat-runtime-context.test.ts`: 2 files / 66 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: execution preparation runner

진행 내용:

- `RuntimeExecutionPreparationRunner`를 runtime execution preparation application runner로 추가했다.
- `createPrepareRuntimeExecutionUseCase().conduct()`가 assembly, guardrail, manifest, inspection, confidence, dynamic workflow, preparation lifecycle, result projection, trace projection orchestration을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- 각 단계의 판단과 상태 전이는 기존처럼 injected preparer들과 `RuntimeExecutionPreparationResultMaterial`, runtime-preparation domain object가 담당한다.
- public `createPrepareRuntimeExecutionUseCase`, `PrepareRuntimeExecution`, `RuntimeExecutionPreparation` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts runtime-preparation.test.ts runtime-preparation-trace.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`, `runtime-preparation.test.ts`, `runtime-preparation-trace.test.ts`: 3 files / 99 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Workflow Declaration: artifact refresh runner

진행 내용:

- `WorkflowArtifactRefreshRunner`를 workflow artifact refresh application runner로 추가했다.
- `createRefreshWorkflowArtifactsUseCase().conduct()`가 declaration lookup, artifact refresh transition, repository save, outcome projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- artifact refresh 상태 전이는 기존처럼 `flowArtifactsRefreshed` domain function이 담당한다.
- 이 slice는 workflow declaration aggregate/root 도입을 수행하지 않았으며, 해당 모델 변경은 별도 설계 변경 후보로 유지한다.
- public `createRefreshWorkflowArtifactsUseCase` behavior와 output shape은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- quality-profile.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `quality-profile.test.ts`, `chat-runtime-context.test.ts`: 2 files / 60 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Workflow Declaration: declaration and adjustment runners

진행 내용:

- `WorkflowDeclarationRunner`를 workflow declaration application runner로 추가했다.
- `WorkflowSpecAdjustmentRunner`, `WorkflowPolicyAdjustmentRunner`를 workflow declaration adjustment application runners로 추가했다.
- `createDeclareWorkflowUseCase().conduct()`가 required agent lookup, default spec/policy merge, declaration creation, repository save, outcome projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- `createAdjustWorkflowSpecUseCase().conduct()`와 `createAdjustWorkflowPolicyUseCase().conduct()`가 required declaration lookup, domain transition, repository save, outcome projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- declaration/spec/policy 상태 전이는 기존처럼 `flowDeclared`, `flowSpecAdjusted`, `flowPolicyAdjusted` domain functions가 담당한다.
- 이 slice는 workflow declaration aggregate/root 도입을 수행하지 않았으며, 해당 모델 변경은 별도 설계 변경 후보로 유지한다.
- public `DeclareWorkflow`, `AdjustWorkflowSpec`, `AdjustWorkflowPolicy` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-spec.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `workflow-spec.test.ts`, `chat-runtime-context.test.ts`: 2 files / 47 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Capability: agent tool planning session

진행 내용:

- `AgentToolPlanningSession`을 tool runtime application planning session으로 추가했다.
- `createAgentToolPlanner().plan()`이 policy resolution, evidence source aggregation, recommendation selection, plan projection을 직접 수행하지 않고 planning session에 위임하도록 정리했다.
- tool recommendation 판단은 기존처럼 `ToolCapabilityRecommendationSet`, `ToolRecommendationPolicyAllowance`, `ToolRecommendationRequestText` tooling domain object가 담당한다.
- public `createAgentToolPlanner`, `planAgentTools`, `AgentToolPlanner`, `AgentToolPlanningInput` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`, `tool-capability-set.test.ts`: 2 files / 90 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Trust: task profile deriver collaborator

진행 내용:

- `DefaultRuntimeTaskProfileDeriver`를 runtime task profile application collaborator로 추가했다.
- `createRuntimeTaskProfileDeriver()`가 익명 객체를 반환하지 않고 명시적인 deriver collaborator를 반환하도록 정리했다.
- task profile derivation input 조립은 기존처럼 `RuntimeTaskProfileDerivationMaterial`이 담당하고, task profile 판단은 기존처럼 `RuntimeTaskProfileDerivation` confidence domain object가 담당한다.
- public `createRuntimeTaskProfileDeriver`, `RuntimeTaskProfileDeriver` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-task-profile.test.ts chat-runtime-context.test.ts execution-confidence.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-task-profile.test.ts`, `chat-runtime-context.test.ts`, `execution-confidence.test.ts`: 3 files / 84 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Execution Configuration: executable model resolver collaborator

진행 내용:

- `ExecutableModelResolver`를 model execution application collaborator로 추가했다.
- `resolveExecutableModel()`이 executable model selection과 public resolution projection을 직접 수행하지 않고 resolver collaborator에 위임하도록 정리했다.
- model/provider/credential 선택 판단은 기존처럼 `ExecutableModelSelection` execution-configuration domain object가 담당한다.
- public `resolveExecutableModel`, `ModelSettingsResolution`, `ExecutableModelConfig` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- model-settings-resolver.test.ts agent-execution-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `model-settings-resolver.test.ts`, `agent-execution-selection.test.ts`: 2 files / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: AI generation collaborators

진행 내용:

- `AgentReplyStreamGenerator`를 agent reply generation application collaborator로 추가했다.
- `createGenerateAgentReplyUseCase().conduct()`가 streaming client delegation과 fallback text reply stream normalization을 직접 수행하지 않고 reply stream generator에 위임하도록 정리했다.
- `StructuredOutputGenerator`를 structured output generation application collaborator로 추가했다.
- `createGenerateStructuredOutputUseCase().conduct()`가 `WorkflowAIClient.generateStructured()` 호출을 직접 노출하지 않고 structured output generator에 위임하도록 정리했다.
- fallback text reply stream event 생성은 기존처럼 `WorkflowAITextReply` runtime-session domain object가 담당한다.
- public `GenerateAgentReply`, `GenerateStructuredOutput` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-agent-reply-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-agent-reply-use-case.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Improvement: proposal application runner

진행 내용:

- `ImprovementProposalRunner`를 improvement proposal application runner로 추가했다.
- `createProposeImprovementUseCase().conduct()`가 required quality profile/declaration lookup, `QualityProfile` rehydrate, previous snapshot capture, proposal generation, profile save, new proposal projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- proposal 생성 판단과 변경 감지는 기존처럼 `QualityProfile` aggregate root가 담당한다.
- public `createProposeImprovementUseCase`, `ProposeImprovement`, `ImprovementProposalOutcome` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- propose-improvement-use-case.test.ts improvement-proposal.test.ts quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `propose-improvement-use-case.test.ts`, `improvement-proposal.test.ts`, `quality-profile.test.ts`: 3 files / 23 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Preparation: context assembly plan build material

진행 내용:

- `ContextAssemblyPlanBuildMaterial`을 context assembly application material로 추가했다.
- `ContextAssemblyPlanBuilder.build()`가 output contract, runtime execution plan, orchestration scope, agent claim, assembly policy, context package, budget snapshot, final plan projection을 직접 조립하지 않고 build material에 위임하도록 정리했다.
- runtime execution 판단은 기존처럼 `RuntimeExecutionPlan` runtime-session domain object가 담당한다.
- assembly policy 판단은 기존처럼 `RuntimeAssemblyPolicy`, `RuntimeConfidencePreparationPolicy` domain object가 담당한다.
- context package와 budget 판단은 기존처럼 `ContextPackage` context-package domain object가 담당한다.
- public `ContextAssemblyPlanBuilder`, `ContextAssemblyPlan`, `createContextAssemblyPlan` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `chat-runtime-context.test.ts`, `runtime-preparation.test.ts`: 2 files / 77 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Observation: preparation trace projector collaborator

진행 내용:

- `DefaultRuntimePreparationTraceProjector`를 runtime preparation trace application projector로 추가했다.
- `projectRuntimePreparationTrace()`와 `createRuntimePreparationTraceProjector()`가 timeline construction과 section recording을 직접 수행하지 않고 projector collaborator에 위임하도록 정리했다.
- handoff, guardrail, hook dispatch trace section 기록은 기존 section objects가 담당한다.
- trace item 생성과 timeline 판단은 기존처럼 `RuntimePreparationTrace`, `RuntimePreparationTraceTimeline` trace domain object가 담당한다.
- public `projectRuntimePreparationTrace`, `createRuntimePreparationTraceProjector` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts runtime-preparation-trace-section.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-preparation-trace.test.ts`, `runtime-preparation-trace-section.test.ts`, `chat-runtime-context.test.ts`: 3 files / 69 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Quality: quality collaborator reuse

진행 내용:

- `HarnessMetricConfigurationRunner`를 harness metric configuration application runner로 추가했다.
- `createConfigureHarnessMetricsUseCase().conduct()`가 metric configuration material 생성과 outcome projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- `createRecordWorkflowObservationUseCase()`가 `conduct()`마다 `WorkflowObservationRecordingRunner`를 생성하지 않고 factory 시점에 runner를 조립하도록 정리했다.
- `createComputeQualityHeatmapUseCase()`가 `conduct()`마다 `QualityHeatmapComputationRunner`를 생성하지 않고 factory 시점에 runner를 조립하도록 정리했다.
- metric configuration 판단은 기존처럼 `HarnessMetricCatalog` preset domain root가 담당한다.
- observation 기록과 assessment 판단은 기존처럼 `QualityProfile`, `HarnessQualityAssessment` quality domain object가 담당한다.
- public `ConfigureHarnessMetrics`, `RecordWorkflowObservation`, `ComputeQualityHeatmap` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- configure-harness-metrics-use-case.test.ts quality-profile.test.ts harness-quality-assessment.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `configure-harness-metrics-use-case.test.ts`, `quality-profile.test.ts`, `harness-quality-assessment.test.ts`: 3 files / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 58 files / 641 tests passed

### Runtime Execution: workflow execution runner

진행 내용:

- `WorkflowExecutionRequestMaterial`을 workflow execution application material로 추가했다.
- `WorkflowExecutionRunner`를 workflow execution application runner로 추가했다.
- `createExecuteWorkflowUseCase()`가 `ExecuteWorkflowInput` destructuring과 `WorkflowExecutionContext` projection을 직접 수행하지 않고 runner와 request material에 위임하도록 정리했다.
- execution engine 선택과 provider-specific 실행은 기존처럼 `WorkflowExecutionEngine` outbound port 뒤에 유지했다.
- public `ExecuteWorkflow`, `ExecuteWorkflowInput`, `WorkflowExecutionEngine` 계약은 유지했다.
- `execute-workflow-use-case.test.ts`를 추가해 stream/run 모두 기존 execution context material을 engine에 전달하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- execute-workflow-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `execute-workflow-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 59 files / 643 tests passed

### Runtime Observation: execution trace reader

진행 내용:

- `AgentExecutionTraceReader`를 execution trace application reader로 추가했다.
- `createRetrieveExecutionTraceUseCase().byRunId()`가 repository lookup을 직접 노출하지 않고 reader collaborator에 위임하도록 정리했다.
- trace mutation과 retrieval 책임은 분리된 채 유지했고, read port는 `AgentTraceRepository.findByRunId()`만 사용한다.
- public `RetrieveExecutionTrace`, `AgentTraceRepository`, `AgentExecutionTrace` 계약은 유지했다.
- `retrieve-execution-trace-use-case.test.ts`를 추가해 run id 조회와 mutation method 비사용을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- retrieve-execution-trace-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `retrieve-execution-trace-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 60 files / 645 tests passed

### Agent Definition: registration runner

진행 내용:

- `AgentDefinitionRegistration`을 agent definition application runner로 추가했다.
- `createDefineAgentUseCase().conduct()`가 agent 생성, repository save, outcome projection을 직접 수행하지 않고 registration runner에 위임하도록 정리했다.
- agent definition 생성 판단과 기본값은 기존처럼 `agentDefined` agent-definition domain function이 담당한다.
- public `DefineAgent`, `AgentDefinitionOutcome`, `AgentDefinitionRepository` 계약은 유지했다.
- `define-agent-use-case.test.ts`를 추가해 저장되는 agent definition shape과 반환 outcome을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- define-agent-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `define-agent-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 61 files / 646 tests passed

### Runtime Material: context inspection runner

진행 내용:

- `RuntimeContextInspectionRunner`를 context inspection application runner로 추가했다.
- `createInspectContextUseCase().conduct()`가 deterministic inspection 실행과 report projection을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- context sufficiency, risk, misplaced context, budget 판단은 기존처럼 `RuntimeContextInspection` context-package domain object가 담당한다.
- public `InspectContext`, `InspectContextInput`, `ContextInspectionReport` 계약은 유지했다.
- `inspect-context-use-case.test.ts`를 추가해 report projection과 report collection isolation을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- inspect-context-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `inspect-context-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 62 files / 648 tests passed

### Runtime Collaboration: dynamic workflow materialization runners

진행 내용:

- `DynamicWorkflowPlanValidationRunner`를 dynamic workflow validation application runner로 추가했다.
- `DynamicWorkflowPlanMaterializationRunner`를 dynamic workflow materialization application runner로 추가했다.
- `createValidateDynamicWorkflowPlanUseCase().conduct()`가 validation domain object 호출을 직접 수행하지 않고 validation runner에 위임하도록 정리했다.
- `createMaterializeDynamicWorkflowPlanUseCase().conduct()`가 validation request material 생성과 domain materialization 호출을 직접 수행하지 않고 materialization runner에 위임하도록 정리했다.
- workflow validation과 materialization 판단은 기존처럼 `DynamicWorkflowPlanValidation`, `DynamicWorkflowPlanMaterialization` workflow-declaration domain objects가 담당한다.
- public `ValidateDynamicWorkflowPlan`, `MaterializeDynamicWorkflowPlan`, `DynamicWorkflowValidationReport`, `MaterializedDynamicWorkflowPlan` 계약은 유지했다.
- `materialize-dynamic-workflow-use-case.test.ts`를 추가해 validation과 materialization runner가 기존 output shape을 유지하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- materialize-dynamic-workflow-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `materialize-dynamic-workflow-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 63 files / 649 tests passed

### Runtime Trust: consensus merge and projection runners

진행 내용:

- `DynamicWorkflowConsensusMergeRunner`를 consensus merge application runner로 추가했다.
- `ConsensusAgentOutputProjectionRunner`를 consensus output projection application runner로 추가했다.
- `createMergeDynamicWorkflowConsensusUseCase().conduct()`가 merge decision projection을 직접 수행하지 않고 merge runner에 위임하도록 정리했다.
- `createProjectAgentConsensusOutputsUseCase().conduct()`가 source run projection을 직접 수행하지 않고 projection runner에 위임하도록 정리했다.
- consensus merge 판단은 기존처럼 `ConsensusMerge` confidence domain object가 담당한다.
- consensus output filtering과 projection은 기존처럼 `ConsensusCandidateCollection` confidence domain object가 담당한다.
- public `MergeDynamicWorkflowConsensus`, `ProjectAgentConsensusOutputs`, `DynamicWorkflowConsensusMergeDecision`, `ConsensusAgentOutput` 계약은 유지했다.
- `merge-dynamic-workflow-consensus-use-case.test.ts`를 추가해 merge use-case output shape을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- merge-dynamic-workflow-consensus-use-case.test.ts consensus-candidate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `merge-dynamic-workflow-consensus-use-case.test.ts`, `consensus-candidate.test.ts`: 2 files / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 64 files / 650 tests passed

### Runtime Trust / Runtime Session: consensus validation and companion turn runners

진행 내용:

- `AgentConsensusValidationRunner`를 consensus validation application runner로 추가했다.
- `CompanionAgentTurnPreparationRunner`를 companion agent turn preparation application runner로 추가했다.
- `createValidateAgentConsensusUseCase().conduct()`가 consensus evaluation과 report projection을 직접 수행하지 않고 validation runner에 위임하도록 정리했다.
- `createPrepareCompanionAgentTurnUseCase().conduct()`가 companion turn preparation과 snapshot projection을 직접 수행하지 않고 turn preparation runner에 위임하도록 정리했다.
- consensus validation 판단은 기존처럼 `ConsensusEvaluation` confidence domain object가 담당한다.
- companion turn chat input, trace summary, output summary 구성은 기존처럼 `CompanionAgentTurnPreparationPlan` runtime-session domain object가 담당한다.
- public `ValidateAgentConsensus`, `ConsensusReport`, `PrepareCompanionAgentTurn`, `CompanionAgentTurnPreparation` 계약은 유지했다.
- `validate-agent-consensus-use-case.test.ts`, `prepare-companion-agent-turn-use-case.test.ts`를 추가해 use-case output shape을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- validate-agent-consensus-use-case.test.ts prepare-companion-agent-turn-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `validate-agent-consensus-use-case.test.ts`, `prepare-companion-agent-turn-use-case.test.ts`: 2 files / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 66 files / 652 tests passed

### Runtime Material / Handoff: handoff context package assembly runner

진행 내용:

- `HandoffContextPackageAssemblyRunner`를 handoff context package application runner로 추가했다.
- `createBuildHandoffContextPackageUseCase().plan()`과 `.materialize()`가 planner/materializer dependencies를 직접 노출하지 않고 assembly runner에 위임하도록 정리했다.
- handoff package planning과 materialization의 실제 판단은 기존처럼 주입된 `HandoffContextPackagePlanner`, `HandoffContextPackageMaterialization` 구현체가 담당한다.
- public `BuildHandoffContextPackageUseCase`, `HandoffContextPackagePlanner`, `HandoffContextPackageMaterialization` 계약은 유지했다.
- `build-handoff-context-package-use-case.test.ts`를 추가해 plan/materialize 위임 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- build-handoff-context-package-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `build-handoff-context-package-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 67 files / 653 tests passed

### Agent Definition: configuration sync writer collaboration

진행 내용:

- `AgentConfigurationInheritanceWriter` application collaborator contract를 추가했다.
- `RepositoryAgentConfigurationInheritanceWriter`를 repository-backed inheritance writer로 추가했다.
- `AgentConfigurationSyncRunner`가 sync 실행 중 writer를 직접 생성하지 않고 생성자에서 주입받은 writer collaborator에 위임하도록 정리했다.
- base definition lookup, personal definition lookup, inheritance plan 생성은 기존 흐름을 유지했다.
- instruction inheritance 판단은 기존처럼 `DefinitionInstructionInheritancePlan` agent-definition domain object가 담당한다.
- public `SyncAgentConfiguration`, `SyncOutcome`, `AgentDefinitionRepository` 계약은 유지했다.
- `sync-agent-configuration-use-case.test.ts`를 추가해 inherited personal agent update와 missing base failure를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- sync-agent-configuration-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `sync-agent-configuration-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 68 files / 655 tests passed

### Workflow Declaration: artifact refresh runner contract

진행 내용:

- `WorkflowArtifactRefreshRunner`를 export해 workflow artifact refresh application runner를 직접 검증할 수 있게 정리했다.
- `createRefreshWorkflowArtifactsUseCase().conduct()`는 기존처럼 runner에 위임하며 public output shape을 유지했다.
- workflow artifact 재계산은 기존처럼 `flowArtifactsRefreshed` workflow-declaration domain function이 담당한다.
- missing declaration failure는 기존처럼 `RequiredWorkflowDeclaration` application requirement가 담당한다.
- public refresh use-case input/output shape과 `WorkflowDeclarationRepository` 계약은 유지했다.
- `refresh-workflow-artifacts-use-case.test.ts`를 추가해 stale artifact refresh와 missing declaration failure를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- refresh-workflow-artifacts-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `refresh-workflow-artifacts-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 69 files / 657 tests passed

### Runtime Trust / Handoff: evaluation runners

진행 내용:

- `ExecutionConfidenceEvaluationRunner`를 execution confidence application runner로 추가했다.
- `HandoffEvidenceGateEvaluationRunner`를 handoff evidence gate application runner로 추가했다.
- `createEvaluateExecutionConfidenceUseCase().conduct()`가 evaluator outcome/report projection을 직접 수행하지 않고 confidence evaluation runner에 위임하도록 정리했다.
- `createEvaluateHandoffEvidenceGateUseCase().conduct()`가 handoff evidence evaluator outcome/report projection을 직접 수행하지 않고 gate evaluation runner에 위임하도록 정리했다.
- execution confidence 판단은 기존처럼 `ExecutionConfidenceEvaluator` confidence domain object가 담당한다.
- handoff evidence gate 판단은 기존처럼 `HandoffEvidenceGateEvaluator` handoff domain object가 담당한다.
- public `EvaluateExecutionConfidence`, `ExecutionConfidenceReport`, `EvaluateHandoffEvidenceGate`, `HandoffEvidenceGateReport` 계약은 유지했다.
- `evaluate-execution-confidence-use-case.test.ts`, `evaluate-handoff-evidence-gate-use-case.test.ts`를 추가해 use-case output projection을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-execution-confidence-use-case.test.ts evaluate-handoff-evidence-gate-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `evaluate-execution-confidence-use-case.test.ts`, `evaluate-handoff-evidence-gate-use-case.test.ts`: 2 files / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 71 files / 659 tests passed

### Runtime Collaboration: dynamic workflow execution preparation runner

진행 내용:

- `DynamicWorkflowExecutionPreparationRunner`를 dynamic workflow execution preparation application runner로 추가했다.
- `createPrepareDynamicWorkflowExecutionUseCase().conduct()`가 route requirement materialization, domain preparation plan 생성, prepared execution snapshot projection을 직접 수행하지 않고 preparation runner에 위임하도록 정리했다.
- route requirement 변환은 기존처럼 `DynamicWorkflowExecutionPreparationInputMaterial`이 담당한다.
- companion run plan, handoff package, prepared execution 판단은 기존처럼 `DynamicWorkflowExecutionPreparationPlan` workflow-declaration domain object가 담당한다.
- public `PrepareDynamicWorkflowExecution`, `PrepareDynamicWorkflowExecutionInput`, `DynamicWorkflowExecutionPreparation` 계약은 유지했다.
- `prepare-dynamic-workflow-execution-use-case.test.ts`를 추가해 companion run plan과 handoff package projection을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-dynamic-workflow-execution-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `prepare-dynamic-workflow-execution-use-case.test.ts`: 1 file / 1 test passed
- `typecheck`: passed
- agent-runtime full test: 72 files / 660 tests passed

### Runtime Session: negotiation session runner

진행 내용:

- `RuntimeNegotiationSessionRunner`를 negotiation session application runner로 추가했다.
- `createRunNegotiationSessionUseCase().conduct()`가 negotiation session materialization을 직접 수행하지 않고 runner에 위임하도록 정리했다.
- negotiation opening 판단은 기존처럼 `RuntimeNegotiationSessionOpening` runtime-session domain object가 담당한다.
- negotiation session projection은 `RuntimeNegotiationSessionMaterial`이 담당하며 public `RunNegotiationSession`, `RunNegotiationSessionInput`, `NegotiationSession` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 72 files / 660 tests passed

### Runtime Observation / Quality: recording collaborators

진행 내용:

- `ExecutionTraceRecordingWriter`를 execution trace recording application collaborator로 export했다.
- `WorkflowObservationRecordingRunner`를 workflow observation recording application runner로 export했다.
- `createRecordExecutionTraceUseCase()`가 trace lifecycle 저장을 writer collaborator에 위임하는 계약을 테스트로 고정했다.
- `createRecordWorkflowObservationUseCase()`가 quality profile observation 기록과 assessment 저장을 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- trace 상태 전이는 기존처럼 `AgentTrace` trace domain aggregate가 담당한다.
- workflow observation 기록과 quality assessment는 기존처럼 `QualityProfile` quality domain aggregate가 담당한다.
- public `RecordExecutionTrace`, `RecordWorkflowObservation`, repository port 계약은 유지했다.
- `record-runtime-observation-use-cases.test.ts`를 추가해 collaborator와 inbound port delegation을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `record-runtime-observation-use-cases.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 73 files / 664 tests passed

### Workflow Declaration: declaration and adjustment runners

진행 내용:

- `WorkflowDeclarationRunner`를 workflow declaration application runner로 export했다.
- `WorkflowSpecAdjustmentRunner`를 workflow spec adjustment application runner로 export했다.
- `WorkflowPolicyAdjustmentRunner`를 workflow policy adjustment application runner로 export했다.
- `createDeclareWorkflowUseCase()`가 agent requirement 확인과 workflow declaration 저장을 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- `createAdjustWorkflowSpecUseCase()`, `createAdjustWorkflowPolicyUseCase()`가 declaration lookup과 domain adjustment 저장을 각 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- workflow declaration, spec adjustment, policy adjustment 판단은 기존처럼 `flowDeclared`, `flowSpecAdjusted`, `flowPolicyAdjusted` workflow-declaration domain functions가 담당한다.
- public `DeclareWorkflow`, `AdjustWorkflowSpec`, `AdjustWorkflowPolicy`, repository port 계약은 유지했다.
- `workflow-declaration-runners.test.ts`를 추가해 declaration/adjustment collaborator와 inbound port delegation을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `workflow-declaration-runners.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 74 files / 669 tests passed

### Runtime Session: generation collaborators

진행 내용:

- `AgentReplyStreamGenerator`를 agent reply generation application collaborator로 export했다.
- `GeneratedTextReplyStream`을 fallback text reply stream material로 export했다.
- `StructuredOutputGenerator`를 structured output generation application collaborator로 export했다.
- `createGenerateAgentReplyUseCase()`가 stream-capable provider 또는 fallback text reply projection을 generator collaborator에 위임하는 계약을 테스트로 보강했다.
- `createGenerateStructuredOutputUseCase()`가 structured output generation을 generator collaborator에 위임하는 계약을 테스트로 보강했다.
- fallback text reply stream projection은 기존처럼 `WorkflowAITextReply` runtime-session domain value object가 담당한다.
- public `GenerateAgentReply`, `GenerateStructuredOutput`, `WorkflowAIClient` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-agent-reply-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-agent-reply-use-case.test.ts`: 1 file / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 74 files / 672 tests passed

### Runtime Quality: harness metric configuration collaborators

진행 내용:

- `HarnessMetricConfigurationMaterial`을 harness metric configuration material로 export했다.
- `HarnessMetricConfigurationRunner`를 harness metric configuration application runner로 export했다.
- `createConfigureHarnessMetricsUseCase()`가 metric catalog update와 저장을 runner collaborator에 위임하는 계약을 테스트로 보강했다.
- metric enablement/update 판단은 기존처럼 `HarnessMetricCatalog` preset domain root가 담당한다.
- public `ConfigureHarnessMetrics`, `HarnessMetricConfigOutcome`, `HarnessMetricConfigRepository` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- configure-harness-metrics-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `configure-harness-metrics-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 74 files / 674 tests passed

### Runtime Quality / Observation: quality heatmap computation collaborators

진행 내용:

- `QualityHeatmapProfileSelection`을 workflow quality profile selection collaborator로 export했다.
- `QualityHeatmapMetricSelection`을 enabled metric selection collaborator로 export했다.
- `QualityHeatmapAssessmentMaterial`을 quality assessment material로 export했다.
- `QualityHeatmapComputationRunner`를 quality heatmap computation application runner로 export했다.
- `createComputeQualityHeatmapUseCase()`가 profile selection, metric selection, signal fetch, assessment, dashboard save 흐름을 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- heatmap assessment와 dashboard projection은 기존처럼 `HarnessQualityAssessment` quality domain object가 담당한다.
- enabled metric scope 판단은 기존처럼 `HarnessMetricCatalog` preset domain root가 담당한다.
- public `ComputeQualityHeatmap`, repository/gateway port 계약은 유지했다.
- `compute-quality-heatmap-use-case.test.ts`를 추가해 collaborator와 inbound port delegation을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `compute-quality-heatmap-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 75 files / 677 tests passed

### Runtime Improvement: application runner and writer collaboration

진행 내용:

- `AppliedImprovementApplicationWriter`를 applied improvement persistence/publishing writer collaborator로 export했다.
- `AppliedImprovementApplicationRunner`가 writer를 내부에서 즉석 생성하지 않고 생성자에서 주입받도록 정리했다.
- `ImprovementRollbackRestorationWriter`를 rollback restoration writer collaborator로 export했다.
- `ImprovementRollbackApplicationRunner`가 restoration writer를 내부에서 즉석 생성하지 않고 생성자에서 주입받도록 정리했다.
- `ImprovementProposalRunner`를 improvement proposal application runner로 export했다.
- `createApplyImprovementUseCase()`와 `createRollbackImprovementUseCase()`는 기존 public inbound 계약을 유지하면서 composition 지점에서 writer를 조립해 runner에 전달한다.
- proposal creation, accepted improvement application, rollback restoration 판단은 기존처럼 `QualityProfile`, `AppliedImprovementPlan`, `AppliedImprovementApplicationMaterial`, `HarnessDashboardImprovementSelection` quality domain objects가 담당한다.
- public `ApplyImprovement`, `RollbackImprovement`, `ProposeImprovement`, repository/event publisher port 계약은 유지했다.
- `improvement-application-runners.test.ts`를 추가해 runner/writer collaboration을 직접 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts applied-improvement.test.ts propose-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `improvement-application-runners.test.ts`, `applied-improvement.test.ts`, `propose-improvement-use-case.test.ts`: 3 files / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 76 files / 680 tests passed

### Runtime Material: context sufficiency review runner

진행 내용:

- `ContextSufficiencyReviewRunner`를 context sufficiency review application runner로 export했다.
- `createEvaluateContextSufficiencyUseCase()`가 deterministic review gating과 reviewer verdict normalization을 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- immediate verdict 판단, reviewer request projection, reviewed verdict normalization은 기존처럼 `ContextSufficiencyReview`와 `ContextSufficiencyReviewPlan` context-package domain objects가 담당한다.
- LLM reviewer 호출은 기존처럼 `ContextReviewer` outbound port가 담당한다.
- public `EvaluateContextSufficiency`, `ContextReviewer`, `ContextSufficiencyVerdict` 계약은 유지했다.
- `evaluate-context-sufficiency-use-case.test.ts`를 추가해 immediate verdict path와 reviewer delegation path를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-context-sufficiency-use-case.test.ts context-sufficiency-review.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `evaluate-context-sufficiency-use-case.test.ts`, `context-sufficiency-review.test.ts`: 2 files / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 77 files / 682 tests passed

### Runtime Collaboration: workflow plan generation collaborators

진행 내용:

- `WorkflowPlanGenerationRunner`를 workflow plan generation application runner로 export했다.
- `WorkflowPlanGenerationRequestMaterial`을 structured generation request material로 export했다.
- `createGenerateWorkflowPlanUseCase()`가 provider structured output 호출과 retry orchestration을 runner collaborator에 위임하는 계약을 테스트로 보강했다.
- prompt projection, retry attempt schedule, generated plan snapshot projection은 기존처럼 `WorkflowPlannerPrompt`, `WorkflowPlanGenerationRetrySchedule`, `WorkflowPlanGenerationResult` workflow-declaration domain objects가 담당한다.
- public `createGenerateWorkflowPlanUseCase().execute()`, `WorkflowPlan`, `WorkflowAIClient` 계약은 유지했다.
- `generate-workflow-plan-use-case.test.ts`를 보강해 material projection과 runner direct generation path를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- application/use-cases/generate-workflow-plan-use-case.test.ts mission-workflow-plan.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`, `mission-workflow-plan.test.ts`: 2 files / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 77 files / 684 tests passed

### Runtime Improvement: auto-apply runner

진행 내용:

- `AutoApplyImprovementRunner`를 auto-apply improvement application runner로 export했다.
- `createAutoApplyImprovementUseCase()`가 auto-apply selection과 apply port delegation을 runner collaborator에 위임하는 계약을 테스트로 고정했다.
- 자동 적용 대상/skip 판단은 기존처럼 `AutoApplyImprovementSelection` quality domain object와 `defaultImprovementPolicy` domain policy가 담당한다.
- 실제 적용 실행은 기존처럼 `ApplyImprovement` inbound port가 담당한다.
- public `AutoApplyImprovement`, `AutoApplyOutcome`, repository port 계약은 유지했다.
- `auto-apply-improvement-use-case.test.ts`를 추가해 selected proposal delegation과 missing profile empty outcome을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-use-case.test.ts auto-apply-improvement-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `auto-apply-improvement-use-case.test.ts`, `auto-apply-improvement-selection.test.ts`: 2 files / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 78 files / 686 tests passed

### Runtime Collaboration: dynamic workflow material inputs

진행 내용:

- `DynamicWorkflowMaterializationRequestMaterial`을 dynamic workflow materialization request material로 export했다.
- `DynamicWorkflowExecutionPreparationInputMaterial`을 dynamic workflow execution preparation input material로 export했다.
- materialization request projection과 route requirement projection을 테스트로 보강했다.
- dynamic workflow validation/materialization 판단은 기존처럼 `DynamicWorkflowPlanValidation`, `DynamicWorkflowPlanMaterialization`, `DynamicWorkflowExecutionPreparationPlan` workflow-declaration domain objects가 담당한다.
- public `ValidateDynamicWorkflowPlan`, `MaterializeDynamicWorkflowPlan`, `PrepareDynamicWorkflowExecution` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- materialize-dynamic-workflow-use-case.test.ts prepare-dynamic-workflow-execution-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `materialize-dynamic-workflow-use-case.test.ts`, `prepare-dynamic-workflow-execution-use-case.test.ts`: 2 files / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 78 files / 688 tests passed

### Runtime Preparation: material projection collaborators

진행 내용:

- `RuntimeContextAssemblyInputMaterial`을 runtime context assembly input material로 export했다.
- `RuntimeGuardrailDispatchMaterial`을 runtime guardrail dispatch material로 export했다.
- `RuntimeManifestInputMaterial`을 runtime manifest input material로 export했다.
- `RuntimeContextInspectionRequestMaterial`을 runtime context inspection request material로 export했다.
- `RuntimeConfidenceEvaluationRequestMaterial`을 runtime confidence evaluation request material로 export했다.
- `RuntimeDynamicWorkflowRequestMaterial`을 runtime dynamic workflow request material로 export했다.
- `RuntimeExecutionPreparationRunner`를 runtime execution preparation application runner로 export했다.
- `RuntimeExecutionPreparationResultMaterial`을 final runtime preparation result material로 export했다.
- context assembly input, manifest input, final preparation projection을 테스트로 고정했다.
- runtime preparation lifecycle의 세부 판단은 기존처럼 context-package, decision-gate, confidence, handoff, workflow-declaration, runtime-preparation domain objects와 각 preparer collaborator가 담당한다.
- public `PrepareRuntimeExecution`, `RuntimeExecutionPreparationInput`, `RuntimeExecutionPreparation` 계약은 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`, `chat-runtime-context.test.ts`: 2 files / 48 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 691 tests passed

### Public facade / composition boundary governance

진행 내용:

- `features/agent-runtime/package.json` export map이 `.` / `./inbound` / `./read-model` / `./composition` 네 가지 public subpath만 제공하는 상태임을 확인했다.
- `features/agent-runtime/index.ts`가 root barrel로 내부 `domain`, `application`, `adapters`를 재노출하지 않고 feature id, type-only inbound/read-model, `agentRuntimeComposition` namespace만 제공하는 상태임을 확인했다.
- 외부 소비자가 `@collab/feature-agent-runtime/application`, `@collab/feature-agent-runtime/domain`, `@collab/feature-agent-runtime/adapters` deep import를 사용하지 않는 상태임을 확인했다.
- `chat-gateway`와 `web/react` 소비자는 `@collab/feature-agent-runtime/inbound`, `@collab/feature-agent-runtime/read-model`, `@collab/feature-agent-runtime/composition` public surface를 통해 협력하고 있다.
- root governance fitness가 feature public import, feature composition surface, hexagonal structure를 통과해 public inbound/read-model/composition 계약 유지 요구사항을 자동 검증하는 상태임을 확인했다.
- 이번 slice는 public 계약과 구현 코드를 변경하지 않고, 캡슐화 경계가 현재 계획의 완료 기준을 만족하는지 검증하고 기록하는 boundary audit로 처리했다.

검증:

- `node governance/public-surfaces/feature-public-import-fitness.mjs`
- `node governance/hexagonal-architecture/hexagonal-structure-fitness.mjs`
- `node fitness/governance/public-surfaces/feature-composition-surface-fitness.mjs`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- feature public import fitness: passed
- hexagonal structure fitness: passed
- feature composition surface fitness: passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 691 tests passed

### Runtime Quality / Observation: heatmap selector injection

진행 내용:

- `QualityHeatmapProfileSelector`와 `QualityHeatmapMetricSelector` 역할 인터페이스를 추가했다.
- `QualityHeatmapComputationRunner`가 profile repository와 metric repository를 직접 받아 내부에서 selection collaborator를 생성하지 않도록 정리했다.
- runner는 주입된 selector 역할, signal gateway, dashboard repository만 조합하고, selector 구현체 조립은 `createComputeQualityHeatmapUseCase()`로 이동했다.
- 기존 public `ComputeQualityHeatmap`, repository port, heatmap output 계약은 유지했다.
- `compute-quality-heatmap-use-case.test.ts`를 보강해 runner가 concrete repository가 아니라 주입된 selection collaborator에 의존하는 흐름을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `compute-quality-heatmap-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 692 tests passed

### Agent Definition: configuration inheritance source/writer roles

진행 내용:

- `AgentConfigurationInheritanceSource` 역할 인터페이스를 추가해 agent configuration sync runner가 repository concrete shape 전체에 의존하지 않도록 정리했다.
- `RepositoryAgentConfigurationInheritanceSource`를 추가해 기존 `AgentDefinitionRepository`를 source 역할로 adapter했다.
- `AgentConfigurationSyncRunner`는 base definition 조회와 personal definition 조회를 source 역할에 위임하고, 변경된 personal definition 저장은 기존 writer 역할에 위임하도록 변경했다.
- `createSyncAgentConfigurationUseCase()`는 기존 public inbound 계약을 유지하면서 repository source와 writer를 조립한다.
- instruction inheritance 판단은 기존처럼 `DefinitionInstructionInheritancePlan` agent-definition domain object가 담당한다.
- `sync-agent-configuration-use-case.test.ts`를 보강해 runner가 repository concrete가 아니라 source/writer 역할에 의존하는 흐름을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- sync-agent-configuration-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `sync-agent-configuration-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 693 tests passed

### Workflow Declaration: required declaration collaborator injection

진행 내용:

- `WorkflowDeclarationRequirement` 역할 인터페이스를 추가하고 `RequiredWorkflowDeclaration`이 이를 구현하도록 정리했다.
- `WorkflowSpecAdjustmentRunner`, `WorkflowPolicyAdjustmentRunner`, `WorkflowArtifactRefreshRunner`가 runner 내부에서 `RequiredWorkflowDeclaration`을 즉석 생성하지 않고 requirement collaborator를 생성자에서 주입받도록 변경했다.
- `createAdjustWorkflowSpecUseCase()`, `createAdjustWorkflowPolicyUseCase()`, `createRefreshWorkflowArtifactsUseCase()`는 기존 public inbound 계약을 유지하면서 repository-backed requirement collaborator를 조립한다.
- workflow spec/policy/artifact 전이는 기존처럼 `flowSpecAdjusted`, `flowPolicyAdjusted`, `flowArtifactsRefreshed` workflow-declaration domain behavior가 담당한다.
- `workflow-declaration-runners.test.ts`를 갱신해 direct runner 사용 시 requirement collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts refresh-workflow-artifacts-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- `workflow-declaration-runners.test.ts`, `refresh-workflow-artifacts-use-case.test.ts`: 2 files / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 693 tests passed

### Runtime Execution: compatibility helper collaborator injection

진행 내용:

- `projectRuntimeDriverTools`, `runtimeDriverInitialEvents`, `runtimeOutputFromText`, `workflowAITraceEventToRuntimeEvent`, `workflowAIStreamEventToRuntimeEvent`, `collectRuntimeDriverResult`의 기존 helper call shape를 유지했다.
- 각 helper가 기본 collaborator를 내부 fallback으로 사용하되, composition 또는 concrete driver가 명시 collaborator를 전달할 수 있도록 optional parameter를 추가했다.
- `RuntimeDriverSessionCollaborators`가 제공하는 `toolProjector`, `initialEventProjector`, `outputProjector`, `eventProjector`, `resultCollector` 역할을 helper 레벨에서도 재사용할 수 있게 했다.
- 기존 public runtime driver contract와 concrete driver 동작을 변경하지 않고, compatibility helper가 직접 concrete collaborator를 고정 생성해야만 하는 압력을 줄였다.
- `agent-runtime-driver.test.ts`에 injected collaborator 케이스를 추가해 helper가 주입된 역할에 위임하는 흐름을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 694 tests passed
- governance fitness: passed

### Runtime Session: negotiation opener collaborator injection

진행 내용:

- `RuntimeNegotiationSessionOpener` 역할 인터페이스를 추가해 `RunNegotiationSession` use-case가 negotiation opening 협력에 의존할 수 있도록 정리했다.
- `createRunNegotiationSessionUseCase()`는 기존 `policy` 기반 호출을 유지하면서, 필요할 때 `opener`를 직접 주입받는 방식도 지원한다.
- dependency 계약은 opener 방식 또는 policy-backed 방식 중 하나만 선택하도록 union으로 분리해 composition 의도를 명확히 했다.
- `RuntimeNegotiationSessionRunner`는 opener 역할을 구현하며, 기존처럼 `RuntimeNegotiationSessionOpening` domain object와 `RuntimeNegotiationPolicy`를 사용해 session snapshot을 만든다.
- `runtime-negotiation.test.ts`를 보강해 use-case가 policy role과 opener role 양쪽을 통해 동일 inbound 계약을 만족하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 695 tests passed
- governance fitness: passed

### Runtime Improvement: proposal requirement/writer role injection

진행 내용:

- `QualityProfileRequirement` 역할 인터페이스를 추가하고 `RequiredQualityProfile`이 이를 구현하도록 정리했다.
- `ImprovementProposalRunner`가 `WorkflowQualityProfileRepository`와 `WorkflowDeclarationRepository` 전체에 의존하지 않고 `profileRequirement`, `declarationRequirement`, `profileWriter` 역할에 의존하도록 변경했다.
- `createProposeImprovementUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed requirement/writer collaborator를 조립한다.
- improvement proposal 생성 판단과 상태 전이는 기존처럼 `QualityProfile` aggregate root의 `proposeImprovements()`와 `proposalChangesSince()`가 담당한다.
- `improvement-application-runners.test.ts`를 갱신해 direct runner 사용 시 requirement/writer collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- propose-improvement-use-case.test.ts improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `propose-improvement-use-case.test.ts`, `improvement-application-runners.test.ts`: 2 files / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 695 tests passed
- governance fitness: passed

### Workflow Declaration: agent requirement/writer role injection

진행 내용:

- `AgentDefinitionRequirement` 역할 인터페이스를 추가하고 `RequiredAgentDefinition`이 이를 구현하도록 정리했다.
- `WorkflowDeclarationRunner`가 `AgentDefinitionRepository`와 `WorkflowDeclarationRepository` 전체에 의존하지 않고 `agentRequirement`, `declarationWriter` 역할에 의존하도록 변경했다.
- `createDeclareWorkflowUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed agent requirement와 declaration writer를 조립한다.
- agent 존재성 확인은 requirement collaborator가 담당하고, workflow declaration 생성과 기본 spec/policy 병합은 기존처럼 `flowDeclared`, `defaultWorkflowSpec`, `defaultExecutionPolicy` domain behavior를 사용한다.
- `workflow-declaration-runners.test.ts`를 갱신해 direct runner 사용 시 requirement/writer collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `workflow-declaration-runners.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 695 tests passed
- governance fitness: passed

### Runtime Quality Preset: metric catalog source/writer role injection

진행 내용:

- `HarnessMetricCatalogSource`, `HarnessMetricCatalogWriter` 역할 인터페이스를 추가했다.
- `HarnessMetricConfigurationRunner`가 `HarnessMetricConfigRepository` concrete shape 전체에 의존하지 않고 source/writer 역할에 의존하도록 변경했다.
- `HarnessMetricConfigurationMaterial`이 repository를 직접 알지 않고, 전달받은 metric config snapshot과 update만으로 `HarnessMetricCatalog` domain root 전이를 수행하도록 정리했다.
- persistence side effect는 runner가 source에서 읽고 writer에 저장하는 흐름으로 분리했다.
- `createConfigureHarnessMetricsUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed source/writer collaborator를 조립한다.
- `configure-harness-metrics-use-case.test.ts`를 갱신해 material은 catalog 전이만, runner는 source/writer 협력만 검증하도록 분리했다.

검증:

- `npm --prefix features/agent-runtime test -- configure-harness-metrics-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `configure-harness-metrics-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 695 tests passed
- governance fitness: passed

### Agent Definition: registration writer role injection

진행 내용:

- `AgentDefinitionWriter` 역할 인터페이스를 추가했다.
- `AgentDefinitionRegistration`이 `AgentDefinitionRepository` 전체에 의존하지 않고 writer 역할에만 의존하도록 변경했다.
- `createDefineAgentUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed writer collaborator를 조립한다.
- agent definition 생성은 기존처럼 `agentDefined` agent-definition domain constructor가 담당한다.
- `define-agent-use-case.test.ts`를 보강해 direct registration 사용 시 writer collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- define-agent-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `define-agent-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 696 tests passed
- governance fitness: passed

### Runtime Observation: execution trace source/store role injection

진행 내용:

- `ExecutionTraceStore` 역할 인터페이스를 추가해 trace recording writer가 `AgentTraceRepository` 전체에 의존하지 않도록 정리했다.
- `ExecutionTraceRecordingWriter`는 trace aggregate root 시작, event append, complete lifecycle 저장에 필요한 store 역할만 사용한다.
- `AgentExecutionTraceSource` 역할 인터페이스를 추가해 trace reader가 조회 역할에만 의존하도록 변경했다.
- `createRecordExecutionTraceUseCase()`와 `createRetrieveExecutionTraceUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed store/source collaborator를 조립한다.
- 기존 `AgentTrace` aggregate root가 trace lifecycle과 snapshot 생성을 계속 담당한다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts retrieve-execution-trace-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `record-runtime-observation-use-cases.test.ts`, `retrieve-execution-trace-use-case.test.ts`: 2 files / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 696 tests passed
- governance fitness: passed

### Runtime Observation / Quality: workflow observation source/writer role injection

진행 내용:

- `WorkflowQualityProfileSource`, `WorkflowQualityProfileWriter`, `HarnessMetricCatalogSource` 역할 인터페이스를 추가했다.
- `WorkflowObservationRecordingRunner`가 quality profile repository와 metric repository concrete shape 전체에 의존하지 않고, observation 기록에 필요한 source/writer 역할에 의존하도록 변경했다.
- runner는 profile source에서 현재 profile snapshot을 읽고, `QualityProfile.forDeclaration()` aggregate root를 통해 observation 기록과 metric assessment를 수행한 뒤 writer로 저장한다.
- `createRecordWorkflowObservationUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed source/writer/metric source collaborator를 조립한다.
- `record-runtime-observation-use-cases.test.ts`를 갱신해 direct runner 사용 시 역할 collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `record-runtime-observation-use-cases.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 696 tests passed
- governance fitness: passed

### Runtime Improvement: rollback source/restoration writer role injection

진행 내용:

- `HarnessQualityDashboardSource`, `WorkflowQualityProfileCollection` 역할 인터페이스를 추가해 rollback runner가 dashboard/profile repository concrete shape 전체에 의존하지 않도록 정리했다.
- `WorkflowDeclarationRestorationWriter`, `AgentDefinitionRestorationWriter`, `WorkflowQualityProfileRestorationWriter` 역할 인터페이스를 추가했다.
- `ImprovementRollbackRestorationWriter`는 rollback restoration 저장에 필요한 writer 역할만 사용하도록 변경했다.
- `ImprovementRollbackApplicationRunner`는 dashboard source와 profile collection을 통해 `HarnessDashboardImprovementSelection` domain behavior에 필요한 snapshot만 전달한다.
- `createRollbackImprovementUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed source/writer collaborator를 조립한다.
- `improvement-application-runners.test.ts`를 갱신해 direct runner/writer 사용 시 역할 collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 696 tests passed
- governance fitness: passed

### Runtime Improvement: apply source/writer role injection

진행 내용:

- `AppliedImprovementProfileCollection`, `AppliedImprovementDashboardSource`, `AppliedImprovementDeclarationSource`, `AppliedImprovementAgentSource` 역할 인터페이스를 추가했다.
- `AppliedImprovementProfileWriter`, `AppliedImprovementDashboardWriter`, `AppliedImprovementDeclarationWriter`, `AppliedImprovementAgentWriter` 역할 인터페이스를 추가했다.
- `AppliedImprovementApplicationRunner`가 profile/dashboard/agent/declaration repository concrete shape 전체에 의존하지 않고, proposal selection과 target resolution에 필요한 source 역할에 의존하도록 변경했다.
- `AppliedImprovementApplicationWriter`는 application material과 dashboard recording 저장에 필요한 writer 역할만 사용하도록 변경했다.
- `createApplyImprovementUseCase()`는 기존 public factory 입력을 유지하면서 repository-backed source/writer collaborator를 조립한다.
- improvement application 판단과 target application은 기존처럼 `QualityProfile`, `AppliedImprovementPlan`, `AppliedImprovementApplicationMaterial`, `HarnessDashboardImprovementRecording` domain behavior가 담당한다.
- `improvement-application-runners.test.ts`를 갱신해 direct runner/writer 사용 시 역할 collaborator가 명시적으로 주입되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`, `applied-improvement.test.ts`: 2 files / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 696 tests passed
- governance fitness: passed

### Runtime Improvement: auto-apply source and apply port injection

진행 내용:

- `AutoApplyQualityProfileSource`, `AutoApplyDashboardSource`, `AutoApplyImprovementRunnerDependencies` 역할 인터페이스를 추가했다.
- `AutoApplyImprovementRunner`가 profile/dashboard repository concrete shape 전체에 의존하지 않고, auto-apply selection에 필요한 source 역할과 `ApplyImprovement` inbound port에 의존하도록 변경했다.
- `createAutoApplyImprovementUseCase()`는 기존 public factory 입력을 유지하면서, 필요할 때 composition-provided `ApplyImprovement` port를 주입받을 수 있도록 optional dependency를 추가했다.
- auto-apply eligibility 판단은 기존처럼 `AutoApplyImprovementSelection`, `HarnessDashboardRecentImprovements`, `defaultImprovementPolicy` domain behavior가 담당한다.
- `auto-apply-improvement-use-case.test.ts`를 보강해 runner source 역할과 public factory의 apply port 주입 흐름을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `auto-apply-improvement-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 697 tests passed
- governance fitness: passed

### Public facade: runtime driver contract moved to read-model

진행 내용:

- legacy `@collab/feature-agent-runtime/runtime-orchestration` public subpath를 제거하고, runtime driver type contract를 `@collab/feature-agent-runtime/read-model` public surface로 이동했다.
- `features/agent-runtime/package.json` export map을 `.` / `./inbound` / `./read-model` / `./composition`만 제공하도록 정리했다.
- `features/agent-runtime/runtime-orchestration.ts` root file을 제거했다.
- `chat-gateway`의 runtime driver port re-export가 `@collab/feature-agent-runtime/read-model`을 참조하도록 변경했다.
- public import fitness, hexagonal structure fitness, chat gateway port boundary fitness의 canonical source를 최신 public surface 규칙에 맞게 갱신했다.
- README entry table도 현재 public facade 기준으로 정리했다.

검증:

- `node fitness/governance/public-surfaces/feature-public-import-fitness.mjs`
- `node fitness/governance/hexagonal-architecture/hexagonal-structure-fitness.mjs`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- feature public import fitness: passed
- hexagonal structure fitness: passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 697 tests passed
- governance fitness: passed

### Handoff Material: open input assembly role injection

진행 내용:

- `HandoffPackagePlanOpenInputAssembly` 역할 인터페이스를 추가했다.
- `HandoffPackagePlanOpenInputAssembler` 구현체를 추가해 inbound plan input을 `handoff` domain의 `HandoffPackagePlanOpenInput`으로 조립하는 책임을 분리했다.
- `HandoffPackagePlanBuilder`는 handoff open input을 직접 조립하지 않고 injected assembler에 위임한 뒤, 기존처럼 `HandoffPlanningSession` domain collaboration에 planning을 위임한다.
- `composition/handoff-context-package.ts`에서 assembler 구현체를 명시적으로 조립하도록 변경했다.
- public `BuildHandoffContextPackageUseCase` input/output shape은 유지했다.
- `build-handoff-context-package-use-case.test.ts`를 보강해 planner가 injected assembler를 통해 domain open input을 받는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- build-handoff-context-package-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `build-handoff-context-package-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 698 tests passed
- governance fitness: passed

### Runtime Material: context load workspace-root requirement injection

진행 내용:

- `RuntimeContextWorkspaceRootRequirement` 역할 인터페이스를 추가했다.
- `ChatRuntimeRouteWorkspaceRootRequirement` 구현체를 추가해 route 기반 workspace root requirement 판단을 planner 내부에서 분리했다.
- `RuntimeContextLoadPlanner`는 route policy를 직접 조회하지 않고 injected requirement collaborator가 제공한 판단 결과를 `ContextPackageLoadPlan.fromRuntimeMaterial()`에 전달하도록 변경했다.
- `RuntimeContextLoadPlanningMaterial`은 route를 다시 해석하지 않고, 이미 판단된 provider-neutral material만 context package domain load plan으로 변환한다.
- `composition/context-assembly.ts`에서 requirement collaborator를 명시적으로 조립하도록 변경했다.
- public context assembly output shape과 `ContextPackageLoadPlan` domain behavior는 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected requirement collaborator와 default route-based collaborator를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 47 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 700 tests passed
- governance fitness: passed

### Runtime Capability: route requirement source injection

진행 내용:

- `RuntimeCapabilityRouteRequirementSource` 역할 인터페이스를 추가했다.
- `ChatRuntimeRouteCapabilityRequirementSource` 구현체를 추가해 route 기반 capability requirement 조회를 planner 내부에서 분리했다.
- `RuntimeCapabilityLoadPlanner`는 route model을 직접 조회하지 않고 injected route requirement source가 제공한 requirement를 `ToolCapabilityProvisioningRequest`에 전달하도록 변경했다.
- `RuntimeCapabilityProvisioningInputMaterial`은 route를 다시 해석하지 않고, 이미 판단된 provider-neutral requirement와 runtime sources를 tooling domain provisioning input으로 변환한다.
- `composition/context-assembly.ts`에서 capability requirement source를 명시적으로 조립하도록 변경했다.
- public `RuntimeCapabilityLoadPlan` output shape과 `ToolCapabilityProvisioning` domain behavior는 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected requirement source와 default route-based requirement source를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 49 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 702 tests passed
- governance fitness: passed

### Runtime Capability Projection: material and environment collaborator injection

진행 내용:

- `RuntimeToolProjectionInput`을 public projection input shape으로 명명했다.
- `RuntimeToolProjectionMaterialSource` 역할 인터페이스를 추가해 context assembly plan에서 tooling domain의 `RuntimeCapabilityProjectionMaterial`을 만드는 책임을 분리했다.
- `RuntimeToolProjectionEnvironmentProjection` 역할 인터페이스를 추가해 `COLLAB_RUNTIME_*` environment projection 책임을 분리했다.
- `RuntimeToolProjectionProjector`를 추가해 material source와 environment projection collaborator를 조합해 기존 `RuntimeToolProjection` snapshot을 만든다.
- `RuntimeToolProjectionManifest.from()`과 `projectRuntimeTools()`는 기존 public output shape을 유지하면서 default projector를 사용하도록 정리했다.
- domain에는 SDK/CLI/provider 세부사항을 추가하지 않고, 기존 `RuntimeCapabilityProjectionMaterial`과 `RuntimeToolProjectionEnvironmentMaterial` domain material을 재사용했다.
- `runtime-tool-projection.test.ts`를 보강해 injected material/environment collaborator를 통한 projection 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 703 tests passed
- governance fitness: passed

### Runtime Preparation: context budget reporter injection

진행 내용:

- `RuntimeContextBudgetReporter` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextBudgetReporter` 구현체를 추가해 `RuntimeContextBudgetMaterial` 기반 budget report 계산을 context assembly preparer에서 분리했다.
- `DefaultRuntimeContextAssemblyPreparer`는 context budget을 직접 계산하지 않고 injected budget reporter가 제공한 report를 assembly input material에 전달하도록 변경했다.
- `composition/runtime-execution-preparation.ts`에서 budget reporter collaborator를 명시적으로 조립하도록 변경했다.
- public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected budget reporter가 assembly budget과 preparation result에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 704 tests passed
- governance fitness: passed

### Runtime Preparation: manifest snapshot projector injection

진행 내용:

- `RuntimeManifestSnapshotProjector` 역할 인터페이스를 추가했다.
- `DefaultRuntimeManifestSnapshotProjector` 구현체를 추가해 `createChatRuntimeManifestSnapshot()` 호출을 manifest preparer에서 분리했다.
- `DefaultRuntimeManifestPreparer`는 manifest snapshot을 직접 생성하지 않고 injected projector가 제공한 snapshot을 반환하도록 변경했다.
- `composition/runtime-execution-preparation.ts`에서 manifest projector collaborator를 명시적으로 조립하도록 변경했다.
- `RuntimeManifestInputMaterial`과 public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected manifest projector가 manifest preparation에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 705 tests passed
- governance fitness: passed

### Runtime Preparation: inspection loaded context projector injection

진행 내용:

- `RuntimeInspectionLoadedContextProjector` 역할 인터페이스를 추가했다.
- `DefaultRuntimeInspectionLoadedContextProjector` 구현체를 추가해 `RuntimeLoadedContextMaterial` 기반 inspection loaded context projection을 inspection preparer에서 분리했다.
- `DefaultRuntimeInspectionPreparer`는 manifest loaded context를 직접 변환하지 않고 injected loaded context projector가 제공한 loaded items를 `RuntimeContextInspectionRequestMaterial`에 전달하도록 변경했다.
- `RuntimeContextInspectionRequestMaterial`은 이미 준비된 loaded context material만 inspection input으로 투영한다.
- `composition/runtime-execution-preparation.ts`에서 loaded context projector collaborator를 명시적으로 조립하도록 변경했다.
- public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected loaded context projector가 inspection input에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 706 tests passed
- governance fitness: passed

### Runtime Preparation: confidence manifest projector injection

진행 내용:

- `RuntimeConfidenceManifestProjector` 역할 인터페이스를 추가했다.
- `DefaultRuntimeConfidenceManifestProjector` 구현체를 추가해 manifest loaded context를 confidence evaluator용 runtime manifest material로 투영하는 책임을 confidence preparer에서 분리했다.
- `DefaultRuntimeConfidencePreparer`는 evaluation runtime manifest를 직접 계산하지 않고 injected projector가 제공한 manifest material을 `RuntimeConfidenceEvaluationRequestMaterial`에 전달하도록 변경했다.
- `RuntimeConfidenceEvaluationRequestMaterial`은 이미 준비된 runtime manifest material만 confidence evaluation input으로 투영한다.
- `composition/runtime-execution-preparation.ts`에서 confidence manifest projector collaborator를 명시적으로 조립하도록 변경했다.
- public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected confidence manifest projector가 confidence evaluator input에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 707 tests passed
- governance fitness: passed

### Runtime Preparation: dynamic workflow request assembler injection

진행 내용:

- `RuntimeDynamicWorkflowRequestAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeDynamicWorkflowRequestAssembler` 구현체를 추가해 dynamic workflow planning/materialization input 조립을 dynamic workflow preparer에서 분리했다.
- `DefaultRuntimeDynamicWorkflowPreparer`는 review escalation 판단은 기존 domain policy에 위임하고, planning/materialization input 생성은 injected request assembler에 위임하도록 변경했다.
- `RuntimeDynamicWorkflowRequestMaterial`과 public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `composition/runtime-execution-preparation.ts`에서 dynamic workflow request assembler collaborator를 명시적으로 조립하도록 변경했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected assembler가 planner/materializer input에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 708 tests passed
- governance fitness: passed

### Runtime Preparation: dynamic workflow review escalation source projection

진행 내용:

- `RuntimeDynamicWorkflowReviewEscalationSourceProjection` 역할 인터페이스를 추가했다.
- `DefaultRuntimeDynamicWorkflowReviewEscalationSourceProjector` 구현체를 추가해 guardrail/confidence/low-confidence action을 review escalation source로 투영하는 책임을 dynamic workflow preparer에서 분리했다.
- `DefaultRuntimeDynamicWorkflowPreparer`는 review escalation 판단은 기존 `RuntimeDynamicWorkflowReviewEscalation` policy에 위임하고, 판단 source 생성은 injected projector에 위임하도록 변경했다.
- `DynamicWorkflowReviewEscalationMaterial` domain behavior와 public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `composition/runtime-execution-preparation.ts`에서 review escalation source projector collaborator를 명시적으로 조립하도록 변경했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected source projector가 review escalation policy input에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 708 tests passed
- governance fitness: passed

### Runtime Preparation: final result assembler injection

진행 내용:

- `RuntimeExecutionPreparationResultAssemblyInput`과 `RuntimeExecutionPreparationResultAssembler` 역할 인터페이스를 추가했다.
- `DefaultRuntimeExecutionPreparationResultAssembler` 구현체를 추가해 `RuntimeExecutionPreparationResultMaterial` 기반 final preparation assembly와 trace projection 결합 책임을 runner에서 분리했다.
- `RuntimeExecutionPreparationRunner`는 단계별 collaborator를 실행한 뒤 final result 조립을 injected result assembler에 위임하도록 변경했다.
- `PrepareRuntimeExecutionDependencies`와 public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 default result assembler의 trace projection 결합과 runner의 injected assembler delegation 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 710 tests passed
- governance fitness: passed

### Runtime Preparation: lifecycle result handoff to final assembler

진행 내용:

- `RuntimeExecutionPreparationRunner`가 `runtimePreparationPreparer.prepare(...)`의 반환값을 폐기하지 않고 `runtimePreparation` domain root로 보존하도록 변경했다.
- `RuntimeExecutionPreparationResultAssemblyInput`에 `runtimePreparation`을 추가해 final result assembler가 runtime preparation lifecycle 결과를 내부 협력 재료로 사용할 수 있게 했다.
- public `PrepareRuntimeExecution` input/output shape은 변경하지 않았다.
- `DefaultRuntimeExecutionPreparationResultAssembler`와 `RuntimeExecutionPreparationResultMaterial`은 기존 출력 shape을 유지하면서 내부 assembly input 계약만 확장했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 runner가 lifecycle root를 injected result assembler로 전달하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 710 tests passed
- governance fitness: passed

### Runtime Preparation: material plan input assembler injection

진행 내용:

- `RuntimePreparationMaterialPlanInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimePreparationMaterialPlanInputAssembler` 구현체를 추가해 runtime preparation lifecycle에서 material plan input 조립 책임을 분리했다.
- `DefaultRuntimePreparationLifecyclePreparer`는 configuration, gate를 준비한 뒤 material plan input 생성을 injected assembler에 위임하고, 기존 `RuntimePreparationMaterialPreparation`으로 material plan을 준비하도록 변경했다.
- `composition/runtime-execution-preparation.ts`에서 material plan input assembler collaborator를 명시적으로 조립하도록 변경했다.
- `RuntimePreparation` aggregate root lifecycle과 public `PrepareRuntimeExecution` input/output shape은 유지했다.
- `runtime-preparation.test.ts`를 보강해 injected assembler가 lifecycle material plan과 preparation snapshot에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 33 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 711 tests passed
- governance fitness: passed

### Runtime Preparation: configuration and gate material input assembler injection

진행 내용:

- `RuntimeConfigurationMaterialInputAssembly`와 `DefaultRuntimeConfigurationMaterialInputAssembler`를 추가했다.
- `DefaultRuntimeConfigurationPreparer`는 grant source 준비 후 configuration material input 조립을 injected assembler에 위임하고, factory는 configuration aggregate root 생성에만 사용하도록 흐름을 명확히 했다.
- `RuntimeGateMaterialInputAssembly`와 `DefaultRuntimeGateMaterialInputAssembler`를 추가했다.
- `DefaultRuntimeGatePreparer`는 guardrail/confidence/request를 gate material input으로 조립하는 책임을 injected assembler에 위임하고, gate factory는 gate aggregate root 생성에만 사용하도록 흐름을 명확히 했다.
- `composition/runtime-execution-preparation.ts`에서 configuration/gate material input assembler collaborators를 명시적으로 조립하도록 변경했다.
- `runtime-preparation.test.ts`를 보강해 injected assemblers가 configuration/gate preparation에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 35 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 713 tests passed
- governance fitness: passed

### Runtime Capability Projection: handoff approval source projection injection

진행 내용:

- `RuntimeToolProjectionHandoffApprovalProjection` 역할 인터페이스를 추가했다.
- `RuntimeToolProjectionHandoffApprovalProjector` 구현체를 추가해 context assembly handoff plan을 tooling domain의 handoff approval source로 투영하는 책임을 분리했다.
- `RuntimeToolProjectionAssemblyMaterialSource`는 handoff approval source 생성 세부사항을 직접 알지 않고 injected projector에 위임하도록 변경했다.
- `RuntimeToolProjectionSourceMaterial`은 이미 준비된 provider-neutral handoff approval source와 assembly plan으로 `RuntimeCapabilityProjectionMaterial`을 구성하도록 변경했다.
- public `RuntimeToolProjection` shape과 `projectRuntimeTools` behavior는 유지했다.
- `runtime-tool-projection.test.ts`를 보강해 injected handoff approval projection이 required approval material에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 714 tests passed
- governance fitness: passed

### Runtime Capability Planning: provisioning input assembler injection

진행 내용:

- `RuntimeCapabilityProvisioningInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeCapabilityProvisioningInputAssembler` 구현체를 추가해 route requirement, tool policy, handoff, agent material을 tooling domain provisioning input으로 조립하는 책임을 `RuntimeCapabilityLoadPlanner`에서 분리했다.
- `RuntimeCapabilityLoadPlanner`는 route requirement를 준비한 뒤 provisioning input 조립을 injected assembler에 위임하고, provisioning 결과를 load plan material로 투영하도록 유지했다.
- `ToolCapabilityProvisioning` domain behavior와 public `RuntimeCapabilityLoadPlan` shape은 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected provisioning input assembler가 planner와 provisioning collaborator 사이에서 사용되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 50 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 715 tests passed
- governance fitness: passed

### Runtime Capability Planning: load plan assembler injection

진행 내용:

- `RuntimeCapabilityLoadPlanAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeCapabilityLoadPlanAssembler` 구현체를 추가해 tooling domain provisioning outcome을 public `RuntimeCapabilityLoadPlan`으로 조립하는 책임을 `RuntimeCapabilityLoadPlanner`에서 분리했다.
- `RuntimeCapabilityLoadPlanner`는 route requirement source, provisioning input assembler, provisioning collaborator, load plan assembler를 조율하도록 변경했다.
- 기존 `ToolCapabilityProvisioning` domain behavior, `RuntimeSelectedCapabilities`, public `RuntimeCapabilityLoadPlan` shape은 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected load plan assembler가 runtime capability load planning 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 53 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 734 tests passed
- governance fitness: passed

### Runtime Material Planning: context load material assembler injection

진행 내용:

- `RuntimeContextLoadMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextLoadMaterialAssembler` 구현체를 추가해 workspace path, workspace root requirement, agent, continuation, evidence refs를 context package runtime material로 조립하는 책임을 `RuntimeContextLoadPlanner`에서 분리했다.
- `RuntimeContextLoadPlanner`는 workspace-root requirement 판단 후 context load material 조립을 injected assembler에 위임하고, `ContextPackageLoadPlan` domain behavior로 load plan을 산출하도록 유지했다.
- `ContextPackageLoadPlan` domain behavior와 public context load plan shape은 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected context load material assembler가 planner 결과에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 51 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 716 tests passed
- governance fitness: passed

### Runtime Material Planning: context load plan assembler injection

진행 내용:

- `RuntimeContextLoadPlanAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextLoadPlanAssembler` 구현체를 추가해 context package runtime material을 public `ContextLoadPlanItem[]`으로 조립하는 책임을 `RuntimeContextLoadPlanner`에서 분리했다.
- `RuntimeContextLoadPlanner`는 workspace-root requirement 판단, context load material assembler, context load plan assembler를 조율하도록 변경했다.
- 기존 `ContextPackageLoadPlan` domain behavior와 public context load plan shape은 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected context load plan assembler가 context load planning 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 54 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 736 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: planning material assembler injection

진행 내용:

- `DynamicWorkflowPlanningMaterial` 역할 인터페이스를 추가했다.
- `DynamicWorkflowPlanningMaterialAssembly`와 `DefaultDynamicWorkflowPlanningMaterialAssembler`를 추가해 request, evidence compiler, confidence, runtime execution plan, role needs를 planning material로 조립하는 책임을 `DynamicWorkflowPlanningSession`에서 분리했다.
- `DynamicWorkflowPlanningSession`은 planning material assembler가 제공한 material을 바탕으로 collaboration factory, collaboration planning, edge/decision/trigger policies, plan projector를 조합하도록 유지했다.
- `composition/dynamic-workflow-planning.ts`에서 planning material assembler collaborator를 명시적으로 조립하도록 변경했다.
- public `PlanDynamicWorkflow` input/output shape과 collaboration planning behavior는 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected planning material assembler가 dynamic workflow planning 흐름에 사용되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 51 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 716 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: planning input assembler injection

진행 내용:

- `DynamicWorkflowCollaborationPlanningInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowCollaborationPlanningInputAssembler` 구현체를 추가해 request, planning material, collaboration root, planning policy를 `CollaborationPlanningInput`으로 조립하는 책임을 `DynamicWorkflowPlanningSession`에서 분리했다.
- `DynamicWorkflowPlanningSession`은 planning material 생성, collaboration root 생성, planning input assembler 호출, collaboration planning, edge/decision/trigger policies, plan projection 순서만 조율하도록 변경했다.
- `composition/dynamic-workflow-planning.ts`에서 planning input assembler collaborator를 명시적으로 조립하도록 변경했다.
- public `PlanDynamicWorkflow` input/output shape과 collaboration planning behavior는 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected planning input assembler가 dynamic workflow planning 흐름에 사용되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 53 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 734 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: plan draft input assembler injection

진행 내용:

- `DynamicWorkflowPlanDraftInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowPlanDraftInputAssembler` 구현체를 추가해 request, collaboration root read material, trigger, decision, spawn budget을 `DynamicWorkflowPlanDraftInput`으로 조립하는 책임을 `DynamicWorkflowPlanProjector`에서 분리했다.
- `DynamicWorkflowPlanProjector`는 injected assembler가 제공한 draft input을 `DynamicWorkflowPlanDraft` domain object에 위임해 public `DynamicWorkflowPlan` snapshot을 산출하도록 변경했다.
- 기존 `DynamicWorkflowPlanDraft`, `DynamicWorkflowPlanProjector`, public `PlanDynamicWorkflow` output shape과 planning behavior는 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected plan draft input assembler가 dynamic workflow plan projection 흐름에 사용되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 53 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 734 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: evidence input assembler injection

진행 내용:

- `DynamicWorkflowEvidenceInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowEvidenceInputAssembler` 구현체를 추가해 compile input과 optional workflow evidence material을 rule evaluation input으로 보강하는 책임을 `createDynamicWorkflowEvidenceCompiler()` 내부 compile closure에서 분리했다.
- `createDynamicWorkflowEvidenceCompiler()`는 injected evidence input assembler가 제공한 input을 evidence rule set에 전달하도록 변경했다.
- 기존 `DynamicWorkflowEvidenceRule`, route requirement source, evidence rule policy 판단, public compiler contract는 유지했다.
- `agent-runtime-driver.test.ts`를 보강해 injected evidence input assembler가 dynamic workflow evidence compilation 흐름에 사용되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 22 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 735 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: evidence rule material

진행 내용:

- `DynamicWorkflowEvidenceRuleMaterial` application material을 추가했다.
- dynamic workflow evidence rule들이 compile input에서 workflow evidence, output evidence, context recovery material을 직접 반복 생성하지 않고 rule material의 의도 메서드를 통해 읽도록 정리했다.
- 기존 `DynamicWorkflowEvidenceRule.evaluate(input, policy)` contract, route requirement source injection, policy engine 판단, public compiler behavior는 유지했다.
- evidence material은 SDK/CLI/provider detail을 포함하지 않고 runtime collaboration 판단에 필요한 provider-neutral evidence read만 제공하도록 한정했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 22 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 735 tests passed
- governance fitness: passed

### Dynamic Workflow Collaboration: evidence route requirement source injection

진행 내용:

- `DynamicWorkflowRouteRequirementSource` 역할 인터페이스를 추가했다.
- `ChatRuntimeDynamicWorkflowRouteRequirementSource` 구현체를 추가해 chat runtime route를 dynamic workflow evidence rule에서 사용할 route requirement material로 투영하는 책임을 분리했다.
- `WorkspaceEditPlanningRule`과 `VerificationEvidenceRule`은 route requirement를 직접 계산하지 않고 injected source에 위임하도록 변경했다.
- evidence rule의 domain policy 판단과 public `DynamicWorkflowEvidenceCompiler` contract는 유지했다.
- `agent-runtime-driver.test.ts`를 보강해 injected route requirement source가 evidence rule evaluation에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 717 tests passed
- governance fitness: passed

### Dynamic Workflow Execution: preparation input assembler injection

진행 내용:

- `DynamicWorkflowExecutionRouteRequirementSource` 역할 인터페이스를 추가했다.
- `ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource` 구현체를 추가해 chat runtime route를 dynamic workflow execution preparation input의 route requirement로 투영하는 책임을 분리했다.
- `DynamicWorkflowExecutionPreparationInputAssembly`와 `DefaultDynamicWorkflowExecutionPreparationInputAssembler`를 추가했다.
- `DynamicWorkflowExecutionPreparationRunner`는 domain preparation plan input 조립을 injected assembler에 위임하고, `DynamicWorkflowExecutionPreparationPlan` domain behavior로 prepared execution을 산출하도록 유지했다.
- `DynamicWorkflowExecutionPreparationInputMaterial`은 기존 `from(input)` 호출을 유지하면서 optional route requirement source를 받을 수 있게 확장했다.
- public `PrepareDynamicWorkflowExecution` input/output shape은 유지했다.
- `prepare-dynamic-workflow-execution-use-case.test.ts`를 보강해 injected route requirement source와 input assembler가 preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-dynamic-workflow-execution-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-dynamic-workflow-execution-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 719 tests passed
- governance fitness: passed

추가 확인:

- `npm --prefix apps/services/chat-gateway run typecheck`: passed
- `npm --prefix features/agent-runtime test -- prepare-dynamic-workflow-execution-use-case.test.ts agent-runtime-driver.test.ts chat-runtime-context.test.ts`: 3 files / 75 tests passed

### Runtime Trust: task profile derivation input assembler injection

진행 내용:

- `RuntimeTaskProfileDerivationInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeTaskProfileDerivationInputAssembler` 구현체를 추가해 assembly plan, runtime execution output, route requirement, handoff, inspection, verification signal, knowledge evidence를 `RuntimeTaskProfileDerivationInput`으로 조립하는 책임을 `DefaultRuntimeTaskProfileDeriver`에서 분리했다.
- `DefaultRuntimeTaskProfileDeriver`는 injected assembler가 제공한 derivation input을 `RuntimeTaskProfileDerivation` domain behavior에 위임하도록 변경했다.
- `createRuntimeTaskProfileDeriver()`와 public task profile output shape은 유지했다.
- `chat-runtime-context.test.ts`를 보강해 injected derivation input assembler가 deriver 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 52 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 720 tests passed
- governance fitness: passed

### Runtime Execution Surface: driver tool projection input assembler injection

진행 내용:

- `RuntimeDriverToolProjectionInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeDriverToolProjectionInputAssembler` 구현체를 추가해 driver execution input과 execution surface를 `RuntimeToolProjectionInput`으로 조립하는 책임을 `DefaultRuntimeDriverToolProjector`에서 분리했다.
- `DefaultRuntimeDriverToolProjector`는 injected assembler가 제공한 projection input을 `projectRuntimeTools` application boundary에 위임하도록 변경했다.
- `projectRuntimeDriverTools()` compatibility helper와 public runtime driver session output behavior는 유지했다.
- `agent-runtime-driver.test.ts`를 보강해 injected projection input assembler가 runtime driver tool projection 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-runtime-driver.test.ts`: 1 file / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 721 tests passed
- governance fitness: passed

### Execution Configuration: agent execution surface selection input assembler injection

진행 내용:

- `AgentExecutionSurfaceSelectionInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentExecutionSurfaceSelectionInputAssembler` 구현체를 추가해 executable model config, preferred surface, dynamic workflow evidence, native handoff/MCP requirement, reasoning effort를 `RuntimeExecutionSurfaceSelection` domain input으로 조립하는 책임을 `DefaultAgentExecutionSelector`에서 분리했다.
- `DefaultAgentExecutionSelector`는 injected assembler가 제공한 surface selection input을 domain selection behavior에 위임하도록 변경했다.
- `selectAgentExecution()` compatibility helper와 public `AgentExecutionSelection` output shape은 유지했다.
- `application/model-execution/index.ts` facade에서 새 assembler contract와 default implementation을 export했다.
- `agent-execution-selection.test.ts`를 보강해 injected surface selection input assembler가 execution surface 선택 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-execution-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `agent-execution-selection.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 722 tests passed
- governance fitness: passed

### Execution Configuration: executable model selection input assembler injection

진행 내용:

- `ExecutableModelSelectionInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultExecutableModelSelectionInputAssembler` 구현체를 추가해 provider, credential, preferred model/provider, reasoning effort, local endpoint default를 `ExecutableModelSelection` domain input으로 조립하는 책임을 `ExecutableModelResolver`에서 분리했다.
- `ExecutableModelResolver`는 injected assembler가 제공한 selection input을 domain selection behavior에 위임하고, 기존 public `ModelSettingsResolution` shape으로 투영하도록 유지했다.
- `resolveExecutableModel()` compatibility helper와 public executable model config output shape은 유지했다.
- `application/model-execution/index.ts` facade에서 resolver와 assembler contract/default implementation을 export했다.
- `model-settings-resolver.test.ts`를 보강해 injected selection input assembler가 executable model resolution 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- model-settings-resolver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `model-settings-resolver.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 723 tests passed
- governance fitness: passed

### Runtime Preparation: context assembly input assembler injection

진행 내용:

- `RuntimeContextAssemblyInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextAssemblyInputAssembler` 구현체를 추가해 preparation request와 budget report를 `CreateContextAssemblyPlanInput`으로 조립하는 책임을 `DefaultRuntimeContextAssemblyPreparer`에서 분리했다.
- `DefaultRuntimeContextAssemblyPreparer`는 budget report 산출 후 injected assembler가 제공한 context assembly input을 `ContextAssemblyPlanBuilder`에 위임하도록 변경했다.
- `RuntimeContextAssemblyInputMaterial`과 public `RuntimeAssemblyPreparation` output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected assembly input assembler가 context assembly preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 724 tests passed
- governance fitness: passed

### Runtime Trust: confidence evaluation request assembler injection

진행 내용:

- `RuntimeConfidenceEvaluationRequestAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeConfidenceEvaluationRequestAssembler` 구현체를 추가해 preparation request, confidence policy request, runtime manifest projection, inspection, runtime task profile, verification signal을 `EvaluateExecutionConfidenceInput`으로 조립하는 책임을 `DefaultRuntimeConfidencePreparer`에서 분리했다.
- `DefaultRuntimeConfidencePreparer`는 task profile derivation과 runtime manifest projection 후 injected assembler가 제공한 evaluation input을 `EvaluateExecutionConfidence` inbound port에 위임하도록 변경했다.
- `RuntimeConfidenceEvaluationRequestMaterial`과 public `RuntimeConfidencePreparation` output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected evaluation request assembler가 confidence preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 725 tests passed
- governance fitness: passed

### Runtime Preparation: manifest input assembler injection

진행 내용:

- `RuntimeManifestInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeManifestInputAssembler` 구현체를 추가해 preparation request와 context assembly preparation을 runtime manifest snapshot input으로 조립하는 책임을 `DefaultRuntimeManifestPreparer`에서 분리했다.
- `DefaultRuntimeManifestPreparer`는 injected assembler가 제공한 manifest input을 `RuntimeManifestSnapshotProjector`에 위임하도록 변경했다.
- `RuntimeManifestInputMaterial`과 public manifest output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected manifest input assembler가 runtime manifest preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 726 tests passed
- governance fitness: passed

### Runtime Governance: guardrail dispatch input assembler injection

진행 내용:

- `RuntimeGuardrailDispatchInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeGuardrailDispatchInputAssembler` 구현체를 추가해 context assembly preparation을 runtime policy hook dispatch input으로 조립하는 책임을 `DefaultRuntimeGuardrailPreparer`에서 분리했다.
- `DefaultRuntimeGuardrailPreparer`는 injected assembler가 제공한 dispatch input을 `RuntimePolicyHookDispatcher`에 위임하도록 변경했다.
- `RuntimeGuardrailDispatchMaterial`과 public `RuntimeGuardrailPreparation` output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected dispatch input assembler가 guardrail preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 728 tests passed
- governance fitness: passed

### Runtime Collaboration: dynamic workflow preparation material assembler injection

진행 내용:

- `RuntimeDynamicWorkflowPreparationMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeDynamicWorkflowPreparationMaterialAssembler` 구현체를 추가해 preparation request의 source id와 agent candidates를 `DynamicWorkflowPreparationMaterial`로 조립하는 책임을 `DefaultRuntimeDynamicWorkflowPreparer`에서 분리했다.
- `DefaultRuntimeDynamicWorkflowPreparer`는 injected assembler가 제공한 preparation material로 capability card, planning input, materialization input을 산출하도록 유지했다.
- 기존 `RuntimeDynamicWorkflowRequestAssembly`, review escalation policy, public `RuntimeDynamicWorkflowPreparation` output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected preparation material assembler가 dynamic workflow preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 729 tests passed
- governance fitness: passed

### Execution Configuration: grant source assembler injection

진행 내용:

- `RuntimeGrantSourceAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeGrantSourceAssembler` 구현체를 추가해 context assembly preparation의 tool, skill, MCP, assistant hook, runtime policy hook loads를 `CapabilityGrantSource` 목록으로 조립하는 책임을 `DefaultRuntimeGrantSourcePreparer`에서 분리했다.
- `DefaultRuntimeGrantSourcePreparer`는 injected assembler가 제공한 grant sources를 반환하도록 변경했다.
- 기존 `CapabilityGrantSourceSet` domain behavior와 public configuration preparation output shape은 유지했다.
- `runtime-preparation.test.ts`를 보강해 injected grant source assembler가 runtime configuration preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-preparation.test.ts`: 1 file / 36 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 730 tests passed
- governance fitness: passed

### Runtime Observation: preparation trace section collaborator injection

진행 내용:

- `RuntimePreparationTraceSections` 역할 인터페이스를 추가했다.
- `createDefaultRuntimePreparationTraceSections()` helper를 추가해 handoff, guardrail, hook dispatch trace section 기본 구성을 명시했다.
- `DefaultRuntimePreparationTraceProjector`는 trace section 객체를 직접 고정 생성하지 않고 injected section collaborators를 사용하도록 변경했다.
- 기존 `projectRuntimePreparationTrace()`와 `createRuntimePreparationTraceProjector()` compatibility helper behavior는 유지했다.
- `runtime-preparation-trace.test.ts`를 보강해 injected trace sections가 runtime preparation trace projection 흐름에 반영되는 계약을 검증했다.

추가 진행 내용:

- `ContextAssemblyTraceSection`, `DeferredReloadTraceSection`, `ContextInspectionTraceSection`, `ConfidenceTraceSection`, `DynamicWorkflowTraceSection`을 추가했다.
- `DefaultRuntimePreparationTraceProjector`에 남아 있던 context assembly, deferred reload, inspection, confidence, dynamic workflow trace 기록 책임을 section collaborators로 분리했다.
- projector는 timeline 생성과 section 호출 순서만 조율하도록 정리했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts runtime-preparation-trace-section.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-preparation-trace.test.ts`, `runtime-preparation-trace-section.test.ts`: 2 files / 25 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 731 tests passed
- governance fitness: passed

### Runtime Capability Projection: environment input assembler injection

진행 내용:

- `RuntimeToolProjectionEnvironmentInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeToolProjectionEnvironmentInputAssembler` 구현체를 추가해 runtime tool projection input과 provider-neutral capability material을 environment projection input으로 조립하는 책임을 `RuntimeToolProjectionProjector`에서 분리했다.
- `RuntimeToolProjectionProjector`는 material 산출 후 injected assembler가 제공한 environment input을 `RuntimeToolProjectionEnvironmentProjection`에 위임하도록 변경했다.
- 기존 `RuntimeToolProjectionEnvironmentProjector`, `RuntimeToolProjectionManifest`, `projectRuntimeTools()` behavior와 public `RuntimeToolProjection` output shape은 유지했다.
- `runtime-tool-projection.test.ts`를 보강해 injected environment input assembler가 runtime tool environment projection 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 732 tests passed
- governance fitness: passed

### Runtime Capability Projection: output assembler injection

진행 내용:

- `RuntimeToolProjectionAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeToolProjectionAssembler` 구현체를 추가해 projection input, provider-neutral capability material, environment projection을 public `RuntimeToolProjection` snapshot으로 조립하는 책임을 `RuntimeToolProjectionProjector`에서 분리했다.
- `RuntimeToolProjectionProjector`는 material source, environment input assembler, environment projection, output assembler를 조율하도록 변경했다.
- 기존 `RuntimeToolProjectionManifest`, `projectRuntimeTools()` behavior와 public `RuntimeToolProjection` output shape은 유지했다.
- `runtime-tool-projection.test.ts`를 보강해 injected output assembler가 runtime tool projection 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-tool-projection.test.ts`: 1 file / 9 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 733 tests passed
- governance fitness: passed

### Runtime Material: context inspection request assembler injection

진행 내용:

- `RuntimeContextInspectionRequestAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextInspectionRequestAssembler` 구현체를 추가해 preparation request, context assembly preparation, runtime manifest, loaded context projection을 `InspectContextInput`으로 조립하는 책임을 `DefaultRuntimeInspectionPreparer`에서 분리했다.
- `DefaultRuntimeInspectionPreparer`는 loaded context projection 후 injected assembler가 제공한 inspection request input을 `InspectContext` inbound port에 위임하도록 변경했다.
- `RuntimeContextInspectionRequestMaterial`과 public inspection output shape은 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected inspection request assembler가 context inspection preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 728 tests passed
- governance fitness: passed

### Runtime Material: handoff planning output assembler injection

진행 내용:

- `HandoffPackagePlanningOutputAssembly` 역할 인터페이스를 추가했다.
- `HandoffPackagePlanningOutputAssembler` 구현체를 추가해 `HandoffPlanningOutcome`을 public `BuildHandoffContextPackagePlanOutput`으로 조립하는 책임을 `HandoffPackagePlanBuilder`에서 분리했다.
- `HandoffPackagePlanBuilder`는 open input assembly, domain planning session 실행, output assembly를 조율하도록 변경했다.
- 기존 `HandoffPlanningSession`, `HandoffPackagePlanOpenInputAssembly`, public handoff plan output shape은 유지했다.
- `build-handoff-context-package-use-case.test.ts`를 보강해 injected output assembler가 handoff package planning 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- build-handoff-context-package-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `build-handoff-context-package-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 737 tests passed
- governance fitness: passed

### Runtime Session: companion turn preparation assembler injection

진행 내용:

- `CompanionAgentTurnPlanAssembly` 역할 인터페이스를 추가했다.
- `DefaultCompanionAgentTurnPlanAssembler` 구현체를 추가해 inbound companion turn input을 `CompanionAgentTurnPreparationPlan` domain object로 조립하는 책임을 분리했다.
- `CompanionAgentTurnPreparationAssembly` 역할 인터페이스를 추가했다.
- `DefaultCompanionAgentTurnPreparationAssembler` 구현체를 추가해 prepared companion turn을 public `CompanionAgentTurnPreparation` output으로 투영하는 책임을 분리했다.
- `CompanionAgentTurnPreparationRunner`는 plan assembly, runtime-session domain preparation, output assembly를 조율하도록 변경했다.
- 기존 `createPrepareCompanionAgentTurnUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `prepare-companion-agent-turn-use-case.test.ts`를 보강해 injected plan/output assembler가 companion turn preparation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-companion-agent-turn-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-companion-agent-turn-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 738 tests passed
- governance fitness: passed

### Runtime Trust: consensus output projection assembler injection

진행 내용:

- `ConsensusCandidateCollectionAssembly` 역할 인터페이스를 추가했다.
- `DefaultConsensusCandidateCollectionAssembler` 구현체를 추가해 consensus source runs를 `ConsensusCandidateCollection` domain object로 조립하는 책임을 분리했다.
- `ConsensusAgentOutputProjectionAssembly` 역할 인터페이스를 추가했다.
- `DefaultConsensusAgentOutputProjectionAssembler` 구현체를 추가해 consensus collection output을 public `ConsensusAgentOutput[]`으로 투영하는 책임을 분리했다.
- `ConsensusAgentOutputProjectionRunner`는 collection assembly, confidence domain projection, output assembly를 조율하도록 변경했다.
- 기존 `createProjectAgentConsensusOutputsUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `consensus-candidate.test.ts`를 보강해 injected collection/output assembler가 consensus output projection 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- consensus-candidate.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `consensus-candidate.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 739 tests passed
- governance fitness: passed

### Runtime Material: context sufficiency review plan assembler injection

진행 내용:

- `ContextSufficiencyReviewPlanAssembly` 역할 인터페이스를 추가했다.
- `DefaultContextSufficiencyReviewPlanAssembler` 구현체를 추가해 inbound context sufficiency input을 `ContextSufficiencyReviewPlan` domain object로 조립하는 책임을 분리했다.
- `createEvaluateContextSufficiencyUseCase()`는 기존 reviewer 기반 호출 방식을 유지하되, injected plan assembler가 제공한 review plan을 `ContextSufficiencyReviewRunner`에 전달하도록 변경했다.
- reviewer 호출 필요 여부와 reviewed verdict 판단은 기존처럼 `ContextSufficiencyReviewPlan` domain behavior가 담당한다.
- public `EvaluateContextSufficiency` input/output shape은 유지했다.
- `evaluate-context-sufficiency-use-case.test.ts`를 보강해 injected plan assembler가 reviewer request 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-context-sufficiency-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `evaluate-context-sufficiency-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 740 tests passed
- governance fitness: passed

### Runtime Trust: consensus validation assembler injection

진행 내용:

- `AgentConsensusEvaluationInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentConsensusEvaluationInputAssembler` 구현체를 추가해 public `ValidateAgentConsensusInput`을 `ConsensusEvaluationInput`으로 조립하는 책임을 분리했다.
- `AgentConsensusReportAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentConsensusReportAssembler` 구현체를 추가해 `ConsensusEvaluationOutcome`을 public `ConsensusReport`로 투영하는 책임을 분리했다.
- `AgentConsensusValidationRunner`는 evaluation input assembly, confidence domain evaluation, report assembly를 조율하도록 변경했다.
- consensus decision, quorum, risk, recommendation 판단은 기존처럼 `ConsensusEvaluation` domain behavior가 담당한다.
- 기존 `createValidateAgentConsensusUseCase()` 기본 사용 방식과 public report shape은 유지했다.
- `validate-agent-consensus-use-case.test.ts`를 보강해 injected input/report assembler가 consensus validation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- validate-agent-consensus-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `validate-agent-consensus-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 741 tests passed
- governance fitness: passed

### Runtime Observation: execution trace initialization assembler injection

진행 내용:

- `ExecutionTraceInitializationAssembly` 역할 인터페이스를 추가했다.
- `DefaultExecutionTraceInitializationAssembler` 구현체를 추가해 execution trace 시작 snapshot을 `AgentTrace` domain root에서 조립하는 책임을 분리했다.
- `ExecutionTraceRecordingWriter`는 injected initialization assembler가 제공한 trace snapshot을 저장하고, append/complete lifecycle orchestration은 기존처럼 유지한다.
- `createRecordExecutionTraceUseCase()`는 기존 repository 기반 호출 방식을 유지하되, 선택적으로 initialization assembler를 주입받을 수 있도록 변경했다.
- public `RecordExecutionTrace` port 계약과 `AgentTraceRepository` 계약은 유지했다.
- `record-runtime-observation-use-cases.test.ts`를 보강해 injected initialization assembler가 execution trace init 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `record-runtime-observation-use-cases.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 742 tests passed
- governance fitness: passed

### Runtime Quality: workflow observation profile assembler injection

진행 내용:

- `WorkflowQualityProfileAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowQualityProfileAssembler` 구현체를 추가해 declaration id와 existing profile snapshot을 `QualityProfile` domain root로 조립하는 책임을 분리했다.
- `WorkflowObservationRecordingRunner`는 injected profile assembler가 제공한 quality profile root에 observation 기록과 metric assessment를 위임하고, 저장 orchestration만 유지한다.
- observation 기록, metric 기반 signal assessment, profile snapshot 생성은 기존처럼 `QualityProfile` domain behavior가 담당한다.
- public `RecordWorkflowObservation` port 계약과 repository 계약은 유지했다.
- `record-runtime-observation-use-cases.test.ts`를 보강해 injected profile assembler가 workflow observation recording 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `record-runtime-observation-use-cases.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 743 tests passed
- governance fitness: passed

### Runtime Quality: heatmap assessment material assembler injection

진행 내용:

- `QualityHeatmapAssessmentMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultQualityHeatmapAssessmentMaterialAssembler` 구현체를 추가해 selected profiles, metric configs, raw signals, dashboard repository를 `QualityHeatmapAssessmentMaterial`로 조립하는 책임을 분리했다.
- `QualityHeatmapComputationRunner`는 profile/metric selection, signal fetch, assessment material assembly, dashboard save orchestration을 조율하도록 변경했다.
- heatmap assessment, dashboard projection, critical signal 판단은 기존처럼 `HarnessQualityAssessment` domain behavior가 담당한다.
- public `ComputeQualityHeatmap` port 계약과 repository/gateway 계약은 유지했다.
- `compute-quality-heatmap-use-case.test.ts`를 보강해 injected assessment material assembler가 heatmap computation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `compute-quality-heatmap-use-case.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 744 tests passed
- governance fitness: passed

### Runtime Quality: harness metric configuration assembler injection

진행 내용:

- `HarnessMetricConfigurationMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultHarnessMetricConfigurationMaterialAssembler` 구현체를 추가해 metric configs와 configuration updates를 `HarnessMetricConfigurationMaterial`로 조립하는 책임을 분리했다.
- `HarnessMetricConfigOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultHarnessMetricConfigOutcomeAssembler` 구현체를 추가해 `HarnessMetricConfigurationChanges`를 public `HarnessMetricConfigOutcome`으로 투영하는 책임을 분리했다.
- `HarnessMetricConfigurationRunner`는 catalog source load, material assembly, preset domain configuration, catalog save, outcome assembly를 조율하도록 변경했다.
- metric update matching, changed id tracking, snapshot 생성은 기존처럼 `HarnessMetricCatalog`와 `HarnessMetricConfigurationChanges` domain behavior가 담당한다.
- public `ConfigureHarnessMetrics` port 계약과 repository 계약은 유지했다.
- `configure-harness-metrics-use-case.test.ts`를 보강해 injected material/outcome assembler가 metric configuration 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- configure-harness-metrics-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `configure-harness-metrics-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 745 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow artifact refresh assembler injection

진행 내용:

- `WorkflowArtifactRefreshAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowArtifactRefreshAssembler` 구현체를 추가해 loaded workflow declaration을 refreshed declaration으로 전이하는 책임을 분리했다.
- `WorkflowArtifactRefreshOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowArtifactRefreshOutcomeAssembler` 구현체를 추가해 refresh use-case output을 투영하는 책임을 분리했다.
- `WorkflowArtifactRefreshRunner`는 declaration requirement load, workflow-declaration domain transition, repository save, outcome assembly를 조율하도록 변경했다.
- workflow artifact regeneration 판단과 artifact content 생성은 기존처럼 `flowArtifactsRefreshed` workflow-declaration domain behavior가 담당한다.
- 기존 `createRefreshWorkflowArtifactsUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `refresh-workflow-artifacts-use-case.test.ts`를 보강해 injected refresh/outcome assembler가 workflow artifact refresh 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- refresh-workflow-artifacts-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `refresh-workflow-artifacts-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 746 tests passed
- governance fitness: passed

### Agent Definition: configuration sync assembler injection

진행 내용:

- `AgentConfigurationInheritancePlanAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentConfigurationInheritancePlanAssembler` 구현체를 추가해 base definition과 personal definitions를 `DefinitionInstructionInheritancePlan` domain object로 조립하는 책임을 분리했다.
- `AgentConfigurationSyncOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentConfigurationSyncOutcomeAssembler` 구현체를 추가해 inheritance plan을 public `SyncOutcome`으로 투영하는 책임을 분리했다.
- `AgentConfigurationSyncRunner`는 base/personal definition load, inheritance plan assembly, updated personal definitions save, outcome assembly를 조율하도록 변경했다.
- instruction inheritance 판단과 updated personal definition projection은 기존처럼 `DefinitionInstructionInheritancePlan` agent-definition domain behavior가 담당한다.
- 기존 `createSyncAgentConfigurationUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `sync-agent-configuration-use-case.test.ts`를 보강해 injected plan/outcome assembler가 agent configuration sync 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- sync-agent-configuration-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `sync-agent-configuration-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 747 tests passed
- governance fitness: passed

### Runtime Improvement: proposal profile assembler injection

진행 내용:

- `ImprovementProposalProfileAssembly` 역할 인터페이스를 추가했다.
- `DefaultImprovementProposalProfileAssembler` 구현체를 추가해 required quality profile snapshot을 `QualityProfile` domain root로 조립하는 책임을 분리했다.
- `ImprovementProposalOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultImprovementProposalOutcomeAssembler` 구현체를 추가해 proposal transition 전후 profile snapshot을 public `ImprovementProposalOutcome`으로 투영하는 책임을 분리했다.
- `ImprovementProposalRunner`는 quality profile load, workflow declaration load, profile root assembly, improvement proposal transition, profile save, outcome assembly를 조율하도록 변경했다.
- improvement proposal 생성 판단과 proposal change detection은 기존처럼 `QualityProfile` domain behavior가 담당한다.
- 기존 `createProposeImprovementUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `propose-improvement-use-case.test.ts`를 보강해 injected profile/outcome assembler가 improvement proposal 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- propose-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `propose-improvement-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 748 tests passed
- governance fitness: passed

### Runtime Improvement: application target resolver injection

진행 내용:

- `AppliedImprovementTargetResolver` 역할 인터페이스를 추가했다.
- `DefaultAppliedImprovementTargetResolver` 구현체를 추가해 accepted improvement plan의 target resolution을 application repository sources로 해석하는 책임을 분리했다.
- `AppliedImprovementApplicationRunner`는 proposal selection, profile root transition, improvement plan creation, target resolution, application materialization, dashboard recording, writer orchestration을 조율하도록 유지하되, target lookup 세부사항을 injected resolver에 위임하도록 변경했다.
- target declaration/agent id 판단은 기존처럼 `AppliedImprovementPlan.targetResolution()` domain behavior가 담당한다.
- repository source lookup과 missing target을 optional target으로 유지하는 기존 behavior는 유지했다.
- `improvement-application-runners.test.ts`를 보강해 injected target resolver가 improvement application 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 749 tests passed
- governance fitness: passed

### Runtime Improvement: rollback selection assembler injection

진행 내용:

- `ImprovementRollbackSelectionAssembly` 역할 인터페이스를 추가했다.
- `DefaultImprovementRollbackSelectionAssembler` 구현체를 추가해 dashboard snapshot과 applied improvement id를 `HarnessDashboardImprovementSelection` domain object로 조립하는 책임을 분리했다.
- `ImprovementRollbackOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultImprovementRollbackOutcomeAssembler` 구현체를 추가해 rollback restoration result를 public `RollbackOutcome`으로 투영하는 책임을 분리했다.
- `ImprovementRollbackApplicationRunner`는 dashboard load, selection assembly, rollback restoration, restoration writer, outcome assembly를 조율하도록 변경했다.
- rollback restoration 판단과 profile/declaration/agent restoration material 생성은 기존처럼 `HarnessDashboardImprovementSelection` domain behavior가 담당한다.
- 기존 `createRollbackImprovementUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `improvement-application-runners.test.ts`를 보강해 injected selection/outcome assembler가 rollback 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 750 tests passed
- governance fitness: passed

### Runtime Improvement: auto-apply selection assembler injection

진행 내용:

- `AutoApplyImprovementSelectionAssembly` 역할 인터페이스를 추가했다.
- `DefaultAutoApplyImprovementSelectionAssembler` 구현체를 추가해 optional quality profile, dashboard recent improvements, improvement policy를 `AutoApplyImprovementSelection` domain object로 조립하는 책임을 분리했다.
- `AutoApplyImprovementOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultAutoApplyImprovementOutcomeAssembler` 구현체를 추가해 domain selection outcome을 public `AutoApplyOutcome`으로 투영하는 책임을 분리했다.
- `AutoApplyImprovementRunner`는 profile/dashboard source load, selection assembly, apply use-case invocation, outcome assembly를 조율하도록 변경했다.
- auto-apply eligibility 판단과 applied/skipped proposal selection은 기존처럼 `AutoApplyImprovementSelection` quality domain behavior가 담당한다.
- 기존 `createAutoApplyImprovementUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `improvement-application-runners.test.ts`를 보강해 injected selection/outcome assembler가 auto-apply 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 751 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow declaration assembler injection

진행 내용:

- `WorkflowDeclarationAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowDeclarationAssembler` 구현체를 추가해 declaration input, default workflow spec, default execution policy를 `WorkflowDeclaration` domain root로 조립하는 책임을 분리했다.
- `WorkflowDeclarationOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowDeclarationOutcomeAssembler` 구현체를 추가해 saved declaration root를 public `WorkflowDeclarationOutcome`으로 투영하는 책임을 분리했다.
- `WorkflowDeclarationRunner`는 source/target agent requirement 확인, declaration assembly, repository save, outcome assembly를 조율하도록 변경했다.
- workflow artifact 생성과 spec/policy가 반영된 declaration 생성은 기존처럼 `flowDeclared` workflow-declaration domain behavior가 담당한다.
- 기존 `createDeclareWorkflowUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `workflow-declaration-runners.test.ts`를 보강해 injected declaration/outcome assembler가 workflow declaration 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `workflow-declaration-runners.test.ts`: 1 file / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 752 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow adjustment assembler injection

진행 내용:

- `WorkflowSpecAdjustmentAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowSpecAdjustmentAssembler` 구현체를 추가해 loaded workflow declaration과 spec patch를 adjusted `WorkflowDeclaration` domain root로 전이하는 책임을 분리했다.
- `WorkflowSpecAdjustmentOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowSpecAdjustmentOutcomeAssembler` 구현체를 추가해 adjusted declaration root를 public `AdjustWorkflowSpecOutcome`으로 투영하는 책임을 분리했다.
- `WorkflowPolicyAdjustmentAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowPolicyAdjustmentAssembler` 구현체를 추가해 loaded workflow declaration과 policy patch를 adjusted `WorkflowDeclaration` domain root로 전이하는 책임을 분리했다.
- `WorkflowPolicyAdjustmentOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowPolicyAdjustmentOutcomeAssembler` 구현체를 추가해 adjusted declaration root를 public `AdjustWorkflowPolicyOutcome`으로 투영하는 책임을 분리했다.
- `WorkflowSpecAdjustmentRunner`와 `WorkflowPolicyAdjustmentRunner`는 declaration requirement load, domain transition assembly, repository save, outcome assembly를 조율하도록 변경했다.
- workflow artifact regeneration과 spec/policy transition은 기존처럼 `flowSpecAdjusted`, `flowPolicyAdjusted` workflow-declaration domain behavior가 담당한다.
- 기존 adjustment use-case 생성 방식과 public output shape은 유지했다.
- `workflow-declaration-runners.test.ts`를 보강해 injected adjustment/outcome assembler가 spec/policy adjustment 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `workflow-declaration-runners.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 754 tests passed
- governance fitness: passed

### Agent Definition: registration assembler injection

진행 내용:

- `AgentDefinitionAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentDefinitionAssembler` 구현체를 추가해 define-agent input을 `AgentDefinition` domain root로 조립하는 책임을 분리했다.
- `AgentDefinitionOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultAgentDefinitionOutcomeAssembler` 구현체를 추가해 saved agent definition root를 public `AgentDefinitionOutcome`으로 투영하는 책임을 분리했다.
- `AgentDefinitionRegistration`은 agent assembly, writer save, outcome assembly를 조율하도록 변경했다.
- agent definition 기본 필드 구성은 기존처럼 `agentDefined` agent-definition domain behavior가 담당한다.
- 기존 `createDefineAgentUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `define-agent-use-case.test.ts`를 보강해 injected agent/outcome assembler가 agent registration 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- define-agent-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `define-agent-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 755 tests passed
- governance fitness: passed

### Runtime Collaboration: dynamic workflow materialization input assembler injection

진행 내용:

- `DynamicWorkflowMaterializationInputAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowMaterializationInputAssembler` 구현체를 추가해 materialization request와 validator를 domain materialization input으로 조립하는 책임을 분리했다.
- `DynamicWorkflowPlanMaterializationRunner`는 injected input assembler가 만든 materialization input을 `DynamicWorkflowPlanMaterialization` domain behavior에 전달하도록 변경했다.
- dynamic workflow validation 호출과 materialization input projection은 기존 `DynamicWorkflowMaterializationRequestMaterial` 경로를 유지하면서 기본 assembler로 캡슐화했다.
- 기존 `createMaterializeDynamicWorkflowPlanUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `materialize-dynamic-workflow-use-case.test.ts`를 보강해 injected input assembler가 materialization 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- materialize-dynamic-workflow-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `materialize-dynamic-workflow-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 756 tests passed
- governance fitness: passed

### Runtime Execution: agent reply fallback stream assembler injection

진행 내용:

- `GeneratedTextReplyStreamAssembly` 역할 인터페이스를 추가했다.
- `DefaultGeneratedTextReplyStreamAssembler` 구현체를 추가해 provider stream 미지원 시 generated text를 `GeneratedTextReplyStream` projection object로 조립하는 책임을 분리했다.
- `AgentReplyStreamGenerator`는 provider stream delegation과 fallback text generation orchestration을 유지하되, fallback stream event projection은 injected assembler에 위임하도록 변경했다.
- fallback text chunking과 stream event 생성은 기존처럼 `WorkflowAITextReply` runtime-session domain behavior가 담당한다.
- 기존 `createGenerateAgentReplyUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `generate-agent-reply-use-case.test.ts`를 보강해 injected fallback stream assembler가 agent reply generation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-agent-reply-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-agent-reply-use-case.test.ts`: 1 file / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 757 tests passed
- governance fitness: passed

### Runtime Material: context inspection report assembler injection

진행 내용:

- `RuntimeContextInspectionReportAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextInspectionReportAssembler` 구현체를 추가해 `RuntimeContextInspectionOutcome`을 public `ContextInspectionReport`로 투영하는 책임을 분리했다.
- `RuntimeContextInspectionRunner`는 inspection assessment와 outcome projection orchestration을 유지하되, report projection은 injected assembler에 위임하도록 변경했다.
- context missing/risk/misplacement 판단과 readiness posture 계산은 기존처럼 `RuntimeContextInspection` context-package domain behavior가 담당한다.
- 기존 `createInspectContextUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `inspect-context-use-case.test.ts`를 보강해 injected report assembler가 context inspection 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- inspect-context-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `inspect-context-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 758 tests passed
- governance fitness: passed

### Runtime Governance: execution confidence report assembler injection

진행 내용:

- `ExecutionConfidenceReportAssembly` 역할 인터페이스를 추가했다.
- `DefaultExecutionConfidenceReportAssembler` 구현체를 추가해 `ExecutionConfidenceOutcome`을 public `ExecutionConfidenceReport`로 투영하는 책임을 분리했다.
- `ExecutionConfidenceEvaluationRunner`는 evaluator outcome 생성 orchestration을 유지하되, report projection은 injected assembler에 위임하도록 변경했다.
- confidence dimension evaluation, threshold decision, approval/context/spawn/stop 판단은 기존처럼 `ExecutionConfidenceEvaluator`와 confidence domain behavior가 담당한다.
- 기존 `createEvaluateExecutionConfidenceUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `evaluate-execution-confidence-use-case.test.ts`를 보강해 injected report assembler가 execution confidence evaluation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-execution-confidence-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `evaluate-execution-confidence-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 759 tests passed
- governance fitness: passed

### Runtime Governance: handoff evidence gate report assembler injection

진행 내용:

- `HandoffEvidenceGateReportAssembly` 역할 인터페이스를 추가했다.
- `DefaultHandoffEvidenceGateReportAssembler` 구현체를 추가해 `HandoffEvidenceGateOutcome`을 public `HandoffEvidenceGateReport`로 투영하는 책임을 분리했다.
- `HandoffEvidenceGateEvaluationRunner`는 evaluator outcome 생성 orchestration을 유지하되, report projection은 injected assembler에 위임하도록 변경했다.
- handoff evidence coverage, reload request, recommended action 판단은 기존처럼 `HandoffEvidenceGateEvaluator`와 handoff domain behavior가 담당한다.
- 기존 `createEvaluateHandoffEvidenceGateUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `evaluate-handoff-evidence-gate-use-case.test.ts`를 보강해 injected report assembler가 handoff evidence gate evaluation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-handoff-evidence-gate-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `evaluate-handoff-evidence-gate-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 760 tests passed
- governance fitness: passed

### Runtime Governance: dynamic workflow consensus merge assembler injection

진행 내용:

- `DynamicWorkflowConsensusMergeAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowConsensusMergeAssembler` 구현체를 추가해 merge input을 `ConsensusMerge` domain object로 조립하는 책임을 분리했다.
- `DynamicWorkflowConsensusMergeDecisionAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowConsensusMergeDecisionAssembler` 구현체를 추가해 `ConsensusMergeOutcome`을 public `DynamicWorkflowConsensusMergeDecision`으로 투영하는 책임을 분리했다.
- `DynamicWorkflowConsensusMergeRunner`는 merge object assembly, outcome evaluation, decision assembly를 조율하도록 변경했다.
- consensus absence/stop/request_context/approval 판단과 final answer composition은 기존처럼 `ConsensusMerge` confidence domain behavior가 담당한다.
- 기존 `createMergeDynamicWorkflowConsensusUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `merge-dynamic-workflow-consensus-use-case.test.ts`를 보강해 injected merge/decision assembler가 consensus merge 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- merge-dynamic-workflow-consensus-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `merge-dynamic-workflow-consensus-use-case.test.ts`: 1 file / 2 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 761 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow plan generation material assembler injection

진행 내용:

- `WorkflowPlanGenerationRequestMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowPlanGenerationRequestMaterialAssembler` 구현체를 추가해 `GenerateWorkflowPlanInput`을 `WorkflowPlanGenerationRequestMaterial`로 조립하는 책임을 분리했다.
- `WorkflowPlanGenerationRunnerDependencies`를 추가해 request material assembler와 retry schedule을 주입할 수 있게 했다.
- `WorkflowPlanGenerationRunner`는 request material assembly, retry schedule orchestration, AI structured generation, generated plan projection을 조율하도록 변경했다.
- prompt snapshot 생성, structured generation input projection, generated workflow plan projection은 기존 `WorkflowPlanGenerationRequestMaterial`, `WorkflowPlannerPrompt`, `WorkflowPlanGenerationResult` domain behavior가 담당한다.
- 기존 `createGenerateWorkflowPlanUseCase(aiClient)` 기본 사용 방식과 public output shape은 유지했다.
- `generate-workflow-plan-use-case.test.ts`를 추가해 workflow plan generation, injected request material assembler, configured retry exhaustion 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 2 files / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 764 tests passed
- governance fitness: passed

### Runtime Execution: workflow execution request material assembler injection

진행 내용:

- `WorkflowExecutionRequestMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultWorkflowExecutionRequestMaterialAssembler` 구현체를 추가해 `ExecuteWorkflowInput`을 `WorkflowExecutionRequestMaterial`로 조립하는 책임을 분리했다.
- `WorkflowExecutionRunner`는 stream/run engine delegation을 유지하되, entry input과 execution context projection은 injected request material assembler에 위임하도록 변경했다.
- execution context projection은 기존처럼 `WorkflowExecutionRequestMaterial` application collaboration object가 담당한다.
- 기존 `createExecuteWorkflowUseCase(engine)` 기본 사용 방식과 public output shape은 유지했다.
- `execute-workflow-use-case.test.ts`를 보강해 injected request material assembler가 stream/run 흐름 모두에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- execute-workflow-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `execute-workflow-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 765 tests passed
- governance fitness: passed

### Runtime Improvement: applied improvement outcome assembler injection

진행 내용:

- `AppliedImprovementOutcomeAssembly` 역할 인터페이스를 추가했다.
- `DefaultAppliedImprovementOutcomeAssembler` 구현체를 추가해 applied improvement id를 public `ApplyImprovementOutcome`으로 투영하는 책임을 분리했다.
- `AppliedImprovementApplicationRunner`는 proposal selection, quality profile transition, target resolution, application materialization, writer orchestration을 유지하되, public outcome projection은 injected assembler에 위임하도록 변경했다.
- improvement acceptance, applied id 생성, target application materialization은 기존처럼 `QualityProfile`, `AppliedImprovementPlan`, `AppliedImprovementApplicationMaterial` quality domain behavior가 담당한다.
- 기존 `createApplyImprovementUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `improvement-application-runners.test.ts`를 보강해 injected outcome assembler가 applied improvement 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 766 tests passed
- governance fitness: passed

### Runtime Governance: negotiation session material assembler injection

진행 내용:

- `RuntimeNegotiationSessionMaterialAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeNegotiationSessionMaterialAssembler` 구현체를 추가해 negotiation request와 policy를 `RuntimeNegotiationSessionMaterial`로 조립하는 책임을 분리했다.
- `RuntimeNegotiationSessionRunner`는 policy 기반 opener 역할을 유지하되, session material assembly는 injected assembler에 위임하도록 변경했다.
- negotiation opening plan 생성, stance/owner/action 판단, consensus 포함 session projection은 기존처럼 `RuntimeNegotiationSessionOpening`과 `RuntimeNegotiationSessionMaterial` runtime-session domain/application collaboration behavior가 담당한다.
- 기존 `createRunNegotiationSessionUseCase({ policy })`와 `createRunNegotiationSessionUseCase({ opener })` 사용 방식과 public output shape은 유지했다.
- `runtime-negotiation.test.ts`를 보강해 injected material assembler가 policy 기반 negotiation session opening 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `runtime-negotiation.test.ts`: 1 file / 16 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 767 tests passed
- governance fitness: passed

### Runtime Preparation: result assembler factory injection

진행 내용:

- `createPrepareRuntimeExecutionUseCase()`에 optional `resultAssembler` dependency를 추가했다.
- `RuntimeExecutionPreparationRunner`가 이미 지원하던 final preparation assembly 주입점을 public use-case factory에서도 사용할 수 있도록 연결했다.
- 기본 호출 방식은 기존처럼 `DefaultRuntimeExecutionPreparationResultAssembler`와 trace projector를 사용하도록 유지했다.
- runtime preparation pipeline의 assembly, guardrail, manifest, inspection, confidence, dynamic workflow, lifecycle preparation 순서는 변경하지 않았다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 use-case factory 경유 injected result assembler가 final runtime preparation projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 17 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 768 tests passed
- governance fitness: passed

### Runtime Preparation: dynamic workflow preparation result assembler injection

진행 내용:

- `RuntimeDynamicWorkflowPreparationResultAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeDynamicWorkflowPreparationResultAssembler` 구현체를 추가해 capability cards, optional dynamic workflow plan, optional materialized workflow를 `RuntimeDynamicWorkflowPreparation`으로 투영하는 책임을 분리했다.
- `DefaultRuntimeDynamicWorkflowPreparer`는 review escalation 판단과 planner/materializer orchestration을 유지하되, no-review/result projection은 injected result assembler에 위임하도록 변경했다.
- review 필요 여부 판단은 기존처럼 `RuntimeDynamicWorkflowReviewEscalation` policy가 담당한다.
- dynamic workflow plan/materialization input 조립은 기존 `RuntimeDynamicWorkflowRequestAssembly` 경로를 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected dynamic workflow preparation result assembler가 final dynamic workflow preparation projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 769 tests passed
- governance fitness: passed

### Runtime Preparation: confidence preparation result assembler injection

진행 내용:

- `RuntimeConfidencePreparationResultAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeConfidencePreparationResultAssembler` 구현체를 추가해 low confidence action, verification signals, primary agent candidate, runtime task profile, confidence report를 `RuntimeConfidencePreparation`으로 투영하는 책임을 분리했다.
- `DefaultRuntimeConfidencePreparer`는 task profile derivation, runtime manifest projection, confidence evaluation orchestration을 유지하되, final confidence preparation projection은 injected result assembler에 위임하도록 변경했다.
- confidence policy, verification signal extraction, primary agent candidate 계산은 기존 `RuntimeConfidencePreparationRequest` confidence domain behavior가 담당한다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected confidence preparation result assembler가 final confidence preparation projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 19 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 770 tests passed
- governance fitness: passed

### Runtime Preparation: guardrail preparation result assembler injection

진행 내용:

- `RuntimeGuardrailPreparationResultAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeGuardrailPreparationResultAssembler` 구현체를 추가해 `RuntimePolicyHookDispatch`를 `RuntimeGuardrailPreparation`으로 투영하는 책임을 분리했다.
- `DefaultRuntimeGuardrailPreparer`는 hook dispatch input assembly와 policy hook dispatch orchestration을 유지하되, guardrail/hook summary/blocking guardrail projection은 injected result assembler에 위임하도록 변경했다.
- blocking guardrail 판단은 기존처럼 `GateGuardrailMaterial.firstBlockingSource` decision-gate domain behavior가 담당한다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected guardrail preparation result assembler가 final guardrail preparation projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 20 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 771 tests passed
- governance fitness: passed

### Runtime Preparation: context assembly preparation result assembler injection

진행 내용:

- `RuntimeContextAssemblyPreparationResultAssembly` 역할 인터페이스를 추가했다.
- `DefaultRuntimeContextAssemblyPreparationResultAssembler` 구현체를 추가해 budget report, assembly plan, projected assembly, optional handoff package를 `RuntimeAssemblyPreparation`으로 투영하는 책임을 분리했다.
- `DefaultRuntimeContextAssemblyPreparer`는 budget reporting, context assembly plan building, manifest projection, handoff package materialization orchestration을 유지하되, final context assembly preparation projection은 injected result assembler에 위임하도록 변경했다.
- context budget 계산은 기존처럼 `RuntimeContextBudgetMaterial` context-package domain behavior가 담당한다.
- context assembly input 조립은 기존 `RuntimeContextAssemblyInputAssembly` 경로를 유지했다.
- 기존 `DefaultRuntimeContextAssemblyPreparer` 생성자 사용 방식은 optional dependency 추가 방식으로 유지했다.
- `prepare-runtime-execution-materials.test.ts`를 보강해 injected context assembly preparation result assembler가 final assembly preparation projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-runtime-execution-materials.test.ts`: 1 file / 21 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 772 tests passed
- governance fitness: passed

### Runtime Collaboration: dynamic workflow execution preparation assembler injection

진행 내용:

- `DynamicWorkflowExecutionPreparationAssembly` 역할 인터페이스를 추가했다.
- `DefaultDynamicWorkflowExecutionPreparationAssembler` 구현체를 추가해 `DynamicWorkflowPreparedExecution`을 public `DynamicWorkflowExecutionPreparation`으로 투영하는 책임을 분리했다.
- `DynamicWorkflowExecutionPreparationRunner`는 preparation input assembly와 `DynamicWorkflowExecutionPreparationPlan` domain collaboration 호출을 유지하되, final prepared execution projection은 injected assembler에 위임하도록 변경했다.
- dynamic workflow execution readiness, companion run plan construction, handoff materialization은 기존처럼 `DynamicWorkflowExecutionPreparationPlan`과 `DynamicWorkflowPreparedExecution` workflow-declaration domain behavior가 담당한다.
- 기존 `createPrepareDynamicWorkflowExecutionUseCase()` 기본 사용 방식은 유지하고, optional `preparationAssembler` dependency만 추가했다.
- `prepare-dynamic-workflow-execution-use-case.test.ts`를 보강해 injected preparation assembler가 prepared execution projection에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-dynamic-workflow-execution-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `prepare-dynamic-workflow-execution-use-case.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 773 tests passed
- governance fitness: passed

### Agent Definition: base definition requirement collaborator

진행 내용:

- `AgentConfigurationBaseDefinitionRequirement` 역할 인터페이스를 추가했다.
- `SourceAgentConfigurationBaseDefinitionRequirement` 구현체를 추가해 base agent definition 존재 요구사항과 실패 메시지를 source 조회 흐름에서 분리했다.
- `AgentConfigurationSyncRunner`는 inheritance plan assembly, personal definition writer, sync outcome projection을 유지하되, base definition 요구사항 판단은 injected requirement collaborator에 위임하도록 변경했다.
- inheritance 대상 personal definition 조회와 instruction inheritance transition은 기존처럼 `DefinitionInstructionInheritancePlan` agent-definition domain behavior가 담당한다.
- 기존 `createSyncAgentConfigurationUseCase()` 기본 사용 방식과 public output shape은 유지했다.
- `sync-agent-configuration-use-case.test.ts`를 보강해 injected base definition requirement가 sync 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- sync-agent-configuration-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `sync-agent-configuration-use-case.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Runtime Improvement: rollback collaborator lifecycle cleanup

진행 내용:

- `ImprovementRollbackApplicationRunner`가 rollback 실행 메서드 내부에서 selection/outcome assembler 기본값을 매번 결정하던 흐름을 constructor 초기화로 옮겼다.
- rollback selection, restoration writer, outcome projection 역할은 기존 collaborator 계약을 유지한다.
- public use-case factory, public output shape, rollback restoration behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Runtime Improvement: applied improvement collaborator lifecycle cleanup

진행 내용:

- `AppliedImprovementApplicationRunner`가 apply 실행 메서드 내부에서 target resolver와 outcome assembler 기본값을 결정하던 흐름을 constructor 초기화로 옮겼다.
- proposal selection, profile acceptance, applied improvement plan creation, target resolution, application materialization, dashboard recording, writer orchestration은 기존 순서를 유지했다.
- public use-case factory, public output shape, improvement application behavior는 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Workflow Declaration: declaration and adjustment collaborator lifecycle cleanup

진행 내용:

- `WorkflowDeclarationRunner`가 declaration/outcome assembler 기본값을 실행 메서드에서 고르지 않고 constructor 초기화에서 고정하도록 변경했다.
- `WorkflowSpecAdjustmentRunner`가 spec adjustment/outcome assembler 기본값을 constructor 초기화에서 고정하도록 변경했다.
- `WorkflowPolicyAdjustmentRunner`가 policy adjustment/outcome assembler 기본값을 constructor 초기화에서 고정하도록 변경했다.
- workflow declaration 생성, spec adjustment, policy adjustment domain transition은 기존 `flowDeclared`, `flowSpecAdjusted`, `flowPolicyAdjusted` behavior를 유지한다.
- public use-case factory와 public output shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `workflow-declaration-runners.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Runtime Improvement: auto-apply collaborator lifecycle cleanup

진행 내용:

- `AutoApplyImprovementRunner`가 auto-apply 실행 메서드 내부에서 selection/outcome assembler 기본값을 고르던 흐름을 constructor 초기화로 옮겼다.
- auto-apply selection, proposal id application, outcome projection collaborator 계약은 유지했다.
- auto-apply policy와 recent improvement filtering은 기존 `AutoApplyImprovementSelection` quality domain behavior가 담당한다.
- public use-case factory와 public output shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow plan generation collaborator lifecycle cleanup

진행 내용:

- `WorkflowPlanGenerationRunner`가 workflow plan generation 실행 메서드 내부에서 request material assembler와 retry schedule 기본값을 고르던 흐름을 constructor 초기화로 옮겼다.
- structured generation request material assembly, retry schedule iteration, generated plan projection behavior는 유지했다.
- workflow planner prompt와 generated workflow plan snapshot은 기존 workflow-declaration domain behavior를 유지한다.
- public use-case factory와 public output/error shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 2 files / 6 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Agent Definition: definition registration collaborator lifecycle cleanup

진행 내용:

- `AgentDefinitionRegistration`이 register 실행 메서드 내부에서 agent/outcome assembler 기본값을 고르던 흐름을 constructor 초기화로 옮겼다.
- agent definition construction은 기존 `agentDefined` agent-definition domain constructor를 유지한다.
- public use-case factory와 public output shape은 변경하지 않았다.

검증:

- `npm --prefix features/agent-runtime test -- define-agent-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `define-agent-use-case.test.ts`: 1 file / 3 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Governance: per-run collaborator factory helper 금지

진행 내용:

- root governance fitness에 `assertNoAgentRuntimePerRunCollaboratorFactories` 규칙을 추가했다.
- `features/agent-runtime/application/use-cases/**/*-use-case.ts` 안에서 `*ForRun(...)` helper가 다시 도입되면 실패하도록 했다.
- 이 규칙은 collaborator 기본값을 실행 중에 재선택하지 않고 construction/composition 단계에서 고정하도록 강제한다.
- 모듈 로컬 fitness가 아니라 root `fitness/governance/governance-fitness.mjs`에 추가해 프로젝트 전체 governance 흐름에 맞췄다.

검증:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `typecheck`: passed
- agent-runtime full test: 80 files / 774 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow plan retry delay collaborator

진행 내용:

- `WorkflowPlanGenerationAttemptDelay` 역할 인터페이스를 추가했다.
- `TimerWorkflowPlanGenerationAttemptDelay` 구현체를 추가해 retry attempt delay를 application runner 내부 `setTimeout` 직접 호출에서 분리했다.
- `WorkflowPlanGenerationRunner`는 retry schedule iteration과 model structured generation orchestration을 유지하되, attempt waiting은 injected collaborator에 위임하도록 변경했다.
- public use-case factory, retry schedule behavior, generated workflow plan output/error shape은 변경하지 않았다.
- `generate-workflow-plan-use-case.test.ts`를 보강해 injected attempt delay collaborator가 retry 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 2 files / 7 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 775 tests passed
- governance fitness: passed

### Runtime Improvement: applied proposal requirement collaborator

진행 내용:

- `AppliedImprovementProposalRequirement` 역할 인터페이스를 추가했다.
- `IndexedAppliedImprovementProposalRequirement` 구현체를 추가해 applied improvement proposal 존재 요구사항과 selection 보장을 runner에서 분리했다.
- `AppliedImprovementApplicationRunner`는 profile collection loading과 apply orchestration을 유지하되, proposal selection 보장은 injected requirement collaborator에 위임하도록 변경했다.
- proposal search/selection은 기존 `QualityProfileProposalIndex`와 `QualityProfileProposalSelection` quality domain behavior를 유지한다.
- public use-case factory, public output shape, proposal not found error shape은 유지했다.
- `improvement-application-runners.test.ts`를 보강해 injected proposal requirement가 apply 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 80 files / 776 tests passed
- governance fitness: passed

### Test Structure: workflow plan generation 중복 테스트 위치 정리

진행 내용:

- `features/agent-runtime/application/use-cases/generate-workflow-plan-use-case.test.ts`에 있던 중복 테스트 파일을 제거했다.
- workflow plan generation 검증은 `features/agent-runtime/test/generate-workflow-plan-use-case.test.ts`에서 유지한다.
- application/use-cases 디렉터리는 application source와 collaborator 구현만 담도록 정리했다.
- public behavior와 테스트 커버리지는 `features/agent-runtime/test` 경로의 use-case 테스트로 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 773 tests passed
- governance fitness: passed

### Governance: feature application use-case test 위치 제한

진행 내용:

- root governance fitness에 `assertNoFeatureApplicationTestFiles` 규칙을 추가했다.
- `features/**/application/use-cases/**/*.test.ts` 파일이 생기면 실패하도록 했다.
- use-case 테스트는 feature root의 `test/` 디렉터리에서 유지하도록 강제한다.
- 기존 application 내부 비-use-case 테스트는 이번 규칙 범위에서 제외해 현재 프로젝트 상태와 충돌하지 않도록 했다.

검증:

- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `typecheck`: passed
- agent-runtime full test: 79 files / 773 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow plan retry timer collaborator 위치 정리

진행 내용:

- `TimerWorkflowPlanGenerationAttemptDelay` 구현체와 `WorkflowPlanGenerationAttemptDelay` 역할을 `application/workflow-plan-generation-attempt-delay.ts`로 분리했다.
- `generate-workflow-plan-use-case.ts`는 retry attempt waiting 역할을 import해 사용하고, 기존 type export 호환성은 유지했다.
- use-case 파일에서 `setTimeout` primitive를 직접 보유하지 않도록 정리했다.
- root governance fitness에 `assertNoAgentRuntimeUseCaseTimerPrimitives` 규칙을 추가해 `features/agent-runtime/application/use-cases/**/*-use-case.ts` 안의 `setTimeout(...)` 재도입을 막았다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 1 file / 4 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 773 tests passed
- governance fitness: passed

### Runtime Improvement: applied improvement event publisher collaborator cleanup

진행 내용:

- `NoopAppliedImprovementEventPublisher`를 추가했다.
- `AppliedImprovementApplicationWriter`가 optional event publisher 존재 여부를 publish 메서드 내부에서 판단하지 않고, constructor에서 실제 publisher 또는 no-op publisher를 고정하도록 변경했다.
- workflow declaration improved event publication behavior와 public writer contract는 유지했다.
- no-op 경로는 기존 event publisher 미주입 테스트 흐름으로 유지되고, event publisher 주입 경로는 기존 이벤트 발행 테스트로 검증된다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts`: 1 file / 8 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 773 tests passed
- governance fitness: passed

### Runtime Collaboration: application clock collaborator

진행 내용:

- `RuntimeClock` 역할 인터페이스와 `SystemRuntimeClock` 구현체를 `application/runtime-clock.ts`에 추가했다.
- `AppliedImprovementApplicationRunner`가 applied improvement plan 생성 시 직접 `new Date()`를 호출하지 않고 injected clock에 위임하도록 변경했다.
- `RuntimeNegotiationSessionRunner`와 `RuntimeNegotiationSessionMaterial`이 negotiation createdAt fallback을 직접 `Date.now()`로 계산하지 않고 injected clock에 위임하도록 변경했다.
- public use-case factory, explicit `createdAt` 우선순위, applied improvement id format, negotiation output shape은 유지했다.
- `improvement-application-runners.test.ts`와 `runtime-negotiation.test.ts`를 보강해 injected clock이 apply/negotiation 흐름에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- improvement-application-runners.test.ts runtime-negotiation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `improvement-application-runners.test.ts` + `runtime-negotiation.test.ts`: 2 files / 26 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 775 tests passed
- governance fitness: passed

### Runtime Collaboration: workflow plan generatedAt clock collaborator

진행 내용:

- `WorkflowPlanGenerationRunner`가 generated workflow plan timestamp를 직접 `new Date()`로 생성하지 않고 injected `RuntimeClock`에 위임하도록 변경했다.
- `WorkflowPlanGenerationRequestMaterial.workflowPlanFrom(...)`은 generatedAt 값을 입력으로 받아 plan projection만 담당하도록 변경했다.
- `buildFallbackPlan(...)`은 optional generatedAt 인자를 받도록 확장하고, 기본값은 `SystemRuntimeClock`을 통해 계산하도록 변경했다.
- public use-case factory, fallback plan 호출 호환성, generated plan output shape은 유지했다.
- `generate-workflow-plan-use-case.test.ts`를 보강해 injected clock이 generatedAt에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `generate-workflow-plan-use-case.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 776 tests passed
- governance fitness: passed

### Runtime Governance: runtime policy hook duration clock collaborator

진행 내용:

- `dispatchRuntimePolicyHooks(...)`가 hook dispatch duration을 직접 `Date.now()`로 계산하지 않고 injected `RuntimeClock`에 위임하도록 변경했다.
- 기존 호출 호환성을 유지하기 위해 clock은 optional option으로 받으며, 기본값은 `SystemRuntimeClock`을 사용한다.
- `BeforeSubagentStartHookDispatcher`, `BeforeToolUseHookDispatcher`, `AfterToolResultHookDispatcher`는 시작 시각과 clock을 함께 받아 summary projection만 수행한다.
- `runtime-policy-hooks.ts`에서 시스템 시간 primitive를 제거했고, application 계층의 시간 primitive는 의도적으로 분리된 `RuntimeClock`과 retry delay collaborator에만 남겼다.
- `chat-runtime-context.test.ts`를 보강해 injected clock으로 hook dispatch duration이 계산되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `chat-runtime-context.test.ts`: 1 file / 55 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 777 tests passed
- governance fitness: passed

### Runtime Collaboration: application time primitive governance

진행 내용:

- `fitness/governance/governance-fitness.mjs`에 `assertAgentRuntimeApplicationTimePrimitivesStayInCollaborators` 규칙을 추가했다.
- `features/agent-runtime/application` 계층에서 `Date.now(...)`, `new Date(...)`, `setTimeout(...)` primitive가 dedicated collaborator 밖으로 새는 경우 fitness가 실패하도록 고정했다.
- 현재 허용 지점은 `application/runtime-clock.ts`와 `application/workflow-plan-generation-attempt-delay.ts` 두 파일이다.
- 이 규칙은 application use-case/helper가 시간 측정, 현재 시각, retry delay를 직접 계산하지 않고 협력 객체에 위임하도록 강제한다.

검증:

- `npm run fitness`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- governance fitness: passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 777 tests passed

### Runtime Quality: heatmap assessment material collaborator lifecycle

진행 내용:

- `QualityHeatmapComputationRunner.compute(...)` 내부에 남아 있던 optional `assessmentMaterialAssembler` 선택을 constructor lifecycle로 이동했다.
- runner는 실행 중 collaborator 존재 여부를 판단하지 않고, 생성 시점에 고정된 `QualityHeatmapAssessmentMaterialAssembly`만 사용한다.
- profile selection, metric selection, signal fetch, dashboard save, heatmap output behavior는 유지했다.
- `compute-quality-heatmap-use-case.test.ts`의 injected assembler 검증과 full agent-runtime test로 기존 동작을 확인했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `compute-quality-heatmap-use-case.test.ts`: 1 file / 5 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 777 tests passed
- governance fitness: passed

### Runtime Improvement: deterministic improvement proposal identity

진행 내용:

- `WorkflowQualityProfile` aggregate가 improvement proposal id를 `Date.now()`로 직접 생성하던 흐름을 제거했다.
- `ImprovementProposalIdentity` value object를 추가해 declaration id, metric id, target identity에서 안정적인 proposal id를 만들도록 변경했다.
- `QualityProfile.proposeImprovements(...)`는 target을 한 번 생성한 뒤, proposal identity와 proposal body에 같은 target material을 사용한다.
- 기존 public `ImprovementProposal` shape, pending proposal 중복 방지, proposal inventory behavior는 유지했다.
- `quality-profile.test.ts`를 보강해 proposal id가 `ImprovementProposalIdentity`를 통해 계산되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- `quality-profile.test.ts`: 1 file / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 777 tests passed
- governance fitness: passed

### Runtime Quality: heatmap assessment timestamp collaborator

진행 내용:

- `HarnessQualityAssessmentInput`에 optional `assessedAt`을 추가하고, assessment outcome이 이 시각으로 heatmap `computedAt`을 계산하도록 변경했다.
- `computeHeatmap(...)`은 optional `computedAt`을 받아 deterministic heatmap timestamp를 만들 수 있게 확장했다.
- `heatmapRefreshed(...)`는 자체적으로 `new Date()`를 만들지 않고 heatmap `computedAt`을 dashboard `lastAssessedAt`으로 사용한다.
- `QualityHeatmapComputationRunner`는 `RuntimeClock`을 constructor lifecycle에서 고정하고, assessment material에 `assessedAt`을 전달한다.
- 기존 public heatmap/dashboard shape, signal aggregation, dashboard save behavior는 유지했다.
- `compute-quality-heatmap-use-case.test.ts`를 보강해 injected clock이 heatmap `computedAt`과 dashboard `lastAssessedAt`에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts harness-quality-assessment.test.ts harness-quality-dashboard.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- quality focused tests: 3 files / 18 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 778 tests passed
- governance fitness: passed

### Runtime Observation: execution trace lifecycle timestamp collaborator

진행 내용:

- `RecordExecutionTrace` inbound port의 public shape은 유지하면서, `ExecutionTraceRecordingWriter`가 `RuntimeClock`을 constructor lifecycle에서 고정하도록 변경했다.
- 기본 `DefaultExecutionTraceInitializationAssembler`는 injected clock으로 trace `startedAt`을 명시적으로 생성한다.
- `ExecutionTraceRecordingWriter.complete(...)`는 완료 시각을 clock에서 계산해 `ExecutionTraceStore.markComplete(runId, completedAt)`로 전달한다.
- `AgentTraceRepository.markComplete(...)` outbound port와 in-memory adapter는 completion timestamp를 받아 aggregate `complete({ completedAt })`에 전달한다.
- `record-runtime-observation-use-cases.test.ts`를 보강해 injected clock이 trace `startedAt`과 `completedAt`에 반영되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- record-runtime-observation-use-cases.test.ts agent-trace.test.ts retrieve-execution-trace-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- trace focused tests: 3 files / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 779 tests passed
- governance fitness: passed

### Runtime Improvement: auto-apply evaluation timestamp collaborator

진행 내용:

- `AutoApplyImprovementRunner`가 `RuntimeClock`을 constructor lifecycle에서 고정하도록 변경했다.
- `AutoApplyImprovementSelectionAssembly` 입력에 `evaluatedAt`을 추가하고, default assembler가 이를 `AutoApplyImprovementSelection.fromOptionalProfile(...)`에 전달하도록 변경했다.
- auto-apply domain selection은 기존처럼 `evaluatedAt` 기반 daily cap/cooling period 판단을 수행하지만, application 경로에서는 평가 시각이 명시적으로 전달된다.
- public `AutoApplyImprovement` inbound shape, apply delegation, outcome shape은 유지했다.
- `auto-apply-improvement-use-case.test.ts`를 보강해 injected clock의 시간이 selection collaborator로 전달되는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-use-case.test.ts auto-apply-improvement-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- auto-apply focused tests: 2 files / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 780 tests passed
- governance fitness: passed

### Runtime Improvement: auto-apply evaluation moment value object

진행 내용:

- `AutoApplyEvaluationMoment` value object를 추가해 auto-apply 정책의 평가 시각을 도메인 개념으로 표현했다.
- `autoApplyEligibility(...)`와 `autoApplyEligible(...)`의 기존 optional `evaluatedAt` 호출 호환성은 유지하면서, 기본 시각 생성은 `AutoApplyEvaluationMoment.now()`로 캡슐화했다.
- `AutoApplyImprovementSelection`은 optional `evaluatedAt` fallback을 직접 `new Date()`로 처리하지 않고 `AutoApplyEvaluationMoment`를 통해 평가 시각을 얻는다.
- `auto-apply-improvement-selection.test.ts`를 보강해 evaluation moment가 입력 Date와 반환 Date를 방어적으로 복사하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- auto-apply-improvement-selection.test.ts auto-apply-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- auto-apply focused tests: 2 files / 11 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 781 tests passed
- governance fitness: passed

### Runtime Quality: quality assessment moment value object

진행 내용:

- `QualityAssessmentMoment` value object를 추가해 quality heatmap/assessment 평가 시각을 도메인 개념으로 표현했다.
- `computeHeatmap(...)`의 optional `computedAt` fallback은 `QualityAssessmentMoment.now()`를 통해 생성된다.
- `HarnessQualityAssessment.assessedAt()`은 explicit `assessedAt`과 fallback 모두 `QualityAssessmentMoment`를 통해 방어적 복사된 `Date`를 사용한다.
- application `QualityHeatmapComputationRunner`가 전달하는 `RuntimeClock` 기반 평가 시각 경로와 기존 domain helper 호출 호환성을 모두 유지했다.
- `harness-quality-assessment.test.ts`를 보강해 assessment moment가 입력 Date와 반환 Date를 방어적으로 복사하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- quality focused tests: 2 files / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 782 tests passed
- governance fitness: passed

### Runtime Observation: agent trace timestamp value object

진행 내용:

- `AgentTraceTimestamp` value object를 추가해 trace aggregate의 시작/완료 timestamp를 도메인 개념으로 표현했다.
- `AgentTrace.start(...)`와 `AgentTrace.complete(...)`의 기존 optional timestamp 호출 호환성은 유지하면서, fallback 시각 생성은 `AgentTraceTimestamp.now()`로 캡슐화했다.
- application `ExecutionTraceRecordingWriter`가 전달하는 `RuntimeClock` 기반 timestamp 경로와 기존 domain compatibility helper 호출을 모두 유지했다.
- `agent-trace.test.ts`를 보강해 trace timestamp value object가 명시 입력과 현재 시각 material을 표현하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-trace.test.ts record-runtime-observation-use-cases.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- trace focused tests: 2 files / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 783 tests passed
- governance fitness: passed

### Runtime Collaboration: dynamic workflow review escalation outcome

진행 내용:

- `DynamicWorkflowReviewEscalationDecision`에 `selectOutcome(...)`을 추가해 review workflow 준비 여부를 raw boolean 분기 대신 domain decision의 reason 기반 협력 선택으로 표현했다.
- `DefaultRuntimeDynamicWorkflowPreparer.prepare(...)`는 `shouldPlanReview()`를 직접 읽지 않고, decision이 선택한 outcome에 따라 capability-only 준비 또는 review workflow planning/materialization 협력을 실행한다.
- review workflow planning 경로와 capability-only 경로를 private 메서드로 분리해 public preparation flow가 `material 생성 -> escalation decision -> outcome 선택`으로 읽히도록 정리했다.
- 기존 `shouldPlanReview()`와 `reason()` public compatibility는 유지해 기존 정책 테스트와 호출 계약을 보존했다.
- `dynamic-workflow-planning-policy.test.ts`를 보강해 decision outcome 선택 계약을 검증했고, `prepare-runtime-execution-materials.test.ts`의 test double은 실제 domain decision을 사용하도록 변경했다.

검증:

- `npm --prefix features/agent-runtime test -- prepare-runtime-execution-materials.test.ts dynamic-workflow-planning-policy.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- dynamic workflow focused tests: 2 files / 43 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 784 tests passed
- governance fitness: passed

### Runtime Material: context sufficiency review path

진행 내용:

- `ContextSufficiencyReviewPlan`에 `selectPath(...)`를 추가해 context sufficiency 검토 경로를 domain plan이 선택하도록 변경했다.
- `ContextSufficiencyReviewRunner.run(...)`은 optional immediate verdict를 직접 검사하지 않고, plan이 선택한 `reviewSkipped` 또는 `reviewerRequired` path를 실행한다.
- 기존 `immediateVerdict()`, `reviewerRequest()`, `reviewedVerdict(...)` public compatibility는 유지하면서, skipped review verdict 생성은 private domain method로 캡슐화했다.
- `evaluate-context-sufficiency-use-case.test.ts`를 보강해 domain review plan이 충분/불충분 상태에 따라 적절한 path를 선택하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- evaluate-context-sufficiency-use-case.test.ts context-package.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- context sufficiency focused tests: 2 files / 27 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 785 tests passed
- governance fitness: passed

### Runtime Quality: heatmap profile scope value object

진행 내용:

- `QualityHeatmapProfileScope` value object를 추가해 quality heatmap 평가 범위를 도메인 개념으로 표현했다.
- `QualityHeatmapProfileSelection.profiles(...)`는 optional input을 직접 분기하지 않고, scope가 선택한 `allProfiles` 또는 `declarationProfiles` path에 따라 repository 조회를 수행한다.
- 저장소 접근과 missing declaration filtering은 application collaborator에 남겨두고, 전체 평가/특정 declaration 평가 여부만 domain scope가 책임지도록 경계를 유지했다.
- `harness-quality-assessment.test.ts`를 보강해 profile scope가 전체 profile 평가와 특정 declaration profile 평가를 선택하는 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- compute-quality-heatmap-use-case.test.ts harness-quality-assessment.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- heatmap scope focused tests: 2 files / 13 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 786 tests passed
- governance fitness: passed

### Runtime Improvement: proposal requirement delegates to proposal index

진행 내용:

- `IndexedAppliedImprovementProposalRequirement`에 남아 있던 `containsProposal()` 직접 분기를 제거했다.
- proposal 존재 요구는 이미 domain `QualityProfileProposalSearch.selection()`이 소유하고 있으므로, application requirement는 `QualityProfileProposalIndex.find(...).selection()`으로 위임한다.
- 기존 missing proposal error message와 `ApplyImprovement` inbound behavior는 유지했다.
- `quality-profile.test.ts`를 보강해 proposal index search가 missing proposal 선택 시 같은 domain error 계약을 제공하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts improvement-application-runners.test.ts quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- improvement focused tests: 3 files / 32 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 787 tests passed
- governance fitness: passed

### Agent Definition: base definition requirement value object

진행 내용:

- `BaseAgentDefinitionRequirement` value object를 추가해 instruction inheritance sync에 필요한 base definition 존재 요구를 domain material로 표현했다.
- `SourceAgentConfigurationBaseDefinitionRequirement`는 repository/source 조회 결과를 domain requirement에 전달하고, 누락 판단과 error 계약은 `BaseAgentDefinitionRequirement.definition()`이 담당한다.
- `sync-agent-configuration-use-case.ts`의 base definition not-found 직접 분기를 제거하면서 기존 fail-fast behavior는 유지했다.
- `agent-definition.test.ts`를 보강해 base definition requirement가 반환 definition을 방어적으로 복사하고, 누락 시 기존 error 계약을 유지하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- sync-agent-configuration-use-case.test.ts agent-definition.test.ts applied-improvement.test.ts improvement-application-runners.test.ts quality-profile.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- requirement focused tests: 5 files / 47 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 787 tests passed
- governance fitness: passed

### Runtime Capability Projection: absent projection manifest

진행 내용:

- `RuntimeToolProjectionManifest.fromOptional(...)`을 추가해 runtime tool projection이 없는 상태를 manifest read material이 표현하도록 변경했다.
- `runtimeToolProjectionInstructions(...)`, `runtimeToolProjectionEnvironment(...)`, `runtimeMcpProjectionFor(...)` helper는 더 이상 projection 존재 여부를 직접 분기하지 않고 optional manifest에 위임한다.
- projection이 없을 때의 기존 public behavior는 유지한다.
  - instructions: `''`
  - environment: `{}`
  - MCP lookup: `undefined`
- `runtime-tool-projection.test.ts`를 보강해 absent projection fallback이 manifest를 통해 동일하게 동작하는지 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- runtime tool projection focused tests: 2 files / 55 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 788 tests passed
- governance fitness: passed

### Runtime Governance: policy hook event dispatch selector

진행 내용:

- `PolicyHookDispatchEvent` value object를 추가해 runtime policy hook event가 어떤 dispatch path를 선택하는지 decision-gate domain material로 표현했다.
- `dispatchRuntimePolicyHooks(...)`는 `input.event === ...` string 비교를 직접 수행하지 않고, `PolicyHookDispatchEvent.selectRuntimeDispatch(...)`에 dispatcher 선택을 위임한다.
- 기존 hook dispatch input/output shape, summary 계산, clock injection, tool guard behavior는 유지했다.
- `decision-gate.test.ts`를 보강해 `before_subagent_start`, `before_tool_use`, `after_tool_result` path 선택과 unsupported runtime event error 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- decision-gate.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- policy hook focused tests: 2 files / 87 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 789 tests passed
- governance fitness: passed

### Runtime Capability: tool result context material selection

진행 내용:

- `ToolRuntimeContextMaterial.select(...)`를 추가해 local tool result context가 비어 있는지 여부와 context text 제공 경로를 tooling domain material이 선택하도록 변경했다.
- `withAgentToolResultContext(...)`는 `hasMaterial()`을 직접 분기하지 않고, material selection 결과에 따라 기존 input을 유지하거나 `WorkflowAIChatTranscript`에 user context를 추가한다.
- domain은 `WorkflowAIChatInput` 또는 transcript 타입을 알지 않고, material text 존재 여부만 표현한다.
- `tool-capability-set.test.ts`를 보강해 empty/material 경로 선택 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- tool capability focused tests: 1 file / 45 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 789 tests passed
- governance fitness: passed

### Governance Fitness: chat-gateway readonly array notation

진행 내용:

- 전역 governance fitness가 `apps/services/chat-gateway/application/ports/outbound/model-settings/team-model-settings.ts`의 `contextEvidence` 타입 표기를 mutable array 패턴으로 감지했다.
- 의미상 readonly였던 `readonly PromptRunContextEvidenceSource[]`를 `ReadonlyArray<PromptRunContextEvidenceSource>`로 바꿔 포트 boundary governance 규칙과 일치시켰다.
- 이 변경은 agent-runtime 기능에는 영향을 주지 않는 전역 fitness 차단 해소용 표기 정리다.

검증:

- `npm run fitness`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`

테스트 결과:

- governance fitness: passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 789 tests passed

### Runtime Governance: tool guard posture selection

진행 내용:

- `ToolGuardDecisionPosture.selectToolUse(...)`를 추가해 tool input guard 결과가 차단 경로인지 허용 경로인지 tooling domain material이 선택하도록 변경했다.
- `blockedToolUseResult(...)`는 `blocksToolUse()`를 직접 검사하지 않고, posture selection 결과에 따라 blocked result를 만들거나 `undefined`를 반환한다.
- 기존 before tool use hook dispatch shape, blocked result behavior, `allowsToolUse()`/`blocksToolUse()` compatibility는 유지했다.
- `tool-capability-set.test.ts`를 보강해 block/allow posture selection 계약을 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- tool-capability-set.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- tool guard focused tests: 2 files / 100 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 789 tests passed
- governance fitness: passed

### Domain Material Presence: required runtime collaborators

진행 내용:

- `AgentDefinitionPresence`, `WorkflowDeclarationPresence`, `WorkflowQualityProfilePresence` value object를 추가해 runtime collaboration에 필요한 핵심 재료의 존재 요구를 각 도메인 material로 표현했다.
- `RequiredAgentDefinition`, `RequiredWorkflowDeclaration`, `RequiredQualityProfile` application helper는 repository 조회만 수행하고, 누락 판단과 기존 error 계약은 domain presence object에 위임한다.
- 반환되는 agent definition, workflow declaration, quality profile은 방어적으로 복사되어 호출자가 presence material의 내부 상태를 변경하지 못하도록 했다.
- application layer의 `if (!agent/declaration/profile)` business precondition 분기를 제거하면서 기존 public behavior는 유지했다.

검증:

- `npm --prefix features/agent-runtime test -- agent-definition.test.ts workflow-spec.test.ts quality-profile.test.ts workflow-declaration-runners.test.ts improvement-application-runners.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- domain material focused tests: 5 files / 47 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 792 tests passed
- governance fitness: passed

### Runtime Observation: optional handoff trace material

진행 내용:

- `RuntimePreparationHandoffTraceMaterial`과 `RuntimePreparationHandoffTraceMaterialEntry`를 추가해 runtime preparation trace에서 handoff package가 있는 경로와 없는 경로를 trace domain material이 선택하도록 변경했다.
- `HandoffTraceSection.record(...)`는 더 이상 `if (!input.handoffPackage) return`으로 package 존재 여부를 직접 판단하지 않고, handoff trace material의 `select(...)` 결과에 따라 absent/present 경로를 수행한다.
- present 경로에서는 domain material entry가 handoff package snapshot과 `RuntimePreparationHandoffTraceSequence`를 함께 제공하므로 application section이 optional input을 다시 non-null로 해석하지 않는다.
- `handoff-package-planning.ts`의 `handoffFlow` guard는 application assembly input을 domain open input으로 변환하기 전의 adapter boundary 판단이므로 이번 slice에서는 domain으로 이동하지 않았다.
- `runtime-preparation-trace.test.ts`와 `runtime-preparation-trace-section.test.ts`를 보강해 absent/present path 선택, trace sequence 제공, package snapshot 방어적 복사, 기존 section behavior를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts runtime-preparation-trace-section.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- handoff trace focused tests: 2 files / 26 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 793 tests passed
- governance fitness: passed

### Execution Configuration: executable model selection paths

진행 내용:

- `ExecutableModelSelection.select(...)`와 `ExecutableModelSelectionPaths`를 추가해 executable model selection 결과의 accepted/rejected 경로를 execution configuration domain material이 선택하도록 변경했다.
- `ExecutableModelResolver`는 더 이상 `snapshot.accepted`를 직접 검사하지 않고, domain selection path를 application public contract인 `ModelSettingsResolution`으로 투영한다.
- domain은 `ModelSettingsResolution`을 알지 않고, accepted/rejected selection snapshot만 제공한다.
- 기존 executable model resolution contract, failure reason/message, connection material, reasoning effort behavior는 유지했다.
- `executable-model-resolution.test.ts`와 `model-settings-resolver.test.ts`를 보강해 accepted/rejected path 선택과 기존 application contract를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- executable-model-resolution.test.ts model-settings-resolver.test.ts agent-execution-selection.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- executable model focused tests: 3 files / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 794 tests passed
- governance fitness: passed

### Workflow Declaration: workflow plan retry delay material

진행 내용:

- `WorkflowPlanGenerationRetryDelay`와 `WorkflowPlanGenerationRetryDelaySelection`을 추가해 workflow plan generation retry attempt가 즉시 진행 경로인지 지연 경로인지를 workflow declaration domain material이 선택하도록 변경했다.
- `TimerWorkflowPlanGenerationAttemptDelay`는 더 이상 `attempt.delayMs <= 0`을 직접 검사하지 않고, retry delay material의 `select(...)` 결과에 따라 즉시 완료하거나 `setTimeout`을 수행한다.
- domain은 실제 timer API를 알지 않고, application adapter는 실제 시간 대기 부수효과만 담당한다.
- 기존 retry schedule normalization, injected attempt delay collaborator, workflow generation retry behavior는 유지했다.
- `mission-workflow-plan.test.ts`와 `generate-workflow-plan-use-case.test.ts`를 보강해 immediate/delayed path 선택과 기존 retry contract를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- mission-workflow-plan.test.ts generate-workflow-plan-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- workflow plan retry focused tests: 2 files / 15 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 795 tests passed
- governance fitness: passed

### Runtime Capability Projection: manifest fallback selection

진행 내용:

- `RuntimeToolProjectionManifest`가 absent projection을 표현하기 위해 sentinel projection snapshot을 내부 상태로 저장하던 구조를 제거했다.
- manifest는 이제 optional projection snapshot을 그대로 보존하고, `select(...)`를 통해 absent/present path를 선택한다.
- `instructions()`, `environment()`, `mcpFor(...)`는 더 이상 `hasNoProjection()`을 직접 호출하지 않고 manifest selection으로 fallback을 계산한다.
- application `RuntimeToolProjection` 타입은 execution surface와 assembly plan contract를 포함하므로 tooling domain으로 무리하게 이동하지 않고 application read material 내부에서 정리했다.
- 기존 absent projection public behavior는 유지했다.
  - instructions: `''`
  - environment: `{}`
  - MCP lookup: `undefined`
  - `toSnapshot()` fallback sentinel: `__runtime_tool_projection_absent__`

검증:

- `npm --prefix features/agent-runtime test -- runtime-tool-projection.test.ts tool-capability-set.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- runtime tool projection focused tests: 2 files / 55 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 795 tests passed
- governance fitness: passed

### Runtime Improvement: accepted proposal application collaboration

진행 내용:

- `AppliedImprovementAcceptance`를 추가해 quality profile aggregate에서 proposal을 accept하고, accepted proposal material로 `AppliedImprovementPlan`을 준비하는 흐름을 quality domain 협력으로 묶었다.
- `AppliedImprovementApplicationRunner.applyProposal(...)`는 더 이상 `QualityProfile.rehydrate(...)`, `acceptImprovement(...)`, `acceptedImprovement(...)`, `AppliedImprovementPlan.fromAccepted(...)`를 절차적으로 나열하지 않는다.
- application runner는 `AppliedImprovementAcceptance.accept(...)`가 제공하는 plan과 updated profile을 이용해 target resolution, application material, dashboard recording, persistence 협력만 이어간다.
- `AppliedImprovementPlan.copy()`, `appliedAtSnapshot()`, `isAutoApplied()`를 추가해 plan state를 직접 노출하지 않고 domain object를 방어적으로 전달할 수 있게 했다.
- 기존 improvement apply behavior, injected clock, injected target resolver, injected writer/outcome assembler contract는 유지했다.
- `applied-improvement.test.ts`와 runner/use-case focused tests를 보강해 acceptance 협력과 기존 application behavior를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- applied-improvement.test.ts improvement-application-runners.test.ts auto-apply-improvement-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- applied improvement focused tests: 3 files / 22 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 796 tests passed
- governance fitness: passed

### Runtime Quality: heatmap profile candidate material

진행 내용:

- `QualityHeatmapProfileCandidate`를 추가해 requested declaration profile 조회 결과가 존재하는 경로와 없는 경로를 quality domain material이 선택하도록 변경했다.
- `QualityHeatmapProfileSelection`은 더 이상 `profile ? [profile] : []`로 optional repository 결과를 직접 해석하지 않고, domain candidate material의 `profiles()` 결과를 사용한다.
- candidate material은 profile snapshot을 방어적으로 복사해 heatmap 평가 대상 profile이 repository source 또는 호출자 mutation에 영향을 받지 않도록 했다.
- 기존 heatmap computation contract, declaration scope filtering behavior, dashboard save behavior는 유지했다.
- `harness-quality-assessment.test.ts`와 `compute-quality-heatmap-use-case.test.ts`를 보강해 candidate absent/present path와 기존 use-case behavior를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- harness-quality-assessment.test.ts compute-quality-heatmap-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- quality heatmap focused tests: 2 files / 14 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 797 tests passed
- governance fitness: passed

### Workflow Declaration: declaration draft material

진행 내용:

- `WorkflowDeclarationDraft`를 추가해 partial workflow spec/policy를 default workflow declaration으로 승격하는 책임을 workflow declaration domain material로 옮겼다.
- `DefaultWorkflowDeclarationAssembler`는 더 이상 `spec ? ... : ...`, `policy ? ... : ...`로 기본값 병합을 직접 수행하지 않고, draft material의 `declaration()` 결과를 사용한다.
- draft material은 handoff/spec/policy 입력을 방어적으로 복사하고, 기존 `flowDeclared(...)` artifact refresh behavior를 그대로 사용한다.
- 기존 declare workflow inbound input/output, agent existence requirement, repository save behavior는 유지했다.
- `workflow-declaration-runners.test.ts`를 보강해 partial input promotion과 기존 runner behavior를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- workflow-declaration-runners.test.ts workflow-spec.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- workflow declaration focused tests: 2 files / 12 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 798 tests passed
- governance fitness: passed

### Runtime Material: optional inspection risk material

진행 내용:

- `RuntimeContextRiskMaterialCandidate`를 추가해 runtime task profile derivation에 inspection risk material을 제공할지 여부를 context-package domain material이 선택하도록 변경했다.
- `DefaultRuntimeTaskProfileDerivationInputAssembler`는 더 이상 optional inspection을 직접 검사해 `RuntimeContextInspectionOutcome.from(...).riskMaterial()`을 호출하지 않고, candidate material의 `material()` 결과를 사용한다.
- candidate material은 inspection report를 방어적으로 복사해 source report mutation이 task profile risk material에 영향을 주지 않도록 했다.
- 기존 runtime task profile derivation input shape, inspection risk material shape, preparation behavior는 유지했다.
- `context-package.test.ts`를 보강해 inspection absent/present material selection과 방어적 복사를 검증했다.

검증:

- `npm --prefix features/agent-runtime test -- context-package.test.ts runtime-task-profile.test.ts prepare-runtime-execution-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- context material focused tests: 2 files / 44 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 799 tests passed
- governance fitness: passed after the chat-gateway port boundary import fix below

### Governance Fitness: chat-gateway approval requester port boundary

진행 내용:

- 전역 governance fitness가 `apps/services/chat-gateway/application/ports/outbound/approval/workspace-approval-resolution-requester.ts`에서 outbound port가 inbound port request type을 import하는 경계 위반을 감지했다.
- outbound port에 `WorkspaceApprovalResolutionRequest`를 별도로 정의하고, composition provider가 해당 outbound request type을 사용하도록 변경했다.
- inbound command request와 outbound requester request는 구조적으로 동일하므로 runtime behavior와 CQRS command dispatch shape은 유지된다.
- 이 변경은 agent-runtime 기능에는 영향을 주지 않는 전역 fitness 차단 해소용 경계 정리다.

검증:

- `npm run fitness`
- `npm --prefix apps/services/chat-gateway run typecheck`

테스트 결과:

- governance fitness: passed
- chat-gateway typecheck: passed

### Handoff Governance: reload request materializer naming

진행 내용:

- `HandoffReloadRequestFactory`가 aggregate root factory가 아니라 handoff reload request material을 만드는 객체였기 때문에 DDD factory governance와 이름이 충돌했다.
- `HandoffReloadRequestFactory`를 `HandoffReloadRequestMaterializer`로, `HandoffReloadRequestCreation`을 `HandoffReloadRequestMaterialization`으로 변경했다.
- `HandoffEvidenceGateEvaluator`는 reload request materializer 계약에 의존하고, drafts를 reload request material로 변환하는 기존 behavior는 유지한다.
- composition과 focused tests의 collaborator 조립도 새 이름으로 갱신했다.
- 새 bounded context나 public use-case input/output 변경 없이 factory naming governance만 정리했다.

검증:

- `npm --prefix features/agent-runtime test -- handoff-evidence-gate.test.ts evaluate-handoff-evidence-gate-use-case.test.ts`
- `npm --prefix features/agent-runtime run typecheck`
- `npm --prefix features/agent-runtime test`
- `npm run fitness`

테스트 결과:

- handoff evidence focused tests: 2 files / 10 tests passed
- `typecheck`: passed
- agent-runtime full test: 79 files / 799 tests passed
- governance fitness: passed

### 남은 application 분기 판단

- `run-negotiation-session-use-case.ts`의 `input.opener` 선택 분기는 business judgment가 아니라 생성 시점 DI 선택이다.
- 해당 분기를 domain으로 이동하면 runtime negotiation domain이 application 조립 방식을 알게 되므로, 현재 리팩토링 범위에서는 유지한다.
- 이후 composition 레이어가 negotiation opener를 명시적으로 조립하는 구조로 정리될 때 이 분기는 factory/composition 계약으로 자연스럽게 제거할 수 있다.
- `handoff-package-planning.ts`의 `handoffFlow` 선택 분기는 application request/assembly input을 domain `HandoffPackagePlanOpenInput`으로 만들기 전의 조립 경계다.
- domain이 `BuildHandoffContextPackagePlanInput` 또는 chat runtime assembly input을 알면 안 되므로, 현재 구조에서는 `HandoffPlanningSession.fromOptionalFlow(...)`에 넘길 open input을 만들 수 있는지 판단하는 assembler 책임으로 유지한다.

## 완료 감사

2026-07-02 현재 기준으로 이 운영 계획의 completion criteria를 다음 증거로 확인했다.

### application business judgment

검색:

```sh
rg -n "acceptedProposal|hasNoProjection|\\.accepted|\\.status\\s*===|\\.kind\\s*===|\\.type\\s*===|if \\(|else|switch \\(" features/agent-runtime/application -g '*.ts'
```

결과:

- `run-negotiation-session-use-case.ts`의 `input.opener` 선택 분기
- `handoff-package-planning.ts`의 `handoffFlow` 조립 가능성 분기
- `workflow-execution-engine.ts`의 주석 예시

판단:

- 위 두 runtime code branch는 domain business judgment가 아니라 application composition/assembler boundary다.
- domain으로 옮기면 domain이 application 조립 방식 또는 chat runtime assembly input을 알아야 하므로 현재 계획의 forbidden dependency에 어긋난다.

### factory governance

검색:

```sh
rg -n "new .*Factory|new .*Service|class .*Factory|interface .*Factory|function create.*Factory|return new .*Factory" features/agent-runtime/domain features/agent-runtime/application -g '*.ts'
```

결과:

- `RuntimePreparationFactory`
- `GateFactory`
- `ConfigurationFactory`
- `CollaborationFactory`
- outbound port `AgentRuntimeDriverFactory`

판단:

- domain factory는 모두 aggregate root `create`/`rehydrate`만 제공한다.
- `HandoffReloadRequestFactory`는 aggregate root factory가 아니어서 `HandoffReloadRequestMaterializer`로 정리했다.
- outbound `AgentRuntimeDriverFactory`는 provider driver adapter contract이며 domain factory governance 대상이 아니다.

### forbidden dependency

검색:

```sh
rg -n "from ['\"].*(application|adapters|ports|chat-gateway|conversation|@nestjs|socket|websocket|fs|node:fs|child_process|node:child_process|openai|strands).*['\"]" features/agent-runtime/domain -g '*.ts'
rg -n "from ['\"].*(conversation|chat-gateway).*['\"]" features/agent-runtime -g '*.ts'
```

결과:

- domain에서 provider/framework/storage/websocket/chat-gateway/conversation dependency가 발견되지 않았다.
- agent-runtime에서 conversation/chat-gateway 내부 모델 import가 발견되지 않았다.

### 검증 명령

최종 검증:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

결과:

- `typecheck`: passed
- agent-runtime full test: 79 files / 799 tests passed
- governance fitness: passed

## 완료 기준

이 계획은 다음 상태가 되면 완료된다.

- application use-case가 business judgment를 직접 계산하지 않고 domain collaboration에 위임한다.
- aggregate root가 lifecycle transition과 invariant를 소유한다.
- entity 협력은 aggregate root 내부에서만 조율된다.
- reusable read decision은 domain-named VO로 표현된다.
- policy와 domain service가 판단과 cross-aggregate coordination을 담당한다.
- factory는 aggregate root 생성/rehydrate만 담당한다.
- provider/framework/storage/websocket details가 domain에 없다.
- public inbound/read-model/composition 계약이 유지된다.
- 테스트와 governance가 동일한 리팩토링 품질을 반복적으로 확인할 수 있다.
