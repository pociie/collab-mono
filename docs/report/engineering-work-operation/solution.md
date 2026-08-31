# 엔지니어링 작업 운영 통합 해결 보고서

## 현재 상태

- record kind: `engineering-work-operation-solution/v1`
- status: `planning-baseline; implementation-not-selected`
- observed at: `2026-08-21` (`snapshot`)
- problem ref: [problem.md](problem.md)
- plan ref:
  [Loop Architecture Artifact-Governance Refactor Roadmap](../../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)
- selected phase: `none`
- runtime adoption: `not-proven`
- authority effect: `none`

이 파일은 작업 운영 안건의 canonical topic narrative ledger다. 운영 의미와
tradeoff를 설명하지만 canonical runtime ledger, phase transition, adapter
qualification, effect receipt 또는 acceptance decision을 대신하지 않는다.

## 선택한 후보 설계

하나의 새 전능한 운영 계약을 만들지 않고 기존 owner 계약을 연결한다.

```text
AI Execution Envelope
  -> Work Execution Binding
  -> Knowledge Projection and Execution Context
  -> selected semantic domains and cross-domain contract closure
  -> worktree and external-tool qualification
  -> Instruction Execution Admission
  -> execution provenance and runtime facts
  -> validation and phase acceptance
  -> delivery, integration and settlement
  -> Operational Observation and owner decision
```

`Operation Modeling Framework`는 이 연결의 partial-order projection과 drift를
검사하지만 semantic owner나 runtime driver가 아니다. 새 reusable package는 Phase
00/05/10에서 기존 계약으로 표현할 수 없는 정확한 gap, domain disposition과
owner/admission이 확인된 경우에만 후보가 될 수 있다.

## Engineering environment 책임 지도

| Surface                                  | 운영 책임                                                                         | 비책임                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------- |
| `AGENTS.md`와 operations runbook         | repository entry route, safety, task-type preflight                               | runtime state, acceptance                    |
| engineering/module operating models      | tradeoff order, module and public boundary                                        | execution/effect authority                   |
| architecture domain catalog/context map  | artifact-domain meaning, invariant, provided/consumed contract와 translation 관계 | product-domain 재분류 또는 runtime authority |
| module boundary map과 governance fitness | 구조 source와 deterministic enforcement aggregation                               | semantic truth의 자동 결정                   |
| Loop Architecture core/package           | provider-neutral meaning, schema, checker, stop and evidence rules                | live provider command/state                  |
| registry와 generated views               | purpose/stage별 owner discovery                                                   | editable authority                           |
| `artifacts/agent-loop/**`                | reusable workflow topology와 same-purpose binding                                 | current execution success                    |
| `artifacts/agents/**`                    | reusable responsibility/capability/output/validator profile                       | current assignment                           |
| knowledge/reference                      | source-backed claims, freshness, applicability                                    | instruction/effect authority                 |
| agent runtime domain/application         | mode, policy, port, lifecycle and use-case behavior                               | provider-specific mechanism                  |
| composition/adapters                     | exact runtime, model, tool, storage and provider binding                          | common semantic redefinition                 |
| `.collab/memory/**`                      | mutable current selectors, assignments, claims and lifecycle                      | long-term narrative                          |
| `.collab/artifacts/**`                   | sanitized immutable output, validation, review and receipts                       | mutable canonical state                      |
| `docs/plan/**`                           | future phase contract                                                             | execution history                            |
| `docs/report/**`                         | human-readable problem, decision, validation and residual risk                    | runtime or acceptance truth                  |

## Mode와 agent architecture

Mode는 AI 참여의 시간·구조 형태이고 pattern은 contribution topology다. Role은
책임이고 execution surface는 실제 실행 위치다. 네 축을 하나의 label로 합치지
않는다.

| Mode              | 기본 operating shape                       | 허용되는 architecture 경계                                                    |
| ----------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `communication`   | coordinator direct response                | 실제 ordered stage가 없으면 pattern activation을 주장하지 않음                |
| `investigation`   | read-only local coordinator                | material worker fan-out 전 orchestration으로 재판정                           |
| `single_task`     | one bounded owner/output                   | expert route나 bounded generator-validator; 다중 contribution은 orchestration |
| `loop`            | one checkpointed owner and phase contracts | pipeline 기본, bounded revision/route; 다중 fan-in은 orchestration            |
| `orchestration`   | explicit assignments and aggregation       | 모든 등록 pattern, capability probe, fan-in, integration and settlement 필수  |
| `session_control` | one selected session action                | 대상 session의 source/effect authority를 상속하지 않음                        |

