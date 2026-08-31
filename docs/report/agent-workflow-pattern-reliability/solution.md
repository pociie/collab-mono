# Agent Workflow Pattern Reliability Solution Report

## 1. 작업 결과

이번 작업은 P0 운영 상태를 변경하지 않고, 관찰된 문제를 이후 작업에서 반복
검증할 수 있는 report-only 엔지니어링 계약으로 전환했다.

구현 결과는 다음과 같다.

1. 상세 문제 보고서에 Orca/Codex/worktree 관찰 모집단, 패턴 사례, handoff 실패,
   state convergence 결함, token/time join 한계를 기록했다.
2. 외부 공식 자료와 로컬 owner contract를 교차 검증해 재사용 가능한 패턴 선택·평가
   지식을 `artifacts/knowledge`에 발행했다.
3. Collab 환경의 구체적인 운영 절차를 `docs/reference`에 Projection으로 발행했다.
4. pre-route workflow resolution에 5단계 pattern lifecycle, 패턴별 최소 증거,
   handoff receipt chain, accepted-outcome cost join을 추가했다.
5. operational observability package에
   `workflow-pattern-observation/v1` schema, semantic checker, example, 14개 회귀 테스트,
   9개 metric을 추가했다.
6. 세 개의 실행 phase 문서와 roadmap를 작성하고 각 phase의 scope, stop/HITL,
   settlement, validation, retry/replan 계약을 분리했다.

이 결과는 현재 runtime을 자동 수정하거나 기존 상태를 정리하지 않는다. 대신 향후
작업이 “패턴을 사용했다”, “완료됐다”, “비용 효율이 좋다”고 주장하기 전에 필요한
증거를 기계적으로 점검한다.

## 2. 문제와 구현 제어의 대응

| 문제 ID                              | 구현 제어                                                                                    | 현재 강도                  | 남은 runtime 작업                                     |
| ------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------- |
| PRB-WPR-001 pattern lifecycle 축약   | `selected → activated → completed → accepted → converged` 상태와 순서 검증                   | report-only semantic check | runtime event envelope에 stable execution ref 주입    |
| PRB-WPR-002 completion delivery 불신 | capability, idempotency, send, ack, reconciliation, fallback 필드와 거부 조건 검증           | report-only record/check   | Orca adapter의 durable delivery/retry/ack 구현        |
| PRB-WPR-003 state projection 비수렴  | phase/Run/Task/worktree/contribution/PR/Delivery/settlement projection과 lifecycle join 검증 | report-only check          | canonical convergence projector 및 lifecycle writer   |
| PRB-WPR-004 usage/outcome join 단절  | 9개 join edge와 exact/partial/unavailable 상태; partial 비용 귀속 거부                       | report-only check          | Codex session↔Dispatch correlation 및 billing adapter |
| PRB-WPR-005 nested 비용 이중계상     | `root_total` 또는 `exclusive_assignment` 강제, 혼합 합산 금지                                | contract/check             | exporter의 allocation-aware aggregation               |
| PRB-WPR-006 동적 패턴 최소 증거 부재 | 6개 패턴별 binding semantic validation                                                       | report-only check          | runtime에서 각 binding receipt 생성                   |
| PRB-WPR-007 baseline 부재            | baselineRef, expected benefit, rejected candidates, selection reason                         | report-only contract       | 반복 cohort 및 counterfactual evaluation 운영         |

## 3. 에이전트 아키텍처 운영 모델

### 3.1 패턴 다양성이 목표가 아닌 이유

패턴 카탈로그를 풍부하게 만든다는 것은 모든 패턴의 사용 빈도를 높인다는 뜻이
아니다. multi-agent는 호출 수, 컨텍스트 복제, 합성, lifecycle, 권한, 실패 면을
증가시킨다. 공식 지침도 요구를 안정적으로 만족하는 가장 낮은 복잡도에서 시작하고,
복잡성 증가가 latency/cost/performance tradeoff를 정당화할 때만 확장하라고 권고한다.

따라서 운영 목표는 다음과 같다.

- 패턴 다양성: 목표 아님
- evidence-signal과 패턴의 적합성: 목표
- accepted outcome과 convergence: 목표
- 동일 acceptance criteria 기준의 비용·시간·품질 개선: 목표
- 동적 패턴을 선택하지 않은 이유의 기록: 목표

