# Metrix Observer UI Redesign Plan

## 목적

`apps/web/metrix-observer`를 현재의 기능 추가 중심 화면에서 운영형 관측 도구로 재설계한다. 목표는 사용자가 시스템 상태, 컨텍스트 증거 부족, 협업/승인 대기, 리팩토링 품질, 런타임 trace를 빠르게 읽고 다음 행동을 결정할 수 있는 command center를 만드는 것이다.

이 계획은 현재 `artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md`와 `artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md`를 디자인 기준으로 사용한다. 작업 중 반복되는 판단이나 검증 절차가 발견되면 `artifacts/loop-architecture/skill/skill-extraction/SKILL.md`와 `artifacts/loop-architecture/skill/loop-skill-improvement/SKILL.md`에 따라 artifact skill package로 추출하거나 기존 스킬을 개선한다.

## 품질 목표

### 사용성 목표

- 첫 화면에서 전체 상태, 가장 위험한 신호, 마지막 갱신 시점을 5초 안에 파악할 수 있다.
- 같은 문제를 관측하는 정보는 하나의 조사 흐름에 응집한다.
- 사용자는 summary에서 시작해 table/list/detail/action으로 자연스럽게 drill-down한다.
- context evidence, coordination, refactor metric, runtime trace가 서로 분리되어도 관련 원인과 결과를 추적할 수 있다.
- raw JSON은 기본 화면의 중심이 아니라 필요할 때 열람하는 보조 증거가 된다.
- 필터, 검색, 정렬, refresh, source preview, evidence attach 같은 반복 작업이 빠르게 수행된다.

### 시각 품질 목표

- 마케팅 hero처럼 보이는 구성을 줄이고, 실제 운영 UI의 밀도와 안정감을 우선한다.
- 현재 보라색 계열 중심 팔레트를 줄이고 neutral surface와 명확한 status color 체계를 만든다.
- radius, spacing, border, typography, badge, button, table row, panel 상태를 semantic token으로 통일한다.
- 색만으로 상태를 전달하지 않고 label, icon, ordering, text를 함께 사용한다.
- desktop, tablet, mobile에서 텍스트 겹침과 control overflow가 없어야 한다.

### 구조 목표

- 단일 `main.tsx`와 단일 `styles.css`에 집중된 UI를 design system, layout, domain section, primitive component로 분리한다.
- 데이터 원본 타입과 화면 projection을 분리해 UI 컴포넌트가 raw report 구조에 과도하게 묶이지 않게 한다.
- 대규모 시각 개편을 허용하되, 같은 문제를 관측하는 정보는 같은 feature surface 안에 유지한다.

## 현재 상태 요약

현재 `apps/web/metrix-observer`는 다음 특성을 가진다.

- `src/main.tsx`가 데이터 타입, socket 연결, fetch, view model 계산, 모든 section 렌더링을 함께 소유한다.
- `src/styles.css`가 design token, shell, panel, table, source preview, responsive style을 모두 포함한다.
- 주요 화면 영역은 `Global Status`, `Context Evidence`, `Coordination & Approval`, `Refactor Quality`, `Runtime Trace`, `Validation`, `Runtime Inspection`, `Prompt Events`다.
- source preview와 manual evidence attach 기능은 관측 도구의 핵심 기능으로 유지해야 한다.
- 현재 visual system은 강한 dark purple, 큰 topbar, 많은 panel/card, 여러 badge style에 기대고 있다.

개편 시 제거하거나 완화할 문제:

- global summary, 목적 navigation, section panel이 중복되어 scanning rhythm이 흐려진다.
- status와 priority 표현이 badge 중심으로 반복되지만 의미 체계가 충분히 분리되어 있지 않다.
- refactor metrics table, hotspots, fitness, guidance가 같은 문제를 다루지만 investigation flow가 약하다.
- context requirement, candidate, resolution, coordination response의 원인-결과 연결이 한눈에 보이지 않는다.
- runtime inspection과 prompt events가 raw evidence로 남아 있어 primary task와의 관계가 약하다.

