# 롯데이노베이트 AI 서비스 엔지니어 지원서 v6 참고 맥락

## Knowledge Identity

- Knowledge ID: `knowledge:reference:job-application-ai-service-engineer-v6`
- Knowledge type: `work-item-research`
- Status: `current`
- Scope: v6 전문가 보고서의 콘텐츠·디자인·출처·추가 자료 요청을 구성하기 위한 프로젝트 목적형 지식
- Owners: 지원서 작성 통합자 / 사용자 최종 확인자
- Tags: `job-application`, `AI-service-engineer`, `report-design`, `company-analysis`, `interview-prep`, `source-quality`
- Last reviewed: `2026-09-08`
- Review cadence: 공식 공고·회사 공개 자료·사용자 경험에 material change가 생길 때
- Content revision: `v6 / observed-2026-09-08`
- Projection profile ref: `profile:job-application-ai-service-engineer-v6`

## Summary

이 문서는 v5 자기소개서 보고서를 v6에서 다시 구성할 때 필요한 콘텐츠 판단을 한곳에 모은다. PDF는 내부 작업 과정이나 파일 목록을 보여주는 운영 보고서가 아니라, 지원자가 다음 네 가지를 판단하는 보조 문서로 사용한다.

1. 다섯 세트 중 본인의 경험·견해와 가장 자연스럽게 맞는 세트는 무엇인가?
2. 각 문항의 문장이 AI 서비스 엔지니어 직무에서 어떤 업무 관점으로 읽히는가?
3. 문장에 포함된 과거 사실과 개인 기여를 면접에서 설명할 수 있는가?
4. 제출 전에 어떤 자료를 더 확인하거나 어떤 표현을 낮춰야 하는가?

v6의 중요한 변화는 카드·점수·내부 파일명을 전면에 내세우지 않고, 회사·직무·프로젝트·문항·면접 질문을 하나의 독해 흐름으로 연결하는 것이다.

## Scope And Applicability

포함 범위는 공식 채용공고, 공식 회사 소개, 현재 `pociie/collab-mono` 저장소에서 확인한 상위 설계 맥락, 사용자가 제공한 개인 프로젝트 설명과 가치관, 기존 5세트 자기소개서, 보고서 디자인 및 출처 정책이다. 제외 범위는 회사 내부 AI서비스팀의 비공개 프로세스, 확인되지 않은 기술 스택·운영지표·고객 성과, 사용자의 실제 기여를 대신하는 추정이다.

## Composition Purpose

- Objective: 300~700자 자기소개서 15개와 5세트 선택지를 전문가 검토용 PDF로 재구성한다.
- Intended consumers and use: 지원자 본인의 세트 선택·사실 확인·면접 준비, 외부 전문가의 문장별 첨삭.
- Target refs and revisions: `recruitment:lotte:ai-service-engineer:21933850`, `project:pociie/collab-mono`, `content:v5`, `report-design:v6`.
- Risk class and failure concerns: moderate; 회사 홍보문구 반복, 기술 키워드 과다, 내부 용어의 함축, 프로젝트 규모와 개인 기여의 혼동, 점수 과신.
- Context budget: 공고의 직접 요구와 사용자 경험을 우선하고, 인접 기술 정보는 실제 증거가 있을 때만 추가한다.
- Work kind and phase: source research + content composition + report redesign / research completed with bounded user-context gap.
- Required consumer capabilities: 공식 출처와 사용자 경험의 귀속 구분, 300~700자 확인, 면접 질문에 대한 구두 재현.

## Research Method And Source Quality

이번 v6 자료조사는 `artifacts/agent-loop/work/progressive-knowledge-research`의 report-only 연구 구조를 사용했다. 연구 기록은 요구사항을 competency question으로 쪼개고, 로컬 지식·owner source를 먼저 확인한 뒤 외부 자료가 필요한 gap만 선정하는 방식으로 작성되었다. 각 자료는 문서의 권위와 이번 지원서에의 적용 범위를 별도로 기록한다.

### Source quality order