`expert_pool`, `supervisor`, `hierarchical_delegation` 사용률이 낮더라도 대부분의
작업이 사전 분해 가능한 bounded pipeline이라면 정상이다. 반대로 capability route,
동적 작업 분해, 다단계 ownership이 필요한데도 단순 pipeline으로 억지 실행했다면
pattern mismatch다.

### 3.2 6개 패턴의 선택과 인정 기준

| 패턴                      | 선택 신호                                          | 활성 인정                                                   | 완료 인정                                                             | 피해야 할 상황                                              |
| ------------------------- | -------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------- |
| `pipeline`                | 단계 B가 A output에 의존                           | 2개 이상 ordered stage와 output→input edge                  | 모든 stage output과 terminal contract                                 | 독립 lane을 불필요하게 직렬화                               |
| `fan_out_fan_in`          | 독립 기준/컴포넌트 분석                            | 공통 input, 2개 이상 lane, aggregation rule                 | 모든 packet이 fan-in에서 accepted/rejected/deferred/unresolved로 처리 | 공유 writer, 높은 컨텍스트 복제, 합성 비용 우위 없음        |
| `expert_pool`             | 입력별 최적 capability가 다름                      | 후보 2개 이상, 선택/거절 이유, selected capability          | 선택 specialist output acceptance와 비선택 lane 미실행                | 처음부터 route가 확정되거나 specialist 경계가 가짜          |
| `generator_validator`     | 정량 criteria로 개선 가능한 산출물                 | 분리된 generator/validator, criteria, revision limit        | exact attempt acceptance 또는 bounded reject/blocked close            | validator가 독립적이지 않거나 feedback이 실행 가능하지 않음 |
| `supervisor`              | subtask가 실행 중 동적으로 발견/재배치됨           | dynamic assignment, worker cap, Task contract, interruption | 모든 assigned output 합성 및 resource settlement                      | 정적 Task DAG로 충분하거나 lifecycle adapter 불안정         |
| `hierarchical_delegation` | 자연스러운 domain/functional ownership이 여러 단계 | 2단계 이상 owner/boundary/local synthesis/escalation        | level별 local fan-in 후 final synthesis와 settlement                  | 파일 수만 많고 ownership 계층이 없거나 공유 상태 충돌       |

### 3.3 현재 관찰 사례의 재분류

- task-root topology 사례는 `pipeline` primary 안에
  `fan_out_fan_in`과 `generator_validator`가 중첩된 실행이다. 각 패턴의 output
  contract가 확인되므로 실행 존재는 인정된다.
- Backend Phase 2는 독립 writer/read-only lane, integration owner, validator가
  확인되는 pipeline/fan-in 실행이다.
- Phase 3A의 capability reviewer 후보와 Issue amendment의 coordinator/worker 형태는
  각각 expert-pool/supervisor와 닮았지만 pattern-specific binding이 없어 실행으로
  인정하지 않는다.
- worktree tree와 Task parent relation은 hierarchy가 아니다. area owner와 level별
  synthesis가 없으므로 hierarchical-delegation 실행으로 인정하지 않는다.

이 엄격한 분류는 미사용 패턴을 실패로 만들지 않는다. `unmeasured`, `not selected`,
`selected but not activated`, `activated failure`를 서로 분리한다.

## 4. Pattern lifecycle과 completion 의미

### 4.1 상태 모델

```text
evidence signal
    │
    ▼
 selected ── pattern-specific binding 없음 ──> not_activated
    │
    ▼
 activated ── output contract 미충족 ────────> incomplete/blocked
    │
    ▼
 completed ── validator reject ──────────────> rejected/partial
    │
    ▼
 accepted ── projection/settlement 미수렴 ──> pending/diverged
    │
    ▼
 converged
```

상태 간 의미는 단방향이다.

- Task 생성은 activation이 아니다.
- terminal 또는 `input_accepted`는 instruction 실행이 아니다.
- `worker_done`은 output completion이 아니다.
- output completion은 acceptance가 아니다.
- validation acceptance는 integration/PR/settlement convergence가 아니다.

checker는 이후 상태가 앞 상태 없이 선언되면 실패한다. accepted output에는
validation ref가 필요하며, converged에는 core projection terminal 상태와 lifecycle
join exact가 필요하다.

### 4.2 patternExecutionRef

향후 adapter는 모든 관련 event와 artifact에 동일한 opaque
`patternExecutionRef`를 전달해야 한다. 이 값은 다음을 대체하지 않는다.

