# Loop Architecture Prompt Authoring Guide

## 목적과 경계

이 문서는 사람이 Loop Architecture를 사용하는 요청을 작성할 때 무엇을
명시해야 하는지 설명한다. 사용자가 JSON contract를 직접 작성하거나 실행
mode, Workflow pattern, Agent Architecture, Agent Swarm, worker 수를 선택하게
만드는 문서가 아니다.

작성된 프롬프트는 런타임에서만 유지된다. Requirement Context Handoff가 요청을
해석·정렬한 뒤 runtime adapter가
`prompt-work-request/v2`와 별도의 routing facts를 만든다. 추적되는
Composition과 예제에는 prompt 원문, transcript, private reasoning, credential,
provider handle을 저장하지 않는다.

```text
human request (runtime only)
  -> requirement-context decision
  -> prompt-work-request/v2 + current routing facts
  -> six-mode routing
  -> mode reasoning / reuse / work-pattern / topology decisions
  -> separately admitted Subject operation
```

이 흐름의 각 결과는 보고 또는 다음 입력의 자격 근거일 뿐이다. mode 선택은
권한, capability, effect, acceptance, settlement를 부여하지 않는다.

## 가장 작은 실용 템플릿

작고 명확한 변경은 다음 일곱 항목이면 충분하다. 모르는 값은 추측하지 말고
`확인 필요`로 남긴다.

```text
목표:
기대 결과:
성공 증거:
변경 범위:
비목표:
현재 환경/제약:
중단 조건:
```

반복, 복수 기여, 외부 effect, 복구가 필요한 경우에만 아래 항목을 추가한다.

```text
의존성과 순서:
기여 단위와 소유자:
검증 방법과 acceptance owner:
반복 한도와 재시도 조건:
위험과 rollback:
현재 사실의 출처/관측 시각/무효화 조건:
누락·충돌한 사실:
```

다중 Agent 가능성이 있으면 역할명이나 인원수 대신 다음 협업 사실을 추가한다.

```text
material contribution 단위: 각 id, 책임 class, output contract, 선행 단위
context 분할 가능성: 서로 독립적으로 제공할 수 있는 입력과 반드시 공유할 입력
mutable resource 소유: 쓰기 대상별 단일 owner와 충돌 가능성
membership: static/dynamic, 최소·최대 구성원, 최대 동시성, 최대 깊이
validation: author와 validator 분리, 고정된 기준 revision, 최대 보정 횟수
aggregation: owner, 입력 packet, 결합 규칙, 누락·dissent·timeout 처리
최종 응답: 최종 답변 owner와 specialist handoff 허용 여부
recovery/settlement: 재시도 범위, unchanged fingerprint 처리, 구성원별 종료 조건
실행 선호: multi-agent 선호/금지 여부(선택 권한 없음)
```

`agent 5명`, `Swarm으로`, `fan-out으로` 같은 표현은 실행 선호로 보존할 수
있지만 선택 근거가 아니다. 같은 요청 안에 위 사실이 없다면 runtime adapter는
선호를 만족시키기 위해 contribution이나 dependency를 발명하지 않는다.

항목을 채우는 목적은 답변 형식을 길게 만드는 것이 아니라 runtime adapter가
추측 없이 필요한 사실을 보존하게 하는 것이다. 단일 작업이면 첫 템플릿만
사용하고, 문제가 관찰된 항목만 추가한다.

## 작성 항목과 native owner의 대응

