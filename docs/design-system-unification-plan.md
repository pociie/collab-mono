# React 디자인 시스템 기반 UI 통합 계획

작성일: 2026-07-11

## 목적

`agent-runtime-observer`와 `design-editor` 두 UI를 `apps/web/react`에서 사용하는 공용 디자인 시스템과 같은 시각 언어로 정리한다. 이 과정에서 React 앱의 테마 설정을 공유하고, 화면에 노출되는 영문 문구는 꼭 필요한 기술 식별자를 제외하고 한글 중심으로 바꾼다. 또한 React 앱의 preset 설정에 `도구` 항목을 추가하고 `design-editor`를 실행 가능한 도구로 노출한다.

## 대상 범위

- `apps/web/react`
  - preset 설정 UI
  - 공용 디자인 시스템 사용 방식 확인
  - `도구` 카테고리와 `design-editor` 진입점 추가
- `apps/web/shared`
  - 공용 스타일 토큰과 테마 설정 재사용
  - 필요 시 테마 적용 helper 추가
- `apps/web/agent-runtime-observer`
  - 공용 디자인 토큰 적용
  - 주요 UI 문구 한글화
  - 기존 live preview/select 연동 selector 유지
- `tools/design-editor`
  - 공용 디자인 토큰 적용
  - AI 디자인 대기열, 미리보기, 설정 패널 문구 한글화
  - 기존 MCP, preview host, source candidate 흐름 유지

## 현재 파악한 구조

React 앱은 `apps/web/react/src/main.tsx`에서 다음 공용 스타일을 사용한다.

- `@shared/styles/design-system.css`
- `@shared/styles/themes.css`
- `@shared/styles/component-vars.css`
- `@shared/styles/kit.css`
- `@shared/styles/app.css`
- `@shared/styles/settings-panel.css`
- `@shared/styles/settings-modal.css`

테마 설정은 `useDisplayPrefs`가 `localStorage`의 `collab:prefs`를 읽고 `document.documentElement`에 다음 dataset을 적용하는 방식이다.

- `data-theme`
- `data-color-theme`
- `data-font-family`
- `data-font-scale`

반면 `agent-runtime-observer`와 `design-editor`는 각각 자체 `styles.css`에서 색상, 표면, 선, 그림자, radius, 폰트를 별도로 정의하고 있다. 따라서 두 도구에 React 앱 스타일을 맞추려면 먼저 공용 스타일 레이어를 import하고, 기존 로컬 토큰을 공용 CSS 변수 alias로 옮기는 방식이 적합하다.

## design skill 검토 결과

`artifacts/skills/design/`에는 다수의 범용 디자인 스킬이 있지만, 이번 작업에 직접 적용할 수 있는 것은 제품 UI와 디자인 시스템 통합에 관련된 일부 스킬이다.

### 적용 대상 스킬

- `frontend-ui-engineering`
  - 가장 직접적으로 적용한다.
  - 핵심 원칙은 “AI가 만든 것처럼 보이는 UI”를 피하고, 프로젝트의 실제 디자인 시스템을 따르는 것이다.
  - 문서에 반영할 기준:
    - purple/gradient/card-heavy 스타일 금지
    - raw hex와 임의 px 값 최소화
    - spacing scale, type hierarchy, semantic color token 사용
    - 접근성, keyboard navigation, empty/error/loading state 검증
    - 320px, 768px, 1024px, 1440px 반응형 검증

- `web-design-guidelines`
  - 카탈로그 수준 문서이지만 적용 방향은 유효하다.
  - layout, typography, color, motion, accessibility를 제품 UI 기준으로 검토해야 한다.
  - 문서에는 “시각 일관성 검증” 단계로 반영한다.

- `design-review`
  - 구현 후 시각 감사 단계에 적용한다.
  - before/after screenshot, 주요 viewport 점검, mismatch 목록 작성이 필요하다.

- `figma-create-design-system-rules`
  - Figma를 직접 쓰지 않더라도 규칙화 방향은 유효하다.
  - React 앱의 토큰, naming, lint/check 규칙을 “디자인 시스템 계약”으로 문서화하는 데 적용한다.

