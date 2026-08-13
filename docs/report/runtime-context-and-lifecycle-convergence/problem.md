# 런타임 컨텍스트 입장과 작업 생명주기 수렴 문제 보고서

## 문서 상태

- 상태: `accepted-for-repository-mitigation`
- 관측 기준: `2026-08-12`의 정제된 Orca 상태 스냅샷과 최근 Codex 세션 집계
- 범위: `artifacts/loop-architecture` 원칙이 issue 실행, worktree 배치,
  completion 전달, 후속 정산에 적용되는 경계
- 계획: `docs/plan/agent-operation/runtime-context-lifecycle-convergence/`
- 재사용 지식:
  `docs/reference/operations/runtime-context-admission-and-lifecycle-convergence.md`
- 주의: 아래 수치는 관측 시점의 스냅샷이다. 현재 Orca 상태를 실시간으로
  나타내지 않으며 개인/과금 단위의 생산성 지표가 아니다.

## 결론 요약

저장소에는 Knowledge Projection, Execution Context, worktree preflight,
completion event, post-completion reconciliation을 각각 설명하는 계약과 fitness가
존재한다. 그러나 새 writer를 실제로 열기 전에 이 증거를 **하나의 입장 결정**으로
묶는 실행 레코드가 충분하지 않았다. 따라서 정적 문서와 fixture는 통과해도 실제
작업은 잘못된 base에서 시작하거나, 전체 세션 로그를 반복 주입하거나, completion
capability가 없는 상태로 실행된 뒤, 완료된 workspace와 살아 있는 터미널이 오래
갈라질 수 있었다.

문제의 중심은 “정보가 부족하다”가 아니다. 필요한 정보의 대부분은 다른 장소에
있지만 다음 다섯 경계가 원자적으로 결합되지 않는다는 점이다.

1. 재사용 가능한 portable 지식과 로컬 실행 locator의 분리;
2. 소비자가 필요한 만큼만 받는 점진적 공개와 충돌 예산;
3. agent 시작 전 exact worktree, HEAD, instruction binding 검증;
4. completion intent의 생성·전달·적용을 구분한 수신 확인;
5. 작업 완료 후 PR, 지식, 이슈, 리소스, workspace 상태의 수렴.

## 기대 상태와 핵심 불변조건

정상 운영에서 material writer dispatch는 다음을 모두 만족해야 한다.

- 승인된 Knowledge Projection과 그 digest를 참조하는 충분한 Execution Context가
  있다.
- portable 문맥에는 로컬 절대 경로, 터미널 핸들, 원본 transcript가 없다.
- 정확한 로컬 실행 locator는 runtime-only Local Execution Envelope에만 있고
  portable 문맥과 digest-bound reference로 연결된다.
- 안전 헤더, descriptor, 선택된 본문, mutation 직전 gate 순서로 필요한 정보가
  공개된다. 충돌과 unknown은 누락시키지 않고 별도 예산과 disposition을 가진다.
- 요청 worktree와 관측 worktree, 예상 HEAD와 실제 HEAD, Task input과 활성
  instruction이 agent 시작 전에 일치한다.
- completion capability smoke가 성공하고, intent는 한 번 생성되며, 전달은 ack까지
  재시도할 수 있고, 적용은 idempotency key로 정확히 한 번만 이루어진다.
- worker 종료, candidate 승인, PR 전달/병합, 지식 발행, work-item 갱신, resource
  settlement, workspace 종료를 서로 다른 축으로 관측하고 마지막에 수렴시킨다.

## 조사 방법과 증거 한계

조사는 세 층을 교차 확인했다.

- 저장소 층: 관련 loop, schema, checker, 운영 문서, 계획, fitness entrypoint와
  example을 읽고 정적 계약의 존재와 연결을 확인했다.
- Orca 층: 관측 시점에 추적된 worktree, workspace status, agent/terminal 상태와
  PR 상태를 집계했다. 이 집계는 상태 불일치를 증명하지만 각 terminal이 실제로
  유용한 작업을 했는지는 증명하지 않는다.
- Codex 층: 최근 collab-mono 세션 파일의 도구 오류 표식, compaction, 토큰
  telemetry와 대표 이슈 흐름을 정제 집계했다. 토큰 수는 청구 비용이나 개인
  생산성이 아니라 반복 컨텍스트 주입의 정황 지표로만 사용했다.

원본 로그, terminal handle, 개인 로컬 경로와 전체 prompt는 이 보고서에 포함하지
않는다. 대표 사례는 문제를 재현하는 데 필요한 최소 사실만 기록한다.

## 관측 요약

