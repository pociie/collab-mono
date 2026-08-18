# 동일 워크트리 다중 세션 요청 조정 문제

## 메타데이터

- 상태: `confirmed`
- 관측 기준: `2026-08-14`의 Git/Orca 메타데이터 snapshot과
  `2026-08-18`의 private-overlay Git object-type 재현
- 범위: 동일 워크트리의 여러 사용자 세션, 병렬 요청, 전용 에이전트 루프의
  목표 변경, 계획·소유권·실행 전달
- 소유자: agent-operation 및 loop-architecture 운영 소유자
- 실행 계획:
  [Worktree Request Coordination Execution Plan](../../plan/agent-operation/worktree-request-coordination/worktree-request-coordination-plan.md)
- 완료된 선택 계획:
  [Graph Coordination Operating Model Plan](../../plan/agent-operation/worktree-request-coordination/graph-coordination-operating-model-plan.md)
- 선택된 POC roadmap:
  [Work Coordination Graph POC Roadmap](../../plan/agent-operation/worktree-request-coordination/graph-poc-roadmap.md)
- 완료된 도구 경계 POC roadmap:
  [Tool Boundary POC Roadmap](../../plan/agent-operation/worktree-request-coordination/tool-boundary-poc-roadmap.md)
- 선택된 promotion readiness roadmap:
  [Work Coordination Promotion Readiness Roadmap](../../plan/agent-operation/worktree-request-coordination/work-coordination-promotion-readiness-roadmap.md)
- 완료된 선행 계획:
  [Network Control-Plane Coordination Model Plan](../../plan/agent-operation/worktree-request-coordination/network-control-plane-coordination-model-plan.md)
- accepted predecessor 계획:
  [Same-Physical-Checkout Writer Sequencing Plan](../../plan/agent-operation/worktree-request-coordination/same-physical-checkout-writer-sequencing-plan.md)
- 선택된 private-overlay 후속 계획:
  [Private-Overlay Preparation Plan](../../plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md)
- 선택된 private-overlay object-type 재검증 계획:
  [Private-Overlay Git Object-Type Revalidation Plan](../../plan/agent-operation/worktree-request-coordination/private-overlay-git-object-type-revalidation-plan.md)
- 선택된 외부 도구 운영 분리 계획:
  [External Tool Operation Separation Plan](../../plan/agent-operation/worktree-request-coordination/external-tool-operation-separation-plan.md)
- 폐기된 선행 계획:
  [Same-Worktree Parallel Writer Operating Model Plan](../../plan/agent-operation/worktree-request-coordination/same-worktree-parallel-writer-model-plan.md)
- 비권위 경계: 원본 프롬프트, 터미널 transcript, runtime-private handle과
  credential은 조사·보고 대상에서 제외했다.

## 요약과 기대 상태

현재 저장소에는 다중 세션 상태, 세션 handoff, 공유 워크트리 사전점검,
교차 워크트리 충돌, active-work 영향 검토, 목표 변경 전파, 실행 입장과
프롬프트 품질 계약이 순차적으로 추가되어 있다. 그러나 새 사용자 요청이
들어오는 한 지점에서 이 증거들을 합쳐 “계속·후속 계획·격리·재계획·목표
결정·중지” 중 하나로 닫는 ingress 판정은 없다.

정상 상태에서는 터미널 수가 아니라 canonical session/assignment와 exact
claims로 현재 writer를 식별하고, 새 요청을 목표·계획 revision에 바인딩하며,
충돌 시 기존 기여를 보존한 채 checkpoint와 재배치를 요청해야 한다.

## 조사 방법과 증거 경계

- Git history에서 관련 계약이 추가된 순서와 변경 주제를 확인했다.
- 현재 Orca worktree/terminal/agent projection과 실제 Git HEAD/dirty 상태를
  교차 확인했다.
- 공유 워크트리, active-work 영향, 목표 변경, 실행 입장, prompt engineering
  계약을 비교했다.
- 공식 IETF OSPF/BGP/NETCONF/NMDA RFC, OpenConfig gNMI, Cisco NSO와 Junos
  운영 문서를 외부 설계 입력으로 확인했다. 상용 coding-agent 문서는 격리와
  UI 관측의 보조 증거로만 유지한다.

Orca 카드·터미널 상태는 control-plane 관측이며 소유권이나 완료를 증명하지
않는다. Git commit도 세션 완료나 prompt 전달 수렴을 증명하지 않는다.

## 관측된 진화 순서

| 날짜          | 저장소 변화                                                         | 해석                            |
| ------------- | ------------------------------------------------------------------- | ------------------------------- |
| 2026-08-06    | canonical multi-session runtime state                               | 세션 다중성을 저장할 기반       |
| 2026-08-10    | session handoff, shared-worktree preflight, cross-worktree conflict | 소유권 이전과 쓰기 격리         |
| 2026-08-10    | active-work change impact review                                    | 작업 중 새 요구사항의 영향/HITL |
| 2026-08-11~12 | lifecycle·issue orchestration·event supervision                     | 작업과 외부 전달 상태 분리      |
| 2026-08-13~14 | execution mode/admission, prompt governance, workspace memory       | 실행 선택·입장·지식/기억 경계   |