## 목표 정보 구조

정보 구조는 raw data source가 아니라 사용자의 판단 흐름을 기준으로 잡는다.

```text
App Shell
  Global Command Bar
    health, freshness, live/stale state, refresh, run prompt, source search

  Risk Overview
    highest risk signals, missing context, blocking hotspots, pending approvals

  Investigation Workspaces
    Context Evidence
      requirements -> candidates -> resolution -> coordination continuation

    Refactor Quality
      module score -> boundary violations -> hotspots -> fitness command

    Runtime Trace
      route contract -> selected agents -> events -> final content/error

    Validation
      offline checks -> coverage gaps -> next verification actions

  Detail Surface
    selected requirement/module/hotspot/event/source preview
```

같은 문제를 관측하는 정보는 다음처럼 응집한다.

| Surface          | 응집할 정보                                                               | 분리 가능한 정보                          |
| ---------------- | ------------------------------------------------------------------------- | ----------------------------------------- |
| Context Evidence | requirement, candidate, resolution, manual evidence, stale negotiation    | raw source preview는 detail pane으로 분리 |
| Refactor Quality | module metrics, hotspots, fitness, guidance, layer/fitness filters        | large report metadata는 collapsed details |
| Runtime Trace    | prompt input, route contract, events, selected agents, final result       | raw inspection JSON은 evidence drawer     |
| Validation       | offline checks, missing fixtures, report freshness, verification commands | unrelated runtime status                  |

## 목표 파일 구조

첫 구현은 과도한 폴더 분리를 피하되, `main.tsx`가 모든 책임을 계속 갖지 않도록 나눈다.

```text
apps/web/metrix-observer/src/
  main.tsx
  app/
    MetrixObserverApp.tsx
    useRuntimeSocket.ts
    useObserverReports.ts
    observer-view-model.ts
  design/
    tokens.css
    base.css
    layout.css
    components.css
  components/
    primitives/
      Badge.tsx
      Button.tsx
      MetricTile.tsx
      Panel.tsx
      Toolbar.tsx
      DataTable.tsx
      EmptyState.tsx
    layout/
      AppShell.tsx
      CommandBar.tsx
      DetailPane.tsx
    context-evidence/
      ContextEvidenceWorkspace.tsx
      EvidenceRequirementTable.tsx
      EvidenceSourcePreview.tsx
    refactor-quality/
      RefactorQualityWorkspace.tsx
      ModuleMetricTable.tsx
      HotspotList.tsx
      FitnessList.tsx
    runtime-trace/
      RuntimeTraceWorkspace.tsx
      PromptRunner.tsx
      RouteContractSummary.tsx
    validation/
      ValidationWorkspace.tsx
```

규칙:

- section별 파일은 “문제 표면”을 기준으로 나눈다.
- primitive component는 도메인 데이터를 모른다.
- view model은 report DTO를 화면 상태로 변환한다.
- CSS는 token, base, layout, component layer로 분리한다.
- 단순한 컴포넌트는 한 파일에 유지하고, 실제 중복이나 상태 복잡도가 생길 때 분리한다.

## 작업 순서

### 1. 디자인 시스템 설계

목표: 먼저 token과 primitive 규칙을 안정화한다.

작업:

- 현재 `:root` 색상, radius, shadow, spacing, typography 변수를 inventory한다.
- Option E를 기준으로 component/information audit을 먼저 작성하거나 갱신한다.
  - design-token drift: 색상, typography, spacing, border, shadow, focus, status intensity
  - component-contract drift: 카드, table, timeline, chart, status strip, command bar의 anatomy와 state
  - information-model drift: metric 의미, table count, architecture signal, evidence event kind, action copy
  - capture-state drift: live/local/imported/disconnected, selected row, hover tooltip, focus, drawer 상태
