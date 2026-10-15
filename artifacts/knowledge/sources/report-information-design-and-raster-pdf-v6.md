# 자기소개서 전문가 보고서 정보 설계와 래스터 시각 자산 운영

## Knowledge Identity

- Knowledge ID: `knowledge:source:report-information-design-and-raster-pdf-v6`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: 지원서 전문가 보고서의 정보 계층, 평가 결과 표시, 이미지 자산과 PDF 조합
- Owners: 보고서 편집·렌더링 담당자 / 사용자 최종 확인자
- Tags: `report-design`, `information-design`, `typography`, `table`, `raster-pdf`, `self-introduction`
- Last reviewed: `2026-09-08`
- Review cadence: `디자인 시스템의 큰 변경, PDF 사용성 피드백, 출력 형식 변경 시`
- Content revision: `v6 / observed-2026-09-08`
- Projection profile ref: `profile:job-application-report-design-v6`

## Summary

이 문서는 자기소개서 5세트와 전문가 검토 내용을 신뢰할 수 있는 보고서로 읽히게 만드는 정보 설계 기준을 제공한다. 핵심 원칙은 장식 요소를 늘리는 것이 아니라 독자가 **무엇을 결정해야 하는지, 그 판단에 어떤 문장이 근거가 되는지, 제출 전에 무엇을 다시 확인해야 하는지**를 같은 시각적 질서 안에서 찾게 하는 것이다.

v6 보고서는 반복되는 카드 묶음 대신 다음 표현을 우선한다.

1. 명확한 제목 계층과 짧은 섹션 도입문
2. 세로로 읽히는 평가 기준 표와 문항별 검토 행
3. 비교가 필요한 수치와 조건을 한 표 안에 정렬하는 방식
4. 직무·기업·프로젝트 관계를 한 장의 래스터 시각 자산으로 요약하는 방식
5. 본문은 선택·검색이 가능한 텍스트로 유지하고, 도식·차트·표현 보조 그래픽만 PNG/JPEG로 삽입하는 방식

이는 SVG나 XML을 최종 보고서의 구조적 표현으로 노출하지 않겠다는 요구와, PDF 안에서 긴 자기소개서 본문을 읽고 복사할 수 있어야 한다는 사용성을 함께 만족시키기 위한 선택이다.

## Scope And Applicability

포함 범위는 A4 PDF 보고서의 표지, 사용 방법, 지원 직무·기업 맥락, 문항별 차별화, 프로젝트 경험 해석, 평가 기준과 점수, 5세트 원문, 전문가 검토 포인트, 추가 자료 요청, 제출 전 확인이다. 제외 범위는 이 보고서의 화면용 UI 컴포넌트, 애플리케이션 런타임, 채용 시스템 제출 화면, 내부 추론 과정의 공개다.

본문의 문장과 수치는 지원서 작업의 현재 근거에 묶인다. 사용자가 실제로 수행하지 않은 운영 성과, 특정 모델·클라우드 사용, 고객 효과와 같은 내용을 디자인적으로 강조해서는 안 된다.

## Composition Purpose

- Objective: 지원자가 5세트 중 후보를 고르고, 문장별 사실·의미·면접 방어 가능성을 확인하도록 돕는 읽기 쉬운 PDF를 만든다.
- Intended consumers and use: 지원자 본인, 자기소개서 첨삭을 맡은 전문가, 면접 전 답변을 점검하는 사용자.
- Target refs and revisions: 공식 모집공고 `21933850`, 현재 프로젝트의 상위 설계 근거, v5 자기소개서 15개 답변, v5 평가 결과.
- Risk class and failure concerns: moderate; 숫자의 과신, 시각적 강조에 따른 근거 왜곡, 긴 문장 가독성 저하, 내부 용어의 독자 오해.
- Context budget: 한 페이지의 목적과 판단 기준을 먼저 보여주고, 상세 문장은 필요한 곳에만 배치한다. 반복 설명·내부 파일명·작업 단계명은 제거한다.
- Work kind and phase: source research + report information design / pre-publication.
- Required consumer capabilities: 한국어 긴 글 읽기, 표의 열 의미 이해, 본인 경험과 문장 근거 대조.

