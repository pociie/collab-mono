# 외부 도구 컨텍스트 수집·검증·재사용 해결 및 작업 이력

## 보고서 식별 정보

- 안건 ID: `external-tool-context-operation`
- 기준 문제: [problem.md](problem.md)
- 선택 계획:
  [External Tool Context Operation Roadmap](../../plan/agent-operation/external-tool-context-operation/00-roadmap.md)
- 구현 상태: `all-selected-phases-implemented-and-verified; ready-for-independent-review`
- 소비자 준비도: `ready_with_limitations`
- 제품 구현 트랙: `inactive; not selected`
- 작업 기준 branch: `judangs/runtime-context-admission-phase31`
- 원본 기준 commit: `b7fe8c15aca1ebba58beede03af9fdfa1084f421`
- L1 구현 기준 commit: `9c8520ca0833abe589a99730865a0cbc8d87b85e`
- pilot 전 settlement commit: `0445579af5a8dabe6d341a9e10bcd7cd169732c9`
- 최종 candidate 식별: `Draft PR head commit and diff`
- 최종 통합 상태: `isolated candidate; Draft PR independent review required`
- Phase 3 pilot:
  [read-only owner-axis pilot](pilot-2026-08-13.md) `ready_with_limitations`
- Phase acceptance:
  [Phase 1~3 execution and reviewer gate](phase-acceptance-2026-08-13.md)
- 선택 가능한 후속 계획:
  [future options assessment](future-options-assessment.md)

## 해결 결정

이번 해결은 Orca product source를 찾거나 collab-mono에 report-only product adapter를
하나 더 만드는 방식이 아니다. 대신 다음 세 층을 연결한다.

```text
portable reusable knowledge
  artifacts/knowledge/{tools,operations}
              │ stable ID / claims / provenance / freshness
              ▼
project-purpose composition
  docs/reference/operations/external-tool-context-operation.md
              │ selected tool roles / gaps / disclosure / routing
              ▼
task-bound evidence
  external-tool-context/v1 + deterministic checker
              │
              ├─ portable: profiles, capabilities, gaps, decision
              └─ runtime-only: exact paths, handles, auth, provider receipts
```

이 구조는 “무엇을 알고 있는가”, “이 프로젝트에서 어떻게 조합하는가”, “이번
작업이 실제로 어떤 정보를 확인했는가”를 분리한다. 모든 층의 authority effect는
`none`이며 실제 mutation은 기존 owner gate를 통과해야 한다.

## 구현 산출물

### 1. 재사용 지식 저장소

추가/갱신한 내용:

- `knowledge:operation:external-tool-context-acquisition`
  - capability-first discovery;
  - source hierarchy;
  - consumer/product-source boundary;
  - missing-information taxonomy;
  - bounded disposition;
  - five-level progressive disclosure;
  - failure/invalidation/non-authority.
- `knowledge:tool:github`
  - provider/CLI/connected app/MCP capability family;
  - issue와 PR endpoint semantics 차이;
  - MCP toolset/read-only/host variance;
  - auth와 repository permission 분리;
  - PR checks와 Actions 사용 경계;
  - provider reread, duplicate/uncertain retry, credential retention 금지.
- `knowledge:tool:orca-cli`
  - Orca 1.4.180 dated runtime capability observation;
  - product source가 consumer entry gate가 아님을 명시;
  - atomic start/durable ack가 public surface에서 unproven임을 unknown으로 보존.
- `knowledge:tool:git`
  - official `git-status`, `git-worktree`, `git-rev-parse` machine-state sources;
  - GitHub와 external-tool context relationship.
- artifact knowledge README/index에 GitHub와 external-tool cue 추가.

### 2. 프로젝트 참조 문서

`knowledge:operation:external-tool-context-runtime`은 다음을 하나의 Collab-mono
projection으로 합성한다.

- 2026-08-12 설치/런타임 관찰의 sanitized snapshot;
- Orca/Git/GitHub의 three-owner model;
- task/effect별 primary owner, companion evidence와 금지 추론;
- progressive context procedure;
- official-information gap workflow;
- unproven atomicity/acknowledgement의 제한된 처리;
- portable execution context와 runtime-only envelope의 경계;
- refresh, evaluation, feedback와 non-authority.

### 3. `external-tool-context/v1` 계약

schema는 다음을 요구한다.

- context/objective/target revision/risk/observation time;
- selected tool and surface;
- knowledge ID/revision;
- required, observed, missing capabilities;
- reusable, official/version-matched, installed, project-owner evidence;
- freshness and refresh triggers;
- read/local mutation/external mutation intent;
- exact target and provider-reread policy;
- limitations, gaps, unknowns, decision and invalidation;
- portable privacy declaration and checker identity;
- `authorityEffect=none`.

