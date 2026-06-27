# Collab 플러그인 시스템

이 문서는 Collab 모노레포의 `plugins/` 디렉터리가 담당하는 역할과,
마이크로서비스 RSC 환경에서 플러그인이 렌더링 파이프라인에 어떻게 적용되는지를 정의한다.

기존 아키텍처 결정(`micro-service-components.md`, `web-structure-design.md`)에서 확정한
헥사고날 캡슐화 원칙, RSC 프로토콜(AD-7·AD-12), 서비스 경계를 준수하면서,
UI 렌더링 레이어에 도메인별 표현 확장을 부착하는 방법을 정의한다.

---

## 1. 왜 플러그인 레이어가 필요한가

### 현재 시스템의 한계

기존 아키텍처에서 RSC 서버 컴포넌트(`apps/services/*/rsc/`)는 백엔드 데이터를 가져와
기본 React 트리를 직렬화한다. 이 구조는 단일 도메인에서는 충분하지만,
다음 두 가지 요구사항에 답하지 못한다.

첫째, **도메인 데이터를 표현하는 방식이 팀·문서 소스·페이지 컨텍스트에 따라 달라져야** 한다.
같은 문서 블록이 대시보드에서는 미션 후보 마킹이 강조된 뷰어로, 공유 페이지에서는
코멘트 앵커가 붙은 리포트 레이아웃으로 표현되어야 한다.

둘째, **표현 확장이 도메인 핵심 로직(features/)을 오염시켜서는 안 된다.**
`features/workspace-model`는 문서 블록 구조를 알지만, 그것이 어떻게 렌더링될지는
도메인 관심사가 아니다.

### 해결 방향

`plugins/`는 이 두 요구를 모두 충족하는 위치다.
플러그인은 도메인 계약(`features/`)을 구현하면서, 실제 구현체는
composition root(`apps/services/*/rsc/`)에서만 주입된다.
도메인은 플러그인의 존재를 모르고, 플러그인은 도메인 내부를 모른다.

---

## 2. 기존 레이어 구조에서 `plugins/`의 위치

`micro-service-components.md` 섹션 1의 빌드 의존 그래프를 확장한다.

```
engine/            ← 컴파일 타임 공유 라이브러리 (의존 없음, 최하위)
    ↓
features/*         ← 도메인 로직 + 플러그인 계약 (plugin contract)
    ↓
services/*         ← 사이드카 서비스 (report, tracker)
    ↓
plugins/*          ← 플러그인 구현체 (features/* 계약 + services/* 클라이언트 사용)
    ↓
apps/services/*/rsc/   ← composition root: 플러그인 레지스트리 + RSC entry
    ↓
apps/web/react/    ← SPA: RemoteSlot으로 RSC 소비
```

### 의존성 방향 원칙

```
plugins/*는 features/*/ui 계약과 services/*/client 에만 의존한다.
apps/services/*/rsc/는 plugins/* 구현체를 import하는 유일한 계층이다.
features/* 는 plugins/*의 존재를 전혀 모른다.
```

### 패키지 명명 규칙

```
plugins/
  document-viewer/   →  @collab/plugin-document-viewer
  report-viewer/     →  @collab/plugin-report-viewer
  design-editor/     →  @collab/plugin-design-editor
```

---

## 3. 플러그인 표면 분류

플러그인이 렌더링 파이프라인에 붙는 위치는 두 가지다.

### 3-1. 패널 슬롯 표면 (Panel Slot Surface)

`PanelLayoutDef`에 정의된 패널 ID를 통해 패널 전체를 제어한다.
`apps/web/shared/workspace/panel-layout.ts`의 슬롯 계약이 기준이 된다.

```
dashboard 레이아웃 패널 ID:
  docs-board   ← 문서 목록·카테고리 패널
  doc-viewer   ← 활성 문서 뷰어 패널  ← document-viewer 플러그인 표면

share 레이아웃 패널 ID (예정):
  report-content   ← 리포트 본문 패널    ← report-viewer 플러그인 표면
  design-mockup    ← 디자인 시안 패널    ← design-editor 플러그인 표면
```

### 3-2. 블록 레벨 표면 (Block-Level Surface)

패널 내부에서 `DashboardDocumentBlockType` (`h1`, `h2`, `callout`, `todo`, `code`, …)
단위로 렌더러를 교체한다. 기본 렌더러 위에 플러그인 렌더러가 덮어쓴다.

### 3-3. 세 가지 플러그인 의도 (Intent)

| 의도 | 정의 | 폴백 동작 | 적용 플러그인 |
|---|---|---|---|
| **Enhance** | 기존 패널·블록을 더 풍성하게 표현. 플러그인 없이도 최소 렌더링 동작 | 베이스 렌더러 사용 | document-viewer |
| **Substitute** | 같은 슬롯을 완전히 다른 컴포넌트로 대체 | 이전 렌더러 (또는 뷰어 모드) 사용 | design-editor |
| **Additive** | 레이아웃에 새 패널 슬롯 자체를 추가. 플러그인 없으면 슬롯 미존재 | 슬롯이 레이아웃에서 제거됨 | report-viewer |

---

## 4. 플러그인 계약

### 4-1. 플러그인 인터페이스

플러그인은 세 단계의 훅으로 구성된다. 각 훅은 선택적이며, 플러그인은
필요한 단계만 구현한다.

```
DocumentViewerPlugin (또는 도메인별 플러그인) {

  id: string
    └─ 레지스트리 키 ('document-viewer', 'report-viewer', ...)

  // 단계 1 — 데이터 변환 (서버 전용, async)
  //   RSC 렌더링 직전에 view model 데이터를 가공한다.
  //   외부 서비스 fetch, 블록 메타데이터 보강, 구조 정규화 가능.
  transformOverview?(
    overview: WorkspaceDashboardOverviewView,
    ctx: PluginContext
  ): Promise<WorkspaceDashboardOverviewView>

  // 단계 2 — 블록 렌더러 오버라이드
  //   블록 타입 → React 컴포넌트 맵.
  //   기본 렌더러 위에 병합된다. 나중에 등록된 플러그인이 이긴다.
  blockRenderers?: Partial<Record<string, BlockRenderer>>

  // 단계 3 — RSC 트리 래핑 (서버 전용)
  //   렌더된 ReactNode를 감싸 추가 UI 크롬을 붙인다.
  //   이 훅 자체도 async 서버 컴포넌트가 될 수 있다.
  wrapViewer?(
    node: ReactNode,
    overview: WorkspaceDashboardOverviewView
  ): ReactNode
}

PluginContext {
  teamId: string
  request: Request    ← 원본 RSC 요청 (헤더·쿠키 접근)
  source?: 'obsidian' | 'notion'
}
```

### 4-2. 플러그인 파이프라인 (데코레이터 체인)

활성 플러그인 목록에서 세 단계를 순서대로 실행한다.

```
[단계 1 — 데이터 변환] 순차 async reduce

  rawOverview
    → plugin_A.transformOverview(overview, ctx)   // await
    → plugin_B.transformOverview(enriched, ctx)   // await
    → enrichedOverview

  순차인 이유: 뒤 플러그인이 앞 플러그인의 변환 결과에 의존할 수 있다.


[단계 2 — 렌더러 병합] 마지막 플러그인 우선

  defaultRenderers
    ← spread plugin_A.blockRenderers
    ← spread plugin_B.blockRenderers   // 뒤에 등록된 플러그인이 오버라이드


[단계 3 — 트리 래핑] 역순 적용

  node = <DocumentViewerBase overview={enrichedOverview} renderers={resolved} />
  node = plugin_A.wrapViewer(node)   // 안쪽
  node = plugin_B.wrapViewer(node)   // 바깥쪽
```

### 4-3. RSC 서버 컴포넌트에서의 적용 위치

```
apps/services/*/rsc/entry.rsc.tsx

  async function SlotServer({ teamId, ... }) {

    // 1. 데이터 + 설정 병렬 fetch
    const [overview, settings] = await Promise.all([
      domainReader.read(teamId),
      viewerSettingsReader.read(teamId),
    ]);

    // 2. 활성 플러그인 목록 결정
    const activePlugins = settings.activePluginIds
      .map(id => pluginRegistry.get(id))
      .filter(Boolean);

    // 3. 파이프라인 실행 (데코레이터 체인)
    const pipeline = createPluginPipeline(activePlugins);
    const enriched  = await pipeline.transform(overview, ctx);
    const renderers = pipeline.resolveRenderers();

    // 4. 베이스 렌더링 + 래핑
    let node = <BaseViewer overview={enriched} renderers={renderers} />;
    node = pipeline.applyWrappers(node, enriched);

    return node;
  }
```