## Projection Binding

- Record kind: `report-design-profile/v6`.
- Projection identity and revision policy: `profile:job-application-report-design-v6`; 페이지 구조·공개 범위·이미지 자산 정책이 달라지면 후속 버전으로 갱신한다.
- Authority policy and governing scope: 보고서 표현을 위한 편집 기준일 뿐, 점수 승인·지원서 제출·채용 판단을 부여하지 않는다.
- Source snapshots: GOV.UK Design System의 레이아웃·타이포그래피·간격·표 지침, 공식 채용공고, 공식 회사 소개 페이지, 현재 v5 산출물.
- Phase view: 정보 목적 정의 → 시각 계층 설계 → 콘텐츠 배치 → 래스터 자산 생성 → PDF 출력 → 페이지별 가독성 검증.
- Integrity evidence: 최종 PDF의 페이지 수, 본문 오버플로, 링크 정책, 금지된 내부 파일명 노출 여부를 별도 검증한다.

## Research Findings

### 1. 정보 계층은 장식보다 먼저 읽혀야 한다

GOV.UK Design System은 기존 타이포그래피 스타일을 먼저 사용하고, 새 스타일이 필요하면 일관된 타입 스케일에 맞추도록 안내한다. 타입 크기와 행간을 일정한 리듬으로 운영하면 긴 페이지를 더 쉽게 훑을 수 있다. 보고서에서는 제목·도입문·본문·주석을 서로 다른 역할로 고정하고, 색상이나 배경으로 같은 수준의 정보를 여러 번 강조하지 않는다.

적용 원칙:

- 표지 제목은 한 번만 크게 사용하고, 본문 페이지는 섹션 번호와 제목으로 위치를 알려준다.
- 긴 자기소개서 원문은 짧은 제목보다 본문 스타일로 두어 읽기 흐름을 끊지 않는다.
- 모든 본문을 가운데 정렬하지 않고 왼쪽 정렬을 기본으로 삼는다.
- 제목·본문·주석의 크기 차이는 분명하게 두되, 점수만 과도하게 커 보이지 않게 한다.

### 2. 폭과 여백은 내용의 신뢰감을 만든다

GOV.UK의 레이아웃 지침은 긴 문장 줄이 지나치게 길어지지 않도록 2/3 또는 2/3+1/3 구조를 권장하며, 데스크톱에서 한 줄이 약 75자를 넘지 않도록 제안한다. 간격 지침은 임의의 여백을 늘리는 대신 일정한 간격 척도를 반복해 수직 리듬을 유지하도록 한다.

적용 원칙:

- A4 안에서도 원문 열의 폭을 제한하고, 점수·검토 포인트는 좁은 보조 열에 둔다.
- 한 페이지에 서로 다른 목적의 상자를 많이 배치하지 않고, 제목·본문·표 사이의 간격으로 그룹을 구분한다.
- 페이지 하단에는 충분한 여백을 남기되, 내용이 적은 페이지를 카드로 채우지 않는다.

### 3. 비교 정보는 카드보다 표가 적합하다

표는 같은 항목을 여러 행에서 비교할 때 유리하다. GOV.UK 표 지침은 헤더를 명시하고 숫자 열을 오른쪽에 정렬하도록 안내한다. 이번 보고서의 평가축, 세트별 점수, 추가 자료 요청은 서로 같은 필드를 비교해야 하므로 카드보다 행 기반 표가 의미를 더 안정적으로 전달한다.

적용 원칙:

- 평가 행은 `기준 → 이번 초안에서 보이는 모습 → 점수 → 면접 전 확인` 순서로 고정한다.
- 점수는 숫자 열에서만 강조하고, 본문 문장 전체에 색을 칠하지 않는다.
- 평가축 이름과 의미를 같은 행에서 설명하여 숫자만 남지 않게 한다.
- 조건·근거·확인 필요 여부는 행의 마지막 열에서 짧고 구체적으로 말한다.