| 우선순위 | 자료 유형 | 이번 작업에서의 사용 | 제한 |
| --- | --- | --- | --- |
| 1 | 공식 채용공고 | 담당업무·기본자격·우대사항·자기소개서 조건의 직접 근거 | 공고에 없는 팀 내부 사실은 설명하지 않음 |
| 2 | 공식 회사·서비스 소개 | 회사의 공개 사업 범위와 산업 맥락의 배경 | 지원자의 적합성이나 팀 운영을 증명하지 않음 |
| 3 | 공공·공식 디자인 시스템 | 레이아웃·타이포그래피·간격·표 등 정보 표현 원칙 | 인쇄 보고서에 맞게 제한적으로 번역 |
| 4 | 저장소 owner 문서와 실제 산출물 | 프로젝트 구조·설계 의미·v5 보고서의 관찰 근거 | 사용자의 모든 코드 기여·운영 성과를 증명하지 않음 |
| 5 | 사용자 직접 설명 | 개인 역할·가치관·의미의 우선 근거 | 세부 파일·실행 결과·배포·사용 여부는 추가 확인 필요 |

검색 결과의 반복 횟수나 검색 순위는 근거의 독립성을 높이지 않는다. 외부 자료가 공식 자료와 충돌하거나 적용 범위가 다르면 한 문장으로 합치지 않고, 충돌과 한계를 별도로 남긴다.

## Official Role And Company Context

### 지원 직무가 요구하는 일

공식 공고에서 AI 서비스 엔지니어(AI서비스팀)는 다음 업무를 함께 다룬다.

- AI 서비스 API·백엔드 개발
- AI 서비스 데이터 파이프라인 구축
- AI 프로젝트 참여 및 지원
- AI 플랫폼 운영·고도화
- AI 서비스 발굴 및 검증
- AI 서비스 튜닝 및 품질 검증

기본자격에는 데이터 수집·분석과 모델 이해, 비즈니스·서비스·웹서비스 프로세스, Cloud Native·IaaS·PaaS, 데이터 파이프라인 구축·운영, CI/CD, REST API·CLI·SDK·Webhooks·MQ, 프론트엔드·백엔드, Docker·Kubernetes 이해가 포함된다. 우대사항에는 AI 서비스 구축·운영, Python·React(Next.js)·Java(Spring Boot), Git 기반 CI/CD, AWS·Azure 운영 경험이 제시되어 있다.

자기소개서에서는 이 목록을 모두 나열하지 않는다. 사용자의 실제 경험이 닿는 업무 의미를 다음처럼 선택한다.

| 직무 관심 | 자기소개서에서 읽혀야 하는 모습 | 면접에서 확인할 질문 |
| --- | --- | --- |
| 서비스 처리 | 요청·처리·결과가 사용자 업무로 이어지는 흐름을 설계함 | 어느 입력과 결과를 연결했는가? |
| 데이터 흐름 | 입력과 처리 상태를 확인할 수 있게 구조화함 | 데이터가 잘못되면 어디서 발견하는가? |
| 운영·고도화 | 변경·오류·피드백을 다음 개선으로 반영함 | 바뀐 조건을 어떻게 다시 확인하는가? |
| 발굴·검증 | 문제의 가치와 적용 범위를 먼저 확인함 | 누구의 어떤 부담을 줄이려는가? |
| 품질·책임 | 결과의 한계와 사람 확인 지점을 함께 둠 | 언제 자동 처리하지 않고 보류하는가? |

### 기업분석을 자기소개서에 쓰는 법

롯데이노베이트의 공식 회사 소개는 유통·제조·화학·건설·금융·의료 등 여러 산업의 시스템 설계·개발·구축·컨설팅과 IT 플랫폼·솔루션을 설명하고, AI·빅데이터·클라우드 등 신기술을 통한 비즈니스 전환을 공개적으로 제시한다. 이 정보는 “회사가 훌륭하다”는 칭찬을 만드는 데 사용하지 않는다.

지원자는 다음 네 문장으로 기업분석을 자기 경험과 연결할 수 있다.

1. **회사 맥락**: 다양한 산업의 업무 문제를 IT 플랫폼과 서비스로 연결하는 회사라는 점을 이해했다.
2. **직무 연결**: 그 과정에서 AI 서비스 엔지니어는 API·백엔드·데이터 흐름을 구현하는 동시에 서비스 발굴·검증과 품질 확인을 담당한다.
3. **개인 근거**: 나는 `collab-mono`에서 요구·책임·결과 확인을 연결하는 설계 경험을 쌓았다.
4. **기여 방향**: 입사 후에는 기술을 먼저 말하기보다 업무 목적·적용 범위·확인 기준을 정리하며 서비스 개선에 기여하겠다.

이 구조는 회사 공개 맥락을 과장하지 않고, 지원자의 경험과 직무 행동을 연결한다. 실제로 관심 있는 산업이나 서비스가 없다면 특정 사업을 억지로 고르지 않고, “업무 맥락이 다른 서비스에서도 확인 기준을 분명히 하는 엔지니어가 되겠다”는 보편적 기여 방향을 유지한다.

