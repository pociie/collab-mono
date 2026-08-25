# 운영 보고서 작성 및 유지 지침

`docs/report/**`는 반복되거나 여러 계약에 걸친 운영 문제를 조사하고,
관측된 사실에서 해결 결과까지 추적하는 장기 보고서 공간이다. 이 디렉터리는
실행 계획(`docs/plan/**`), 프로젝트 지식 조합(`docs/reference/**`), 재사용 지식
(`artifacts/knowledge/**`) 또는 런타임 상태를 대신하지 않는다. 보고서는 이들을
연결하되 어느 하나의 권한도 새로 만들지 않는다.

## 디렉터리 계약

각 안건은 안정적인 kebab-case 이름의 디렉터리를 사용한다.

```text
docs/report/<topic>/
├── problem.md
├── solution.md
└── <bounded-evidence-or-assessment>.md  # 필요한 경우만
```

- `problem.md`는 증거가 가리키는 현재 상태, 기대 상태, 재현 조건, 원인,
  영향과 불확실성을 고정한다.
- `solution.md`는 선택한 해결책, 변경 이력, 검증 결과, 문제별 해결 상태와
  잔여 위험을 기록하는 안건별 canonical narrative ledger다. runtime event/state,
  mutable phase 상태 또는 acceptance의 canonical ledger가 아니며, 그 원본은
  revision/digest-bound 참조로 연결한다.
- 보조 문서는 파일럿, 전환 상태, 선택지 평가처럼 독립적으로 검토할 가치가
  있는 bounded evidence에만 사용한다. canonical 상태는 `solution.md`에서
  링크하며, 보조 문서가 별도 실행 권한이나 phase 상태를 만들지 않는다.
- 대용량 로그, 생성된 스냅샷, 원본 도구 출력과 런타임 식별자는 문서에
  복사하지 않는다. 승인된 artifact/runtime-private 경계에 두고 보고서에는
  정제된 요약과 revision/digest-bound 참조만 남긴다.

## 파일 위치 admission과 폐기 대상 root

새 파일은 먼저 정보의 state class와 owner를 정한 뒤 canonical root에 만든다.
위치가 불명확하다는 이유로 `artifacts/**` 아래에 임의의 새 디렉터리를 만들지
않는다.

| 정보 종류                              | canonical 위치                            |
| -------------------------------------- | ----------------------------------------- |
| 사람이 검토하는 문제·평가·결정·이력    | `docs/report/<topic>/**`                  |
| 선택 가능한 미래 실행 계약             | `docs/plan/**`                            |
| 재사용 가능한 규칙·schema·checker·지식 | 해당 owner의 `artifacts/**` package       |
| 현재 작업의 mutable 상태와 참조        | `.collab/memory/<work-id>/**`             |
| 정제된 immutable per-run 산출물·검토   | `.collab/artifacts/<work-id>/<run-id>/**` |
| source-namespaced local 보존           | `.collab/archive/**`                      |

`artifacts/loop-architecture/evidence/**`와 `artifacts/review/**`는 삭제되어 재생성이
금지된 compatibility root다. 원본 경로와 digest, review subject/result 분리, 알려진
history gap은 [Phase 50 migration report](loop-architecture-artifact-migration/phase-50-migration-candidate.md)와
그 report-only contract에 보존한다. 역사·guard·policy 문자열은 폐기 root를 이름으로
남길 수 있지만 live reader와 writer는 canonical report destination만 사용한다.

새 tracked 파일은 최소한 purpose, semantic owner, state class, lifecycle,
authority effect, privacy/retention, index 또는 registry 책임을 가져야 한다. 하나라도
결정되지 않으면 파일 생성을 중지하고 기존 report topic이나 runtime namespace를
선택한다.

## 작업 문맥과 원인 분석 통합 진입

과거 작업의 경로, 결정 근거 또는 실패 원인을 조사할 때는
[작업 문맥·원인 분석 문제](work-context-and-causal-analysis/problem.md)와
[해결·책임 지도](work-context-and-causal-analysis/solution.md)에서 시작한다. 이
안건은 execution provenance, runtime session, observability, review, knowledge와
narrative rationale의 원본 계약을 대체하지 않고 올바른 읽기 순서와 참조 관계를
제공한다.

- `causationId`는 event lineage를 탐색하는 연결자이며 그 자체가 실제 원인
  증거는 아니다.
- causal claim은 별도 claim ID, competing hypotheses, 반증 조건, exact evidence
  refs, 필수 join coverage와 limitation을 가져야 한다.