예제는 Orca, Git, GitHub의 read-only consumer context를 구성하며
`gap:orca:compare-and-start`를 non-blocking limitation으로 보존한다. 현재 objective가
read-only이고 product atomicity를 요구하지 않기 때문에 outcome은
`ready_with_limitations`다.

### 4. semantic checker와 adversarial tests

checker는 JSON parsing 이후 다음 의미 규칙을 평가한다.

- tool ID와 stable knowledge ID 일치;
- required capability의 observed/missing total disposition;
- ready 상태의 missing required capability 거부;
- reusable/owner/installed/project evidence class 완전성;
- ready 상태의 current freshness;
- exact target requirement와 binding 존재;
- external mutation의 provider reread;
- mutation의 exact-target requirement;
- blocking gap/unknown과 ready decision 충돌;
- gap searched evidence와 blocking disposition;
- authority/privacy ceiling;
- token-like credential, mutable terminal handle, absolute local path 누출.

단위 테스트는 정상 예제뿐 아니라 missing capability, stale evidence, provider reread
누락, mutation target 누락, blocking gap, local path leakage와 terminal handle leakage를
각각 거부하는지 확인한다.

### 5. workflow와 governance 채택

- Knowledge Discovery Hook은 외부 tool consumer에게
  `external-tool-context/v1` 생성을 추가한다.
- Tool Integration Governance는 consumer context acquisition, progressive
  disclosure, product-source boundary와 gap policy를 소유한다.
- Agent Workflow는 외부 CLI/MCP/API/runtime 작업 유형과 planning gate를 추가하고
  live capability/target/auth/provider reread를 validation으로 요구한다.

### 6. 계획과 역사 기록 정정

- 새 roadmap과 독립 Phase 1~3 문서를 추가했다.
- 각 phase는 entry, owned scope, validation, completion, retry/replan, rollback,
  settlement, successor를 가진다.
- 기존 runtime-context Phase 3.1~3.6은 product implementation track으로 보존하되
  consumer scope에서는 inactive/superseded임을 표시했다.
- 기존 phase-3-readiness report는 product-track 역사 기록으로 제목과 decision을
  정정하고 새 consumer 문서로 routing한다.

### 7. 조건부 후속 채택 모델

- reusable knowledge에 L0~L7 adoption level과 선택 질문을 추가했다.
- project reference에는 O1 capability discovery부터 O7 external product
  implementation까지의 선택 trigger, dependency, owner decision, risk와 current
  readiness를 합성했다.
- `docs/plan/**`에는 일곱 선택지를 각각 독립된 조건부 계획으로 작성했다. 이
  계획들은 현재 phase의 자동 successor가 아니며 `not-selected` 상태다.
- 별도 평가 보고서는 현재 L1 유지 권고, option별 판단 근거, 필요한 관측,
  중지 조건과 artifact 위치를 설명한다.

### 8. 보고서 운영 계약

`docs/report/README.md`는 topic별 `problem.md`/`solution.md`, bounded evidence,
stable problem ID, 사실·해석·결정, progressive disclosure, 민감정보, validation,
independent acceptance와 lifecycle 규칙을 정의한다. 상세함을 원본 로그 복사로
해석하지 않고 reconstructable source/revision/problem traceability로 정의한다.

## 현재 동작 방식

후속 작업이 Orca, Git 또는 GitHub 기능을 필요로 할 때의 표준 흐름은 다음과 같다.

### 1. objective와 effect를 고정한다

작업 결과가 external tool consumer operation인지 product implementation인지 먼저
구분한다. consumer라면 필요한 capability와 read/local mutation/external mutation,
risk, target revision, owner gate를 적는다. product source는 자동 요구하지 않는다.

### 2. 최소 지식을 선택한다

artifact knowledge index에서 필요한 tool profile과 external-tool procedure를 고른다.
예를 들어 Orca worktree 검사에는 Orca+Git이 필요하고, PR checks에는 GitHub가
필요하다. 전체 지식 저장소나 command manual을 context에 넣지 않는다.

### 3. evidence hierarchy를 채운다

각 도구마다 reusable profile, official/version-matched owner source, installed
observation, project owner를 연결한다. 네 source class 중 하나가 없으면 checker가
ready를 허용하지 않는다.

### 4. gap과 unknown을 처리한다

