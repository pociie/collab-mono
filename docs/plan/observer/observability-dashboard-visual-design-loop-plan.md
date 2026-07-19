# Observability Dashboard Visual Design Loop Plan

## 목적

`agent-runtime-observer`와 이후 observer 계열 애플리케이션의 디자인을 코드 구현 전에 시각적으로 탐색하고, 사용자 피드백을 통해 점진적으로 확정하기 위한 디자인 반복 루프를 정의한다.

이 계획의 목표는 처음부터 하나의 스타일을 강하게 고정하지 않고, 운영형 observability dashboard가 가질 수 있는 여러 시각 방향을 이미지로 넓게 확인한 뒤, 디자인 시스템, 레이아웃, 컴포넌트, 모션, 접근성, 구현 계약으로 단계별 수렴시키는 것이다.

## 적용 대상

- `apps/web/agent-runtime-observer`
- `apps/web/metrix-observer` 이후 개선 작업
- agent runtime, workflow quality, trace, static quality, coordination을 다루는 운영형 dashboard
- 디자인 시스템부터 앱 UI 구현까지 사용자와 함께 조율해야 하는 frontend app

## 참고 스킬

이 루프는 현재 다음 artifact skill package 기준으로 운용한다.

- `artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md`
  - 디자인 시스템 token, component contract, selector contract, editable model intent를 구현 가능한 형태로 만든다.
- `artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md`
  - 구현 이후 hierarchy, layout rhythm, typography, responsiveness, visual parity evidence를 점검한다.
- `artifacts/agent-loop/design/design-editor/skill/functional-design-editor-ui/SKILL.md`
  - design-editor 기반 preview, source apply readiness, runtime artifact handoff를 점검한다.

이전 personal/design skill 초안 위치는 현재 운영 경로가 아니다.

향후 이 계획을 반복 적용해 충분히 안정화되면 `app-design-iteration-loop` 또는 `visual-app-design-loop` 형태의 스킬로 추출한다.

## 핵심 원칙

- 코드 구현 전에 최소 1회 이상의 이미지 기반 visual direction 탐색을 수행한다.
- 첫 단계에서는 의도적으로 다양한 스타일을 넓게 본다.
- 각 시안은 실제 앱의 운영 화면을 가정해야 하며, 추상적인 marketing hero나 장식용 mockup으로 만들지 않는다.
- 이미지는 취향 평가용이 아니라 의사결정 도구로 사용한다.
- 사용자 피드백은 유지할 것, 제거할 것, 섞을 것, 정보 밀도, 색감, 컴포넌트 선호로 구조화한다.
- 확정된 방향은 design token, layout contract, component contract, interaction contract로 내려보낸다.
- 구현 후에는 실제 브라우저 screenshot으로 다시 검증한다.

## 산출물 저장 위치

이미지와 리뷰 노트는 다음 위치에 둔다.