- objective revision
- phase id/revision/digest
- Run, Task, Dispatch identity
- contribution/commit/tree identity
- acceptance/Delivery/settlement identity

대신 이들을 한 실행 cohort로 join하는 correlation key다. metric dimension에는 넣지
않고 high-cardinality trace/observation source ref에 둔다.

## 5. handoff 전송 신뢰성 개선

### 5.1 기존 문제

handoff 내용은 최근 표본에서 대체로 좋았다. commit/tree, 경로, 금지 효과, 검증,
완료 신호가 대부분 포함됐다. 그러나 `worker_done` 571건 중 179건이 capability
문제로 거부됐다. 내용 품질 개선만으로는 해결되지 않는다.

### 5.2 새 receipt chain

각 handoff는 아래를 별도 사실로 기록한다.

| 단계               | 필드/증거                                       | 실패 의미                              |
| ------------------ | ----------------------------------------------- | -------------------------------------- |
| intent             | `handoffRef`, `idempotencyKeyRef`, exact target | 목적/중복 제어 불명확                  |
| capability binding | `targetCapabilityRef`                           | 잘못되거나 stale한 Dispatch capability |
| payload            | bounded `payloadRef`, revision/digest           | 컨텍스트 또는 output identity 손실     |
| send               | accepted/rejected/unknown                       | sender 시도와 transport 수락 분리      |
| acknowledgement    | acknowledged/not/unknown                        | receiver/coordinator가 보았는지 분리   |
| reconciliation     | reconciled/not/not-required/unknown             | canonical Task/phase 반영 분리         |
| fallback           | `fallbackRef`                                   | 거부/unknown 후 복구 경로              |

완료를 주장하는 handoff가 rejected/unknown이면 checker는 같은 output의 reconciled
receipt와 fallback을 요구한다. accepted send라도 ack가 없고 reconciliation도 없으면
completion을 지지할 수 없다.

### 5.3 runtime 구현 제안

후속 Orca adapter는 다음 state machine을 구현하는 것이 적절하다.

```text
prepared -> send_accepted -> acknowledged -> reconciled
        \-> send_rejected -> fallback_pending -> reconciled|failed
        \-> unknown ------> probe_once -------> reconciled|failed
```

- idempotency key는 `(dispatch, output digest, instruction revision, signal kind)`에서
  안정적으로 생성한다.
- capability rejection은 동일 fingerprint로 무한 retry하지 않는다.
- 한 번의 capability refresh 또는 bounded probe 후 coordinator-only/HITL fallback을
  선택한다.
- inbox replay와 duplicate delivery는 같은 idempotency key로 합친다.
- terminal polling은 liveness 보조 수단이며 acknowledgement 대체 수단이 아니다.

이번 작업은 이 runtime state machine을 실행하거나 배포하지 않았다.

## 6. phase/Run/Task/worktree/PR 최종 수렴

### 6.1 수렴 축

새 record는 모든 실행에 다음 projection을 요구한다.

- phase
- Run
- Task 집합
- worktree
- contribution
- pull request
- Delivery
- resource settlement

각 projection은 `stateClass`, provider state, revision ref, observedAt, source refs를
가진다. local-only delivery에서 PR은 `not_applicable`일 수 있다. draft/merged PR
delivery mode에서는 PR도 terminal이어야 한다.

### 6.2 수렴 판정

`converged`는 다음이 모두 참일 때만 유효하다.

1. pattern outcome이 accepted다.
2. phase/Run/Task/worktree/Delivery/settlement이 terminal이다.
3. 적용 가능한 다른 projection에 nonterminal/unknown이 없다.
4. phase→Run→Task→Dispatch와 Task→acceptance→contribution→Delivery→settlement
   lifecycle join이 exact다.
5. PR delivery mode라면 PR projection이 terminal이다.

이 조건은 worktree comment/status를 canonical state로 승격하지 않는다. comment와
roadmap은 canonical transition/observation에서 다시 투영되는 view다.

### 6.3 장기적으로 필요한 projector

후속 implementation은 read-only convergence projector를 먼저 만든다.