Pattern은 `selected`, `activated`, `completed`, `accepted`, `converged`를 별도로
기록한다. Role 선언은 assignment가 아니고 assignment는 capability가 아니며,
worker completion은 output materialization이나 acceptance가 아니다.

## 재사용 artifact resolution

1. 현재 objective와 bounded slice를 고정한다.
2. 등록된 Loop, Agent, Skill, Knowledge, tool profile을 목적과 revision으로 조사한다.
3. 선택·제외한 candidate와 이유를 기록한다.
4. deterministic path와 기존 same-purpose binding을 우선한다.
5. 남은 topology, capability, independence, output 또는 settlement gap만 명시한다.
6. 그 gap에 한해 bounded dynamic loop/agent blueprint를 runtime artifact로 만든다.
7. 실제 assignment와 output/provenance가 materialize된 경우에만 사용됨을 기록한다.
8. 반복 evidence, 독립 validation, owner acceptance, rollback 이후에만 reusable
   artifact promotion 후보가 된다.

Task-local blueprint나 현재 상태는 `artifacts/loop-architecture/**`에 새 package로
저장하지 않는다. 현재 선택과 claim은 `.collab/memory/**`, sanitized immutable
blueprint/output은 `.collab/artifacts/**`를 사용한다.

## 외부 도구 결합

```text
common capability request
  -> external-tool-context
  -> exact adapter manifest and qualification
  -> assignment operation binding
  -> runtime-local exact locator/auth envelope
  -> separate authority and effect admission
  -> provider operation
  -> provider reread and normalized receipt
  -> canonical ledger and observability join
```

Git, GitHub, Orca, model provider와 observability exporter는 각각 별도 adapter다.
branch, terminal, Run, Task, Dispatch, PR 또는 dashboard 상태는 다른 lifecycle이나
권한의 source가 아니다. 지원하지 않는 capability는 arbitrary shell 실행으로 넓히지
않고 `unsupported`, `degraded`, `unknown` 또는 `unavailable`로 남긴다.

## 준수와 관측 모델

모든 material rule은 다음 수준 중 현재 증거가 지원하는 수준만 가진다.

| 수준                   | 의미                                                                            |
| ---------------------- | ------------------------------------------------------------------------------- |
| `declared`             | semantic owner 문서와 revision에 규칙이 존재한다.                               |
| `delivered`            | 선택된 consumer context에 rule ref/digest가 포함되었다.                         |
| `structurally_checked` | schema/checker가 공급된 record의 형태를 검증했다.                               |
| `runtime_observed`     | 실제 runtime/adapter가 같은 revision을 materialize한 사실이 관측됐다.           |
| `effect_enforced`      | 권한 없는 effect가 실행 경계에서 차단되고 readback receipt가 있다.              |
| `outcome_accepted`     | exact output이 validation, acceptance, integration, settlement 기준을 충족했다. |

상위 수준은 하위 수준에서 자동 도출되지 않는다. context receipt는 선택, 제외,
압축, conflict, unavailable claim과 reassessment trigger를 기록한다. instruction
admission은 material execution, writer wave와 phase transition 직전에 다시 평가한다.
Effect adapter는 prompt 준수에 의존하지 않고 별도 capability/authority gate를
적용한다.

## 도메인 중심 리팩터링과 점진적 공개

`core/`, `package/`, `hooks/`, `registry/`, `scripts/`는 의미 도메인이 아니라
정책, 계약, 연결, 투영, 검사라는 기술적 표현 역할이다. 리팩터링 slice는 한 semantic
domain의 owner 규칙, 제공·소비 계약, schema/checker, hook/runtime consumer,
adapter와 generated view를 동일 candidate revision으로 묶는다. 여러 기술 writer가
이를 구현할 수 있지만 semantic decision owner는 분할하지 않는다.