```text
resources/plan/observer/visual-design-loop/
  00-brief.md
  01-style-directions/
    option-a.png
    option-a.md
    option-b.png
    option-b.md
    option-c.png
    option-c.md
    option-d.png
    option-d.md
    option-e.png
    option-e.md
    option-f.png
    option-f.md
    contact-sheet.png
  02-direction-synthesis/
    selected-direction-summary.md
    second-pass-prompts.md
    synth-e1-runtime-led-refactor-intelligence.png
    synth-e2-evidence-first-refactor-workbench.png
    synthesis-contact-sheet.png
  03-option-e-component-extraction/
    README.md
    option-e-screen-decomposition.md
    option-e-component-tree.md
    option-e-component-registry.md
    option-e-data-contract.md
    option-e-design-token-map.md
    option-e-implementation-sequence.md
    option-e-extraction-loop.md
  02-design-system/
    README.md
    design-system-requirements.md
    token-board.png
    typography-board.md
    typography-board.png
    color-theme-board.md
    color-theme-board.png
    image-prompts.md
    status-tone-board.md
    density-spacing-board.md
    component-foundation-board.md
    style-effects-board.md
    motion-interaction-board.md
    design-system-decisions.md
  03-layout/
    README.md
    option-e-layout-skeleton.html
    option-e-layout-skeleton.png
    option-e-layout-skeleton-notes.md
    option-e-responsive-layout-contract.md
    option-e-responsive-layout-workbench.html
  04-components/
    README.md
    option-e-component-workbench.html
    option-e-component-contracts.md
    option-e-component-reference-method.md
    option-e-component-tuning-log.md
    option-e-repeated-components.md
    option-e-repeated-components-workbench.html
    option-e-state-interaction-contract.md
    option-e-state-interaction-workbench.html
    shared/
      option-e-tokens.css
      option-e-component-shell.css
      option-e-fixtures.js
    components/
      {component-id}/
        {component-id}.html
        {component-id}-implementation.html
        {component-id}-comparison.html
  05-motion/
    interaction-states.md
    motion-notes.md
  06-implementation-handoff/
    implementation-contract.md
    validation-checklist.md
  07-browser-review/
    browser-validation-scope.md
    browser-validation-report.md
    scripts/
      validate-option-e-browser.cjs
    desktop-screenshot.png
    mobile-screenshot.png
    review-findings.md
```

## Phase 0. Design Brief

목적: 이미지를 만들기 전에 앱이 어떤 판단을 돕는지 고정한다.

입력:

- 앱 목적
- 주요 사용자
- 사용자가 내려야 하는 의사결정
- 핵심 데이터와 지표
- 예상 작업 빈도
- desktop/tablet/mobile 우선순위
- 피해야 할 스타일

`agent-runtime-observer` 기본 brief:

- 사용자는 AI 실행 품질, context readiness, confidence, coordination, workflow health, runtime trace, refactor priority를 빠르게 판단해야 한다.
- 화면은 운영형 dashboard로서 calm, dense, task-oriented 해야 한다.
- 장식보다 정보 구조, 상태 명확성, 탐색 효율이 우선이다.
- raw JSON은 기본 화면이 아니라 evidence/detail 영역에 둔다.
- 색상은 status와 action 의미를 위해 사용한다.

산출물:

- `00-brief.md`
- 이미지 생성용 prompt seed
- 디자인 제약 목록

## Phase 1. Wide Visual Direction Exploration

목적: 처음에는 목표 스타일을 좁히지 않고 최대한 다양한 운영형 observability dashboard 방향을 이미지로 비교한다.

생성할 이미지 수:

- 4개 이상을 기본으로 한다.
- 필요하면 6개까지 확장한다.

각 이미지는 다음 조건을 만족해야 한다.

- 실제 앱 첫 화면 또는 주요 workspace 화면처럼 보여야 한다.
- metric card, risk overview, navigation, table, timeline, detail pane 중 최소 4개 이상을 포함한다.
- fake marketing hero, 추상 일러스트, 장식적 그래픽 중심 구성을 피한다.
- desktop dashboard 기준으로 먼저 생성한다.
- 이미지마다 명확히 다른 디자인 의도를 가져야 한다.

### 추천 스타일 방향

#### Option A. Dense Operational Console

의도:

- 반복적으로 사용하는 내부 운영 도구
- 높은 정보 밀도
- 빠른 scanning과 triage

특징:

- compact command bar
- left navigation 또는 top segmented workspace
- dense tables
- 작은 metric cards
- 강한 구분선과 명확한 inline status text
- 낮은 장식성

적합한 경우:

- 운영자가 하루에 여러 번 확인한다.
- 판단 속도와 정보량이 중요하다.

주의:

- 너무 건조하면 priority가 흐려질 수 있으므로 risk overview hierarchy를 강하게 둔다.

#### Option B. Calm Analytical Dashboard

의도:

- 복잡한 실행 품질을 차분히 분석
- metric trend와 원인 분해 중심

특징:

- 넓은 spacing
- 큰 summary metric
- 차분한 surface contrast
- grouped section
- timeline과 detail pane이 보조적으로 배치

적합한 경우:

- 회고, 분석, 품질 개선 회의에 사용한다.

주의:

- 정보 밀도가 낮아지면 operational triage에는 느릴 수 있다.

#### Option C. Command Center Observer

의도:

- live runtime 상태와 blocker를 즉시 파악
- 현재 실행의 critical state를 앞에 둔다.

특징:

- prominent live status strip
- risk cards 우선
- alert queue
- event timeline이 강하게 노출
- dark 또는 high-contrast theme 후보 가능

적합한 경우:

- live execution monitoring
- approval, coordination, guardrail 상태가 중요하다.

주의:

- dark/high-contrast를 선택할 경우 text contrast, 장시간 사용 피로도를 검토한다.

#### Option D. Evidence-Centric Inspector

의도:

- 판단의 근거와 audit trail을 깊게 추적
- trace, evidence, raw detail, source reference가 중요

특징:

- master-detail layout
- event timeline + selected detail
- source/evidence drawer
- code/path typography
- table보다 detail drill-down이 강함

적합한 경우:

- 실행 후 감사, 디버깅, 원인 분석이 중요하다.

주의:

- overview가 약해지지 않도록 summary와 risk aggregation을 유지한다.

#### Option E. Refactor Intelligence Board

의도:

- runtime 품질과 static quality를 함께 보고 리팩토링 우선순위를 정한다.

특징:

- module priority table
- dependency/cycle/hotspot signal
- test ratio와 migration debt 강조
- runtime risk와 module risk correlation

적합한 경우:

- 코드 구조 개선과 agent runtime 품질 개선을 함께 다룬다.

주의:

- agent execution observer가 아니라 code quality dashboard처럼 보이지 않게 runtime status도 유지한다.

#### Option F. Minimal Executive Quality Review

의도:

- 세부 운영보다 품질 리뷰와 의사결정 보고에 적합

특징:

- 큰 health score
- 주요 blocker 요약
- trend 중심
- proposal queue
- 상세 정보는 접힘 또는 drawer

적합한 경우:

- stakeholder review
- release readiness 판단

주의:

- 실제 작업자가 바로 조치하기에는 정보가 부족할 수 있다.

## Phase 1 피드백 양식

각 이미지 시안마다 다음 질문에 답한다.

```text
Option:

유지할 것:
-

제거할 것:
-

다른 옵션과 섞고 싶은 것:
-

정보 밀도:
- 더 높게 / 현재 적절 / 더 낮게

색감:
- 더 차분하게 / 현재 적절 / 더 선명하게

레이아웃:
- navigation:
- overview:
- detail:
- table:
- timeline:

컴포넌트 선호:
- metric card:
- risk card:
- table:
- detail pane:
- timeline:

다음 iteration 지시:
-
```

## Phase 2. Direction Synthesis

목적: 넓게 생성한 시안에서 유지할 요소를 조합해 하나의 디자인 방향으로 수렴한다.

현재 선택:

- `Option E. Refactor Intelligence Board`를 primary direction으로 선택한다.
- 단, 앱의 정체성은 `Agent Runtime Observer`로 유지한다.
- runtime trust, context readiness, confidence, coordination blocker가 먼저 보이고, static quality와 refactor priority는 그 결과를 설명하는 작업 영역으로 배치한다.

작업:

- 선택된 옵션의 장점을 분해한다.
- 서로 충돌하는 요소를 정리한다.
- 정보 밀도, 색상, 레이아웃, 컴포넌트 스타일, tone을 확정한다.
- “최종 스타일 문장”을 작성한다.

예시:

```text
최종 방향:
Dense Operational Console의 정보 밀도와 Command Center Observer의 live risk strip을 결합한다.
색상은 Calm Analytical Dashboard처럼 차분하게 유지하되, danger/warning 상태는 명확하게 드러낸다.
Trace와 evidence는 Evidence-Centric Inspector 방식의 detail pane으로 제공한다.
```

