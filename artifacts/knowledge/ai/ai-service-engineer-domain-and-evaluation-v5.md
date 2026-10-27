# AI 서비스 엔지니어 도메인과 자기소개서 평가 지식

## Knowledge Identity

- Knowledge ID: `knowledge:domain:ai-service-engineer-service-delivery-and-evaluation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: 롯데이노베이트 AI 서비스 엔지니어 지원 문항과 개인 프로젝트를 연결하는 서비스 전달·품질·평가 맥락
- Owners: 지원서 편집 작업의 지식 관리자 / 사실·출처 검토자
- Tags: `ai-service-engineer`, `api`, `backend`, `data-pipeline`, `quality-verification`, `human-centered-ai`, `feedback-guided-revision`
- Last reviewed: `2026-09-08`
- Review cadence: `공고 변경 또는 90일 중 빠른 시점`
- Content revision: `v5 / observed-2026-09-08`
- Reuse role: 직무 도메인 설명, 보편 용어 선택, 문항별 평가 기준의 재사용 가능한 지식

## Summary

이 페이지는 AI 서비스 엔지니어 직무를 모델 연구만으로 축소하지 않고, 사용자의 업무 목표를 API·백엔드·데이터 흐름·플랫폼 운영·품질 확인으로 연결하는 서비스 전달 역할로 이해하기 위한 지식이다. 또한 자기소개서의 점수를 지원자 역량이나 채용 가능성으로 오해하지 않도록, 문항 적합도·근거 추적성·표현 명료성·피드백 기반 수정의 한계를 함께 정의한다.

## Scope And Applicability

포함 범위는 2026-09-08에 확인한 공식 채용공고의 AI 서비스 엔지니어 업무·기본자격·우대사항, 현재 저장소에서 확인한 상위 서비스 흐름, 사용자가 제공한 개인 프로젝트 수행 맥락, 그리고 이를 자기소개서 문장으로 번역하는 편집 평가다. API·백엔드, 데이터 파이프라인, 플랫폼 운영·고도화, 서비스 발굴·검증, 튜닝·품질 검증을 직접 직무 언어로 사용한다.

다음은 현재 근거로 확정하지 않는다: 특정 모델·프로바이더·클라우드의 실제 사용, LLM·RAG·Agent 연구·학습 성과, 생산 환경의 사용자·트래픽·지연시간·비용·가동률·장애, 공고에 없는 팀의 운영 기준, 저장소의 모든 영역을 사용자가 직접 구현했다는 사실, 개인 프로젝트의 실제 배포·사용 결과. 이러한 내용은 새 증거가 있을 때만 문장에 승격한다.

## Context And Domain Facets

| Facet ID | Dimension | Scheme and value refs | Scope and combination rule | Valid interval or observed at | Evidence refs | Limitations |
| --- | --- | --- | --- | --- | --- | --- |
| `facet:role:official-posting` | domain / temporal | 공식 공고·AI 서비스 엔지니어 | 직무 직접 요구를 우선하고 인접 직무의 키워드는 이식하지 않음 | 2026-09-08 확인 | `source:official:lotte-posting` | 채용 공고는 변경될 수 있음 |
| `facet:service:delivery` | technical-environment / stakeholder-viewpoint | 사용자 목표→업무 맥락→서비스 처리→결과 검증→개선 | 프로젝트 내부 구현명은 공통 서비스 언어로 번역한 뒤 사용 | 2026-09-08 | `source:local:collab-mono-structure`, `source:local:loop-architecture` | 설계 의미는 실행 성과와 다름 |
| `facet:language:universal-first` | cultural-linguistic | 업무·서비스·검증·책임을 설명하는 보편 용어 | 프로젝트·팀 고유어는 설명어 또는 근거 경로로만 사용 | 2026-09-08 | `source:microsoft:word-choice`, `source:fowler:ubiquitous-language` | 모든 독자의 배경을 완전히 알 수 없음 |
| `facet:evaluation:editorial` | statistical-computational | 0~4 관찰 평정→가중 편집 점수 | 보호 게이트가 가중합보다 먼저 작동하며 unknown을 0점으로 치환하지 않음 | 2026-09-08 | `source:nist:ai-rmf-measure`, `source:ets:reliability`, `source:research:instructgpt`, `source:research:dpo` | 단일 편집 평가이며 채용 결과와 연결되지 않음 |

## Semantic Model And Typed Relationships

| Concept ID | Concept type | Abstraction level | Scheme ref | Scope note | Claim refs |
| --- | --- | --- | --- | --- | --- |
| `concept:service-purpose` | principle | A4 service-and-human-workflow | `scheme:essay-domain-v5` | AI 결과가 다음 업무 행동으로 연결되도록 서비스 목적을 정의 | `claim:role-scope`, `claim:human-context` |
| `concept:service-flow` | model | A4 service-and-human-workflow | `scheme:essay-domain-v5` | API·백엔드·데이터 흐름을 사용자 목표와 결과 확인의 흐름으로 설명 | `claim:role-scope`, `claim:project-translation` |
| `concept:quality-verification` | capability | A4 service-and-human-workflow | `scheme:essay-domain-v5` | 결과의 적용 범위·확인 기준·오류 대응을 함께 다룸 | `claim:quality-scope`, `claim:role-scope` |
| `concept:feedback-guided-revision` | procedure | A3 editorial-operation | `scheme:essay-evaluation-v5` | 초안→평정→오류 범주→수정→재평정의 1회 루프 | `claim:revision-loop`, `claim:reward-analogy-boundary` |

| Relation ID | Source ref | Relation type | Target ref | Origin | Claim/evidence refs | Context facet refs |
| --- | --- | --- | --- | --- | --- | --- |
| `relation:flow-realizes-purpose` | `concept:service-flow` | realizes | `concept:service-purpose` | explicit_authored | `claim:project-translation` | `facet:service:delivery` |
| `relation:verification-supports-flow` | `concept:quality-verification` | supports | `concept:service-flow` | explicit_authored | `claim:quality-scope` | `facet:service:delivery` |
| `relation:revision-uses-verification` | `concept:feedback-guided-revision` | uses | `concept:quality-verification` | explicit_authored | `claim:revision-loop` | `facet:evaluation:editorial` |

## Projection Materialization Profiles

| Profile ID | Record kind | Purpose and eligible consumer | Canonical inputs and selection rule | Maximum disclosure | Materialization and persistence boundary | Refresh, deletion, and fallback | Authority effect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `profile:ai-service-domain-v5` | `knowledge-projection/v1` | 지원서 구성자가 직무·주장·제한을 선택 | accepted claim과 현재 source만 선택 | claim/source ref와 제한 | durable profile에서 목적별 파생 | 공고·증거 변경 시 재생성; stale이면 사용 보류 | none |
| `profile:ai-service-execution-v5` | `execution-context/v1` | 편집 작업자가 현재 문항에 필요한 항목만 사용 | projection digest와 사용자 확인 범위 | 선택 claim, unknown, 검증 기준 | consumer 전용 ephemeral record | 작업 종료 시 폐기; 누락 시 require_context | none |
| `profile:ai-service-graph-v5` | `knowledge-graph-projection/v1` | 검토자가 명시 관계와 source 연결을 확인 | 이 페이지의 relation과 source 행만 사용 | 식별자와 관계 | digest-bound disposable graph | 입력 변경 시 재구성; 추론 edge 금지 | none |

## Knowledge Claims

| Claim ID | Epistemic kind | Reusable roles | Statement | Confidence | Source refs |
| --- | --- | --- | --- | --- | --- |
| `claim:role-scope` | fact | constraint, interface | 공식 공고의 AI 서비스 엔지니어 업무는 AI 서비스 API·백엔드 개발, 데이터 파이프라인 구축, AI 프로젝트 참여·지원, AI 플랫폼 운영·고도화, AI 서비스 발굴·검증, 튜닝·품질 검증을 포함한다. | high | `source:official:lotte-posting` |
| `claim:role-capability` | fact | constraint, example | 공고는 데이터 수집·분석과 모델 이해, 비즈니스·서비스·웹서비스 프로세스, Cloud Native/IaaS/PaaS, 데이터 파이프라인 운영, CI/CD, REST API·CLI·SDK·Webhooks·MQ, 프론트엔드·백엔드, Docker·Kubernetes 이해를 기본자격으로 제시한다. | high | `source:official:lotte-posting` |
| `claim:role-preference` | fact | example | 공고는 AI 서비스 구축·운영, AI 교육, Python·React(Next.js)·Java(Spring Boot), Git 기반 CI/CD, AWS·Azure 경험을 우대한다. | high | `source:official:lotte-posting` |
| `claim:project-translation` | derived | decision, example | collab-mono는 내부 모듈명보다 사람의 업무 목적을 서비스 처리 흐름으로 구조화하고 결과 확인·개선으로 연결하는 설계 경험으로 번역하는 것이 안전하다. | medium | `source:local:collab-mono-structure`, `source:local:loop-architecture`, `source:local:user-context` |
| `claim:project-boundary` | fact | risk, constraint | 저장소의 모노레포 규모와 설계 문서는 범위·구조의 근거이지만, 실제 생산 운영·고객 성과·모든 영역의 개인 구현을 증명하지 않는다. | high | `source:local:collab-mono-structure`, `source:local:claim-ledger-v4` |
| `claim:quality-scope` | derived | principle, risk | AI 서비스 품질을 말할 때에는 기능 동작만이 아니라 사용자 목표, 업무 맥락, 결과 검증, 오류 원인·복구, 사람 확인 지점을 함께 다루되 관찰하지 않은 성과를 주장하지 않는다. | medium | `source:nist:ai-rmf-measure`, `source:iso:25010`, `source:local:llm-application-engineering` |
| `claim:universal-language` | procedure | rule, constraint | 공고 독자가 바로 이해할 수 있는 사용자 목표·업무 맥락·서비스 처리 흐름·결과 검증·검토 가능한 기록을 우선하고, Loop Architecture·Component·Projection 같은 고유어는 설명이 필요한 근거 맥락에서만 사용한다. | medium | `source:microsoft:word-choice`, `source:microsoft:avoid-jargon`, `source:fowler:ubiquitous-language`, `source:local:language-governance` |
| `claim:question-separation` | derived | rule, evaluation | Q1은 역량을 직무 행동으로, Q2는 한 프로젝트의 문제·선택·검증·학습으로, Q3는 가치관을 회사에서 반복할 행동·관찰 신호로 소유한다. 같은 서비스 흐름을 언급하더라도 문항의 주어와 판단 기준은 달라야 한다. | high | `source:official:lotte-posting`, `source:local:question-differentiation-v5` |
| `claim:revision-loop` | procedure | procedure, evaluation | 초안별로 사전 평가를 기록하고, 문항 적합성·추상성·중복·근거 범위 중 가장 큰 결함을 한 번 수정한 뒤 같은 평가축으로 사후 평가한다. 변경된 문장, 변경 이유, 점수 변화, 남은 불확실성을 모두 보존한다. | medium | `source:nist:ai-rmf-measure`, `source:research:instructgpt`, `source:research:dpo`, `source:local:assessment-operation-v5` |
| `claim:reward-analogy-boundary` | limitation | risk, constraint | 이번 작업은 모델을 학습시키는 보상학습이 아니라, 선호 기준을 명시한 편집 피드백을 이용한 1회 수정이다. InstructGPT·DPO는 절차 설계의 비유적 참고일 뿐 실제 RLHF/DPO를 수행했다는 뜻이 아니다. | high | `source:research:instructgpt`, `source:research:dpo` |
| `claim:score-meaning` | limitation | risk, evaluation | 90점 이상은 현재 공고·문항·근거 스냅샷에서의 편집 후보 기준이다. 역량 인증, 제출 승인, 합격 확률, 채용 결과를 의미하지 않으며 사용자 의미 확인·실제 기여 확인·독립 평가자 평정이 별도로 필요하다. | high | `source:nist:ai-rmf-measure`, `source:ets:reliability`, `source:local:rubric-v5` |

## Universal Vocabulary And Translation

| Project or internal expression | Preferred universal expression | Use in essay | Excluded interpretation |
| --- | --- | --- | --- |
| `Loop Architecture` | 반복 가능한 서비스 설계·검증 구조 | Q2에서 설계 판단의 배경으로 한 번 설명 | 실행 권한, 운영 성과, 모델 학습 |
| `execution routing` | 작업 맥락과 제약을 정리해 적절한 처리 경로를 선택하는 설계 | Q2에서 책임·조건을 구분한 경험으로 번역 | 실제 자동 라우팅 성과 |
| `knowledge projection` | 필요한 정보를 목적에 맞게 선별·구성하는 과정 | Q1/Q2에서 업무 맥락을 구조화한 경험으로 번역 | 지식의 진실성·완전성 보장 |
| `reusable artifact` | 재사용 가능한 설계·검증 자료 | Q2에서 문서·기준을 다음 개선에 활용한 경험으로 번역 | 모든 산출물의 자동 재사용 |
| `report-only` | 판단을 돕는 기록 또는 검토용 결과 | 필요 시 보고서의 한계 설명에만 사용 | 승인·운영·실행 효과 |
| `authorityEffect:none` | 결과가 승인·권한·운영 상태를 부여하지 않음 | 자기소개서 본문에서는 사용하지 않음 | 품질 승인·운영 완료 |
| `provider readiness` | 외부 연결을 사용하기 위한 준비 조건 | 제출 문장에서는 “준비 조건”으로만 표현 | 연결 활성화·운영 성과 |
| `smoke / loopback` | 제한된 개발 확인 | 자기소개서 본문에서는 운영 성과로 쓰지 않음 | 사용자 성과·가동률 |

## Collection Scope Rubric

정보 수집은 공고의 업무를 자기소개서 문장과 근거에 연결할 수 있을 때 멈춘다. 더 많은 키워드를 모으는 것이 품질을 보장하지 않는다.

| Level | 수집해야 할 내용 | 종료 조건 | 이번 작업 결과 |
| --- | --- | --- | --- |
| Must-have | 공식 직무 업무·자격·우대, 문항 요구·글자 수, 프로젝트의 규모·역할·수행 과정·학습, 성과의 유무와 한계, 문항별 차별화 기준 | 15개 답변 모두 직무·문항·근거에 연결되고 미확인 주장 0건 | 충족 |
| Should-have | API·백엔드·데이터 흐름·운영·품질 검증의 의미, 사용자·현업·운영자 관점, 보편 용어와 프로젝트 내부어의 번역, 피드백 기반 수정 방식 | 핵심 직무 업무와 문항 핵심 신호의 매핑 커버리지 90% 이상 | 충족 |
| Nice-to-have | 특정 클라우드·모델·성능 수치·상세 프로토콜, 업계의 세부 기술 사례 | 실제 사용·기여·성과의 증거가 있을 때만 추가 | 보류/배제 |

수집 중단 전에는 (a) 공고 업무 중 자기소개서에서 사용할 업무가 무엇인지, (b) 사용자 경험에서 과거 사실·제한적 해석·입사 후 계획을 어떻게 나눌지, (c) 독자가 이해할 공통 용어가 무엇인지, (d) 남은 unknown을 무엇으로 확인할지 기록한다. 이 기준에 따라 인접 직무의 LLM·RAG·모델 학습 키워드와 확인되지 않은 클라우드·운영 수치는 보고서의 내부 참고로만 남기고 자기소개서에는 넣지 않았다.

## Transformation And Evaluation

### One-pass feedback-guided revision

1. v4를 기준선으로 복사하고 세트·문항별 사전 점수와 핵심 약점을 보존한다.
2. 한 문항이 소유해야 할 관점을 먼저 고정한다. Q1은 직무 행동, Q2는 단일 사건의 선택과 검증, Q3는 조직 행동이다.
3. 각 세트에 가장 큰 결함 하나를 선택한다. 예: 추상적인 Q2, 반복되는 문장 골격, 관찰되지 않은 결과어.
4. 직접 가치관과 개인 기여 범위는 유지하되, 과거 사실·해석·미래 계획의 시제를 분리해 한 차례 첨삭한다.
5. 같은 평가자·같은 척도로 사후 평정하고, 변경된 문장·점수 변화·잔여 위험을 기록한다.
6. 90점 미만이거나 보호 게이트가 실패하면 PDF 후보에서 제외한다. 90점 이상이어도 사용자 확인이 필요한 개인 기여·의미는 제출 전 별도 확인 대상으로 표시한다.

이 과정은 사람의 선호·피드백을 명시적 기준으로 만들고 반복 평가하는 편집 운영이다. 사람의 선호 데이터로 모델 파라미터를 업데이트하거나 보상 모델을 학습한 것이 아니므로 “보상학습으로 자소서를 최적화했다”라고 표현하지 않는다.

## Bias And Coverage Assurance

| Bias ID | Bias class | Stage | Risk mechanism | Detection evidence | Mitigation and counterevidence | Residual limitation |
| --- | --- | --- | --- | --- | --- | --- |
| `bias:keyword-overfit` | human | collection / transformation | 공고 키워드를 많이 넣을수록 적합하다고 오해 | 용어 커버리지와 점수의 분리 기록 | 키워드는 한 문항의 사용자 행동·검증 기준과 함께 쓸 때만 가점 | 실제 채용자의 해석은 미측정 |
| `bias:abstraction-loss` | human | transformation | 프로젝트 내부 의미를 상위어로 바꾸며 개인의 구체 행동을 잃음 | Q2 사건·선택·검증 필드와 claim ledger | 내부 근거 경로는 보존하고, 제출 전 변경 파일·명령·결과를 사용자 확인 | 현재 개인 기여 기록이 일부 미확정 |
| `bias:score-flattening` | statistical-computational | evaluation | 단일 평가자와 높은 점수로 초안 간 차이가 과소평가됨 | pairwise close-pair, criterion variance, sensitivity | 질문별 rubric과 세트별 렌즈를 별도 기록하고 독립 검토를 권고 | 평가자 일치도·실제 결과 unavailable |
| `bias:source-visibility` | systemic | publication | 내부 참고자료를 보고서에 과도하게 노출해 읽기 흐름을 해침 | PDF source policy 검사 | PDF에는 공식 모집공고만 노출하고 상세 출처는 내부 지식·reference에 보관 | 사용자가 내부 자료를 별도로 확인해야 함 |

## Sources And Provenance

| Source ID | Authority | Locator | Revision or observation | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:official:lotte-posting` | primary-external | https://recruit.lotte.co.kr/apply/announcement/detail/21933850?compcd=30007 | 2026-09-08 확인 | `claim:role-scope`, `claim:role-capability`, `claim:role-preference`, `claim:question-separation` | 채용 시점의 공고이며 회사 내부 운영 기준 전체를 설명하지 않음 |
| `source:local:collab-mono-structure` | owner-document | `docs/architecture/project-structure.md`; `docs/architecture/module-operating-model.md`; `package.json`; `shared/README.md` | 현재 checkout, 2026-09-08 | `claim:project-translation`, `claim:project-boundary` | 저장소 문서는 개인의 모든 수행·실행 결과를 증명하지 않음 |
| `source:local:loop-architecture` | owner-document | `artifacts/loop-architecture/README.md`; `components/execution-routing/README.md`; `components/reusable-artifact-capability-lifecycle/contract.md` | 현재 checkout, 2026-09-08 | `claim:project-translation`, `claim:quality-scope` | report-only·권한 없음 경계를 보존해야 함 |
| `source:local:llm-application-engineering` | owner-document | `artifacts/knowledge/ai/llm-application-engineering.md` | current local revision, observed 2026-09-08 | `claim:quality-scope` | 인접 지식이며 공고 직접 요구가 아님 |
| `source:local:user-context` | work-item | 현재 작업 요청 및 기존 자기소개서 내용의 정리본 | observed 2026-09-08 | `claim:project-translation` | 실제 변경·실행·배포 범위는 제출 전 확인 필요 |
| `source:local:question-differentiation-v5` | work-item | `.collab/artifacts/job-application-2026-09-ai-service-engineer/question-differentiation-v5.json` | v5, 2026-09-08 | `claim:question-separation` | 편집 목적의 파생 기준 |
| `source:local:rubric-v5` | work-item | `.collab/artifacts/job-application-2026-09-ai-service-engineer/evaluation-rubric-v5.json` | v5, 2026-09-08 | `claim:revision-loop`, `claim:score-meaning` | 채용 평가가 아닌 편집 비교 |
| `source:local:claim-ledger-v4` | work-item | `.collab/artifacts/job-application-2026-09-ai-service-engineer/claim-ledger-v4.json` | v4 baseline, observed 2026-09-08 | `claim:project-boundary` | 현재 후보보다 오래된 기준선 |
| `source:local:language-governance` | owner-document | `artifacts/knowledge/governance/ubiquitous-language-governance.md` | current local revision, observed 2026-09-08 | `claim:universal-language` | 직무별 표현 선택은 별도 검토 필요 |
| `source:local:assessment-operation-v5` | work-item | `.collab/artifacts/job-application-2026-09-ai-service-engineer/assessment-operation-v5.json` | v5, observed 2026-09-08 | `claim:revision-loop` | 채용 평가가 아닌 편집 기록 |
| `source:nist:ai-rmf-measure` | primary-external | https://airc.nist.gov/airmf-resources/playbook/measure/ | observed 2026-09-08 | `claim:quality-scope`, `claim:revision-loop` | AI 위험 측정 지침을 자기소개서 편집에 제한적으로 적용 |
| `source:iso:25010` | primary-external | https://www.iso.org/standard/78176.html | observed 2026-09-08 | `claim:quality-scope` | 표준 전문 전체를 재현하지 않음 |
| `source:microsoft:word-choice` | secondary | https://learn.microsoft.com/en-us/style-guide/word-choice/ | observed 2026-09-08 | `claim:universal-language` | 기업 스타일 가이드이며 채용 평가 규칙은 아님 |
| `source:microsoft:avoid-jargon` | secondary | https://learn.microsoft.com/en-us/style-guide/word-choice/avoid-jargon | observed 2026-09-08 | `claim:universal-language` | 문서 명료성 원칙으로만 사용 |
| `source:fowler:ubiquitous-language` | secondary | https://martinfowler.com/bliki/UbiquitousLanguage.html | observed 2026-09-08 | `claim:universal-language` | bounded context의 의미를 지원서 보편 용어 선택에 제한적으로 적용 |
| `source:ets:reliability` | secondary | https://www.ets.org/research/policy_research_reports/publications/report/2018/jysw.html | observed 2026-09-08 | `claim:score-meaning` | 단일 편집자의 재현성을 보장하지 않음 |
| `source:research:instructgpt` | primary-external | https://arxiv.org/abs/2203.02155 | Ouyang et al., observed 2026-09-08 | `claim:revision-loop`, `claim:reward-analogy-boundary` | 모델 학습 연구를 편집 절차의 비유로만 사용 |
| `source:research:dpo` | primary-external | https://arxiv.org/abs/2305.18290 | Rafailov et al., observed 2026-09-08 | `claim:revision-loop`, `claim:reward-analogy-boundary` | 실제 DPO 훈련을 수행했다는 근거가 아님 |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: 현재 작업의 조사·편집 통합자
- Method: 공식 공고와 저장소 사실 분리, 직무-문항-근거 매핑, 내부 용어의 보편어 번역, 미확인 성과·권한·개인 기여 검색, v4 대비 1회 수정 계획 검토
- Residual uncertainty: 사용자의 실제 변경 파일, 검증 명령과 시점, 배포 환경·사용 여부, 버린 대안, 사용자 관점 문장의 최종 의미