1. 각 owner source에서 revision-bound fact를 읽는다.
2. objective/phase/pattern execution key로 join한다.
3. missing, stale, conflicting projection을 reason code로 분류한다.
4. `converged`, `pending`, `diverged`, `unknown`만 출력한다.
5. lifecycle mutation은 하지 않는다.
6. shadow cohort에서 false-positive와 missed convergence를 검토한다.
7. 별도 lifecycle hardening 승인 후에만 gate 또는 reconciliation 요청으로 승격한다.

## 7. 토큰·시간·accepted outcome 연결

### 7.1 필수 join chain

비용 효율 지표의 최소 chain은 다음과 같다.

```text
usage -> session -> Dispatch -> Task -> phase revision
      -> pattern execution -> acceptance -> contribution -> delivery/settlement
```

구현된 record는 이를 9개 edge로 분리한다.

1. `phaseRun`
2. `runTask`
3. `taskDispatch`
4. `dispatchSession`
5. `sessionUsage`
6. `taskAcceptance`
7. `acceptanceContribution`
8. `contributionDelivery`
9. `deliverySettlement`

각 edge는 exact/partial/unavailable/not-applicable, matched/eligible count, source ref를
가진다. exact는 `matched == eligible > 0`, partial은 `matched < eligible`이어야 한다.

### 7.2 비용 귀속 차단

`attributionState=exact`에는 적어도 phaseRun, runTask, taskDispatch,
dispatchSession, sessionUsage, taskAcceptance가 exact여야 한다. 그렇지 않으면
checker는 attributable token과 cost를 거부한다. raw/aggregate usage가 있어도
accepted-outcome 비용으로 표현하지 않는다.

이 규칙 때문에 현재 70억 token 관찰치는 운영량 또는 join-gap 설명에는 사용할 수
있지만 패턴 비용 비교에는 사용할 수 없다.

### 7.3 시간 분리

향후 timestamp adapter는 최소한 다음 duration을 분리해야 한다.

- wall: objective/phase pattern activation부터 outcome 또는 convergence까지
- queue: assignment 준비부터 worker start까지
- worker: 실제 worker active interval의 합
- validation: candidate 제출부터 acceptance/rejection receipt까지
- fan-in wait: 마지막 필수 packet 전 또는 fan-in owner 대기
- external blocked: 선언된 외부 blocker 대기
- settlement: acceptance/delivery 후 resource terminal settlement까지

병렬 실행에서는 worker seconds의 합이 wall seconds보다 클 수 있다. 두 값을
대체하거나 더하지 않는다.

### 7.4 nested pattern allocation

두 가지 view만 허용한다.

- `root_total`: 전체 objective/phase 실행의 end-to-end 비용을 primary pattern에 한 번
  기록하고 nested는 구조/품질 dimension으로만 사용한다.
- `exclusive_assignment`: usage/worker interval을 겹치지 않는 component execution에
  하나씩 배분한다.

운영 dashboard가 두 view를 함께 제공할 수는 있으나 총비용을 계산할 때 합치면 안
된다.

## 8. 새 metric과 계산 규칙

metric catalog에 다음 항목을 추가했다.

| Metric                                              | 분자 / 분모 또는 값                                                                    | 사용 조건                                    |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------- |
| `coordination.pattern_activation_ratio`             | activated selected executions / selected executions                                    | pattern selection evidence coverage가 알려짐 |
| `coordination.completion_delivery_acceptance_ratio` | accepted 또는 reconciled completion deliveries / completion intents                    | idempotency 기준 중복 제거                   |
| `quality.pattern_selection_evidence_coverage_ratio` | selection packet이 완전한 executions / selected executions                             | baseline, reasons, expected benefit 포함     |
| `quality.pattern_output_contract_coverage_ratio`    | required output/aggregation/validation refs가 완전한 executions / activated executions | 패턴별 contract 적용                         |
| `quality.pattern_accepted_outcome_ratio`            | accepted executions / activated executions                                             | 같은 objective revision cohort               |
| `quality.pattern_convergence_ratio`                 | converged executions / accepted executions                                             | 모든 적용 projection 관찰                    |
| `quality.pattern_join_coverage_ratio`               | matched refs / eligible refs                                                           | link_kind별 표시                             |
| `flow.accepted_outcome_wall_seconds`                | activation→acceptance/convergence wall distribution                                    | accepted cohort, clock quality 표시          |
| `cost.accepted_outcome_worker_seconds`              | accepted outcome에 귀속된 worker-second distribution                                   | exact execution/outcome join                 |