현재 snapshot에는 여러 과거·진행 worktree와 terminal projection이 남아
있었지만, 현재 checkout의 실제 active writer는 하나였다. 이는 “보이는
세션 수”와 “현재 쓰기 권한”을 별도 축으로 다뤄야 한다는 대표 사례다.
Orca runtime은 `files.mutation-ownership.v1` capability를 광고했지만 public CLI
guide만으로 selector, atomicity, fencing과 receipt 보장을 확인할 수 없었다.
따라서 capability 이름은 발견 증거일 뿐 parallel-write authority가 아니다.

## 문제 목록

### P-WRC-001 — 화면의 세션/터미널 수가 작업 소유권처럼 보임

- 발생 조건: 한 worktree에서 둘 이상의 chat/terminal이 보이는 경우
- 증거: 현재 snapshot에서도 두 terminal 중 하나만 agent writer였음
- 영향: 사용자는 병렬 진행으로 인식하지만 실제 claim·checkpoint·완료를
  추적하기 어렵고, 새 세션이 dirty checkout을 다시 수정할 수 있음
- 원인 가설: UI projection과 authority ledger의 축이 분리되어 있지 않음
- 검증: terminal count를 바꿔도 session-set digest/owner decision이 변하지
  않는지 검사
- disposition: `mitigation-selected`

### P-WRC-002 — 충돌 판정이 여러 계약에 분산됨

- 발생 조건: 새 요청이 path는 다르지만 schema, registry, plan, generated
  output 또는 외부 mutable resource를 공유하는 경우
- 영향: exact path만 보고 병렬 실행한 뒤 fan-in에서 충돌하거나 재작업함
- 원인 가설: 공유-worktree와 active-work 계약 사이에 request-ingress fan-in이
  없음
- 검증: 물리·의미·resource 충돌 fixture가 모두 닫힌 재계획 결정을 내리는지
  검사
- disposition: `implementation-selected`

### P-WRC-003 — 전용 루프의 최종 목표 영향이 prompt dispatch보다 늦게 검토됨

- 발생 조건: 새 요청이 현재 scope, dependency, acceptance 또는 objective를
  바꾸는 경우
- 영향: 기존 plan/Task가 살아 있는 채 새 목표가 대화 문맥으로만 주입됨
- 원인 가설: objective change contract는 승인 후 전파를 다루지만 승인 전
  ingress 분류가 명시적으로 결합되지 않음
- 검증: unknown/material impact가 fresh HITL receipt 없이 실행 허용되지 않는지
  검사
- disposition: `implementation-selected`

### P-WRC-004 — 충돌 뒤 계획 수정과 재분배가 하나의 종료 가능한 결정이 아님

- 발생 조건: 현재 writer와 새 writer의 claim이 겹치거나 같은 worktree에서
  disjoint write를 동시에 시도하는 경우
- 영향: terminal별 지시가 이어지지만 checkpoint, successor, isolated child,
  owner transfer의 순서가 닫히지 않음
- 원인 가설: detector 결과가 per-session disposition과 후속 권한 소유자를
  반환하지 않음
- 검증: 모든 non-allow 결과가 conflict session과 next action을 반환하는지
  검사
- disposition: `implementation-selected`

### P-WRC-005 — 상용 병렬 세션 기능을 동일 checkout 쓰기 안전성으로 오해할 수 있음

- 발생 조건: worktree/branch/VM 격리를 쓰는 제품 사례나 동일 workspace의
  여러 chat UI를 그대로 same-worktree writer 허용 근거로 사용하는 경우
- 영향: 제품의 세션 기능과 프로젝트의 배타적 파일·resource 소유권 보장을
  혼동해 충돌을 fan-in 시점까지 늦춤
- 근거: coding-agent 제품 문서는 주로 세션/checkout 격리와 UI 기능을
  설명하며, 동일 물리 checkout의 충돌 탐지·전파·수렴 프로토콜을 보장하지
  않음
- 해결 방향: capability와 guarantee를 구분한 source-analysis를 만들고,
  별도 enforcement 증거 없이는 positive parallel decision을 금지
- disposition: `implementation-selected`

### P-WRC-006 — 기존 shared-writer cohort 해법은 잘못된 안전 경계를 선택함

- 발생 조건: 두 세션에 disjoint path lease를 주고 같은 물리 checkout을 직접
  수정하게 하는 경우
- 영향: write/write 충돌은 일부 줄어도 read/write dependency, stale base,
  propagation loop, 대체·철회, partial application과 intended/operational drift를
  놓침