산출물:

- selected direction summary
- keep/remove/mix decision
- second-pass hero screen prompt
- synthesized image 1-2개

## Phase 3. Option E Component Extraction

목적: `option-e.png`를 목표 애플리케이션 화면으로 보고, 화면을 먼저 해부한 뒤 필요한 모든 컴포넌트를 역추출한다.

이 단계는 기존의 component-first workbench 접근을 대체한다. 컴포넌트를 먼저 상상해서 만드는 것이 아니라, Option E 화면에서 보이는 구역, 정보 흐름, 반복 UI, 상태, 데이터 요구사항을 기준으로 component registry를 만든다.

핵심 원칙:

- `option-e.png`가 base screen source of truth다.
- Synth E1은 runtime trust hierarchy를 강화하는 참고 자료다.
- Synth E2는 selected module detail, evidence, raw trace, approval/recommendation workbench를 강화하는 참고 자료다.
- Workbench나 컴포넌트 시안은 registry가 만들어진 뒤 생성한다.
- 모든 vibe-coding 조정은 component id, source region, data/state contract, design token과 연결되어야 한다.

작업:

1. 화면 구역을 해부한다.
   - app shell
   - top control bar
   - page header
   - runtime risk overview
   - module priority
   - runtime/static correlation
   - architecture signals
   - selected module detail
   - evidence timeline
   - refactor recommendations
   - system status strip

2. 컴포넌트 트리를 추출한다.
   - page
   - layout
   - section
   - component
   - primitive

3. component registry를 작성한다.
   - `componentId`
   - `displayName`
   - `screenRegion`
   - `level`
   - `purpose`
   - `parentComponent`
   - `childComponents`
   - `dataRequirements`
   - `stateRequirements`
   - `designTokens`
   - `interactionRequirements`
   - `responsiveBehavior`
   - `sourceInOptionE`
   - `implementationPriority`
   - `tuningHandles`

4. 데이터 계약을 작성한다.
   - runtime risk overview
   - module priority rows
   - runtime/static correlation
   - architecture signals
   - selected module detail
   - evidence timeline events
   - recommendations
   - system status

5. 디자인 토큰 매핑을 작성한다.
   - Typography: `Technical Inspector`
   - Color Theme: `High Clarity`
   - Density: `Evidence Expanded`
   - Style Effects: `Evidence Inset`
   - Status Tone: `Row Treatment`
   - Badge policy: decorative status badge/pill 회피

산출물:

- `03-option-e-component-extraction/README.md`
- `03-option-e-component-extraction/option-e-screen-decomposition.md`
- `03-option-e-component-extraction/option-e-component-tree.md`
- `03-option-e-component-extraction/option-e-component-registry.md`
- `03-option-e-component-extraction/option-e-data-contract.md`
- `03-option-e-component-extraction/option-e-design-token-map.md`
- `03-option-e-component-extraction/option-e-implementation-sequence.md`
- `03-option-e-component-extraction/option-e-extraction-loop.md`

완료 기준:

- `option-e.png`의 모든 visible region이 screen decomposition에 포함된다.
- 모든 section/component가 component tree에 포함된다.
- high-priority component가 registry에 등록된다.
- 각 high-priority component가 data/state/token/tuning handle을 가진다.
- 이후 workbench는 registry에서 파생된다.

## Phase 4. Design System Visual Board

목적: 확정된 방향을 구현 가능한 디자인 시스템으로 변환한다.

현재 작업 단계:

