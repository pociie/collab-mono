# Agent Workflow Pattern Reliability Problem Report

## 1. 보고 목적과 범위

이 보고서는 2026-08-05부터 2026-08-12까지 관찰한 로컬 Git 상태,
Orca Run/Task/worker/message/worktree 이력, Codex rollout 로그, 선택된 계획과
loop-architecture 계약을 서로 대조해 다음 질문에 답한다.

1. 선택된 에이전트 아키텍처 패턴이 실제 output contract를 만들며 실행됐는가?
2. 작업 완료, 검증 통과, 통합, PR 전달, worker 정리가 한 revision에서 수렴했는가?
3. handoff와 `worker_done` 신호가 유실 또는 거부 없이 전달됐는가?
4. 토큰과 시간이 Task, phase, 패턴, accepted outcome에 귀속되는가?
5. `expert_pool`, `supervisor`, `hierarchical_delegation`이 드문 이유가 결함인지,
   아니면 현재 작업 형태에 맞는 선택인지 구분할 수 있는가?

P0에 열거된 Backend Phase 4, registry/deploy/migration 외부 effect, canonical
backend projection 재작성, terminal 정리, 특정 worktree retire, lifecycle probe
실행은 이 작업의 비범위다. 이 보고서는 그 상태를 변경하지 않고 운영 결함과
개선 계약만 다룬다.

## 2. 결론

패턴 선택과 역할 분리는 대표 실행에서 대체로 양호했다. 그러나 시스템은
`작업이 수행됨`을 잘 관찰하면서도 `선택한 패턴이 같은 objective revision에서
accepted outcome과 최종 수렴을 만들었음`을 증명하지 못한다. 세 결함이 서로
증폭된다.

- 완료 신호 전송은 capability binding에 의존하지만, 발신 성공·수신 승인·Task
  반영·대체 reconciliation을 별도 receipt로 보존하지 않는다.
- phase, Run, Task, Dispatch, worktree, contribution, PR, Delivery, settlement는
  서로 다른 projection에서 갱신되며 하나의 digest-bound convergence record로
  닫히지 않는다.
- Codex usage는 풍부하지만 session에서 Task와 phase, pattern, acceptance로 이어지는
  join chain이 없다. 큰 토큰 수치를 비용 효율로 해석할 수 없다.

따라서 현재 운영의 핵심 문제는 패턴 부족이 아니라 **실행 의미와 관측 의미의
분리**다. 새로운 패턴을 더 자주 사용하도록 독려하는 것만으로는 해결되지 않는다.

## 3. 관찰 방법과 한계

### 3.1 관찰 집합

| 소스               |                                               관찰 집합 | 사용 목적                                        |
| ------------------ | ------------------------------------------------------: | ------------------------------------------------ |
| Orca orchestration |               non-legacy/recovered Run 36개, Task 515개 | Task 상태, 의존성, 결과, duration                |
| Orca message inbox |                                         message 1,521건 | `worker_done`, handoff, capability rejection     |
| Orca worktree      |                       worktree 32개, live terminal 40개 | Git projection, issue/PR/comment/status coverage |
| Codex rollout      |                     파일 436개, 중복 제거 session 363개 | token, turn, compaction, worker time, TTFT       |
| 선택 실행 사례     | topology task-root, Backend Phase 2/3A, Issue amendment | 실제 패턴 output과 실패 형태                     |

원시 transcript, prompt, 개인 정보, mutable terminal handle은 보고서에 복사하지
않았다. 숫자는 로컬 관찰 시점의 파생 snapshot이며 billing 또는 canonical runtime
state가 아니다. 같은 `session_id`가 여러 rollout 파일에 반복돼 session 기준으로
중복 제거했다.

### 3.2 해석 제한

- 패턴은 중첩된다. 한 실행이 `pipeline`이면서 내부에 `fan_out_fan_in`과
  `generator_validator`를 포함할 수 있으므로 단순 합산하면 비용을 중복 계산한다.
- Task spec/result에 stable `patternRef`가 없어서 패턴별 전체 모집단을 정확히 만들 수
  없다. 대표 사례는 수동 분류이며 전체 completion rate로 일반화할 수 없다.
