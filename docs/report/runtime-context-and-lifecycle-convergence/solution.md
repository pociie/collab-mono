# 런타임 컨텍스트 입장과 작업 생명주기 수렴 해결 보고서

## 현재 상태

- 전체 상태: `repository-mitigation-implemented; delivery-reconciliation-in-progress; runtime-adoption-pending`
- 저장소 구현: Phase 1(보고서/운영 계약), Phase 2(intake v2) 구현 및 집중 검증 완료
- 외부 구현: Phase 3(Orca runtime adapter, durable outbox, UI/lifecycle 수렴) 미실행
- 호환 정책: v1 legacy/replay 유지, 신규 material dispatch 문서/loop target은 v2
- 기준 일자: `2026-08-13`

이번 변경은 정적 원칙을 새로 하나 더 추가한 것이 아니라, 이미 분리되어 있던
지식, 실행 문맥, 배치, completion, settlement 증거를 하나의
`issue-execution-intake/v2` 입장 결정으로 조립했다. 저장소 checker는 부적합한
실행을 `execute_now`로 승인하지 않는다. 다만 현재 loop의 control strength는
report-only이므로 Orca 제품 runtime이 이 레코드를 실제로 생성·소비한다는 증거는
별도 Phase 3가 필요하다.

## 선택한 해결 구조

### 1. Portable context와 local execution을 분리

재사용 가능한 Knowledge Projection과 소비자 Execution Context에는 claim,
digest, assurance, sufficiency, budget, conflict/unknown만 둔다. worktree selector,
로컬 경로, terminal/capability locator는 runtime-only Local Execution Envelope로
분리하고 intake에는 opaque ref와 digest만 넣는다. 이 구조는 portable 계약의
민감정보 제한과 실제 실행의 exact locator 요구를 동시에 만족한다.

### 2. 컨텍스트를 단계별로 공개

공개 단계를 `safety_header → descriptor → body → just_in_time_gate →
completion_capsule`로 정의했다. `execute_now`에는 최소 safety header, descriptor,
just-in-time gate가 필요하다. token/byte budget 외에 conflict reserve를 두어 중요한
충돌이 단순 길이 제한 때문에 제거되지 않게 했다. 원본 transcript ref는 schema와
semantic checker 양쪽에서 거부한다.

### 3. agent 시작 전 배치 증거를 fan-in

v2 placement는 요청/관측 worktree, 예상/실제 full HEAD, 활성 instruction binding,
base 검증 시점을 한 번에 기록한다. `baseVerifiedBeforeAgentStart`가 참이 아니거나
어느 쌍이라도 다르면 execute_now가 실패한다. input accepted, terminal 생성,
worktree 이름만으로는 입장하지 않는다.

### 4. completion을 세 보장으로 분리

- intent는 `once` 생성한다.
- 전달은 ack를 받을 때까지 `at_least_once_until_acknowledged`로 재시도한다.
- 적용은 idempotency key를 사용해 `exactly_once_idempotent`로 만든다.

lane plan의 capability ref와 admission receipt ref도 일치해야 한다. 실패
fingerprint가 남거나 반복 실패 횟수가 0이 아니면 execute_now를 거부한다.
“한 번만 보내기를 시도한다”는 보장은 채택하지 않았다. 네트워크/adapter 실패에서
완료가 유실되기 때문이다.

### 5. 정적 유효성과 운영 채택을 분리

schema, fixture, fitness 통과는 contract validity다. runtime adoption은 v2 생성률,
pre-start receipt, raw transcript 배제, completion ack로 별도 관측해야 하고,
outcome convergence는 여덟 completion axis와 resource settlement로 측정해야 한다.
이 분리는 문서상 녹색을 제품상 해결로 잘못 해석하는 것을 막는다.

## 변경 내역

### 보고서 운영

- `docs/report/README.md`를 만들고 안건별 `problem.md`/`solution.md` 계약, 안정적인
  문제 ID, 사실/해석 구분, 민감정보 제한, 점진적 공개, 상태 정의와 생명주기를
  정했다.
- `problem.md`에 정제된 Orca/Codex 관측, 대표 사례, P-CTX-001~008, 원인 구조,
  충돌 분류, 범위와 수용 기준을 기록했다.