- `brand-guidelines`, `theme-factory`
  - 외부 브랜드 테마를 가져오는 용도가 아니라, Collab.AI의 현재 React 테마를 단일 brand/theme source로 고정하는 근거로만 사용한다.
  - 새로운 palette를 만들거나 테마를 재해석하지 않는다.

### 적용하지 않을 스킬

- `shadcn-ui`
  - 현재 React 앱은 shadcn 구조가 아니라 `apps/web/shared/styles`와 CSS module/전역 클래스 기반이다.
  - shadcn 컴포넌트를 새로 도입하면 오히려 디자인 시스템이 하나 더 생긴다.

- 광고, 소셜 카드, 슬라이드, 영상, editorial template 계열
  - 현재 작업은 제품 UI 통합이므로 제외한다.

## 디자인 동등성 계약

현재 중간 점검에서 `agent-runtime-observer`와 `design-editor`가 `apps/web/react`와 시각적으로 크게 달라지는 문제가 확인되었다. 이 문제는 “토큰 import”만으로 해결되지 않는다. React 앱의 실제 UI는 다음 구조적 특징을 갖기 때문에, 두 도구도 같은 구성 단위를 따라야 한다.

### React 기준 UI 특성

- 색상
  - 색상은 `--bg`, `--bg-elev-1`, `--bg-elev-2`, `--bg-subtle`, `--border`, `--fg`, `--fg-muted`, `--primary`, semantic token을 사용한다.
  - 직접 hex, teal 전용 변수, 앱별 gradient는 제거하거나 semantic token으로 치환한다.

- 밀도
  - preset/settings UI는 작은 글자와 촘촘한 행 중심이다.
  - 대표 기준:
    - 설정 nav item 높이: 36px
    - plugin/tool action button 높이: 36px
    - plugin/tool row padding: 16px 0
    - modal content body padding: 24px 32px
    - compact panel 내부 gap: 8px, 10px, 12px, 16px 중심

- radius
  - 일반 컨트롤은 6px-10px 범위가 기본이다.
  - 큰 floating panel, modal만 14px-16px까지 허용한다.
  - 현재 `design-editor`의 독자적인 rounded/brand card 스타일은 React 앱과 맞지 않으면 축소한다.

- elevation
  - 기본 업무 화면은 shadow-heavy가 아니다.
  - 반복 row, table, toolbar는 border와 surface 차이로 구분한다.
  - `--shadow-lg`는 modal/floating panel에만 제한적으로 사용한다.

- 구성
  - React preset은 `stm-nav`, `stm-content`, `stm-row`, `stm-plugin-row`, `stm-plugin-action` 같은 조용한 설정형 패턴을 사용한다.
  - `design-editor`의 left rail/workbench/right rail도 “새로운 브랜드 도구”처럼 보이면 안 되고, React preset의 설정/도구 surface처럼 보여야 한다.

- 타이포그래피
  - `var(--font-sans)`, `--fs-*`, `--text-*`, `--fw-*`를 사용한다.
  - hero급 제목, 큰 브랜드 블록, 과한 uppercase label은 줄인다.
  - 도구 화면에서는 `--text-title-sm`, `--text-body-sm`, `--text-caption`, `--text-overline` 위주로 구성한다.

### 추가해야 할 구현 규칙

1. `apps/web/react`의 스타일을 “참조”하지 말고 “계약”으로 사용한다.
   - `settings-modal.css`, `settings-panel.css`, `app.css`, `kit.css`에서 실제 패턴을 추출한다.
   - 두 도구의 새 UI는 먼저 이 패턴 중 하나로 매핑한다.

2. 독자 shell을 줄인다.
   - `design-editor`의 `brand-block`, 강한 solid primary header, 독자 teal surface는 React preset의 `stm-*` 또는 `sp-*` 패턴으로 바꾼다.
   - `agent-runtime-observer`의 dark teal sidebar/observer 전용 shell은 React `sidebar/topbar/workspace` 톤 또는 neutral dashboard panel 톤으로 낮춘다.