Loop Architecture의 artifact-domain model은 제품 source의 core/generic/supporting
bounded context를 대체하지 않는다. Phase 05에서 두 분류 축, domain별 책임·비책임,
ubiquitous language, invariant, provided/consumed collaboration, translation 또는
anti-corruption owner와 context-map 관계를 별도로 qualification한다. Phase 10 이후는
그 exact revision을 소비한다.

점진적 공개의 완전성은 모든 문서를 default context에 넣는 것이 아니라 다음을
서로 독립적으로 증명하는 것이다.

1. 모든 in-scope 파일이 inventory 또는 explicit exclusion에 있다.
2. 모든 material rule이 primary semantic owner와 material secondary-domain 관계를
   보존한다.
3. 모든 cross-domain 관계가 provided/consumed contract와 translation boundary로
   연결된다.
4. intent 또는 domain route가 generated view에서 끝나지 않고 canonical owner나
   typed unavailable 결과에 도달한다.
5. runtime consumer, adapter, observation과 acceptance가 같은 rule/contract revision을
   사용했는지는 별도 runtime evidence로 검증한다.

이 기준은 reusable 규칙과 관계의 addressability를 보장하지만 mutable runtime
state, per-run evidence, 장기 narrative, prompt body 또는 private reasoning을
`artifacts/loop-architecture/**`로 복사하지 않는다.

관측은 Facts→Traces→Metrics→Diagnostics→Signals→Decisions를 분리한다. required
join은 objective, mode/envelope, pattern execution, assignment, Run/Task/Dispatch,
worktree/HEAD/tree, tool context/adapter, acknowledgement, output, validation,
acceptance, delivery/integration, settlement을 포함한다. 필수 edge가 없으면 success,
efficiency와 causal attribution은 `unavailable`이다.

## 교차 phase 최적화 계약

최적화는 별도 의미 도메인이나 독립 phase가 아니다. 기존
[Engineering Optimization Governance](../../../artifacts/agent-loop/improvement/engineering-optimization/engineering-optimization-governance.md)를
따르는 cross-cutting concern으로 두고, Phase 00의 관측 기준선부터 Phase 70의
평가·retirement까지 같은 candidate identity로 이어간다. 새 reusable optimization
package는 기존 owner 계약으로 표현할 수 없는 gap이 Phase 00에서 관측되고 Phase
05의 domain disposition과 Phase 10의 owner/file admission을 통과한 경우에만
검토한다.

각 최적화 후보는 최소한 다음을 기록한다.

```text
objectiveRef and candidateRevision
measuredDimension and unit
coldOrWarmCondition
baselineValue and candidateValue
correctnessAuthorityPrivacyRecoverabilityGuardrails
filesBytesProcessesParsesHashesAffected
cacheKey and invalidationInputs
shiftedCost and maintenanceImpact
unavailableOrConflictingEvidence
rollbackOwner and reassessmentTriggers
```

최적화 대상과 phase별 책임은 다음처럼 분리한다.

| 대상               | 적용 방식                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 문서와 context     | 하나의 작은 default router, owner-terminal bounded route, default file/byte/token-estimate/hop 측정, exhaustive inventory의 지연 로딩                                          |
| schema와 property  | 공통 envelope와 state별 discriminated payload, `$defs`/`$ref` 및 digest ref 재사용, omission과 `not_applicable` 구분, property/payload budget                                  |
| operation graph    | adjacency/reverse-dependency index, stable topological projection, 변경된 rule/domain/edge의 증분 invalidation과 full-check 동치성                                             |
| checker와 script   | inventory/parse/hash의 공유, compiled validator와 canonicalization utility 재사용, change-to-check DAG, bounded parallel execution, deterministic finding order                |
| context/prompt     | objective/domain-closure/owner-rule/role-stage-risk digest 기반 cache key, delta context, selected/excluded/compressed claim 보존, stale cache 강제 무효화                     |
| migration          | semantic-domain slice 단위 one-way compatibility, dual write 금지, content-addressed relocation, reader·payload·property 비용 비교                                             |
| runtime/telemetry  | metrics는 저카디널리티 속성만 사용하고 고카디널리티 ID는 trace/evidence join으로 이동하며 attribute budget과 overflow를 typed finding으로 보고                                 |
| evaluation         | authority/privacy/semantic/destructive Tier 0은 exhaustive negative case를 유지하고 나머지는 risk-based pairwise/t-way 조합으로 축소                                           |
| worktree operation | Git, Orca, assignment, terminal, contribution, PR, memory settlement를 한 reconciliation view에서 별도 축으로 비교하고 stale projection과 미정산 resource를 typed queue로 관리 |

