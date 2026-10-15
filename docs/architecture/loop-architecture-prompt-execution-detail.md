# Loop Architecture Prompt Execution Detail

## Status And Scope

- Projection status: current documentation snapshot
- Prompt body retention: runtime only
- Component authority effect: none
- Component runtime effect: none
- Snapshot source revision: `1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Snapshot date: 2026-10-15

이 문서는 하나의 프롬프트가
`artifacts/loop-architecture/compositions/default-ai-execution-control`에
전달됐다고 가정할 때, 각 고수준 Component가 어떤 입력을 받고 어떤 결정을
내리는지 설명한다. 이미지는 현재 descriptor와 Python 알고리즘을 사람이 읽기
쉽게 풀어 쓴 문서 투영이며, catalog, 실행 기록, 승인 또는 런타임 상태가 아니다.

가장 중요한 경계는 다음과 같다.

1. 추적되는 Composition은 원문 프롬프트를 저장하거나 해석하지 않는다.
2. runtime adapter가 원문을 메모리에만 유지하면서 정규화된 요청, 현재 사실,
   후보 projection과 immutable Workflow snapshot을 만든다.
3. Component 알고리즘은 주어진 레코드만 결정적으로 평가하여 보고용 결정을
   반환한다.
4. route, selection, coordination, frontier 또는 reassessment 결과는 Agent를
   생성하거나 권한·capability·효과·승인·정산을 부여하지 않는다.

## End-To-End Reading Order

```text
raw prompt (runtime only)
  -> Requirement Context Handoff decision and bounded scopes
  -> prompt-work-request/v2 + current routing facts
  -> six-mode route decision
  -> mode-reasoning-control decision and runtime-private Meta Loop envelope
  -> reusable-artifact coverage
  -> work-pattern context and least topology requirement
  -> conditional Workflow pattern + coordination policy
  -> exact Agent Architecture + optional matching Agent Swarm
  -> Subject-operation scope binding and bounded coordination plan
  -> Workflow ready/active/waiting/held frontier
  -> material-change reassessment
  -> compatible successor topology and pending-work reallocation candidate
  -> separately admitted provider-neutral Subject operation
