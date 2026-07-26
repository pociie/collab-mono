# 서비스 인터페이스 레퍼런스

외부 플러그인은 `@collab/plugin-sdk`를 통해 각 서비스가 공개하는 인터페이스를 사용합니다.
서비스 내부 구현에는 직접 접근할 수 없습니다.

## 인터페이스 접근 방법

```typescript
// 외부 플러그인 — @collab/plugin-sdk 사용
import type {
  DocumentViewerPlugin,
  WorkspaceDashboardOverviewView,
} from '@collab/plugin-sdk';

// 내부 플러그인 — features/* 직접 접근 가능 (monorepo 한정)
import type {
  DocumentViewerPlugin,
} from '@collab/feature-workspace/rsc';
```

---

## workspace.rsc 서비스

**대상 슬롯:** `doc-viewer`

### 플러그인 계약 인터페이스

```typescript
// @collab/plugin-sdk → features/workspace-model/rsc.ts 에서 re-export

interface DocumentViewerPlugin {
  id: string;

  // Stage 1: 뷰모델 데이터 변환
  // overview를 받아 보강된 overview를 반환한다
  // async이며 이전 플러그인의 결과를 받는다
  transformOverview?(
    overview: WorkspaceDashboardOverviewView,
    ctx: PluginContext,
  ): Promise<WorkspaceDashboardOverviewView>;

  // Stage 2: 블록 타입별 렌더러 맵
  // key는 DashboardDocumentBlockView.type 값
  blockRenderers?: Partial<Record<string, BlockRenderer>>;

  // Stage 3: RSC-aware 셸 컴포넌트 (권장)
  // Suspense, async RSC, 에러 경계 지원
  ShellComponent?: (props: PluginShellProps) => ReactNode | Promise<ReactNode>;

  // Stage 3: 레거시 래퍼 (deprecated — ShellComponent 사용 권장)
  wrapViewer?(
    node: ReactNode,
    overview: WorkspaceDashboardOverviewView,
  ): ReactNode;
}

interface DocumentViewerPluginRegistry {
  get(id: string): DocumentViewerPlugin | undefined;
}
```

### 뷰모델 타입

```typescript
// 플러그인 파이프라인의 주요 데이터 타입

interface WorkspaceDashboardOverviewView {
  teamId: string;
  activeMissionId: string | null;
  categories: DashboardDocumentCategoryView[];
  documents: DashboardDocumentView[];
  activeDocument: DashboardActiveDocumentView | null;
  source: 'obsidian' | 'notion' | 'local';
  revision: number;
  syncedAt: string;
}

interface DashboardActiveDocumentView {
  id: string;
  title: string;
  workAreaId: string;
  source: 'obsidian' | 'notion' | 'local';
  blocks?: DashboardDocumentBlockView[];
  candidateCount: number;
  candidateAnchorIds?: string[];
}

interface DashboardDocumentBlockView {
  id: string;
  type: string;      // 'h1' | 'h2' | 'paragraph' | 'bullet' | 'callout' | 'todo' | 'code' | 'meta' | ...
  text: string;
  icon?: string;
  tone?: string;
  checked?: boolean;
  candidate?: boolean;   // transformOverview에서 주입 가능
  extracted?: boolean;   // transformOverview에서 주입 가능
}
```

### 보조 타입

```typescript
type BlockRenderer = (block: DashboardDocumentBlockView) => ReactNode;

interface PluginContext {
  teamId: string;
}

type PluginShellProps = {
  children: ReactNode;
  overview: WorkspaceDashboardOverviewView;
};
```

### 사용 예시