- `resources/plan/observer/visual-design-loop/02-design-system/`을 active design-system exploration 단계로 사용한다.
- 이 단계에서는 추가 full application screen 시안을 생성하지 않는다.
- `token-board.png`를 기준 산출물로 삼고, 이후 typography, color theme, status tone, density/spacing, component foundation을 항목별 이미지 보드로 검토한다.
- component foundation은 Phase 3의 `option-e-component-registry.md`를 기준으로 갱신한다. registry에 없는 컴포넌트를 workbench에 임의로 추가하지 않는다.
- 이미지 보드는 시각 비교용이며, 실제 구현 계약은 markdown 문서와 decision log에 기록한다.
- `02-design-system/artifact-format-guide.md`에 따라 모든 파일 포맷을 생성하지 않는다. 각 범주의 판단 질문에 맞는 최소 포맷만 선택한다.
- `status tone`처럼 의미 구분과 구현 계약이 중요한 범주는 단일 이미지보다 source HTML, static review snapshot, markdown contract를 조합해 검토한다.
- PDF는 확대 검토용이라는 이유만으로 생성하지 않는다. 고정 페이지 구성, 주석 워크플로, 배포 문서, page-break 판단이 필요한 경우에만 선택한다.
- 스타일 및 애니메이션 효과처럼 동적 상태가 판단 대상인 경우에는 HTML, GIF, WebM처럼 상태 변화나 시간성을 표현할 수 있는 포맷을 우선한다.
- HTML에서 PNG를 렌더링하는 방식은 반복 가능한 source artifact를 유지하면서 스냅샷 생성 비용이 낮을 때 사용한다. 그렇지 않거나 자유로운 시각 표현이 판단 대상이면 이미지 생성 도구를 사용한다.

이미지 산출물:

- token board
- typography board
- color theme board
- status tone board
- density and spacing board
- component foundation board
- style effects board
- motion interaction board
- component state board

Status tone decision artifacts:

- `02-design-system/status-tone/status-tone-options.html`
- `02-design-system/status-tone/status-tone-options.png`
- `02-design-system/status-tone/status-tone-matrix.html`
- `02-design-system/status-tone/status-tone-matrix.png`
- `02-design-system/status-tone/status-tone-contract.md`

Component foundation decision artifacts:

- `02-design-system/component-foundation/component-foundation-overview.html`
- `02-design-system/component-foundation/component-foundation-overview.png`
- `02-design-system/component-foundation/component-state-matrix.html`
- `02-design-system/component-foundation/component-state-matrix.png`
- `02-design-system/component-foundation/component-workbench.html`
- `02-design-system/component-foundation/component-workbench.png`
- `02-design-system/component-foundation/component-foundation-contract.md`
- `02-design-system/component-foundation/component-inventory.md`
- `02-design-system/component-foundation/component-samples.md`
- `02-design-system/component-foundation/screen-to-component-map.md`
- `02-design-system/component-foundation/component-tuning-log.md`

Component foundation caveat:

- 기존 `component-foundation/component-workbench.html`은 foundation reference로 유지한다.
- 실제 앱 구현 기준 workbench는 Phase 3 registry를 기준으로 다시 생성하거나 갱신한다.
- slot-only 컴포넌트 나열은 충분하지 않다. Option E 화면에서 추출된 high-priority component는 실제 데이터, 상태, action, tuning handle을 포함해야 한다.

포함해야 할 토큰:

- background
- surface
- surface-muted
- surface-raised
- surface-inset
- text
- muted
- border
- accent
- success
- warning
- danger
- info

포함해야 할 타입 역할:

- page title
- workspace title
- section title
- metric value
- body
- label
- helper
- code/path

포함해야 할 상태:

- default
- hover
- focus
- selected
- disabled
- loading
- empty
- error
- stale
- disconnected

피드백 초점:

- 타이포그래피가 보고서/품질 리뷰 느낌을 충분히 제공하는가?
- 색상 의미가 명확한가?
- 색상 조합이 서로 잘 어우러지고 장시간 사용에 피로하지 않은가?
- 장시간 보는 운영 도구로 피로하지 않은가?
- status가 색상만으로 전달되지 않는가?
- 데이터 밀도와 여백이 균형을 이루는가?

## Phase 5. Component Workbench And Visual Contracts

목적: Phase 3에서 추출한 component registry를 기준으로 실제 컴포넌트 시안과 조정 가능한 workbench를 만든다.

