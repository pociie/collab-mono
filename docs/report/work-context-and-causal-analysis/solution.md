# 작업 문맥·원인 분석 통합 해결 보고서

## 현재 상태

- record kind: `work-context-and-causal-analysis-solution/v1`
- status: `phase-40-report-only-candidate`
- observed at: `2026-08-22` (`snapshot`)
- problem ref: [problem.md](problem.md)
- plan ref:
  [Loop Architecture Artifact-Governance Refactor Roadmap](../../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)
- selected phase: `phase-40-knowledge-context-and-prompt-contract-binding`, revision `2`
- runtime adoption: `not-proven`
- authority effect: `none`

이 파일은 이 안건의 **canonical topic narrative ledger**다. 사람이 검토 가능한 문제,
선택한 설계, tradeoff, 변경·검증 이력과 잔여 위험을 장기 설명한다. canonical
runtime event ledger, mutable phase state, review acceptance record, reusable owner
contract 또는 비공개 추론 저장소가 아니다.

## 선택한 후보 설계

물리적으로 하나의 ledger에 모든 내용을 복사하지 않고, 수명과 권한이 다른 원본을
안정적인 ID, revision, digest와 evidence reference로 연결한다.

```text
reusable owner contracts
  -> admitted execution/context contract
  -> canonical per-run facts and event lineage
  -> immutable sanitized evidence and review packets
  -> observation joins and causal assessment
  -> canonical topic narrative ledger
  -> reusable knowledge candidate or owner-rule change
```

각 화살표는 자동 권한 승격이 아니라 참조 관계다. 실행 사실은 보고서로 이동하지
않고, 보고서는 원본 revision과 한계를 설명한다.

## 책임과 canonical 위치

| 위치                                             | 소유 책임                                                   | 허용되는 장기 내용                                                  | 소유하지 않는 것                                              |
| ------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------- |
| `artifacts/loop-architecture/**`                 | provider-neutral reusable 계약, schema, vocabulary, checker | 공통 의미, 인과·join·privacy 불변조건                               | 작업별 실행 이력, mutable state, acceptance                   |
| `artifacts/agent-loop/**`, `artifacts/agents/**` | 재사용 가능한 실행 binding과 역할 profile                   | 계약 채택, capability/output/validation profile                     | 현재 assignment, 실제 실행 성공                               |
| `artifacts/knowledge/**`                         | source-backed reusable claim과 적용 한계                    | 검증된 재사용 지식, source/freshness/limitation                     | instruction authority, 현재 작업 상태                         |
| `.collab/memory/<work-id>/**`                    | 현재 작업의 canonical mutable ledger/projection             | event/state revision, correlation/causation edge, owner, checkpoint | 장기 서술 보고서, 공유 지식, 계획 문서                        |
| `.collab/artifacts/<work-id>/<run-id>/**`        | 정제된 불변 실행·validation·review materialization          | digest-bound receipt, output, sanitized trace/review packet         | mutable canonical state, 원본 secret·prompt·private reasoning |
| `artifacts/loop-architecture/evidence/**`        | 폐기 전 read-only migration source                          | 기존 assessment/plan의 원본 digest와 이관 관계만 한시 보존          | 새 evidence, 현재 지침, 실행 상태                             |
| `artifacts/review/**`                            | 폐기 전 read-only migration source                          | 기존 review manifest/metadata의 원본 digest와 이관 관계만 한시 보존 | 새 review, self-acceptance, runtime control                   |
| `docs/report/<topic>/problem.md`                 | 관측된 문제와 수용 기준                                     | 사실, 가설, unknown, 영향, stable problem ID                        | 구현 장부, mutable phase state                                |
| `docs/report/<topic>/solution.md`                | 안건별 canonical narrative와 변경·검증 이력                 | 사람이 작성한 결정 요약, tradeoff, traceability, residual risk      | event source of truth, private chain-of-thought               |
| `docs/report/<topic>/<bounded-evidence>`         | 사람이 검토할 assessment, review projection와 작은 manifest | source/digest-bound 평가, 검토 결과, limitation, supersession       | mutable assignment, 대용량 raw output, runtime handle         |
| `docs/plan/**`                                   | 선택 가능한 미래 실행 계약과 phase ordering                 | scope, gate, completion, validation, rollback                       | 실제 실행 이력, mutable phase 상태, 완료 증거                 |