## Question Differentiation For The Report

| 문항 | 보고서에서 앞세울 내용 | 세트별 표현의 중심 | 면접 전 확인 |
| --- | --- | --- | --- |
| Q1. 지식 및 기술역량과 직무 발휘 | 역량의 의미와 입사 후 업무 행동 | API·백엔드·데이터·검증 중 한 업무를 사용자 결과와 연결 | “입사 후 어떤 입력·결과·확인 기준을 맡을 것인가?” |
| Q2. 프로젝트 완수 경험 | 한 문제를 발견하고 선택·수행·확인한 과정 | `collab-mono`와 설계 경험을 목표·책임·검증·개선으로 추상화 | “내가 직접 바꾼 것과 관찰한 구조는 무엇인가?” |
| Q3. 가치관과 회사 실현 | 가치관이 조직에서 반복되는 행동 | 불편을 관찰하고 우선순위를 정해 합의·공유·정착 | “누구의 어떤 부담을 보고 무엇을 바꿀 것인가?” |

같은 “사용자 목표”를 사용하더라도 Q1에서는 직무 행동, Q2에서는 과거 선택, Q3에서는 조직 행동의 판단 기준으로 기능해야 한다. 문항의 주어가 섞이면 기술적으로 맞는 문장이라도 해당 질문에 대한 답으로는 약해진다.

## Project Abstraction And Boundaries

현재 프로젝트는 사용자가 개인 프로젝트로 제시했고, 저장소 구조에서는 넓은 TypeScript 모노레포와 여러 책임 경계를 확인할 수 있다. 이를 자기소개서에서는 모듈명이나 내부 실행 메커니즘이 아니라 다음 다섯 가지 서비스 의미로 번역한다.

`업무 목표 정의` → `정보·제약·책임 구조화` → `서비스 처리 흐름 설계` → `결과 확인과 오류 범위 관리` → `다음 개선에 반영`

이 흐름은 프로젝트의 설계 관점을 설명하는 데 유효하지만 다음과 같은 사실을 자동으로 증명하지 않는다.

- 모든 영역을 사용자가 직접 구현했다는 사실
- 실제 사용자·고객·트래픽·가동률·비용·장애 대응 성과
- 특정 클라우드·모델·프로토콜·운영환경의 사용 경험
- 모든 검증 명령이 특정 시점에 성공했다는 결과

따라서 Q2의 과거형 표현은 사용자가 확인한 기여·수행·검증 범위 안에 둔다. 증거가 없으면 “운영했다” 대신 “운영을 고려해 확인 기준을 설계했다”, “성과를 냈다” 대신 “성과를 확인할 수 있는 기준을 정리했다”로 낮춘다.

## Expert Review Roles In The PDF

최종 PDF의 각 세트에는 아래 관점을 짧은 코멘트와 면접 질문으로 표시한다. 이는 내부 추론 과정이나 실제 에이전트 활성화 기록을 노출하는 것이 아니라, 사용자가 자기소개서를 읽고 점검할 수 있도록 만든 전문가형 검토 프레임이다.

| 역할 | 세부 검토 | 좋은 코멘트의 형태 | 피해야 할 표현 |
| --- | --- | --- | --- |
| 직무 연결 검토 | 공고 업무와 문장이 연결되는 지점 | “이 문장은 결과 검증을 직무 행동으로 보여준다” | “직무 적합도가 높다”만 반복 |
| 근거·기여 검토 | 과거 사실의 범위와 본인 귀속 | “이 동사는 변경 범위를 말할 수 있을 때만 유지한다” | 저장소 규모를 개인 성과로 해석 |
| 품질·책임 검토 | 적용 범위·오류·사람 확인 | “오류 시 보류 기준을 한 문장으로 준비한다” | 신뢰성·안정성을 근거 없이 보장 |
| 논리적 말하기 검토 | 주장·근거·선택·확인·배움 | “왜 이 선택을 했는지 대안을 포함해 60초로 말한다” | 추상적인 자신감 평가 |
| 회사 맥락 검토 | 회사 공개 맥락과 개인 기여의 자연스러움 | “산업 맥락을 API·검증 행동으로 번역한다” | 회사 홍보 문구 복사 |

각 코멘트는 문장 인용보다 사용자의 준비 행동을 돕도록 쓴다. 예를 들어 “품질 검증이 좋다”라고 끝내지 않고 “결과가 틀릴 때 적용을 멈추는 기준과 사람에게 확인을 요청하는 조건을 말해 보라”고 적는다.