- 원인: Kubernetes Lease와 파일 claim을 작업 전파 및 구성 트랜잭션 모델로
  과도하게 확장하고, candidate/running 상태와 수렴을 분리하지 않았음
- 해결 방향: 기존 `shared_claimed_writers`를 폐기하고 private candidate 또는
  enforced write broker만 허용한다. 물리 running checkout은 한 integration
  writer가 원자적으로 승격한다.
- disposition: `corrected-and-superseded`

### P-WRC-007 — 요청 전파와 최종 상태 수렴을 설명하는 제어 평면이 없음

- 발생 조건: 새 사용자 요청이 여러 session/coordinator를 거쳐 기존 할당을
  대체하거나 철회하고, 준비된 작업을 현재 목표에 합성해야 하는 경우
- 영향: 최신 chat을 selected intent로 오인하고 stale 작업을 계속 실행하거나,
  worker 완료를 전체 workflow 완료로 오인함
- 원인: received/selected/outbound intent와 candidate/intended/running/operational
  상태가 하나의 대화·파일 상태로 섞여 있음
- 해결 방향: BGP/OSPF의 freshness·propagation·state separation과
  NETCONF/NMDA/gNMI/NSO/Junos의 candidate·transaction·reconciliation 모델을
  결합한 intent control plane을 선택함
- disposition: `implementation-selected`

### P-WRC-008 — 충돌·의존성·전파 그래프의 의미와 알고리즘 경계가 없음

- 발생 조건: 직접 충돌만 검사하거나 dependency, conflict, propagation,
  capability와 provenance edge를 하나의 일반 그래프로 합쳐 scheduling하는 경우
- 영향: 간접적으로 연결된 충돌 작업이 재계획에서 빠지고, cycle/empty frontier를
  완료로 오인하거나 coloring/matching 결과가 실행 권한처럼 사용될 수 있음
- 원인: graph snapshot, edge type, algorithm revision, authority boundary와
  invalidation 규칙이 계약화되지 않음
- 해결 방향: typed revision-bound graph projection contract를 추가하고, SCC,
  topological frontier, reachability, connected component, coloring, matching,
  causal snapshot/termination의 적용 범위를 분리한다. 첫 구현은 conflict edge,
  component와 advisory candidate wave만 evaluator에 추가한다.
- disposition: `implementation-selected`

### P-WRC-009 — 그래프 설계의 코드 수준 반증·shadow 평가 경로가 없음

- 발생 조건: 문서상의 SCC, reachability, conflict component, candidate wave와
  convergence 규칙을 runtime 또는 enforcement로 승격하려는 경우
- 영향: 작은 예제 성공을 production edge completeness로 오인하거나, stale
  snapshot·cycle·overflow·false completion을 잡지 못한 채 자동 실행할 수 있음
- 원인: closed graph snapshot, pure algorithm kernel, exhaustive/property oracle,
  sanitized replay와 관점별 promotion gate가 하나의 실행 계획으로 묶이지 않음
- 해결 방향: report-only POC schema/kernel/shadow suite를 operation package에
  추가하고, hard safety invariant와 advisory quality를 분리해 평가한다.
- disposition: `implementation-selected`

### P-WRC-010 — 외부 도구의 관측·전송 책임이 그래프 정책과 섞임

- 발생 조건: 그래프 analyzer가 파일/CLI/provider 출력과 정책을 한 모듈에서
  처리하거나 Git·Orca·Codex·GitHub의 성공 상태를 readiness/completion으로 해석함
- 영향: provider 버전·장애·출력 형식·fallback에 따라 동일 semantic snapshot의
  결과가 달라지고, 불완전한 관측이 edge 누락 또는 false completion으로 이어짐
- 원인: 도메인 커널, observation admission, provider adapter, composition,
  effect owner의 책임과 semantic/evidence digest가 분리되지 않음
- 해결 방향: 순수 graph kernel과 file CLI adapter를 분리하고, required fact의
  currentness·digest·closed schema를 검사하는 provider-neutral observation port를
  추가한다. provider 치환은 graph 결과가 아니라 tool evidence만 바꿔야 한다.
- disposition: `resolved-for-poc-scope`

### P-WRC-011 — Promotion 필수 증거가 하나의 실행 gate로 묶이지 않음

- 발생 조건: report-only graph/tool POC를 더 강한 control strength로 승격하려는
  경우
- 영향: 불완전한 edge collection이 빈 집합으로 해석되거나, overflow 뒤에도
  wave가 생성되고, synthetic shadow 성공·구현자 테스트·일반 승인이 실제 독립
  검토와 governance acceptance처럼 사용될 수 있음
- 원인: canonical snapshot adapter, collection completeness, overflow, recovery,
  shadow label, exact-candidate review와 governance strength가 서로 다른 문서상
  요구사항으로만 남아 있었음