새 assessment/review를 두 폐기 대상 root에 쓰지 않는다. 사람이 장기 검토할 수
있는 정제된 내용은 해당 `docs/report/<topic>/**`에 두고, 현재 review assignment,
selector, lifecycle과 result ref는 `.collab/memory/**`에 둔다. 실제 실행의
sanitized immutable review packet은
`.collab/artifacts/<work-id>/<run-id>/reviews/**`에 materialize한다. 보고서는 이
runtime artifact를 복사하지 않고 digest-bound ref와 사람이 읽는 결론만 유지한다.

## 폐기 root와 새 파일 admission

`artifacts/loop-architecture/evidence/**`와 `artifacts/review/**`는 다음 순서로
폐기한다.

1. 모든 파일, source digest, inbound/outbound ref, generated catalog/registry
   consumer와 historical review disposition을 inventory한다.
2. 사람이 검토하는 assessment, review result와 history는 대응하는
   `docs/report/<topic>/**` bounded evidence로 이관한다.
3. 현재 작업에서 선택·재개·검토에 필요한 mutable ref와 lifecycle은
   `.collab/memory/<work-id>/**`의 accepted runtime schema로 이관한다.
4. immutable per-run packet이 필요한 경우 `.collab/artifacts/<work-id>/<run-id>/**`
   source namespace와 digest를 보존한다.
5. source link, generated catalog, registry, checker, plan과 report를 canonical
   위치로 갱신하고 old→new relocation map을 검증한다.
6. consumer가 0이고 history/reconstructability 검증이 끝난 뒤 두 root를
   삭제한다.
7. repository fitness가 두 경로의 재생성과 목적·owner 미분류 tracked file을
   거부하도록 한다.

현재 알려진 migration class는 다음과 같다. exact destination topic/run identity는
Phase 00 owner inventory에서 고정한다.

| 기존 내용                                                | 기본 destination                                                                               | 예외/판단 조건                                      |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| documentation progressive-disclosure architecture review | `docs/report/<documentation-topic>/<bounded-review>.md`                                        | source digest와 author-unverified 상태 보존         |
| documentation progressive-disclosure improvement plan    | 선택되지 않았으면 `docs/report/**` history, 실행 대상으로 새로 선택하면 phase별 `docs/plan/**` | 계획 이력으로 실행을 추정하지 않음                  |
| project-knowledge review metadata와 manifest             | `docs/report/project-knowledge-operation/**` bounded review evidence                           | 원본 bytes를 재구성할 수 없으면 `partial` 표시      |
| 현재 review assignment, pending selector와 result ref    | `.collab/memory/<work-id>/**`                                                                  | accepted runtime schema/port가 없으면 `unavailable` |
| 새 sanitized immutable review packet                     | `.collab/artifacts/<work-id>/<run-id>/reviews/**`                                              | report에는 digest-bound projection만 유지           |

새 파일 admission은 `purpose`, `semanticOwnerRef`, `stateClass`, `canonicalRoot`,
`lifecycle`, `authorityEffect`, `privacyAndRetention`, `indexOrRegistryDisposition`을
먼저 해결해야 한다. 분류가 없으면 임의 경로를 만들지 않고 `unavailable` 또는
`owner_pending`으로 중지한다. 생성된 navigation/catalog는 projection일 뿐 새
파일 위치를 승인할 수 없다.

## 사건 계보와 실제 원인의 분리

`causationId`는 canonical event envelope에서 **바로 앞선 event**를 가리키는
event-lineage edge다. root event는 생략 대신 명시적 root marker를 사용한다.
이것만으로 실제 원인이 입증되었다고 해석하지 않는다. timestamp 역시 단독
순서·인과 증거가 아니다.

실제 원인 주장은 최소한 다음 별도 요소를 가져야 한다.

- 안정적인 `causalClaimId`와 조사 대상 outcome/symptom;
- 주장하는 원인과 competing hypotheses;
- correlation/causation/event/effect/output/validation/acceptance/settlement
  evidence refs;