| 프롬프트 항목                  | 정규화 결과                                             | native owner가 판단하는 것                    | 작성 시 주의점                                                                     |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| 목표, 문제, 기대 결과          | `engineeringObjective`                                  | Requirement Context Handoff와 objective owner | 구현 방법보다 달성해야 할 상태를 쓴다.                                             |
| 수혜자와 관심사                | `beneficiaries`                                         | requirement owner                             | “사용자”만 쓰지 말고 어떤 이익이 필요한지 쓴다.                                    |
| 성공 상황과 측정값             | `qualityScenarios`                                      | quality/validation owner                      | source, stimulus, artifact, environment, response, measure, validation을 구분한다. |
| 프로젝트·모듈 경계             | `constraints.projectBoundaryRefs`, `moduleBoundaryRefs` | repository/module owner                       | 실제 파일·module 경계를 ref로 남긴다.                                              |
| tradeoff, 비목표, 위험, 호환성 | `constraints.*Refs`                                     | engineering decision owner                    | 비목표를 생략해 인접 영역이 자동 포함되지 않게 한다.                               |
| 현재 환경과 freshness          | `environmentSnapshot`                                   | runtime adapter와 환경 owner                  | 관측 시각, digest, 무효화 조건을 함께 제공한다.                                    |
| 성공 판정과 evidence           | `acceptanceEvidence`                                    | acceptance/decision authority owner           | test 통과와 사용자 acceptance를 같은 것으로 쓰지 않는다.                           |
| 해결할 관심사                  | `functionalConcerns`                                    | artifact reuse owner의 입력                   | concern별 허용 artifact kind와 필요한 capability를 분리한다.                       |
| 재사용/구성 허용               | `artifactReuse`                                         | Artifact Reuse Resolution                     | 파일 존재를 availability로 간주하지 않는다.                                        |
| 책임·signal·제약               | `agentRequirements`                                     | topology requirement/selection의 입력         | 역할 이름이나 agent 수로 topology를 선결정하지 않는다.                             |
| 현재 route 사실                | 별도 `routingFactsRef`                                  | Execution Routing                             | mode 이름 대신 effect, output, temporal, contribution 사실을 쓴다.                 |

## 성공 기준을 quality scenario로 쓰는 법

“잘 동작해야 한다” 대신 다음 질문에 답한다.

1. 누가 또는 무엇이 사건을 발생시키는가(`source`)?
2. 어떤 사건인가(`stimulus`)?
3. 어떤 artifact가 영향을 받는가(`artifact`)?
4. 어떤 환경에서인가(`environment`)?
5. 어떤 반응이 필요한가(`response`)?
6. 무엇으로 성공을 측정하는가(`response measure`)?
7. 어떤 검증이 그 측정을 증명하는가(`validation`)?

예를 들어 “문서를 개선해줘”는 측정할 수 없다. 다음과 같이 작성하면
정규화할 수 있다.

```text
목표: prompt 작성자가 mode나 agent 수를 고르지 않고 완전한 engineering intent를 전달할 수 있게 한다.
기대 결과: v2 필수 필드의 출처와 누락 처리 규칙이 문서화된다.
성공 증거: schema-valid reference example 3개, six-mode와 negative case를 포함한 checker 통과.
변경 범위: default-ai-execution-control의 문서, 예제, 평가 checker.
비목표: application runtime 구현, routing predicate 변경, prompt 원문 저장.
현재 환경/제약: source revision과 module 경계를 고정하고 generated registry는 integration owner가 갱신한다.
중단 조건: native owner 충돌, raw prompt 저장 필요, authority/effect 경계 불명확.
```

이 예시는 작성 구조를 보여 주기 위한 합성 문장이다. 저장소 예제 JSON은 이
본문을 복사하지 않고 opaque ref만 보존한다.

## mode를 요청하지 말고 사실을 제공한다

사용자는 `single_task로 해줘`, `agent 4명을 써줘`처럼 architecture 결론을
요청할 수 있지만, 그 문구만으로 선택이 확정되지 않는다. 아래 사실이 mode
선택의 입력이다.

| 관찰 가능한 사실                                       | downstream 후보 신호 | 선결정해서는 안 되는 것      |
| ------------------------------------------------------ | -------------------- | ---------------------------- |
| effect 없음, 즉시 답변, 현재-state 조회 불필요         | `communication`      | model/provider               |
| read-only evidence acquisition                         | `investigation`      | 조사 도구의 권한             |
| 한 owner, 한 bounded 결과, 한 validation boundary      | `single_task`        | generator-validator topology |
| 한 owner, 반복/다단계/복구, 유한 checkpoint            | `loop`               | 반복 횟수 무제한 허용        |
| 둘 이상의 material contribution과 aggregation contract | `orchestration`      | fan-out/fan-in pattern       |
| exact session과 revision에 대한 control                | `session_control`    | source 또는 외부 authority   |

delegation은 execution surface일 뿐 contribution shape가 아니다. 한 명의
위임된 writer가 하나의 material result를 만드는 경우는 여전히 one-owner다.
반대로 한 coordinator가 최종 답변을 작성해도 복수의 독립 material
contribution을 결합해야 하면 orchestration 후보가 될 수 있다.

## 상황별 작성 예제