3. 공용 CSS를 무조건 전부 import하지 않는다.
   - `kit.css`/`app.css`에는 `.sidebar`, `.workspace`, `.topbar` 같은 전역 클래스가 있어 두 도구의 class와 충돌할 수 있다.
   - 필요한 경우 다음 둘 중 하나로 바꾼다.
     - 공용 token CSS만 import하고 local adapter CSS에서 React 패턴을 복제한다.
     - 도구 root에 scoped class를 두고 공용 shell class와 충돌하지 않게 class name을 변경한다.

4. “시각 변경 금지선”을 둔다.
   - 새로운 색상 팔레트 생성 금지
   - gradient decoration 추가 금지
   - 과한 card grid/hero/brand block 추가 금지
   - raw `#fff`, `#0f766e`, `rgba(...)` 등은 예외 사유가 있는 경우만 허용

5. design-editor의 preview overlay는 예외 영역으로 둔다.
   - overlay는 기능적 피드백이므로 React preset row 스타일과 같을 필요는 없다.
   - 다만 색상은 `--primary`, `--fg-muted`, `--warn`, `--danger` 계열 semantic token으로 제한한다.

6. “React parity audit”를 필수 단계로 추가한다.
   - React preset 화면, design-editor, agent-runtime-observer를 같은 theme에서 캡처한다.
   - surface, border, font size, row height, button height, radius, shadow 차이를 표로 기록한다.
   - 차이가 의도된 기능 영역인지, 불필요한 visual drift인지 분류한다.

## 현재까지 반영된 구현 변경

계획 문서 작성 이후 구현을 재개했고, 2026-07-11 중간 점검 기준으로 다음 변경이 워크트리에 반영되어 있다.

- `apps/web/shared/display/apply-display-prefs.ts`
  - `collab:prefs`를 읽어 React 앱과 같은 테마 dataset을 문서 루트에 적용하는 helper 초안 추가
- `apps/web/agent-runtime-observer/src/main.tsx`
  - 공용 스타일 import와 테마 적용 helper 연결 초안
- `tools/design-editor/src/main.tsx`
  - 공용 스타일 import와 테마 적용 helper 연결 초안
- `apps/web/agent-runtime-observer/src/styles.css`
  - 최상위 색상/서피스 토큰 일부를 공용 토큰 alias로 전환
- `tools/design-editor/src/styles.css`
  - 최상위 색상/서피스 토큰 일부를 공용 토큰 alias로 전환
- `tools/design-editor/src/design-system/publicLabels.ts`
  - 컴포넌트/컨트롤 공개 라벨 한글화 초안
- `tools/design-editor/src/settings-model/figmaPropertySections.ts`
  - 디자인 설정 섹션 라벨 한글화 초안
- `tools/design-editor/src/DesignEditorApp.tsx`
  - 주요 상태 문구와 shell 문구 한글화 초안
- `tools/design-editor/src/panels/RequestQueuePanel.tsx`
  - AI 디자인 대기열 문구 한글화 초안
- `tools/design-editor/src/preview/PreviewFrame.tsx`
  - 미리보기 모드, 상태, 뷰포트 문구 한글화 초안
- `tools/design-editor/src/panels/DesignControlsPanel.tsx`
  - 디자인 설정 패널 문구 한글화 초안
- `apps/web/react/src/pages/preset/preset-view-model.ts`
  - `tools` 카테고리 초안 추가
- `apps/web/react/src/pages/preset/preset-slot-content.tsx`
  - `ToolsPanel` 렌더링 연결 초안
- `apps/web/react/src/pages/preset/panels/tools/ToolsPanel.tsx`
  - `design-editor` 실행 진입점 초안 추가
- `apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx`
  - 일부 표시 문구 한글화 초안

- `apps/components/admin/index.ts`, `apps/components/board/index.ts`
  - React 브라우저 번들이 Nest/Node 서버 composition을 따라 들어가지 않도록 root export에서 서버 composition export를 제거
- `apps/components/admin/package.json`, `apps/components/board/package.json`
  - 서버 composition이 필요한 소비자는 명시적 `./composition` subpath로 접근하도록 package exports 추가