- 필요한 join 목록, 관측된 join, missing edge와 coverage;
- 반증 조건, 반례, 재현 또는 비교 증거;
- `fact`, `interpretation`, `decision` 구분;
- confidence, limitation, reviewer와 disposition;
- `supported`, `partially_supported`, `rejected`, `unavailable` 중 하나의 결과.

필수 edge가 없거나 clock/source identity가 모호하면 `causalClaimId`의 결과는
`unavailable` 또는 `partially_supported`다. `causationId` 존재, 시간적 선행,
reviewer 권고, 계획의 의도만으로 `supported`를 만들지 않는다.

## Narrative rationale 계약

공통 위치는 안건별 `docs/report/<topic>/solution.md`다. 이곳의 rationale는 결과를
재현하기 위한 숨은 chain-of-thought가 아니라 다음을 포함하는 **작성된 결정 요약**이다.

- 어떤 문제 ID와 관측 사실을 다뤘는지;
- 어떤 결과와 불변조건을 채택했는지;
- 비교한 대안, 선택·거부 이유와 tradeoff;
- 어떤 evidence revision/digest를 사용했는지;
- 누가 결정했고 무엇은 아직 결정되지 않았는지;
- limitation, rollback, reassessment trigger.

재사용 가능한 의미와 불변조건은 해당 owner contract로 승격할 수 있고,
runtime ledger에는 bounded reason code, decision ref와 evidence ref만 둔다. 양쪽은
`solution.md`를 복제하지 않고 참조한다. 원본 prompt, transcript, provider-hidden
reasoning 또는 모델의 비공개 추론을 rationale로 요구하거나 사후 재구성하지 않는다.

## 작업 문맥·원인 조사 절차

1. 질문의 work/session/run/candidate/phase 범위와 관측 기준 시각을 고정한다.
2. `.collab/memory/**`의 canonical state와 event lineage를 읽되 provider adapter의
   read capability와 freshness를 함께 기록한다.
3. `.collab/artifacts/**`, 대응 `docs/report/**` bounded review projection,
   Git/provider receipt를 digest와 source namespace로 결합한다. 폐기 전 legacy
   review ref는 relocation map을 거쳐서만 읽는다.
4. 계획의 의도, owner contract의 요구, runtime 사실, review 권고, acceptance를
   서로 다른 evidence class로 분리한다.
5. required join graph를 만들고 각 edge를 `exact`, `derived`, `inferred`,
   `unavailable`로 표시한다.
6. `causationId` 계보에서 원인 가설을 만들 수는 있지만 반례와 competing
   hypotheses를 함께 조사한다.
7. 필수 join이 끊기면 root cause를 `unavailable`로 유지하고 missing edge와
   다음 관측 방법을 기록한다.
8. 결과를 이 안건의 `problem.md` ID와 `solution.md` 변경 이력에 연결한다.
9. 반복 가능하고 독립 검토된 교훈만 knowledge candidate 또는 owner-rule 변경으로
   별도 승격한다.

## Legacy 복원 정책

provenance 계약 도입 전 작업에는 retroactive event를 만들지 않는다. 복원 결과는
다음 중 하나다.

| 결과          | 기준                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------- |
| `complete`    | 요구된 사건·effect·output·validation·acceptance·settlement edge가 exact identity로 결합된다. |
| `partial`     | 일부 exact evidence가 있으나 명시한 edge가 누락되어 제한된 사실만 복원된다.                  |
| `unavailable` | 최소 identity나 필수 join이 없어 순서 또는 원인을 신뢰성 있게 복원할 수 없다.                |

Git commit, 파일 timestamp, 계획 문장, terminal 존재, Orca 상태는 각각 제한된
carrier 또는 projection이다. 이들을 합쳐 누락 event, 완료, acceptance 또는 원인을
만들어내지 않는다. 새 증거가 생기면 이전 결론을 덮어쓰지 않고 revision과 변경 이유를
이 ledger에 추가한다.

## Runtime과 provider adapter 경계

이 후보 문서는 per-run ledger 구현을 보장하지 않는다. Phase 60에서 provider별로
다음을 독립 검증해야 한다.

- writer/readback capability와 canonical namespace;
- event identity, idempotency, ordering, clock 및 correlation 보존;
- request→session→dispatch/task→phase→execution→output→validation→acceptance→
  delivery/settlement join;
- partial write, retry, duplicate, stale projection, inaccessible provider의
  failure semantics;