## Relationships

- v5 작업 투영 `knowledge:reference:job-application-ai-service-engineer-v5`에
  직무 언어, claim 경계, 평가 의미를 제공한다.
- `knowledge:ai:llm-application-engineering`은 인접 기술 지식이며 공식 공고
  요구나 사용자 경험으로 자동 승격되지 않는다.
- `knowledge:governance:ubiquitous-language-governance`의 보편 용어 원칙을
  지원서 독자 맥락에 제한적으로 적용한다.

## Retrieval Cues

`AI 서비스 엔지니어 도메인`, `API 백엔드 데이터 파이프라인`, `지원서
평가`, `문항 차별화`, `보편 용어`, `피드백 기반 첨삭`, `점수 의미`로
검색한다.

## Unknowns And Conflicts

- 사용자의 실제 변경 파일, 명령, 시점, 배포, 실사용 범위는 미확인이다.
- 공고의 기술 범위와 사용자의 설명 가능한 경험 사이의 세부 매핑은
  제출 전 확인이 필요하다.
- 단일 편집자의 점수와 실제 채용 판단 사이에는 검증된 상관이 없다.
- 프로젝트 내부어를 보편어로 바꾸면 구체성이 손실될 수 있으므로 원 근거
  경로를 유지한다.

## Non-Authority Boundary

이 지식 페이지는 자기소개서 작성과 검토에 사용할 정보·용어·평가 기준을 제공하지만, 채용 합격·제출 승인·지원자의 실제 역량·프로젝트 운영 성과를 결정하지 않는다. 읽거나 갱신하는 행위는 런타임 활성화, 권한 부여, 품질 승인, 외부 제출을 승인하지 않는다.

## Invalidation And Refresh

공고 URL의 업무·자격 변경, 저장소의 책임 경계 변경, 사용자가 실제 기여·검증·배포 증거를 추가하는 경우, 또는 용어가 독자에게 다르게 해석된다는 피드백이 2회 이상 발생하면 재검토한다. stale 상태에서는 직무 키워드를 자기소개서에 새로 추가하지 않고 공식 공고를 다시 확인한다.

## Change History

- `v5 / 2026-09-08`: 직무 직접 요구와 인접 AI 지식을 분리하고, 문항별 차별화, 보편 용어, 피드백 기반 1회 첨삭, 점수 해석 한계를 추가했다.
