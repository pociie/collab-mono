# 롯데이노베이트 AI 서비스 엔지니어 지원서 v5 작업 맥락

## Knowledge Identity

- Knowledge ID: `knowledge:reference:job-application-ai-service-engineer-v5`
- Knowledge type: `work-item-research`
- Status: `current`
- Scope: 현재 지원서 작성·평가·보고서 PDF를 재생성하기 위한 프로젝트 목적형 지식 투영
- Owners: 지원서 작성 통합자 / 사용자 최종 확인자
- Tags: `job-application`, `ai-service-engineer`, `self-introduction`, `v5`, `question-fit`, `project-abstraction`
- Last reviewed: `2026-09-08`
- Review cadence: 공고·프로젝트 근거·사용자 의미에 material change가 생길 때
- Content revision: `v5 / observed-2026-09-08`
- Projection profile ref: `profile:job-application-ai-service-engineer-v5`

## Summary

이 문서는 새 작업자가 v5 지원서의 목적과 경계를 이해하도록, 공식 모집공고·사용자 경험·현재 저장소의 상위 설계 맥락·문항별 작성 역할·평가·출력 정책을 하나의 작업 관점으로 묶는다. 재사용 가능한 도메인 설명은 `knowledge:domain:ai-service-engineer-service-delivery-and-evaluation`에 두고, 이 문서는 이번 지원서에 어떤 주장과 용어를 선택했는지 설명한다.

## Scope And Applicability

2026-09-08에 관찰한 공고와 저장소 구조, 사용자가 제공한 프로젝트·가치관
맥락, v4 기준선에서 v5 지원서 후보를 구성하고 검토하는 작업에만
적용한다. 실제 개인 기여, 배포, 사용자 성과, 회사 내부 운영, 채용 결과는
별도 증거 없이 이 문서에서 확정하지 않는다.

## Composition Purpose

- Objective: 공고의 AI 서비스 엔지니어 요구와 사용자의 프로젝트·가치관을 문항별로 중복 없이 연결한 5세트와 전문가 검토용 PDF를 만든다.
- Intended consumers and use: 지원자 본인의 선택·사실 확인, 전문가 피드백, 제출 전 문장 수정.
- Target refs and revisions: `recruitment:lotte:ai-service-engineer:21933850`, `project:pociie/collab-mono`, `content:v5`, `rubric:v5`.
- Risk class and failure concerns: moderate; 과장된 개인 기여·운영 성과, 문항 오독, 내부 용어의 독자 불명확성, 점수의 채용 예측값 오해.
- Context budget: 공식 직무 요구, 문항 핵심 신호, 프로젝트 상위 사실, 사용자 가치관, unknown·제외 주장까지 포함; 저수준 필드·프로토콜 나열은 제외.
- Work kind and phase: research + composition + validation / revision.
- Required consumer capabilities: 출처·주장 귀속 확인, 문항별 rubric 적용, 한글 300~700자 확인, PDF 가독성 검토.

## Projection Binding

- Record kind: `knowledge-projection/v5`와 전문가용 PDF 파생 출력.
- Projection identity and revision policy: v5는 v4의 기준선과 1회 수정 로그를 보존한다. 공고·사용자 의미·개인 기여 범위가 바뀌면 v6로 분기한다.
- Authority policy and governing scope: 보고·편집 전용; 제출·채용·런타임 권한을 부여하지 않는다.
- Source snapshots: 공식 모집공고 URL, 현재 checkout의 구조 문서와 Loop Architecture 문서, 사용자가 제공한 기존 답변·프로젝트 설명, 내부 지식 페이지.
- Phase view: (1) 공고·문항 이해 (2) 프로젝트 상위 추상화 (3) 공통 용어 선택 (4) v4 진단 (5) 세트별 1회 첨삭 (6) 동일 rubric 재평가 (7) PDF 렌더·출처 정책 확인.
- Integrity evidence: `assessment-operation-v5.json`, `claim-ledger-v5.json`, `render-validation-v5.json`.

## Official Role Snapshot