- `tools/design-editor/server/spawnCollabAgentMcp.ts`, `tools/design-editor/server/mcpBridgeServer.ts`
  - design-editor MCP bridge가 `artifacts/mcp/collab-agent-mcp/dist/server.js` 산출물이 없을 때 자동 빌드 후 안전 도구를 호출하도록 보강
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/editable-design-model.json`
  - `module-priority-table` 포함 6개 editable node 기준으로 갱신
- `resources/artifacts/design-system-unification/visual-parity-audit.json`
  - React preset tools, design-editor, agent-runtime-observer 3개 화면 시각 감사 결과를 pass 상태로 갱신

중간 검증 결과 React 앱의 `node:path` 런타임 오류는 `@collab/app-team-api`, `@collab/app-workspace-api` root export가 서버 composition을 함께 노출해 발생했다. 이 문제는 root export를 브라우저 안전 표면으로 제한하고 composition을 subpath export로 분리하면서 해소했다.

## 진행 원칙

1. 기능 selector는 유지한다.
   - `data-component`, `data-slot`, `data-panel-id`, preview target selector는 live preview와 smoke 테스트에 사용되므로 바꾸지 않는다.

2. 공용 토큰을 우선한다.
   - `--surface`, `--line`, `--teal` 같은 도구별 토큰은 가능하면 `--bg-elev-1`, `--border`, `--primary`, `--fg-muted`, `--shadow-*`, `--radius-*`로 매핑한다.

3. 문구와 식별자를 구분한다.
   - 사용자에게 보이는 문구는 한글화한다.
   - `MCP`, `AI`, `React`, 파일 경로, package name, event name, model id, selector id 같은 기술 식별자는 유지한다.

4. 시각 변경은 단계적으로 적용한다.
   - 먼저 root token과 shell을 맞춘다.
   - 다음으로 패널, 버튼, 입력, 표, 미리보기 overlay 순서로 정리한다.

5. 테스트 문자열 의존성을 줄인다.
   - 한글화로 테스트가 깨지는 부분은 화면 텍스트가 아니라 안정적인 `data-*` selector 또는 role 기반으로 검증하도록 조정한다.

6. React parity를 토큰보다 우선한다.
   - 단순히 `--primary`를 쓰는 것만으로 통일된 디자인이 아니다.
   - React 앱의 실제 row, panel, modal, toolbar, nav 패턴과 구조적으로 맞아야 한다.

7. 컴포넌트 재사용을 우선한다.
   - React 앱의 `stm-*`, `sp-*`, `.card`, `.chip`, `.section-title` 패턴과 같은 역할을 하는 UI는 같은 CSS contract로 맞춘다.
   - 새 패턴은 기존 React 패턴으로 표현할 수 없을 때만 추가한다.

8. 브라우저 공개 API 표면은 서버 composition을 노출하지 않는다.
   - `apps/web/react`가 import하는 package root는 DTO, parser, browser-safe HTTP client만 export한다.
   - Nest module, runtime options, local filesystem adapter, Node built-in 사용 코드는 `./composition` 같은 명시 subpath로 분리한다.
   - 이 규칙을 어기면 Vite dev 런타임에서 `node:path`, `node:fs`, `node:child_process` externalized 오류가 발생하고 preset 화면이 hydrate되지 않는다.

## 세부 작업 계획

### 1. 공용 테마 연결

- `apps/web/shared/display/apply-display-prefs.ts` helper를 검토한다.
- React 앱의 `useDisplayPrefs`와 중복되는 sanitizing 로직이 과하지 않은지 확인한다.
- `agent-runtime-observer`, `design-editor` 엔트리에 공용 CSS import를 적용한다.
- import 경로는 상대 경로보다 package export 사용이 가능한지 확인한다.
  - 가능하면 `@collab/web-shared/styles/...` 형식으로 정리한다.
  - 불가능하면 Vite alias 또는 상대 경로를 유지한다.
- 공용 CSS import는 다음 순서로 결정한다.
  1. `design-system.css`, `themes.css`, `component-vars.css`는 우선 적용한다.
  2. `settings-panel.css`, `settings-modal.css`는 해당 패턴을 실제로 사용하는 화면에만 적용한다.
  3. `kit.css`, `app.css`는 class 충돌을 점검한 뒤 적용한다.
  4. 충돌이 있으면 token만 공유하고 shell CSS는 도구별 adapter로 작성한다.

### 2. agent-runtime-observer 스타일 정리

- `src/styles.css`의 root 토큰을 공용 토큰 alias로 정리한다.
- 기존 대시보드 컴포넌트가 사용하는 CSS 변수는 유지하되 값만 공용 토큰을 참조하게 한다.
- React parity 기준으로 shell을 재검토한다.
  - 어두운 teal 전용 sidebar와 강한 observer brand tone은 neutral React shell 톤으로 낮춘다.
  - 대시보드 패널은 `.card`, `.section-title`, `.chip` 패턴과 동일한 밀도/선/표면을 따른다.
- 직접 색상값이 많은 영역은 우선순위를 나눠 처리한다.
  - 1순위: 앱 배경, 패널, 버튼, 입력, 표, 상태 카드
  - 2순위: chart, sparkline, visual marker
  - 3순위: legacy diagnostic panel
- `WorkspaceSidebar`, `GlobalCommandBar`, `OptionEBoard`, `ModulePriorityTable`, `SelectedModuleDetail` 등 사용자 주요 화면 문구를 한글화한다.
- 런타임/정적 분석 도메인 용어는 한글과 영문이 혼용되어도 되는 기준을 세운다.
  - 예: `Runtime`은 `런타임`, `Module`은 `모듈`, `Evidence`는 `근거`

### 3. design-editor 스타일 정리

- `src/styles.css`의 root 토큰을 공용 토큰 alias로 정리한다.
- left rail, workbench, right rail의 패널 톤을 React preset modal과 같은 조용한 업무 도구 스타일로 맞춘다.
- 현재 진행 중인 초안 변경은 다음 방향으로 수정한다.
  - `brand-block`은 강한 primary hero card가 아니라 preset의 header/section 스타일로 낮춘다.
  - left rail의 AI queue는 `stm-plugin-row`처럼 row/list 기반으로 정리하거나 `sp-panel`과 같은 floating settings panel 밀도를 따른다.
  - right rail의 design settings는 React `SettingsPanel` primitive와 같은 `sp-*` 구조로 맞춘다.
  - preview workbench는 큰 decorative card가 아니라 toolbar + canvas surface 구조로 정리한다.
- 기존 설정 컴포넌트(`SettingsSelect`, `SettingsRadio`, `SettingsPanel`, `SettingsColor` 등)는 공용 토큰을 사용하도록 조정한다.
- 미리보기 overlay는 기능 구분이 중요하므로 다음 색상 의미를 유지한다.
  - 선택 가능 요소: `--primary`
  - 미리보기 전용 요소: `--fg-muted` 또는 neutral
  - 선택된 요소: primary 강조
- 화면 문구를 한글화한다.
  - AI design queue -> AI 디자인 대기열
  - Design requests -> 디자인 요청
  - Live preview -> 실시간 미리보기
  - Select elements -> 요소 선택
  - Use product -> 제품 사용
  - Design settings -> 디자인 설정

### 4. React preset에 도구 카테고리 추가

- `CategoryId`에 `tools`를 추가한다.
- `CATEGORIES`에 `도구` 항목을 추가한다.
- `PresetCategoryWorkspace`에서 `tools` 선택 시 `ToolsPanel`을 렌더링한다.
- `ToolsPanel`에는 `design-editor`를 표시한다.
- `ToolsPanel`은 새로운 카드 디자인을 만들지 않고 기존 plugin browser 패턴을 재사용한다.
  - `stm-plugin-browser`
  - `stm-plugin-results`
  - `stm-plugin-row`
  - `stm-plugin-action`
- `design-editor`의 표시명은 한글로 하되, service/path는 기술 식별자로 유지한다.
- 실행 URL은 환경변수와 기본값을 함께 지원한다.
  - `VITE_DESIGN_EDITOR_URL`
  - `VITE_AGENT_RUNTIME_OBSERVER_URL`
  - `VITE_WORKSPACE_ROOT`
- 기본값은 개발 서버 기준으로 둔다.
  - design-editor: `http://127.0.0.1:5180`
  - agent-runtime-observer preview: `http://127.0.0.1:5176`