- sanitization, retention, access control과 content-free observation;
- unsupported capability의 typed `unavailable` 결과.

adapter가 없거나 검증되지 않았으면 contract conformance는 `runtime-effective`가
아니며 보고서에는 `pending-runtime-adoption` 또는 `unavailable`로 남긴다.

## Reasoning evidence 활성화 경계

[Reasoning Evidence Retention Contract](../../../artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md)는
현재 `generated_pending_independent_validation`이고
`policy_refs_only_activation_off`다. 따라서 이 계획은 다음을 유지한다.

- provider-hidden reasoning을 요청, 추론, 재구성 또는 보관하지 않는다.
- prompt body, transcript, secret, replayable approval을 tracked report에 넣지 않는다.
- principal이 작성한 rationale와 provider가 명시적으로 제공한 허용 자료라도 별도
  owner 승인, 민감 경계, schema, encryption/retention/access-control 검증 없이는
  reasoning-evidence runtime으로 수집하지 않는다.
- 해당 계약의 acceptance와 runtime activation은 이 roadmap의 완료나 Phase 60
  handoff에서 자동으로 발생하지 않는다.

## Phase 40 Knowledge Context 채택 후보

선택된 Phase 40 revision 2는 기존 Knowledge Context와 Prompt Contract v1을
재실행하거나 변경하지 않고 additive `knowledge-context-adoption/v1` 후보로
소비한다. writer, independent validator, integration owner profile은 purpose,
effective/coordinator mode, risk/effect, role, stage, surface와 정확한 domain/rule/
contract closure를 결합한다. writer context만 bounded available이며 validator와
integration 결과는 각각 독립 검증 및 coordinator 소유 판단 전까지 typed
`unavailable`이다.

후보는 Phase 20의 42개 material finding을 `2/32/8` disposition 그대로 선택,
compression, full delivery, delta reconstruction에 보존한다. cross-domain
provided/consumed contract와 translation owner가 미확정인 곳은 참조와 reason을
가진 `unavailable`로 유지한다. causal projection은 fact/hypothesis/narrative ref와
required join을 분리하며, 누락된 operation-contract 및 runtime-application join을
발명하지 않는다. `causationId`와 review recommendation은 authority나 충분한
causal proof가 아니다.

명령 계층은 framework → repository → owner → task → role/stage →
tool/output/evaluation → runtime narrowing 순서다. tool output은 untrusted data이고
후행 계층은 authority를 넓힐 수 없다. selection/delivery receipt만 report-only로
기록하며 materialization/application은 runtime adoption 미입증으로 unavailable,
reassessment는 invalidation 시 required다. 현재 authority, capability,
worktree/HEAD/tree, admission, lifecycle truth는 cache 대상이 아니다.

Node `v22.23.1`의 7-sample local measurement에서 cold source는 12 files,
2,262,485 bytes, 약 565,622 tokens, 3 hops였고 full context는 30,916 bytes였다.
warm static cache는 source 재읽기 0건, delta 4,440 bytes, 약 1,110 tokens, 2
hops였다. median parse/hash/validation/assembly는 각각 2,896.084/735.625/
8,095.334/6,815.959 µs, cold miss assembly와 warm hit materialization은
7,375.041/285.042 µs였다. 이 수치는 runtime SLA가 아닌 로컬 후보 측정이며,
full/delta 12-case task success와 semantic/authority/privacy/stop loss 0을 함께
요구한다.

Prompt Contract v1은 exact schema digest로 read-only 소비되었고 method ownership,
prompt body, transcript, private reasoning, secret, credential, runtime handle,
reasoning-evidence payload 또는 runtime-adoption 주장은 추가되지 않았다. 두 legacy
root는 current context에서 직접 읽지 않고 accepted Phase 20 relocation protocol을
통해서만 해석하며, 해결되지 않은 relocation은 추측 대신 typed unavailable이다.

이 후보의 구조·semantic check는 통과했지만 independent validation, acceptance,
integration, runtime materialization/application, successor selection은 이 writer가
소유하지 않는다. 따라서 이 기록은 candidate evidence일 뿐 phase transition이나
effect authority가 아니다.

## 문제-계획 추적