관측 시점의 Orca 스냅샷에는 32개 worktree가 있었다. 그중 workspace status가
completed인 24개 가운데 23개는 runtime activity가 남아 있었고, completed
workspace 전체에 live terminal이 하나 이상 있었다. completed workspace에
속한 live terminal은 28개였으며 전체 live terminal은 39개였다. 반대로
in-progress인데 agent가 없는 worktree가 6개였고, PR이 merge되었지만 workspace가
completed로 수렴하지 않은 사례가 4개였다. 추적 대상 중 dirty worktree도 1개
관측되었다.

최근 세 날짜 범위의 collab-mono Codex 세션은 263개였다. 이 중 121개에서
assistant가 dispatch capability 실패를 보고했다. 대표 이슈 42에서는 29개 세션
중 27개가 같은 유형을 보고했고, 모델 telemetry 합계는 input 121,014,509,
cached input 116,272,128, uncached input 4,742,381, output 625,873, reasoning
238,625 token이었다. 7개 세션에서 41회의 compaction event도 관측되었다. 이는
동일 문맥이 반복 로드되었을 가능성을 강하게 시사하지만, 캐시된 token을 실제
비용이나 낭비량으로 그대로 해석해서는 안 된다.

대표 이슈 52에서는 승인된 base `a6034f3`과 실제 child HEAD `1193bda`가 달랐다.
agent는 이를 발견하고 쓰기 없이 중지했으므로 source 손상은 피했다. 하지만
`worker_done` 전달은 dispatch capability 부재로 거절되었다. 해당 중지 세션도
input 319,067 token과 127,348자의 tool output을 소비했고, 큰 운영 가이드와 task
목록이 반복 포함되었다. 이 사례는 안전 중지 규칙이 작동했지만 배치와 completion
검증이 너무 늦었다는 것을 보여준다.

동시에 loop architecture와 runtime-context discovery의 정적 fitness는 모두
통과했다. 대표 worktree에서 실제 run별 Knowledge Projection 또는 Execution
Context 레코드는 schema/example 외에는 거의 발견되지 않았다. 따라서 “계약이
유효하다”와 “런타임이 계약을 사용했다” 사이에 별도 채택 증거가 필요하다.

## 문제 목록

### P-CTX-001 — 실행 입장 계약의 조립 누락

- 상태: `open-at-observation`, 저장소 완화 대상
- 발생 조건: 기존 `issue-execution-intake/v1`만으로 material dispatch를 허용할 때
- 관측 사실: v1은 지식 packet, readiness, preflight, lane plan을 참조하지만
  Projection/Execution Context 수용 결정과 배치·completion 영수증을 하나의
  context admission으로 요구하지 않았다.
- 영향: 각 하위 checker가 통과해도 서로 다른 revision/digest/시점의 증거가
  조합될 수 있다. 누락은 실제 agent가 시작된 후에야 드러난다.
- 원인 해석: 산재한 좋은 계약을 orchestration runtime의 한 admission gate로
  compose하지 않았다.
- 수용 기준: 새 material dispatch가 v2 레코드 없이 `execute_now`가 될 수 없고,
  v2 checker가 projection binding, sufficiency, placement, completion을 함께
  거부해야 한다.

### P-CTX-002 — 배치·base·instruction 검증이 agent 시작보다 늦음

- 상태: `open-at-observation`, 저장소 완화 대상
- 발생 조건: worktree 생성/선택, Task input 전달, agent 시작이 각각 성공으로
  간주되지만 exact receipt를 fan-in하지 않을 때
- 관측 사실: 이슈 52에서 요청 base와 실제 HEAD가 달랐고 agent가 스스로 중지했다.
- 영향: 안전한 agent는 비용을 쓰고 중지하며, 덜 방어적인 agent는 잘못된 base에
  쓸 수 있다. input accepted나 terminal running은 instruction binding 증거가 아니다.
- 원인 해석: create, verify, bind, dispatch가 원자적이지 않고 preflight가 선언
  또는 사후 확인에 머문다.
- 수용 기준: requested/observed worktree, expected/actual HEAD, instruction binding,
  `baseVerifiedBeforeAgentStart=true`가 모두 맞아야 `execute_now`가 된다.

### P-CTX-003 — completion 생성·전달·적용 의미의 혼합

- 상태: `open-at-observation`, 저장소 완화 및 런타임 채택 필요
- 발생 조건: worker가 완료되었지만 dispatch capability가 없거나 ack를 받지 못할 때
- 관측 사실: 대표 흐름에서 `worker_done`이 capability 문제로 거절되었고 동일
  실패 유형이 많은 세션에서 반복 보고되었다.