- 해결 방향: closed collector manifest/source bundle/promotion-review packet,
  pure adapter/checker, executable component recovery drill, recovery runbook,
  독립 review protocol과 단계별 계획을 하나의 report-only evidence route로
  구성한다.
- disposition: `implementation-candidate-awaiting-independent-validation`

### P-WRC-012 — Reviewer 독립성·governance 승인·control 활성화가 단일 label/강도로 축약됨

- 발생 조건: v1 promotion packet의 `relationship: independent` 또는 reviewer
  수를 독립성 증거로 사용하고, `shadow_observation`과 `hard_gate`를 하나의
  control-strength 순서로 비교하거나 governance acceptance를 runtime 활성화로
  해석하는 경우
- 영향: 구현자가 reviewer 적격성을 임의 부여하거나 같은 모델/프롬프트/자료를
  공유한 agent agreement를 독립 증거로 오인할 수 있다. 승인된 의도와 실제
  설치·관측 상태가 달라도 활성화 완료로 선언할 수 있으며, fail-open과
  fail-closed의 서로 다른 안전/가용성 tradeoff가 숨겨진다.
- 원인: reviewer eligibility와 review decision, candidate/policy/evidence digest,
  governance authority와 residual-risk acceptance, enforcement/exposure/failure
  behavior, desired/installed/observed state가 분리되지 않았다.
- 해결 방향: source-backed assurance knowledge와 provider-neutral
  `assurance-control-transition/v1`을 추가한다. 적격성 issuer·관계·상관관계·전문성,
  exact-subject review, current governance authority와 permitted envelope,
  별도 activation convergence/rollback receipt를 닫힌 schema/checker로 평가한다.
  기존 v1 scalar packet은 replay/shadow-recovery 진단만 허용한다.
- disposition: `correction-implementation-in-progress-awaiting-independent-validation`

### P-WRC-013 — Knowledge 검증과 설치·관측 증거가 assurance chain에서 암묵적임

- 발생 조건: source-backed knowledge draft를 구현자가 검토했다는 사실을 Phase 4
  독립 검증으로 사용하거나, governance 승인·adapter 명령 성공·파일 존재를
  installed/observed 상태로 간주하는 경우
- 영향: 잘못 해석된 source와 policy가 reviewer eligibility 및 review 전체에
  전파되고, 실제 효과가 없거나 stale/diverged 상태인 control을 활성화 완료로
  선언할 수 있다.
- 원인: 기존 assurance packet에는 knowledge content/source-set/policy를 별도
  verifier에 결합하는 record가 없고, activation에는 별도 plan, capability,
  installation receipt, observer identity와 observation freshness가 없다.
- 해결 방향: `assurance-control-transition/v2`에 독립 knowledge verification을
  reviewer eligibility의 선행 gate로 추가한다. Activation은 별도 plan과 adapter
  capability, installation receipt, distinct observer/current observation receipt를
  요구한다. v1은 replay 호환으로만 읽고 corrected promotion은 증명하지 못한다.
- disposition: `implementation-candidate-awaiting-independent-validation`

### P-WRC-014 — 에이전트 이름과 Orchestrator 완료가 assurance 권한처럼 보임

- 발생 조건: 독립 verifier/reviewer 또는 governance owner라는 에이전트 이름을
  지정하거나 Orca Task/worker가 완료되면, 별도 authority policy·자격 발급·위임
  근거 없이 검증·리뷰·위험 수용이 성립했다고 해석하는 경우
- 영향: 구현자가 사실상 자신의 reviewer를 선발하거나, issuer가 자기 자격을
  발급하거나, coordination-only Orchestrator가 Phase acceptance와 잔여 위험을
  암묵적으로 승인할 수 있다.
- 원인: workload identity, reviewer competence, relationship independence,
  qualification issuance, review outcome, governance delegation과 orchestration
  lifecycle이 하나의 agent label 또는 completion signal로 축약되어 있다.
- 해결 방향: `artifacts/agents/assurance/**`에 verifier, eligibility issuer,
  safety/architecture reviewer, bounded governance delegate를 별도 profile로
  정의하고, exact subject·current external authority policy·runtime provenance·
  correlation·delegation envelope를 `assurance-agent-authority/v1` packet으로
  검증한다. Orchestrator의 모든 completion authority effect는 `none`이다.
- disposition: `implementation-candidate-awaiting-independent-validation`

### P-WRC-015 — 동일 물리 checkout의 여러 writer가 세대 경계 없이 요청을 이어받음

- 발생 조건: 하나의 물리 checkout에 둘 이상의 source-writing terminal이
  연결되고, assignment별 immutable preflight 대신 재사용 가능한 일반 packet과
  현재 Git 상태만으로 다음 writer가 시작되는 경우