| 공고 요소 | 이번 지원서에 반영하는 의미 | 표현할 때의 경계 |
| --- | --- | --- |
| AI 서비스 API·백엔드 개발 | 사용자 목표를 서비스 처리 흐름과 결과 확인으로 연결하는 구현 역량 | 특정 프레임워크 경험을 확인 없이 추가하지 않음 |
| 데이터 파이프라인 구축·운영 | 입력·처리·결과의 흐름과 검증 기준을 설계하는 관점 | 운영 성과·지표를 만들어 쓰지 않음 |
| AI 프로젝트 참여·지원 | 요구를 업무 맥락으로 구조화하고 관계자와 확인하는 방식 | 실제 회사 프로젝트 경험처럼 쓰지 않음 |
| AI 플랫폼 운영·고도화 | 오류·변경·피드백을 다음 개선으로 되돌리는 태도 | production 운영·가동률을 주장하지 않음 |
| 서비스 발굴·검증 | 사용자 문제와 적용 범위, 결과 확인을 먼저 살피는 방식 | 고객 성과를 과거 사실로 주장하지 않음 |
| 튜닝·품질 검증 | 결과의 적합성·한계·사람 확인 지점을 함께 다루는 기준 | 실제 정확도·성능 개선 수치를 만들지 않음 |

공고에서 직접 요구하는 API·백엔드·데이터·운영·검증과, 저장소 인접 지식인 LLM·RAG·Agent·특정 클라우드·특정 메시지 방식은 분리한다. 후자는 실제 경험이 확인되지 않아 자기소개서 중심에 넣지 않는다.

## Question Differentiation Contract

| 문항 | 이 문항이 소유하는 질문 | 반드시 보일 내용 | 다른 문항에서 가져오지 않을 내용 | v5 확인 질문 |
| --- | --- | --- | --- | --- |
| Q1. 지식 및 기술역량과 직무 발휘 | 어떤 역량을 공고의 업무에서 어떻게 행동으로 쓸 것인가? | 역량의 정의, API·백엔드·데이터·검증 중 직무 행동, 사용자·서비스 결과, 입사 후 적용 | 프로젝트 연대기·가치관 선언의 중심·상세 배움 | “이 문장을 읽고 실제 업무 행동을 상상할 수 있는가?” |
| Q2. 프로젝트 완수 경험 | 한 프로젝트에서 무엇을 문제로 보고 어떤 선택과 검증으로 완수했는가? | 프로젝트 종류·규모, 역할·기여, 문제 1건, 선택 이유·범위 조절, 수행 과정, 확인 상태, 배운 점 | Q1의 직무 일반론·Q3의 입사 후 가치관 | “면접에서 문제-선택-검증을 한 사건으로 재현할 수 있는가?” |
| Q3. 가치관과 회사 실현 | 무엇을 중요하게 판단하며 회사에서 어떤 행동으로 반복할 것인가? | 직접 가치관, 사용자·동료·운영 관점, 우선순위 기준, 관찰 신호, 공유·정착 방식 | Q1의 API 설계 설명·Q2의 프로젝트 연대기 | “누가 무엇을 보고 어떤 개선을 선택하는지 말할 수 있는가?” |

Q1·Q2·Q3 모두 사용자 목표와 결과 확인을 언급할 수 있지만, Q1의 주어는 직무 행동, Q2의 주어는 과거의 선택, Q3의 주어는 조직 안에서 반복할 판단이다. 이 주어가 같아지면 문항 적합도 점수를 낮춘다.

## User And Project Facets

| Facet | Selected fact or interpretation | Status and use |
| --- | --- | --- |
| 가치관 | “불편함을 발견하면 개선하려 노력하는 것” | 사용자 직접 제공; Q3에서 그대로 유지 |
| 사용자 견해 후보 | AI는 사람의 판단을 대신하기보다 필요한 정보를 정리하고 결과 확인과 다음 행동을 돕는다 | 편집 해석; 제출 전 사용자 의미 확인 필요 |
| 프로젝트 | `pociie/collab-mono` 개인 프로젝트라고 사용자 제공; 저장소는 28개 npm workspace를 포함한 넓은 TypeScript 모노레포 | 규모 근거로만 사용 |
| 역할 | 요구 분석·구조 설계·구현·검증·배포 구성을 연결했다고 사용자 제공 | Q2에 사용하되 실제 변경 범위·명령·시점을 제출 전 확인 |
| Loop Architecture 경험 | 작업 맥락·재사용 자료·검증·변경 시 재평가를 분리하는 설계 문서를 활용한 경험 | 내부 용어를 서비스 목표·책임·확인·개선으로 번역 |
| 결과 제한 | 생산 사용자·고객 결과·지표·운영 성과·모든 영역의 단독 구현은 확인되지 않음 | 과거 성과 문장 금지, 필요하면 미래 계획으로 낮춤 |

## Selected Claim Set And Exclusions

선택 주장은 다음 흐름을 따른다.

`사람의 업무 목표를 정의 → 필요한 정보·제약·책임·확인 기준을 구조화 → 서비스 처리와 결과 확인을 연결 → 오류·미확인을 기록 → 다음 설계에 반영`