이 단계는 기존 `Phase 5. Component Visual Contracts`를 대체한다. 컴포넌트 후보를 일반적으로 나열하지 않고, `option-e-component-registry.md`의 component id를 기준으로 시안을 만든다.

필수 작업:

1. registry에서 high-priority component를 선택한다.
2. 각 컴포넌트의 sample data를 `option-e-data-contract.md`에서 가져온다.
3. 각 컴포넌트의 token role을 `option-e-design-token-map.md`에서 가져온다.
4. 먼저 `option-e.png`를 CSS background-position으로 참조하는 source-backed reference HTML을 만든다.
5. reference가 확정된 컴포넌트부터 editable implementation HTML을 만든다.
6. reference와 implementation을 나란히 비교하는 comparison HTML을 만든다.
7. vibe-coding 조정이 발생하면 registry, token map, tuning log를 갱신한다.

필수 컴포넌트:

- `RuntimeRiskOverview`
- `ModulePriorityPanel`
- `ModulePriorityTable`
- `ModulePriorityRow`
- `RuntimeStaticCorrelationPanel`
- `ArchitectureSignalsPanel`
- `SelectedModuleDetailPanel`
- `EvidenceTimelinePanel`
- `EvidenceEventRow`
- `RefactorRecommendationsPanel`
- `RecommendationCard`
- `SystemStatusStrip`

각 컴포넌트 계약:

```text
componentId:
source region:
purpose:
primary data:
variants:
states:
design tokens:
interaction:
responsive behavior:
tuning handles:
do not:
```

산출물:

- `visual-design-loop/04-components/option-e-component-workbench.html`
  - source-backed component index.
- `visual-design-loop/04-components/components/{component-id}/{component-id}.html`
  - individual source-backed component HTML view.
- `visual-design-loop/04-components/components/{component-id}/{component-id}-implementation.html`
  - editable DOM/CSS implementation.
- `visual-design-loop/04-components/components/{component-id}/{component-id}-comparison.html`
  - side-by-side reference and implementation review.
- `visual-design-loop/04-components/option-e-component-contracts.md`
  - implementation-facing component contracts.
- `visual-design-loop/04-components/option-e-component-tuning-log.md`
  - vibe-coding adjustment history.
- `visual-design-loop/04-components/option-e-component-reference-method.md`
  - rule for preserving `option-e.png` while managing components as HTML.
- `visual-design-loop/04-components/shared/`
  - shared token CSS, component shell CSS, and fixture data for editable component implementations.
- `visual-design-loop/04-components/scripts/render-option-e-component-workbench.cjs`
  - deterministic generator for root and per-component HTML.

포맷 선택 기준:

- component 내부 구조와 상태 표현은 HTML에서 관리한다.
- per-component folder 안에는 PNG를 기본 생성하지 않는다.
- 원본과 같은 모습을 보존해야 하는 경우, 별도 crop PNG가 아니라 HTML에서 `option-e.png`를 CSS background-position으로 참조한다.
- editable implementation은 reference HTML을 대체하지 않고 별도 파일로 둔다.
- comparison HTML은 사용자가 원본과 구현본을 조율하는 기본 작업면이다.
- PDF는 fixed-page 문서 검토가 아니므로 기본 생성하지 않는다.

## Phase 6. Layout Recomposition Visual Iteration

목적: 화면 구조를 desktop, tablet, mobile 기준으로 확정한다.

이 단계는 Phase 3의 component registry와 Phase 5의 component workbench를 바탕으로 전체 Option E 화면을 재조합한다.

현재 우선순위:

- `option-e.png`에서 추출한 registry를 다시 하나의 화면으로 조립한다.
- 먼저 desktop 구조를 HTML로 작성하고 PNG snapshot으로 확인한다.
- tablet/mobile은 desktop 구조가 승인된 뒤 같은 registry를 기준으로 별도 재조합한다.

현재 산출물:

