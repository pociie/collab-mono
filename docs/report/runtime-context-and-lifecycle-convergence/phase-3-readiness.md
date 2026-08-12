# Phase 3 런타임 채택 준비도 및 문서 완전성 보고서 (제품 구현 트랙 역사 기록)

## 문서 상태

- 상태: `historical-product-track; superseded-for-external-tool-consumer-scope`
- 관측 기준: `2026-08-12`
- 관측 대상: 설치된 Orca runtime, Orca repository catalog,
  `collab-mono` agent-runtime/operation 계약, 현재 Phase 3 계획 문서
- 조사 권한: read-only 상태·소스·문서 확인
- 비권한: Orca 제품 source 선택, runtime activation, terminal/worktree 정리,
  provider mutation, PR delivery
- 현재 결정: 제품 내부 구현을 선택하는 경우에만 target selection을 먼저 수행;
  외부 도구 소비자 작업은 새 external-tool-context 계획으로 진행

이 보고서는 Phase 3의 가변 실행 상태를 대신하지 않는다. 실제 phase 전이는
선택된 run의 `.collab/memory/**`에 digest-bound record로 남겨야 한다. 이 문서는
원본 대화 없이도 다음 작업자가 왜 product target을 먼저 선택해야 하는지와 어떤
증거가 있어야 구현을 시작할 수 있는지를 설명하는 정제된 준비도 보고서다.

## 2026-08-13 범위 정정

사용자는 Orca 제품을 수정·빌드·배포하려는 제품 개발자가 아니라 Orca, Git,
GitHub의 CLI/MCP/API를 이용해 이 프로젝트의 작업을 운영하는 소비자임을
명확히 했다. 따라서 이 보고서의 product repository, exact product commit,
내부 receipt API, outbox store, UI owner 요구는 **제품 내부 구현 트랙을 실제로
선택할 때만** 유효하다. 일반적인 외부 도구 소비의 entry gate가 아니다.

소비자 트랙은 다음 문서로 대체된다.

- [외부 도구 컨텍스트 운영 참조](../../reference/operations/external-tool-context-operation.md)
- [외부 도구 컨텍스트 계획](../../plan/agent-operation/external-tool-context-operation/00-roadmap.md)
- [문제 보고서](../external-tool-context-operation/problem.md)
- [해결 및 작업 이력](../external-tool-context-operation/solution.md)

소비자 트랙의 현재 판정은 `ready_with_limitations`다. 설치/공식 자료로 확인된
public surface를 사용할 수 있고, 확인되지 않은 product-level atomicity나 durable
acknowledgement는 제한사항과 gap으로 보존한다. 해당 보장이 필수인 작업만
`ask_human`/`blocked` 또는 외부 제품 owner 요청으로 전환한다.

## 결론

기존 `problem.md`, `solution.md`, roadmap과 parent Phase 3 문서는 문제, 목표,
최종 완료 조건을 충분히 설명한다. 그러나 감사 시점에는 다음 두 실행상 공백이
있었다.

1. Phase 3의 다섯 material slice가 하나의 parent plan에만 있었고 각 slice의
   entry gate, owned output, validation, retry, rollback과 successor를 가진 별도
   실행 계약이 없었다.
2. Orca 제품 repository와 exact runtime adapter가 선택되지 않았는데도
   `collab-mono`의 agent-runtime 코드가 구현 target처럼 보일 수 있었다.

이번 문서화 slice에서는 target selection을 독립된 Phase 3.1로 만들고, context
composition부터 pilot까지 Phase 3.2~3.6 실행 계약으로 분리했다. 반면 실제 source
구현은 시작하지 않았다. 현재 증거로 `collab-mono`에 타입이나 report-only adapter를
추가하는 것은 Orca 1.4.180 runtime adoption을 증명하지 못하며 Phase 3 entry gate를
우회하기 때문이다.

## 보고서 파일 계약 감사