이 구조가 모든 RSC entry에서 동일하게 유지된다.
서비스가 달라도 플러그인이 작동하는 방식은 항상 같다.

---

## 5. 마이크로서비스별 플러그인 적용 지점

### 5-1. 서비스-플러그인 소속 관계

플러그인은 자신의 데이터를 소유한 서비스의 RSC entry에 등록된다.
데이터 도메인과 렌더링 확장의 소속이 일치해야 서비스 경계가 유지된다.

```
workspace.rsc (port 13002)
  ↑ 소유 데이터: WorkspaceDashboardOverviewView (문서, 미션, 블록)
  └── 등록 플러그인: document-viewer
       └─ 패널 슬롯: doc-viewer
       └─ 페이지: dashboard

report.rsc (port 13004, 예정)
  ↑ 소유 데이터: ReportView (리포트 섹션, 코멘트, 디자인 시안)
       ← report gRPC (port 5001): 리포트 섹션·결정 이력 (Write + Read)
       ← tracker gRPC (port 5002): 추적 근거·이력 (TraceEvidence)
  └── 등록 플러그인: report-viewer, design-editor
       └─ 패널 슬롯: report-content, design-mockup
       └─ 페이지: share
```

### 5-2. workspace.rsc — document-viewer 플러그인 흐름

```
GET /workspace.rsc?view=viewer&teamId=T1

entry.rsc.tsx (workspace RSC, port 13002)
  │
  ├─ [병렬 fetch]
  │   ├─ workspaceClient.getDashboardOverview(T1)
  │   │       → WorkspaceService REST (port 3002)
  │   └─ viewerSettingsReader.read(T1)
  │           → source 필드 기반 유도 또는 설정 서비스
  │
  ├─ activePluginIds: ['document-viewer']
  │
  ├─ [단계 1] document-viewer.transformOverview
  │       → 미션 후보 블록 마킹 보강, 작성자 메타 정규화
  │
  ├─ [단계 2] 렌더러 병합
  │       → { h1: HeadingBlock, callout: CalloutBlock, todo: TodoBlock, meta: MetaBlock, ... }
  │
  ├─ [단계 3] document-viewer.wrapViewer
  │       → 탭 바 + 미션 후보 힌트 배너 추가
  │
  └─ renderToReadableStream(node) → Response
```

### 5-3. report.rsc — report-viewer + design-editor 파이프라인 (예정)

```
GET /report.rsc?view=share&teamId=T1&reportId=R1

entry.rsc.tsx (report RSC, port 13004)
  │
  ├─ [병렬 fetch]
  │   ├─ reportClient.getReportView(reportId)      → report gRPC (port 5001)
  │   ├─ trackerClient.getTraceEvidence(reportId)  → tracker gRPC (port 5002)
  │   └─ viewerSettingsReader.read(teamId)
  │
  ├─ activePluginIds: ['report-viewer', 'design-editor']
  │
  ├─ [단계 1] 순차 transform
  │   ├─ report-viewer.transformOverview
  │   │       → 코멘트 앵커 주입, 리뷰어 상태 보강, 섹션별 resolved 상태 표시
  │   └─ design-editor.transformOverview
  │           → 디자인 시안 HTML + 채택 상태 병합, GrapesJS 초기화 데이터 준비
  │
  ├─ [단계 2] 렌더러 병합
  │   ├─ report-viewer.blockRenderers: { 'report-row': ReportTableRow, 'note': NoteBlock, ... }
  │   └─ design-editor.blockRenderers: { 'design': DesignEditorBlock }  ← 오버라이드
  │
  ├─ [단계 3] 래핑
  │   ├─ report-viewer.wrapViewer
  │   │       → 줌/패닝 셸(ZOOM_STEP), 코멘트 사이드바, 리뷰어 상태 헤더
  │   └─ design-editor.wrapViewer (없음, 블록 레벨에서만 처리)
  │
  └─ renderToReadableStream(node) → Response
```

---

## 6. 플러그인 카탈로그

### 6-1. document-viewer

```
위치:       plugins/document-viewer/
패키지:     @collab/plugin-document-viewer
표면:       패널 슬롯(doc-viewer) + 블록 레벨
의도:       Enhance
RSC 서비스: workspace.rsc (port 13002)
페이지:     dashboard
```

**역할**

dashboard 페이지의 `doc-viewer` 패널에서 `WorkspaceDashboardOverviewView`를
rich document UI로 표현한다. 플러그인 없이는 CSS 클래스 기반의 최소 렌더러가
동작한다(fail-safe).

**단계 1 — 데이터 변환**

- `todo` 블록에서 AI 미션 후보(`candidate: true`)를 감지해 `candidateReason` 메타데이터 보강
- `meta` 블록(작성자·협업자 정보)을 현재 서비스 DTO에 없는 확장 필드로 정규화
- `overview.source`에 따라 obsidian 콜아웃 문법 또는 notion 토글 구조를 표준 블록 형식으로 변환

**단계 2 — 블록 렌더러**

`dashboard-slots.tsx`의 `DocBlockRow` 구현을 이 플러그인으로 이전한다.

| 블록 타입 | 렌더러 컴포넌트 |
|---|---|
| `h1`, `h2` | `HeadingBlock` |
| `p`, `bullet` | `ParagraphBlock` |
| `callout` | `CalloutBlock` (tone 기반 accent) |
| `todo` | `TodoBlock` (미션 후보 ✦ 마크, 에이전트 배지, 담당자 아바타) |
| `code` | `CodeBlock` |
| `meta` | `MetaBlock` (작성자·협업자·편집 시각) |

**단계 3 — 래핑**

문서 탭 바(다중 탭 전환) + 미션 후보 개수 힌트 배너를 추가한다.

---

### 6-2. report-viewer

```
위치:       plugins/report-viewer/
패키지:     @collab/plugin-report-viewer
표면:       패널 슬롯(report-content) + 블록 레벨
의도:       Additive
RSC 서비스: report.rsc (port 13004, 예정)
페이지:     share
```

**역할**

share 페이지에서 리포트 본문을 줌/패닝 가능한 문서 형식으로 표현하고,
각 섹션에 인라인 코멘트를 부착한다.

이 플러그인 없이 share 페이지의 리포트 패널 슬롯 자체가 존재하지 않는다.

**단계 1 — 데이터 변환**

- 리포트 섹션(`SHARE_GOALS`)에 코멘트 앵커(`goalId`, `anchor`) 주입
- 코멘트 스레드(`COMMENTS`)를 섹션별로 집계해 `resolved` / `open` 상태 카운트 산출
- 리뷰어 상태(`REVIEWERS`) 보강 — "읽는 중", "댓글 작성 중", "대기"
- `tracker` gRPC에서 가져온 `TraceEvidence`를 섹션 근거 목록에 병합

**단계 2 — 블록 렌더러**

| 블록 타입 | 렌더러 컴포넌트 |
|---|---|
| `report-section` | `ReportSectionBlock` (섹션 헤더, 상태 배지, 선택 결정 요약) |
| `report-row` | `ReportTableRow` (결정 표: 권장/보완 필요/검토 필요) |
| `note` | `NoteBlock` (메모, 배경색 강조) |
| `ai-comment` | `AiCommentBlock` (AI 검토 의견 블록, 3단 서술 구조) |
| `discussion` | `DiscussionBlock` (역할별 토론 내역) |

**단계 3 — 래핑**

- 줌/패닝 셸: `REPORT_PAGE_WIDTH = 780`, `ZOOM_STEP = 0.1`, `clampZoom(0.35 ~ 1.6)`
- 우측 코멘트 사이드바: 코멘트 목록, 스레드 표시, open/resolved 토글
- 상단 리뷰어 상태 헤더: 리뷰어별 진행 상태 아바타

줌/패닝과 코멘트 사이드바는 인터랙션이 필요하므로 `wrapViewer`가 반환하는 트리에
`'use client'` Client Component가 포함된다.
플러그인 인프라(파이프라인, 데이터 변환)는 서버에 남는다.

---

### 6-3. design-editor