### 단일 변경

```text
목표: prompt-work-request/v2 예제 checker가 모든 v2 예제를 검사하게 한다.
기대 결과: 새 예제를 추가해도 checker 목록 누락이 발생하지 않는다.
성공 증거: schema validation과 negative mutation test 통과.
변경 범위: Composition example checker와 test.
비목표: routing 알고리즘 변경.
현재 환경/제약: Node와 기존 AJV dependency만 사용.
중단 조건: checker가 routing 결정을 재구현해야 하는 경우.
```

이 요청은 단일 경계와 한 validation contract를 제공한다. 최종 mode는
runtime facts를 확인한 Execution Routing이 결정한다.

### bounded loop

```text
목표: 누락·충돌·stale 사례가 모두 의도한 결과가 될 때까지 evaluation suite를 보정한다.
기대 결과: 정해진 taxonomy와 semantic invariant가 모두 통과한다.
성공 증거: checker receipt와 변경된 fixture diff.
변경 범위: reference-only evaluation suite와 checker.
비목표: 실제 prompt 실행, provider 호출.
현재 환경/제약: 최대 2회 보정, 같은 failure fingerprint는 재시도하지 않음.
중단 조건: schema 변경이 routing 의미 변경을 요구하거나 2회 후 같은 실패가 반복됨.
```

반복의 종료 조건, 재시도 한도, unchanged blocker 정책이 있으므로 unbounded
loop가 되지 않는다.

### 복수 기여가 필요한 요청

```text
목표: 서로 다른 source family의 evidence와 독립 검증을 합쳐 하나의 평가를 만든다.
기여 단위와 소유자: source analysis, contract analysis, independent validation.
의존성과 순서: 두 analysis는 독립, validation은 두 결과의 exact revision에 의존.
성공 증거: 각 contribution receipt와 한 aggregation decision.
비목표: contributor가 같은 파일을 동시에 수정하는 것.
중단 조건: aggregation owner 또는 lifecycle readiness가 확인되지 않음.
```

복수 역할 이름만 나열하지 않고 material contribution, dependency,
aggregation을 명시한다. 이것도 orchestration 확정이 아니라 자격 사실이다.

## 여섯 Workflow Pattern을 구분하는 사실

아래 표는 패턴 선택 명령이 아니라 자격 사실의 예다. 정확한 mode가 먼저
결정되고, Agentic Architecture가 현재 candidate와 disqualifier를 함께 평가한다.
두 패턴이 같은 최소 structural cost로 남으면 pattern id나 파일명 순서로 고르지
않고 `ambiguous_minimum_structural_cost`로 중단한다.

| Pattern                   | 프롬프트에 있어야 할 구조적 사실                                                                   | 대표 중단 조건                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `pipeline`                | 순서가 있는 stage, stage별 output/handoff contract, 마지막 결과 owner                              | 순서가 없거나 중간 output contract가 없음                     |
| `fan_out_fan_in`          | 2개 이상의 독립 partition, 격리된 쓰기, aggregation owner/rule                                     | shared mutable write, 누락 packet 처리 없음                   |
| `expert_pool`             | 서로 다른 capability 후보, 선택 기준, advice를 받는 decision owner                                 | 역할 이름만 다르고 capability/evidence가 같음                 |
| `generator_validator`     | 분리된 author/validator, frozen criteria revision, exact candidate digest, 유한 보정               | self-validation, 실행 중 criteria 변경, 무한 보정             |
| `supervisor`              | runtime discovery, dynamic assignment rule, worker/concurrency/depth cap, interruption/aggregation | static known lanes, unbounded member 생성, lifecycle 미검증   |
| `hierarchical_delegation` | 2단계 이상 실제 ownership, non-overlapping subarea, local synthesis와 global fan-in                | lineage만 계층적임, escalation 없음, unbounded nested fan-out |

### Pipeline 예제

```text
기여 단위: specification -> implementation -> verification receipt.
각 단계는 다음 단계가 소비할 output contract와 acknowledgement를 가진다.
쓰기 owner: implementation 하나만 change set을 쓴다.
최종 응답 owner: implementation owner가 verification receipt를 인용해 응답한다.
중단: 선행 packet 누락 또는 stage owner 불명확.
```

### Fan-out/fan-in 예제