`docs/report/**` 안건은 다음 역할을 분리해야 한다.

| 파일                    | 필수 여부             | 역할                                     | 현재 안건에서 요구되는 내용                                                   |
| ----------------------- | --------------------- | ---------------------------------------- | ----------------------------------------------------------------------------- |
| `docs/report/README.md` | 필수 공통             | 보고서 디렉터리 운영·보안·상태·추적 규칙 | topic 구조, 문제 ID, 사실/해석 구분, 민감정보 제한, 점진적 공개, lifecycle    |
| `problem.md`            | 안건별 필수           | 관측 시점의 문제 정의와 수용 기준        | P-CTX-001~008, 증거/한계, 원인, 충돌, 범위, 상태 정의                         |
| `solution.md`           | 안건별 필수           | 구현/검증/문제별 상태의 감사 장부        | Phase 1·2 결과, 현재 동작, 검증, 실패, 잔여 risk, Phase 3 transition history  |
| `phase-3-readiness.md`  | 이 안건의 보조 보고서 | 제품 target 선택 전 준비도 스냅샷        | entry gate matrix, runtime/repo/API 관측, 문서 gap, blocker, safe next action |

보조 보고서는 problem/solution의 권위를 나누지 않는다. 새로운 문제는
`problem.md`의 안정적인 문제 ID에 연결하고, 실제 변경/검증/상태 전이는
`solution.md`에 반영해야 한다. 이 파일은 Phase 3 source를 시작하기 전의
sanitized evidence snapshot이다.

## 기존 문서 완전성 평가

### 충분히 문서화된 항목

- portable Knowledge Projection, consumer Execution Context와 runtime-only Local
  Execution Envelope의 역할 구분;
- safety header, descriptor, body, just-in-time gate, completion capsule의 점진적
  공개 순서;
- raw transcript와 runtime locator의 portable context 반입 금지;
- worktree, HEAD, instruction과 base timing의 pre-start 검증;
- completion intent `once`, delivery `at_least_once_until_acknowledged`, application
  `exactly_once_idempotent`의 의미 분리;
- worker, candidate, delivery, post-merge, knowledge, work item, resource,
  lifecycle의 여덟 완료 축;
- v1 legacy/replay와 신규 v2 material dispatch의 호환 경계;
- 동일 failure fingerprint 반복 시 Task/session 재생성 중지;
- broad terminal/worktree cleanup 금지와 quarantine 우선 원칙;
- 정적 contract validity와 runtime adoption/outcome convergence의 분리.

### 감사 시 부족했던 항목

- Orca product repository와 exact commit을 선택하는 선행 phase;
- API별 owner/source path와 capability revision을 고정하는 record shape;
- 각 material slice가 소비·생산하는 receipt와 successor gate;
- create/verify/bind/start race를 검증하는 상태 기계;
- outbox producer/delivery/consumer 상태와 failure-injection 목록;
- UI projection과 canonical eight-axis state의 대조 계약;
- historical divergence를 현재 mutation fact로 사용하지 않는 재조회 절차;
- shadow, bounded pilot, rollback rehearsal과 promotion decision의 분리;
- 각 slice별 retry/replan/settlement 정책.

### 이번 문서화에서 추가한 계약

- `31-runtime-target-selection.md`
- `32-runtime-context-composition-and-persistence.md`
- `33-atomic-placement-instruction-and-dispatch.md`
- `34-durable-completion-outbox.md`
- `35-post-completion-lifecycle-convergence.md`
- `36-divergence-settlement-pilot-and-promotion.md`

이 문서들은 실행 순서와 acceptance를 상세화하지만 스스로 product target을
선택하거나 runtime authority를 만들지 않는다.

## 현재 Runtime 및 Repository 관측

### Orca runtime