- semantic token을 재정의한다.
  - color: background, surface, surface-raised, text, muted, border, accent, success, warning, danger, info
  - spacing: 4, 8, 12, 16, 24, 32
  - radius: 4, 6, 8
  - typography: page title, section title, metric value, body, label, helper, code
- status vocabulary를 통합한다.
  - runtime: connected, connecting, disconnected, error, stale
  - metric: pass, warn, fail, not_configured
  - evidence: satisfied, partial, missing, blocked
  - priority: now, next, watch
- `tokens.css`, `base.css`, `components.css`로 CSS 책임을 나눈다.
- button, badge, metric tile, panel, toolbar, table, empty state의 기본 style을 정한다.

완료 기준:

- 기존 보라색 중심 팔레트가 neutral operational palette로 대체된다.
- status color가 component마다 다르게 정의되지 않는다.
- 버튼과 badge의 radius, padding, font weight가 일관된다.
- token/component 수정 전에 정보 모델 차이와 캡처 상태 차이가 분리되어 있다.
- visible metric, table row/count, architecture signal, evidence event, status strip label 차이가 matched/equivalent/accepted/data-blocked/deferred/routed 중 하나로 분류되어 있다.

### 2. 레이아웃 배치

목표: 사용자가 summary에서 investigation으로 자연스럽게 이동하게 한다.

작업:

- 현재 `sideNav`, `topbar`, `summaryRail`, `purposeNav` 중복을 정리한다.
- topbar를 과장된 hero가 아니라 compact command bar로 바꾼다.
- main layout을 다음 구조로 재배치한다.

```text
Command Bar
Risk Overview
Workspace Tabs or Section Switcher
Main Investigation Grid
Detail Pane
```

- desktop에서는 `main content + right detail pane` 구조를 우선한다.
- tablet/mobile에서는 detail pane을 drawer 또는 section 하단으로 전환한다.
- source preview는 항상 현재 선택과 연결되는 detail surface로 배치한다.
- summary metric은 화면 상단에서 4-6개 이내로 제한하고, 나머지는 section 내부로 이동한다.

완료 기준:

- first viewport에서 overall state, top risk, refresh/run action이 보인다.
- 같은 문제의 summary와 detail이 화면상 가까이 있다.
- nested card 구조가 줄고, panel 안의 panel이 필요한 경우만 남는다.

### 3. UI 요소 작성

목표: primitive component부터 section workspace까지 아래에서 위로 조립한다.

작성 순서:

1. `Badge`, `Button`, `MetricTile`, `Panel`, `Toolbar`, `DataTable`, `EmptyState`
2. `CommandBar`, `RiskOverview`, `DetailPane`
3. `ContextEvidenceWorkspace`
4. `RefactorQualityWorkspace`
5. `RuntimeTraceWorkspace`
6. `ValidationWorkspace`
7. responsive and state polish

컴포넌트 규칙:

- `Button`은 variant와 status를 제한한다.
- `Badge`는 status vocabulary만 받는다.
- `MetricTile`은 label, value, delta, status, helper를 받는다.
- `DataTable`은 sticky header, compact rows, empty state, selected row를 지원한다.
- `DetailPane`은 selected entity type을 받아 source preview, JSON, trace, guidance를 보여준다.
- raw JSON은 `Details` 또는 collapsed panel에 둔다.

### 4. Context Evidence 재구성

목표: missing context가 왜 발생했고 어떤 보완 경로가 있는지 한 흐름에서 보이게 한다.

작업:

- requirement table을 중심으로 status, requiredBy, reason, candidate count, next action을 보여준다.
- requirement 선택 시 right detail에 candidate, resolution, selected source, unresolved reason을 표시한다.
- manual evidence attach는 table 상단 toolbar 또는 detail action으로 이동한다.
- stale coordination은 context requirement와 연결해서 표시한다.
- source preview는 path 클릭의 결과로 detail pane에 열린다.