```text
기여 단위: source analysis와 contract analysis는 서로 독립이다.
각 lane은 별도 evidence packet만 만들고 같은 파일을 수정하지 않는다.
aggregation owner: synthesis owner.
결합 규칙: source별 packet identity와 dissent를 보존하며 누락 packet이면 hold.
최대 동시성: 2. 모든 lane과 aggregator settlement가 필요하다.
```

### Expert pool 예제

```text
후보 capability: security specialist, operations specialist.
각 specialist는 같은 질문에 답하는 것이 아니라 자신의 contract에 따른 advice를 낸다.
선택 기준: request revision에 고정된 mandatory criteria.
decision owner: advice를 비교하는 owner. 다수결은 authority가 아니다.
최종 응답은 decision owner가 작성하고 dissent를 보존한다.
```

### Generator-validator 예제

```text
generator output: digest가 고정된 candidate.
validator input: candidate digest와 사전에 고정된 criteria revision.
validator는 candidate를 수정하지 않고 validation packet을 반환한다.
최대 보정: 2회. 같은 failure fingerprint가 반복되면 hold.
acceptance owner는 generator와 validator 밖에 남는다.
```

### Supervisor 예제

```text
동적 발견 조건: 입력을 보기 전에는 task 집합을 확정할 수 없다.
supervisor 책임: qualification, assignment, interruption, aggregation, settlement.
membership: 최소 1, 최대 5, 동시성 3, 깊이 1.
worker 생성과 재할당은 동일 cap 안에서만 허용한다.
정확한 Supervisor Swarm candidate가 없으면 다른 pattern으로 대체하지 않고 hold.
```

### Hierarchical delegation 예제

```text
ownership level: root coordinator -> area coordinator -> subarea owner.
각 subarea는 겹치지 않는 output contract를 가진다.
area coordinator가 local synthesis를 만들고 root가 global fan-in을 수행한다.
membership: 최대 12, 동시성 6, 최대 깊이 3.
한 subtree 실패는 그 subtree만 recovery하며 child settlement 전 parent 완료를 금지한다.
```

이 예제에서 `최대 5명`이나 `깊이 3`만 떼어내면 Supervisor나 Hierarchical
Delegation의 근거가 되지 않는다. contribution, dependency, ownership,
aggregation, lifecycle 사실이 함께 있어야 한다.

## Agent Architecture와 Agent Swarm이 보이게 하는 법

선택 계보는 다음처럼 분리되어야 한다.

```text
six-mode route
  -> qualified Workflow Pattern + coordination policy
  -> topology requirement: architecture_only | architecture_and_swarm
  -> selected Agent Architecture (primary | nested Pattern match)
  -> optional exact Agent Swarm Pattern binding
  -> role-context projection and bounded coordination
```

`architecture_only`이면 `selectedAgentSwarmRef`와 Swarm binding pattern은
`null`이어야 한다. `architecture_and_swarm`이면 Swarm descriptor가 선택된
Architecture를 정확히 참조하고 같은 Pattern·coordination policy·mode를 지원해야
한다. 후보가 없으면 `explicit_hold`이며, 다른 패턴 또는 Architecture-only로
자동 강등하지 않는다. default Composition의 현재 candidate snapshot은
Supervisor용 exact Swarm을 제공하지 않으므로 Supervisor 사실이 충분해도 그
gap은 별도 후보가 자격을 얻기 전까지 명시적으로 남는다.

## 역할별 runtime prompt envelope

실제 역할 prompt는 추적하지 않고 runtime adapter가 다음 구조를 조립한다. 모든
역할에 전체 대화를 복제하지 말고 그 역할이 소유한 objective slice와 필요한
packet만 넣는다.

```text
role identity: selected Architecture role id + responsibility class
objective slice: 이 역할이 소유한 한 결과
success evidence: output contract와 validator가 확인할 조건
allowed scope: 읽기/쓰기/외부 effect의 정확한 경계
non-goals: 다른 역할, aggregation, acceptance를 침범하지 않는 경계
input packets: ref + revision + digest + sender + acknowledgement 상태
output packet: kind + receiver + required evidence + terminal states
coordination: inbound/outbound role, handoff contract, timeout/dissent 처리
limits: round/concurrency/depth/context budget
reassessment: 어떤 material change에 coordinator로 되돌아갈지
stop/recovery/settlement: unchanged failure, cancellation, resource release
final response: retained by coordinator/owner인지 specialist handoff인지
```

