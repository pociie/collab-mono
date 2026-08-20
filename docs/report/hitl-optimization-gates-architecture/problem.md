# HITL, Optimization, And Gate Architecture Problem Report

## 1. 문서 메타데이터

- 상태: `problem-baseline-v5`; repository implementation candidate는
  [solution ledger candidate v20](solution.md)에서 추적
- 관측 기준: `2026-08-19T01:37:14+09:00`
- 저장소 기준: `origin/integration@3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- 조사 브랜치: `judangs/hitl-optimization-gates-architecture`
- 소유자: `loop-architecture planning owner`
- 관련 계획:
  [HITL, Optimization, And Gate Architecture Roadmap](../../plan/agent-operation/hitl-optimization-gates-architecture/hitl-optimization-gates-architecture-roadmap.md)
- 재사용 지식:
  `knowledge:operation:human-in-the-loop-decision-loop`,
  `knowledge:architecture:multi-objective-engineering-optimization`,
  `knowledge:architecture:personalized-rubric-preference-evidence`,
  `knowledge:operation:agentic-engineering-gates-harness-admission`,
  `knowledge:operation:agent-role-persona-dynamic-composition`
- 상세 인벤토리:
  [Loop Architecture Component Optimization And Gate Pattern Inventory](component-optimization-and-gate-pattern-inventory.md)
- 상태 의미: 이 문서는 관측 시점의 snapshot이다. 외부 런타임, 사람의 결정,
  phase 상태, gate 상태를 실시간으로 투영하지 않는다.

## 2. 결론

이 문서는 발견 당시의 문제와 검증 방법을 보존하지만 `disposition`은 현재
implementation candidate에 맞춰 갱신한다. `implemented-report-only`는 정식 phase
실행이나 독립 수락을 뜻하지 않으며, 계획에 명시된 report-only 구조·계약·검사가 현재
후보에 구현되었다는 뜻이다. `pending-runtime-adoption`은 현재 제외 범위이자 claim
ceiling이며 남은 구현 작업이나 선택된 blocker가 아니다.

현재 저장소에는 이번 요구를 처음부터 다시 설계할 필요가 없을 만큼 강한 구성요소가
이미 있다. 특히 6개 실행 모드용 HITL feedback loop, engineering decision rubric,
phase acceptance gate, harness PreHook/PostHook, plan execution efficiency, operational
observability가 존재한다. 문제는 기능 부재보다 세 축의 **공통 의미와 canonical
entrypoint가 분산돼 있다는 것**이다.

1. HITL은 6개 실행 모드 offline evaluation에 특화된 구현은 있으나, 모든 engineering
   loop가 재사용할 수 있는 일반적인 결정 taxonomy와 activation/resume owner가 없다.
2. 최적화는 실행 효율, 모델 비용, 병렬화, 관측성에 흩어져 있으며, hard constraint,
   multi-objective tradeoff, accepted-outcome attribution을 한 lifecycle로 다루지 않는다.
3. gate는 phase acceptance, hook, readiness, source-control, instruction/effect admission
   등에 존재하지만 hook/check/rubric/gate/HITL/activation의 책임을 한 taxonomy와
   envelope로 연결하지 않는다.

추가 검토에서는 의미 분산 외에도 네 가지 실행 위험이 확인됐다. 기존 HITL은 사람이
실제로 판단할 수 있는지, 자동화를 과신/불신하지 않는지, 접근성과 교정 경로가 있는지를
공통 기준으로 다루지 않는다. 최적화는 인과적 실험 설계와 증거 강도, tail/queue 분포가
부족하다. gate는 합성 dependency, 평가와 활성화 사이의 drift, exception/break-glass,
partial activation을 공통으로 표현하지 않는다. 동시에 reviewer competence와 assurance
transition에 이미 존재하는 책임을 새 generic schema가 중복할 위험이 있다.

이번 전체 구성요소 inventory에서는 437개 파일, 153개 owner/entry unit을 확인했다.
추가 gap은 두 가지다. 첫째, 사용자 파일럿의 task-specific 역량, 관심사, 접근성,
시간/위험 선호를 hard constraint 이후에 적용할 때 최적화 scope/purpose/impact,
preference importance와 evidence confidence, opposing-characteristic pair와 robust
ranking을 분리하는 규칙이 없다. 둘째, gate를 각 mode/agent architecture/component의
workflow edge에 연결하는 binding, named gate set, dependency/evaluation/schedule/
conflict order와 priority 책임이 없다. 이 상태에서 weight를 rubric에 직접 넣으면
mandatory 실패를 가릴 수 있고, gate 배열 순서나 pass count가 policy처럼 작동할 수
있다.

따라서 적절한 후속 방향은 새로운 거대 runtime을 바로 만드는 것이 아니다.
`loop-architecture`에 provider-neutral governance와 reusable contract를 두고,
`agent-loop/operation`에 실행 책임을 둔 뒤 기존 six-mode HITL을 generic contract의
specialization으로 정렬해야 한다. optimization과 gate도 먼저 report-only record와
semantic checker로 관측한 다음 별도 owner acceptance를 거쳐 hard enforcement로
승격해야 한다.

## 3. 기대 상태와 불변조건

### 3.1 HITL

- HITL은 하나의 typed human decision을 얻고 선언된 지점으로 복귀하는 특수 목적
  loop다.
- `review`, `approval`, `acceptance`, `acknowledgement`, `consent_or_selection`,
  `exception_or_override`는 서로 대체되지 않는다.
- rubric은 decision support이며 사람의 권한이나 acceptance를 만들지 않는다.
- 질문은 충분한 증거가 모인 뒤, governed effect 직전의 last responsible point에서
  이루어진다. 이미 사용자 결정이 필요한데 후속 구현을 먼저 만들지 않는다.
- 결정은 exact candidate, rubric, authority, effect, expiry에 묶이며 drift 후 재사용되지
  않는다.
- human involvement를 five-profile risk tier로 분류하고, material packet은 comprehension,
  verification, counterevidence, calibrated reliance, workload, accessibility,
  correction/appeal, 필요한 independence를 검증한다.
- human response는 automation/capability/authority prohibition의 보편적 bypass가 아니다.
- prompt가 decision packet을 합성할 경우 prompt/evaluator revision을 기록하고,
  prompt body, private reasoning, transcript, secret, runtime handle은 tracked artifact에
  저장하지 않는다.

### 3.2 최적화

- authority, safety, privacy, provenance, recoverability는 cost/latency/throughput으로
  상쇄되지 않는 hard constraint다.
- quality/reliability floor를 만족한 후보만 objective tradeoff 비교에 들어간다.
- 하나의 숨은 점수가 아니라 quality, reliability, latency, cost, throughput, human
  load, context load, maintainability, observability를 함께 본다.
- token, 시간, 비용은 exact join이 존재할 때만 accepted outcome에 귀속한다.
- slack, redundancy, independence, rollback, diversity, optionality는 항상 waste로
  제거하지 않는다.
- baseline, hypothesis, expected loss, bounded experiment, rollback, accept/reject rule이
  먼저 존재한다.
- unit/cohort/assignment/confounder/outcome/adequacy/missing-data/interim-look/stopping을
  미리 정하고 evidence strength보다 강한 causal claim을 하지 않는다.
- attempt→portfolio scope와 p50/p95/p99/max/oldest-pending/queue depth를 구분하고,
  apparent tradeoff를 true tradeoff/inefficiency/artifact/constraint violation으로 분류한다.
- pilot personalization은 hard constraint와 floor 뒤에만 적용하고, profile은
  pilot×task×scope×purpose×impact×risk×environment×time, source/consent/expiry/
  correction을 가진다.
- preference importance와 evidence confidence를 분리하고, 강한 evidence는 weight를
  자동 확대하는 대신 compatible range/distribution을 좁힌다.
- dynamic personalized criterion은 comparative/observational extension으로만 admit하며
  canonical hard/floor를 생성·삭제·약화하지 않는다.
- opposing-characteristic pair, necessary/possible preference, range/sensitivity/
  switching threshold/rank stability를 공개하며, 불안정한 순위를 하나의 personalized
  optimum으로 자동 확정하지 않는다.
- characteristic 조합은 reinforcing/enabling/interfering/independent로 분류하고
  emergent value를 end-to-end consumer evidence로 검증한다.

### 3.3 gate

- hook은 lifecycle point, check는 evidence producer, rubric은 criteria evaluator, gate는
  direct successor/effect controller, HITL은 human decision loop다.
- gate result는 exact candidate/digest, expected base, policy/rubric revision, authority,
  evidence freshness, failure policy, expiry에 묶인다.
- unavailable/unknown은 allow로 축약되지 않는다. gate마다 fail-closed,
  hold-and-escalate, 제한적인 fail-open-with-audit를 명시한다.
- gate open과 successor activation, worker completion과 acceptance, acceptance와
  settlement를 각각 별도 사실로 기록한다.
- 새 gate는 기존 hard rule이 요구하지 않는 한 report-only로 calibration한 뒤 승격한다.
- composite gate는 acyclic dependency graph와 all_of/ordered/qualified any_of 의미를
  갖고, activation 직전에 candidate/base/policy/evidence/authority/environment/
  settlement를 다시 읽는다.
- evaluation, authority, activation, postcondition receipt와 exception/break-glass record는
  분리한다.
- gate binding은 exact workflow edge/resource/effect, mode, agent pattern, component,
  lifecycle point, risk/effect tier를 명시한다.
- gate set은 member/DAG/applicability/all_of·ordered·qualified-any_of·owned-quorum/
  progressive-wave semantics와 failure/short-circuit/coverage를 명시한다.
- semantic dependency order, evaluation order, scheduling priority, conflict precedence를
  다른 필드로 표현한다. priority는 mandatory deny, authority, expiry나 lock을 덮지 않는다.
- six modes와 pipeline/fan-out/expert-pool/generator-validator/supervisor/hierarchical
  pattern별 edge placement, fan-in, resource fence, durable hold/resume, activation,
  postcondition/reconciliation을 명시한다.

## 4. 조사 방법과 증거 경계

### 4.1 저장소 조사

다음 owner surface를 교차 검토했다.

- six-mode pre-route와 AI execution routing policy;
- loop governance, phase acceptance gate, plan execution efficiency;
- six-mode HITL feedback contract와 agent-loop operation;
- engineering decision rubric과 prompt engineering contract;
- harness pre/post hook contract와 hook entrypoints;
- operational observability, instruction admission, knowledge governance;
- engineering operating model, agent workflow, worktree/memory operation contracts.

파일명 검색 결과만으로 의미를 추론하지 않고, 해당 owner document의 authority와
non-authority boundary를 우선했다.

### 4.2 Git, Orca, Codex 맥락 조사

- Git commit graph와 first-parent integration history에서 관련 candidate의 날짜,
  순서, 교정 revision, 최종 integration을 확인했다.
- Orca worktree metadata와 sanitized comment/status를 비교해 predecessor work의
  목적, acceptance, successor disposition을 확인했다.
- workspace memory는 metadata-only inventory와 fitness만 수행했다. peer memory의
  본문을 읽거나 active runtime root로 합치지 않았다.
- Codex private transcript와 rollout 원문은 조사 범위에서 제외했다. Codex 작업 맥락은
  Git contribution과 기존 sanitized report의 accepted-outcome join 한계를 통해서만
  사용했다.
- terminal handle, runtime ID, 전체 prompt, private reasoning, replayable approval은
  보고서에 기록하지 않았다.

metadata inventory는 84개 worktree namespace, 54개 memory root, 724개 파일의 존재와
충돌/민감도 표지만 확인했다. 이 숫자는 작업 완료나 peer memory의 진실성을
증명하지 않으며, 현재 요청의 history source로 자동 승격되지 않는다.

### 4.3 외부 근거 조사

- HITL: NIST AI RMF Core/Appendix C/Measure, Google PAIR feedback/control,
  Microsoft appropriate-reliance research, Codex approvals/security.
- 최적화: SEI ATAM, Google SRE error-budget reasoning, SPACE developer productivity,
  DORA delivery metrics, NIST experimental design, Google tail-at-scale, NASA Systems
  Engineering Handbook decision analysis, ISO 9241-210 human-centred design, NIST NICE
  task/knowledge/skill model, W3C WAI-Adapt personalization, ACL 2026 P-Check,
  Personalized RewardBench/PARL/COMPASS/Hard Rules의 publication-status-qualified 결과,
  ELECTRE, robust ordinal regression, MCDA good practice, Bayesian preference learning.
- gate: GitHub protected branches/status checks, SLSA artifact verification,
  GitHub rulesets/merge queue, SLSA VSA, Kubernetes admission controllers/
  validating admission policy, MIT STPA, Azure Pipelines approvals/check order/exclusive lock,
  Argo CD phases/waves/health, GitHub environments/protection/resource release,
  Microsoft Agent Framework edge/checkpoint/HITL와 Temporal durable wait/resume.

외부 용어는 로컬 lifecycle과 동일하다고 가정하지 않았다. 예를 들어 GitHub의
required status check는 local phase acceptance나 human approval이 아니며,
Kubernetes admission webhook은 local harness hook의 구현 증거가 아니다.

## 5. 현재 아키텍처 지도

| 관심사                       | 현재 canonical 또는 가장 가까운 구성                                                       | 강점                                                                        | 현재 gap                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| workflow route               | `core/pre-route-workflow-resolution.md`                                                    | 6개 모드와 pattern evidence를 분리                                          | HITL/gate/optimization 공통 owner를 선택하지 않음                    |
| specialized HITL             | `package/six-mode-hitl-feedback-contract/`, `agent-loop/operation/six-mode-hitl-feedback/` | immutable candidate, privacy, human gate, bounded correction                | six-mode offline evaluation에 특화; generic decision taxonomy 부재   |
| rubric                       | `package/engineering-decision-rubric-contract/`                                            | mandatory/qualifying/comparative/observational criteria와 evidence polarity | 어떤 decision type과 gate가 rubric을 소비하는지 generic binding 부재 |
| phase acceptance             | `core/phase-acceptance-gate-governance.md`                                                 | exact revision/digest와 direct successor를 강제                             | phase acceptance 외 gate taxonomy를 소유하지 않음                    |
| harness                      | `package/harness-engineering/references/harness-pre-post-hook-contract.md`                 | PreHook/PostHook와 비권한 경계가 명확                                       | hook recommendation을 generic gate receipt와 연결하지 않음           |
| efficiency                   | `core/plan-execution-efficiency-governance.md`                                             | validation ladder, retry locality, review capacity, ask_human               | 다목적 optimization lifecycle과 opposing value model 부재            |
| observability                | `package/operational-observability-contract/`                                              | exact join coverage와 report-only boundary                                  | HITL/gate-specific cohort, human wait, stale decision 지표 부재      |
| prompt                       | `package/prompt-engineering-contract/`                                                     | prompt/evaluator revision과 private boundary                                | generic HITL decision packet profile 미정                            |
| instruction/effect admission | `package/instruction-execution-admission-contract/` 등                                     | capability, instruction, effect authority 분리                              | gate taxonomy와 adapter mapping이 분산                               |
| reviewer competence          | `package/reviewer-competence-evaluation-contract/`                                         | scope/method/freshness/correlation을 exact subject에 결합                   | 일반 user preference가 아니라 assurance review에 특화                |
| assurance transitions        | `package/assurance-{authority,control}-transition-contract/`                               | authority/delegation/review/control activation을 분리                       | generic HITL/gate가 참조해야 하며 복제하면 owner가 충돌              |
| pilot personalization        | agent configuration + rubric comparative criteria + 새 personalized-rubric knowledge       | authority 비확장과 hard/floor 보존, evidence-confidence/robust 모델 제시    | accepted profile/evidence/schema와 representative pilot 부재         |
| gate-set composition         | harness hooks, phase/instruction/effect gate, workflow pattern에 분산                      | exact successor, hook, acceptance, fan-in 조각이 이미 존재                  | edge binding, named set, order/priority/applicability owner 부재     |

## 6. 시간순 작업 맥락

시간은 저장소 commit의 Asia/Seoul timestamp를 기준으로 한다. 같은 변화가 여러
branch에서 동일 timestamp와 다른 hash를 가진 경우 branch integration 과정의
parallel ancestry로 보존했다.

| 시각                   | revision                                       | 관측된 진전                                                               | 이번 작업에 주는 제약/기회                                                                  |
| ---------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 2026-08-12 23:41       | `9230abe5`                                     | workflow pattern reliability observability 추가                           | 비용/시간은 accepted outcome exact join이 없으면 최적화 사실이 아님                         |
| 2026-08-13 01:05       | `c4d99806`                                     | harness lifecycle hook contract 추가                                      | hook을 gate나 authority로 승격하지 않는 책임 경계 재사용 가능                               |
| 2026-08-13 18:25       | `9e2a2e3c`                                     | 6개 AI execution mode 운영화                                              | 모든 prompt에서 six-mode resolution을 먼저 수행해야 함                                      |
| 2026-08-14 00:52–02:01 | `19d8c30a`–`757ddcb4`/`53bd9cfb`               | mode plan, admission hardening, routing intelligence                      | generic HITL은 mode route를 대체하지 않고 그 결과가 필요한 곳에서 호출돼야 함               |
| 2026-08-16 17:41       | `2830e26f`/`a790dd96`                          | six-mode transition contract                                              | decision/gate는 transition revision fence와 stale state를 보존해야 함                       |
| 2026-08-17 01:35       | `02298fb7`, `07c92993`                         | delivery isolation과 transition evidence 교정                             | acceptance와 delivery/convergence를 분리해야 함                                             |
| 2026-08-17 02:20–09:17 | `318f28c1`, `5666ffe6`, `9a6a497a`             | loop/agent responsibility, routing/review contract, non-runtime readiness | responsibility owner가 먼저이며 runtime activation은 별도 선택임                            |
| 2026-08-18 12:59       | `62d8f8c3`                                     | six-mode HITL rubric contract 최초 추가                                   | generic contract는 이 구현을 복제하지 않고 specialization으로 보존해야 함                   |
| 2026-08-18 13:39–14:55 | `94c5ad22`, `38f8c9b9`, `8c1fa4f9`, `ff926f1e` | rubric evidence, semantic gap, polarity, duplicate evidence를 연속 교정   | rubric checker는 단순 schema보다 evidence polarity/dedup/aggregation mutation을 검증해야 함 |
| 2026-08-18 16:59       | `7b51c0a1`                                     | six-mode HITL offline evaluation 개선                                     | predecessor는 report-only, automatic successor/runtime activation 없음                      |
| 2026-08-19 00:26–00:37 | `e3228647`, `1556c80d`, `1e1245f6`, `1aeb366f` | PR #101/#102 integration, HITL composition 및 loop model coverage 교정    | 새 work는 accepted predecessor 위의 별도 selected successor로 시작해야 함                   |
| 2026-08-19 01:37       | `3654f42e`                                     | PR #105가 integration을 main으로 promotion                                | 현재 별도 worktree의 frozen base이며 기존 integration 변경을 되돌리지 않음                  |

Orca metadata에서 `workflow-loop-agent-responsibility-architecture` predecessor는
`7b51c0a1`에서 완료됐고, 다음 disposition은 기존 component 개선이며 runtime
activation은 없었다. 따라서 이번 작업은 그 run의 자동 연장이 아니라 사용자가
명시적으로 선택한 새로운 report/research/plan slice다.

## 7. 문제 목록

### P-HITL-001 — generic HITL canonical entrypoint 부재

- 발생 조건: six-mode 외 loop가 user review, approval, acceptance, selection 또는
  exception을 필요로 한다.
- 관측 증거: 강한 HITL contract가 six-mode package/operation 이름 아래 있고 generic
  core governance가 없다.
- 영향: 새 consumer가 specialized contract를 복사하거나 `ask_human`을 임의 구현할 수
  있다.
- 원인 가설: 구현은 offline evaluation 목적에서 시작됐고 공통 decision taxonomy로
  추출되는 단계는 아직 선택되지 않았다.
- 검증: generic core/contract를 추가한 뒤 six-mode specialization과 다른 representative
  consumer가 중복 없이 동일 invariants를 만족하는지 확인한다.
- disposition: `implemented-report-only`.

### P-HITL-002 — review, approval, acceptance와 timely activation의 공통 규칙 부재

- 발생 조건: human response 또는 worker completion을 downstream authority로 해석한다.
- 관측 증거: phase acceptance는 엄격하지만 다른 human-decision path의 공통 typed
  record가 없다.
- 영향: stale approval, implicit consent, 늦은 질문, 불필요한 선행 구현, 잘못된 resume.
- 원인 가설: 질문 UI/coordination과 decision authority가 한 개념으로 축약되기 쉽다.
- 검증: typed decision mutation fixtures가 잘못된 substitution, candidate drift,
  ineligible actor, silence/timeout resume를 모두 거부해야 한다.
- disposition: `implemented-report-only`.

### P-HITL-003 — 판단 가능성, 적절한 의존, 접근성/교정 기준 부재

- 발생 조건: 형식적으로 완전한 packet 또는 유창한 recommendation을 제공한 뒤 human
  click을 informed decision으로 간주한다.
- 관측 증거: 기존 contract는 authority/candidate/privacy에 강하지만 comprehension,
  verification burden, counterevidence visibility, over/underreliance, accessibility,
  fatigue/queue, correction/appeal을 공통 rubric으로 소유하지 않는다.
- 영향: automation bias, correct automation에 대한 부적절한 거부, 검증 불가능한 승인,
  접근성 배제, 누적 reviewer fatigue, 잘못된 결정의 영속화.
- 원인 가설: human presence와 meaningful human control이 동일하다고 축약됐다.
- 검증: fluent-wrong, misleading explanation, inaccessible interaction, queue pressure,
  conflicting reviewer, correction/appeal fixture에서 nominal approval가 차단돼야 한다.
- disposition: `implemented-report-only`.

### P-OPT-001 — 최적화 목적과 반대 가치가 분산됨

- 발생 조건: token, latency, throughput, parallelism, automation 중 하나의 개선을
  system optimization으로 주장한다.
- 관측 증거: efficiency/cost/observability 문서는 존재하지만 hard constraint→floor→
  Pareto tradeoff→owner selection의 공통 lifecycle은 없다.
- 영향: local optimum, cost shifting, resilience reserve 제거, human queue 증가,
  premature automation.
- 원인 가설: 각 문서가 자신의 operation scope를 정확히 소유하면서 cross-cutting
  optimization owner는 아직 없다.
- 검증: representative proposals를 multi-objective rubric으로 replay해 dominated option,
  shifted cost, non-compensatory failure를 탐지한다.
- disposition: `implemented-report-only`.

### P-OPT-002 — accepted-outcome attribution이 부족한 상태에서 효율 주장 위험

- 발생 조건: session/worker/token/worktree count를 phase acceptance 또는 delivery와
  연결하지 않고 비교한다.
- 관측 증거: 기존 pattern reliability report와 observability contract가 exact join
  부재를 명시한다.
- 영향: 많은 작업을 생산성, 적은 token을 효율, worktree 완료를 delivery로 오인한다.
- 원인 가설: high-cardinality runtime event와 bounded metric projection 사이의 join이
  완전히 운영화되지 않았다.
- 검증: usage→session→Dispatch→Task→phase→pattern→acceptance→delivery join이 exact가
  아닐 때 cost-per-accepted-outcome을 차단한다.
- disposition: `pending-runtime-adoption`; report-only attribution guardrail은 구현됐고
  실제 runtime/provider 관측과 채택은 현재 제외 범위다.

### P-OPT-003 — causal experiment와 tail/queue evidence contract 부재

- 발생 조건: before/after, historical replay, 평균 latency 또는 소수 sample을 causal
  optimization으로 보고한다.
- 관측 증거: 기존 문서는 bounded experiment를 요구하지만 unit/cohort/assignment,
  blocker/confounder, adequacy/missing data/interim look/stopping, evidence strength,
  p95/p99/oldest pending을 공통 필드로 요구하지 않는다.
- 영향: confounding, peeking, premature stop, 평균 개선 뒤의 tail regression, human/gate/
  review queue로의 비용 전가.
- 원인 가설: 최적화 lifecycle이 measurement owner를 존중하면서도 causal design과
  distribution-aware comparison을 아직 조합하지 않았다.
- 검증: weak-evidence causal claim, missing confounder/stopping policy, p99 regression,
  cross-scope denominator collapse를 checker와 replay가 거부해야 한다.
- disposition: `implemented-report-only`.

### P-OPT-004 — 개인화 preference와 조합 가치의 안전한 적용 모델 부재

- 발생 조건: 파일럿의 역량/관심/선호를 고려하지 않거나, 반대로 하나의 weighted
  total로 hard constraint와 floor를 상쇄한다.
- 관측 증거: agent configuration은 user selection을 좁은 authority로 제한하고 rubric은
  weight/total을 거부하지만, eligible 후보에 적용할 scope/purpose/impact-bound preference
  projection, importance/evidence split, opposing-pair, compatible-model/sensitivity,
  characteristic-composition record가 없다.
- 영향: 획일적 운영, 접근성/학습 기회 저하, stereotype/profile lock-in, privacy 위험,
  불안정한 rank의 자동 route, emergent value의 중복 계산.
- 원인 가설: non-compensatory decision support와 개인화 comparative preference를 하나의
  schema로 해결하려 하거나, preference importance와 근거 confidence를 같은 weight로
  축약해 왔다.
- 검증: hard/floor 이후 weight 적용, TKS/context/freshness, consent/expiry/correction,
  scope/purpose/impact drift, strong-evidence/low-importance와 weak-evidence/high-estimate,
  dynamic criterion admission, necessary/possible preference, weight range/switching
  threshold/rank stability, reinforcing/enabling/interfering/independent 관계 fixture가
  잘못된 personalized winner를 거부해야 한다.
- disposition: `implemented-report-only`.

### P-GATE-001 — gate taxonomy와 envelope가 분산됨

- 발생 조건: hook return, check success, rubric pass, review comment 중 하나를 gate
  open으로 사용한다.
- 관측 증거: specialized gate owner는 있으나 subject/policy/evidence/authority/failure
  policy/successor를 포괄하는 generic record가 없다.
- 영향: authority conflation, stale receipt, broad successor activation, provider boolean
  normalization.
- 원인 가설: gate가 lifecycle별로 독립 발전했고 공통 adapter boundary가 미선택됐다.
- 검증: generic semantic checker가 mismatched digest/policy/actor/evidence/successor와
  unavailable default-allow를 거부한다.
- disposition: `implemented-report-only`.

### P-GATE-002 — report-only에서 hard gate로의 승격 기준 부재

- 발생 조건: 새로운 checker나 hook recommendation을 곧바로 blocking control로
  활성화한다.
- 관측 증거: loop governance는 report-only 우선 원칙을 갖지만 gate-specific
  calibration cohort와 promotion rubric이 없다.
- 영향: false block, availability hazard, 우회, 반복 질문, recovery deadlock.
- 원인 가설: enforcement가 구현 완료와 동일시되기 쉽다.
- 검증: allow/deny/unknown/unavailable, false positive/negative, latency, bypass,
  recovery cohort와 owner acceptance 없이는 hard promotion을 거부한다.
- disposition: `implemented-report-only`; hard-gate promotion은 별도 선택 전까지 제외된다.

### P-GATE-003 — composite topology, activation fence와 exception semantics 부재

- 발생 조건: 여러 gate 결과를 임의 Boolean으로 합치거나, 오래된 evaluation으로
  changed candidate/policy를 activate하거나, unavailable을 exception/break-glass로 우회한다.
- 관측 증거: specialized owner는 강하지만 generic DAG/all_of/ordered/qualified any_of,
  evaluation→authority→activation→postcondition receipt, exception usage/expiry/review,
  partial-activation reconciliation owner가 없다.
- 영향: mandatory gate bypass, TOCTOU, policy distribution mismatch, correlated evidence
  double count, 영구 exception, unavailable fail-open, uncertain partial effect.
- 원인 가설: gate가 개별 lifecycle boundary로 발전해 composition과 시간 의미가 공통
  모델로 추출되지 않았다.
- 검증: cycle, arbitrary any_of, parallel race, stale activation fence, expired/exhausted
  exception, unavailable-as-break-glass, failed postcondition fixture가 open을 거부해야 한다.
- disposition: `implemented-report-only`.

### P-GATE-004 — workflow edge, gate set, 순서와 우선순위 의미 부재

- 발생 조건: 각 hook/tool/phase가 gate 배열과 우선순위를 임의 구현하거나 node 완료가
  모든 outgoing edge를 여는 것으로 해석된다.
- 관측 증거: specialized gate와 harness에는 lifecycle/failure/exact-successor 조각이
  있지만 edge binding, set membership, dependency/applicability, composition,
  dependency/evaluation/schedule/conflict order와 priority의 공통 모델이 없다.
- 영향: mandatory predecessor bypass, pass-count acceptance, arbitrary majority,
  correlated evidence double count, race, starvation/priority inversion/deadlock,
  broad successor activation과 진단 coverage 손실.
- 원인 가설: gate placement, set aggregation, workflow scheduling을 하나의 array order나
  priority 숫자로 축약했고 provider의 check/wave/edge semantics를 구분해 조합하지 않았다.
- 검증: 6 modes와 6 agent patterns에서 missing/cyclic dependency, wrong edge,
  arbitrary any_of/quorum, priority-over-deny, unsafe short-circuit, first-wave unhealthy,
  lock contention/inversion, stale HITL resume, partial/postcondition fixture가 broad
  successor를 열지 않아야 한다.
- disposition: `implemented-report-only`.

### P-ARCH-001 — existing assurance 책임의 generic schema 중복 위험

- 발생 조건: generic HITL/gate가 reviewer competence, eligibility, authority delegation,
  independent acceptance 또는 desired/installed/observed control state를 다시 정의한다.
- 관측 증거: 해당 책임은 reviewer competence와 assurance authority/control transition
  contract에 이미 digest-bound schema/checker로 존재한다.
- 영향: 두 canonical owner, 상충하는 freshness/authority semantics, maintenance/context
  비용과 migration 위험.
- 원인 가설: 응집성을 한 파일/mega-schema로 오해하기 쉽다.
- 검증: Phase 10 reuse matrix가 각 invariant를 existing owner ref 또는 입증된 새 shared
  fragment로 disposition하고, two-consumer 증거 없는 중복 package를 거부해야 한다.
- disposition: `implemented-by-owner-composition`.

### P-ARCH-002 — 완료 이후 dormant successor와 persona가 실행·권한으로 오인됨

- 발생 조건: 사용자의 일반적인 “계속” 요청, roadmap의 `planned` metadata, 외부 evidence
  vacancy, persona 또는 reusable agent 이름을 실제 successor 선택·사람 응답·권한으로
  해석한다.
- 관측 증거: 이전 보고가 dormant review/collection/freeze를 반복해서 remaining work로
  제시했고, PR outcome과 Git stage/commit/push/PR effect, synthetic persona와 실제 judangs
  응답을 구분하는 공통 activation record가 없었다.
- 영향: 완료 objective 재개방, 동일 blocker Task 반복, premature freeze, self-review,
  fabricated human evidence, 암묵적 Git/runtime/provider/hard-gate effect.
- 원인 가설: completion 분류 뒤 successor intent·actor architecture·persona evidence class·
  stage authority를 결합하는 canonical handoff가 없었다.
- 검증: `successor-activation/v1`이 generic continuation selection, planned-as-unfinished,
  dormant-as-remaining, persona-human substitution, overlapping review roles, consumer 없는
  freeze, implicit Git effect, unauthorized collection/runtime/provider/hard-gate fixture를
  거부하고 registered agent composition만 허용해야 한다.
- disposition: `implemented-report-only`.

### P-HISTORY-001 — 이력은 풍부하지만 active execution context로 자동 합칠 수 없음

- 발생 조건: Orca status, branch 이름, memory 존재, commit history로 current phase,
  ownership, completion을 추론한다.
- 관측 증거: 여러 projection과 84개 worktree namespace가 존재하며 memory contract가
  namespace 보존과 non-authority를 요구한다.
- 영향: stale plan 재개, peer memory 혼합, predecessor completion의 자동 successor화,
  오래된 optimization baseline 사용.
- 원인 가설: chronological evidence와 mutable current state를 구분하지 않으면 history가
  instruction처럼 보인다.
- 검증: roadmap이 exact accepted base와 user selection을 기록하고, runtime state는
  별도 transition record에서만 이동해야 한다.
- disposition: `mitigated-for-planning-scope`.

## 8. 상세 최적화 기회

| 영역               | 현재 기회                                                                            | 기대 이익                           | 상반 가치/위험                                    | 필요한 증거                                                  |
| ------------------ | ------------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------- | ------------------------------------------------------------ |
| HITL 질문          | discoverable fact 제거, 관련 질문 통합, last-responsible-point activation            | human wait와 rework 감소            | 너무 늦은 질문, decision pressure, 누락된 선택지  | avoidable question, wait, reversal, decision-quality cohort  |
| context            | canonical evidence capsule과 delta 중심 재사용                                       | reread/token/cognitive load 감소    | lossy compression, stale context                  | selected/excluded source, freshness, omission review         |
| validation         | changed-scope→package→cross-boundary ladder                                          | feedback latency와 반복 검사 감소   | broad regression escape                           | touched-boundary map, escalation trigger, full-gate cohort   |
| gate               | 독립 check 병렬 평가, exact-match cache                                              | critical path 단축                  | stale policy/evidence, synchronized failure       | digest/policy/environment match, invalidation test           |
| orchestration      | event-driven wait와 repeated fingerprint dedup                                       | polling/token/duplicate Task 감소   | missed event, provider unavailability             | ack/reconciliation/fallback receipt                          |
| parallel work      | review/integration capacity에 맞춘 WIP 제한                                          | fan-in queue와 conflict 감소        | 낮은 nominal utilization                          | queue age, oldest review, speedup, duplicate/rework          |
| model/tool route   | task/risk/quality별 적정 capability 선택                                             | token/cost/latency 균형             | evaluator bias, capability drift                  | same-criteria accepted cohort, model/tool version            |
| worktree           | exact ownership settlement 뒤 정리/재사용                                            | context와 storage clutter 감소      | evidence/rollback 상실, destructive cleanup       | settlement receipt, retention, recoverability                |
| architecture       | generic core + specialization으로 HITL/gate 중복 제거                                | 응집성, discoverability, reuse      | premature abstraction, specialized invariant 약화 | two-consumer extraction test, compatibility fixtures         |
| observability      | accepted outcome과 human/gate latency exact join                                     | 실제 end-to-end 최적화              | privacy/high cardinality, collection cost         | sanitized correlation, coverage and retention policy         |
| experiment         | unit/cohort/assignment/confounder/stopping을 predeclare하고 evidence strength 분류   | causal claim calibration            | sample cost, delay, residual confounding          | design packet, adequacy, missing/interim/stopping policy     |
| tail/queue         | p50/p95/p99/max, oldest pending, queue depth와 activation delay 측정                 | 평균에 숨은 병목/위험 노출          | small-sample noise, instrumentation cost          | count/coverage, distribution, scope and exact join           |
| gate topology      | DAG/all_of/ordered/qualified any_of와 activation fence                               | mandatory bypass와 stale open 방지  | evaluation latency, policy availability           | graph/cycle/race fixtures, policy revision and fence receipt |
| exception          | scoped expiry/usage/compensating-control/post-use review                             | 비정상 우회와 emergency 복구 분리   | operational friction, audit/privacy exposure      | authority, redaction, recurrence and reconciliation evidence |
| pilot profile      | scope/purpose/impact, TKS, interest, accessibility, importance/evidence와 correction | 개인별 cognitive fit/학습/flow 개선 | stereotype, privacy, profile lock-in              | consent, provenance, robust sensitivity, accepted outcome    |
| value composition  | 특성 관계와 consumer를 reinforcing/enabling/interfering/independent로 기록           | emergent value와 synergy 식별       | double counting, local-score 합산                 | cross-component scenario와 end-to-end cohort                 |
| gate edge binding  | exact workflow edge/resource/effect와 mode/pattern/component applicability           | direct-successor 안전성과 재사용    | binding drift, broad activation                   | owner matrix, edge/applicability fixtures                    |
| gate-set operation | DAG/composition/order/priority/short-circuit/fan-in/lock/HITL/postcondition          | 안전한 다단계 admission과 flow 개선 | race, starvation, queue, coverage loss            | order/priority/health/queue/reconciliation cohort            |

## 9. 우선순위와 범위

| 우선순위 | 문제                                   | 이유                                                                                   |
| -------- | -------------------------------------- | -------------------------------------------------------------------------------------- |
| P0       | P-HITL-001/002/003, P-GATE-001/003/004 | authority, human judgment와 edge/set/successor 오해를 먼저 막아야 다른 최적화가 안전함 |
| P0       | P-ARCH-001/002                         | existing assurance 중복과 완료 이후 암묵적 successor/effect를 구현 전에 차단해야 함    |
| P1       | P-OPT-001/003/004, P-GATE-002          | causal/personalized/report-only model과 calibration이 hard activation의 전제임         |
| P2       | P-OPT-002                              | runtime exact join과 adapter adoption이 필요해 별도 구현/운영 단계가 적절함            |
| P2       | P-HISTORY-001                          | 이번 planning slice에서는 완화됐으나 지속적인 runtime discipline이 필요함              |

이번 작업의 범위는 reusable knowledge, current-state report, architecture target,
roadmap과 phase contracts다. generic runtime adapter 구현, hard gate activation,
GitHub ruleset 변경, Codex configuration mutation, Orca worktree retirement, 사용자
approval 수집, existing six-mode operation migration은 비범위다.

## 10. 수용 기준

| 문제          | `resolved` 또는 다음 bounded 상태의 조건                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| P-HITL-001    | generic governance/contract/operation과 two-consumer compatibility가 구현·검증·독립 acceptance됨                       |
| P-HITL-002    | decision taxonomy, rubric binding, stale/authority/resume negative fixtures가 통과함                                   |
| P-HITL-003    | reliance/verification/accessibility/correction/queue scenario와 rubric가 nominal human control을 차단함                |
| P-OPT-001     | multi-objective record/checker가 hard constraint, floor, Pareto/tradeoff, rollback을 검증함                            |
| P-OPT-002     | representative exact-join cohort에서 cost/time per accepted outcome이 계산되고 coverage 한계가 함께 보고됨             |
| P-OPT-003     | experiment/evidence-strength/tail-queue contract가 weak causal claim과 average-only regression을 거부함                |
| P-OPT-004     | separate profile가 hard/floor 이후 scope/purpose/impact, evidence, robust preference와 value composition을 검증함      |
| P-GATE-001    | generic gate envelope/checker와 harness/phase/HITL adapter mapping이 구현됨                                            |
| P-GATE-002    | report-only cohort, owner acceptance, rollback/kill-switch evidence 뒤 selected gate만 hard promotion됨                |
| P-GATE-003    | DAG/activation-fence/four-receipt/exception/break-glass/partial-effect fixtures가 모두 통과함                          |
| P-GATE-004    | edge binding/gate-set/DAG/order/priority/short-circuit와 six-mode/pattern fixture가 통과함                             |
| P-ARCH-001    | reuse matrix와 compatibility test가 existing assurance owner를 참조하고 중복 의미를 만들지 않음                        |
| P-ARCH-002    | successor activation checker가 generic continuation, persona substitution, premature freeze와 implicit effect를 거부함 |
| P-HISTORY-001 | selected base/plan/runtime transition이 분리되고 peer memory/Orca/Git projection에서 completion을 추론하지 않음        |

이 문제 문서의 관측 기준은 `baseline-established`로 보존한다. 이후 repository
contract/operation 구현 상태는 solution ledger에서 추적하며, runtime/독립 acceptance
조건을 충족하기 전에는 전체 문제를 무경계 `resolved`로 표시하지 않는다.

## 11. 불확실성과 충돌

- generic HITL operation의 최종 이름과 schema vocabulary는 Phase 10 architecture
  review에서 확정해야 한다.
- 사람 decision owner의 repository-wide identity/delegation source는 각 effect와
  acceptance owner를 참조해야 하며 이 보고서가 새 역할을 만들 수 없다.
- OPA/Kubernetes/GitHub failure 상태를 하나의 Boolean으로 완전 정규화할 수 없다.
- 환경 자원 비용과 human cognitive load의 local measurement baseline은 아직 없다.
- 기존 six-mode HITL이 generic contract를 consume할지 adapter로 유지할지는 compatibility
  fixtures 결과에 따라 결정해야 한다.
- decision-usability와 accessibility의 minimum threshold는 decision type과 실제 interface
  cohort 없이는 보편값을 정할 수 없다.
- causal evidence adequacy와 percentile reporting의 minimum cohort는 metric owner가
  data-generating process에 맞춰 정해야 한다.
- gate `any_of`, exception, break-glass는 generic vocabulary만으로 equivalence/authority를
  만들 수 없고 각 policy/effect owner가 결정해야 한다.
- pilot profile의 accepted schema, 실제 weight, capability evidence cadence, consent/
  privacy policy와 representative cohort는 아직 없으며 문서의 시작 profile 수치는
  fixture 예시일 뿐이다.
- gate binding/set fragment가 기존 workflow/harness/gate owner 안에서 composition될지
  새 package가 될지는 two-consumer compatibility 결과로 결정해야 한다.
- dependency/evaluation/schedule/conflict order, short-circuit, quorum, exclusive-lock
  fairness와 fail behavior는 effect tier와 실제 latency/queue/coverage evidence 없이
  하나로 고정할 수 없다.
- same-author research, plan, validation은 independent acceptance가 아니다.
