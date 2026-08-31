# 작업 문맥·원인 분석 통합 문제 보고서

## 문서 상태

- record kind: `work-context-and-causal-analysis-problem/v1`
- status: `candidate-requirements-baseline`
- observed at: `2026-08-21` (`snapshot`)
- scope: 작업 이력, 실행 provenance, 관측, 검토, 지식, 서술형 근거의
  연결, canonical 파일 위치, 장기 보존과 폐기 책임
- owner: `documentation-report-governance-owner`와 각 원본 사실의 semantic/runtime
  owner
- related plan:
  [Loop Architecture Artifact-Governance Refactor Roadmap](../../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md)
- selected phase: `none`
- authority effect: `none`

이 문서는 현재 계약을 대체하지 않는다. 여러 계약에 흩어진 작업 문맥과 원인 분석
요구를 한 안건에서 찾고, 후속 리팩터링이 누락 없이 다루도록 문제와 수용 기준을
고정하는 report-only 기준선이다.

## 요약

저장소에는 실행 사건, runtime session, observability, review, knowledge,
contribution rationale를 다루는 계약이 각각 존재한다. 그러나 독자가 과거 작업의
진행 경로와 실패 원인을 조사할 때 사용할 통합 진입점, 공통 책임 지도, 인과 주장
요건이 하나의 운영 보고서로 연결되어 있지 않다.

정상 상태에서는 다음이 구분되어야 한다.

1. 사건의 앞뒤 또는 유발 관계를 나타내는 실행 계보;
2. 관측된 결과의 실제 원인을 주장하는 인과 분석;
3. 사람이 채택한 결정과 tradeoff를 설명하는 서술형 근거;
4. 현재 실행의 canonical 사실과 장기 보고용 정제된 설명;
5. 복원 가능한 과거와 증거 부족으로 복원할 수 없는 과거.

## 조사 범위와 증거 경계

다음 owner surface를 비교했다.

- [Execution Provenance Governance](../../../artifacts/agent-loop/observation/execution-supervision/execution-provenance-governance.md)
- [Runtime Work Session Governance](../../../artifacts/agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)
- [Operational Observability Contract](../../../artifacts/loop-architecture/package/operational-observability-contract/README.md)
- [Agent Review Architecture Contract](../../../artifacts/loop-architecture/package/agent-review-architecture-contract/README.md)
- [Knowledge Context Contract](../../../artifacts/loop-architecture/package/knowledge-context-contract/README.md)
- [Semantic Contribution Integration Governance](../../../artifacts/agent-loop/work/semantic-contribution-reconciliation/semantic-contribution-integration-governance.md)
- [Lifecycle Ledger Reconciliation Contract](../../../artifacts/agent-loop/observation/post-completion-reconciliation/lifecycle-ledger-reconciliation-contract.md)
- [Completion And Successor Governance](../../../artifacts/agent-loop/work/successor-activation/completion-and-successor-governance.md)
- [Reasoning Evidence Retention Contract](../../../artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md)
- [`docs/report/**` 운영 지침](../README.md)

이 조사는 저장소 문서와 정제된 artifact가 표현하는 계약만 판단한다. 실제 provider
runtime에 canonical per-run ledger writer, correlation adapter, complete event join,
민감 추론 보관 기능이 설치되어 있거나 활성화되었다는 것을 증명하지 않는다. 원본
프롬프트, transcript, 비공개 추론, credential, runtime handle을 수집하거나
복원하지 않았다.

## 문제 목록

| ID           | 관측된 문제                                                                                                     | 영향                                                                                 | 현재 disposition           |
| ------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------- |
| `P-WCCA-001` | 작업 이력과 원인 분석을 함께 시작할 통합 진입 문서가 없었다.                                                    | 독자가 여러 계약을 임의 순서로 읽으며 책임과 증거 수준을 재구성해야 한다.            | `mitigated-by-this-report` |
| `P-WCCA-002` | provenance, runtime ledger, observability, review, knowledge가 분산돼 있다.                                     | 동일 사실의 중복 기록 또는 서로 다른 사실의 잘못된 결합 위험이 있다.                 | `planned`                  |
| `P-WCCA-003` | `causationId`가 사건 계보인지 실제 원인 증거인지 명시가 부족하다.                                               | 시간적·구조적 선행 관계를 근본 원인으로 오인할 수 있다.                              | `planned`                  |
| `P-WCCA-004` | 서술형 rationale의 공통 canonical 위치가 정해져 있지 않다.                                                      | 근거가 계획, 계약, review, runtime 메모에 중복되거나 유실될 수 있다.                 | `planned`                  |
| `P-WCCA-005` | canonical per-run ledger와 provider adapter 보장은 별도 runtime에 의존한다.                                     | 문서 계약 준수를 실제 실행 보장으로 오인할 수 있다.                                  | `planned-runtime-owner`    |
| `P-WCCA-006` | provenance 계약 도입 전 작업은 완전한 사후 복원이 불가능할 수 있다.                                             | 만들어낸 사건이나 원인으로 역사 공백을 감출 위험이 있다.                             | `planned`                  |
| `P-WCCA-007` | Reasoning Evidence Retention Contract가 활성 운영 계약이 아니다.                                                | 민감 추론을 기대하거나 이미 보관된 것으로 오해할 수 있다.                            | `activation-off`           |
| `P-WCCA-008` | 관측 데이터의 필수 join coverage가 부족할 수 있다.                                                              | 근본 원인·효율·성공 귀속을 근거 없이 산출할 수 있다.                                 | `planned`                  |
| `P-WCCA-009` | reusable 계약, 장기 설명, runtime 사실, 불변 증거의 저장 책임이 나뉘며 legacy evidence/review root가 남아 있다. | 한 위치를 전체 source of truth로 오인하거나 폐기 대상 root를 계속 확장할 수 있다.    | `planned-retirement`       |
| `P-WCCA-010` | 목적과 owner가 분류되지 않은 파일을 임의 artifact 경로에 추가하지 못하게 하는 admission 규칙이 없다.            | 발견되지 않는 shadow 기록, 중복 source of truth와 LLM context 오염이 반복될 수 있다. | `planned`                  |