- Codex session과 Orca Dispatch/Task 사이에 안정적인 correlation key가 없다.
  token-per-Task와 token-per-accepted-outcome은 계산 불가다.
- terminal duration은 wall clock이다. active worker time, queue, declared wait,
  validator wait, fan-in wait를 분리하지 못한다.
- 로컬 가격표로 계산한 금액은 모델, service tier, cache bracket, billing receipt가
  완전히 join되지 않아 비용 사실이 아니라 범위 추정치다.

## 4. 정량 상태

### 4.1 Task와 시간

| 지표                     |                값 | 해석                                                              |
| ------------------------ | ----------------: | ----------------------------------------------------------------- |
| Task completed           | 370 / 515 (71.8%) | 완료 상태일 뿐 acceptance 또는 integration 아님                   |
| Task failed              |                54 | capability, input, provider, 검증 실패가 섞임                     |
| Task blocked             |                71 | 외부 blocker와 실행 계약 결함을 분리할 reason taxonomy가 약함     |
| ready/pending            |                20 | 종료되지 않은 상태                                                |
| terminal result coverage | 480 / 495 (97.0%) | 결과 텍스트 존재는 양호하나 output contract ref가 안정적이지 않음 |
| terminal duration 평균   |           1,132초 | long tail 영향이 큼                                               |
| terminal duration 중앙값 |             528초 | 평균과 큰 차이                                                    |
| terminal duration p90    |           1,976초 | queue/wait/active work 분리가 필요                                |
| terminal duration 최대   |          18,510초 | timeout 또는 장기 대기가 성과 시간에 섞임                         |

Task completion 71.8%를 작업 완수율로 사용할 수 없다. 분모에는 탐색, 검증,
교정, 실패한 dispatch가 함께 있고, 분자에는 accepted output이 아닌 worker 완료도
포함될 수 있다. 운영 지표는 최소한 `selected`, `activated`, `completed`, `accepted`,
`converged`를 구분해야 한다.

### 4.2 handoff와 lifecycle 신뢰성

| 지표                   |            값 | 해석                                        |
| ---------------------- | ------------: | ------------------------------------------- |
| `worker_done` 관찰     |         571건 | worker 발신 시도 모집단                     |
| capability 문제로 거부 | 179건 (31.3%) | 발신이 완료됐어도 canonical delivery가 아님 |
| 상세 handoff 표본      |          16건 | 최근 구조화 지시 검토                       |
| digest/commit 포함     |       14 / 16 | 내용 품질은 대체로 양호                     |
| 경로/scope 포함        |       14 / 16 | 소유 범위 전달은 대체로 양호                |
| validation 포함        |       14 / 16 | 검증 지시 대체로 양호                       |
| next/block 포함        |       13 / 16 | 잔여 작업 전달 대체로 양호                  |

문제는 handoff **내용**보다 handoff **전송 상태 모델**에 있다.
`worker_done` 발신 시도와 capability 승인, inbox delivery, coordinator ack, Task 상태
반영, 대체 reconciliation이 서로 다른 사건인데 하나의 완료로 취급된다. 31.3% 거부
비율은 completion event를 신뢰할 수 없는 수준이며, polling이나 terminal 추정으로
복구하면 토큰과 시간이 다시 증가한다.

### 4.3 worktree와 delivery projection

| 지표                  |      값 | 해석                                              |
| --------------------- | ------: | ------------------------------------------------- |
| worktree              |    32개 | 같은 저장소 관찰 집합                             |
| completed             |    24개 | Orca status projection                            |
| in-progress/in-review |     8개 | source 및 delivery 의미와 분리됨                  |
| live terminal         |    40개 | 모든 worktree에 하나 이상 존재                    |
| issue link coverage   |  5 / 32 | objective join이 희박함                           |
| PR link coverage      |  7 / 32 | accepted contribution과 delivery join이 희박함    |
| comment coverage      | 27 / 32 | comment는 mutable projection이며 authority가 아님 |

`worktree completed`와 terminal 생존, PR 존재, integration acceptance, resource
settlement가 동시에 참일 필요가 없다. 이 때문에 phase/Run/Task/worktree/PR 상태의
최종 수렴 판정은 불량이다.