### 4. 카드 사용은 예외로 제한한다

카드는 독립된 선택지나 경고를 한정해 보여줄 때는 유용하지만, 모든 내용을 같은 크기의 상자로 감싸면 정보의 중요도 차이가 사라진다. v5에서 카드가 반복되며 발생한 문제는 다음과 같다.

- 문항·직무·프로젝트·평가가 모두 같은 시각적 무게를 가짐
- 문장 간 연결이 끊겨 보고서가 대시보드처럼 보임
- 카드 안의 짧은 문장이 실제 판단에 필요한 맥락을 충분히 담지 못함

v6에서는 카드 대신 제목 아래의 설명 문단, 세로형 행, 가로 규칙, 표, 래스터 도식을 사용한다. 강조 상자는 한 페이지에 최대 1개만 두며, 반드시 “사용자가 지금 확인해야 하는 한 가지”를 담는다.

### 5. 이미지는 구조를 대신하지 않고 이해를 압축한다

도메인 흐름·기업 분석 연결·점수 변화처럼 관계를 한눈에 보여주는 정보는 PNG/JPEG로 만든 시각 자산으로 제공한다. 단, 자기소개서 원문과 평가 설명을 이미지로 굳히지 않는다. 원문은 선택·검색·복사 가능한 PDF 텍스트로 두고, 이미지에는 대체 설명을 HTML의 `alt` 속성 및 주변 문장으로 남긴다.

래스터 자산 제작 규칙:

- 최종 PDF에 삽입되는 도식은 PNG 또는 JPEG로 출력한다.
- 임시 생성 과정에서 사용한 SVG/XML 구조를 최종 산출물의 내용·링크·설명에 노출하지 않는다.
- 선·점·화살표·번호만으로 관계를 표현하고, 장식용 일러스트나 의미 없는 아이콘을 사용하지 않는다.
- 색상만으로 상태를 구분하지 않고 제목·레이블·문장도 함께 제공한다.
- 이미지가 없어도 주변 본문만 읽으면 핵심 결론을 이해할 수 있어야 한다.

### 6. 접근성은 보고서 신뢰성의 일부다

W3C WAI는 표의 행·열 헤더 관계가 구조적으로 전달되어야 사용자가 표의 의미를 잃지 않는다고 설명한다. 또한 색상만으로 상태나 의미를 구분하지 말고, 충분한 대비와 텍스트·레이블 같은 보조 신호를 함께 제공하도록 안내한다. WCAG 2.2의 텍스트 간격·시각적 표현 지침은 긴 글의 줄 폭, 행간, 문단 간격을 조정할 수 있는 여지를 중요한 읽기 조건으로 본다.

PDF 적용 원칙:

- 표에는 화면상 헤더 행과 행 제목을 분명히 두고, 표 제목으로 표의 목적을 설명한다.
- 점수·경고·확인 필요 상태를 색만으로 표현하지 않고 “확인 필요”, “유지”, “보류”처럼 텍스트로도 표시한다.
- 본문과 배경의 대비를 검토하고, 옅은 회색 글자를 긴 본문에 사용하지 않는다.
- 도식에는 색상 외에 단계명·번호·선·레이블을 함께 둔다.
- 원문을 이미지 속 글자로 만들지 않는다. 이미지가 확대되거나 복사되지 않아도 되는 도식만 래스터 자산으로 둔다.
- 한국어 본문은 정당화하지 않고 왼쪽 정렬하며, 행간과 문단 간격을 렌더링 후 실제 페이지에서 확인한다.

## Visual System

### Palette