- 가능하면 새 창으로 열되, query param으로 `previewUrl`, `workspaceRoot`를 전달한다.

### 5. 한글화 검토 범위

우선 한글화 대상:

- 버튼
- 탭
- 패널 제목
- 상태 메시지
- 빈 상태
- placeholder
- 사용자 안내 문구

유지 가능 대상:

- package name
- service name
- event kind
- model id
- selector
- source adapter id
- path
- `AI`, `MCP`, `API`, `URL`, `React`

### 6. 검증 계획

변경 후 다음 명령을 실행한다.

```bash
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
npm --prefix apps/web/agent-runtime-observer run typecheck
npm --prefix apps/web/agent-runtime-observer run build
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:shell
npm --prefix tools/design-editor run smoke:preview-host
```

필요 시 추가로 확인한다.

- React preset에서 `도구` 카테고리가 정상 노출되는지
- `디자인 편집기` 열기 버튼이 올바른 URL을 생성하는지
- design-editor에서 preview select/use-product 모드가 유지되는지
- agent-runtime-observer live preview에서 선택 가능한 요소가 계속 인식되는지
- 한글화 후 smoke 테스트가 텍스트 의존성 때문에 실패하지 않는지

### 7. React parity audit

구현 검증에는 빌드 성공뿐 아니라 시각 동등성 확인을 포함한다.