## Additional User Material Request

v6 PDF에는 별도의 “제출 전 보완 자료” 페이지를 둔다. 요청 항목마다 필요한 이유, 최소 증거, 증거가 없을 때의 표현 조정 방법을 같이 적는다.

| 우선순위 | 필요한 자료 | 사용자가 확인할 질문 | 보완 효과 |
| --- | --- | --- | --- |
| 필수 | 직접 변경한 영역 2~3개 | 어떤 파일·기능·책임을 본인이 맡았는가? | Q2의 과거형 동사를 방어 가능하게 함 |
| 필수 | 핵심 선택과 보류한 대안 | 무엇을 선택했고 무엇을 왜 미뤘는가? | 논리적 말하기와 설계 판단을 구체화함 |
| 필수 | 검증 절차·시점·상태 | 무엇을 어떤 방식으로 확인했으며 결과는 무엇이었는가? | “완수”와 “설계 기준”을 구분함 |
| 필수 | 배포·실사용 여부 | 실제 사용자가 있었는가, 아니면 개인 개발·검토 단계였는가? | 운영 성과 과장을 방지함 |
| 권장 | API·백엔드·데이터·운영 중 실제 수행 영역 | 공고 기술 중 면접에서 설명할 수 있는 것은 무엇인가? | 직무 키워드를 개인 경험에 맞게 좁힘 |
| 권장 | 실제 오류·피드백 장면 | 무엇이 예상과 달랐고 다음에 무엇을 바꿨는가? | 품질·개선 코멘트를 구체화함 |
| 선택 | 회사의 특정 산업·서비스 관심 | 어떤 업무 문제에 관심이 있고 왜 그런가? | 지원 동기를 개인 견해로 확장함 |

사용자가 자료를 제공하지 않은 항목은 자동으로 보완하지 않는다. 해당 문장은 설계 원칙·확인 계획·입사 후 행동으로 낮추고, PDF에는 “추가 확인 필요”로 표시한다.

## Evaluation And Publication Boundary

현재 점수는 문항 적합성과 차별화, 직무·도메인 연결, 사용자 견해·가치관, 근거·인과·귀속, 프로젝트 설계 추상화, 명료성·방어 가능성을 편집 관점에서 비교한 값이다. 90점 이상인 세트만 후보로 남긴다는 작업 기준은 유지하되, 점수는 합격 가능성이나 역량 인증으로 표현하지 않는다.

PDF에서 보여줄 정보:

- 축 이름·점수·그 점수가 의미하는 관찰 내용
- 세트별 강점·제한·전문가 검토 질문
- 300~700자 원문과 문항별 차이
- 추가 자료 요청과 자료가 없을 때의 문장 조정
- 공식 채용공고 링크

PDF에서 숨길 정보:

- 내부 JSON 파일명과 운영 파일 목록
- 버전 간 첨삭 프로세스의 명칭과 내부 단계
- 프롬프트·개인 추론·에이전트 런타임 상태
- “보상학습” 여부를 해명하는 설명
- 출처 URL을 나열한 참고문헌 페이지

상세 출처·주장 매핑·연구 기록·평가 데이터는 `artifacts/knowledge`, `docs/reference`, `.collab/artifacts` 내부에 보관한다. PDF는 사용자가 읽고 행동할 수 있는 수준으로만 출처를 노출한다.

### 선언형 공개 범위 rubric

공개 범위와 파일 산출물 검증은 검사 목록을 JavaScript에 직접 하드코딩하지 않고, `report-publication-rubric-v6.json`에 기준·관찰 대상·통과 조건·한계를 선언하는 방식으로 운영한다. `assess-report-v6.mjs`는 이 rubric을 읽어 다음 순서로 평가한다.

1. **필수 기준**: 허용된 공식 모집공고 URL만 표시되는지, 내부 산출물명·작업 용어가 보이지 않는지, 15페이지·15개 답변·300~700자·90점 이상·본문 텍스트 구조가 유지되는지 확인한다.
2. **PDF 산출물 기준**: 실제 PDF의 페이지 객체와 압축된 콘텐츠 스트림을 확인해 각 페이지에 텍스트 명령과 유니코드 매핑이 있는지 점검한다. 따라서 HTML에만 텍스트가 있고 PDF에서는 이미지로 굳어지는 변환 오류를 별도로 잡을 수 있다.
3. **조건부 기준**: 여섯 개 PNG 자산과 조사·출처 연결 필드가 선언된 조건을 만족하는지 확인한다.
4. **관찰 기준**: 전용 태그-PDF 접근성 감사처럼 현재 도구가 제공하지 못하는 항목은 `unavailable`로 보존한다. 이를 실패나 0점으로 바꾸어 전체 점수를 왜곡하지 않는다.