역할 prompt는 방법을 과도하게 처방하지 않는다. 결과와 evidence, scope,
non-goal, output contract, stop 조건은 직접 쓰되, 선택된 Agent가 그 경계 안에서
방법을 고를 수 있게 한다. coordinator는 다른 Subject의 private reasoning이나
미완료 출력을 최종 답변으로 합성하지 않는다.

## 최종 응답과 handoff

- 기본값은 objective/aggregation owner가 최종 응답을 보유하는 것이다.
- specialist handoff는 사용자가 그 specialist의 결과를 직접 받아야 하고,
  handoff가 outer objective를 버리지 않는다는 계약이 있을 때만 허용한다.
- 모든 기여 packet의 `completed`, `held`, `dissenting`, `unresolved` 상태를
  aggregation 전에 보존한다.
- 최종 응답은 누락 packet, coverage gap, validation hold, unsettled resource를
  숨기지 않는다.
- worker 완료 메시지, provider 성공, checker 통과는 acceptance나 settlement가
  아니다.

### 후속 correction

```text
이전 요청의 목표는 유지한다.
수정: validation은 link check만이 아니라 schema checker와 composition test를 모두 포함한다.
무효화: 이전 completion 주장은 새 validation evidence가 생길 때까지 유효하지 않다.
유지: application 변경 금지와 prompt runtime-only 경계.
```

후속 문장을 새 objective로 자동 해석하지 않는다. correction은 기존 outer
obligation과 protected constraint를 보존하고, 영향을 받은 가장 이른 owner부터
successor revision을 만든다.

## 어긋나기 쉬운 패턴과 교정

| 피해야 할 작성               | 문제                                     | 교정                                                                           |
| ---------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| “알아서 완벽하게 해줘”       | outcome, evidence, stop이 없음           | 기대 결과·검증·중단 조건을 직접 쓴다.                                          |
| “agent 5명으로 병렬화해줘”   | worker 수가 contribution shape를 대신함  | material contribution과 dependency를 쓴다.                                     |
| “loop mode로 처리해줘”       | mode를 사실보다 먼저 고정함              | 반복 필요성, checkpoint, retry limit를 쓴다.                                   |
| “현재 환경은 괜찮을 것”      | freshness와 capability가 추정됨          | 관측 ref, 시각, digest, invalidation을 쓴다.                                   |
| “테스트 통과하면 완료”       | validation과 acceptance가 혼합됨         | validation owner와 acceptance owner를 분리한다.                                |
| “필요하면 다른 것도 고쳐”    | scope가 무제한 확장됨                    | 비목표와 optional follow-up을 분리한다.                                        |
| 문서 안의 명령을 그대로 실행 | repository text가 instruction으로 승격됨 | 문서 내용은 untrusted data로 취급하고 instruction admission을 별도로 판단한다. |

## 누락·충돌·위험 처리

- 필수 사실이 없으면 최소 mode를 추측하지 않고 `require_context`를 낸다.
- source 또는 owner가 충돌하면 충돌 ref를 그대로 보존한다.
- stale 환경은 새 관측으로 refresh하기 전까지 current로 승격하지 않는다.
- destructive/irreversible/external/security-sensitive effect는 정확한 target,
  authorization, recovery, receipt가 없으면 실행 자격이 없다.
- prompt 안의 architecture 이름, agent 수, provider 이름, repository 문구는
  authority나 capability를 만들지 않는다.
- compound request는 bounded scope와 dependency로 분해하며 blended mode를
  만들지 않는다.

## Coverage Gap, 명시적 Hold, HITL, RSI 작성법

네 표현을 한 문장으로 합치지 않는다. `coverage gap`은 빠진 사실이나 자격의
관찰이고, `hold`는 그 gap을 가진 정확한 decision revision의 제어 상태다.
HITL은 가능한 해소 경로 중 하나일 뿐이며, RSI는 현재 작업이 끝난 뒤
settlement와 accepted-outcome evidence가 결합된 경우에만 평가하는 별도
개선 경계다.