- app/runtime 상태: 실행 중이며 `ready`
- app version: `1.4.180`
- 관련 capability descriptor:
  `orchestration.contract.v1`, `task-source-context.v1`,
  `workspace-run-context.v1`, `worktree.create-idempotency.v1`,
  `files.mutation-ownership.v1`
- 한계: capability 이름은 구체적인 pre-start placement receipt, active instruction
  digest, durable completion acknowledgement, exactly-once application 또는 eight-axis
  canonical store의 API/구현 위치를 증명하지 않는다.

### Orca repository catalog

- 등록된 Git repository는 감사 시점에 `collab-mono` 하나다.
- 설치된 Orca 제품 binary에 대응하는 product source repository는 catalog에서
  선택할 수 없었다.
- 따라서 runtime version과 source commit을 연결하거나 product source에 isolated
  writer를 만들 수 없다.

### 현재 integration checkout의 운영 상태

- Git 기준 branch는 `main`, 관측 HEAD는 `b7fe8c15aca1ebba58beede03af9fdfa1084f421`이다.
- Orca card는 `completed`였지만 동시에 세 Codex agent와 세 live terminal이
  관측되었다.
- Git에는 다른 문서/계약 작업의 미정산 변경이 존재했다.
- 이 상태는 card status가 writer ownership이나 settlement 증거가 아님을 다시
  보여준다. Phase 3 문서 후보는 exact HEAD에서 별도 child worktree를 만들어
  작성했다.

이 수치는 관측 시점 스냅샷이며 terminal 정리 권한이나 현재 상태를 뜻하지 않는다.

## `collab-mono` Agent Runtime 표면 감사

### 발견된 재사용 가능 표면

`apps/components/core-domain/agent-runtime`에는 다음 기반이 있다.

- capability inventory의 `inventory/descriptor/body` disclosure level;
- round/candidate/item/body/token budget을 적용하는 deterministic report-only
  `RuntimeDisclosureAdmissionPolicy`;
- repository discovery → model recommendation → deterministic admission use case;
- context sufficiency, runtime preparation, decision-gate와 enforcement posture
  vocabulary;
- runtime ledger, dispatch fence, evidence/document/session persistence ports;
- idempotent replay를 사용하는 일부 repository/aggregate 패턴;
- session handoff를 위한 Orca lifecycle anti-corruption adapter.

이 표면들은 추후 product adapter 설계의 재사용 후보이며 새 구현을 처음부터 만들
필요가 없다는 근거다.

### Phase 3에 부족한 표면

- intake v2의 complete context-admission record를 runtime에서 생성하는 composer;
- Projection digest와 Execution Context의 cross-binding;
- byte budget과 conflict-reserve budget;
- raw transcript/portable locator rejection을 실행 전에 강제하는 runtime gate;
- Local Execution Envelope의 canonical runtime-only persistence;
- exact worktree/HEAD/active-instruction worker-start receipt;
- completion intent/outbox/ack/application의 실제 Orca adapter;
- post-completion eight-axis canonical store와 UI projection;
- v2 adoption/promotion feature boundary.

### Orca adapter의 현재 권한 경계

발견된 `OrcaSessionHandoffEvidenceAdapter`는 소스 주석과 타입상 Orca lifecycle을
비권위 evidence로 보존하는 anti-corruption adapter다. 이는 올바른 경계지만,
Task 생성, placement verification, instruction binding, completion delivery 또는
workspace close를 수행하는 product adapter가 아니다.

따라서 이 저장소에 새로운 domain type 또는 report-only composition을 추가하는
것만으로는 P-CTX-002, P-CTX-003, P-CTX-005를 runtime에서 해결할 수 없다.

## Phase 3 Entry Gate 평가

