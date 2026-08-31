# Agent Runtime Domain Collaboration Refactor Skill Plan

## 목적

이 문서는 `artifacts/agents/refactor/skill/domain-collaboration-refactor/` 스킬을 기준으로
`features/agent-runtime` 모듈을 리팩토링하기 위한 작업 계획이다.

목표는 새 기능을 추가하는 것이 아니라 현재 제공 중인 런타임 준비, 컨텍스트 엔지니어링, 핸드오프, 도구/스킬/MCP, 동적 워크플로, 신뢰 판단, 관찰, 품질, 개선 기능을 유지하면서 application 계층에 흩어진 절차적 판단을 재사용 가능한 도메인 협력으로 옮기는 것이다.

이 계획은 다음 문서를 실행 기준으로 삼는다.

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-object-relationship-map.svg](./agent-runtime-domain-object-relationship-map.svg)
- [domain-collaboration-refactor skill](../../artifacts/agents/refactor/skill/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

## 문서 지위

이 문서는 `agent-runtime` 리팩토링을 시작하거나 이어갈 때 우선 확인하는 skill 적용 계획이다.
기존 `resources/plan/agent-runtime/` 안에는 이전 논의 과정에서 작성된 세부 계획이 여러 개 있지만,
실제 코드를 변경할 때에는 이 문서를 다음 용도로 사용한다.

- `domain-collaboration-refactor` 스킬의 절차를 `agent-runtime`에 적용하는 기준점
- 현재 기능을 유지한 채 작은 slice를 고르는 실행 기준
- 설계 변경이 필요한 순간 구현을 멈추기 위한 중단 기준
- 리팩토링 완료 여부를 판단하는 검증 기준

이 문서는 구현 로그가 아니다.
완료된 slice의 상세 이력은 별도 운영 문서에 기록할 수 있지만,
작업 착수 전 판단 기준은 이 문서를 따른다.

## 리팩토링 원칙

### 모듈 경계

`agent-runtime`은 AI 에이전트 실행을 위한 런타임 도메인이다.

소유하는 책임:

- agent definition과 runtime-facing agent capability
- runtime execution preparation
- context package와 context sufficiency
- handoff package와 continuation readiness
- skill, MCP, hook, sandbox, tool capability projection
- dynamic workflow와 companion/sub-agent preparation
- confidence, consensus, decision gate
- runtime trace와 observation
- quality, harness, improvement loop

소유하지 않는 책임:

- conversation intent 분류
- websocket/socket publication
- workspace approval UI 발행
- chat service orchestration
- `conversation` 모듈 내부 도메인/애플리케이션 구현
- OpenAI Agents SDK, Strands SDK, CLI 구현 세부사항을 domain에서 직접 아는 것

외부 feature 조합은 `chat-gateway`가 담당하고, `agent-runtime`은 공개 inbound port와 read model, composition entry를 통해서만 사용되어야 한다.

### 공개 계약 보존

리팩토링은 아래 공개 표면을 깨지 않는다.

- `features/agent-runtime/inbound.ts`
- `features/agent-runtime/read-model.ts`
- `features/agent-runtime/composition/index.ts`
- `features/agent-runtime/application/ports/inbound/**`
- package export subpath:
  - `@collab/feature-agent-runtime`
  - `@collab/feature-agent-runtime/inbound`
  - `@collab/feature-agent-runtime/read-model`
  - `@collab/feature-agent-runtime/composition`

공개 inbound contract, read model, bounded context ownership을 바꾸어야 하는 경우에는 코드 변경을 중단하고 별도 모델 변경 제안을 먼저 작성한다.

## 현재 구조에서 해결해야 할 문제

### 1. Application 계층의 절차적 판단

`application/**`에는 runtime preparation, dynamic workflow planning, context load planning, tool projection, quality/improvement 처리에서 조건 판단과 결과 조립이 섞여 있다.

리팩토링 방향:

- application use-case는 repository/port에서 입력을 가져오고, domain collaboration에 위임하고, 결과를 저장/반환하는 흐름만 가진다.
- 반복되는 조건 판단은 policy, domain service, aggregate root read value object로 이동한다.
- 재사용되는 boolean 판단은 raw boolean 대신 도메인 이름을 가진 value object 또는 decision object로 표현한다.

### 2. Helper class와 domain object 경계 불명확

현재 일부 class는 application helper인지, domain service인지, projector인지, policy인지 경계가 흐릿하다.

리팩토링 방향:

- 판단을 수행하면 policy 또는 domain service 후보로 분류한다.
- 상태 전이를 수행하면 aggregate root 또는 entity 후보로 분류한다.
- projection/read model 변환만 수행하면 application projector로 유지한다.
- SDK/CLI/filesystem/MCP 구현 세부사항을 알면 adapter 또는 application boundary 뒤에 둔다.

### 3. Aggregate root 협력의 표현 부족

도메인 디렉터리는 이미 풍부해졌지만 일부 협력은 아직 root aggregate의 메시지로 읽히지 않고, use-case가 여러 object를 절차적으로 나열하는 형태로 남아 있다.

리팩토링 방향:

- root aggregate는 협력의 entry point가 된다.
- entity는 root를 통해서만 변경된다.
- root의 public mutating method는 `void`를 반환하고 불변식을 직접 보호한다.
- root의 public read method는 domain-named value object, snapshot, ref, decision object를 반환한다.
- cross-aggregate 관계는 ref, snapshot, value object, domain event로 표현한다.

## 재사용 협력 경계

`agent-runtime-responsibility-boundary.md`에서 파악한 12개 협력 도메인을 기준으로 진행한다.

| 협력 도메인             | 현재 관련 영역                                | 리팩토링 초점                                            |
| ----------------------- | --------------------------------------------- | -------------------------------------------------------- |
| Plan                    | runtime-facing work, route requirement        | 외부 요청을 runtime work language로 정규화               |
| Agent Capability        | agent definition, capability coverage         | 등록/동적/team/personal agent capability 비교            |
| Runtime Context         | context package, inspection, budget           | context load/sufficiency/recovery 판단을 domain으로 이동 |
| Handoff                 | continuation, reload, evidence gate           | handoff readiness와 revision/reload 판단 캡슐화          |
| Execution Configuration | tool/skill/MCP/hook/sandbox/output contract   | 실행 권한과 provider-neutral surface 정합성 표현         |
| Execution Readiness     | preparation, clearance, blocker               | 실행 가능/보류/차단 판단의 재사용 협력화                 |
| Agent Collaboration     | dynamic workflow, companion turn              | single-agent/multi-agent/step/handoff/checkpoint 판단    |
| Decision Gate           | confidence, approval, consensus, review       | 승인/검토/협상/revision gate 판단                        |
| Runtime Execution       | run lifecycle, output contract, driver result | provider-neutral 실행 상태와 실패/성공 의미 표현         |
| Observation             | trace, event normalization                    | runtime explanation data 정규화                          |
| Quality                 | quality profile, heatmap, harness metric      | 관찰 기반 품질 판단과 metric 계산                        |
| Improvement             | proposal, apply, rollback                     | 개선 제안 lifecycle와 적용/롤백 불변식                   |

물리적 디렉터리는 이미 존재하는 구조를 우선 유지한다.
먼저 협력을 domain object로 이동한 뒤, 필요한 경우에만 도메인 경계에 맞춰 파일 구조를 정리한다.

## 작업 절차

### Phase 0. 기준선 고정

작업 전 현재 동작을 보호한다.

1. `npm --prefix features/agent-runtime run typecheck`
2. `npm --prefix features/agent-runtime test`
3. 변경 대상 use-case와 연결된 focused test 확인
4. 공개 entry import 경로 확인:
   - root `index.ts`
   - `inbound.ts`
   - `read-model.ts`
   - `composition/index.ts`

이 단계에서 실패가 있으면 리팩토링 전에 원인을 기록한다.

### Phase 1. Application helper 분류

대상:

- `application/context-load-planning.ts`
- `application/handoff-package-planning.ts`
- `application/runtime-capability-load-planning.ts`
- `application/runtime-tool-projection.ts`
- `application/runtime-preparation-lifecycle.ts`
- `application/dynamic-workflow-planning.ts`
- `application/dynamic-workflow-evidence-compiler.ts`
- `application/chat-runtime-assembly.ts`
- `application/runtime-driver-session.ts`
- `application/tool-runtime/**`
- `application/use-cases/**`

분류 기준:

| 현재 코드 역할                               | 이동/유지 위치                            |
| -------------------------------------------- | ----------------------------------------- |
| 상태 전이와 불변식 보호                      | aggregate root 또는 entity                |
| 충분성, 위험, 승인, compatibility 판단       | policy                                    |
| 여러 aggregate snapshot/decision 조합        | domain service                            |
| aggregate root 생성/rehydrate                | factory                                   |
| inbound DTO 조립과 persistence orchestration | application use-case                      |
| SDK/CLI/filesystem/MCP 의존 구현             | adapter 또는 application outbound port 뒤 |
| read model 변환                              | application projector                     |

산출물:

- 어떤 helper가 domain으로 이동할 수 있는지 목록화
- 공개 계약 변경이 필요한 항목과 필요 없는 항목 분리
- 우선순위 slice 선정

### Phase 1-A. 첫 slice 선정 규칙

첫 번째 slice는 파일 크기나 눈에 띄는 복잡도가 아니라,
도메인 협력으로 옮겼을 때 가장 적은 위험으로 의미가 선명해지는 지점을 고른다.

우선순위는 다음 순서다.

1. 현재 테스트가 존재하는 domain 주변의 반복 판단
2. public contract를 전혀 변경하지 않아도 되는 내부 helper
3. raw primitive 판단을 domain-named value object로 감쌀 수 있는 코드
4. 이미 존재하는 aggregate root 또는 policy로 자연스럽게 이동할 수 있는 코드
5. application projection과 domain decision이 섞여 있지만 projection shape은 그대로 유지할 수 있는 코드

첫 slice로 피해야 할 대상은 다음이다.

- 새 bounded context가 필요한 작업
- public inbound/read-model 필드 변경이 필요한 작업
- SDK, CLI, MCP, filesystem projection과 domain model이 아직 강하게 섞여 있어 경계 변경이 필요한 작업
- 여러 use-case의 output shape을 동시에 건드려야 하는 작업

현재 열린 파일 기준 첫 후보는 다음 순서로 본다.

1. `context-load-planning.ts`
   - context load, reuse, deficiency 판단이 `ContextPackage` 또는 관련 value object로 이동 가능한지 확인한다.
2. `dynamic-workflow-evidence-compiler.ts`
   - evidence assembly와 collaboration need 판단이 섞인 부분을 분리할 수 있는지 확인한다.
3. `dynamic-workflow-planning.ts`
   - workflow role/step/expected-output 판단이 `runtime-collaboration` 또는 `workflow-declaration`의 domain decision으로 표현 가능한지 확인한다.
4. `chat-runtime-policy.ts`
   - execution policy와 runtime session policy 중 provider-neutral 판단을 `runtime-session` 또는 `execution-configuration` 쪽으로 옮길 수 있는지 확인한다.
5. `chat-runtime-assembly.ts`
   - context, capability, handoff, output contract 조립 중 domain read material로 대체 가능한 부분을 확인한다.

선정한 slice는 다음 문장으로 요약할 수 있어야 한다.

```text
<application file> 안의 <반복 판단/상태 전이/조합 책임>을
<domain concept>의 <value object/policy/domain service/root method>로 옮기고,
기존 public output은 유지한다.
```

### Phase 2. Runtime Material slice

범위:

- `Runtime Context`
- `Handoff`

목표:

- context load plan, budget summary, missing material 판단을 `ContextPackage` 또는 관련 value object로 이동
- handoff reload/revision/evidence readiness 판단을 `HandoffPackage` 또는 관련 policy/domain service로 이동
- application은 loaded material을 모으고 root/domain service에 위임한다.

리팩토링 예시 방향:

```ts
const packagePlan = contextPackage.loadPlanFor(material);

if (!packagePlan.readyToUse()) {
  return packagePlan.toInterruption();
}
```

금지:

- use-case에서 `items.some(...)`, `missing.length > 0`, `status === ...` 같은 반복 판단을 직접 확장하지 않는다.
- handoff summary text를 다시 파싱해 판단하지 않는다.

검증:

- `npm --prefix features/agent-runtime test -- context-package.test.ts handoff-package.test.ts handoff-continuation.test.ts`
- `npm --prefix features/agent-runtime run typecheck`

### Phase 3. Runtime Capability slice

범위:

- `Execution Configuration`
- `Tooling`

목표:

- tool/skill/MCP/hook/sandbox projection에서 capability source 조립과 approval exposure 판단을 domain으로 이동
- SDK/CLI native tool 연결은 adapter/application boundary에 둔다.
- domain은 provider-neutral capability와 execution configuration만 표현한다.

리팩토링 예시 방향:

```ts
const grants = configuration.acceptCapabilitySources(capabilitySources);
const approvalRequirement = configuration.approvalRequirementFor(grants);
```

금지:

- domain에서 OpenAI, Strands, Codex CLI, filesystem implementation detail을 import하지 않는다.
- factory가 approval 판단을 수행하지 않는다.

검증:

- `npm --prefix features/agent-runtime test -- execution-configuration.test.ts runtime-tool-projection.test.ts runtime-filesystem-sandbox.test.ts`
- `npm --prefix features/agent-runtime run typecheck`

### Phase 4. Runtime Preparation / Readiness slice

범위:

- `Runtime Preparation`
- `Execution Readiness`
- `Decision Gate`

목표:

- runtime package readiness, material presence, gate clearance, blocker 판단을 root/policy/domain service로 이동
- `prepare-runtime-execution-use-case.ts`가 가장 큰 orchestration 역할만 갖도록 축소
- ready/needs_context/needs_handoff_reload/needs_approval/needs_review/needs_dynamic_workflow/blocked 같은 결과를 domain value object로 표현

리팩토링 예시 방향:

```ts
const readiness = preparation.assessReadiness({
  material,
  configuration,
  gate,
});

if (!readiness.canProceed()) {
  return readiness.toPreparationInterruption();
}

preparation.markRuntimePackagePrepared(readiness.packageMaterial());
```

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation.test.ts chat-runtime-context.test.ts`
- `npm --prefix features/agent-runtime run typecheck`

### Phase 5. Dynamic Collaboration slice

범위:

- `Agent Collaboration`
- `Agent Capability`
- `Plan`
- `Decision Gate`

목표:

- dynamic workflow planner가 keyword/phrase가 아닌 evidence, capability coverage, context sufficiency, risk, verifiability로 판단하도록 유지/강화
- collaboration root가 participant, step, checkpoint, handoff link를 통해 협력을 표현
- application projector는 read model 변환만 수행

리팩토링 예시 방향:

```ts
const collaboration = collaborationFactory.create(input);
collaboration.assignParticipants(coverage.selection());
collaboration.connectRequiredHandoffs(handoffPlan.links());

const preparation = collaboration.executionPreparation();
```

금지:

- use-case에서 step/edge/checkpoint 내부 배열을 직접 조립하면서 불변식을 판단하지 않는다.
- `review`, `security`, `deploy` 같은 단어 존재 여부만으로 agent spawn을 결정하지 않는다.

검증:

- `npm --prefix features/agent-runtime test -- runtime-collaboration.test.ts`
- `npm --prefix features/agent-runtime test -- dynamic-workflow`
- `npm --prefix features/agent-runtime run typecheck`

### Phase 6. Runtime Execution / Observation slice

범위:

- `Runtime Execution`
- `Observation`
- `Trace`

목표:

- runtime driver event, workflow AI event, result collector의 provider-neutral 의미를 domain trace/observation object로 표현
- driver/session code는 SDK/CLI 이벤트를 domain observation input으로 변환하는 adapter/application 역할에 머문다.
- trace record는 provider-specific raw shape보다 domain event meaning을 우선한다.

리팩토링 예시 방향:

```ts
const observation = timeline.recordDriverEvent(eventProjection.project(event));

if (observation.requiresAttention()) {
  gate.receiveSignal(observation.toGateSignal());
}
```

검증:

- `npm --prefix features/agent-runtime test -- runtime-preparation-trace.test.ts agent-runtime-driver.test.ts`
- `npm --prefix features/agent-runtime run typecheck`

### Phase 7. Quality / Improvement slice

범위:

- `Quality`
- `Improvement`

목표:

- workflow observation 기록, quality heatmap 계산, quality gate review, improvement proposal/apply/rollback 판단을 domain collaboration으로 이동
- `propose-improvement-use-case.ts`, `compute-quality-heatmap-use-case.ts`, `record-workflow-observation-use-case.ts`, `apply-improvement-use-case.ts`, `rollback-improvement-use-case.ts`는 thin orchestration으로 정리
- improvement는 `Proposal` root 중심 lifecycle을 유지한다.

리팩토링 예시 방향:

```ts
profile.recordObservation(observation);
const assessment = profile.assessQuality(gates);

if (!assessment.acceptable()) {
  proposal = proposalFactory.create(assessment.toProposalInput());
}
```

금지:

- application에서 accepted/rejected/applied/rolledBack lifecycle 불변식을 직접 판정하지 않는다.
- factory가 auto-apply eligibility나 quality judgment를 수행하지 않는다.

검증:

- `npm --prefix features/agent-runtime test -- quality-profile.test.ts improvement-proposal.test.ts applied-improvement.test.ts`
- `npm --prefix features/agent-runtime run typecheck`

## 코드 작성 규칙

### Aggregate Root

- private field를 사용한다.
- entity collection을 그대로 노출하지 않는다.
- public mutating method는 `void`를 반환한다.
- public read method는 domain-named value object, snapshot, ref, decision object를 반환한다.
- reusable boolean은 value object 안으로 이동하고, boolean method는 호환 wrapper로만 둔다.
- 내부 collection 검색은 `has...`, `find...`, `already...` 같은 private method로 감싼다.

### Entity

- aggregate root 내부에서만 변경된다.
- 다른 entity와 관계가 필요하면 직접 객체 참조보다 local ref를 우선한다.
- entity가 제공하는 method는 root 협력을 돕는 작은 역할로 제한한다.

### Value Object

- immutable이어야 한다.
- 재사용되는 read result, decision, readiness, coverage, fit, review, assessment를 표현한다.
- 외부 projection이나 persistence 목적이면 snapshot을 별도로 둔다.

### Policy

- 판단만 수행하고 상태를 변경하지 않는다.
- 충분성, compatibility, approval, confidence, spawn budget, auto-apply eligibility 같은 기준을 표현한다.
- 결과는 decision value object로 반환한다.

### Domain Service

- 여러 aggregate snapshot, policy result, value object를 조합한다.
- aggregate 내부 entity를 직접 변경하지 않는다.
- result value object, decision, aggregate create input, domain command object를 반환한다.

### Factory

- aggregate root 생성 또는 rehydrate만 담당한다.
- policy accessor, domain service accessor, adapter accessor를 제공하지 않는다.
- factory 반환값은 aggregate root로 고정한다.

### Use Case

- port/repository에서 입력을 읽는다.
- 필요한 aggregate root를 factory로 생성하거나 rehydrate한다.
- policy와 domain service에 판단을 위임한다.
- aggregate root에 상태 전이를 요청한다.
- 결과를 persistence 또는 read model로 projection한다.
- guard clause를 사용하고 불필요한 `else`를 만들지 않는다.
- domain object 내부 collection, status, raw optional field를 직접 해석하지 않는다.

권장 흐름:

```ts
const material = materialReader.read(request);
const packageRoot = packageFactory.rehydrate(material.packageSnapshot);
const decision = readinessPolicy.review(packageRoot.readinessInput());

if (!decision.accepted()) {
  return projector.interruption(decision);
}

packageRoot.markPrepared(decision.acceptedMaterial());
await packages.save(packageRoot.snapshot());

return projector.prepared(packageRoot.preparedView());
```

이 예시는 구조를 설명하기 위한 것이다.
실제 네이밍은 현재 도메인 개념에 맞춰 선택한다.

## 중단 조건

아래 상황이 발생하면 코드 변경을 멈추고 모델 변경 제안을 먼저 작성한다.

- 공개 inbound port 필드 변경이 필요하다.
- read model contract 변경이 필요하다.
- `chat-gateway` 또는 `conversation` 소비 방식 변경이 필요하다.
- 현재 12개 협력 도메인의 bounded context ownership을 바꿔야 한다.
- factory가 root 생성 외의 판단 책임을 가져야만 하는 설계 압력이 발견된다.
- application에서 어댑터 구현 세부사항을 domain으로 넘기지 않고는 기능을 유지할 수 없는 경우가 발견된다.
- 기존 테스트 기대값과 domain model 방향이 충돌한다.

## 검증 계획

각 slice마다 최소 다음을 실행한다.

```bash
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test -- <focused-test>
```

큰 slice가 끝날 때마다 전체 테스트를 실행한다.

```bash
npm --prefix features/agent-runtime test
```

검증 관점:

- 공개 inbound/read-model/composition export가 깨지지 않았는가?
- application use-case가 business decision을 직접 보유하지 않는가?
- domain이 SDK/CLI/filesystem/websocket/storage 구현을 import하지 않는가?
- aggregate root가 entity collection을 직접 노출하지 않는가?
- factory가 aggregate root가 아닌 decision/result를 반환하지 않는가?
- mutating method가 status/result를 반환하지 않는가?
- read method가 raw primitive보다 domain-named value object를 반환하는가?

## 우선 작업 순서

1. 현재 application helper를 classification table로 재점검한다.
2. model 변경 없이 옮길 수 있는 작은 slice부터 선택한다.
3. focused test를 먼저 확인하거나 추가한다.
4. application의 조건 판단을 domain value object, policy, domain service, root method로 이동한다.
5. 기존 public contract를 유지하는 wrapper를 남긴다.
6. typecheck와 focused test를 실행한다.
7. 문서에 완료 slice와 남은 절차 판단을 기록한다.
8. 반복되는 규칙은 fitness 또는 lint 후보로 분리한다.

가장 먼저 볼 후보는 다음이다.

- quality/improvement use-case에서 lifecycle 판단이 application에 남아 있는 지점
- runtime driver/session projector에서 provider event 의미 판단이 application에 과도하게 남아 있는 지점
- `chat-runtime-assembly.ts`의 context/material/handoff assembly 판단
- `prepare-runtime-execution-use-case.ts`의 readiness/gate/material 판단
- `dynamic-workflow-planning.ts`와 `dynamic-workflow-evidence-compiler.ts`의 collaboration/capability/gate 판단

작업은 위 후보를 한 번에 크게 바꾸지 않고, domain model 변경 없이 가능한 가장 작은 behavior-preserving slice로 진행한다.

## 설계 변경 보고 형식

작업 중 stop condition에 걸리면 구현을 멈추고 다음 형식으로 사용자에게 먼저 보고한다.

```md
## 변경이 필요한 모델

- 현재 계획:
- 충돌한 코드:
- 왜 현재 모델로는 표현이 어려운가:
- 제안하는 모델 변경:
- public contract 영향:
- 테스트 영향:
- 대안:
```

사용자 확인 전에는 public contract 변경, 새 bounded context 추가, aggregate ownership 변경을 진행하지 않는다.