- 이 문서를 구현 장부로 두어 계획 문서에 가변 phase 상태가 들어가지 않게 했다.

### 계획과 재사용 지식

- roadmap과 네 phase 계약을 만들었다. Phase 1은 보고서/운영 계약, Phase 2는
  intake v2, Phase 2.5는 source-control reconciliation/delivery, Phase 3는
  제품 runtime 채택이다.
- 각 phase에 entry gate, owned/non-scope, completion, validation, retry/replan,
  blocker, rollback/settlement를 명시했다.
- `runtime-context-admission-and-lifecycle-convergence.md`를 재사용 procedure로
  만들고 세 context tier, 다섯 disclosure level, 충돌 처리, topology 용어,
  admission/close 순서와 telemetry 경계를 문서화했다.

### 실행 입장 계약

- intake schema가 `issue-execution-intake/v1`과 v2를 모두 읽게 했다.
- v2에는 `contextAdmission`의 일곱 묶음이 추가되었다.
  `knowledgeProjection`, `executionContext`, `localExecutionEnvelope`, `disclosure`,
  `conflictResolution`, `placement`, `completionDelivery`다.
- schema는 fake-safe ref/digest, enum, 필수 필드, budget shape, authorityEffect=`none`,
  `rawTranscriptRefs.maxItems=0`을 검사한다.
- semantic checker는 cross-field digest/count/ref 일치와 execute_now 전용 안전
  조건을 검사한다. custom JSON Schema validator에도 `maxItems` 지원을 추가했다.
- v2 fake-safe example을 추가해 실제 shape와 정상 경로를 재현할 수 있게 했다.

### 조립과 운영 문서

- issue-worktree loop를 version 5, 신규 output contract v2로 올리고 v1을
  `legacyReplayContract`로 명시했다.
- pre-route 순서에 progressive context/local execution admission을 넣고 context,
  placement, completion delivery 정책과 관측 metric을 선언했다.
- governance flow와 pre-route reference, repository agent workflow가 v2,
  portable/local 분리, pre-start receipt, report 경로를 사용하도록 갱신되었다.
- topology 표현을 `dedicated_task_root_required`, `task_root_single_writer`,
  `delegated_child_required`로 분리했다.

## 문제-해결 추적 행렬

| 문제 ID   | 적용한 제어                                                       | 검증 증거                                     | 현재 상태                  | 남은 조건                                          |
| --------- | ----------------------------------------------------------------- | --------------------------------------------- | -------------------------- | -------------------------------------------------- |
| P-CTX-001 | v2 `contextAdmission`과 execute_now semantic fan-in               | v2 정상/누락/교차필드 회귀 테스트             | `mitigated-repository`     | Orca가 신규 dispatch에 v2를 의무 소비              |
| P-CTX-002 | exact worktree/HEAD/instruction/pre-start base receipt            | mismatch 및 late verification 거부 테스트     | `mitigated-repository`     | create/verify/bind/dispatch 원자화                 |
| P-CTX-003 | capability smoke, once/at-least-once/exactly-once-idempotent, ack | 실패 fingerprint/중복/잘못된 의미 거부 테스트 | `mitigated-repository`     | durable runtime outbox와 ack adapter               |
| P-CTX-004 | 세 context tier, disclosure budget, raw transcript max 0          | Python semantic 및 AJV adversarial fixture    | `mitigated-repository`     | runtime context composer/selector 채택             |
| P-CTX-005 | 여덟 축 유지, Phase 3 convergence 계약                            | 기존 post-completion fitness와 계획 검토      | `pending-runtime-adoption` | runtime router, resource settlement, UI projection |
| P-CTX-006 | topology 용어와 placement mode 분리                               | workflow/reference review                     | `resolved-documentation`   | runtime UI/adapter가 같은 용어 사용                |
| P-CTX-007 | validity/adoption/convergence 증거 분리와 metric 선언             | loop fitness 및 보고서 추적표                 | `mitigated-repository`     | production/pilot telemetry 연결                    |
| P-CTX-008 | failure fingerprint와 repeatedFailureCount execute_now fence      | 반복 completion 실패 거부 테스트              | `mitigated-repository`     | runtime이 checkpoint fingerprint를 지속 저장       |

## 현재 기능 동작