완료 기준:

- `missing`, `partial`, `blocked` 상태가 색과 텍스트로 구분된다.
- 사용자는 어떤 evidence를 추가해야 하는지 section 안에서 판단할 수 있다.

### 5. Refactor Quality 재구성

목표: module score, boundary risk, hotspot, fitness result를 리팩토링 action queue로 연결한다.

작업:

- refactor summary를 fail/warn/pass/not_configured 기준으로 압축한다.
- module table을 primary surface로 두고 layer, score, fan-in/out, violation, fitness를 정렬 가능하게 한다.
- module 선택 시 detail pane에 hotspots, cycles, forbidden dependency, fitness command를 모은다.
- guidance queue는 selected module이 없을 때 global next action으로 보여준다.
- fitness와 hotspot list는 table 아래 보조 목록이 아니라 selected module detail 또는 risk overview와 연결한다.

완료 기준:

- 사용자는 “어떤 module을 먼저 봐야 하는가”를 바로 알 수 있다.
- hotspot과 fitness가 module row와 연결되어 보인다.

### 6. Runtime Trace와 Validation 재구성

목표: prompt 실행 결과와 route decision이 context/refactor 관측과 연결되게 한다.

작업:

- prompt runner를 command bar 또는 runtime workspace 상단으로 이동한다.
- route contract summary에 route kind, topology, confidence, selected agents, required context를 보여준다.
- event timeline은 timestamp/order, event kind, status, linked evidence를 표시한다.
- validation workspace는 offline report freshness, failed checks, fixture gaps, recommended command를 중심으로 재배치한다.

완료 기준:

- prompt failure가 context evidence 부족인지, runtime 연결 문제인지, validation gap인지 구분된다.
- validation은 단순 check list가 아니라 다음 검증 행동을 제안한다.

## 스킬 추출 및 개선 운영

이 UI 개편 중 다음 조건이 3개 이상 충족되면 personal skill 후보로 기록한다.

- 같은 디자인 판단이 여러 컴포넌트에서 반복된다.
- 실패하면 UI 품질 회귀 비용이 크다.
- 검증 체크리스트로 압축할 수 있다.
- `metrix-observer` 밖의 다른 dashboard에도 전이 가능하다.
- tool, screenshot, responsive 검증처럼 절차가 필요하다.
- 기존 `dashboard-ui-design-guidelines`에 넣기엔 너무 구체적인 하위 패턴이다.

운영 루프:

```text
Observe -> Extract -> Draft -> Apply -> Evaluate -> Revise -> Promote
```

작업 중 가능한 스킬 후보:

| 후보                                      | 추출 조건                                                                  | 위치                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------- |
| `operational-dashboard-visual-validation` | screenshot, responsive, text overflow, status consistency 검증이 반복될 때 | `artifacts/agent-loop/design/visual-parity-remediation/` |
| `data-heavy-react-view-model-design`      | report DTO를 UI projection으로 바꾸는 규칙이 반복될 때                     | `artifacts/agent-loop/design/frontend-design-source/`    |
| `observer-detail-pane-pattern`            | selected entity와 source preview/detail 연결 패턴이 반복될 때              | `artifacts/agent-loop/design/design-editor/`             |

기존 스킬 개선 기준:

- `dashboard-ui-design-guidelines`가 너무 일반적이라 실제 작업에서 빠진 규칙이 발견되면 해당 규칙을 짧게 추가한다.
- 실패 사례나 migration 기록은 스킬 본문이 아니라 이 계획 문서 또는 별도 plan에 둔다.
- 스킬을 새로 만들면 최소 구성은 metadata, when to use, core rules, workflow, validation, avoid다.
- 스킬 생성 또는 개선 후 실제 작업에 한 번 적용하고, 결과를 plan 또는 registry에 남긴다.

## 검증 계획