공식 자료가 없거나 capability가 host에서 보이지 않으면 gap을 만든다. task safety에
영향이 없으면 limitation+refresh trigger로 유지할 수 있다. target/authority/atomicity/
acknowledgement/destructive recovery에 영향을 주면 external-owner/HITL/block으로
전환한다.

### 5. portable record를 검증한다

`check_external_tool_context.py`를 실행한다. 이 시점의 record에는 local path,
terminal handle, auth token, raw provider output가 없어야 한다.

### 6. just-in-time runtime envelope를 만든다

effect 직전에 exact repository/worktree/HEAD/remote/PR/item/handle/active account와
provider revision을 runtime-only boundary에서 관찰한다. 기다림, navigation, auth,
target 또는 version이 바뀌면 다시 관찰한다.

### 7. effect와 outcome을 정산한다

별도의 owner authority가 있을 때만 한 번 실행한다. timeout이나 uncertain outcome은
blind retry하지 않고 owner system을 reread한다. normalized receipt는 owner-system
축을 유지하고, one-axis success를 total completion으로 바꾸지 않는다.

### 8. feedback을 publication flow로 보낸다

stale profile, missing doc, renamed tool, unsupported option, repeated mismatch는
observation/change request로 만든다. runtime transcript 한 번으로 reusable claim을
직접 수정하지 않는다.

## 문제별 해결 추적

| 문제 ID    | 해결 상태                     | 변경 내용                                                                                    | 검증/증거                                                    | 잔여 제한                                              |
| ---------- | ----------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------ |
| P-TOOL-001 | `resolved-for-consumer-scope` | consumer/product boundary를 reusable procedure, reference, roadmap, historical report에 명시 | 문서 링크/fitness 및 plan scope review                       | product guarantee task는 별도 plan 필요                |
| P-TOOL-002 | `resolved-by-owner-axis`      | Orca/Git/GitHub three-owner routing matrix와 금지 추론 추가                                  | reference source/relationship review                         | live systems의 eventual consistency는 JIT reread 필요  |
| P-TOOL-003 | `resolved-structurally`       | four evidence classes와 freshness를 context record/checker가 요구                            | missing-class/current-freshness checker rules                | evidence 내용의 진실은 human/owner review 필요         |
| P-TOOL-004 | `resolved`                    | GitHub provider/CLI/MCP reusable profile과 index cue 추가                                    | artifact knowledge fitness, official owner-source comparison | host toolset/permission은 runtime fact                 |
| P-TOOL-005 | `resolved-with-policy`        | five gap classes와 six dispositions, blocking rule 추가                                      | gap schema/checker/reference scenario                        | 외부 owner가 문서를 제공하지 않을 수 있음              |
| P-TOOL-006 | `resolved-report-only`        | `external-tool-context/v1`, schema, example, checker 추가                                    | positive/adversarial tests                                   | production runtime 강제는 별도 promotion 필요          |
| P-TOOL-007 | `resolved`                    | level 0~4 disclosure와 portable/runtime boundary 추가                                        | privacy checker와 reference review                           | exact runtime retention implementation은 owner별 상이  |
| P-TOOL-008 | `partially-resolved`          | mutation exact target/provider reread/uncertain effect 정책과 checker 추가                   | mutation/reread adversarial tests                            | 외부 제품의 true atomicity/idempotency는 보장하지 않음 |
| P-TOOL-009 | `resolved`                    | 새 consumer roadmap/phase/report와 product-track supersession notes                          | strict links와 plan audit                                    | parent integration 후 active selection 정산 필요       |
| P-TOOL-010 | `resolved-by-route`           | observation/change request/refresh trigger 흐름 추가                                         | knowledge procedure and hook review                          | publication owner와 운영 cadence는 계속 필요           |

## 공식 자료가 없는 경우의 실제 해결 정책

이 프로젝트가 외부 제품 문서 자체를 수정할 권한이 없을 수 있으므로 “문서가 없다”를
한 가지 방법으로 해결하지 않는다.

| 상황                                 | 프로젝트가 할 수 있는 일                                          | 허용되는 결론                         | 금지되는 결론                             |
| ------------------------------------ | ----------------------------------------------------------------- | ------------------------------------- | ----------------------------------------- |
| local read capability만 확인 필요    | version/help/status와 non-mutating probe                          | 관찰한 환경/시점에서 read 가능        | 모든 version/host에서 지원                |
| owner docs와 local behavior가 다름   | conflict 기록, version/host 고정, owner request                   | dated compatibility limitation        | owner guarantee 재정의                    |
| mutation semantics가 문서화되지 않음 | alternate documented surface, HITL, block                         | 현재 task에서 unsupported/unknown     | 성공 exit가 idempotent/durable/atomic     |
| project authority가 없음             | owner decision 요청                                               | capability available but unauthorized | tool availability가 permission            |
| 반복 gap이 여러 task를 막음          | reusable knowledge change request 또는 project-owned wrapper plan | bounded local contract                | external product source를 묵시적으로 fork |
| product 내부 guarantee가 outcome임   | 별도 product implementation plan과 repo/commit/owner 요구         | consumer plan 종료                    | current consumer plan의 scope 확대        |