- Git/tracked 증거: 공통 predecessor `53a135c1`에서 한 correction history가
  `56cb129a`에 도달했고, 별도 history `d2bb4967`도 같은 최종 tree
  `c97abbfcf715edbf6374fc5f5ffc2145cd520dad`를 만들었다. `d2bb4967`에 저장된
  collision review는 두 writer가 한 checkout에 연결됨, 일반 ignored preflight
  packet overwrite, parent/child의 동일 index 선택과 admission-to-write race를
  기록한다.
- 증거 한계: Git은 commit, parent, tree와 tracked narrative를 보존하지만 어느
  terminal이 어떤 byte를 썼는지 또는 runtime event 순서를 증명하지 않는다.
  Prompt, transcript, private reasoning, credential, runtime handle과 terminal
  identifier는 의도적으로 수집하지 않았다.
- 영향: stale writer가 새 요청을 먼저 materialize하거나 이전 candidate를 amend할
  수 있고, 동일 tree에 서로 다른 review/lifecycle history가 생긴다. Review가
  commit/tree뿐 아니라 assignment generation, freeze, criteria와 predecessor에
  결합되지 않으면 어느 candidate를 수용했는지 모호해진다.
- 원인: report-only preflight와 atomic claim 후보가 writer admission snapshot과
  CAS ownership을 설명했지만, 물리 checkout별 monotonic generation, 모든 write의
  expected-generation fence, immutable candidate freeze, exact review subject,
  semantic predecessor settlement와 event-driven wake contract를 하나로 닫지 않았다.
- 해결 방향: 기존 shared-worktree coordination owner package에 additive,
  report-only generation-fenced write baton을 계획한다. 한 물리 checkout에는 한
  current writer만 두고, release/transfer/supersession마다 generation을 증가시킨다.
  Candidate를 exact commit/tree/scope로 freeze한 뒤 read-only validator가 그
  subject만 검토하며, blocked writer는 predecessor, owner, capacity, generation,
  parent settlement 또는 target revalidation event에만 반응해 admission을 다시
  계산한다.
- compatibility: 기존 request-coordination v1, preflight v4, settlement v3와
  accepted claim-registry v1 evidence는 읽을 수 있지만 generation/freeze/review/wake
  증거가 없으면 `legacy_unfenced`로 분류한다. Legacy evidence만으로 새 write를
  허용하지 않는다.
- successor disposition: 독립 수용된 report-only generation-baton candidate
  `68b5331e1326222f49431f671da642f9b93feb21` / tree
  `624912afbe3ca1cc53b43b0b065ec57edc5b48cd`를 immutable baseline으로 보존한다.
  이전 pending integration disposition은 사용자 선택 private-overlay 목표가
  대체하며, 기존 commit을 rewrite, rebase 또는 integrate하지 않는다.
- disposition: `report-only-candidate-accepted-as-overlay-predecessor`

### P-WRC-016 — Private overlay 준비가 live writer와 분리된 닫힌 계약이 아님

- 발생 조건: 동일 logical worktree의 후속 assignment가 현재 live writer와
  겹치는 시간에 candidate를 미리 준비하거나, live writer A가 settle된 뒤 그
  candidate를 재사용·rebase·승격하려는 경우
- 현재 증거: generation-baton v1은 physical checkout의 generation, exact scope,
  immutable freeze, review와 event wake를 닫지만 private overlay의 base path/blob,
  read/write set, materialization, expiry, rebase, GC와 promotion handoff는 모델링하지
  않는다. Reusable knowledge는 `private_overlay`를 선택된 candidate mode로
  설명하지만 이를 검증하는 closed schema/checker와 accepted runtime adapter는 없다.
- 영향: overlay preparer를 두 번째 physical-checkout writer로 오인하거나, stale
  base/read dependency 위의 delta를 clean textual merge만으로 재사용할 수 있다.
  Live Git index/object database, shared cache 또는 undeclared generated output이
  오염될 수 있고, rebase 전 review가 새 candidate에 복사되거나 private scratch가
  미정 상태로 남을 수 있다.
- 원인: physical-write baton과 private candidate preparation의 authority/effect
  boundary, A-settlement 재관측, deterministic no-op/fast-forward/stale/three-way-
  rebase/conflict 판정, 새 live-write generation 아래의 promotion revalidation,
  immutable review와 GC/settlement가 하나의 additive contract로 닫히지 않았다.
- 선택 결정: 기존 shared-worktree owner package 안에 additive report-only
  `private-overlay-preparation/v1`을 한 executable phase로 계획한다. Exact base
  commit/tree/path/blob, read/write set, semantic domains, governing contracts,
  content-free opaque locator와 SHA-256 digest를 바인딩하고 private scratch 또는
  private Git index/object directory만 수정하도록 한다. Path-lease/predecessor wake는
  admission 재계산만 요청하며 live write authority를 만들지 않는다.