### 정상 경로

1. 기존 knowledge, phase plan, preflight와 lane plan을 구성한다.
2. portable Projection과 Execution Context를 만들고 digest, 예산, sufficiency를
   기록한다.
3. runtime-only envelope를 만들고 agent 시작 전 배치/HEAD/instruction 영수증과
   completion capability smoke 영수증을 얻는다.
4. 모두 v2 레코드로 묶어 checker를 실행한다.
5. cross-field와 execute_now 불변조건이 모두 맞으면 checker가 valid를 반환한다.
6. runtime adapter가 채택된 환경에서만 이 결과가 writer dispatch gate가 된다.

저장소 example은 이 정상 경로의 fake-safe 레코드이며 semantic checker와 표준 JSON
Schema validator를 모두 통과한다.

### 거부 경로

다음 중 하나라도 있으면 v2 `execute_now`가 유효하지 않다.

- projection digest drift 또는 token/byte/conflict reserve 초과;
- raw transcript ref;
- insufficient context나 필수 disclosure level 누락;
- 해결되지 않은 material conflict 또는 blocking unknown;
- 요청/관측 worktree나 예상/실제 HEAD 불일치;
- instruction 미결합 또는 agent 시작 후 base 검증;
- lane plan과 completion receipt capability ref 불일치;
- capability smoke 실패, 실패 fingerprint, 반복 실패;
- 잘못된 intent/delivery/application 의미 또는 ack 누락.

checker는 상태를 고치거나 worker를 dispatch하지 않는다. coordinator는 입력을
recompose하거나 coordinator-only/alternate adapter/HITL/blocked 중 선언된 경로를
선택해야 한다.

### v1 호환 동작

v1 레코드는 기존 schema와 semantic 규칙으로 계속 검증된다. 과거 v1에 v2 receipt를
추정해 덧붙이지 않는다. loop와 workflow가 신규 material dispatch에는 v2를
요구하므로, 새 실행을 v1으로 만드는 것은 호환 사용이 아니라 adoption 위반이다.

## 검증 결과

현재 구현 시점에 다음 집중 검증이 통과했다.

| 검증                                 | 결과                  | 증명 범위                                                |
| ------------------------------------ | --------------------- | -------------------------------------------------------- |
| Python intake unit suite, 20 tests   | 통과                  | v1 호환, v2 정상 및 semantic 거부 경로                   |
| v2 example semantic checker          | 통과                  | 정상 record의 전체 semantic 조립                         |
| AJV 2020 schema/adversarial fixtures | 통과                  | 표준 schema, raw transcript 및 effectful projection 거부 |
| issue-worktree loop fitness          | 0 issues, 0 warnings  | loop 구조와 local link/invariant fitness                 |
| loop architecture strict check       | 0 issues, 0 warnings  | 공통 loop 구조                                           |
| loop/report/reference/plan links     | 모두 통과             | 변경 문서의 로컬 링크                                    |
| reference knowledge fitness          | 통과, 9 indexed pages | 필수 knowledge 구조와 index 등록                         |
| targeted Prettier check              | 통과                  | 변경된 Markdown, YAML, JSON, CJS                         |
| Python `py_compile`                  | 통과                  | checker와 test module 문법                               |
| `npm run fitness`                    | 통과                  | 전체 governance/documentation/plugin fitness             |
| `git diff --check`                   | 통과                  | whitespace 오류 없음                                     |
| `npm run typecheck`                  | 실패(기존 환경 전제)  | Reporting Prisma generated client 부재                   |

전체 fitness의 Turbo 단계는 package fitness task가 0개라고 보고했지만 상위
governance, documentation, plugin 검사는 통과했다. TypeScript 실패 경로는 이번
변경 파일 밖의 Reporting adapter/composition이며, 누락된 generated Prisma client로
인한 TS2307과 후속 implicit-any 오류다. 이번 작업은 생성 client를 만들거나 source
module을 수정하지 않았다. repository 지침에 따라 생성 output을 임의로 만들거나
commit하지 않고 실패를 잔여 환경 조건으로 기록했다. 이 검증은 Orca runtime
adoption이나 실제 workspace 정산을 증명하지 않는다.