### 4.4 Codex usage와 시간

| 지표                              |                      값 | 제한                                               |
| --------------------------------- | ----------------------: | -------------------------------------------------- |
| unique session                    |                     363 | rollout 파일 436개를 session id로 중복 제거        |
| input token                       |           7,051,548,119 | 누적 usage counter 의미와 모델별 pricing join 필요 |
| cached input                      |   6,884,386,304 (97.6%) | cache hit이 곧 가치 생산은 아님                    |
| uncached input                    |             167,161,815 | accepted outcome에 귀속 불가                       |
| output token                      |              19,429,414 | Task/phase/pattern join 불가                       |
| reasoning token                   |               5,970,222 | provider usage semantics에 종속                    |
| total token                       |           7,070,977,533 | session별 cumulative counter를 중복 제거한 파생값  |
| session 평균                      |              19,479,277 | heavy-tail과 장기 session 영향                     |
| session 중앙값                    |               3,264,410 | 평균 단독 사용 금지                                |
| session p90                       |              22,483,017 | context compaction 및 반복 관찰 영향               |
| task started / complete           |           1,465 / 1,299 | Orca Task와 동일 모집단이 아님                     |
| turn aborted                      | 107 (started 대비 7.3%) | abort reason taxonomy와 outcome join 필요          |
| context compacted                 |                   1,140 | started turn 대비 약 77.8%, 재독해 비용 위험       |
| completed-turn worker time        |               205.4시간 | 병렬 합산이며 wall time과 다름                     |
| turn duration 평균 / 중앙값 / p90 | 569초 / 228초 / 1,089초 | accepted outcome과 연결되지 않음                   |
| TTFT 평균 / 중앙값 / p90          |  7.0초 / 4.4초 / 12.5초 | 모델·tier·tool-init 분리가 필요                    |

로컬 가격표를 적용한 추정 범위는 약 4,828~9,368 USD였지만 billing fact로 사용할 수
없다. cache bracket, model, service tier와 accepted outcome join이 없기 때문이다.
현재 관측은 “얼마나 많은 계산이 있었는가”에는 강하지만 “그 계산이 어떤 accepted
criterion을 만들었는가”에는 약하다.

## 5. 실제 패턴 사용 평가

### 5.1 인정 가능한 대표 사례

| 실행                    | 관찰 패턴                                                           | 결과                                                                 |         시간 | token 귀속 |
| ----------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- | -----------: | ---------- |
| task-root topology 정리 | primary `pipeline`, nested `fan_out_fan_in` + `generator_validator` | 9/9 Task 완료, 두 차례 validator reject 후 accept 및 integration     | 약 49분 wall | 불가       |
| Backend Phase 2         | primary `pipeline`, nested `fan_out_fan_in` + 독립 validator        | 5/5 Task 완료, writer 2개와 read-only contract lane fan-in 후 accept | 약 44분 wall | 불가       |

첫 사례는 공통 evidence packet, 독립 mapper output, writer, validator rejection,
correction, acceptance, integration 순서가 확인된다. 두 번째 사례도 독립 ownership과
integration owner, validator가 구분된다. 따라서 세 패턴의 **실행 사례**는 인정할
수 있다. 다만 전체 패턴별 completion rate는 계산할 수 없다.

### 5.2 패턴별 판정

| 패턴                      | 현재 판정   | 근거                                                                                                         | 성과 측정 상태                               |
| ------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `pipeline`                | 실제 활용   | phase와 writer→validator→integration 순서                                                                    | 대표 wall time만 가능                        |
| `fan_out_fan_in`          | 실제 활용   | 독립 review/write lane과 fan-in owner                                                                        | worker 합산/critical path 분리 불가          |
| `generator_validator`     | 실제 활용   | reject→bounded correction→accept                                                                             | reject count는 보이나 token/rework 귀속 불가 |
| `expert_pool`             | 실행 미입증 | specialist 후보 또는 capability review는 있었으나 후보 집합, 선택 이유, 비선택 lane 미실행 증거가 없음       | 모집단 없음                                  |
| `supervisor`              | 실행 미입증 | coordinator/worker 형태는 있으나 동적 assignment, worker cap, interruption, synthesis가 하나의 record에 없음 | 모집단 없음                                  |
| `hierarchical_delegation` | 실행 미입증 | worktree lineage나 Task parent가 존재해도 다단계 ownership과 각 단계 local synthesis를 증명하지 못함         | 모집단 없음                                  |