기존 `cost.accepted_criterion_token_count`, tool call, cost minor metric은
`architecture_pattern` dimension을 사용할 수 있지만, 새 exact join 규칙을 만족해야
한다.

### 8.1 함께 표시해야 하는 guardrail

어떤 패턴 비교도 다음을 같이 보여야 한다.

- sample count와 포함/제외 기준
- primary/nested allocation policy
- source completeness와 join coverage
- median, p90/p95, maximum; 평균 단독 금지
- acceptance criteria revision
- first-pass validation과 rework amplification
- aborted/blocked/unknown outcome
- clock quality와 pricing revision

### 8.2 금지한 metric 사용

- pattern 다양성 목표
- partial join에서 패턴 비용 산출
- primary와 nested 비용 중복 합산
- Task/terminal 수로 개인 생산성 순위 계산
- activity만으로 품질 또는 completion 추론
- 동일하지 않은 모집단의 provider/model/pattern 순위 비교

## 9. 구현된 검증 계약

### 9.1 schema

`workflow-pattern-observation.schema.json`은 다음 top-level 경계를 고정한다.

- exact objective/phase scope
- opaque source refs와 data quality
- 하나 이상의 pattern execution
- sensitive-data 금지와 high-cardinality 외부화
- `authorityEffect: none`

schema의 `bindings`는 패턴별 확장을 허용하고, semantic checker가 현재 6개 패턴의
의미 규칙을 검증한다. 이 분리는 JSON structure와 evolving pattern semantics를
독립적으로 관리하기 위한 것이다.

### 9.2 semantic checker

checker는 다음을 실패 처리한다.

- primary/nested pattern 중복 또는 알 수 없는 패턴
- selection 없이 activation, activation 없이 completion, completion 없이 acceptance
- accepted output인데 validation ref 없음
- pattern-specific 최소 binding 없음
- fan-in packet/lane mismatch
- pipeline stage output→input 단절
- expert 후보/선택/거절 불완전
- supervisor dynamic assignment 또는 cap/interruption/aggregation 없음
- hierarchy level/local synthesis/escalation 없음
- rejected/unknown completion handoff의 reconciliation/fallback 없음
- converged인데 core projection이 nonterminal/unknown
- exact join count 불일치
- incomplete join에서 attributable token/cost 출력
- raw prompt, transcript, terminal handle 등 민감 필드
- `authorityEffect`가 `none`이 아님

### 9.3 example

sanitized example은 실제 대표 topology 실행 형태를 재현한다.

- primary pipeline
- nested fan-out/fan-in과 generator-validator
- 2개 mapper packet fan-in
- 3번째 attempt acceptance
- local-only delivery의 PR not-applicable
- lifecycle convergence exact
- Dispatch/session/usage join partial
- 따라서 wall time은 파생 가능하지만 token/cost attribution은 unavailable

이 예시는 현재 관측 한계를 숨기지 않는 것이 핵심이다.

## 10. 운영 적용 절차

### Stage A — pre-route

1. acceptance criteria와 simplest viable baseline을 적는다.
2. evidence signal로 primary/nested pattern 후보를 고른다.
3. 선택 및 거절 이유, expected benefit, budget/stop threshold를 적는다.
4. pattern-specific binding을 채운다.
5. Orca worker가 필요하면 단일 placement/input/completion smoke를 수행한다.
6. 실패 fingerprint가 같으면 fan-out하지 않고 fallback 또는 HITL로 간다.

### Stage B — execution

1. 하나의 `patternExecutionRef`를 phase revision에 바인딩한다.
2. 모든 Task/Dispatch/session/role artifact가 그 ref를 전달한다.
3. handoff마다 receipt chain을 기록한다.
4. worker completion이 아닌 output contract로 completed를 판단한다.
5. bounded revision/worker/context budget을 지킨다.

### Stage C — acceptance와 convergence

1. validator가 exact candidate/output ref를 검증한다.
2. acceptance receipt를 contribution과 연결한다.
3. worktree/PR/Delivery/settlement projection을 읽는다.
4. checker가 converged claim을 검증한다.
5. mutable view는 canonical transition/observation에서 다시 투영한다.

### Stage D — observation

1. high-cardinality trace record를 보존 경계 안에 둔다.
2. metric catalog로 bounded aggregate를 만든다.
3. exact join이 아니면 coverage와 limitation만 낸다.
4. baseline과 같은 acceptance criteria의 cohort를 비교한다.
5. signal은 owner에게 전달하되 lifecycle을 직접 바꾸지 않는다.