Dedicated child에는 `node_modules`가 없어 첫 typecheck가 Node/React/Vite와 workspace
package를 해석하지 못했다. 동일 source 변경이 staged된 task root의 설치된
dependency 환경에서 다시 실행해 위 Reporting Prisma 실패로 좁혔다. 두 실행이 만든
ignored `dist`와 `*.tsbuildinfo`는 producer/source/output 정책을 먼저 기록하고
TypeScript clean plus explicit empty/generated directory 정산으로 제거했다.

`check_loop_links.py docs` 전체 실행은 이 변경 밖의 역사적 plan 문서에서 161개
missing target을 보고했다. 선택한 roadmap/phase directory, 신규 reference와
`docs/report`를 각각 다시 검사한 결과는 모두 0 issues/0 warnings였다. 광범위한
기존 link debt를 이번 delivery slice에 섞지 않는다.

## 2026-08-13 Source-Control Reconciliation Snapshot

Git, Orca와 GitHub provider를 같은 관측 창에서 다시 읽었다.

- task root는 `main@b7fe8c15aca1ebba58beede03af9fdfa1084f421`이며 provider
  `main`과 같았다.
- Git에는 수정 9개와 untracked 9개가 있었지만 Orca card는 clean/completed로
  남아 있었다. 해당 projection drift를
  `worktree.comment_git_state_drift`로 기록하고 card를 in-progress로 갱신했다.
- 18개 경로는 모두 이 runtime-context Phase 1-2 slice 소유로 분류했다. 최초
  dirty digest는
  `5deb9d700cd38ea97d315c08abf5979a2dc5b94adc7ea7db0714d98f729ad759`이다.
- `refs/collab/checkpoints/runtime-context-intake-v2-initial`에
  `e54ab287565d439ae5c33b69119ea5fc512eefdd`를 보존했다. task root settlement는
  checkpoint 전 `require_safe_checkpoint`, checkpoint 후
  `require_isolated_child`를 반환했다.
- checkpoint에서 만든 dedicated child
  `judangs/runtime-context-intake-v2-delivery`는 exact HEAD 검증 후
  `allow_current_writer`를 반환했다.
- 별도 `issue63-author` worktree의 7개 dirty 경로는 이 slice에 포함하지 않고
  독립 보존했다.

Provider에는 draft PR #75, #76, #78이 열려 있었고 모두 개별적으로는 현재
`main`에 mergeable했지만 review와 visible status가 없었다. 현재 slice는 PR #75와
세 경로, PR #76과 한 경로, PR #78과 세 경로가 겹친다. 특히 PR #78은 같은
runtime-context roadmap의 Phase 31-36 문서를 포함하므로 다음 순서를 선택했다.

1. Phase 1-2 repository mitigation을 독립 PR로 검증·전달한다.
2. required review/check gate 뒤 해당 PR을 먼저 `main`에 병합한다.
3. PR #78 published branch에 새 `main`을 merge하고 공유 문서를 semantic fan-in한다.
4. PR #78은 자체 검증과 review gate를 다시 통과해야 하며, PR #75/#76은 이
   작업에서 병합하지 않는다.

이 snapshot은 관측 및 ordering 근거다. 최종 candidate와 PR URL은 provider PR 및
runtime transition record에, merge commit과 post-merge `main` SHA는 provider effect
뒤 post-completion evidence에 기록한다. source commit이 자기 SHA를 포함하도록
재귀적으로 갱신하지 않는다.

## 대안과 결정 이유

### 모든 원본 로그를 worker context로 전달

채택하지 않았다. 조사에는 편리하지만 소비자 task와 무관한 정보, 민감 locator,
compaction과 충돌 은닉을 증가시킨다. 원본 로그는 제한된 evidence source로 두고
정제된 claim/digest만 전달한다.

### portable 계약에 로컬 경로를 직접 허용

채택하지 않았다. 실행은 쉬워지지만 재사용성, privacy와 worktree 간 안정성을
깨뜨린다. runtime-only envelope가 exact locator 요구를 담당한다.

### completion 전달을 exactly-once attempt로 제한

채택하지 않았다. 한 번의 네트워크/adapter 실패가 영구 유실이 된다. durable
at-least-once delivery와 exactly-once idempotent application을 조합했다.

### v1을 즉시 제거