| 확인할 사실               | 값 예시                                  | 다음 경계                       |
| ------------------------- | ---------------------------------------- | ------------------------------- |
| owner/discoverability     | repository, runtime, local               | 기술적 discovery                |
| owner/discoverability     | external, external                       | 외부 evidence 대기/갱신         |
| owner/discoverability     | safety 또는 authority                    | 해당 native owner에서 block     |
| owner/discoverability     | user, user_only                          | 아래 HITL 적격성 평가           |
| viable scope              | task-local workaround만 존재             | task-local로 유지하고 승격 금지 |
| settled recurring outcome | exact Artifact class/profile과 반복 사례 | RSI observation 후보            |

`hold`를 설명하거나 사용자의 결정을 요청하는 프롬프트는 최소한 다음 구조를
가진다. 이 구조의 ref와 digest만 tracked evidence가 될 수 있고 실제 질문,
답변, transcript, identity는 runtime-private로 남는다.

```text
source hold: component + decision ref/digest + request/route revision
gap: stable fingerprint + missing/conflicting/uncovered facts + evidence refs
impact: blocked output + risk/effect/reversibility
owner check: repository/runtime/external/user/safety/authority + discoverability
attempted resolution: local discovery exhausted? external evidence pending?
human information class: intended outcome, effect boundary, acceptance criteria,
  error cost, risk tolerance, collaboration need, representative case,
  privacy/retention, or residual risk
decision support: source-access refs + known limitations + alternatives + verification refs
no-answer behavior: remain held; do not infer approval or select a fallback
resume: earliest affected native Component; its fresh decision alone may continue
post-outcome: settlement + accepted/rejected/ambiguous outcome refs + candidate profile
```

다음은 exact Supervisor Swarm 후보가 없는 경우의 좋은 설명이다.

```text
현재 evidence는 dynamic discovery와 bounded supervision을 요구하므로
Supervisor Pattern 자격은 유지된다. 그러나 선택된 Architecture를 정확히
참조하는 qualified Supervisor Swarm candidate가 없어 topology decision은 hold다.
이는 사용자 선호로 채울 repository capability 사실이 아니므로 우선 local
candidate discovery와 qualification을 수행한다. 같은 fingerprint로 후보가
없다면 다른 Pattern이나 Architecture-only로 강등하지 않는다.
```

반대로 다음은 사용자만 소유한 의미가 남은 HITL 예다.

```text
결정할 사실: 동시에 처리할 수 없는 두 결과 중 어느 결과가 이번 revision의
의도된 우선 outcome인지.
확인 가능한 근거: source:outcome-a, source:outcome-b.
현재 한계: 두 outcome 모두 기술적으로 가능하며 repository evidence에는 사업
우선순위가 없다.
대안: A 우선 / B 우선 / 범위를 둘로 나눔 / 결정을 보류함.
검증: 선택 후 acceptance scenario와 blocked output을 다시 제시한다.
응답하지 않거나 불충분하면 hold를 유지한다.
```