| 역할 | 권장 색 | 사용 목적 |
| --- | --- | --- |
| 잉크 | 짙은 청회색 | 본문·표 내용 |
| 네이비 | 깊은 남색 | 제목·섹션 번호·핵심 구조 |
| 블루 | 중간 파랑 | 링크·현재 섹션·주요 선 |
| 그레이 | 중성 회색 | 보조 설명·경계선 |
| 옅은 배경 | 아주 옅은 청회색 | 표 헤더·한정된 정보 구획 |
| 경고색 | 황색 또는 적갈색 | 확인이 필요한 제한 사항에만 사용 |

색상은 의미를 새로 만드는 수단이 아니라 이미 설명된 정보의 위치를 알려주는 보조 수단으로만 쓴다.

### Type and spacing

| 요소 | 역할 | 표현 기준 |
| --- | --- | --- |
| 표지 제목 | 문서의 대상·직무·산출물 식별 | 큰 크기, 짧은 줄, 왼쪽 정렬 |
| 섹션 제목 | 페이지의 질문을 제시 | 번호 + 제목 + 짧은 부제 |
| 본문 | 자기소개서·해설 | 안정적인 행간, 좌측 정렬, 충분한 단락 간격 |
| 표 헤더 | 열의 판단 기준 | 짙은 글자와 옅은 배경, 과도한 테두리 금지 |
| 주석 | 한계·출처·확인 시점 | 본문보다 작게, 색 대비는 유지 |

간격은 작은 간격·본문 간격·섹션 간격의 세 단계로 제한한다. 모든 요소에 둥근 모서리와 테두리를 적용하지 않는다.

## Report Information Architecture

| 순서 | 독자가 얻어야 하는 답 | 권장 표현 | 제거할 표현 |
| --- | --- | --- | --- |
| 표지 | 이 문서가 무엇을 판단하게 돕는가 | 직무·지원서·검토 목적·기준일 | 내부 버전·실행 상태·작업 루프 |
| 사용 안내 | 읽은 뒤 무엇을 확인하는가 | 후보 선택, 사실 대조, 면접 준비, 추가 자료 보완 | 점수·문장 인용·사용자 확인의 압축어 |
| 회사·직무 | 회사와 직무가 요구하는 업무 관점은 무엇인가 | 회사의 사업 맥락 → AI 서비스 엔지니어의 연결 역할 | 기업 칭찬 문구·확인되지 않은 팀 내부 정보 |
| 문항별 관점 | 각 문항에서 무엇을 다르게 말하는가 | Q1 역량 행동, Q2 과거 선택, Q3 조직 행동 | 문항 계약 파일명·내부 평가 단계 |
| 프로젝트 | 경험에서 어떤 설계 판단을 읽을 수 있는가 | 목표·맥락·처리·확인·개선의 서비스 언어 | 저수준 필드·프로토콜·내부 실행 명칭 |
| 평가 | 점수가 무엇을 말하고 무엇을 말하지 않는가 | 기준별 세로 행 + 점수 + 확인 질문 | 점수 상승을 역량 보상이나 채용 예측으로 설명 |
| 5세트 | 문장 자체를 검토하고 선택하는가 | 세트별 렌즈·원문·전문가 코멘트 | 모든 세트를 동일 카드로 반복 |
| 보완 자료 | 제출 전 무엇을 더 확인해야 하는가 | 필요 자료·이유·최소 증거·없을 때의 문장 조정 | 막연한 “자료를 더 주세요” |
| 제출 전 판단 | 사용자가 최종 결정을 내리는가 | 사실성·자연스러움·면접 재현·공고 적합성 | 자동 제출 승인 문구 |

## Expert Review Roles To Show In The Report

보고서에는 실제 런타임 에이전트가 활성화되었다고 주장하지 않고, 공고 도메인에 맞춘 **전문가 검토 관점**으로 다음 역할을 표시한다. 각 역할은 문장에 점수를 붙이는 대신, 사용자가 면접 전 답변을 준비할 수 있는 질문을 제공한다.