- 캡처 대상
  - React preset modal의 `플러그인` 또는 `도구` 화면
  - `design-editor` 기본 화면
  - `agent-runtime-observer` 기본 화면
- 캡처 theme
  - `data-theme="dark" data-color-theme="midnight"`
  - 필요 시 light/midnight도 추가
- 비교 항목
  - body background
  - panel background
  - border color
  - row height
  - button height
  - radius
  - shadow intensity
  - heading/body/caption font size
  - spacing scale
  - empty/error/loading state
- 불일치 판정
  - 기능상 필요한 preview overlay는 허용
  - 도구 brand 표현, gradient, 임의 teal palette, 큰 hero/card는 불일치로 본다.

## 에이전트 아키텍처와 병렬 진행 구조

이번 작업은 UI 표면이 넓고 검증 축이 다르므로 단일 흐름보다 역할 기반 병렬 구조가 적합하다. 단, 파일 충돌을 피하기 위해 “조사/감사/계획”은 병렬로 진행하고 “최종 코드 병합”은 하나의 통합 에이전트가 수행한다.

### 권장 아키텍처: Lead Orchestrator + Specialist Agents

- Lead Orchestrator
  - 전체 기준을 소유한다.
  - 문서, 작업 순서, 충돌 해결, 최종 patch 적용을 담당한다.
  - 공통 계약을 바꾸는 결정은 Lead가 승인한다.

- Design System Auditor
  - React 앱의 실제 스타일 contract를 추출한다.
  - `design-system.css`, `settings-modal.css`, `settings-panel.css`, `app.css`, React frame/preset 컴포넌트를 기준으로 parity checklist를 만든다.
  - 산출물: token/pattern mapping table, 금지 스타일 목록.

- Agent Runtime Observer UI Agent
  - `apps/web/agent-runtime-observer`만 담당한다.
  - shell, dashboard panel, table, status strip, selected detail, chart 스타일을 React contract에 맞춘다.
  - 기능 selector와 preview host protocol은 변경하지 않는다.

- Design Editor UI Agent
  - `tools/design-editor`만 담당한다.
  - left rail, AI queue, preview frame, right settings panel을 React contract에 맞춘다.
  - preview overlay 기능은 유지하되 semantic token으로 제한한다.

- Preset Integration Agent
  - `apps/web/react/src/pages/preset`만 담당한다.
  - `도구` 카테고리와 `design-editor` 실행 진입점을 추가한다.
  - 기존 plugin browser 패턴을 재사용한다.

- Localization Agent
  - 두 도구와 preset의 사용자 노출 문구를 한글화한다.
  - 기술 식별자는 유지한다.
  - 테스트가 문구에 의존하지 않도록 변경 후보를 표시한다.

- QA/Visual Review Agent
  - typecheck/build/smoke와 screenshot 비교를 담당한다.
  - `frontend-ui-engineering`의 검증 항목을 기준으로 접근성/반응형/empty state를 점검한다.