## 11. runtime/engineering 후속 계획

### 11.1 P1: correlation envelope

Owner: Orca/Codex runtime adapter owners

- objectiveRevisionRef, phase id/revision/digest, patternExecutionRef,
  Task/Dispatch ref를 start/turn/tool/handoff/completion/usage event에 전달
- provider ID를 local semantic identity와 분리
- replay/idempotency와 clock source 정의
- raw prompt 없이 input/output digest와 bounded reason code만 보존
- schema compatibility 및 old-event partial join adapter 제공

Acceptance: representative cohort에서 session↔Dispatch↔Task join coverage를 측정하고
누락이 reason-coded다.

### 11.2 P2: completion delivery normalization

Owner: orchestration lifecycle owner

- completion intent store와 idempotency key
- capability refresh/probe 1회 제한
- send/ack/reconciliation receipt
- rejected/unknown fallback state
- replay-safe coordinator acknowledgement
- duplicate Task 방지와 no-progress fingerprint 연동

Acceptance: completion delivery acceptance/reconciliation ratio가 안정적으로 계산되고,
동일 rejection fingerprint가 fan-out을 생성하지 않는다.

### 11.3 P3: convergence projector

Owner: post-completion reconciliation owner

- phase/Run/Task/worktree/contribution/PR/Delivery/settlement read adapters
- objective/phase revision conflict detection
- terminal-compatible state vocabulary
- projection freshness/lag 측정
- report-only divergence output과 owner routing

Acceptance: accepted sample에서 false convergence 0건, unknown 이유 100% 분류를
shadow review로 확인한다. 숫자는 promotion 전 표본 설계에 따라 재승인한다.

### 11.4 P4: usage/cost adapter

Owner: operational observability and billing adapter owners

- cumulative counter와 delta semantics 구분
- model, service tier, cache bracket, currency, pricing revision join
- turn abort/compaction/tool-call reason taxonomy
- wall/worker/queue/validation/fan-in interval 생성
- allocation-aware pattern aggregate

Acceptance: token/cost sample이 provider receipt와 재현 가능하며 partial join에서 비용
지표가 나오지 않는다.

### 11.5 P5: pattern evaluation cohort

Owner: agent-operation and engineering operating-model owners

- 동일 acceptance criteria의 baseline과 candidate cohort
- 사전 정의된 quality/latency/cost/safety hypothesis
- sample size와 exclusion policy
- nested pattern allocation
- validator independence/correlation 기록
- outcome별 confidence interval과 long-tail 보고

Acceptance: 패턴 변경 결정이 activity count가 아니라 accepted outcome, convergence,
cost, quality evidence를 사용한다.

## 12. promotion 단계와 guardrail

### 12.1 단계

| 단계                    | 기능                                    | 허용                               |
| ----------------------- | --------------------------------------- | ---------------------------------- |
| 0 contract              | schema/checker/example                  | 현재 완료, local validation만      |
| 1 shadow                | runtime event를 read-only record로 변환 | 상태 변경 없음                     |
| 2 report                | aggregate dashboard와 limitation 표시   | decision support만                 |
| 3 advisory              | owner에게 typed recommendation          | 자동 retry/stop/accept 없음        |
| 4 enforcement candidate | false-positive, rollback, runbook 검토  | 별도 lifecycle hardening/HITL 필요 |

### 12.2 promotion 전 검토 항목

- source completeness와 join coverage가 decision 용도에 충분한가?
- rejected/unknown delivery가 silent success로 변환되지 않는가?
- convergence projector가 owner state를 오해하지 않는가?
- metric이 개인/agent 생산성 ranking이나 pattern diversity quota로 오용되지 않는가?
- partial billing data가 정확한 비용으로 표시되지 않는가?
- schema/version 변경에 backward-compatible adapter 또는 명시적 unavailable이 있는가?
- false-positive 대응과 rollback이 준비됐는가?

초기 목표치는 shadow baseline에서 제안해야 한다. 예를 들어 cost efficiency를
actionable하게 만들기 전에 해당 cohort의 required join을 모두 exact로 요구하는 것은
계약 규칙이다. 반면 95%/99%와 같은 운영 SLO는 표본과 business risk를 검토한 뒤 owner가
결정해야 하며 이 보고서가 임의로 hard gate로 만들지 않는다.