## 검증 기록

아래 표는 최종 검증 후 결과로 갱신한다. 실패도 원인과 재현 명령을 숨기지 않고
보존한다.

| 검증                                       | 기대 결과                               | 현재 결과                                                                                |
| ------------------------------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| external-tool context JSON/schema/examples | parse and schema valid                  | `pass; canonical example and pilot Ajv 2020 validation; pilot semantic checker 0 issues` |
| checker unit/adversarial tests             | all pass                                | `pass; 9 external-tool-context cases`                                                    |
| tool-adapter manifest regression tests     | all pass                                | `pass; 4 existing manifest cases`                                                        |
| artifact knowledge fitness                 | indexed pages valid                     | `pass; 20 indexed pages`                                                                 |
| reference knowledge fitness                | indexed pages valid                     | `pass; 10 indexed pages`                                                                 |
| documentation format checks                | no changed Markdown/JSON format errors  | `pass; 20 changed/untracked Markdown and JSON files`                                     |
| strict local link checks                   | no missing target                       | `pass; 19 changed Markdown files`                                                        |
| `git diff --check`                         | no whitespace errors                    | `pass`                                                                                   |
| wider governance fitness                   | no regression attributable to candidate | `pass; governance/module/plugin checks; Turbo 2.9.16 reported 0 package fitness tasks`   |

Ajv validation 환경에 `date-time` format plugin이 연결되지 않아 format annotation을
무시한다는 경고가 있었지만 schema structure와 두 instance validation은 통과했다.
semantic checker가 ISO date-time parsing과 timezone 존재를 별도로 검증하므로 해당
환경 차이가 acceptance hole을 만들지는 않는다.

Isolated worktree에는 local dependencies가 없어서 첫 wider fitness는
`ajv/dist/2020` module resolution에서 중단됐다. 동일 저장소 공유 설치의
`node_modules`를 `NODE_PATH`와 `PATH`에 명시해 다시 실행하자 governance,
documentation과 plugin validation이 모두 통과했다. Turbo 2.9.16은 local 설치가
아니라는 경고와 package fitness task 0개를 보고했다. 이는 candidate 실패가 아니라
환경 재현성 제한이며 CI/merge candidate에서 repository-declared dependency로 다시
확인해야 한다.

## 작업 이력

### 2026-08-12 — 제품 구현 트랙 감사

- Orca runtime/repository catalog와 collab-mono runtime surface를 read-only로
  조사했다.
- product source가 없으므로 제품 내부 adapter source mutation을 중지했다.
- Phase 3.1~3.6 product implementation contracts를 isolated worktree에서 작성했다.

### 2026-08-13 — 사용자 범위 정정

- 사용 목적이 외부 tool consumer임을 확인했다.
- product source blocker를 consumer task에 적용하지 않기로 결정했다.
- 기존 product track을 삭제하지 않고 inactive historical track으로 분류했다.

### 2026-08-13 — knowledge/reference/contract 구현

- GitHub profile과 external-tool acquisition/gap procedure를 추가했다.
- Orca/Git profile과 knowledge routing/index를 갱신했다.
- Collab-mono external-tool reference와 routing matrix를 추가했다.
- schema, example, checker, adversarial tests를 구현했다.
- knowledge hook, tool governance, agent workflow에 pre-effect gate를 연결했다.
- consumer roadmap/phase plans와 problem/solution reports를 작성했다.

### 2026-08-13 — 검증

- external-tool context schema/example을 JSON과 Ajv 2020으로 검증했다.
- semantic example checker는 0 issues를 보고했다.
- 신규 positive/adversarial 9개와 기존 adapter regression 4개가 모두 통과했다.
- artifact/reference knowledge fitness, changed-document Prettier check, strict
  local-link checks, `git diff --check`, wider governance fitness가 통과했다.
- wider fitness에서 local Turbo 부재/0 package task 경고를 확인해 위 제한으로
  기록했다.

### 2026-08-13 — candidate 정산