| 검토 관점 | 살펴볼 포인트 | 면접 전 확인 질문 | 결과 표현 |
| --- | --- | --- | --- |
| 서비스 연결 검토 | 기술 역량이 사용자 목표·업무 흐름·결과 확인으로 이어지는가 | “이 역량이 실제 업무의 어느 입력과 결과를 연결하는가?” | 직무 행동 문장 |
| 근거·기여 검토 | 프로젝트 규모, 본인 역할, 선택 이유, 확인 상태가 분리되는가 | “내가 직접 바꾼 것과 저장소에서 관찰한 구조를 구분해 말할 수 있는가?” | 방어 가능한 과거 사실 |
| 품질·검증 검토 | 정상 동작과 업무상 적합성, 오류 범위, 사람 확인 지점이 구분되는가 | “결과가 틀렸을 때 어디까지 적용하고 언제 사람에게 확인을 요청하는가?” | 확인 기준과 한계 |
| 논리적 말하기 검토 | 주장→근거→선택→결과 또는 현재 계획이 자연스럽게 이어지는가 | “왜 그 선택을 했고 다른 선택은 왜 보류했는가?” | 60초 답변 구조 |
| 회사 적합성 검토 | 회사의 산업·서비스 맥락이 개인 경험과 과장 없이 연결되는가 | “이 회사의 어떤 업무 문제에 내 경험을 어떻게 보탤 수 있는가?” | 지원 동기·입사 후 기여 |

이 역할들은 같은 문장을 반복 평가하지 않는다. 서비스 연결 검토는 직무 적합성을, 근거·기여 검토는 과거 사실의 귀속을, 품질·검증 검토는 결과의 책임 범위를, 논리적 말하기 검토는 면접 재현성을, 회사 적합성 검토는 기업 맥락의 자연스러움을 담당한다.

## Evaluation Display Policy

### What the score means

점수는 현재 공식 공고, 문항 요구, 사용자 제공 경험, 확인된 프로젝트 근거를 기준으로 한 **편집 적합도**이다. 90점 이상은 해당 기준에서 보고서의 후보로 포함할 수 있다는 뜻이지, 지원자 역량 인증·합격 확률·제출 승인·프로젝트 운영 성과를 뜻하지 않는다.

### How to show each criterion

각 세트 페이지에는 다음 세로 행을 사용한다.

| 행 | 표시 내용 |
| --- | --- |
| 기준 | 문항 적합성과 차별화, 직무·도메인 연결, 사용자 견해·가치관, 근거·인과·귀속, 프로젝트 설계 추상화, 명료성·방어 가능성 |
| 점수 | 100점 환산 값과 필요 시 축별 값 |
| 의미 | 그 점수가 이번 초안에서 관찰된 강점 또는 제한 |
| 면접 전 확인 | 실제 경험·기여·선택 이유를 확인하는 질문 |
| 남은 주의 | 사용자 확인이 없으면 문장을 낮추거나 삭제해야 하는 범위 |

수치가 없는 정성 판단은 억지로 점수화하지 않는다. 사용자의 진짜 가치관, 개인 기여의 정확한 범위, 독립 평가자 간 일치도, 실제 제출·면접 결과는 확인 상태로 분리한다.

## Public Publication Policy

최종 PDF에 노출하는 것은 지원자가 읽고 활용해야 하는 정보뿐이다.

- 노출: 직무명, 기업 분석의 안전한 요약, 문항별 차이, 5세트 원문, 평가 기준의 의미, 점수, 전문가 검토 질문, 추가 자료 요청, 공식 모집공고 링크.
- 비노출: 내부 JSON 파일명, 작업 버전 비교명, 프롬프트·추론 과정, 에이전트 런타임 상태, 내부 모듈명, 연구 논문의 제목·URL 목록, 보상학습 여부에 대한 해명.
- 유지: 상세 출처·근거 매핑·검증 기록은 내부 knowledge/reference와 산출물 영역에 보존한다.