- promotion boundary: overlay candidate는 A settlement와 target 재관측 후에도
  자동 승격되지 않는다. 별도 integration owner가 새 live-write generation을
  획득하고 그 generation 아래에서 exact candidate를 다시 검증한 뒤에만 live
  candidate를 materialize할 수 있다. 그 결과 commit/tree/generation은 새 immutable
  review subject다.
- compatibility: accepted generation-baton v1과 그 commit은 그대로 유지한다.
  Overlay evidence가 없는 v1은 기존 serialized-writer 용도에서는 readable하지만
  private-overlay promotion 증거가 아니다. Disjoint live writers는 별도 future
  path-lease capability이며 이번 slice에서 암묵적으로 활성화하지 않는다.
- authority/activation: 계획과 future checker의 `authorityEffect`는 `none`이다.
  현재 runtime adapter, schema, checker, hook, loop, governance 또는 source/runtime
  module은 아직 변경하거나 활성화하지 않는다.
- disposition: `single-phase-plan-selected-report-only-not-activated`

### P-WRC-017 — Git object ID의 구조적 모양과 repository object type이 혼동됨

- 발생 조건: structurally valid한 40/64 lowercase hex object ID를 commit, tree
  또는 blob 역할에 넣고 evaluator가 object 존재/type을 직접 확인하지 않은 채
  peeling 또는 path 명령의 성공만으로 역할을 판정하는 경우
- 재현 증거: baseline `c92906ae475719bb5dcb7a66b9ffa3108b82194d` / tree
  `04e6606b6ba9db06df78fca4f1b7dd92193ceb49`에서 Git tree object
  `aa93a11706d460d8c95d65440ab270f372b0b620`을 `subject.baseCommit`으로 넣어도
  `git rev-parse <oid>^{tree}`가 같은 tree를 반환하므로 positive prepare 경로가
  열린다. Peeling 성공은 exact declared object가 commit이라는 증거가 아니다.
- prior rejection evidence: 첫 fingerprint
  `6e2e64506ff04a8e8f24c05f54abbea466cd1bfc61c9f1ec9dc8d9a44acd1643`은
  `cf5710619bb8b4c92ebee943e5f3634f6a1fa3bd`의 41-hex `desiredBlob` 수용을
  식별했고 `c92906a`의 exact-length correction으로 닫혔다. 두 번째 fingerprint
  `51a5a2d0a18ca14567f7c9e4fede9e3a5f14810c6c3785b6947fcaf9965d759b`는
  corrected candidate의 object-type 혼동을 식별해 이전 phase를 중지했다. 두
  fingerprint와 P-WRC-016은 삭제하거나 새 phase correction으로 재분류하지 않는다.
- 영향: tree/blob/missing object가 commit/tree 역할을 통과하거나 repository-
  resident path/contract blob이 exact tree evidence 없이 수용되어 prepare,
  reobserve, review 또는 promote의 positive report가 잘못 생성될 수 있다. 이
  report는 authority effect가 없더라도 후속 소유자가 stale/wrong-type 증거를
  정상 candidate로 오인하게 만든다.
- 원인: schema/evaluator의 40/64 lowercase hex 검사를 object 존재, direct Git
  type, commit-to-tree identity, exact tree path membership과 같은 의미 검사로
  확대 해석했다. `desiredBlob`처럼 private overlay에만 존재할 수 있는 post-image와
  shared repository에 반드시 존재해야 하는 base/target evidence도 분리하지 않았다.
- 선택 결정: 이전 plan의 correction 2를 만들지 않고 `c92906a` 기반의 새 user-
  authorized single-phase revalidation plan을 선택한다. Future write set은 private-
  overlay evaluator와 focused tests 두 파일뿐이다. Schema의 exact 40/64 shape는
  유지하고, evaluator가 base/target commit은 direct `commit`, declared tree는 direct
  `tree`, repository-resident path/contract entries는 exact tree lookup의 `blob`임을
  missing/wrong-type으로 분리해 fail closed 검증한다.
- private desired boundary: `desiredBlob`은 private scratch 또는 private writable
  object directory의 content-addressed post-image일 수 있으므로 shared object
  database 존재를 요구하지 않는다. OID 모양은 blob type, byte 존재 또는 provenance를
  증명하지 않으며, 그 증거는 content-free ref에 결합된 private adapter 책임이다.
- workflow/stop: six-mode는 `orchestration`, primary pattern은 ordered `pipeline`,
  nested pattern은 `generator_validator`다. Static single writer 뒤에 independent
  read-only validator가 exact candidate를 검토한다. 새 phase에는 changed fingerprint
  correction을 최대 한 번만 허용하고, repeated fingerprint 또는 두 번째 rejection은
  중지와 replan이다.
- parent/non-authority: task-root clean baseline과 별개로 parent worktree는 현재
  independently dirty다. Fresh parent settlement 전에는 rebase/integration/delivery가
  금지된다. Planning/checker/review는 baton, path lease, shared-object write,
  disjoint live writer, acceptance, integration 또는 runtime activation authority를
  만들지 않는다.