```
위치:       plugins/design-editor/
패키지:     @collab/plugin-design-editor
표면:       패널 슬롯(design-mockup) + 블록 레벨(design 타입 블록)
의도:       Substitute (뷰어 모드 → 에디터 모드 대체)
RSC 서비스: report.rsc (port 13004, 예정)
페이지:     share (리포트 내 디자인 시안 섹션)
```

**역할**

share 페이지의 리포트 내 디자인 시안 섹션을 편집 가능한 영역으로 대체한다.
`design` 타입 블록의 기본 렌더러(단순 HTML 미리보기)를 GrapesJS Studio SDK 기반
에디터로 교체한다.

```
DESIGN_OPTIONS (A안·B안·C안) 각각이 독립적인 design 블록이다.
report-viewer 플러그인의 기본 렌더러는 이를 정적 미리보기로 렌더링하고,
design-editor 플러그인이 활성화되면 편집 가능한 GrapesJS 인스턴스로 대체된다.
```

**단계 1 — 데이터 변환**

- 디자인 시안 HTML(`DESIGN_OPTIONS[].html`)을 GrapesJS 프로젝트 데이터로 변환
- 각 시안의 채택 상태(`state: '권장'|'채택'|'검토 필요'`) 보강
- 코멘트 앵커(`target: 'design-wire-a'`)를 시안 블록에 연결

**단계 2 — 블록 렌더러**

| 블록 타입 | 렌더러 컴포넌트 |
|---|---|
| `design` | `DesignEditorBlock` (GrapesJS Studio SDK 마운트, Client Component) |

`DesignEditorBlock`은 `'use client'` 지시자를 가진다.
GrapesJS Studio SDK(`@grapesjs/studio-sdk`)는 브라우저에서만 로드된다.
서버 측에서는 초기화 데이터(프로젝트 JSON)만 직렬화해 전달한다.

**단계 3 — 래핑**

없음. 인터랙션은 블록 레벨 Client Component(`DesignEditorBlock`)에서 처리한다.

**report-viewer와의 공존**

`report.rsc` entry에서 두 플러그인이 동시에 활성화될 때 파이프라인 순서:

```
activePluginIds: ['report-viewer', 'design-editor']

단계 1 (순차 transform):
  report-viewer.transform → 코멘트 앵커, 리뷰어 상태
  design-editor.transform → 시안 GrapesJS 데이터 병합

단계 2 (렌더러 병합):
  report-viewer.blockRenderers: { ..., 'design': StaticDesignPreview }
  design-editor.blockRenderers: { 'design': DesignEditorBlock }   ← Substitute 오버라이드

단계 3 (래핑):
  report-viewer.wrapViewer → 줌 셸 + 코멘트 사이드바
  design-editor.wrapViewer → (없음)
```

---

## 7. 플러그인 활성화

### 7-1. 활성화 판단 계층

플러그인 활성화 상태는 RSC 서버 내부에서 서비스 경계 바깥에서 결정된다.
`viewerSettingsReader`는 outbound port로 정의되며, 구현체는 composition root에서 주입된다.

```
features/workspace-model/application/ports/outbound/viewer-settings-reader.ts

WorkspaceViewerSettings {
  teamId: string
  activePluginIds: string[]
}

WorkspaceViewerSettingsReader {
  read(teamId: string): Promise<WorkspaceViewerSettings>
}
```

### 7-2. Phase 1 — source 필드 기반 자동 활성화 (즉시 구현 가능)

별도 설정 엔드포인트 없이 `overview.source`에서 플러그인 ID를 유도한다.
composition root에 stub 어댑터를 작성하고, 실제 설정 서비스가 생기면 교체한다.

```
source: 'obsidian' → activePluginIds: ['document-viewer', 'obsidian-callout']
source: 'notion'   → activePluginIds: ['document-viewer', 'notion-toggle']
source: undefined  → activePluginIds: ['document-viewer']
```

### 7-3. Phase 2 — 팀별 설정 서비스 (요구사항 확정 후)

`WorkspaceServiceClient`에 `getViewerSettings(teamId)` 추가.
Workspace NestJS 서버(port 3002)에 `/workspace/viewer-settings` 엔드포인트 추가.
stub 어댑터를 실제 HTTP 호출로 교체한다.

---

## 8. 플러그인 레지스트리

레지스트리는 composition root(`apps/services/*/rsc/`)에만 존재한다.
`features/*`와 `plugins/*`는 레지스트리의 존재를 모른다.

```
apps/services/workspace-api/rsc/plugin-registry.ts
  → WORKSPACE_PLUGIN_REGISTRY: Map<string, DocumentViewerPlugin>
  → 'document-viewer' → documentViewerPlugin

apps/services/report/rsc/plugin-registry.ts  (예정)
  → REPORT_PLUGIN_REGISTRY: Map<string, ReportPlugin>
  → 'report-viewer'  → reportViewerPlugin
  → 'design-editor'  → designEditorPlugin
```

`vite.config.ts` alias 등록:

```
'@collab/plugin-document-viewer': path.resolve(ROOT, 'plugins/document-viewer/index.ts'),
'@collab/plugin-report-viewer':   path.resolve(ROOT, 'plugins/report-viewer/index.ts'),
'@collab/plugin-design-editor':   path.resolve(ROOT, 'plugins/design-editor/index.ts'),
```

---

## 9. 피트니스 함수

```bash
# ── 플러그인 의존성 방향 ────────────────────────────────────────────

# plugins/*가 features/*/domain 또는 features/*/application을 직접 import 금지
# (features/*/ui 계약과 services/*/client 경유만 허용)
grep -rn "from '@collab/feature-workspace/domain\|from '@collab/feature-workspace/application" \
  plugins/ --include="*.ts" --include="*.tsx"

# features/*가 plugins/*를 import 금지
# (플러그인 존재를 도메인이 알면 안 됨)
grep -rn "from '@collab/plugin-\|from '.*plugins/" \
  features/ --include="*.ts" --include="*.tsx"

# ── 레지스트리 격리 ────────────────────────────────────────────────

# plugin-registry 파일이 apps/services/*/rsc/ 외부에 존재 금지
find . -name "plugin-registry.ts" \
  | grep -v "apps/services"

# ── 플러그인 계약 위치 ────────────────────────────────────────────

# 플러그인 인터페이스(DocumentViewerPlugin 등)는 features/* 에 정의
# plugins/*가 직접 플러그인 인터페이스를 재정의 금지
grep -rn "interface.*Plugin" \
  plugins/ --include="*.ts" | grep -v "implements\|extends"

# ── design-editor Client Component 경계 ──────────────────────────

# DesignEditorBlock은 반드시 'use client' 포함
grep -rn "DesignEditorBlock" \
  plugins/design-editor --include="*.tsx" \
  | xargs grep -L "'use client'"
```

---

## 10. 구현 로드맵

### Phase 1 — document-viewer 플러그인 (즉시)

```
목표: dashboard doc-viewer 패널에 실제 데이터 기반 rich 렌더링 적용.

작업:
  plugins/document-viewer/                          신규
    ├── index.ts
    ├── plugin.ts                                   DocumentViewerPlugin 구현
    ├── transforms/candidate-marker.ts              미션 후보 보강
    └── renderers/                                  dashboard-slots.tsx DocBlockRow 이전
        ├── HeadingBlock.tsx
        ├── CalloutBlock.tsx
        ├── TodoBlock.tsx
        ├── MetaBlock.tsx
        └── CodeBlock.tsx

  features/workspace-model/application/ports/outbound/
    └── viewer-settings-reader.ts                   신규 포트

  features/workspace-model/adapters/inbound/rsc/index.tsx
    └── WorkspaceRscDependencies에 viewerSettingsReader + viewerPluginRegistry 추가
    └── DashboardDocumentViewerServer 3단계 파이프라인 적용

  apps/services/workspace-api/rsc/
    ├── plugin-registry.ts                          신규: document-viewer 등록
    └── entry.rsc.tsx                               viewerSettingsReader stub + 레지스트리 주입
```

### Phase 2 — report.rsc 서버 + report-viewer 플러그인 (share 페이지 구현 시)

```
목표: share 페이지에 줌/코멘트 기능을 갖춘 리포트 뷰어 구현.

작업:
  apps/services/report/rsc/                         신규 RSC 서버 (port 13004)
    ├── vite.config.ts                              workspace.rsc와 동일 패턴
    ├── entry.rsc.tsx
    └── plugin-registry.ts

  plugins/report-viewer/                            신규
    ├── plugin.ts
    ├── transforms/comment-anchor-injector.ts
    └── renderers/
        ├── ReportSectionBlock.tsx
        ├── ReportTableRow.tsx
        ├── AiCommentBlock.tsx
        └── ZoomShell.tsx                           'use client'
```