## 사실, 해석, 결정의 구분

### 관측 사실

- 실행 provenance와 runtime session 계약은 correlation/causation 식별자와
  evidence reference를 표현한다.
- observability 계약은 데이터 품질을 `exact`, `derived`, `inferred`,
  `unavailable`로 구분하고 completeness와 join coverage를 요구한다.
- review 계약은 조사·권고와 candidate acceptance, integration, runtime effect를
  서로 다른 책임으로 둔다.
- lifecycle reconciliation과 completion 계약은 과거 사건을 새로 만들거나 계획
  문서를 실행 증거로 사용하는 것을 금지한다.
- Reasoning Evidence Retention Contract의 현재 상태는
  `generated_pending_independent_validation`, mode는
  `policy_refs_only_activation_off`다.

### 해석

- `causationId` 하나는 사건의 계보를 탐색하는 출발점에는 유용하지만 원인 가설의
  배제, 반증, 데이터 완전성까지 입증하지 않는다.
- 각 저장 위치는 서로 다른 수명과 권한을 가지므로 하나의 물리적 통합 ledger보다
  참조와 digest로 연결된 책임 분리가 안전하다.
- 장기 rationale는 비공개 chain-of-thought가 아니라 사람이 검토할 수 있게 작성한
  결정 요약이어야 한다.

### 이 문서에서 채택하는 후보 결정

후속 계획은 [해결 보고서](solution.md)의 책임 지도와 인과 분석 규칙을 구현
후보로 사용한다. 이 결정은 계획 phase를 선택하거나 runtime 기능을 활성화하지
않는다.

## 재현 시나리오

1. 과거 실행의 실패 이유를 묻는다.
2. `causationId`가 있는 event와 일부 로그를 찾지만 accepted output 또는 provider
   effect receipt와의 join이 없다.
3. review 문서에는 권고가 있고 계획 문서에는 의도가 있으나 실제 runtime
   transition은 없다.
4. 현재 계약만으로는 사건 순서는 일부 복원할 수 있어도 근본 원인을 확정할 수
   없다.
5. 올바른 결과는 `rootCause: unavailable` 또는 제한된 가설이며, 계획이나
   `causationId`를 원인 증거로 승격하면 안 된다.

## 범위와 비범위

### 범위

- 통합 문서 진입점과 저장 위치별 책임;
- 사건 계보와 인과 주장의 의미 분리;
- 장기 narrative rationale 위치와 내용 경계;
- legacy 복원 수준과 unknown 보존;
- join coverage 기반의 `unavailable` 처리;
- 리팩터링 roadmap/phase별 요구 추적.

### 비범위

- provider adapter 또는 canonical runtime writer 구현;
- 과거 누락 event의 생성;
- 비공개 추론, transcript, prompt body 수집;
- review acceptance, phase selection, integration, deployment;
- Reasoning Evidence Retention Contract 활성화;
- migration 검증 전 기존 `artifacts/loop-architecture/evidence/**` 또는
  `artifacts/review/**` history의 즉시 삭제.

## 수용 기준

| 문제         | 수용 증거                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `P-WCCA-001` | `docs/report/**` index와 이 문제/해결 보고서가 통합 진입점으로 연결된다.                                                     |
| `P-WCCA-002` | 원본 사실, 정제 projection, review, knowledge, narrative 사이의 owner/ref/join 규칙이 문서와 checker에 표현된다.             |
| `P-WCCA-003` | `causationId`만으로 causal claim을 통과하지 못하는 schema/checker와 반례가 있다.                                             |
| `P-WCCA-004` | 안건별 `solution.md`가 canonical topic narrative ledger임을 선언하고 runtime/phase ledger와 구별한다.                        |
| `P-WCCA-005` | provider별 writer/readback/correlation capability와 미지원 상태가 검증되며, 문서 준수가 runtime 보장으로 보고되지 않는다.    |
| `P-WCCA-006` | 과거 복원 결과가 `complete`, `partial`, `unavailable` 중 하나와 missing edge를 기록하며 사건을 만들어내지 않는다.            |
| `P-WCCA-007` | 별도 owner activation 전까지 `activation-off`와 민감 내용 비수집이 유지된다.                                                 |
| `P-WCCA-008` | 필수 join이 없으면 root cause와 귀속 metric이 `unavailable`이고 competing hypothesis가 결론으로 승격되지 않는다.             |
| `P-WCCA-009` | 두 legacy root의 모든 source digest와 consumer를 canonical report/runtime 위치로 이관하고 root를 삭제·재생성 금지한다.       |
| `P-WCCA-010` | 새 파일이 purpose, owner, state class, lifecycle, authority, privacy/retention과 canonical root 없이는 admission되지 않는다. |

`resolved`는 선택된 phase 구현, 검증, 독립 acceptance와 필요한 runtime owner
adoption까지 끝난 문제에만 사용한다. 이 기준선 작성만으로는
`P-WCCA-001` 외 항목을 해결했다고 주장하지 않는다.