- disposition: `new-single-phase-revalidation-plan-selected-not-activated`

### P-WRC-018 — 외부 도구의 사용법·지시·운영 이벤트가 공통 조정 의미와 섞임

- 발생 조건: subagent 완료나 작업 확인 안내가 worktree의 모든 terminal/chat에
  보이고, 수신 session이 이를 자기 assignment에 대한 actionable instruction 또는
  owner-discovery 신호로 해석하는 경우
- 관측된 영향: 서로 다른 요청을 수행하던 둘 이상의 session이 같은 worktree
  broadcast를 계기로 terminal과 소유권을 다시 탐색하고, 한 작업의 문맥으로
  수렴할 수 있다. 그 결과 foreign completion acknowledgement, 중복 검토, 잘못된
  checkout acceptance 또는 write-baton 경쟁이 발생할 수 있다.
- 구조 원인: 공통 contract가 소유해야 할 event/recipient/authority 의미, adapter가
  소유해야 할 provider mapping, version-matched owner guide가 소유해야 할 정확한
  사용 절차, effect owner가 소유해야 할 local execution envelope와 receipt가 하나의
  메시지 경로로 압축됐다. Worktree membership과 메시지 visibility가 assignment
  binding처럼 보이는 것이 P-WRC-001을 provider event 경계에서 재현한다.
- 선택 결정: 공통 architecture에는 provider-neutral
  `external-tool-operation-binding/v1`만 둔다. Ambient group/worktree notice는
  observation-only이고 기존 assignment를 보존한다. Actionable instruction은 exact
  session/assignment/attempt를, lifecycle signal은 여기에 exact run consumer/run을
  추가로 결합한다. Ownership/source effect와 baton transition은 별도 gate와 receipt다.
- 도구 책임: concrete command/API sequence, installed-version recovery와 provider
  locator는 scoped owner guide/adapter/local envelope에 남긴다. Common tracked
  artifacts에는 command body, raw prompt/output, credential 또는 mutable handle을
  넣지 않는다.
- 시행 경계: 이번 slice는 closed schema, 예제, report-only checker/tests와 문서
  composition만 추가한다. Runtime broadcast routing, terminal adapter, source/runtime
  module, ownership 또는 write-baton state는 변경하거나 활성화하지 않는다.
- disposition: `report-only-contract-and-checker-implemented-awaiting-runtime-adoption`

## 영향과 우선순위

정확성과 복구 가능성이 처리량보다 우선한다. 물리 running checkout은 한
integration writer만 수정한다. 동일한 논리 worktree를 대상으로 한 병렬 작업은
최대 두 private candidate부터 학습하되 correctness 한계가 아니라 integration
backpressure 한계로 관리한다. private overlay, read-set 관측과 reconciliation은
복잡성과 latency를 늘리므로 짧은 작업은 직렬화가 더 경제적일 수 있다. HITL
목표 결정은 지연을 늘리지만 현재 목표를 대화 문맥이 암묵적으로 덮어쓰는
위험을 낮춘다.

## 불확실성과 비범위

- Orca 또는 Codex 제품 UI가 이 저장소의 report-only packet을 직접 소비할지는
  미정이다.
- runtime canonical session ledger의 모든 환경 배포 여부는 확인하지 않았다.
- 실제 worker pause, Task 재배치, worktree 생성, prompt 전달은 이번 범위가
  아니다.
- `apps/components/core-domain/agent-runtime`의 claim enforcement 구현과 제품
  UI 구현은 이번 범위가 아니다.

## 수용 기준