- 영향: 작업은 끝났지만 coordinator가 모르는 orphan completion, 반대로 중복
  재시도로 인한 중복 적용이 생길 수 있다.
- 원인 해석: “exactly once attempt”로는 신뢰할 수 없는 전달을 해결할 수 없다.
  생성, 전달, 적용의 보장이 서로 달라야 한다.
- 수용 기준: intent production=`once`, delivery=`at_least_once_until_acknowledged`,
  application=`exactly_once_idempotent`와 ack/idempotency key가 입장 전에 검증된다.

### P-CTX-004 — 원본 로그 중심의 광범위한 컨텍스트 전달

- 상태: `open-at-observation`, 저장소 완화 및 어댑터 구현 필요
- 발생 조건: 실행에 필요한 claim을 추출하지 않고 전체 가이드, task 목록,
  transcript를 매 세션에 다시 넣을 때
- 관측 사실: 매우 높은 cached input 비율, compaction 반복, 대표 세션의 큰 tool
  output과 반복 가이드 로드가 관측되었다.
- 영향: 중요한 충돌이 큰 문맥 속에 묻히고, 소비자가 현재 단계에 필요하지 않은
  정보를 처리하며, 민감한 runtime locator가 portable context로 새어 나갈 위험이
  커진다.
- 원인 해석: 증거 원천과 전달 컨텍스트를 구분하지 않고 progressive disclosure의
  sufficiency/예산 결정을 실행 gate에 연결하지 않았다.
- 수용 기준: v2에서 raw transcript ref는 금지되고, 선택 claim 수, 누락 claim 수,
  token/byte/conflict reserve, 공개 level과 sufficiency가 검증된다.

### P-CTX-005 — 완료 후 생명주기 축의 비수렴

- 상태: `open-at-observation`, 런타임 채택 필요
- 발생 조건: workspace completed, terminal liveness, PR merge, agent 종료를 하나의
  완료 상태로 간주하거나 후속 정산을 실행하지 않을 때
- 관측 사실: completed workspace의 live runtime, agent 없는 in-progress workspace,
  merge 후 미완료 workspace가 동시에 다수 관측되었다.
- 영향: active slot과 terminal이 쌓이고, 재사용/retire 권한이 불명확해지며, 이미
  끝난 작업이 재개되거나 아직 끝나지 않은 후속 작업이 사라진다.
- 원인 해석: post-completion 계약은 있으나 실제 event/outbox와 workspace UI 상태를
  수렴시키는 제품 경로의 채택이 증명되지 않았다.
- 수용 기준: 여덟 completion axis별 terminal settlement와 최종 close fan-in이
  실제 런타임 telemetry/fixture로 증명된다.

### P-CTX-006 — Task Root와 isolated child 용어 충돌

- 상태: `open-at-observation`, 문서 명료화 대상
- 발생 조건: 공유 worktree 정책의 `isolated_child_required`를 모든 source change의
  topology 기본값으로 읽을 때
- 관측 사실: 운영 문서는 Task Root에서 단일 writer를 기본으로 하고 delegated
  child를 예외로 설명하지만, 일부 계약 용어는 source change에 isolated child가
  기본처럼 보일 수 있다.
- 영향: 불필요한 child/worktree가 늘거나, 반대로 필요한 writer isolation이
  생략될 수 있다.
- 원인 해석: 안전 결정을 나타내는 단어와 topology 결정을 나타내는 단어가 같다.
- 수용 기준: `dedicated_task_root_required`, `task_root_single_writer`,
  `delegated_child_required`를 별도 개념으로 설명하고 placement mode에 반영한다.

### P-CTX-007 — 정적 fitness와 운영 채택의 관측 공백

- 상태: `open-at-observation`, 저장소 완화 및 telemetry 필요
- 발생 조건: schema/example/문서 link 통과를 runtime adoption의 증거로 해석할 때
- 관측 사실: 정적 fitness는 통과했지만 대표 실행에서 실제 projection/context
  레코드와 수렴 증거가 부족했다.
- 영향: 문서상 해결된 제어가 실제 incident를 막지 못하고도 녹색 상태로 보인다.
- 원인 해석: contract validity, admission use, outcome convergence를 서로 다른
  지표로 관측하지 않았다.
- 수용 기준: 정적 validator와 별개로 v2 adoption ratio, raw transcript rejection,
  placement mismatch, completion ack, lifecycle convergence coverage를 계측한다.

### P-CTX-008 — 반복 실패 fingerprint의 늦은 폐쇄

- 상태: `open-at-observation`, 기존 정책 보강 대상
- 발생 조건: capability가 변하지 않았는데 같은 context와 Task를 새 세션에서
  반복 dispatch할 때