내부 근거에 있는 문서 변환, 그래프·프롬프트, 라우팅·재사용·워크플로·적응 제어, report-only와 권한 경계는 프로젝트 설계 경험을 뒷받침하는 자료로 보존한다. 그러나 PDF와 자기소개서에서는 AST·Graph·AdjustmentRequest·provider readiness·requestRef·cancellation·smoke·loopback·구체 프로토콜을 핵심 표현으로 사용하지 않는다. 이러한 명칭은 독자가 서비스 의미를 즉시 이해하지 못하고, 준비 조건을 운영 성과로 오해할 위험이 있기 때문이다.

## Knowledge Claims

| Claim ID | Epistemic kind | Statement | Source refs |
| --- | --- | --- | --- |
| `claim:v5:role-boundary` | fact | 공고의 직무 요구와 인접 AI 기술은 구분하며, 확인되지 않은 기술 경험은 지원서 사실로 승격하지 않는다. | `source:official:lotte-posting`, `source:internal:domain-knowledge-v5` |
| `claim:v5:question-ownership` | derived | Q1은 직무 행동, Q2는 과거 선택과 검증, Q3는 반복할 가치 판단을 소유한다. | `source:internal:domain-knowledge-v5` |
| `claim:v5:score-boundary` | limitation | 편집 점수는 후보 비교 신호이며 역량 인증, 합격 확률, 제출 승인이 아니다. | `source:internal:v4-baseline`, `source:internal:domain-knowledge-v5` |

## One-pass Revision Contract

v4를 폐기하지 않고 기준선으로 보존한다. 각 세트에 대해 아래 순서를 한 번 수행한다.

1. v4 사전 점수와 세트별 약점을 기록한다.
2. Q1/Q2/Q3별 소유 관점을 확인한다.
3. 추상적인 Q2에는 사건·선택·검증을 한 묶음으로 보강하고, Q1에는 공고 업무와 확인 기준을 한 개씩 연결한다.
4. Q3에는 가치관과 회사 행동, 관찰 신호, 공유·정착 방법을 남긴다.
5. 사실·해석·미래 계획의 시제를 분리하고 성과가 없는 곳의 “높였다·줄였다·운영했다”를 “설계 기준으로 삼았다·확인할 계획이다”로 고친다.
6. 같은 rubric으로 사후 평가한다. 점수 변화는 편집 변경의 신호이며, 보상학습이나 역량 인증이 아님을 기록한다.

## Evaluation Operation

v5는 6개 상위 축을 사용한다.

| 축 | 배점 | 의미 |
| --- | ---: | --- |
| 문항 적합성과 차별화 | 20 | 각 문항이 자기 역할을 소유하고 세트 간 관점이 구분되는가 |
| 직무·도메인 연결 | 20 | 공고의 업무가 사용자의 행동과 서비스 결과로 번역되는가 |
| 사용자 견해·가치관 | 18 | 가치관과 사람·업무·책임에 대한 견해가 드러나는가 |
| 근거·인과·귀속 | 18 | 사실·기여·해석·미래 계획이 문제-선택-검증으로 연결되는가 |
| 프로젝트 설계 추상화 | 14 | artifacts/loop-architecture 경험이 저수준 나열 없이 설계 판단으로 보이는가 |
| 명료성·방어 가능성 | 10 | 보편 용어로 한 번에 이해되고 면접에서 범위를 설명할 수 있는가 |

각 축은 0~4 관찰 평정으로 기록하고 `배점 × 평정/4`로 환산한다. 0점은 부재·모순·오귀속, 1점은 주장만 있음, 2점은 부분 근거와 추론 부담, 3점은 행위자·대상·행동·기준 연결, 4점은 사용자 영향·검증·한계·다음 행동까지 연결된 상태다. 다음 보호 게이트는 가중합보다 먼저 적용한다: 300~700자, 문항 필수요소, 근거 귀속, 성과 과장 방지, 문항 경계, 프로젝트 상위 추상화, 공통 용어, 핵심 주장 추적성.

90점 이상·게이트 통과인 경우에만 PDF 후보로 남긴다. 단일 평가자·사용자 의미 확인 pending·실제 프로젝트 증거의 미확정은 별도 상태로 둔다.

## Feedback And Selection Guidance

점수만 보고 바로 제출하지 않는다. 먼저 본인의 실제 경험과 가장 가까운 세트를 고르고, 그 세트의 Q2를 면접 답변처럼 소리 내어 설명한다. 다음 질문 중 하나라도 답하지 못하면 점수가 높아도 제출 전 보완한다.