- `visual-design-loop/03-layout/option-e-layout-skeleton.html`
  - Option E desktop layout recomposition source.
- `visual-design-loop/03-layout/option-e-layout-skeleton.png`
  - desktop layout 판단용 static snapshot.
- `visual-design-loop/03-layout/option-e-layout-skeleton-notes.md`
  - region purpose, proportion, validation criteria.
- `visual-design-loop/03-layout/scripts/render-option-e-layout-skeleton.cjs`
  - HTML/PNG deterministic renderer.

포맷 선택 기준:

- layout 구조 판단은 HTML과 PNG만 생성한다.
- HTML은 실제 브라우저 레이아웃, grid, overflow, long text behavior를 확인하기 위해 사용한다.
- PNG는 현재 상태를 빠르게 비교하고 피드백하기 위해 사용한다.
- PDF는 fixed-page review 목적이 아니므로 기본 생성하지 않는다.

desktop layout 검토:

- global command bar가 현재 상태를 5초 안에 알려주는가?
- risk overview가 먼저 보이는가?
- workspace navigation이 반복 사용에 편한가?
- table과 detail pane이 동시에 비교 가능한가?
- timeline과 raw detail이 너무 앞에 나오지 않는가?

tablet layout 검토:

- secondary panel이 자연스럽게 아래로 내려가는가?
- filter와 table의 관계가 유지되는가?
- detail pane이 과도하게 긴 페이지를 만들지 않는가?

mobile layout 검토:

- status, filter, primary rows, detail 순서가 맞는가?
- table은 내부 scroll 또는 card list로 전환되는가?
- 버튼 텍스트와 긴 id/path가 잘리지 않는가?
- document-level horizontal overflow가 없는가?

## Phase 7. Motion and Interaction Style

목적: 애니메이션과 상호작용을 장식이 아니라 상태 이해 보조로 정의한다.

허용할 motion:

- live update pulse
- selected row/detail transition
- drawer open/close
- filter result count update
- stale/disconnected state emphasis
- risk severity change highlight

금지할 motion:

- 의미 없는 background animation
- 장시간 반복되는 attention animation
- 데이터 읽기를 방해하는 motion
- reduced-motion 환경에서 대체가 없는 transition

산출물:

- interaction state note
- before/after state mockup
- reduced motion fallback rule

## Phase 8. Implementation Handoff

목적: 시각적으로 확정된 내용을 코드로 옮길 수 있게 계약화한다.

포함:

- CSS token 목록
- component list
- view model mapping
- route/workspace 구조
- responsive breakpoint rules
- state vocabulary
- accessibility checklist
- validation commands

구현 전 체크:

- 디자인 방향 이미지가 선택되었는가?
- token board가 확정되었는가?
- layout 이미지가 desktop/tablet/mobile로 확인되었는가?
- component contract가 작성되었는가?
- raw JSON, detail, evidence 위치가 합의되었는가?

## Phase 9. Browser Screenshot Review

목적: 구현 후 생성 이미지가 아니라 실제 앱 화면으로 품질을 확인한다.

필수 검증:

- typecheck
- build
- desktop screenshot
- mobile screenshot
- no document-level horizontal overflow
- keyboard focus visible
- status text not color-only
- empty/loading/error/stale/disconnected states
- long id/path/code wrapping

review dimensions:

- purpose clarity
- information hierarchy
- layout rhythm
- typography
- color discipline
- component consistency
- interaction state coverage
- accessibility
- responsiveness
- implementation fit

현재 `agent-runtime-observer` 검증 상태:

- `apps/web/agent-runtime-observer` React implementation exists.
- `validate-option-e-browser.cjs` validates static design-loop artifacts.
- `validate-agent-runtime-observer-app.cjs` validates imported fixture behavior, Option E section coverage, responsive order, keyboard focus, fake `/chat` live events, disconnect, and reconnect.
- `validate-agent-runtime-observer-real-gateway.cjs` validates the real `apps/components/chat-gateway` boot path, `/chat` namespace, `connected`, `request_run_status`, `run_status_snapshot` shape, observer connected telemetry state, and `send_chat_prompt` populated run generation through deterministic `CHAT_GATEWAY_TEST_RUNTIME`.
- The observer accepts populated `RunStatusSnapshot` run arrays and direct orchestrator/sub-agent run update events as evidence timeline state.
- The observer imports the production-scale static quality report at `apps/web/metrix-observer/public/metrics/refactor-coupling-report.json` and normalizes `root`, `packageName`, `score`, `hotspotCount`, `circularDependencyCount`, `generatedSourceFileCount`, and `testFileCount/fileCount` into the module priority model.
- The app validation script now imports production static quality data and populated runtime snapshot data in the same JSON session. It verifies that `20` production report modules plus `1` runtime snapshot module render together, runtime evidence remains visible, and mobile card mode has no document-level horizontal overflow.
- The real-gateway validation script now imports a gateway-generated populated `RunStatusSnapshot` and production static quality report together into the observer. It verifies production module rows, generated runtime evidence, trace storage status, mobile cards, and no document-level horizontal overflow.
- Module priority table and runtime/static correlation chart now expose semantic captions, descriptions, scoped headers, selected state, and metric-rich accessible labels in the app validation script.
- Mobile module priority uses cards with selected-state labels and core risk metrics, while desktop/tablet preserve the dense table. The production static report now validates that all imported modules render as mobile cards without document-level horizontal overflow.

남은 검증:

- optional credentialed provider run where `apps/components/chat-gateway` uses a real external model provider instead of deterministic `CHAT_GATEWAY_TEST_RUNTIME`;
- manual assistive-technology pass for table/chart reading order;
- manual visual review of production-scale mobile card density with representative production data.

## 이미지 생성 프롬프트 기본 구조

이미지를 생성할 때 다음 구조를 사용한다.

```text
Create a realistic product UI mockup for an operational observability dashboard named Agent Runtime Observer.
It monitors AI agent execution quality, context readiness, confidence, workflow health, coordination blockers, runtime trace, and refactor priority.

Style direction:
[Option name and intent]

Screen requirements:
- global command bar with live/stale status, confidence, context health, unresolved coordination
- risk overview cards
- workspace navigation
- metric cards
- dense data table
- event timeline
- selected detail/evidence pane
- inline status text and state indicators with readable labels

Design constraints:
- operational dashboard, not marketing landing page
- calm, professional, task-oriented
- no decorative hero illustration
- readable Korean/English mixed labels
- desktop app screenshot
- clear hierarchy and realistic spacing
```

각 option별로 `Style direction`과 강조 컴포넌트를 바꿔 생성한다.

## 의사결정 게이트

다음 조건이 만족되기 전에는 구현으로 바로 넘어가지 않는다.

- 최소 4개 이상의 wide visual direction 이미지가 생성되었다.
- 사용자 피드백이 option별로 기록되었다.
- 하나의 synthesized direction이 선택되었다.
- design system board가 생성되었다.
- desktop/tablet/mobile layout 시안이 확인되었다.
- 핵심 component contract가 작성되었다.

예외:

- 긴급 수정 또는 이미 확정된 디자인 시스템 안의 작은 UI 변경은 이 루프를 축약할 수 있다.

## 스킬 추출 후보

이 계획을 2회 이상 실제 디자인 작업에 적용하고 다음 조건을 만족하면 스킬로 추출한다.

- 반복적으로 같은 디자인 단계가 사용된다.
- 이미지 시안 생성과 피드백 수집 형식이 안정적이다.
- 구현 전 handoff 품질이 좋아진다.
- 구현 후 browser review에서 layout/overflow/state 누락이 줄어든다.

후보 스킬:

- `app-design-iteration-loop`
- `visual-app-design-loop`
- `frontend-product-design-loop`

스킬에 포함할 가능성이 높은 reference:

- visual brief template
- image prompt template
- component contract template
- browser review checklist