채택하지 않았다. 과거 증거와 replay를 깨뜨리고 존재하지 않았던 v2 receipt를
소급 생성하도록 압박할 수 있다. 신규 실행 target만 v2로 전환했다.

### AGENTS.md에 사건 세부를 추가

채택하지 않았다. AGENTS.md는 routing/safety protocol로 짧게 유지하고, 사건은
report, 재사용 절차는 reference, 실행 계약은 plan/schema/checker에 배치했다.

## 구현 이력

### 2026-08-12 — 조사 고정

- Orca worktree/workspace/terminal과 Codex session을 정제 집계했다.
- 대표 base mismatch와 completion capability failure를 재구성했다.
- 정적 fitness 통과와 runtime adoption 부재가 공존함을 확인했다.
- P-CTX-001~008과 가장 작은 공통 수정인 intake v2를 선택했다.

### 2026-08-12 — 계약 구현

- v2 schema, semantic checker, fake-safe example과 회귀 테스트를 추가했다.
- 첫 집중 테스트에서 unusable completion test가 schema layer의 enum 거부 때문에
  semantic assertion까지 도달하지 않는 fixture 문제를 발견했다.
- capability 상태/fingerprint semantic 검증과 invalid delivery enum schema 검증을
  별도 record로 분리해 테스트 의도를 명확히 했고 20개 테스트가 통과했다.
- AJV adversarial fixture와 loop fitness가 통과했다.

### 2026-08-12 — 운영 조립과 문서화

- report 운영 지침, problem/solution, 세 phase 계획, 재사용 reference를 추가했다.
- loop output을 v2로 전환하고 v1 legacy policy, context admission과 metric을
  조립했다.
- workflow와 pre-route reference의 신규 실행 규칙과 topology 용어를 맞췄다.
- strict loop architecture/link, reference knowledge, targeted format,
  `py_compile`, 전체 `npm run fitness`, diff whitespace 검사가 통과했다.
- root typecheck는 기존 Reporting Prisma generated client 부재로 실패했다. 생성
  effect를 임의로 만들지 않고 실패 경로와 비관련 범위를 이 해결 장부에 보존했다.

### 2026-08-13 — 전달 계획과 checkpoint 정산

- stale Orca card와 실제 dirty Git 상태를 대조하고 projection을 갱신했다.
- 모든 dirty 경로를 같은 Phase 1-2 slice로 소유권 지정한 뒤 immutable checkpoint
  commit/ref를 만들었다.
- settlement 결정에 따라 dedicated delivery child를 생성하고 exact HEAD와 clean
  digest를 검증했다.
- source-control delivery phase와 재사용 가능한 no-omission/overlapping-PR 절차를
  추가하고 PR #78을 후속 serialized predecessor로 고정했다.

## 잔여 위험과 다음 단계

가장 중요한 잔여 위험은 “valid v2를 만들 수 있음”과 “runtime이 valid v2 없이는
시작하지 않음” 사이의 차이다. Phase 3에서 다음을 실제 제품 코드와 pilot으로
증명해야 한다.

- bounded source에서 Projection/Execution Context/envelope를 생성·보존하는 adapter;
- exact create/select, verify HEAD, bind instruction, dispatch의 원자적 경계;
- durable completion outbox, ack와 idempotent application;
- post-completion router가 resource 및 workspace/UI 상태까지 수렴시키는 경로;
- adoption/rejection/ack/convergence telemetry;
- 기존 divergent workspace의 명시적 settlement 또는 quarantine.

그 전까지 이 문제 전체를 `resolved`로 닫지 않는다. 저장소 범위에서는 신규
material dispatch가 v2를 사용한다는 운영 규칙과 이를 검증하는 수단이 생겼지만,
외부 runtime이 이를 우회할 가능성은 남아 있다.

## 롤백과 안전 경계

v2에 결함이 발견되면 신규 enforcement promotion을 중지하고 해당 record와 실패
fingerprint를 보존한다. v1 legacy validation은 유지되어 과거 evidence 접근이
막히지 않는다. 기존 worktree, terminal, completion record를 삭제하는 방식으로
롤백하지 않는다. schema/semantic 불일치는 같은 revision을 조용히 바꾸기보다
새 revision 또는 명시적 correction과 회귀 fixture로 해결한다.