### 정적 검증

```bash
npm --prefix apps/web/metrix-observer run typecheck
npm --prefix apps/web/metrix-observer run build
```

root workspace에 `@collab/app-metrix-observer`가 포함되면 이후에는 turbo filter 검증도 추가한다.

```bash
npm run build -- --filter=@collab/app-metrix-observer
```

### 수동 UI 검증

개발 서버:

```bash
npm --prefix apps/web/metrix-observer run dev
```

확인 viewport:

- desktop: 1440 x 1000
- tablet: 900 x 1100
- mobile: 390 x 844

체크 항목:

- first viewport에서 global state, top risk, primary action이 보이는가
- text/button/table cell overflow가 없는가
- loading, error, empty, stale, disconnected state가 구분되는가
- status color와 label이 같은 의미로 반복되는가
- filter 변경과 row 선택이 layout shift를 만들지 않는가
- source preview가 선택한 evidence/module/event와 연결되는가
- raw JSON이 기본 화면을 압도하지 않는가

### 작업 완료 기준

- 디자인 token과 primitive component가 분리되어 있다.
- 주요 surface가 context evidence, refactor quality, runtime trace, validation으로 재구성되어 있다.
- table/list/detail/action 흐름이 각 surface에 존재한다.
- 기존 source preview와 manual evidence 기능이 사라지지 않는다.
- typecheck와 build가 통과한다.
- desktop/tablet/mobile screenshot 검토에서 겹침, clipping, 과도한 layout shift가 없다.

## 작업 단계별 산출물

1. Design system pass
   - `design/*.css`
   - primitive component set
   - status vocabulary 정리

2. Layout pass
   - compact command bar
   - risk overview
   - investigation workspace layout
   - responsive detail pane

3. Context evidence pass
   - requirement 중심 table
   - candidate/resolution detail
   - source preview 연결

4. Refactor quality pass
   - module table
   - selected module detail
   - hotspot/fitness/guidance 연결

5. Runtime and validation pass
   - route contract summary
   - event timeline
   - validation action queue

6. Skill improvement pass
   - 적용 중 발견한 반복 규칙 기록
   - 필요한 personal skill 초안 작성 또는 기존 스킬 수정
   - 실제 적용 결과 평가

## 진행 기록

