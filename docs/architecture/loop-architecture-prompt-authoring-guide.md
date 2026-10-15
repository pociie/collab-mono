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

## 예제 pack 읽는 순서

1. `prompt-work-request.v2.minimal.example.json`: 가장 작은 완전한 단일 경계.
2. `prompt-work-request.v2.bounded-loop.example.json`: 유한 반복, rollback,
   material-change 조건이 있는 경우.
3. `prompt-work-request.v2.example.json`: 호환성과 source contract를 함께
   설명하는 풍부한 예제.
4. `prompt-authoring-evaluation-suite.v1.json`: 원문 대신 runtime fixture ref와
   기대 decision을 가진 typical/negative suite.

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
- 반복에는 checkpoint, retry limit, unchanged-blocker stop이 있는가?
- destructive/external effect의 target, authorization, recovery가 분리되어 있는가?
- prompt 원문, transcript, private reasoning, credential을 tracked artifact에
  넣지 않았는가?
- 최종 completion을 delivery나 checker 통과 하나로 과장하지 않았는가?

## 검증 명령

```sh
node artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/check_input_contract_examples.cjs
node --test artifacts/loop-architecture/compositions/default-ai-execution-control/evaluation/prompt-authoring-evaluation.test.cjs
node --test artifacts/loop-architecture/compositions/spec/scripts/test_loop_architecture_compositions.cjs
```

이 검증은 schema와 선언된 semantic invariant만 증명한다. 실제 prompt의
사실성, runtime adapter 생산, mode 선택의 수용, effect 실행, integration,
settlement를 증명하지 않는다.