- “그때 무엇이 실제로 잘못되었고, 무엇을 포기하거나 뒤로 미뤘는가?”
- “본인이 직접 바꾼 범위와 확인한 결과를 파일·명령·시점으로 말할 수 있는가?”
- “AI 결과를 사람이 확인해야 했던 실제 상황이나, 아직 확인하지 못한 범위는 무엇인가?”
- “가치관 문장의 ‘불편’은 누구의 어떤 업무 부담을 뜻하는가?”

전문가에게 피드백을 요청할 때에는 PDF 전체를 보여주고 “Q1/Q2/Q3가 각각 다른 질문에 답하는지”, “기술 키워드가 서비스 의미보다 앞서지 않는지”, “과거 성과와 입사 후 계획이 섞이지 않는지”, “제가 실제로 방어할 수 없는 문장이 있는지”를 구체적으로 요청한다. 전문가는 점수 하나보다 문장 인용과 수정 이유를 남겨야 다음 revision의 입력이 된다.

## Sources And Provenance

| Source ID | Locator | Use | Report exposure |
| --- | --- | --- | --- |
| `source:official:lotte-posting` | https://recruit.lotte.co.kr/apply/announcement/detail/21933850?compcd=30007 | 공고 업무·자격·자기소개서 글자 수 | PDF에 유일하게 노출 |
| `source:local:project-structure` | `docs/architecture/project-structure.md`, `docs/architecture/module-operating-model.md`, `package.json`, `shared/README.md` | 저장소 책임과 상위 흐름 | PDF에는 경로·URL을 노출하지 않음 |
| `source:local:loop-architecture` | `artifacts/loop-architecture/**`의 실행 라우팅·재사용·워크플로·검증·적응 문서 | 설계 경험의 상위 추상화 | PDF에는 내부 구현명·링크를 노출하지 않음 |
| `source:internal:domain-knowledge-v5` | `artifacts/knowledge/ai/ai-service-engineer-domain-and-evaluation-v5.md` | 직무·용어·평가·외부 조사 보관 | PDF에는 상세 출처를 노출하지 않음 |
| `source:internal:v4-baseline` | `.collab/artifacts/job-application-2026-09-ai-service-engineer/*-v4.*` | 기준선·수정 전후 비교 | PDF에는 산출물명을 요약해 표시 |

외부 조사 자료의 상세 URL과 저장소 내부 경로는 지식·reference·평가 JSON에 남긴다. 사용자가 별도 요청하지 않는 한 최종 보고서의 참고자료 영역에는 공식 모집공고만 표시한다.

## Relationships

- 도메인 주장과 평가 경계는
  `knowledge:domain:ai-service-engineer-service-delivery-and-evaluation`을
  재사용한다.
- v6 작업 맥락은
  `knowledge:reference:job-application-ai-service-engineer-v6`에서 이 문서를
  후속 확장한다.

## Retrieval Cues

`AI 서비스 엔지니어 v5`, `롯데이노베이트 지원서`, `문항 차별화`,
`프로젝트 기여 경계`, `편집 점수 의미`, `v4 기준선`으로 검색한다.

## Unknowns And Conflicts

- 사용자가 실제로 변경한 파일·주요 설계 결정·검증 명령·실행 시점은 아직 제출 전 확인 대상이다.
- 28개 workspace는 저장소 범위이며 팀·서비스·사용자 규모가 아니다.
- Loop Architecture 문서와 평가 산출물은 설계·보고·검토를 설명할 뿐 운영 활성화·승인·성과를 부여하지 않는다.
- 사용자의 가치관은 직접 제공된 문장으로 확정할 수 있지만, “AI는 사람의 판단을 돕는다”는 확장 견해는 최종 의미 확인이 필요하다.
- 단일 평가자 점수는 초안 비교에는 사용하지만 독립 평가자 간 신뢰도·실제 제출 결과는 unavailable이다.

## Invalidation And Refresh

공고, 사용자 기여 증거, 프로젝트 책임 경계, 문항 조건, 평가 기준이
바뀌면 사실·해석·미확인 항목을 다시 분리한다. stale 상태에서는 새 직무
키워드나 성과 문장을 추가하지 않고 공식 공고와 사용자 증거를 먼저
확인한다.

## Non-Authority Boundary

이 문서는 지원서 편집을 위한 작업 맥락이며, 제출·합격·채용 판단·프로젝트 운영·품질 승인·외부 시스템 변경을 승인하지 않는다. 읽기·갱신·PDF 생성은 모두 report-only 효과다.

## Change History

- `v5 / 2026-09-08`: 문항별 소유 범위, 공고-도메인 수집 범위, v4→v5 1회 첨삭 절차, 내부 출처와 PDF 출처 노출 정책, 프로젝트 상위 추상화 경계를 추가했다.