- 관측 사실: 다수 세션에서 동일 capability failure가 보고되었다.
- 영향: 의미 있는 진전 없이 context materialization, compaction, terminal과
  workspace가 증가한다.
- 원인 해석: 반복 fingerprint 중지 정책이 phase/task 재생성뿐 아니라 context
  admission과 completion capability receipt에 충분히 일찍 결합되지 않았다.
- 수용 기준: failure fingerprint나 반복 횟수가 남은 v2 레코드는 execute_now를
  거부하고 coordinator-only/alternate adapter/HITL로 전환한다.

## 충돌과 unknown 분류

material 실행 전 최소한 다음 충돌을 분류한다.

| 종류                | 예                                               | 실행 disposition                     |
| ------------------- | ------------------------------------------------ | ------------------------------------ |
| normative conflict  | Task Root 기본과 child-required 해석 차이        | owner 계약으로 해결하거나 scope 축소 |
| temporal conflict   | 승인 당시 HEAD와 agent 시작 시 HEAD 차이         | 최신 receipt로 재검증                |
| placement conflict  | 요청 selector와 worker-start selector 차이       | dispatch 중지                        |
| capability conflict | completion ref는 있으나 실제 capability가 거절됨 | fallback 또는 HITL                   |
| evidence conflict   | 문서상 completed와 runtime activity 불일치       | 축을 분리하고 settlement 실행        |

unknown은 삭제하거나 “추후 확인”이라고만 쓰지 않는다. owner, evidence ref,
disposition을 갖고 `resolved` 또는 실행에 영향을 주지 않는
`retained_nonblocking`일 때만 입장할 수 있다.

## 원인 구조

직접 원인은 v1 입장 레코드의 조립 범위 부족이다. 더 깊은 구조적 원인은 다음과
같다.

- knowledge 계약은 portable 재사용성을 우선하고 실행 도구는 exact local locator를
  필요로 하지만 두 층을 잇는 명시적 envelope가 없었다.
- 안전 preflight, context sufficiency, completion delivery가 서로 다른 시점에
  평가되어 같은 revision의 원자적 결정이 되지 않았다.
- completion을 단일 boolean으로 다루는 관성이 intent, delivery, application,
  lifecycle convergence의 차이를 감췄다.
- 정적 fitness가 의도대로 contract shape를 검증했지만, 런타임 adoption을 검증하는
  것으로 과대 해석될 여지가 있었다.
- 큰 원본 로그를 조사 증거로 쓰는 편리함이 worker delivery context까지 확장되었다.

## 우선순위와 위험

가장 작은 공통 수정은 새 material dispatch를 위한
`issue-execution-intake/v2` 입장 계약이다. P-CTX-001, 002, 003, 004, 008을 한
경계에서 조기에 거부할 수 있고 P-CTX-007의 adoption 측정 기준도 제공한다.

P-CTX-005를 완전히 해결하려면 Orca runtime의 outbox, worker-start receipt,
post-completion reconciliation과 UI projection이 실제로 v2를 소비해야 한다.
이 저장소의 report-only 계약 변경만으로 제품 런타임을 고쳤다고 선언하면 오히려
운영 위험이 커진다. 따라서 저장소 계약 완화와 제품 채택 완료를 별도 phase와
상태로 추적한다.

## 범위와 비범위

이번 저장소 범위:

- 상세 보고서와 보고서 운영 지침;
- 다단계 실행 계획과 재사용 운영 참조;
- v2 schema, semantic checker, fake-safe example, 회귀 fixture;
- issue-worktree orchestration과 agent workflow의 v2 연결;
- v1 legacy/replay 호환 정책.

이번 범위 밖:

- Orca 제품 코드에서 create/verify/bind/dispatch를 원자화하는 구현;
- 실제 durable completion outbox와 UI workspace 자동 수렴;
- 기존 32개 관측 worktree의 임의 종료, 삭제 또는 상태 변경;
- 원본 개인 세션 로그의 저장소 반입;
- telemetry 수치를 개인 성과나 과금으로 해석하는 작업.

## 문제별 수용 상태 정의

- `resolved`: 저장소와 요청된 runtime 범위 모두 구현·검증됨.
- `mitigated-repository`: 저장소 계약은 실행을 거부/안내할 수 있으나 외부 runtime
  adapter 채택이 남음.
- `pending-runtime-adoption`: 제품 경로 또는 실제 운영 수렴 증거가 필요함.
- `not-addressed`: 해결 설계나 검증이 아직 없음.

구현 결과와 현재 상태는 [solution.md](solution.md)에서 문제 ID별로 추적한다.