- 필수 join이 없으면 root cause, 성공 귀속과 효율 지표를 `unavailable`로
  유지한다. unknown을 0, 실패 또는 확정 원인으로 바꾸지 않는다.
- rationale는 사람이 작성한 결정 요약이며 prompt, transcript 또는 비공개
  chain-of-thought가 아니다.
- provenance 도입 전 과거는 `complete`, `partial`, `unavailable`로 분류하고
  누락 event나 acceptance를 소급 생성하지 않는다.
- Reasoning Evidence Retention Contract는 별도 acceptance와 activation 전까지
  `policy_refs_only_activation_off`로 취급한다.

## 안건 목록

| 안건                                      | 문제 보고서                                                     | 해결 보고서                                                       | 보조 자료                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 상태                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 작업 문맥·원인 분석과 장기 근거 관리      | [problem](work-context-and-causal-analysis/problem.md)          | [solution](work-context-and-causal-analysis/solution.md)          | [artifact-governance assessment](work-context-and-causal-analysis/artifact-governance-refactor-assessment.md), [candidate roadmap](../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | candidate requirements baseline; implementation not selected                                                                                                                                                                                                            |
| 엔지니어링 작업 운영 아키텍처             | [problem](engineering-work-operation/problem.md)                | [solution](engineering-work-operation/solution.md)                | [candidate roadmap](../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | candidate requirements baseline; implementation and runtime adoption not selected                                                                                                                                                                                       |
| 에이전트 엔지니어링 외부 도구 surface     | [problem](agent-engineering-external-tool-surface/problem.md)   | [solution](agent-engineering-external-tool-surface/solution.md)   | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | existing report; current disposition is owned by its solution ledger                                                                                                                                                                                                    |
| 에이전트 workflow pattern 신뢰성          | [problem](agent-workflow-pattern-reliability/problem.md)        | [solution](agent-workflow-pattern-reliability/solution.md)        | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | existing report; current disposition is owned by its solution ledger                                                                                                                                                                                                    |
| workspace memory 운영                     | [problem](workspace-memory-operation/problem.md)                | [solution](workspace-memory-operation/solution.md)                | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | existing report; current disposition is owned by its solution ledger                                                                                                                                                                                                    |
| 외부 도구 컨텍스트 수집·검증·재사용       | [problem](external-tool-context-operation/problem.md)           | [solution](external-tool-context-operation/solution.md)           | [read-only pilot](external-tool-context-operation/pilot-2026-08-13.md), [phase acceptance](external-tool-context-operation/phase-acceptance-2026-08-13.md), [future options](external-tool-context-operation/future-options-assessment.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | candidate ready for independent PR review                                                                                                                                                                                                                               |
| 런타임 컨텍스트 입장과 작업 생명주기 수렴 | [problem](runtime-context-and-lifecycle-convergence/problem.md) | [solution](runtime-context-and-lifecycle-convergence/solution.md) | [Phase 3 readiness history](runtime-context-and-lifecycle-convergence/phase-3-readiness.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | repository mitigation integrated; runtime adoption remains separate                                                                                                                                                                                                     |
| 런타임 컨텍스트와 생명주기 제품 구현 트랙 | —                                                               | —                                                                 | [Phase 3 readiness history](runtime-context-and-lifecycle-convergence/phase-3-readiness.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | inactive historical track; not selected                                                                                                                                                                                                                                 |
| 프롬프트 설계와 품질 엔지니어링 운영      | [problem](prompt-engineering-operation/problem.md)              | [solution](prompt-engineering-operation/solution.md)              | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | repository candidate; runtime adoption pending                                                                                                                                                                                                                          |
| 런타임 루프·에이전트 생성 산출물 경계     | [problem](runtime-loop-agent-artifact-boundary/problem.md)      | [solution](runtime-loop-agent-artifact-boundary/solution.md)      | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | repository mitigation in progress                                                                                                                                                                                                                                       |
| 6개 실행 모드 전환·승격 거버넌스          | [problem](six-mode-transition-governance/problem.md)            | [solution](six-mode-transition-governance/solution.md)            | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | report-only candidate validated; independent review pending                                                                                                                                                                                                             |
| 동일 워크트리 다중 세션 요청 조정         | [problem](worktree-request-coordination/problem.md)             | [solution](worktree-request-coordination/solution.md)             | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | promotion evidence implemented; independent review pending                                                                                                                                                                                                              |
| Orca DAG 실행 도입과 도구 경계            | [problem](orca-orchestration-execution-adoption/problem.md)     | [solution](orca-orchestration-execution-adoption/solution.md)     | [bounded capability smoke](orca-orchestration-execution-adoption/pilot-2026-08-20.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | qualification/tool candidate implemented; pilot closed unsuccessful                                                                                                                                                                                                     |
| HITL·최적화·게이트 아키텍처               | [problem](hitl-optimization-gates-architecture/problem.md)      | [solution](hitl-optimization-gates-architecture/solution.md)      | [component optimization and gate-pattern inventory](hitl-optimization-gates-architecture/component-optimization-and-gate-pattern-inventory.md), [Phase 50 calibration and independent-review readiness](hitl-optimization-gates-architecture/phase-50-calibration-and-independent-review-readiness.md), [self-pilot consent](hitl-optimization-gates-architecture/phase-50-single-user-self-pilot-consent.md), [successor activation](hitl-optimization-gates-architecture/phase-50-successor-activation.json), [representative calibration plan](hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json), [representative calibration run](hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json) | report-only repository implementation candidate v22; single-user self-pilot consent is recorded and representative collection is blocked-selected pending managed custody, while review, runtime/provider, hard-gate and integration effects remain separately admitted |
| 프로젝트 지식 저장소·검색·에이전트 소비   | [problem](project-knowledge-operation/problem.md)               | [solution](project-knowledge-operation/solution.md)               | [dated baseline](../reference/systems/project-knowledge-retrieval-baseline.md), [legacy migration inventory](project-knowledge-operation/legacy-reference-migration-inventory.md), [review packet](project-knowledge-operation/non-runtime-candidate-review-packet.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | candidate-v2 review revise; successor correction locally validated and unfrozen                                                                                                                                                                                         |
| Loop artifact package migration           | —                                                               | —                                                                 | [Phase 50 report-only migration candidate](loop-architecture-artifact-migration/phase-50-migration-candidate.md), [documentation history](documentation-progressive-disclosure/architecture-review.md), [project-knowledge review evidence](project-knowledge-operation/review-evidence/non-runtime-candidate-v3.metadata.json)                                                                                                                                                                                                                                                                                                                                                                                                                            | repository candidate; independent validation, acceptance, activation, integration, and convergence remain separate                                                                                                                                                      |

루트에 남아 있는
[GitHub work-item shadow pilot pre-entry](github-work-item-shadow-pilot-pre-entry.md)와
[GitHub work-item standardization harness hooks](github-work-item-standardization-harness-hooks.md)는
현재 topic pair 형식 이전의 bounded standalone report다. 삭제하거나 현재 상태의
canonical source로 암묵 승격하지 않는다. 구조 리팩터링 Phase 00에서 소비자와 owner를
확인하고, 대응 topic으로 연결·이동·명시적 grandfathering 중 하나를 결정한다.

## `problem.md` 필수 내용

문제 보고서는 독자가 원본 세션 전체를 다시 읽지 않고도 판단할 수 있을 만큼
구체적이어야 한다. 최소한 다음 내용을 포함한다.

1. 문서 메타데이터: 상태, 관측 기준 시각, 조사 범위, 소유자, 관련 계획과
   참조 자료를 기록하고 snapshot인지 live state인지 밝힌다.
2. 요약과 기대 상태: 무엇이 잘못되었고 정상이라면 어떤 불변조건을
   만족해야 하는지 분리한다.
3. 조사 방법과 증거 경계: 사용한 저장소 계약, 정제된 런타임 관찰, 대표 사례와
   각 자료가 증명하지 못하는 것을 쓴다.
4. 안정적인 문제 ID: `P-<DOMAIN>-NNN` 형태로 식별하고 발생 조건, 관측 증거,
   영향, 원인 가설, 검증 방법과 현재 disposition을 붙인다.
5. 사실·해석·결정 구분: 관측값은 사실, 원인 연결은 해석, 채택할 제어는
   결정으로 표시하며 상관관계를 인과관계로 바꾸지 않는다.
   `causationId` 또는 시간적 선행만으로 root cause를 확정하지 않는다.
6. 충돌과 unknown: 규범·시점·배치·기능 충돌과 미확정 정보를 기록하고,
   blocking과 제한된 실행 가능 항목을 구분한다.
   필수 evidence join이 끊겼으면 causal conclusion을 `unavailable`로 둔다.
7. 영향과 우선순위: 안전, 정확성, 비용, 복구 가능성, 사용자 경험을 기술한다.
8. 범위와 비범위: 이 저장소에서 바꿀 계약과 외부 제품/제공자에 남는 일을
   분리한다.
9. 수용 기준: 각 문제가 어떤 증거로 `resolved`, `mitigated`, `pending`,
   `not-addressed`가 되는지 미리 정의한다.

민감하거나 고카디널리티인 원본 경로, 터미널/런타임 핸들, 전체 프롬프트,
credential, 비공개 URL, replayable approval은 기록하지 않는다. 예시는 fake-safe
식별자를 사용한다.

## `solution.md` 필수 내용

해결 보고서는 최종 설명문이 아니라 감사 가능한 구현 장부다. 최소한 다음을
포함한다.

- 현재 전체 상태와 실제로 강제되는 경계;
- 선택한 설계와 채택하지 않은 대안의 이유;
- 변경 파일 또는 계약 단위의 변경 내용;
- 문제 ID에서 변경, 검증, 현재 상태로 이어지는 추적 행렬;
- 사람이 작성한 결정 요약과 원본 evidence/decision revision 참조. 비공개 추론이나
  prompt를 rationale로 요구하지 않는다;
- 이전 버전과의 호환 및 마이그레이션 정책;
- 수행한 검증 명령, 결과, 생략한 검증과 이유;
- 실패, 수정, 재검증을 포함한 날짜순 구현 이력;
- 정상·거부·unknown 경로의 현재 동작;
- rollback/중지 조건, 잔여 위험, 후속 선택 조건;
- candidate digest/branch, 독립 검토와 delivery 상태.

`resolved`는 요청된 범위의 구현과 검증이 끝났을 때만 사용한다. report-only
계약만 추가했는데 외부 런타임이 자동 집행하지 않는다면
`resolved-for-consumer-scope`, `mitigated` 또는 `pending-runtime-adoption`처럼
경계를 포함한 상태를 사용한다. 구현 작성자는 같은 candidate의 독립 acceptance를
스스로 부여하지 않는다.

## 점진적 공개 원칙

1. 제목, 상태, 요약에서 의사결정에 필요한 결론을 먼저 제공한다.
2. 문제 목록과 해결 추적표에서 안건 전체 지형을 제공한다.
3. 상세 증거, 대표 사례와 원인 분석은 해당 문제 절에서 확장한다.
4. 구현 세부와 검증 출력은 해결 보고서와 bounded evidence에서 공개한다.
5. 원본 로그와 runtime-private 값은 기본 컨텍스트 밖의 제한된 증거로 둔다.

요약이 세부 내용과 다른 권위를 가지지 않도록 문제 ID, contract revision,
candidate digest와 관측 시각을 사용한다. 새 증거가 결론을 바꾸면 기존 문장을
조용히 덮지 말고 `solution.md` 이력에 변경 이유를 남긴다.

## 생명주기

1. 조사자는 깨끗한 읽기 기준과 관측 시각을 정하고 `problem.md`를 작성한다.
2. 실행할 안건은 별도의 phase 계획을 선택한다. 보고서 체크리스트는 실행
   계약이나 mutable status board가 아니다.
3. 구현 중 가변 상태, exact candidate와 결과는 `solution.md` 또는 별도 runtime
   transition record에 기록한다. `docs/plan/**`을 상태판으로 바꾸지 않는다.
4. 검증 후 문제별 상태와 잔여 위험을 갱신한다. 저장소 candidate 완료,
   독립 acceptance, integration과 운영 activation을 분리한다.
5. 재발 시 기존 문제 ID와 실패 fingerprint를 우선 재사용한다. 의미가 다른
   원인이나 수용 기준이면 새 ID를 만든다.
6. 후속 계획은 현재 안건에 자동 연결하지 않는다. 선택 trigger, owner, entry
   gate, verification, rollback이 확정된 뒤 별도 active plan으로 전환한다.

보고서에서 반복적으로 필요한 안전 규칙은 checker, schema, fixture, reusable
knowledge 또는 owner document로 승격한다. `AGENTS.md`에는 쉽게 발견 가능한
디렉터리 설명이나 사건 연대기를 추가하지 않는다.

## 검증과 유지

- 추가한 모든 상대 링크를 확인하고 변경 Markdown을 repository formatter로
  검사한다.
- 관련 knowledge/reference index와 fitness를 실행한다.
- 폐기 대상 root에 새 파일이 생기지 않았는지, 새 tracked 파일이 canonical 위치와
  admission metadata를 가지는지 확인한다.
- 보고서의 관측 시각, candidate와 현재 상태가 어긋났다면 history를 남기고
  canonical topic narrative ledger를 갱신한다.
- merge 후 외부 상태가 바뀌면 과거 관측을 삭제하지 말고 dated follow-up 또는
  supersession 관계로 연결한다.