빠른 실행이나 작은 payload만으로 최적화를 판정하지 않는다. cold와 warm 결과,
정확성, false positive/negative, 운영자 부담, 유지보수 비용, cache 무효화 정확성,
복구·rollback을 함께 비교한다. correctness, authority, privacy, semantic closure,
recoverability 중 하나라도 깨지면 다른 수치의 개선으로 보상할 수 없다. 측정할 수
없는 값은 0으로 바꾸지 않고 `unavailable`로 남기며 수치 임계값은 대표 evidence가
생긴 뒤 owner가 결정한다.

조사 근거는 [JSON Schema 구조화와 `$defs`/`$ref`](https://json-schema.org/understanding-json-schema/structuring),
[Ajv schema compile/reuse 지침](https://ajv.js.org/guide/managing-schemas.html),
[NIST ACTS 조합 테스트](https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software),
[OpenTelemetry metric cardinality 지침](https://opentelemetry.io/docs/specs/otel/metrics/supplementary-guidelines/),
[Diátaxis 문서 역할 분리](https://diataxis.fr/),
[AWS ADR process](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html),
[Git worktree lifecycle](https://git-scm.com/docs/git-worktree)이다. 이 자료는 설계
근거일 뿐 repository authority나 acceptance를 부여하지 않는다.

## 계획 반영 구조

| 문제        | 주 책임 phase                       | 계획된 결과                                                                                                                                      |
| ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `P-EWO-001` | Phase 00/05/10                      | environment/runtime/adapter와 semantic-domain 책임 및 소비자 matrix                                                                              |
| `P-EWO-002` | Phase 20                            | end-to-end partial-order와 lifecycle mapping                                                                                                     |
| `P-EWO-003` | Phase 10/60/70                      | 준수 수준, bypass/unsupported disposition과 runtime 증거                                                                                         |
| `P-EWO-004` | Phase 20/50/70                      | mode×pattern×role×surface compatibility/activation fixtures                                                                                      |
| `P-EWO-005` | Phase 00/50/70                      | reusable resolution, dynamic gap, promotion evidence                                                                                             |
| `P-EWO-006` | Phase 55/60                         | external-tool qualification, effect/readback binding                                                                                             |
| `P-EWO-007` | Phase 20/55/60                      | worktree/Git/runtime/provider state axes와 joins                                                                                                 |
| `P-EWO-008` | Phase 40/60/70                      | context delivery/materialization/application/reassessment evidence                                                                               |
| `P-EWO-009` | Phase 00/60/70                      | request-to-settlement coverage와 typed unavailable                                                                                               |
| `P-EWO-010` | Phase 55                            | package migration과 live runtime parity 사이의 qualification gate                                                                                |
| `P-EWO-011` | Phase 00/05/10/20/30/40/50/55/60/70 | domain qualification, rule/relationship coverage, bounded route closure, domain-slice migration, adapter translation과 runtime parity            |
| `P-EWO-012` | Phase 00/05/10/20/30/40/50/55/60/70 | 동일 candidate의 측정 기준선, semantic IR/property budget, incremental graph/context/checker, 운영 정산, telemetry cardinality와 risk-based 평가 |

## 채택하지 않은 대안

- **문서 router에 모든 운영 권한 부여:** generated discovery가 semantic/runtime
  authority가 되므로 거부한다.
- **하나의 새 거대 운영 schema 생성:** 기존 owner 계약과 lifecycle을 중복하므로
  Phase 00/05/10의 gap·domain·owner 판단 전에는 거부한다.
- **`core/package/hooks/registry/scripts`별 독립 migration:** 한 semantic domain의
  규칙과 consumer를 여러 배치로 분할하므로 거부한다.
- **등록된 문서 수를 점진적 공개 완전성으로 사용:** 규칙, secondary domain,
  cross-domain contract, owner route와 runtime consumer를 증명하지 못하므로
  별도 coverage dimension을 유지한다.
- **prompt 준수만으로 effect 안전성 보장:** LLM의 누락·충돌·stale context를
  deterministic하게 막지 못하므로 거부한다.
- **Task 또는 commit 완료를 end-to-end 성공으로 사용:** validation, acceptance,
  integration과 settlement를 증명하지 못하므로 거부한다.
- **provider 미지원 기능을 성공으로 추정:** 관측 불가능한 사실을 만들므로
  `unavailable`을 유지한다.
- **파일 수·wall time 하나만 최적화 목표로 사용:** 비용 이동과 semantic/authority
  회귀를 숨길 수 있으므로 다차원 baseline·guardrail·rollback을 요구한다.
- **모든 조합을 full Cartesian으로 반복 실행:** Tier 0 negative case 외에는 비용이
  기하급수적으로 늘고 위험 기반 우선순위를 잃으므로 pairwise/t-way와 변경 영향
  선별을 사용한다.

## 변경 이력

| 날짜       | 변경                                                                                                                                  | 검증 상태                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 2026-08-21 | engineering environment, mode/architecture, reusable artifact, external tool, conformance와 observability 요구를 계획 기준선으로 작성 | documentation candidate                                  |
| 2026-08-21 | domain-centered slice, Phase 05 qualification, cross-domain contract와 progressive-disclosure route-closure 요구를 추가               | documentation candidate                                  |
| 2026-08-21 | `P-EWO-012`와 문서/property/graph/checker/runtime/worktree의 교차 phase 측정·최적화 계약을 추가                                       | documentation candidate                                  |
| 2026-08-21 | Phase 00 r2 기준선 collector, cold/warm 측정 runner, duplicate-key guard와 legacy-root freeze checker candidate를 구현                | implementation candidate; independent validation pending |

## Phase 00 구현 checkpoint

사용자의 실행 선택은 mutable runtime snapshot에서 Phase 00 revision 2에
결합했다. 추적 문서의 `candidate/planned` 표기는 planning history로 유지하며,
실행 상태나 acceptance로 덮어쓰지 않는다. 현재 candidate는 다음을 제공한다.

- 모든 `artifacts/loop-architecture/**` 파일을 한 번 읽어 path, 역할, byte,
  line과 content digest를 산출하는 exact inventory 및 sidecar manifest;
- plan/phase/HEAD/tree/dirty-content-manifest에 결합된
  `artifact-governance-baseline/v1` schema, semantic checker와 fixtures;
- cold/warm wall/CPU/RSS와 결과 digest를 분리하고 동적 시간 출력을 제거해
  같은 checker 결과의 digest identity를 비교하는 measurement runner;
- JSON schema validation 전에 모든 Loop Architecture JSON의 duplicate key와
  invalid JSON을 거부하는 중앙 guard;
- legacy evidence/review 8개 파일의 exact digest, consumer/ref, reconstruction,
  retention과 migration-candidate destination을 동결하는 no-new-write checker.

이 checkpoint는 Phase 00 전체 완료나 후속 phase 진입을 선언하지 않는다. material
rule/consumer/adaptor 전체 inventory, representative route hop, 내부 checker
process/read/parse/hash 계측, 독립 validator acceptance와 digest-bound transition은
아직 남아 있다. 특히 자동 검사는 독립 validator 역할을 대체하지 않는다.

## 잔여 위험과 중지 조건

- 실제 runtime consumer와 adapter capability는 Phase 00/55/60 전까지 검증되지 않았다.
- 현재 architecture-domain coverage와 documentation surface가 모든 tracked file,
  material rule, secondary domain 또는 semantic consumer를 포괄하는지는 Phase
  00/05 전까지 승인되지 않는다.
- 기존 checker 통과는 runtime enforcement가 아니다.
- provider별 atomicity, acknowledgement, idempotency 또는 readback이 불명확하면
  해당 effect와 상위 준수 수준을 중지한다.
- 기존 계약으로 cross-axis 운영을 충분히 표현할 수 있는지는 inventory 결과가
  나오기 전까지 확정하지 않는다.
- 현재 관측 수치는 대표 workload나 수용 임계값이 아니다. Phase 00에서 동일 source,
  command, cold/warm 조건으로 재현되지 않으면 최적화 비교는 `unavailable`이다.
- 이 문서와 roadmap은 Phase 00을 선택하거나 runtime 변경을 허가하지 않는다.