| Entry gate                                    | 관측 결과                                      | 판정          | 필요한 다음 증거                                        |
| --------------------------------------------- | ---------------------------------------------- | ------------- | ------------------------------------------------------- |
| Phase 2 v2 exact schema/checker digest        | parent integration checkout에 미정산 후보 존재 | `not-settled` | accepted commit/tree와 checker/example digest           |
| Orca product repository selected and writable | repository catalog에 product source 없음       | `blocked`     | canonical product repo/remote/commit과 writer worktree  |
| exact worktree provider API known             | CLI capability 일부만 관측                     | `unknown`     | source interface와 worker-start receipt contract        |
| active instruction binding API known          | `task-source-context.v1` 이름만 관측           | `unknown`     | active instruction digest receipt API/source            |
| completion delivery/ack API known             | generic orchestration capability만 관측        | `blocked`     | exact Dispatch capability, durable ack와 error taxonomy |
| outbox/idempotent apply store selected        | 선택 없음                                      | `blocked`     | canonical store owner/schema/retention                  |
| eight-axis lifecycle store/UI owner           | contract만 있고 product owner 미선택           | `blocked`     | runtime reducer/store/projection paths와 owners         |
| telemetry owner                               | 미선택                                         | `blocked`     | adoption/rejection/ack/convergence metric owner         |
| activation and rollback owner                 | 미선택                                         | `blocked`     | feature boundary, disable/settle/quarantine procedure   |
| integration/delivery target frozen            | 미선택                                         | `blocked`     | base/push/PR target and required checks                 |

제품 내부 구현 트랙의 종합 decision은 `blocked`다. 이는 구현 난이도 때문이 아니라, source와 권한을
추정할 경우 다른 제품이나 report-only package를 잘못 수정할 수 있는 material
target ambiguity 때문이다.

## 현재 문제 ID와 준비도 관계

| 문제 ID   | 현재 저장소 상태                                   | Phase 3에서 필요한 runtime 증거                            |
| --------- | -------------------------------------------------- | ---------------------------------------------------------- |
| P-CTX-001 | v2 schema/checker로 repository 완화                | composer persistence와 v2-without-start rejection          |
| P-CTX-002 | placement mismatch semantic fence                  | atomic/create-select/verify/bind/start receipt             |
| P-CTX-003 | completion semantics 계약화                        | durable outbox, ack, duplicate apply suppression           |
| P-CTX-004 | raw transcript/schema fence와 disclosure reference | actual bounded composer and privacy/adoption telemetry     |
| P-CTX-005 | eight-axis post-completion contract                | canonical runtime router/store/UI/resource settlement      |
| P-CTX-006 | topology 용어 문서 해결                            | provider topology mapping and receipt tests                |
| P-CTX-007 | validity/adoption/convergence 분리                 | live adoption and convergence telemetry join               |
| P-CTX-008 | repeated fingerprint semantic fence                | durable checkpoint fingerprint and strategy-change routing |

## 안전하게 수행된 작업

1. 설치 runtime version/capability와 repository catalog를 read-only로 확인했다.
2. current checkout의 card status, agent/terminal liveness와 Git dirty 상태가
   수렴하지 않음을 확인했다.
3. 다른 writer의 변경을 침범하지 않도록 exact observed HEAD에서 isolated child
   worktree를 생성했다.
4. product target을 추정하지 않고 Phase 3.1 target-selection 계약을 추가했다.
5. 이후 material slice를 Phase 3.2~3.6으로 분리하고 inputs, outputs, failure
   semantics, validation, retry, rollback, settlement과 successor를 문서화했다.

source code, runtime state, provider state, 기존 terminal/worktree에는 변경을 하지
않았다.

## 문서 후보 검증 기록

| 검증                                                       | 결과                       | 해석                                                                                        |
| ---------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| targeted Prettier write/check                              | 통과                       | Phase 3.1~3.6과 readiness report가 repository formatting을 따름                             |
| phase plan strict link check                               | 0 issues, 0 warnings       | phase 사이 successor 링크가 모두 해석됨                                                     |
| readiness report strict link check                         | 0 issues, 0 warnings       | 보고서에 깨진 로컬 링크가 없음                                                              |
| `git diff --check`                                         | 통과                       | whitespace 오류 없음                                                                        |
| 첫 `npm run fitness`                                       | dependency resolution 실패 | setup-skip child에 local `node_modules`가 없어 `ajv`를 찾지 못함; 문서/contract 실패가 아님 |
| parent dependency를 `NODE_PATH`로 제공한 `npm run fitness` | 통과                       | governance, module documentation, plugin contract 통과                                      |