- credential/local runtime ID/private path의 의도하지 않은 보존 여부를 재검색했다.
- 29개 파일, 2,387 insertions와 54 deletions의 구현 candidate를 commit
  `9c8520ca0833abe589a99730865a0cbc8d87b85e`로 고정했다.
- parent integration checkout은 다른 writer의 미정산 변경이 있으므로 이 작업에서
  직접 통합하지 않고 isolated branch를 handoff한다.

### 2026-08-13 — Phase 3 bounded pilot

- worktree settlement checker가 exact candidate에서 `allow_current_writer`, finding
  0을 반환했다.
- Orca runtime/worktree, Git HEAD/tree/status, GitHub app/CLI/remote repository 상태를
  read-only로 관찰하고 owner axis를 대조했다.
- sanitized `external-tool-context/v1` pilot record와 별도 pilot 보고서를 작성했다.
- connected GitHub app success receipt의 상세 payload 제한과 Orca public atomicity
  부재를 non-blocking gap으로 유지했다.
- pilot 수행자는 implementation owner와 같으므로 독립 acceptance는 draft PR
  reviewer에게 남겼다.

### 2026-08-13 — 조건부 후속 계획과 보고 체계 완성

- L0~L7 reusable adoption model을 추가했다.
- O1~O7 project decision reference와 각 option plan을 작성했다.
- 후속 선택지 평가와 Phase 1~3 acceptance 상태 보고서를 추가했다.
- `docs/report/README.md`를 추가해 향후 안건의 problem/solution/evidence 운영,
  progressive disclosure, privacy, validation과 lifecycle 기준을 고정했다.
- 현재 선택 계획과 조건부 선택 계획을 분리하고 후속 option을 모두
  `not-selected`로 유지했다.

### 2026-08-13 — 최종 candidate 재검증

- canonical example과 read-only pilot을 Ajv 2020 schema로 검증하고 pilot semantic
  checker issue 0을 확인했다.
- external-tool checker 9개와 기존 manifest regression 4개가 모두 통과했다.
- artifact knowledge 20개, reference knowledge 10개 indexed page fitness가
  통과했다.
- 변경 Markdown 19개의 strict local link, Markdown/JSON 20개의 Prettier check와
  `git diff --check`가 통과했다.
- wider fitness는 dependency 경로가 없는 첫 시도를 기록한 뒤 공유 dependency를
  명시한 재실행에서 통과했다. Global Turbo는 package fitness task 0개 경고를
  유지했다.

## 잔여 작업과 통합 조건

작성자 범위에서 남은 구현 Phase는 없다. 다음 항목은 delivery/acceptance owner가
수행하는 외부 gate다.

1. isolated branch의 final diff와 validation을 Draft PR로 게시한다.
2. Draft PR reviewer가 bounded pilot, P-TOOL-001~010 traceability, privacy와 exact
   candidate를 독립 검토해 `accepted` 또는 `revise`를 결정한다.
3. Merge owner가 current `main`, required checks와 concurrent change를 다시 읽고
   merge 여부를 결정한다.

O1~O7은 잔여 phase가 아니라 별도 선택 가능한 계획이다. 실제 trigger와 owner
decision 없이 이 candidate의 완료 조건으로 실행하지 않는다.

## 현재 제한과 rollback

- 이번 구현은 report-only/pre-route evidence enforcement이며 production runtime을
  자동으로 차단하는 source adapter가 아니다.
- Orca compare-and-start와 durable completion ack는 해결되었다고 주장하지 않는다.
  현재 consumer scope에서 non-required limitation으로 정확히 분류되었다.
- GitHub permission/tool inventory는 task마다 JIT 관찰해야 한다.
- rollback은 workflow routing을 비활성화하되 knowledge, schema, test, report history를
  보존한다. 외부 item, worktree, terminal, credential을 삭제하지 않는다.

## 완료 정의

이 candidate의 문서/계약 구현 완료는 다음을 뜻한다.

- P-TOOL-001~010에 대한 변경과 잔여 risk가 추적 가능하다.
- 다음 worker가 stable ID로 knowledge를 찾고 project reference로 조합하며 checker로
  task context를 검증할 수 있다.
- 공식 자료가 없을 때 추측, 무한 검색 또는 무조건 product-source blocker 대신
  명시적 gap workflow를 사용할 수 있다.
- consumer task와 product implementation task가 서로 다른 plan/entry gate를 가진다.

이는 candidate integration, external mutation 권한, product runtime guarantee,
provider permission 또는 모든 future tool version의 호환성을 뜻하지 않는다.