## 13. 이 작업 자체의 운영 방식

이 구현은 현재 integration checkout의 다른 writer 변경을 발견한 뒤 별도 Orca child
worktree에서 수행했다. 기존 dirty path를 수정하거나 P0 worktree/terminal을 정리하지
않았다.

실행 패턴은 `local_coordinator_only` surface의 deterministic pipeline이었다.

1. contract와 상태 조사
2. 로그 재집계 및 대표 패턴 판정
3. 공식 외부 자료 교차 검증
4. problem/knowledge/reference/phase plan 작성
5. schema/checker/test 구현
6. validation과 solution publication

이번 slice는 한 owner가 충돌 없이 수행할 수 있고 source writer fan-out의 기대 이익이
작았으므로 새로운 multi-agent fan-out을 만들지 않았다. 이는 새 원칙인
“패턴 다양성을 목표로 하지 않고 가장 단순한 안정적 형태를 선택”한 사례다.

## 14. 변경 산출물

### 진단과 계획

- `docs/report/agent-workflow-pattern-reliability/problem.md`
- `docs/plan/agent-operation/workflow-pattern-reliability-observability/00-roadmap.md`
- phase 10/20/30 execution plan

### 지식과 프로젝트 참조

- `artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md`
- `docs/reference/operations/agent-workflow-pattern-reliability-and-observability.md`
- 두 knowledge index와 artifact routing 업데이트

### owner contract

- `artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md`
- operational observability README, schema, metric catalog, checker, test,
  example
- loop architecture registry와 required-file/check documentation

## 15. 검증 결과

다음 focused validation은 작성 시점에 통과했다.

- workflow-pattern semantic test: 14 tests
- strict workflow-pattern example check
- existing operational-observation test: 9 tests
- workflow-pattern JSON schema AJV compile/example validation
- loop architecture check: issues 0, warnings 0
- artifact knowledge fitness
- project reference knowledge fitness
- harness phase-plan fitness
- `git diff --check`
- `npm run fitness`: governance fitness, strict module documentation,
  plugin-runtime contract와 Turbo 진입점 통과

Turbo는 package-level `fitness` Task가 등록되지 않아 `0 successful, 0 total` warning을
출력했다. 이는 이번 변경의 focused checker나 governance 실패가 아니지만, 전체 fitness
명령이 package source validation을 실제 수행했다고 오해하면 안 되는 기존 관측 공백이다.
이번 slice의 산출물은 위 focused test와 loop/documentation/harness check에서 별도로
검증했다.

## 16. 남은 한계

- 구현된 계약은 runtime event를 자동 생성하지 않는다.
- 현재 과거 로그는 stable correlation key가 없어 완전한 pattern cohort로 backfill할 수
  없다.
- 대표 사례의 패턴 판정은 output-contract 수동 검토이며 전체 완수율이 아니다.
- 비용은 billing receipt와 join되지 않아 추정 범위를 성과 지표로 쓰지 않는다.
- schema `bindings`의 구조 확장성은 유지하고 현재 여섯 패턴의 의미는 semantic checker가
  검증한다. 새로운 패턴은 vocabulary, binding rule, fixtures, metric allocation을 함께
  추가해야 한다.
- runtime hard gate, 자동 retry, resource release, status projection write는 의도적으로
  구현하지 않았다.

## 17. 최종 판단

이전 운영은 패턴 선택과 역할 분리 자체는 양호했지만, completion delivery와 최종
수렴, usage-to-outcome join이 약해 실행 품질을 비용·성과 관점에서 운영할 수 없었다.
이번 변경은 그 간극을 하나의 공통 증거 모델로 연결했다.

가장 중요한 변화는 세 가지다.

1. 패턴 이름이나 worker 완료가 아니라 pattern-specific output과 acceptance로 실행을
   인정한다.
2. phase/Run/Task/worktree/PR/Delivery/settlement가 같은 revision에서 닫혀야
   convergence로 인정한다.
3. token과 시간이 accepted outcome까지 exact하게 join되지 않으면 효율 수치를 만들지
   않는다.

이를 shadow observation과 runtime adapter로 이어가면, 향후 엔지니어링 운영은
“많이 실행했는가”가 아니라 “목표 revision의 accepted outcome을 얼마나 안정적으로,
빠르게, 적은 비용으로 수렴시켰는가”를 중심으로 개선할 수 있다.