### Phase 3 — design-editor 플러그인 (디자인 편집 기능 구현 시)

```
목표: share 페이지 리포트 내 디자인 시안을 GrapesJS로 편집 가능하게 전환.

작업:
  plugins/design-editor/                            신규
    ├── index.ts
    ├── manifest.ts
    ├── plugin.ts
    ├── transforms/grapesjs-data-mapper.ts          HTML → GrapesJS 프로젝트 데이터
    └── renderers/
        └── DesignEditorBlock.tsx                   'use client' + @grapesjs/studio-sdk

  apps/services/report/rsc/plugin-registry.ts       design-editor 등록 추가
```

### Phase 4 — Plugin SDK + 사용자 조합형 UI (장기)

```
목표: 플러그인 개발자 경험 개선 + 사용자가 직접 레이아웃과 플러그인을 구성하는 기능 구현.

작업:
  engine/plugin-sdk/                                신규
    ├── index.ts
    ├── manifest.ts                                 defineManifest() 타입 안전 빌더
    ├── events.ts                                   dispatchPluginEvent(), usePluginEvent()
    ├── config/
    │   ├── schema-form.tsx                         PluginConfigForm (configSchema → React 폼)
    │   └── use-plugin-config.ts                    usePluginConfig(pluginId) hook
    ├── server/
    │   ├── context.ts                              createPluginContext(), parsePluginConfig()
    │   ├── slot-endpoint.ts                        createSlotEndpoint() URL 빌더
    │   └── service-registry.ts                     신규: ServiceContract 레지스트리 + 호환성 검증
    └── testing/
        ├── mock-data.ts                            createMockOverview(), createMockBlock()
        └── pipeline-harness.ts                     testTransform(), testPipeline()

  engine/plugin-manifest.ts                         신규: PluginManifest, ConfigSchema, PluginServiceInterface 타입
  engine/service-contract.ts                        신규: ServiceContract, ServiceViewContract 타입

  apps/services/workspace-api/rsc/service-contract.ts   신규: workspace.rsc 서비스 계약 구현체
  apps/services/report/rsc/service-contract.ts      신규: report.rsc 서비스 계약 구현체 (예정)

  plugins/document-viewer/manifest.ts               신규
  plugins/report-viewer/manifest.ts                 신규
  plugins/design-editor/manifest.ts                 신규

  apps/web/react/src/lib/rsc/PluginSlot.tsx         신규: 범용 슬롯 컴포넌트
  apps/web/react/src/stores/useWorkspaceUiStore.ts
    └── activePluginIds[] → slotPluginMap + pluginConfigMap 확장

  apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx
    └── PluginConfigForm 통합: configSchema 기반 설정 폼 자동 생성
```

---

## 11. 아키텍처 결정