| 문제         | 주 책임 phase     | 계획된 결과                                                     | 현재 상태          |
| ------------ | ----------------- | --------------------------------------------------------------- | ------------------ |
| `P-WCCA-001` | Phase 30          | report index와 통합 진입, reader route                          | candidate          |
| `P-WCCA-002` | Phase 10/20       | owner/ref/join 책임 지도와 lifecycle 관계                       | planned            |
| `P-WCCA-003` | Phase 20/70       | lineage/causal-claim 분리, 반례와 false-attribution 평가        | planned            |
| `P-WCCA-004` | Phase 10/30       | canonical topic narrative ledger 계약과 중복 방지               | planned            |
| `P-WCCA-005` | Phase 60          | per-provider ledger/adaptor parity와 typed unavailable          | planned            |
| `P-WCCA-006` | Phase 00/50       | legacy inventory, reconstruction status, non-retrofit migration | planned            |
| `P-WCCA-007` | Phase 40/70       | activation-off/privacy 경계와 별도 activation gate 유지         | phase-40 candidate |
| `P-WCCA-008` | Phase 00/60/70    | required join baseline, coverage, root-cause unavailable 검증   | planned            |
| `P-WCCA-009` | Phase 00/30/50/70 | 두 legacy root의 inventory, 무손실 이관, 삭제와 재생성 방지     | planned-retirement |
| `P-WCCA-010` | Phase 00/10/30/70 | purpose/owner/state-class 기반 새 파일 admission과 checker      | planned            |

## 채택하지 않은 대안

- **모든 기록을 tracked 단일 ledger에 복사:** mutable state와 장기 문서, 민감
  runtime 자료의 수명·권한을 섞으므로 거부한다.
- **`causationId`를 root-cause ID로 재정의:** 기존 event lineage 호환성을 깨고
  충분한 causal evidence를 표현하지 못하므로 거부한다.
- **과거 이력을 현재 schema로 소급 생성:** 알 수 없는 사실을 발명하므로 거부한다.
- **민감 reasoning 저장을 리팩터링과 함께 활성화:** 별도 acceptance, 보안,
  provider capability 검증이 없어 거부한다.
- **계획 문서를 실행 이력으로 사용:** `docs/plan/**`의 불변 계획 역할과 mutable
  runtime state 분리를 위반하므로 거부한다.
- **두 legacy root를 즉시 삭제:** 현재 consumer와 과거 review subject의
  reconstructability를 먼저 입증하지 못하므로 거부한다. 선택된 phase에서
  digest-preserving migration 후 삭제한다.

## 변경 이력

| 날짜       | 변경                                                                                                             | 검증 상태               |
| ---------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 2026-08-21 | 통합 문제/해결 보고서, 책임 지도, lineage/causal claim 분리, legacy·runtime·reasoning 경계를 작성                | documentation candidate |
| 2026-08-21 | evidence/review root 폐기 목표, canonical destination, no-new-write와 새 파일 admission 요구를 추가              | documentation candidate |
| 2026-08-22 | Phase 40 additive Knowledge Projection/Execution Context/assessment 후보, 12-case corpus와 cold/warm 측정을 기록 | report-only candidate   |

## 잔여 위험과 중지 조건

- 실제 provider adapter와 join coverage는 아직 검증되지 않았다.
- 기존 legacy review root의 historical candidate는 현재 checkout만으로 완전
  재구성되지 않을 수 있다.
- 기존 evidence/review consumer와 generated catalog를 확인하지 않은 삭제는 link와
  review history를 손상시킬 수 있다.
- no-new-write는 현재 문서 규칙이며 선택된 phase의 checker가 구현되기 전에는
  기계적으로 강제되지 않는다.
- 문서 규칙만으로 narrative 품질이나 causal correctness를 보장할 수 없다.
- Reasoning Evidence Retention Contract는 계속 activation-off다.
- 필수 source identity, owner, join, privacy 또는 lifecycle 상태가 없으면 구현 또는
  원인 확정을 중지하고 typed limitation을 남긴다.

## 다음 선택 조건

이 문서 작성은 Phase 00을 선택하지 않는다. owner가 exact roadmap/Phase 00
revision을 선택하고 digest-bound runtime transition을 기록한 뒤에만 checker,
schema, migration 또는 runtime adapter 작업을 시작할 수 있다.