- 2026-06-30: `design/tokens.css`, `design/base.css`, `design/layout.css`, `design/legacy-components.css`로 CSS 책임을 분리하고 neutral operational palette와 app shell 레이아웃을 적용했다.
- 2026-06-30: `ContextEvidenceWorkspace`를 추출해 requirement, candidate, manual evidence, coordination response를 context evidence surface 안에 응집했다.
- 2026-06-30: `RefactorQualityWorkspace`를 추출해 module table을 primary surface로 두고, 선택한 module의 hotspot, cycle, fitness evidence가 같은 조사 흐름에서 보이도록 재구성했다.
- 2026-06-30: `operational-dashboard-visual-validation` 절차로 desktop, tablet, mobile viewport에서 typecheck, build, screenshot, horizontal overflow, 주요 shell/workspace count를 검증했다.
- 2026-06-30: `RuntimeTraceWorkspace`와 `ValidationWorkspace`를 추출해 route contract, selected agents, event timeline, validation action queue를 주요 표면으로 올리고 raw runtime/fixture JSON은 접힌 evidence details로 낮췄다.
- 2026-06-30: Runtime/Validation pass 이후 desktop, tablet, mobile에서 horizontal overflow가 없고 evidence details가 기본 접힘 상태이며 validation tile overflow가 없음을 확인했다.
- 2026-06-30: `data-heavy-react-view-model-design` 스킬 초안을 추가하고, `observer-view-model.ts`를 만들어 report DTO 타입, refactor ranking/filtering, action queue, live context selection, runtime event projection helper를 `main.tsx`에서 분리했다.
- 2026-06-30: View-model pass 이후 typecheck/build와 desktop/mobile browser smoke를 통과했다. 스킬 validator는 로컬 Python 환경의 `yaml` 모듈 부재로 실행하지 못했다.
- 2026-06-30: `MetrixObserverApp.tsx`, `useRuntimeSocket.ts`, `useObserverReports.ts`를 추출해 `main.tsx`를 React mount 전용 entrypoint로 축소했다.
- 2026-06-30: App layer split 이후 typecheck/build와 desktop/mobile browser smoke에서 panel, workspace link, risk overview, refactor row/selection, evidence details, horizontal overflow 상태를 확인했다.
- 2026-06-30: `Badge`와 `Button` primitive를 추가하고, global action queue, context evidence, refactor quality, runtime trace, validation, source preview의 반복 status/action UI를 공통 primitive로 통일했다.
- 2026-06-30: Primitive pass 이후 typecheck/build를 통과했고, desktop/mobile browser smoke에서 `uiButton` 5개, badge/status 91개, horizontal overflow 없음, 주요 panel/workspace count 유지 상태를 확인했다.
- 2026-06-30: `DataTable`과 `EmptyState` primitive를 추가하고, context requirement table과 refactor module table의 table frame 및 empty row 표현을 공통화했다.
- 2026-06-30: Context Evidence에 selected requirement detail과 candidate evidence 목록을 추가해 requirement -> candidate -> resolution 흐름을 같은 조사 표면 안에 응집했다. 별도 스킬 추출은 앱 primitive 구현 세부에 가까워 보류했다.
- 2026-06-30: Context detail pass 이후 typecheck/build를 통과했고, desktop/tablet/mobile browser smoke에서 `metricTable` 2개, `requirementDetailGrid` 1개, `candidateList` 1개, horizontal overflow 없음 상태를 확인했다.
- 2026-06-30: `Toolbar` primitive를 추가하고 Refactor Quality module table에 search, layer filter, fitness filter, sort, reset을 한 작업 표면으로 묶었다.
- 2026-06-30: Refactor table은 기본적으로 risk signal 순서로 정렬되고, score, fan-out, LOC, module name 기준으로 재정렬할 수 있게 했다. 선택 row와 module detail은 현재 검색/정렬 결과와 연결된다.
- 2026-06-30: Refactor toolbar pass 이후 typecheck/build를 통과했고, desktop/tablet/mobile browser smoke에서 toolbar 1개, search 1개, selected row 1개, 검색 후 1/20 modules, reset 후 20/20 modules, horizontal overflow 없음 상태를 확인했다. table toolbar 패턴은 아직 단일 적용이라 스킬 추출은 보류하고 재사용 후보로 기록한다.
- 2026-06-30: Validation Workspace에 generated freshness badge, search, status filter, reset, visible/total count, zero-result empty state를 추가해 offline check list를 검증 행동 표면으로 다듬었다.
- 2026-06-30: Validation toolbar pass 이후 typecheck/build를 통과했고, desktop/tablet/mobile browser smoke에서 toolbar 1개, search 1개, freshness badge 2개, failing filter zero-result empty state, reset 복구, horizontal overflow 없음 상태를 확인했다.
- 2026-06-30: Refactor와 Validation에 같은 table toolbar 패턴이 반복 적용되어 `operational-table-toolbar-design` 스킬을 former personal skill draft로 추출하고 registry에 등록했다. 현재 반복 가능한 디자인 운영 지침은 `artifacts/agent-loop/design/` 아래 artifact package에서 관리한다.

## 범위 밖

- backend metric schema 자체 변경
- runtime socket protocol 변경
- context evidence resolver의 실제 자동 주입 정책 구현
- root workspace package 구조 변경
- production authentication 또는 permission model 설계

단, UI 품질을 위해 필요한 view model, component 구조, CSS 구조, local interaction state는 자유롭게 리팩토링한다.