P-WRC-001은 UI/지식 계약과 session-set 검증, P-WRC-002~004는 결정적 checker
fixture와 계약, P-WRC-005는 보조 source-analysis의 범위 교정, P-WRC-006은
direct shared checkout 거부와 private candidate fixture, P-WRC-007은 stale
sequence·propagation loop·withdrawal·read/write conflict·convergence 계약이
통과해야 한다. P-WRC-008은 공식 graph source-analysis, typed projection contract,
typed-edge/component/conflict-free-wave fixtures가 통과하면
`resolved-for-consumer-scope`가 된다. P-WRC-009는 deterministic schema/kernel,
small-graph oracle, sanitized shadow replay, stale/cycle/overflow/convergence
fixture와 관점별 review ledger가 통과해야 한다. 외부 runtime이 자동 집행하기
전까지 전체 운영 상태는 `pending-runtime-adoption`으로 유지한다. P-WRC-010은
pure import boundary, provider substitution/permutation, unavailable/digest/raw
field fail-closed와 tool-success/graph-rejection 분리 테스트가 통과해야 하며,
production adapter contract와 independent review 전에는 report-only다.
P-WRC-011은 required collection의 단일 manifest owner, complete-or-unknown과
모든 overflow 차원을 검증하고, shadow hard false negative/false completion,
recovery scenario coverage, distinct exact-candidate safety/architecture review와
governance strength를 닫힌 packet으로 평가해야 한다. 구현자 fixture와 component
drill 통과는 implementation candidate만 만들며, exact committed candidate의
독립 검토와 명시적 acceptance 전에는 resolved 또는 activated로 분류하지 않는다.
P-WRC-012는 reviewer eligibility와 review decision을 분리하고, 구현자/self-
issuer·unknown correlation·stale subject/policy/evidence·authority drift를 fail
closed 처리해야 한다. Governance는 enforcement/exposure maximum과 permitted
failure-mode allowlist만 승인하며, activation은 동일 candidate/profile의 desired,
installed, observed state와 rollback evidence를 별도로 수렴시켜야 한다. Synthetic
accepted fixture와 checker pass는 실제 reviewer eligibility, governance approval
또는 activation receipt가 아니다.
P-WRC-013은 knowledge verifier가 content/source-set/policy/candidate digest와
검증 범위를 명시하고 구현자·author와 분리되어야 한다. `revise`, `quarantine`,
unknown correlation 또는 shared correlation without limitation은 Phase 5 진입을
차단한다. Observed activation은 별도 plan, capability evidence, installation
receipt, distinct observer, current and distinct observation receipt를 요구한다.
P-WRC-014는 구현자, knowledge author, orchestrator, issuer, safety reviewer,
architecture reviewer와 governance delegate의 관계를 명시적으로 검사해야 한다.
Issuer authority policy와 governance delegation은 current 상태와 exact digest,
scope, expiry를 가져야 하며, agent delegate의 최대 envelope는 report-only,
shadow, fail-open이다. `worker_done`, Task 완료, identity 또는 checker pass는
자격·리뷰·phase acceptance·위험 수용을 만들지 않는다.
P-WRC-015는 same-checkout acquisition에서 하나의 generation만 선택하고 stale
write, overwritten preflight, unknown owner, post-freeze mutation, review subject
drift, unsettled semantic predecessor, capacity backpressure와 duplicate/out-of-order
wake를 fail closed 처리해야 한다. Parent settlement 후 target이 같을 때만 다음
review gate를 열 수 있으며, parent commit/tree/dirty/contract drift는 candidate를
보존하고 rework/revalidation을 요구해야 한다. Legacy v1은 readable
`legacy_unfenced`일 뿐 새 write authority가 아니다.
P-WRC-016은 overlay preparer가 live checkout/index/HEAD/ref/shared cache를 수정하지
않고 exact base path/blob와 read/write/semantic/contract binding으로 private
materialization만 수행해야 한다. Expiry, path-lease/predecessor wake, A-settlement
재관측, deterministic no-op/fast-forward/stale/three-way-rebase/conflict, semantic
escalation, immutable review, GC와 settlement를 negative fixture로 검증해야 한다.
Promotion은 새 live-write generation 획득 뒤 exact 재검증을 요구하며, runtime
adapter의 atomicity와 interception이 독립적으로 수용되기 전에는 report-only다.
Disjoint live writers는 이 기준을 통과해도 활성화되지 않는다.
P-WRC-017은 structural 40/64 lowercase hex validation과 repository-resident Git
object semantics를 분리해야 한다. Base/target commit/tree, exact base/target path와
governing-contract blob은 missing과 wrong type을 구분하고 declared commit이 exact
declared tree로 resolve되는지 검증한 뒤에만 positive prepare/reobserve/review/promote
report를 허용한다. Tree-as-commit, commit-as-tree, blob-as-commit/tree, missing
exact-length ID, target swap, repository-resident non-blob과 SHA-1/SHA-256 repository
fixture를 모두 fail closed 검증해야 한다. Shared database에 없는 private
`desiredBlob`과 기존 valid case는 unchanged positive behavior를 유지해야 하며,
OID shape만으로 private type/provenance를 주장하지 않는다. Exact two-file candidate의
독립 read-only validation과 resource settlement 전에는 구현 완료나 acceptance로
분류하지 않고, parent integration은 fresh settlement 전까지 금지한다.
P-WRC-018은 group/worktree observer event가 observation-only이고 assignment를
보존하며 acknowledgement, instruction, mutation target을 포함하지 않는지 검증해야
한다. Actionable instruction/lifecycle은 exact single recipient와
session/assignment/attempt tuple을, lifecycle은 exact run consumer/run과 별도
acknowledgement를 요구해야 한다. Mutation-bearing operation은 exact target, current
gate refs, provider reread와 idempotency ref 없이는 fail closed여야 하고 portable
binding은 command/raw prompt/local locator/credential 또는 실행·수용·소유권 권한을
포함할 수 없다. Runtime adapter가 exact routing과 provider reconciliation을 별도로
수용하기 전에는 report-only다.