평가는 필수 기준과 조건부 기준을 가중치로 상쇄하지 않는 비보상 게이트로 운영하며, 출력은 `report-only` 결정 지원이다. 즉 통과 결과는 PDF의 공개 범위·구조·재현성에 대한 기술적 확인일 뿐, 자기소개서의 채용 적합성·지원자의 역량·자동 제출을 승인하는 신호가 아니다. `validate-report-v6.mjs`는 동일한 평가기를 호출하는 얇은 실행 진입점으로만 둔다.

## Research And Evidence Records

| Record | Purpose | State |
| --- | --- | --- |
| `research:job-application-ai-service-engineer-v6` | 자료 조사 요구·질문·gap·출처·근거·제한 기록 | report-only 검증 완료, 사용자 고유 증거 gap 유지 |
| `knowledge:source:report-information-design-and-raster-pdf-v6` | 디자인 시스템 자료를 보고서 표현 원칙으로 번역 | current |
| `knowledge:ai:ai-service-engineer-domain-and-interview-review-v6` | 직무·기업·도메인 언어·면접 준비 관점 | current |
| `profile:job-application-report-design-v6` | PDF 페이지와 래스터 시각 자산 구성 원칙 | current |

이 표는 내부 작업을 사용자에게 공개하기 위한 목록이 아니라, 다음 보고서 구성자가 어떤 지식 범위를 사용해야 하는지 확인하는 내부 참고다. 최종 PDF에는 위 식별자와 파일명이 표시되지 않는다.

## Knowledge Claims

| Claim ID | Epistemic kind | Statement | Source refs |
| --- | --- | --- | --- |
| `claim:v6:role-scope` | fact | 공식 공고는 API·백엔드, 데이터 파이프라인, 플랫폼 운영·고도화, 서비스 발굴·검증, 튜닝·품질 검증을 직무 범위로 제시한다. | `source:official:lotte-posting` |
| `claim:v6:company-context` | fact | 회사 공개 자료는 여러 산업의 시스템·플랫폼·솔루션과 AI·데이터·클라우드 기반 전환을 설명하지만 AI서비스팀의 내부 운영을 증명하지 않는다. | `source:official:lotte-affiliate`, `source:official:lotte-home` |
| `claim:v6:project-boundary` | limitation | 저장소 구조와 사용자 설명은 설계 맥락을 제공하지만 개인 기여, 배포, 실사용, 운영 성과를 자동으로 증명하지 않는다. | `source:local:project-context` |
| `claim:v6:publication-boundary` | procedure | PDF는 사용자의 검토 행동에 필요한 내용만 공개하고 내부 작업 기록·개인 추론·런타임 상태를 제외한다. | `source:govuk:layout`, `source:w3c:use-of-color`, `source:local:project-context` |

## Sources And Provenance