### 5.3 미사용 패턴이 적은 이유

1. **현재 작업이 대부분 사전 분해 가능하다.** 파일 경로와 validation이 명확해
   deterministic pipeline과 bounded parallel lane이 더 단순하고 저렴하다.
2. **역할 이름과 실행 패턴을 혼동한다.** specialist가 있다는 이유만으로
   `expert_pool`, coordinator가 있다는 이유만으로 `supervisor`라고 기록할 수 없다.
3. **runtime capability가 동적 패턴의 전제보다 약하다.** `worker_done` 거부, MCP
   initialization stall, input accepted 후 미실행, provider OAuth 실패, stale handle은
   동적 재배치와 계층적 위임의 실패면을 키운다.
4. **output contract가 세 패턴에만 구체적이다.** fan-in packet과 validator receipt는
   정의돼 있지만 expert 후보/route receipt, supervisor assignment ledger,
   hierarchy별 local synthesis receipt는 표준화되지 않았다.
5. **비용·성과 관측이 없어서 복잡성의 정당화를 할 수 없다.** 단순 패턴보다 나은지
   측정할 baseline과 accepted-outcome 단위가 없다.
6. **계층화할 만큼 안정적인 ownership 경계가 드물다.** repository reorganization과
   shared worktree ownership 충돌 상황에서 hierarchy는 컨텍스트 손실과 통합 충돌을
   늘릴 수 있다.

이는 패턴 다양성 부족 자체가 결함이라는 뜻이 아니다. 외부 지침도 multi-agent가
latency, cost, failure mode를 추가하므로 요구를 충족하는 가장 낮은 복잡도를 쓰고,
parallel은 독립성 및 aggregation, hierarchy는 자연스러운 domain/functional
decomposition이 있을 때 선택하라고 권고한다.

## 6. 원인 분석

### PRB-WPR-001 — 패턴 lifecycle이 이름 하나로 축약됨

- 증상: plan에 패턴명이 있으면 실행으로 오인하거나 Task completion을 패턴 성공으로
  집계한다.
- 직접 원인: `selected`, `activated`, `completed`, `accepted`, `converged` 상태가 없다.
- 구조 원인: pre-route는 selection/output contract를 설명하지만 실행 후 pattern
  observation record와 join policy가 없다.
- 영향: 미실행 패턴의 완수율을 0으로도, 미측정으로도 구분하지 못한다.

### PRB-WPR-002 — completion delivery가 receipt chain이 아님

- 증상: 571건 중 179건의 `worker_done`이 capability 문제로 거부된다.
- 직접 원인: 발신 intent에 정확한 dispatch capability를 바인딩하지 못했거나 runtime
  binding이 stale하다.
- 구조 원인: send, accept/reject, coordinator ack, Task reconciliation, fallback이
  하나의 idempotent completion delivery record로 연결되지 않는다.
- 영향: 완료 worker 재관찰, 중복 Task, terminal polling, 불필요한 token 소비가 발생한다.

### PRB-WPR-003 — state projection 수렴 계약이 불완전함

- 증상: phase completion과 Run/Task/worktree/PR/settlement 상태가 서로 어긋난다.
- 직접 원인: 각 projection의 owner와 clock이 다르고, transition이 모든 resource
  terminal settlement를 기다리지 않는다.
- 구조 원인: 동일 objective/phase revision/digest와 각 projection source ref를 묶는
  convergence record가 없다.
- 영향: 완료 후 장기 tail, orphan terminal, unintegrated contribution, stale roadmap가
  남는다.

### PRB-WPR-004 — token/time/outcome join chain이 끊김

- 증상: token과 duration은 많지만 Task/phase/pattern/acceptance에 귀속되지 않는다.
- 직접 원인: session/turn 이벤트에 stable `dispatchRef`, `taskRef`, `phaseRevisionRef`,
  `patternExecutionRef`가 없다.