보고서에서 출처를 표기해야 하는 경우에도 공식 모집공고 링크만 표시한다. 회사 소개·디자인 연구·저장소 근거는 내부 참고자료로 유지하고, 본문에 필요한 경우 출처 이름을 나열하지 않고 확인된 맥락으로 번역한다.

## Knowledge Claims

| Claim ID | Origin | Epistemic kind | Project roles | Source authority | Normativity | Lifecycle/freshness | Overrideability | Statement | Confidence | Source/input refs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `claim:report-hierarchy` | derived | decision-context | report design, readability | primary-external + work-item | advisory | current | owner-only | 정보 계층·간격·표 구조가 반복 카드보다 판단 순서를 더 분명하게 전달하도록 보고서를 구성한다. | high | `source:govuk:layout`, `source:govuk:typography`, `source:local:v5-report` |
| `claim:row-based-evaluation` | derived | procedure | evaluation display | primary-external | advisory | current | owner-only | 평가축은 기준·관찰 내용·점수·면접 확인 질문을 세로 행으로 표시한다. | high | `source:govuk:table`, `source:w3c:wai-tables` |
| `claim:raster-supports-compression` | derived | decision-context | visual asset composition | work-item | advisory | current | owner-only | 도식과 차트는 래스터 이미지로 압축하되 자기소개서 본문은 선택 가능한 텍스트로 유지한다. | medium | `source:local:v5-report` |
| `claim:non-color-meaning` | source-backed | procedure | accessibility, visual review | primary-external | advisory | current | owner-only | 색상만으로 상태를 구분하지 않고 레이블·번호·선·대비를 함께 사용한다. | high | `source:w3c:use-of-color`, `source:w3c:visual-presentation` |
| `claim:source-visibility-boundary` | derived | decision-context | publication | work-item | advisory | current | owner-only | PDF에는 지원자가 활용할 정보와 공식 모집공고만 노출하고 내부 작업 파일명과 추론 과정을 노출하지 않는다. | high | `source:local:v5-report`, `source:official:lotte-posting` |

## Context And Domain Facets

| Facet ID | Dimension | Scheme and value refs | Project scope and combination rule | Valid interval or observed at | Evidence refs | Limitations |
| --- | --- | --- | --- | --- | --- |
| `facet:report-reader` | stakeholder_viewpoint | `scheme:report-consumer-v6`; applicant and reviewer | all pages must support applicant decision and expert discussion | 2026-09-08 | `source:local:v5-report` | does not model a hiring evaluator |
| `facet:a4-pdf` | technical-environment | `scheme:document-output-v6`; A4 PDF with raster assets | applies to the generated report only | 2026-09-08 | `source:local:v5-report`, `source:govuk:layout` | full tagged-PDF conformance is not claimed |

## Semantic Model And Typed Relationships

| Concept ID | Concept type | Abstraction level | Scheme ref | Project role and scope | Claim refs |
| --- | --- | --- | --- | --- | --- |
| `concept:information-hierarchy` | principle | A5 | `scheme:report-design-v6` | determines reading order and emphasis | `claim:report-hierarchy` |
| `concept:comparison-row` | pattern | A3 | `scheme:report-design-v6` | presents criteria and interview checks | `claim:row-based-evaluation` |
| `concept:raster-visual-asset` | artifact | A1 | `scheme:report-design-v6` | compresses a relationship without replacing prose | `claim:raster-supports-compression` |

| Relation ID | Source ref | Relation type | Target ref | Origin | Claim/evidence refs | Context facet refs |
| --- | --- | --- | --- | --- | --- | --- |
| `relation:hierarchy-supports-rows` | `concept:information-hierarchy` | supports | `concept:comparison-row` | deterministic_derived | `claim:report-hierarchy`, `claim:row-based-evaluation` | `facet:report-reader` |
| `relation:hierarchy-uses-raster` | `concept:information-hierarchy` | uses | `concept:raster-visual-asset` | explicit_authored | `claim:raster-supports-compression` | `facet:a4-pdf` |