| # | 결정 | 내용 | 상태 |
|---|---|---|---|
| AD-19 | 플러그인 레이어 도입 | `plugins/` = features 계약 구현체. composition root(apps/services/*/rsc/)에서만 등록. features/*는 plugins/* 미인지 | 확정 |
| AD-20 | 플러그인 계약 소유 | 플러그인 인터페이스는 features/*에 정의. 구현체는 plugins/*. 등록은 apps/services/*/rsc/ | 확정 |
| AD-21 | 3단계 데코레이터 파이프라인 | transform(async) → renderers(merge) → wrapViewer. 모든 RSC entry에서 동일 패턴 | 확정 |
| AD-22 | 서비스-플러그인 소속 원칙 | 플러그인은 자신의 데이터 도메인을 소유한 RSC 서비스에 등록. 데이터 없는 서비스에 외부 호출로 플러그인 주입 금지 | 확정 |
| AD-23 | design-editor Client 경계 | GrapesJS SDK는 브라우저 전용. DesignEditorBlock은 Client Component. 플러그인 파이프라인(transform·wrapViewer)은 서버에 유지 | 확정 |
| AD-24 | 플러그인 활성화 초기 전략 | Phase 1은 overview.source 기반 자동 유도(stub). Phase 2는 팀별 설정 서비스로 교체. 포트 계약은 Phase 1부터 정의 | 확정 |
| AD-25 | 플러그인 매니페스트 | 각 플러그인이 `manifest.ts`에서 `compatibleSlots`, `configSchema`, `dependencies`를 선언. `engine/plugin-manifest.ts`에 타입 정의, `plugins/*/manifest.ts`에 구현 | 확정 |
| AD-26 | Plugin SDK 위치 | `engine/plugin-sdk/`에 위치. 도메인 독립적 유틸리티만 포함. 도메인 계약 타입(DocumentViewerPlugin 등)에는 의존하지 않음 | 확정 |
| AD-27 | 플러그인 이벤트 버스 | SDK가 제공하는 타입 안전 CustomEvent 래퍼(`dispatchPluginEvent`, `usePluginEvent`). 클라이언트 전용. 서버 컴포넌트에서 사용 불가 | 확정 |
| AD-28 | configSchema 기반 자동 폼 | 플러그인 개발자가 설정 UI를 직접 작성하지 않음. `PluginConfigForm`이 `configSchema`를 읽어 토글·셀렉트·숫자 필드를 자동 생성 | 확정 |
| AD-29 | slotPluginMap 전환 | `activePluginIds[]` → `slotPluginMap: Record<slotId, pluginId>`. `activePluginIds`는 파생값. `PluginSlot`이 슬롯 ID를 키로 플러그인을 조회 | 예정 |
| AD-30 | createSlotEndpoint() | URL 빌더가 플러그인 설정값을 `base64(JSON)` 형식으로 URL에 포함. 설정 항목 증가 시 서버 저장 방식으로 마이그레이션 | 예정 |
| AD-31 | ServiceContract 타입 정의 | `engine/service-contract.ts`에 `ServiceContract`, `ServiceViewContract` 타입 정의. 각 RSC 서비스는 자신의 `service-contract.ts`에 뷰·파라미터·데이터 타입 목록을 선언 | 확정 |
| AD-32 | PluginManifest serviceInterface 추가 | 플러그인이 `serviceInterface`에 연결 서비스·사용 뷰·데이터 타입·작업 목록을 선언. 플러그인 등록 시점 호환성 검증과 자동 문서화의 기반 | 예정 |

---

## 12. 플러그인 매니페스트 시스템

### 12-1. PluginManifest 타입

플러그인이 자신을 설명하는 메타데이터. 도메인에 독립적인 위치에 정의한다.

```
engine/plugin-manifest.ts
```

```typescript
export type ConfigFieldSchema =
  | { type: 'boolean'; default: boolean; label: string }
  | { type: 'select';  default: string;  label: string; options: { value: string; label: string }[] }
  | { type: 'number';  default: number;  label: string; min?: number; max?: number };

export type ConfigSchema = Record<string, ConfigFieldSchema>;

// 플러그인이 의존하는 서비스 인터페이스 선언
export interface PluginServiceInterface {
  serviceId:   string;        // 연결 대상 RSC 서비스 ('workspace.rsc' | 'report.rsc')
  views:       string[];      // 이 플러그인이 처리하는 뷰 ID 목록
  dataTypes:   string[];      // 플러그인이 변환·소비하는 도메인 뷰 타입 이름
  operations?: string[];      // transform 단계에서 수행하는 작업 목록 (문서화 목적)
}

// TConfig 인수로 configSchema와 설정값 타입이 연결된다
export interface PluginManifest<TConfig extends ConfigSchema = ConfigSchema> {
  id:               string;
  name:             string;
  version:          string;
  compatibleSlots:  string[];               // 이 플러그인이 채울 수 있는 슬롯 ID
  requiredService:  string;                 // 데이터 소스 RSC 서비스 식별자
  serviceInterface: PluginServiceInterface; // 서비스 인터페이스 의존 선언
  dependencies?:    string[];               // 선행 활성화가 필요한 플러그인 ID
  configSchema?:    TConfig;                // 사용자 설정 가능한 옵션
}

// configSchema로부터 설정값 타입 자동 추론
export type InferPluginConfig<T extends PluginManifest> =
  T extends PluginManifest<infer C>
    ? { [K in keyof C]: C[K] extends { type: 'boolean' } ? boolean
                      : C[K] extends { type: 'number' }  ? number
                      : string }
    : never;
```

### 12-2. 각 플러그인 매니페스트 예시

```typescript
// plugins/document-viewer/manifest.ts
import { defineManifest } from '@collab/plugin-sdk';

export const documentViewerManifest = defineManifest({
  id:              'document-viewer',
  name:            'Document Viewer',
  version:         '1.0.0',
  compatibleSlots: ['doc-viewer'],
  requiredService: 'workspace.rsc',
  serviceInterface: {
    serviceId:  'workspace.rsc',
    views:      ['viewer'],
    dataTypes:  ['WorkspaceDashboardOverviewView'],
    operations: ['candidateMarkerTransform', 'sourceNormalization'],
  },
  dependencies:    [],
  configSchema: {
    showCandidateBadge: { type: 'boolean', default: true,  label: '미션 후보 배지 표시' },
    highlightSource:    { type: 'boolean', default: true,  label: '문서 출처 강조' },
    defaultZoom:        {
      type: 'select', default: '100', label: '기본 줌 수준',
      options: [
        { value: '75',  label: '75%'  },
        { value: '100', label: '100%' },
        { value: '125', label: '125%' },
      ],
    },
  },
});
```

```typescript
// plugins/report-viewer/manifest.ts
export const reportViewerManifest = defineManifest({
  id:              'report-viewer',
  name:            'Report Viewer',
  version:         '1.0.0',
  compatibleSlots: ['report-content'],
  requiredService: 'report.rsc',
  serviceInterface: {
    serviceId:  'report.rsc',
    views:      ['share'],
    dataTypes:  ['ReportShareView'],
    operations: ['commentAnchorInjection', 'reviewerStatusEnrichment', 'traceEvidenceMerge'],
  },
  dependencies:    [],
  configSchema: {
    defaultZoom:      { type: 'number',  default: 1.0,    label: '기본 줌 배율', min: 0.35, max: 1.6 },
    showCommentPanel: { type: 'boolean', default: true,   label: '코멘트 패널 표시' },
    reviewerAvatars:  { type: 'boolean', default: true,   label: '리뷰어 아바타 표시' },
  },
});
```

```typescript
// plugins/design-editor/manifest.ts
export const designEditorManifest = defineManifest({
  id:              'design-editor',
  name:            'Design Editor',
  version:         '1.0.0',
  compatibleSlots: ['design-mockup'],
  requiredService: 'report.rsc',
  serviceInterface: {
    serviceId:  'report.rsc',
    views:      ['share'],
    dataTypes:  ['ReportShareView', 'DesignOptionView'],
    operations: ['grapesjsDataMapping', 'designStateEnrichment', 'commentAnchorBinding'],
  },
  dependencies:    ['report-viewer'],    // report-viewer 없이는 동작 불가
  configSchema: {
    autoSave:    { type: 'boolean', default: true, label: '자동 저장' },
    gridVisible: { type: 'boolean', default: false, label: '그리드 표시' },
  },
});
```

### 12-3. 매니페스트의 세 가지 소비처

**설정 UI (`PluginsPanel`)**: `configSchema`를 읽어 플러그인별 설정 폼을 자동 생성한다. 플러그인 개발자가 별도 설정 컴포넌트를 작성하지 않아도 된다.

**슬롯-플러그인 바인딩**: `compatibleSlots`를 읽어 특정 슬롯에 배치 가능한 플러그인 목록을 필터링한다. 사용자가 슬롯에 호환되지 않는 플러그인을 배치하는 것을 방지한다.

**의존성 해결**: `dependencies`를 읽어 플러그인 활성화 순서를 결정하고, 의존 플러그인이 비활성화된 경우 경고를 표시한다. `design-editor`가 `report-viewer` 없이 활성화되면 설정 UI가 경고를 내보낸다.

**서비스 인터페이스 검증**: `serviceInterface`를 읽어 플러그인이 요구하는 서비스·뷰·데이터 타입이 실제 서비스 계약(`ServiceContract`)에 존재하는지 등록 시점에 검증한다. 섹션 15에서 상세 설명한다.

---

## 13. Plugin SDK (`@collab/plugin-sdk`)

### 13-1. 패키지 위치와 역할

```
engine/plugin-sdk/          → @collab/plugin-sdk
```

플러그인 개발자가 도메인 내부를 알 필요 없이 플러그인을 작성·테스트할 수 있도록 돕는 도구 모음이다. 도메인 의존 타입(`DocumentViewerPlugin` 등)을 감추고 개발자에게 필요한 인터페이스만 노출한다.

SDK가 제공하는 네 가지 영역:

```
1. 타입 유틸리티   — defineManifest(), InferPluginConfig<>
2. 이벤트 버스     — dispatchPluginEvent(), usePluginEvent()
3. 설정 UI 생성   — PluginConfigForm, usePluginConfig()
4. 테스트 헬퍼    — createMockOverview(), testPipeline()
```

### 13-2. 패키지 구조

```
engine/plugin-sdk/
  index.ts                      공개 API 진입점
  manifest.ts                   defineManifest() + InferPluginConfig<>
  events.ts                     PluginEventMap + 이벤트 버스 함수
  config/
    schema-form.tsx             <PluginConfigForm manifest={...} />
    use-plugin-config.ts        usePluginConfig(pluginId) — Client Component용 hook
  server/
    context.ts                  createPluginContext(), parsePluginConfig()
    slot-endpoint.ts            createSlotEndpoint()
  testing/
    mock-data.ts                createMockOverview(), createMockBlock()
    pipeline-harness.ts         testTransform(), testRenderers(), testPipeline()
    setup.ts                    Vitest setup (jsdom 등 환경 초기화)
```

### 13-3. defineManifest() — 타입 안전 빌더

```typescript
// engine/plugin-sdk/manifest.ts

export function defineManifest<T extends ConfigSchema>(
  manifest: PluginManifest<T>,
): PluginManifest<T> {
  return manifest;  // 런타임은 identity, 컴파일 타임에 T를 고정
}
```

`defineManifest`를 통하면 `configSchema`의 키와 타입이 `InferPluginConfig<>` 추론으로 연결된다:

```typescript
const manifest = defineManifest({
  id: 'document-viewer',
  configSchema: {
    showCandidateBadge: { type: 'boolean', default: true, label: '...' },
    defaultZoom:        { type: 'select',  default: '100', label: '...', options: [...] },
  },
});

type Config = InferPluginConfig<typeof manifest>;
// Config = { showCandidateBadge: boolean; defaultZoom: string }
// ↑ configSchema로부터 자동 추론. 타입 선언 불필요.
```

`transformOverview`에서 설정값에 접근할 때 타입 안전성이 보장된다:

```typescript
// plugins/document-viewer/plugin.ts

async transformOverview(overview, ctx) {
  // ctx.config는 Record<string, unknown>이지만
  // InferPluginConfig로 캐스팅하면 타입이 확정된다
  const config = ctx.config as InferPluginConfig<typeof documentViewerManifest>;
  const showBadge = config.showCandidateBadge;  // boolean — 타입 안전
  return showBadge ? candidateMarkerTransform(overview, ctx) : overview;
}
```

### 13-4. 이벤트 버스

플러그인 간 통신은 Browser CustomEvent를 사용한다. SDK가 타입 안전 래퍼를 제공한다.

```typescript
// engine/plugin-sdk/events.ts

// 시스템 전체에서 발행될 수 있는 플러그인 이벤트 목록
// 플러그인 추가 시 이 타입 맵에 항목을 추가한다
export type PluginEventMap = {
  'plugin:report-viewer:section-focused': { sectionId: string; anchor: string };
  'plugin:design-editor:option-selected': { designId: string; optionKey: string };
  'plugin:report-viewer:comment-added':   { goalId: string; commentId: string };
  'plugin:document-viewer:block-focused': { blockId: string; blockType: string };
};

export function dispatchPluginEvent<K extends keyof PluginEventMap>(
  event:  K,
  detail: PluginEventMap[K],
): void {
  window.dispatchEvent(new CustomEvent(event, { detail, bubbles: false }));
}

export function onPluginEvent<K extends keyof PluginEventMap>(
  event:   K,
  handler: (detail: PluginEventMap[K]) => void,
): () => void {
  const listener = (e: Event) =>
    handler((e as CustomEvent<PluginEventMap[K]>).detail);
  window.addEventListener(event, listener);
  return () => window.removeEventListener(event, listener);
}

// React Client Component 전용 hook
export function usePluginEvent<K extends keyof PluginEventMap>(
  event:   K,
  handler: (detail: PluginEventMap[K]) => void,
): void {
  useEffect(() => onPluginEvent(event, handler), []);
}
```

**발행 예시 — report-viewer 섹션 클릭**:

```tsx
// plugins/report-viewer/client/ReportSectionHeader.tsx
'use client';
import { dispatchPluginEvent } from '@collab/plugin-sdk';

export function ReportSectionHeader({ section }: { section: ReportSectionView }) {
  return (
    <header
      className="plugin-report-viewer__section-header"
      onClick={() =>
        dispatchPluginEvent('plugin:report-viewer:section-focused', {
          sectionId: section.id,
          anchor:    section.anchor,
        })
      }
    >
      {section.title}
    </header>
  );
}
```

**수신 예시 — design-editor 연동**:

```tsx
// plugins/design-editor/renderers/DesignEditorBlock.tsx
'use client';
import { usePluginEvent } from '@collab/plugin-sdk';

export function DesignEditorBlock({ block }: { block: DesignBlockView }) {
  const editorRef = useRef<HTMLDivElement>(null);

  // report-viewer에서 섹션이 포커스될 때 연결된 시안으로 스크롤
  usePluginEvent('plugin:report-viewer:section-focused', ({ sectionId }) => {
    if (block.linkedSectionId === sectionId) {
      editorRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  return <div ref={editorRef} className="plugin-design-editor__block">...</div>;
}
```

### 13-5. PluginConfigForm — 자동 설정 폼

플러그인 개발자가 `configSchema`를 정의하면 `PluginsPanel`에서 설정 UI가 자동 생성된다. 개발자가 별도 설정 컴포넌트를 작성하지 않아도 된다.

```tsx
// engine/plugin-sdk/config/schema-form.tsx

export function PluginConfigForm({
  manifest,
  value,
  onChange,
}: {
  manifest: PluginManifest;
  value:    Record<string, unknown>;
  onChange: (key: string, next: unknown) => void;
}) {
  if (!manifest.configSchema) return null;

  return (
    <>
      {Object.entries(manifest.configSchema).map(([key, schema]) => (
        <div key={key} className="stm-row">
          <div className="stm-row-meta">
            <div className="stm-row-label">{schema.label}</div>
          </div>

          {schema.type === 'boolean' && (
            <button
              type="button"
              role="switch"
              aria-checked={(value[key] as boolean) ?? schema.default}
              className="sp-toggle"
              data-on={((value[key] as boolean) ?? schema.default) ? '1' : '0'}
              onClick={() => onChange(key, !((value[key] as boolean) ?? schema.default))}
            >
              <i />
            </button>
          )}

          {schema.type === 'select' && (
            <select
              className="sp-field"
              value={(value[key] as string) ?? schema.default}
              onChange={e => onChange(key, e.target.value)}
            >
              {schema.options.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          )}

          {schema.type === 'number' && (
            <input
              className="sp-field"
              type="number"
              min={schema.min}
              max={schema.max}
              value={(value[key] as number) ?? schema.default}
              onChange={e => onChange(key, Number(e.target.value))}
            />
          )}
        </div>
      ))}
    </>
  );
}
```

`PluginsPanel`에서 각 활성 플러그인에 대해 이 컴포넌트를 렌더하면 설정 UI가 완성된다:

```tsx
// apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx (확장)

import { PluginConfigForm } from '@collab/plugin-sdk';
import { documentViewerManifest } from '@collab/plugin-document-viewer/manifest';

const MANIFESTS = { 'document-viewer': documentViewerManifest, ... };

{activePluginIds.map(pluginId => {
  const manifest = MANIFESTS[pluginId];
  if (!manifest?.configSchema) return null;
  return (
    <PluginConfigForm
      key={pluginId}
      manifest={manifest}
      value={pluginConfigMap[pluginId] ?? {}}
      onChange={(key, val) => {
        setPluginConfig(pluginId, key, val);
        announcePluginsSaved();
      }}
    />
  );
})}
```

### 13-6. 서버 유틸리티

**parsePluginConfig()** — RSC 서버에서 URL의 `pluginConfig` 파라미터를 디코딩한다:

```typescript
// engine/plugin-sdk/server/context.ts

export function parsePluginConfig(
  searchParams: URLSearchParams,
): Record<string, unknown> {
  const raw = searchParams.get('pluginConfig');
  if (!raw) return {};
  try { return JSON.parse(atob(raw)) as Record<string, unknown>; }
  catch { return {}; }
}
```

**createSlotEndpoint()** — URL을 직접 문자열로 조합하는 대신 타입 안전한 빌더를 사용한다:

```typescript
// engine/plugin-sdk/server/slot-endpoint.ts

export function createSlotEndpoint({
  service, view, teamId, pluginId, pluginConfig,
}: {
  service:       'workspace.rsc' | 'report.rsc';
  view:          string;
  teamId:        string;
  pluginId?:     string;
  pluginConfig?: Record<string, unknown>;
}): string {
  const base   = service === 'workspace.rsc' ? '/workspace.rsc' : '/report.rsc';
  const params = new URLSearchParams({ view, teamId });
  if (pluginId) params.set('plugin', pluginId);
  if (pluginConfig && Object.keys(pluginConfig).length > 0) {
    params.set('pluginConfig', btoa(JSON.stringify(pluginConfig)));
  }
  return `${base}?${params}`;
}
```

`document-panels.rsc.tsx`는 하드코딩된 URL 조합 대신 이 함수를 사용한다:

```tsx
// 현재 (하드코딩)
endpoint={`/workspace.rsc?view=viewer&teamId=${...}&plugins=${...}`}

// 개선 (SDK 사용)
endpoint={createSlotEndpoint({
  service:      'workspace.rsc',
  view:         'viewer',
  teamId,
  pluginId:     slotPluginMap['doc-viewer'],
  pluginConfig: pluginConfigMap['document-viewer'],
})}
```

### 13-7. 테스트 유틸리티

플러그인의 각 단계를 RSC 서버 없이 단위 테스트할 수 있다.

```typescript
// engine/plugin-sdk/testing/mock-data.ts

export function createMockOverview(
  overrides?: Partial<WorkspaceDashboardOverviewView>,
): WorkspaceDashboardOverviewView { /* ... */ }

export function createMockBlock(
  overrides?: Partial<DashboardDocumentBlockView>,
): DashboardDocumentBlockView { /* ... */ }
```

```typescript
// engine/plugin-sdk/testing/pipeline-harness.ts

// 단일 플러그인의 transform 단계 테스트
export async function testTransform(
  plugin:   DocumentViewerPlugin,
  overview: WorkspaceDashboardOverviewView,
  ctx?:     Partial<PluginContext>,
): Promise<WorkspaceDashboardOverviewView> {
  if (!plugin.transformOverview) return overview;
  return plugin.transformOverview(overview, { teamId: 'test-team', config: {}, ...ctx });
}

// 전체 파이프라인 (여러 플러그인 조합) 테스트
export async function testPipeline(
  plugins:  DocumentViewerPlugin[],
  overview: WorkspaceDashboardOverviewView,
): Promise<{
  enriched:  WorkspaceDashboardOverviewView;
  renderers: Partial<Record<string, BlockRenderer>>;
}> {
  let enriched = overview;
  const ctx: PluginContext = { teamId: overview.teamId, config: {} };
  for (const p of plugins) {
    if (p.transformOverview) enriched = await p.transformOverview(enriched, ctx);
  }
  const renderers: Partial<Record<string, BlockRenderer>> = {};
  for (const p of plugins) {
    if (p.blockRenderers) Object.assign(renderers, p.blockRenderers);
  }
  return { enriched, renderers };
}
```

**플러그인 단위 테스트 작성 예시**:

```typescript
// plugins/document-viewer/plugin.test.ts
import { describe, it, expect } from 'vitest';
import { createMockOverview, createMockBlock, testTransform, testPipeline }
  from '@collab/plugin-sdk/testing';
import { documentViewerPlugin } from './plugin';

describe('document-viewer: transform', () => {
  it('후보 블록 수를 정확히 계산한다', async () => {
    const overview = createMockOverview({
      activeDocument: {
        ...createMockOverview().activeDocument,
        candidateCount: 0,
        blocks: [
          createMockBlock({ type: 'todo', candidate: true }),
          createMockBlock({ type: 'todo', candidate: true }),
          createMockBlock({ type: 'todo', candidate: false }),
        ],
      },
    });
    const enriched = await testTransform(documentViewerPlugin, overview);
    expect(enriched.activeDocument.candidateCount).toBe(2);
  });

  it('blocks가 없으면 overview를 변경하지 않는다', async () => {
    const overview = createMockOverview();  // blocks: []
    const enriched = await testTransform(documentViewerPlugin, overview);
    expect(enriched).toEqual(overview);
  });
});

describe('document-viewer: renderers', () => {
  it('모든 블록 타입에 렌더러가 등록되어 있다', () => {
    const { renderers } = documentViewerPlugin.blockRenderers ?? {};
    // blockRenderers에 직접 접근해서 검증
    expect(documentViewerPlugin.blockRenderers?.['h1']).toBeDefined();
    expect(documentViewerPlugin.blockRenderers?.['todo']).toBeDefined();
    expect(documentViewerPlugin.blockRenderers?.['callout']).toBeDefined();
    expect(documentViewerPlugin.blockRenderers?.['code']).toBeDefined();
  });
});

describe('파이프라인: 두 플러그인 조합', () => {
  it('렌더러 병합에서 나중 플러그인이 이긴다', async () => {
    const overridePlugin = {
      id: 'test-override',
      blockRenderers: { h1: () => <span>override</span> },
    };
    const { renderers } = await testPipeline(
      [documentViewerPlugin, overridePlugin],
      createMockOverview(),
    );
    expect(renderers['h1']).toBe(overridePlugin.blockRenderers.h1);
  });
});
```

---

## 14. 사용자 조합형 UI (장기 설계)

### 14-1. 활성화 모델 전환

현재 `activePluginIds: string[]`는 "어떤 플러그인이 켜져 있는가"만 나타낸다.
장기 목표는 "어떤 슬롯에 어떤 플러그인이 배치되어 있는가"로 의미를 확장하는 것이다.

```
현재                               장기
─────────────────────────────      ──────────────────────────────────────
activePluginIds: string[]          slotPluginMap: Record<slotId, pluginId>
                                   pluginConfigMap: Record<pluginId, config>
```

`activePluginIds`는 `slotPluginMap`에서 자동 파생된다:

```typescript
// slotPluginMap: { 'doc-viewer': 'document-viewer', 'report-content': 'report-viewer' }
// activePluginIds: ['document-viewer', 'report-viewer']  ← 파생값, 직접 저장하지 않음
get activePluginIds(): string[] {
  return [...new Set(Object.values(this.slotPluginMap))];
}
```

이 전환으로 "슬롯 A에는 플러그인 X, 슬롯 B에는 플러그인 Y"라는 사용자 설정이 가능해진다.

### 14-2. PluginSlot — 범용 슬롯 컴포넌트

현재 `DocumentViewerSlot`, `MissionPoolSlot` 등이 개별적으로 정의되어 있다.
장기적으로 범용 `PluginSlot`으로 통합한다.

```tsx
// apps/web/react/src/lib/rsc/PluginSlot.tsx

export function PluginSlot({
  slotId,
  service,
  view,
  teamId,
}: {
  slotId:  string;
  service: 'workspace.rsc' | 'report.rsc';
  view:    string;
  teamId:  string;
}) {
  const pluginId     = useWorkspaceUiStore(s => s.slotPluginMap[slotId]);
  const pluginConfig = useWorkspaceUiStore(s =>
    s.pluginConfigMap[pluginId ?? ''] ?? {}
  );

  if (!pluginId) return null;   // Additive 의도: 플러그인 없으면 슬롯 미존재

  const endpoint = createSlotEndpoint({ service, view, teamId, pluginId, pluginConfig });

  const Slot = withSlotBoundary({
    slotId,
    loadingLabel: '불러오는 중...',
    errorTitle:   '슬롯을 불러오지 못했습니다',
    errorDetail:  '다시 시도하거나 관리자에게 문의하세요.',
  })((_: { teamId: string }) => <RemoteSlot endpoint={endpoint} />);

  return <Slot teamId={teamId} />;
}
```

`PluginSlot`이 도입되면 대시보드 페이지는 단순화된다:

```tsx
// apps/web/react/src/pages/dashboard/index.tsx (장기)

export default function DashboardPage() {
  const { activeTeamId } = useTeamSelection();
  return (
    <DashboardBoard slots={createDashboardSlots(DASHBOARD_PLACEHOLDER, {
      'doc-viewer':  <PluginSlot slotId="doc-viewer"  service="workspace.rsc" view="viewer"    teamId={activeTeamId} />,
      'docs-board':  <PluginSlot slotId="docs-board"  service="workspace.rsc" view="documents" teamId={activeTeamId} />,
      'pool':        <MissionPoolSlot  teamId={activeTeamId} />,   // RSC 전용 슬롯은 기존 유지
      'mine':        <ActiveMissionSlot teamId={activeTeamId} />,
    })} />
  );
}
```

### 14-3. 사용자 정의 레이아웃 (LayoutComposer)

최종 목표는 사용자가 UI를 직접 구성하는 편집 인터페이스다.

```
사용자가 LayoutComposer에서 패널 배치·플러그인 할당 변경
  →  useWorkspaceUiStore.assignPlugin('doc-viewer', 'document-viewer')
  →  POST /workspace-admin/layout { slots: [{ slotId, pluginId, pluginConfig, position }] }
  →  clearSlotCache('/workspace.rsc')
  →  dispatchEvent('collab:plugins-changed')
     → App remount → 새 PluginSlot 렌더링 → 업데이트된 슬롯 구성 반영
```

서버에 저장되는 사용자 레이아웃 구성:

```typescript
interface UserWorkspaceConfig {
  workspaceId: string;
  teamId:      string;
  slots: {
    slotId:       string;
    pluginId:     string;
    pluginConfig: Record<string, unknown>;
    position?:    { row: number; col: number; colSpan?: number };
  }[];
}
```

이 구성을 앱 부팅 시 로드해 `slotPluginMap`과 `pluginConfigMap`을 초기화하면,
사용자마다 다른 레이아웃이 서버에서 복원된다.

### 14-4. 플러그인 개발자 워크플로우 (완성 상태)

Phase 4까지 완료됐을 때 새로운 플러그인을 만드는 흐름:

```
1. plugins/my-plugin/ 디렉터리 생성

2. manifest.ts 작성
   defineManifest({ id, compatibleSlots, configSchema, ... })

3. transforms/ 작성
   async function myTransform(overview, ctx) { ... }
   ctx.config에서 사용자 설정값 읽기 가능

4. renderers/ 작성
   각 블록 타입별 React 컴포넌트 (서버 컴포넌트 또는 Client Component)
   Client Component가 필요하면 'use client' 추가

5. client/ 작성 (인터랙션이 필요한 경우)
   'use client' + usePluginEvent(), dispatchPluginEvent() 사용

6. plugin.ts 작성
   DocumentViewerPlugin 구현: transformOverview, blockRenderers, wrapViewer

7. plugin.test.ts 작성
   createMockOverview(), testTransform(), testPipeline() 사용
   RSC 서버 없이 단위 테스트

8. plugin-registry.ts에 등록
   apps/services/*/rsc/plugin-registry.ts에 한 줄 추가

9. PluginsPanel에서 토글
   manifest의 compatibleSlots가 일치하는 슬롯에 자동 배치 가능
   configSchema가 있으면 설정 UI 자동 생성
```

플러그인 작성자가 알아야 하는 것은 `DocumentViewerPlugin` 인터페이스와 `@collab/plugin-sdk`뿐이다.
RSC 서버 내부, 캐시 무효화, 이벤트 버스 구현 세부사항은 SDK가 추상화한다.

---

## 15. 서비스 인터페이스 계약 (Service Interface Contract)

### 15-1. 개요

플러그인 매니페스트의 `requiredService`는 "어느 서비스가 필요한가"만 선언한다.
`serviceInterface`는 한 단계 더 나아가 "그 서비스의 어떤 뷰와 데이터 타입을 사용하는가"를 명시한다.

이 두 레이어가 분리된 이유는 명확하다. `requiredService`는 런타임 라우팅 정보(어느 RSC 서버로 요청을 보낼지)이고, `serviceInterface`는 설계 시점 계약(플러그인이 서비스에서 무엇을 기대하는지)이다.

서비스 인터페이스 계약 시스템은 두 가지 목적을 가진다.

**플러그인 개발 계약**: 플러그인 작성자가 서비스 내부 구현을 열지 않아도 어떤 뷰 ID가 존재하고 어떤 데이터 타입을 받는지 `ServiceContract` 하나로 파악할 수 있다.

**호환성 검증**: 플러그인이 요구하는 뷰·데이터 타입이 실제 서비스 계약에 존재하는지 등록 시점(`plugin-registry.ts` 초기화)에 검증한다. 없으면 등록 실패로 처리해 런타임 오류 전에 문제를 감지한다.

### 15-2. ServiceContract 타입 정의

```typescript
// engine/service-contract.ts

export interface ServiceViewContract {
  viewId:       string;                                               // URL 파라미터 view=<viewId>
  params:       Record<string, 'string' | 'string?' | 'number' | 'boolean'>;
  provides:     string;                                               // 뷰가 반환하는 도메인 타입 이름
  description?: string;
}

export interface ServiceContract {
  serviceId: string;          // 'workspace.rsc' | 'report.rsc'
  port:      number;          // 개발 환경 포트
  basePath:  string;          // URL base path ('/workspace.rsc')
  views:     ServiceViewContract[];
}
```

`ServiceContract`는 서비스가 "무엇을 제공하는가"를 선언하고, `PluginServiceInterface`는 플러그인이 "무엇을 소비하는가"를 선언한다. 두 선언의 교집합을 검증하는 것이 `validatePluginInterface()`이다.

### 15-3. workspace.rsc 서비스 계약

```typescript
// apps/services/workspace-api/rsc/service-contract.ts

import type { ServiceContract } from '@collab/engine/service-contract';

export const WORKSPACE_RSC_CONTRACT: ServiceContract = {
  serviceId: 'workspace.rsc',
  port:      13002,
  basePath:  '/workspace.rsc',
  views: [
    {
      viewId:      'viewer',
      params:      { teamId: 'string', plugins: 'string?', pluginConfig: 'string?' },
      provides:    'WorkspaceDashboardOverviewView',
      description: '활성 문서 뷰어 — 블록 렌더링 + 플러그인 파이프라인',
    },
    {
      viewId:      'documents',
      params:      { teamId: 'string' },
      provides:    'WorkspaceDashboardDocumentListView',
      description: '문서 목록 패널',
    },
    {
      viewId:      'pool',
      params:      { teamId: 'string' },
      provides:    'WorkspaceMissionPoolView',
      description: '미션 풀 패널',
    },
    {
      viewId:      'mine',
      params:      { teamId: 'string' },
      provides:    'WorkspaceActiveMissionView',
      description: '내 활성 미션 패널',
    },
  ],
};
```

### 15-4. report.rsc 서비스 계약 (예정)

```typescript
// apps/services/report/rsc/service-contract.ts

import type { ServiceContract } from '@collab/engine/service-contract';

export const REPORT_RSC_CONTRACT: ServiceContract = {
  serviceId: 'report.rsc',
  port:      13004,
  basePath:  '/report.rsc',
  views: [
    {
      viewId:      'share',
      params:      { teamId: 'string', reportId: 'string', plugins: 'string?', pluginConfig: 'string?' },
      provides:    'ReportShareView',
      description: '리포트 공유 뷰 — 섹션·코멘트·디자인 시안',
    },
    {
      viewId:      'summary',
      params:      { reportId: 'string' },
      provides:    'ReportSummaryView',
      description: '리포트 요약 패널',
    },
  ],
};
```

### 15-5. 서비스 계약 레지스트리 + 호환성 검증

```typescript
// engine/plugin-sdk/server/service-registry.ts

import type { ServiceContract } from '@collab/engine/service-contract';
import type { PluginManifest }  from '@collab/engine/plugin-manifest';

const SERVICE_REGISTRY = new Map<string, ServiceContract>();

export function registerServiceContract(contract: ServiceContract): void {
  SERVICE_REGISTRY.set(contract.serviceId, contract);
}

export function getServiceContract(serviceId: string): ServiceContract | undefined {
  return SERVICE_REGISTRY.get(serviceId);
}

export interface PluginInterfaceValidationResult {
  valid:  boolean;
  errors: string[];
}

export function validatePluginInterface(
  manifest: PluginManifest,
): PluginInterfaceValidationResult {
  const { serviceInterface } = manifest;
  const contract = getServiceContract(serviceInterface.serviceId);

  if (!contract) {
    return {
      valid:  false,
      errors: [`서비스 '${serviceInterface.serviceId}'가 레지스트리에 등록되어 있지 않습니다`],
    };
  }

  const contractViewIds  = new Set(contract.views.map(v => v.viewId));
  const contractDataTypes = new Set(contract.views.map(v => v.provides));
  const errors: string[] = [];

  for (const viewId of serviceInterface.views) {
    if (!contractViewIds.has(viewId)) {
      errors.push(`뷰 '${viewId}'가 서비스 계약에 없습니다 (서비스: ${serviceInterface.serviceId})`);
    }
  }

  for (const dataType of serviceInterface.dataTypes) {
    if (!contractDataTypes.has(dataType)) {
      errors.push(`데이터 타입 '${dataType}'을 제공하는 뷰가 없습니다 (서비스: ${serviceInterface.serviceId})`);
    }
  }

  return { valid: errors.length === 0, errors };
}
```

`plugin-registry.ts`는 플러그인 등록 시점에 이 함수를 호출한다:

```typescript
// apps/services/workspace-api/rsc/plugin-registry.ts

import { registerServiceContract, validatePluginInterface }
  from '@collab/plugin-sdk/server/service-registry';
import { WORKSPACE_RSC_CONTRACT } from './service-contract';
import { documentViewerPlugin, documentViewerManifest }
  from '@collab/plugin-document-viewer';

// 서비스 계약을 레지스트리에 등록
registerServiceContract(WORKSPACE_RSC_CONTRACT);

// 플러그인 등록 전 호환성 검증
const validation = validatePluginInterface(documentViewerManifest);
if (!validation.valid) {
  throw new Error(
    `[plugin-registry] document-viewer 인터페이스 불일치:\n${validation.errors.join('\n')}`,
  );
}

export const WORKSPACE_PLUGIN_REGISTRY: DocumentViewerPluginRegistry = {
  get(id) {
    if (id === 'document-viewer') return documentViewerPlugin;
    return undefined;
  },
};
```

등록 시점 검증이므로 서버 부팅 때 문제가 즉시 드러난다. 런타임에 404나 타입 불일치로 디버깅하는 상황을 방지한다.

### 15-6. 서비스 인터페이스 매트릭스

서비스 계약과 플러그인 매니페스트를 조합하면 다음 매트릭스를 자동 생성할 수 있다.

| 서비스 | 뷰 ID | 제공 데이터 타입 | 연결 플러그인 | 슬롯 |
|---|---|---|---|---|
| workspace.rsc | `viewer` | `WorkspaceDashboardOverviewView` | document-viewer | doc-viewer |
| report.rsc | `share` | `ReportShareView` | report-viewer | report-content |
| report.rsc | `share` | `ReportShareView`, `DesignOptionView` | design-editor | design-mockup |

이 매트릭스는 빌드 스크립트가 각 서비스의 `service-contract.ts`와 각 플러그인의 `manifest.ts`를 읽어 자동 생성한다. 새 서비스나 플러그인이 추가될 때마다 최신 상태로 유지된다.

### 15-7. 장기 확장 방향

서비스 계약 시스템이 안정화되면 다음이 가능해진다.

**서비스 버전 호환성**: `ServiceContract`에 `version` 필드를 추가하고 `PluginManifest`에 `minServiceVersion`을 선언하면, 서비스 계약이 변경될 때 호환되지 않는 플러그인을 자동으로 감지한다.

**외부 플러그인 개발 지원**: 서비스 계약 파일만 공개하면 외부 개발자가 내부 코드를 보지 않고도 플러그인을 작성할 수 있다. `validatePluginInterface()`가 계약 준수를 보장한다.

**자동 문서 생성**: 각 `ServiceViewContract`의 `description`과 `provides` 필드로 API 문서를 자동 생성한다. 플러그인이 어떤 서비스 뷰에서 어떤 데이터를 받아 무슨 작업을 하는지 `operations` 필드와 함께 문서화된다.

**서비스 목(Mock) 자동 생성**: `ServiceContract`의 `provides` 타입 이름으로 `createMockOverview()`처럼 서비스별 목 데이터 팩토리를 자동 생성할 수 있다. 플러그인 테스트가 서비스 계약 기반으로 표준화된다.