- 구조 원인: high-cardinality trace store와 bounded metric projection 사이의 adapter
  contract가 정의되지 않았다.
- 영향: token-per-accepted-outcome, worker-seconds-per-accepted-outcome, pattern별
  cost/latency 비교를 계산할 수 없다.

### PRB-WPR-005 — 중첩 패턴 비용 이중계상 위험

- 증상: 한 실행을 세 패턴에 모두 귀속하면 token과 worker time이 세 번 계산된다.
- 직접 원인: primary/nested pattern과 cost allocation policy가 없다.
- 구조 원인: pattern observation 모집단의 단위가 정의되지 않았다.
- 영향: 패턴 비교가 실행 빈도나 비용을 왜곡한다.

### PRB-WPR-006 — 동적 패턴의 최소 증거가 정의되지 않음

- 증상: specialist/coordinator/worktree tree만으로 expert/supervisor/hierarchy를
  추정한다.
- 직접 원인: pattern-specific binding과 negative evidence가 없다.
- 구조 원인: 선택 후보, route 이유, worker cap, dynamic assignment, level synthesis,
  escalation receipt를 검증하는 checker가 없다.
- 영향: pattern inflation 또는 반대로 실제 사용 누락이 발생한다.

### PRB-WPR-007 — baseline과 counterfactual이 없음

- 증상: multi-agent가 single coordinator보다 나았는지 판단할 수 없다.
- 직접 원인: 동일 acceptance criteria를 공유하는 baseline cohort가 없다.
- 구조 원인: pattern selection 단계에서 expected benefit, budget, abort threshold,
  comparison policy를 기록하지 않는다.
- 영향: 병렬화나 validator loop가 습관으로 굳고 비용 최적화가 불가능하다.

## 7. 필요한 개선 능력

1. 모든 패턴 실행은 stable `patternExecutionRef`와 primary/nested 분류를 가진다.
2. 패턴 lifecycle은 선택, 활성, worker 완료, output acceptance, delivery convergence를
   별도로 기록한다.
3. `worker_done`을 포함한 handoff는 idempotency key, capability ref, send outcome,
   ack, reconciliation/fallback receipt를 가진다.
4. phase/Run/Task/worktree/contribution/PR/Delivery/settlement projection은 같은
   objective revision과 digest에서 terminal-compatible 상태인지 검사한다.
5. session usage는 Dispatch→Task→phase→pattern→acceptance join이 exact일 때만
   token-per-accepted-outcome에 사용한다.
6. wall, queue, active worker, fan-in wait, validation/rework 시간을 분리한다.
7. nested pattern의 비용은 root-total 또는 exclusive allocation 중 하나를 명시하고
   두 방식을 섞지 않는다.
8. 패턴별 최소 binding을 semantic checker로 검증한다.
9. 더 복잡한 패턴은 single-coordinator 또는 단순 workflow baseline보다 기대 이익이
   있고 runtime readiness probe가 통과할 때만 활성화한다.
10. 관측과 signal은 report-only이며 Task/phase/worktree/PR를 자동 변경하지 않는다.

## 8. 우선순위와 비범위

### 즉시 반영

- loop architecture에 pattern selection/execution evidence와 lifecycle 언어 추가
- operational observability package에 pattern observation schema/checker/example 추가
- handoff transmission, state convergence, accepted-outcome join metric 추가
- reusable knowledge 및 project-specific reference 발행
- 모든 실행 phase를 가진 다단계 계획과 상세 solution report 작성

### 후속 runtime promotion 필요

- Orca event envelope에 correlation key 강제
- completion delivery retry/idempotency/fallback runtime 구현
- Codex usage adapter에 Dispatch/Task/phase/pattern ref 주입
- dashboard/exporter와 실제 billing adapter
- shadow observation 이후 hard gate 또는 자동 intervention 승격

이 후속 항목은 현재 작업에서 구현하지 않는다. report-only 계약이 반복 가능한
관측과 false-positive 검토를 통과한 뒤 별도 owner가 승인해야 한다.