전체 fitness의 Turbo 단계는 실행 가능한 package fitness task가 0개라고 보고했다.
또한 child-local Turbo가 없어 사용 가능한 global 2.9.16을 사용했다는 경고가
있었다. 이번 slice는 Markdown만 변경하므로 별도 package build/typecheck는 실행하지
않았다. source phase가 활성화되면 selected product package의 local dependency와
package-scoped validation을 사용해야 한다.

첫 fitness 실패를 숨기거나 문서 실패로 오해하지 않도록 기록했다. isolated child에
새 install을 실행하거나 generated output을 만들지 않고, parent와 동일한 dependency
tree를 읽기 전용으로 사용해 최종 fitness를 검증했다.

## 제품 내부 구현 트랙을 다시 명시적으로 선택한 경우의 순서

1. parent Phase 1·2 후보를 독립 검증하고 exact commit/tree로 정산한다.
2. Orca product source repository를 등록/선택하고 canonical remote/commit을
   확인한다.
3. Phase 3.1의 아홉 질문에 source interface와 owner evidence로 답한다.
4. `.collab/memory/**`에 target-selection record를 만들고 독립 검증한다.
5. roadmap/parent Phase 3에서 Phase 3.2를 selected successor로 연결한다.
6. Phase 3.2의 exact owned source paths를 채우고 shared-worktree preflight를
   통과한다.
7. 이후 각 phase는 predecessor receipt가 accepted/settled된 뒤 하나씩 실행한다.

제품 내부 구현 트랙에서 product source가 제공되지 않는다면 다음 작업은 source 구현이 아니라 하나의
consolidated HITL 요청이어야 한다. 질문은 “어느 repository/commit과 adapter가
Orca 1.4.180의 worktree, instruction, completion, lifecycle source인가”와 그
integration/owner 정보다.

## 문서 통합 시 필요한 갱신

이 후보를 parent Phase 1·2 문서와 통합할 때 한 owner가 다음을 수행해야 한다.

- roadmap의 Phase 3 아래에 Phase 3.1~3.6 순서와 dependency를 추가;
- parent `30-runtime-adapter-and-adoption.md`의 executable slice를 새 phase 링크로
  교체하고 각 phase가 독립 실행 계약임을 명시;
- `docs/report/README.md` topic catalog에 이 readiness report를 보조 문서로 등록;
- `solution.md`에 readiness audit, blocked entry gate, isolated candidate와 검증
  결과를 날짜순으로 추가;
- P-CTX 상태는 product runtime evidence가 생기기 전까지 유지;
- link/format/reference/fitness와 final settlement를 다시 실행.

이 갱신은 parent checkout의 다른 writer가 settle된 이후에만 수행한다.

## 제품 내부 구현 트랙의 재개 조건

다음 항목이 모두 제공되면 Orca 제품 source 작업을 재개할 수 있다. 외부 도구
소비자 작업에는 이 목록을 적용하지 않는다.

- Orca product repository canonical ref와 selected full commit;
- exact runtime adapter/source module;
- worktree/HEAD/active-instruction/completion acknowledgement API contracts;
- outbox와 lifecycle canonical stores;
- telemetry, activation, rollback과 independent-validation owners;
- integration/push/PR delivery target;
- accepted Phase 2 contract digest와 clean isolated writer.

그 전에는 `collab-mono`의 reusable agent-runtime 표면을 설계 참고로만 사용하고
Phase 3 완료 또는 P-CTX runtime 해결을 주장하지 않는다.