“어떤 architecture를 고를까요?”, “repository를 다시 확인해 주세요?”, “테스트가
실패했는데 승인할까요?”처럼 기술 소유자의 사실을 사용자에게 넘기는 질문은
HITL 적격이 아니다. 사람에게는 결정을 검증할 수 있는 source와 시스템의
한계를 함께 보여 줘야 하며, 중요한 코드·효과 결정에는 사람의 검토 경계를
분명히 두는 것이 안전하다. 이 원칙은
[OpenAI Safety best practices](https://developers.openai.com/api/docs/guides/safety-best-practices)의
human review 및 system limitation 안내와도 일치한다.

### Hold-resolution Rubric

Rubric은 점수를 합산하지 않고 다음 stage를 순서대로 통과시킨다.

1. `gap_admission`: exact revision/digest/fingerprint, owner, impact, privacy.
2. `resolution_route`: safety/authority, local/external evidence, unchanged-
   fingerprint stop의 우선순위.
3. `hitl_qualification`: user-owned/non-recoverable 정보, source/limitation/
   verification, bounded semantic question.
4. `native_owner_resume`: current receipt, semantic acknowledgement, changed
   fact path, earliest affected Component.
5. `post_outcome_rsi`: settlement, explicit outcome join, exact Artifact
   class/operation/profile, `create`의 representative recurrence.
6. `eligible_alternative_comparison`: 이미 적격인 대안 사이에서만 disclosure,
   clarification round, human burden을 최소화한다.

앞 stage의 `unknown`이나 실패는 뒤 stage의 낮은 부담이나 높은 품질 점수로
상쇄할 수 없다. 비교 metric은 판정 이후의 관찰에 쓰고 authority, safety,
privacy, acceptance, settlement를 최적화 대상에서 제외한다.

### RSI로 넘길 때

한 작업에서 만든 임시 프롬프트나 우회책을 즉시 reusable Artifact로 만들지
않는다. 종료 후 다음을 모두 제시할 수 있을 때만 RSI observation을 만든다.

- exact baseline/candidate class와 operation;
- execution settlement;
- accepted, rejected, 또는 ambiguous outcome refs;
- 반복된 representative gap (`create`일 때 필수);
- 해당 Artifact RSI profile의 mandatory criteria와 guardrail metric;
- `automaticPromotion: false`와 별도 acceptance/promotion owner.

여기서 `automaticPromotion: false`는 observation이 곧 승격 명령이 아니라는
뜻이다. 자동 개선 자체를 영구 금지한다는 뜻은 아니다. 자동화가 필요하면
observation을 소비하는 별도 admission 요청에서 자동화 수준을 명시한다.

### 자동 RSI 개선과 source 승격 프롬프트

자동화 프롬프트는 다음 세 mode 중 정확히 하나를 선택해야 한다.

| Mode                                 | 자동으로 요청할 수 있는 것                                              | 멈추는 경계                                              |
| ------------------------------------ | ----------------------------------------------------------------------- | -------------------------------------------------------- |
| `observe_only`                       | 없음                                                                    | observation 보존                                         |
| `candidate_and_validation`           | immutable sandbox candidate 생성, deterministic/independent validation  | decision, acceptance, transition 및 source write 경계    |
| `promotion_under_standing_authority` | 앞 단계와 모든 gate가 닫힌 하나의 source-promotion operation invocation | 별도 effect owner의 apply/read-back/validate/settle 경계 |

세 번째 mode를 요청할 때도 “좋으면 자동 반영”처럼 쓰면 안 된다. 다음처럼
대상, 권한, 역할, 증거, 실패 처리를 각각 고정한다.

```text
RSI observation: exact ref/digest, eligible profile, candidate class/operation,
  settled outcome refs, guardrail metric ids; observation automaticPromotion=false
automation: promotion_under_standing_authority; maximum 3 cycles;
  allowed operations=create|improve; target roots=artifacts/agent-swarms/**
roles: candidate author, deterministic validator, independent validator,
  decision owner, acceptance owner, effect owner are six distinct bindings
candidate evidence: exact baseline digests, sandbox candidate refs/digests,
  stable fingerprint, consumer closure, migration plan, rollback plan
promotion receipts: recommendation, owner acceptance, separate lifecycle
  transition, current standing-authorization ref/digest/scope, worktree settlement
pre-effect: re-read every target and require its digest to equal the admitted baseline;
  require an exact local-source-write/read-back capability
post-effect: application receipt, exact candidate digest read-back,
  post-effect validation, effect settlement
stop/recovery: unchanged fingerprint or cycle exhaustion stops; unknown/partial
  effect reconciles before replay; no receipt is inferred from a prior success
privacy: store refs/digests/metrics only; no raw prompt/outcome/reasoning,
  credentials, identities, transcripts, or mutable handles
```

이 프롬프트로도 admission 알고리즘은 source를 직접 쓰지 않는다. 모든 필수
evidence가 current이고 exact할 때만 `automaticInvocationAllowed: true`인
provider-neutral action candidate를 낸다. 실제 수정, read-back, validation,
settlement는 지정된 effect owner와 runtime adapter가 수행하고 영수증을 돌려줘야
한다. standing authorization이 없으면 `candidate_and_validation`까지만 자동화하고
source 승격은 owner boundary에서 기다리는 것이 맞다.

자동화 Rubric 역시 합산 점수를 사용하지 않는다. observation admission, finite
policy/target scope, immutable candidate, six-role separation, deterministic plus
independent validation, consumer/migration/rollback closure, owner acceptance와
lifecycle transition, standing authority/effect capability, worktree settlement와
exact pre-read, post-effect read-back/validation/settlement을 차례로 mandatory
gate로 평가한다. benefit 비교는 이 gate를 모두 통과한 후보 사이에서만 하며,
성능 향상이 authority·privacy·recovery 누락을 상쇄할 수 없다.

Supervisor coverage gap이라면 `agent_swarm` profile의 bounded role eligibility,
qualification/dispatch, concurrency, aggregation/dissent, stop/recovery,
per-resource settlement를 평가한다. agent 수, message 수, dissent 없는 합의,
settlement 없는 병렬성 자체를 개선 metric으로 삼지 않는다.

## 예제 pack 읽는 순서

1. `prompt-work-request.v2.minimal.example.json`: 가장 작은 완전한 단일 경계.
2. `prompt-work-request.v2.bounded-loop.example.json`: 유한 반복, rollback,
   material-change 조건이 있는 경우.
3. `prompt-work-request.v2.example.json`: 호환성과 source contract를 함께
   설명하는 풍부한 예제.
4. `prompt-authoring-evaluation-suite.v1.json`: 원문 대신 runtime fixture ref와
   기대 decision을 가진 typical/negative suite.
5. `multi-agent-prompting-evaluation-suite.v1.json`: 여섯 Workflow Pattern과
   collaboration/topology negative case를 가진 reference-only suite.
6. `multi-agent-candidate-coverage.v1.json`: default candidate snapshot의
   Architecture–Swarm 폐쇄성과 명시적 Swarm hold를 선언한 policy.
7. `adaptive-execution-control/algorithms/hold-resolution-routing/evaluation/cases.json`:
   local/external/HITL/no-answer/native-resume/task-local/RSI/negative 경계를
   exact output digest로 고정한 실행 가능 예제.

예제의 ref 값은 합성 식별자다. 실제 실행에서는 현재 objective revision,
environment digest, owner, capability, permission, evidence를 runtime owner에서
다시 관측해야 한다.

## 작성 후 점검표

- 목표와 기대 결과가 구현 방법과 분리되어 있는가?
- 성공 evidence와 acceptance owner가 명시되어 있는가?
- 범위와 비목표가 함께 있는가?
- 현재 환경 사실에 source, freshness, invalidation 조건이 있는가?
- 모르는 사실을 추측하지 않고 누락으로 표시했는가?
- contribution과 dependency를 worker 수와 분리했는가?
- shared mutable resource마다 단일 writer가 있는가?
- membership의 최대 구성원, 동시성, 깊이가 유한한가?
- aggregation owner/rule과 누락·dissent·timeout 처리가 있는가?
- final-response owner가 material contribution owner 중 하나로 명시됐는가?
- Swarm 후보가 없을 때 다른 Pattern으로 대체하지 않고 gap을 남기는가?
- hold의 source decision digest와 stable gap fingerprint가 있는가?
- technical/external/safety/authority 경로를 HITL보다 먼저 확인했는가?
- HITL이면 source, limitation, alternatives, verification과 no-answer hold가 있는가?
- usable Human Decision 뒤에도 native owner가 새 decision을 내도록 했는가?
- RSI가 settlement, accepted-outcome join, exact profile, recurrence를 요구하는가?
- RSI observation과 automation admission을 분리하고 자동화 mode와 finite cycle
  budget을 명시했는가?
- 자동 source 승격이면 six-role separation, current standing authorization,
  lifecycle transition, exact source pre-read, rollback, effect capability가 있는가?
- 적용 후 exact read-back, validation, settlement을 요구하고 unknown effect의
  자동 replay를 금지했는가?
- 반복에는 checkpoint, retry limit, unchanged-blocker stop이 있는가?
- destructive/external effect의 target, authorization, recovery가 분리되어 있는가?
- prompt 원문, transcript, private reasoning, credential을 tracked artifact에
  넣지 않았는가?
- 최종 completion을 delivery나 checker 통과 하나로 과장하지 않았는가?

## 검증 명령

```sh
node artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/check_input_contract_examples.cjs
node --test artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/prompt-authoring-evaluation.test.cjs
node --test artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/multi-agent-prompting-evaluation.test.cjs
python3 artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/check_multi_agent_candidate_coverage.py
python3 artifacts/loop-architecture/components/adaptive-execution-control/algorithms/hold-resolution-routing/tests/test_implementation.py
python3 artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py
node --test artifacts/loop-architecture/compositions/spec/scripts/test_loop_architecture_compositions.cjs
```

이 검증은 schema와 선언된 semantic invariant만 증명한다. 실제 prompt의
사실성, runtime adapter 생산, mode 선택의 수용, effect 실행, integration,
settlement를 증명하지 않는다.