```

현재 descriptor에는 10개 stage가 있다. mode 차원에서 `single_task`, `loop`,
`orchestration`은 10개 stage에 적격하지만, 실제 활성 범위는 topology
requirement와의 교집합이다. `none`이면 Agentic Architecture와 coordination은
활성화되지 않는다. `communication`과 `investigation`은 routing, mode reasoning,
artifact reuse, work-pattern, topology requirement, topology selection의 명시적
`not_required` 처리, adaptive control까지 7개 stage에 적격하다.
`session_control`은 routing, mode reasoning, topology requirement, topology
selection, adaptive control의 5개 stage에 적격하다. 따라서 비실행 mode도
routing에서 암묵적으로 끝나지 않으며, topology와 reassessment의
부재/비필요 상태를 명시한다.

## 1. Prompt Intake And Six-Mode Routing

![Prompt intake and six-mode routing](assets/loop-architecture-prompt-routing-detail.jpg)

### 1.1 Runtime Adapter가 만드는 입력

원문 프롬프트는 repository artifact가 아니다. adapter는 원문으로부터 다음
`prompt-work-request/v2` envelope를 만든다.

| Field                | 의미                                                                            |
| -------------------- | ------------------------------------------------------------------------------- |
| `requestRevision`    | 이번 해석의 불변 revision                                                       |
| `promptRef`          | 원문 대신 사용하는 opaque runtime reference                                     |
| `objectiveRevision`  | 현재 목표 revision; `engineeringObjective.objectiveRevision`과 정확히 일치      |
| `engineeringContext` | 목표, 수혜자, quality scenario, 제약, environment snapshot, acceptance evidence |
| `functionalConcerns` | 해결해야 할 관심사와 요구 capability                                            |
| `artifactReuse`      | 재사용 우선순위와 허용 fallback 종류                                            |
| `agentRequirements`  | 필요한 책임 class, 관찰 signal, 제약                                            |
| `routingFactsRef`    | 별도로 정규화된 현재 routing 사실의 reference                                   |
| `privacy`            | `promptRetention: runtime_only`, `promptBodyStored: false`                      |

이 envelope와 별도로 adapter는 `workPurpose`, `effectIntent`, `outputShape`,
`temporalShape`, `contributionShape`, bounded iteration, validation/aggregation
contract, current-state 및 mutation 필요 여부, capability/lifecycle readiness,
authority/effect/instruction admission을 현재 사실로 제공해야 한다. 파일이
repository에 존재한다는 사실은 현재 capability 또는 lifecycle readiness의
증거가 아니다.

### 1.2 Routing 결정

`six-mode-route-resolution`은 누락되거나 충돌한 사실을 보존한다. authority가
해결되지 않았거나 effect/instruction이 admit되지 않았거나 capability와
lifecycle readiness가 불명확하면 다음 Component로 진행하지 않고
`require_context`를 반환한다.

모든 필수 사실이 있으면 아래 순서에서 **처음으로 완전히 만족되는 mode**를
선택한다.

| 우선순위 | Mode              | 대표 자격 조건                                                          | mode-level 적격 범위                        |
| -------: | ----------------- | ----------------------------------------------------------------------- | ------------------------------------------- |
|        1 | `communication`   | effect 없음, 즉시 response, one owner, current-state evidence 불필요    | 7개 stage; execution topology 없음          |
|        2 | `investigation`   | read-only finding/decision, mutation 없음                               | 7개 stage; execution topology 없음          |
|        3 | `single_task`     | 단일 경계의 plan/artifact/change candidate와 validation contract        | 10개 stage; least topology requirement 적용 |
|        4 | `loop`            | iterative/multi-phase/recovery, bounded iteration과 validation contract | 10개 stage; iterative topology disposition  |
|        5 | `orchestration`   | 복수 contributor, aggregation contract, capability/lifecycle verified   | 10개 stage; multi-Agent topology 후보       |
|        6 | `session_control` | explicit session revision에 대한 read/control operation                 | 5개 stage; session-control only             |

출력은 선택 mode만이 아니라 모든 후보의 `eligible`/`rejected` 이유,
blocker, missing/conflicting facts와 material reassessment trigger를 포함한다.
어떤 mode도 적격하지 않으면 `no_eligible_mode`다. 이 결과는 뒤 stage의
**자격만** 열며 실행 권한을 열지 않는다.

## 2. Artifact Reuse, Pattern, And Exact Topology

![Artifact reuse, pattern, and topology selection](assets/loop-architecture-reuse-topology-detail.jpg)

### 2.1 재사용 Artifact 해소

runtime adapter는 중앙 catalog 대신 각 native family에서 descriptor를
발견하고 해당 family checker로 자격을 검증한 뒤
`artifact-candidate-projection/v2`를 만든다. 이 projection은 producer와
revision/digest, 관측 시각과 freshness, environment snapshot, applicability,
compatibility, qualification을 함께 보존한다. 대상 family는 Loop, Workflow,
Gate, Agent, Agent Swarm, Knowledge, External, Plugin, Skill, Tool, MCP다.

각 후보는 다음 조건을 모두 만족해야 한다.

- 현재 `available`이고 `qualified`일 것
- 선택 mode와 호환될 것
- concern이 허용한 artifact kind일 것
- concern의 필수 capability를 모두 덮을 것

선택은 아직 덮지 못한 concern coverage가 큰 후보, structural cost가 작은
후보, `artifactRef` 사전순으로 결정된다. material concern이 남았으나 Skill,
Tool, MCP 또는 external capability fallback이 허용되면 `require_context`,
fallback도 없으면 `hold`다. 성공 결과는 선택 ref와 uncovered concern,
capability gap, 거절 이유를 모두 유지한다.

### 2.2 Workflow Pattern과 Coordination Policy

Agentic Architecture Component는 실행 순서를 소유하는 Workflow를 고르는
것이 아니라, 이번 요청에 맞는 **실행 형태**를 고른다. 이 선택은 topology
requirement가 `architecture_only` 또는 `architecture_and_swarm`일 때만
활성화된다. `none`이면 pattern을 억지로 선택하지 않는다.

| Workflow pattern          | 결합되는 coordination policy | 의도                                    |
| ------------------------- | ---------------------------- | --------------------------------------- |
| `pipeline`                | `ordered-handoff`            | 순차 stage와 typed handoff              |
| `fan-out-fan-in`          | `independent-fan-in`         | 독립 lane과 한 번의 fan-in              |
| `expert-pool`             | `capability-route-selection` | capability에 따른 전문가 선택           |
| `generator-validator`     | `bounded-revision`           | 생성과 독립 검증 사이의 제한된 revision |
| `supervisor`              | `adaptive-supervision`       | 관찰 signal에 따른 동적 감독            |
| `hierarchical-delegation` | `hierarchical-synthesis`     | 계층 위임과 상향 합성                   |

선택 mode와의 호환성, activation evidence, disqualifier 부재를 검사한 뒤
structural cost를 비교한다. 최소 cost가 같은 적격 pattern이 둘 이상이면 pattern
id로 고르지 않고 `ambiguous_minimum_structural_cost`로 `hold`한다. 적격
pattern이 없어도 `hold`다.

### 2.3 Least Topology And Exact Architecture/Swarm Pair

Topology Selection stage는 여섯 mode 모두에 대해 명시적인 Subject-operation
scope disposition을 만든다. `communication`, `investigation`,
`session_control`과 topology requirement `none`인 실행 mode는 Architecture나
Swarm을 선택하지 않고 `not_required` Subject binding을 남긴다.
`architecture_only`는 가장 비용이 낮은 호환 Agent Architecture 하나와
`null` Swarm ref를 선택한다. `architecture_and_swarm`은 Agent Architecture와
Agent Swarm을 따로 고른 뒤 임의로 조합하지 않고, 아래를 모두 만족하는
**정확한 pair**를 선택한다.

- 두 descriptor의 upstream qualification이 끝났고 현재 availability가
  `available`
- `swarm.agentArchitectureRef`가 선택 Architecture ref와 정확히 일치
- mode, Workflow pattern, coordination policy가 모두 호환
- 두 descriptor가 required responsibility class를 충족
- Architecture의 required signal이 관찰되고 disqualifier가 없음

여러 pair가 가능하면 결합 structural cost를 비교하되 최소 cost pair가 정확히
하나일 때만 선택한다. 동률이면 ref 순서로 고르지 않고 context를 요구한다.
Architecture-only 성공 출력은 `Pattern + Policy + Architecture + null`,
Architecture-plus-Swarm 성공 출력은
`Pattern + Policy + Architecture + Swarm` tuple이다. 요구 수준에 맞는
후보가 없으면 `hold`다. 결정은 Architecture의 Pattern match가 `primary`인지
`nested`인지와 exact Swarm binding pattern을 별도 필드로 노출한다. 성공해도
live worker는 만들어지지 않는다.

## 3. Coordination Plan And Workflow Frontier

![Coordination plan and Workflow frontier](assets/loop-architecture-coordination-frontier-detail.jpg)

### 3.1 Pattern-Specific Coordination Plan

Coordination Component는 exact topology tuple, participant projection,
work shape, limits와 signal을 받는다. 공통 검증은 다음과 같다.

- 모든 선택 participant가 available/qualified인지
- policy가 pattern과 일치하고 Architecture/Swarm ref가 exact한지
- aggregation owner가 선택됐는지
- `maxConcurrency`, `maxRounds`, `maxDepth`가 유한한지
- 필요한 pattern activation signal과 closure 조건이 있는지

pattern별로도 별도의 구조 제약이 있다. 예를 들어 pipeline은 2개 이상의
ordered stage, fan-out/fan-in은 2개 이상의 독립 lane과 shared mutable output
부재, expert pool은 2개 이상의 candidate, generator/validator는 서로 다른
역할과 최대 3회 revision, supervisor는 선택 supervisor와 2개 이상의 dynamic
task, hierarchy는 유효한 depth와 parent 관계를 요구한다.

출력 plan은 communication mechanism, agreement rule, aggregation owner,
participant role, concurrency/round/depth 한도, closure와 settlement 조건을
명시한다. 만족하지 못한 제약은 reason code가 포함된 `hold`가 된다. plan은
runtime assignment나 effect admission이 아니다.

### 3.2 Immutable Workflow Frontier

Workflow Execution Coordination은 실행 순서를 새로 만들지 않는다. 선택된
`artifacts/workflows/**` descriptor의 immutable revision과 다음 observation을
받아 현재 frontier를 계산한다.

- 모든 node, predecessor, entry, terminal과 join policy
- 모든 node를 정확히 한 번 덮는 node observation
- 모든 node를 정확히 한 번 덮는 topology binding observation
- output readiness와 per-resource settlement observation

먼저 graph가 acyclic인지, 모든 ref가 존재하는지, observation coverage가
정확한지 검증한다. node 상태는 다음처럼 해석된다.

| 관찰                                                                     | Frontier disposition |
| ------------------------------------------------------------------------ | -------------------- |
| `working`                                                                | `active`             |
| `failed`, `held`, `canceled`, `input_required`, `authorization_required` | `held`               |
| `completed`지만 output 또는 settlement 불완전                            | `held`               |
| topology `hold`                                                          | `held`               |
| topology `pending`                                                       | `waiting`            |
| entry이며 dependency 없음                                                | `ready`              |
| join 조건을 만족한 predecessor가 모두 output-ready + settled             | `ready`              |

`all_required` join은 모든 predecessor, `any_required` join은 하나 이상의
완료·output-ready·settled predecessor를 요구한다. 모든 terminal과 모든
`required` node가 같은 조건으로 완료된 경우에만 `converged`; 그 외에는
`running` 또는 `hold`다. 결과는 ready/active/waiting/held 목록일 뿐 node를
실제로 활성화하지 않는다.

## 4. Material Reassessment And Work Reallocation

![Material change and work reallocation](assets/loop-architecture-adaptive-reallocation-detail.jpg)

### 4.1 Material Change Reassessment

이전과 현재의 immutable fact를 `materialPathOwners`로 비교한다. material
path가 바뀌면 아래 순서에서 가장 이른 영향 owner부터 successor revision을
다시 평가한다.

```text
execution-routing
  -> mode-reasoning-control
  -> artifact-reuse-resolution
  -> work-pattern-context-resolution
  -> execution-topology-requirement
  -> agentic-architecture
  -> agent-execution-topology-selection
  -> agent-architecture-coordination
  -> workflow-execution-coordination
  -> adaptive-execution-control
```

변경 path가 없고 blocker fingerprint도 이전과 같으면 `hold`하며 같은 입력을
재시도하지 않는다. 변경도 반복 blocker도 없으면 `no_change`다. 이 방식은
뒤 단계의 결과 변화가 앞 단계의 이미 확정된 의미를 무조건 무효화하는 것을
막는다.

### 4.2 Topology Transition과 Pending Work 재분배

successor topology 후보는 다음 guard를 모두 통과해야 한다.

- 새 trigger와 material change가 존재
- 제안 Pattern, Policy, Architecture, Swarm이 exact compatible tuple
- 이전 topology가 `settled`, `held`, `explicitly_retained` 중 하나
- effect owner가 알려져 있고 Workflow revision이 안정적
- working item owner가 available하고 exclusive resource conflict가 없음

`working`과 `completed` work는 유지한다. 새로 배분할 수 있는 것은 `pending`
또는 `held + releasable`뿐이다. 역할 후보는 available/qualified이고 capacity가
남으며 exact Architecture/Swarm에 속하고 capability를 덮으며 forbidden
constraint가 없어야 한다.

알고리즘은 정렬된 augmenting-path 방식으로 결정적인 maximum-compatible
matching을 만든다. 모든 work가 매칭되면 `ready`, 하나라도 남으면 이유와
함께 `hold`다. 결과는 전환과 배분의 **후보**이며 기존 topology를 바꾸거나
작업을 실제로 이동하지 않는다.

## 5. Coverage Gap, Hold Resolution, HITL, And RSI

### 5.1 Hold Normalization And Route Precedence

각 native Component가 `hold`를 낼 때 Adaptive Execution Control은 그 출력을
추측해 고치지 않는다. runtime owner가 exact decision digest, request/route
revision, stable gap fingerprint, owner/discoverability, impact, prior question
history, Human Decision correlation, earliest affected Component, settlement/
outcome state를 `hold-resolution-request/v1`으로 정규화한다.

```text
native Component hold
  -> exact gap + owner + impact normalization
  -> non-compensatory hold-resolution Rubric
     -> safety/authority owner block
     -> local/runtime evidence investigation
     -> external evidence wait or refresh
     -> bounded Human Decision request candidate
     -> task-local retention
  -> native-owner reassessment (hold still retained)
  -> execution/validation/settlement by separate owners
  -> optional post-settlement Artifact RSI observation
```

판정 우선순위는 안전/권한, current Human Decision receipt, unchanged fingerprint
stop, local discovery, external evidence, user-owned decision, task-local support,
post-settlement observation을 구분한다. 단, settlement된 반복 관찰은 현재 hold를
해소하려는 질문보다 별도의 RSI observation으로 기록된다. 모든 출력은
`authorityEffect: none`이며 source hold는 native owner의 새 판정 전까지 유지된다.

Rubric은 다음 비보상 stage를 가진다.

| Stage               | 필수 evidence                                                         | 실패/unknown disposition            |
| ------------------- | --------------------------------------------------------------------- | ----------------------------------- |
| gap admission       | source digest, fingerprint, owner, impact, privacy                    | `require_context` 또는 reject       |
| resolution route    | safety/authority와 local/external discovery state                     | block, investigate, await           |
| HITL qualification  | user-owned class, exhausted discovery, source/limitation/verification | not eligible 또는 `require_context` |
| native-owner resume | request/receipt digest, semantic acknowledgement, changed paths       | `remain_held`                       |
| post-outcome RSI    | settlement, outcome refs, Artifact class/operation/profile            | withhold RSI                        |

comparative metric은 위 stage를 통과한 대안끼리만 사용한다. 낮은 human burden,
빠른 해소 시간, 높은 aggregate score가 ownership·safety·authority·privacy·
settlement 누락을 상쇄하지 못한다.

### 5.2 Human Decision Bridge And Resume

HITL은 `ownerClass: user`, `discoverability: user_only`, local discovery 완료,
external evidence 미대기, source-access/limitation/verification ref가 모두 있을
때만 적격이다. 결과는 `human-decision-loop/v2`의
`loop_architecture_hold_resolution` compatibility consumer로 전달할 request
candidate다. tracked Composition에는 raw prompt/answer가 저장되지 않는다.

Human Decision lifecycle은 delivery, semantic acknowledgement, typed result,
resume를 분리한다. `confirm`, `correct`, `narrow`, `deny`처럼 usable하고 exact
gap fingerprint와 changed fact path에 결합된 결과도 successor activation이
아니다. Adaptive decision은 오직 `reassess_native_owner`와
`resumeComponentId`를 낸다. 해당 Component가 변경된 evidence로 새 decision을
만든 후에만 진행할 수 있다.

`declined`, `deferred`, `expired`, `withdrawn`, `ambiguous`,
`insufficient_information`, `out_of_scope`는 모두 held다. 같은 question 또는
blocker fingerprint는 material evidence 변화 없이 다시 묻지 않는다. 기존
Six-Mode HITL Feedback은 completed/settled 결과의 후속 보정 소유자이므로 live
hold를 release하는 경로로 사용하지 않는다.

### 5.3 Post-Settlement RSI Boundary

현재 실행에서 문제를 발견하고 곧바로 자기 source를 수정하는 것은 RSI가
아니다. Artifact RSI observation은 다음 join 뒤에만 `eligible`이다.

1. originating work와 resource가 settled;
2. explicit accepted/rejected/ambiguous outcome evidence가 존재;
3. candidate class와 operation이 exact;
4. `create`이면 representative recurrence가 존재;
5. class별 RSI profile이 선택되고 automatic promotion은 false.

예를 들어 Supervisor Pattern은 적격하지만 exact Swarm 후보가 없었던 반복 gap은
현재 run에서는 `explicit_hold`다. 이후 여러 representative outcome이 settled된
뒤에만 `artifact-rsi:agent-swarm/v1` observation을 만들 수 있다. 이 관찰은
그 자체로 Agent Swarm candidate 작성, 독립 validation, owner acceptance,
source mutation, promotion 중 어느 것도 승인하거나 수행하지 않는다. 뒤의
자동화는 별도 admission decision과 effect owner를 거쳐야 한다.

### 5.4 Bounded RSI Automation And Source Promotion

RSI observation 이후의 자동 개선은
`artifact-rsi-automation-admission-request/v1`으로 다시 정규화한다. 이 요청은
observation ref/digest, finite cycle budget, allowed operation, target roots,
immutable baseline/candidate digests, six distinct role bindings, promotion
evidence, effect state, unchanged fingerprint, privacy declaration을 결합한다.

```text
eligible post-settlement RSI observation (automaticPromotion=false)
  -> automation admission mode
     -> observe_only
     -> candidate_and_validation
        -> immutable sandbox candidate
        -> deterministic + independent validation
        -> distinct decision -> owner acceptance -> lifecycle transition
        -> await manual promotion
     -> promotion_under_standing_authority
        -> all candidate/decision/acceptance/transition gates above
        -> current standing authorization covers every target
        -> worktree settlement + exact source pre-read + rollback + capability
        -> provider-neutral source-promotion action candidate
        -> separate effect owner applies
        -> exact read-back + post-effect validation + settlement
        -> promoted outcome ref for a later RSI cycle
```

알고리즘은 action candidate만 내며 `authorityEffect: none`이다. 자동 호출이
가능하다는 것은 현재 standing authorization과 scope 안에서 runtime adapter가
지정된 effect owner에게 그 작업을 넘길 수 있다는 뜻이지, 알고리즘이 권한을
만들거나 직접 source를 수정한다는 뜻이 아니다. `candidate_and_validation`
mode는 lifecycle transition까지 수집해도 source effect 앞에서 반드시 멈춘다.

Source 승격 자격은 비보상 Rubric의 mandatory gate로 판정한다. owner acceptance는
lifecycle transition을 대신할 수 없고, standing authorization은 사용자 요청이나
과거 성공에서 추론할 수 없으며, 파일 존재는 exact pre-read가 아니다. 적용
receipt도 read-back, validation, settlement을 대신하지 못한다. 하나라도 unknown,
stale, mismatched이면 `require_context` 또는 hold이고 source promotion은 부적격이다.

적용 상태가 unknown 또는 partial이면 자동 재실행하지 않고 먼저 현재 source를
읽어 reconcile한다. 적용 완료 주장도 candidate target별 digest가 정확히
read-back되고 post-effect validation과 settlement이 함께 있을 때만 인정한다.
그 뒤의 promoted outcome은 새 개선 주기의 입력일 뿐 이전 관찰이나 결정을
소급 변경하지 않는다. unchanged fingerprint와 finite cycle exhaustion은 반복을
중지한다.

## Worked Prompt Variants

예시 원문이 “재사용 가능한 artifact로 기능 요구사항을 구현하고 검증해줘”라고
해도 원문만으로 mode가 정해지지는 않는다.

| 정규화된 사실                                                         | 예상 route와 후속 경로                                                                                       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 한 owner, 단일 change set, 명시된 validation contract                 | `single_task`; mode 차원에서는 10개 stage에 적격하되 `none`이면 Agentic Architecture와 coordination은 비활성 |
| 같은 owner, bounded iteration 또는 recovery 필요                      | `loop`; 매 material successor revision마다 가장 이른 영향 stage부터 재평가                                   |
| 복수 contributor, aggregation contract, capability/lifecycle verified | `orchestration`; exact multi-Agent topology와 coordination plan 필요                                         |
| contributor는 복수지만 aggregation contract 없음                      | `require_context`; Agent 수를 추정해 orchestration하지 않음                                                  |
| 필요한 external fact의 freshness 또는 capability readiness 불명       | `require_context` 또는 artifact-reuse `hold`; repository 파일로 availability를 대체하지 않음                 |

즉 프롬프트 텍스트는 요청의 출발점이고, 실제 동작은 명시적 현재 사실과 native
artifact qualification을 통해 결정된다.

## Component Ownership Summary

| Component                            | 소유하는 결정                                                                                                                                                            | 소유하지 않는 것                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `execution-routing`                  | six-mode 적격성, blocker, reassessment trigger                                                                                                                           | authority, phase activation, effect admission                                      |
| `mode-reasoning-control`             | mode-state와 reasoning envelope의 create/use/supersede/hold                                                                                                              | model/provider 선택, private reasoning                                             |
| `artifact-reuse-resolution`          | concern coverage와 capability gap                                                                                                                                        | artifact 의미, runtime availability 생성                                           |
| `work-pattern-context-resolution`    | domain/work-shape facts, coverage, residual hypothesis                                                                                                                   | product-domain truth, reusable promotion                                           |
| `execution-topology-requirement`     | none/Architecture/Architecture-plus-Swarm 최소 요구                                                                                                                      | exact topology 선택, worker 생성                                                   |
| `agentic-architecture`               | Workflow pattern과 coordination policy                                                                                                                                   | inter-Loop Workflow graph, Agent 책임                                              |
| `agent-execution-topology-selection` | explicit Subject scope와 요구 수준에 맞는 exact topology                                                                                                                 | live worker, assignment, capability grant                                          |
| `agent-architecture-coordination`    | bounded participant/communication/closure plan                                                                                                                           | acceptance, settlement authority                                                   |
| `workflow-execution-coordination`    | ready/active/waiting/held frontier와 convergence report                                                                                                                  | node 실행, Workflow graph 변경                                                     |
| `adaptive-execution-control`         | material reassessment, hold route, native-owner resume, post-settlement RSI observation, bounded automation/source-promotion admission, successor/reallocation candidate | 실제 질문 전달, topology transition, work 이동, authority 발급, source effect 적용 |

Composition은 이 결정들의 **순서와 연결**만 소유한다. 실행 순서는 reusable
Workflow가, Loop-local lifecycle은 Loop가, 정적 책임 topology는 Agent
Architecture가, 동적 역할 운영 정책은 Agent Swarm이, transition/effect 조건은
Gate가 각각 소유한다.

## Authoritative Sources

- [Default AI Execution Control composition](../../artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json)
- [Composition runtime boundary](../../artifacts/loop-architecture/compositions/default-ai-execution-control/README.md)
- [Prompt authoring guide](loop-architecture-prompt-authoring-guide.md)
- [Prompt work request v2 schema](../../artifacts/loop-architecture/compositions/default-ai-execution-control/schemas/prompt-work-request.v2.schema.json)
- [Prompt authoring evaluation suite](../../artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/prompt-authoring-evaluation-suite.v1.json)
- [Multi-agent prompting evaluation suite](../../artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/multi-agent-prompting-evaluation-suite.v1.json)
- [Multi-agent candidate coverage policy](../../artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/multi-agent-candidate-coverage.v1.json)
- [Artifact candidate projection v2 schema](../../artifacts/loop-architecture/compositions/default-ai-execution-control/schemas/artifact-candidate-projection.v2.schema.json)
- [Execution Routing Component](../../artifacts/loop-architecture/components/execution-routing/README.md)
- [Artifact Reuse Resolution Component](../../artifacts/loop-architecture/components/artifact-reuse-resolution/README.md)
- [Agentic Architecture Component](../../artifacts/loop-architecture/components/agentic-architecture/README.md)
- [Agent Execution Topology Selection Component](../../artifacts/loop-architecture/components/agent-execution-topology-selection/README.md)
- [Agent Architecture Coordination Component](../../artifacts/loop-architecture/components/agent-architecture-coordination/README.md)
- [Workflow Execution Coordination Component](../../artifacts/loop-architecture/components/workflow-execution-coordination/README.md)
- [Adaptive Execution Control Component](../../artifacts/loop-architecture/components/adaptive-execution-control/README.md)
- [Hold-resolution algorithm](../../artifacts/loop-architecture/components/adaptive-execution-control/algorithms/hold-resolution-routing/algorithm.json)
- [Hold-resolution Rubric](../../artifacts/loop-architecture/components/adaptive-execution-control/algorithms/hold-resolution-routing/evaluation/rubric.json)
- [Artifact RSI automation-admission algorithm](../../artifacts/loop-architecture/components/adaptive-execution-control/algorithms/artifact-rsi-automation-admission/algorithm.json)
- [Artifact RSI automation-admission Rubric](../../artifacts/loop-architecture/components/adaptive-execution-control/algorithms/artifact-rsi-automation-admission/evaluation/rubric.json)
- [Human Decision contract](../../artifacts/agent-loop/work/human-decision/contract.md)
- [Component algorithms and evaluation model](../../artifacts/loop-architecture/components/spec/algorithms/README.md)
- [Loop Architecture artifact composition model](loop-architecture-artifact-composition.md)