## Projection Materialization Profiles

| Profile ID | Record kind | Project purpose and consumer | Bound inputs and exclusions | Maximum disclosure | Materialization and persistence boundary | Refresh, deletion, and fallback | Authority effect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `profile:job-application-report-design-v6` | `knowledge-projection/v1` | compose the applicant-facing PDF | selected design claims and official posting; excludes private reasoning and runtime state | D3 | durable knowledge page plus generated report assets | refresh on source or user feedback change; fallback to text-only report | none |
| `profile:report-execution-context-v6` | `execution-context/v1` | provide ordered design rules to the PDF generator | page blueprint, visual tokens, publication policy | D3 | run-scoped generated artifact | rebuild on content or design revision | none |
| `profile:report-graph-projection-v6` | `knowledge-graph-projection/v1` | optional relation view of page purpose and evidence | typed concepts and relations only | D2 | derived, non-canonical artifact | discard when source revision changes | none |

## Sources And Provenance

| Source ID | Authority | Locator | Observed | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:govuk:layout` | primary-external | [GOV.UK Layout](https://design-system.service.gov.uk/styles/layout/) | 2026-09-08 | 열 폭, 2/3 레이아웃, 가독성 | 웹 서비스 레이아웃 지침을 A4 보고서에 제한적으로 적용 |
| `source:govuk:typography` | primary-external | [GOV.UK Type scale](https://design-system.service.gov.uk/styles/type-scale/) | 2026-09-08 | 타입 계층, 행간, 수직 리듬 | 기관 웹사이트의 타입 스케일이며 한국어 PDF 글꼴은 별도 확인 필요 |
| `source:govuk:spacing` | primary-external | [GOV.UK Spacing](https://design-system.service.gov.uk/styles/spacing/) | 2026-09-08 | 간격 척도, 여백 일관성 | 반응형 웹 기준을 인쇄 페이지 간격으로 번역 |
| `source:govuk:table` | primary-external | [GOV.UK Table](https://design-system.service.gov.uk/components/table/) | 2026-09-08 | 표 헤더, 숫자 정렬, 비교 구조 | 자기소개서 평가표의 의미는 이 작업에서 별도 정의 |
| `source:govuk:summary-list` | primary-external | [GOV.UK Summary list](https://design-system.service.gov.uk/components/summary-list/) | 2026-09-08 | 라벨과 값의 행 기반 표현 | 최종 PDF에서는 카드가 아닌 세로형 요약 행으로 번역 |
| `source:w3c:wai-tables` | primary-external | [W3C WAI Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) | 2026-09-08 | 표 헤더·행/열 관계·캡션 | 웹 접근성 지침을 PDF 시각 구조와 HTML 원본에 제한적으로 적용 |
| `source:w3c:use-of-color` | primary-external | [W3C WCAG 2.2 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color) | 2026-09-08 | 색상만으로 의미를 전달하지 않는 원칙 | PDF의 완전한 접근성 적합성 인증을 의미하지 않음 |
| `source:w3c:visual-presentation` | primary-external | [W3C WCAG 2.2 Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) | 2026-09-08 | 줄 폭·정렬·행간·문단 간격 참고 | AAA 수준 참고 지침이며 한국어 인쇄물에 그대로 강제하지 않음 |
| `source:official:lotte-posting` | primary-external | [AI 서비스 엔지니어 채용공고](https://recruit.lotte.co.kr/apply/announcement/detail/21933850?compcd=30007) | 2026-09-08 | 직무·문항·전형 요구 | 공고 변경 시 최신 내용 재확인 필요 |
| `source:local:v5-report` | work-item | v5 PDF 및 구성 산출물 | 2026-09-08 | 기존 내용, 반복 카드와 공개 범위의 개선점 | v5 디자인·콘텐츠의 한계를 그대로 권위화하지 않음 |

## Bias And Coverage Assurance

| Bias ID | Stage | Risk | Detection | Mitigation | Residual limitation |
| --- | --- | --- | --- | --- | --- |
| `bias:score-dominance` | publication | 큰 숫자가 원문·사실 확인보다 먼저 읽힘 | 표지와 세트 페이지의 점수 크기 비교 | 점수는 요약 위치에 두고, 각 행에 의미·확인 질문을 함께 표시 | 독자가 숫자에 영향을 받을 가능성은 남음 |
| `bias:card-equality` | transformation | 모든 내용이 같은 중요도로 보임 | 카드 수·반복 컨테이너 수 점검 | 표·문단·규칙 기반으로 정보 관계를 표시 | 표가 지나치게 조밀해질 수 있음 |
| `bias:visual-overclaim` | transformation | 도식이 실제 운영 결과처럼 읽힘 | 이미지 캡션과 본문 근거 대조 | 도식은 “설계 관점”으로만 명명하고 성과어를 사용하지 않음 | 시각적 단순화로 일부 맥락이 생략됨 |
| `bias:source-opacity` | publication | 출처를 숨겨 신뢰성이 약해지거나 내부 파일명이 흐름을 해침 | 공개 URL·파일명 스캔 | PDF에는 공식 모집공고만, 내부 출처는 별도 저장 | 전문가는 내부 근거를 별도 확인해야 함 |

## Unknowns And Conflicts

- 한국어 PDF에서 사용자가 선호하는 글꼴과 인쇄 환경은 확정되지 않았다.
- 이미지 중심 출력이 텍스트 선택성보다 우선되어서는 안 되므로, 원문을 전면 이미지화하지 않는다.
- 회사의 실제 AI 서비스팀 내부 프로세스·기술 스택·운영 지표는 공고와 공개 회사 자료만으로 확정할 수 없다.
- 사용자의 개인 기여·실제 검증 결과·배포 여부가 추가되면 보고서의 보완 요청과 문장 범위를 갱신해야 한다.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: 보고서 편집 통합자
- Method: 공식 디자인 시스템 지침과 v5 PDF의 반복 구조를 비교하고, 정보 목적·가독성·공개 범위·이미지 대체 가능성을 검토
- Residual uncertainty: 실제 프린터·모바일 PDF 뷰어에서의 글꼴 렌더링, 사용자의 최종 디자인 선호

## Relationships

- `knowledge:operation:progressive-knowledge-acquisition-modeling` → 자료 요구·gap·출처·한계가 있는 점진적 조사 방식으로 연결된다.
- `knowledge:reference:job-application-ai-service-engineer-v6` → 이번 지원서의 회사·직무·사용자 맥락을 적용한다.
- `profile:job-application-report-design-v6` → PDF 생성 시 페이지·시각 자산·공개 범위를 제공한다.

## Retrieval Cues

`카드 대신 표`, `자소서 보고서 디자인`, `A4 PDF 정보 계층`, `래스터 시각 자산`, `점수표 세로 배치`, `W3C 표 접근성`, `AI 서비스 엔지니어 보고서`, `내부 파일명 비노출`.

## Non-Authority Boundary

이 문서는 PDF의 정보 표현과 검토 경험을 설계하기 위한 지식이다. 읽거나 갱신해도 자기소개서 제출, 채용 승인, 프로젝트 운영, 품질 승인, 외부 시스템 변경을 허가하지 않는다.

## Invalidation And Refresh

공고 문항·직무가 변경되거나, 사용자가 카드 기반이 아닌 다른 시각 구조를 선택하거나, PDF 독자가 특정 페이지를 읽기 어렵다고 피드백하면 페이지 구성과 시각 자산을 다시 검토한다. 공식 디자인 시스템의 핵심 지침이 변경되면 출처 관찰일과 적용 규칙을 갱신한다.

## Change History

- `v6 / 2026-09-08`: 카드 반복을 줄이고 표·세로형 평가 행·래스터 시각 자산·전문가 검토 관점·PDF 공개 범위를 정의했다.