### 병렬화 가능한 작업

1. React 기준 추출
   - Design System Auditor
   - Preset Integration Agent가 동시에 preset 구조를 확인할 수 있다.

2. 앱별 스타일 초안
   - Agent Runtime Observer UI Agent와 Design Editor UI Agent는 파일 범위가 분리되어 병렬 진행 가능하다.

3. 한글화
   - Localization Agent는 UI Agent의 변경과 병렬로 문자열 inventory를 만들 수 있다.
   - 실제 치환은 UI Agent 변경 이후 Lead가 충돌 없이 병합한다.

4. 검증
   - QA/Visual Review Agent는 빌드 명령, smoke 명령, screenshot 시나리오를 준비할 수 있다.
   - 실제 최종 실행은 Lead가 patch 병합 후 수행한다.

### 병렬화하면 안 되는 작업

- `apps/web/shared/styles/*` 변경
  - 모든 앱에 영향을 주므로 Lead 또는 Design System Auditor가 단독으로 조정한다.

- `apps/web/shared/display/apply-display-prefs.ts` 같은 공용 helper
  - React 앱과 두 도구 모두에 영향이 있으므로 Lead가 관리한다.

- package.json, lockfile, tsconfig 변경
  - 충돌과 파급이 크므로 단일 에이전트가 관리한다.

- smoke/test expectation 수정
  - 한글화와 기능 selector 변경이 섞일 수 있으므로 최종 단계에서 한 번에 조정한다.

### 작업 순서 변경

기존 계획은 “공용 토큰 연결 → 앱별 스타일 정리” 순서였지만, 중간 점검 결과 이 순서를 보강해야 한다.

변경 후 순서:

1. React 기준 UI contract 추출
2. 현재 초안 변경 중 React contract와 어긋나는 부분 표시
3. 공용 CSS import 범위 재결정
4. 앱별 style adapter 작성
5. 한글화 적용
6. React preset `도구` 카테고리 연결
7. visual parity audit
8. typecheck/build/smoke

이 순서로 바꾸면 “토큰은 같지만 화면은 다른” 문제를 초기에 차단할 수 있다.

## 위험 요소와 대응

### 공용 CSS import 충돌

`kit.css`와 `app.css`에는 `.frame`, `.workspace`, `.sidebar` 같은 범용 클래스가 있다. 두 도구 앱의 클래스명과 충돌 가능성을 확인해야 한다. 충돌이 있으면 필요한 공용 CSS만 import하거나 도구 앱의 root scope 아래에서 로컬 스타일이 우선되도록 조정한다.

### 토큰 공유만으로 생기는 visual drift

같은 토큰을 써도 컴포넌트 구조, spacing, radius, elevation이 다르면 React 앱과 전혀 다른 제품처럼 보일 수 있다. 따라서 `React parity audit`를 통과하지 못한 변경은 완료로 보지 않는다.

### 색상 토큰 전환으로 인한 대비 저하

기존 도구는 밝은 teal 계열에 맞춰 설계되어 있고, React 공용 테마는 dark mode가 기본이다. 단순 alias 전환 후 dark mode에서 표, chart, overlay 대비가 낮아질 수 있다. 주요 카드, 표, overlay를 실제 화면으로 확인해야 한다.

### 한글화로 인한 테스트 실패

테스트나 smoke 스크립트가 영문 문구를 찾고 있으면 실패할 수 있다. 가능한 경우 문구 대신 `data-component`나 role 기반으로 바꾼다.

### design-editor preview selector 손상

컴포넌트 라벨은 한글화해도 되지만 selector와 node id는 유지해야 한다. `publicLabels` 변경은 표시명만 바꾸고 selection protocol에는 영향을 주지 않아야 한다.

## 완료 기준

- 두 도구 앱이 React 앱과 같은 테마/폰트/색상 토큰을 사용한다.
- preset 설정에 `도구` 카테고리가 생기고 `디자인 편집기`를 열 수 있다.
- 사용자에게 보이는 주요 문구가 한글로 표현된다.
- 기존 design-editor live preview 선택 기능과 AI 디자인 대기열 기능이 유지된다.
- 위 검증 명령이 통과한다.