```typescript
import type {
  DocumentViewerPlugin,
  WorkspaceDashboardOverviewView,
  DashboardDocumentBlockView,
  PluginContext,
} from '@collab/plugin-sdk';

export const myPlugin: DocumentViewerPlugin = {
  id: 'my-workspace-plugin',

  async transformOverview(
    overview: WorkspaceDashboardOverviewView,
    ctx: PluginContext,
  ): Promise<WorkspaceDashboardOverviewView> {
    // 외부 API 호출, 데이터 보강 등
    const enriched = await fetchExtraData(ctx.teamId);

    return {
      ...overview,
      activeDocument: overview.activeDocument
        ? {
            ...overview.activeDocument,
            blocks: overview.activeDocument.blocks?.map(block =>
              enrichBlock(block, enriched),
            ),
          }
        : null,
    };
  },

  blockRenderers: {
    'my-custom-type': (block: DashboardDocumentBlockView) => (
      <MyCustomBlock block={block} />
    ),
  },
};
```

---

## report.rsc 서비스

**대상 슬롯:** `report-content`, `design-mockup`

### 플러그인 계약 인터페이스

> report.rsc 서비스의 플러그인 계약은 `plugins/report-viewer/types.ts`에 정의되어 있습니다.
> Phase 4에서 `features/report`로 이전 예정.

```typescript
interface ReportPlugin {
  id: string;

  transformOverview?(
    view: ReportShareView,
    ctx: PluginContext,
  ): Promise<ReportShareView>;

  blockRenderers?: Partial<Record<string, ReportBlockRenderer>>;

  wrapViewer?(node: ReactNode, view: ReportShareView): ReactNode;
}

interface ReportPluginRegistry {
  get(id: string): ReportPlugin | undefined;
}
```

### 뷰모델 타입

```typescript
interface ReportShareView {
  teamId: string;
  reportId: string;
  title: string;
  blocks: ReportBlockView[];
  sections: ReportSectionView[];
  reviewers: ReviewerView[];
  comments: CommentView[];
}

interface ReportSectionView {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  status: 'on-track' | 'at-risk' | 'blocked' | 'done';
  decisions: string[];
  evidence: string[];
  commentCounts: { open: number; resolved: number };
}

interface ReviewerView {
  id: string;
  name: string;
  avatarUrl: string;
  status: 'reading' | 'commenting' | 'waiting' | 'done';
}

interface CommentView {
  id: string;
  sectionId: string;
  author: string;
  text: string;
  resolved: boolean;
  createdAt: string;
}
```

---

## workspace 서비스 (non-RSC)

**대상 슬롯:** `docs-board`

> 현재 `document-editor` 플러그인이 사용 중인 서비스입니다.
> 플러그인 계약 인터페이스는 Phase 4에서 `features/workspace-model`에 공식 추가 예정.
> 현재는 `WorkspaceDocument` 타입을 주요 데이터 타입으로 사용합니다.

---

## 향후 서비스 인터페이스 (계획)

| 서비스 | 슬롯 | 상태 |
|--------|------|------|
| `agent.rsc` | `agent-panel`, `workflow-step` | 계획 중 |
| `chat.rsc` | `chat-message`, `chat-toolbar` | 계획 중 |
| `team.rsc` | `team-dashboard`, `member-card` | 계획 중 |

각 서비스의 플러그인 계약은 해당 서비스 준비 완료 후 `@collab/plugin-sdk`에 추가됩니다.

---

## @collab/plugin-sdk 패키지 구조 (Phase 4 기준)

```typescript
// @collab/plugin-sdk/index.ts

// workspace.rsc 인터페이스
export type {
  DocumentViewerPlugin,
  DocumentViewerPluginRegistry,
  BlockRenderer,
  PluginContext,
  PluginShellProps,
  WorkspaceDashboardOverviewView,
  DashboardActiveDocumentView,
  DashboardDocumentBlockView,
  DashboardDocumentCategoryView,
  DashboardDocumentView,
} from './workspace.js';

// report.rsc 인터페이스
export type {
  ReportPlugin,
  ReportPluginRegistry,
  ReportShareView,
  ReportSectionView,
  ReviewerView,
  CommentView,
} from './report.js';

// 공통 유틸 타입
export type {
  PluginManifest,
  ConfigSchema,
  ConfigField,
} from './manifest.js';
```