| Source ID | Authority | Locator | Observed | Used for | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:official:lotte-posting` | official recruitment posting | [AI 서비스 엔지니어 채용공고](https://recruit.lotte.co.kr/apply/announcement/detail/21933850?compcd=30007) | 2026-09-08 | 직무·자격·우대·자기소개서 조건 | 공고 변경 가능성 |
| `source:official:lotte-affiliate` | official company page | [롯데이노베이트 계열사 소개](https://recruit.lotte.co.kr/companylife/affiliate/detail?compcd=30007) | 2026-09-08 | 산업·플랫폼·솔루션·신기술 맥락 | 내부 팀 사실 아님 |
| `source:official:lotte-home` | official company page | [롯데이노베이트](https://www.lotteinnovate.com/) | 2026-09-08 | 공개 사업 방향 | 홍보자료의 범위 |
| `source:govuk:layout` | official design system | [GOV.UK Layout](https://design-system.service.gov.uk/styles/layout/) | 2026-09-08 | 줄 길이·열 구조·레이아웃 | 웹 지침의 인쇄 번역 |
| `source:govuk:type-scale` | official design system | [GOV.UK Type scale](https://design-system.service.gov.uk/styles/type-scale/) | 2026-09-08 | 제목·본문·행간의 계층 | 한국어 글꼴 별도 검증 |
| `source:govuk:spacing` | official design system | [GOV.UK Spacing](https://design-system.service.gov.uk/styles/spacing/) | 2026-09-08 | 여백과 수직 리듬 | A4 간격으로 번역 |
| `source:govuk:table` | official design system | [GOV.UK Table](https://design-system.service.gov.uk/components/table/) | 2026-09-08 | 비교표·숫자 정렬 | 평가 의미는 이번 작업에서 정의 |
| `source:w3c:wai-tables` | primary accessibility standard | [W3C WAI Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) | 2026-09-08 | 표의 헤더·행/열 관계·캡션 | PDF의 완전한 태그 접근성 적합성을 인증하지 않음 |
| `source:w3c:use-of-color` | primary accessibility standard | [W3C WCAG 2.2 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color) | 2026-09-08 | 색상 외의 상태 신호 | 보고서에서는 레이블·번호·대비를 함께 사용 |
| `source:w3c:visual-presentation` | primary accessibility standard | [W3C WCAG 2.2 Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) | 2026-09-08 | 줄 폭·정렬·행간·문단 간격 | 읽기 품질 참고로 사용하며 공식 적합성 주장은 하지 않음 |
| `source:local:project-context` | owner docs + user context | 현재 저장소 상위 구조 문서·설계 문서·사용자 프로젝트 설명 | 2026-09-08 | 프로젝트 추상화·기여 경계 | 실제 변경·실행 결과 미확정 |

## Relationships

- v5 작업 맥락 `knowledge:reference:job-application-ai-service-engineer-v5`를
  기업 맥락, 면접 준비, 공개 범위 관점으로 확장한다.
- 도메인 지식
  `knowledge:ai:ai-service-engineer-domain-and-interview-review-v6`와 보고서
  표현 지식 `knowledge:source:report-information-design-and-raster-pdf-v6`를
  목적별로 투영한다.

## Retrieval Cues

`AI 서비스 엔지니어 v6`, `롯데이노베이트 기업분석`, `면접 질문`,
`추가 증거 요청`, `PDF 공개 범위`, `프로젝트 기여 경계`로 검색한다.

## Unknowns And Conflicts

- 공고의 기술 키워드와 사용자의 실제 경험 사이의 세부 매핑은 추가 자료가 필요하다.
- 회사의 공개 사업 방향은 지원 동기의 배경으로는 사용할 수 있지만, AI서비스팀의 내부 운영 방식으로 확대할 수 없다.
- 프로젝트의 실제 개인 기여·검증·배포·실사용·오류 사례는 사용자 확인 전까지 미확인이다.
- 사용자 본인의 “AI가 사람의 판단을 돕는다”는 관점이 실제 가치관인지, 작업 과정에서 편집된 해석인지 최종 확인이 필요하다.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: 지원서 조사·편집 통합자
- Method: 공식 출처 우선 수집, source authority·적용 범위·한계 분리, 문항별 독해 목적 매핑, 개인 기여 gap 보존, 내부 공개 범위 점검
- Residual uncertainty: 사용자 고유 증거, 공고의 향후 변경, 최종 PDF의 프린트·뷰어별 렌더링

## Execution-context Boundary

이 문서는 다음 PDF 구성 작업에 필요한 주장·출처·표현 원칙만 제공한다. PDF 생성기는 이 문서의 공개 정책과 사용자의 최신 확인 자료를 함께 읽어야 하며, 원문 프롬프트·개인 추론·런타임 상태를 문서에 복사해서는 안 된다.

## Non-Authority Boundary

이 참고 문서는 지원서와 보고서의 내용·표현을 구성하기 위한 프로젝트 지식이다. 채용 합격·제출 승인·실제 역량·프로젝트 운영 품질·회사 내부 사실을 결정하거나 승인하지 않는다.

## Invalidation And Refresh

공식 모집공고의 담당업무·자격·문항 조건이 변경되면 즉시 재조사한다. 사용자가 프로젝트의 변경 파일·검증 명령·실사용·배포·오류 사례를 제공하면 해당 claim과 세트별 면접 질문을 갱신한다. PDF에서 내부 파일명이나 작업 프로세스가 노출되면 공개 범위 검증을 다시 실행한다.

## Change History

- `v6 / 2026-09-08`: 고품질 출처 우선순위, 점진적 조사 loop 적용, 기업분석 활용법, 도메인 관심, 전문가 검토 역할, 면접 질문, 추가 자료 rubric, PDF 공개·비공개 범위를 추가했다.
