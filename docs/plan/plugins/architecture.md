# 플러그인 아키텍처

Collab 플러그인 시스템의 전체 설계와 실행 모델을 설명합니다.

## 목차

- [의존성 계층](#의존성-계층)
- [플러그인 파이프라인 (3단계)](#플러그인-파이프라인-3단계)
- [슬롯 시스템](#슬롯-시스템)
- [플러그인 인텐트 분류](#플러그인-인텐트-분류)
- [외부 플러그인 vs 내부 플러그인](#외부-플러그인-vs-내부-플러그인)
- [Phase 4 SDK 계획](#phase-4-sdk-계획)

---

## 의존성 계층

```
┌─────────────────────────────────────────────────────┐
│                   engine/                           │
│            (공유 타입, 순수 유틸)                     │
└─────────────────────┬───────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│                  features/*                         │
│   도메인 로직 + 플러그인 계약(contract) 정의           │
│                                                     │
│   features/workspace-model  → DocumentViewerPlugin 계약   │
│   features/agent-runtime      → AgentPlugin 계약 (예정)      │
│   features/conversation       → ChatPlugin 계약 (예정)       │
│   features/team-collaboration       → TeamPlugin 계약 (예정)       │
└─────────────────────┬───────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│               @collab/plugin-sdk                    │
│     (features/* 공개 인터페이스 re-export 패키지)      │
│     외부 플러그인은 이 패키지만 의존할 수 있다           │
└─────────────────────┬───────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│                  plugins/*                          │
│   내부 플러그인 구현체 (외부 플러그인도 동일 구조)        │
│                                                     │
│   plugins/document-viewer   (workspace.rsc)         │
│   plugins/report-viewer     (report.rsc)            │
│   plugins/design-editor     (report.rsc)            │
│   plugins/document-editor   (workspace)             │
└─────────────────────┬───────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│           apps/services/*/rsc/                      │
│           (파이프라인 실행, 레지스트리 주입)             │
└─────────────────────┬───────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│             apps/web/react/                         │
│             (슬롯 소비, UI 렌더링)                    │
└─────────────────────────────────────────────────────┘
```

**핵심 원칙:**
- `plugins/*`는 `features/*`의 계약 타입을 import할 수 있다
- `features/*`는 `plugins/*`를 절대 참조하지 않는다
- 외부 플러그인은 반드시 `@collab/plugin-sdk`만 통해 서비스 인터페이스에 접근한다

---

## 플러그인 파이프라인 (3단계)

RSC 서버에서 요청이 들어오면 세 단계를 거쳐 최종 렌더 트리가 만들어집니다.

```
HTTP Request
     ↓
[활성 플러그인 목록 조회] ← slotPluginMap (사용자 설정)
     ↓
┌────────────────────────────────────────────┐
│  Stage 1: Data Transform (순차 async)       │
│                                            │
│  plugin[0].transformOverview(overview)     │
│       ↓  (enriched overview)               │
│  plugin[1].transformOverview(enriched)     │
│       ↓  (further enriched)               │
│  plugin[N].transformOverview(...)          │
│                                            │
│  각 플러그인은 이전 플러그인이 보강한 데이터를  │
│  받아 추가로 가공할 수 있다                   │
└──────────────────┬─────────────────────────┘
                   ↓
┌────────────────────────────────────────────┐
│  Stage 2: Renderer Merge (Object.assign)   │
│                                            │
│  defaultRenderers                          │
│  + plugin[0].blockRenderers                │
│  + plugin[1].blockRenderers                │
│  + plugin[N].blockRenderers                │
│                                            │
│  나중에 등록된 플러그인이 같은 블록 타입을     │
│  가지면 override된다                         │
└──────────────────┬─────────────────────────┘
                   ↓
┌────────────────────────────────────────────┐
│  Stage 3: Tree Wrapping (역순 적용)          │
│                                            │
│  baseNode = <Viewer overview={...} />      │
│                                            │
│  // 역순: 나중 플러그인이 더 바깥쪽을 감싼다   │
│  node = plugin[N].ShellComponent(node)     │
│  node = plugin[1].ShellComponent(node)     │
│  node = plugin[0].ShellComponent(node)     │
│                                            │
│  최종 트리:                                 │
│  <Plugin[0].Shell>                         │
│    <Plugin[1].Shell>                       │
│      <Plugin[N].Shell>                     │
│        <Viewer />                          │
│      </Plugin[N].Shell>                    │
│    </Plugin[1].Shell>                      │
│  </Plugin[0].Shell>                        │
└──────────────────┬─────────────────────────┘
                   ↓
              최종 RSC 트리 반환
```

### ShellComponent vs wrapViewer

| | `ShellComponent` | `wrapViewer` (deprecated) |
|---|---|---|
| React 처리 | Fiber 노드로 인식 | 단순 래핑 |
| Suspense | 지원 | 미지원 |
| 에러 경계 | 플러그인별 독립 | 공유 |
| async RSC | 지원 | 미지원 |
| 권장 여부 | **권장** | 하위 호환용 |

---

## 슬롯 시스템

슬롯은 플러그인이 참여할 수 있는 렌더링 위치입니다.
하나의 슬롯에 여러 플러그인이 동시에 활성화될 수 있으며, 순서가 파이프라인 실행 순서를 결정합니다.

```
사용자 설정 (slotPluginMap):
{
  'doc-viewer': ['document-viewer', 'my-external-plugin'],
  'report-content': ['report-viewer'],
}
```

슬롯별 호환 플러그인은 manifest의 `compatibleSlots` 필드로 선언합니다.
선언하지 않은 슬롯에는 플러그인이 등록되지 않습니다.

---

## 플러그인 인텐트 분류

모든 플러그인은 manifest의 `intent` 필드로 역할을 명시합니다.

### Enhance
기본 렌더링을 유지하면서 데이터나 UI를 보강합니다.
- 기존 블록 타입 렌더러를 교체하거나 추가할 수 있습니다
- transformOverview로 뷰모델에 추가 데이터를 주입합니다
- 예: `document-viewer` (미션 후보 마킹, 출처 배지)

### Additive
새로운 UI 영역이나 패널을 추가합니다.
- 기존 렌더링을 유지하면서 사이드바, 헤더 등을 추가합니다
- ShellComponent로 외부 레이아웃을 구성합니다
- 예: `report-viewer` (코멘트 사이드바, 리뷰어 헤더)

### Substitute
특정 슬롯의 기본 렌더링을 완전히 대체합니다.
- 서비스의 기본 렌더러 대신 플러그인의 렌더러가 전체를 담당합니다
- 예: `design-editor` (GrapesJS 에디터로 report 영역 대체)

---

## 외부 플러그인 vs 내부 플러그인

| | 내부 플러그인 | 외부 플러그인 |
|---|---|---|
| 위치 | `plugins/*` (monorepo) | 별도 npm 패키지 |
| 서비스 참조 | `features/*/rsc` 직접 import 가능 | `@collab/plugin-sdk`만 허용 |
| 등록 방식 | RSC 레지스트리에 직접 주입 | 등록 파이프라인을 통해 주입 |
| 심사 절차 | 없음 | 플러그인 레포 PR 리뷰 필요 |
| 구조 | 동일 (manifest, plugin, types, transforms, renderers) | 동일 |

---

## Phase 4 SDK 계획

현재 모든 플러그인 manifest 상단에는 다음 주석이 있습니다:

```typescript
// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
```

Phase 4에서 예정된 변경 사항:

1. **`engine/plugin-manifest.ts`** — manifest 타입 스키마 공식화
   - 현재는 `as const` 리터럴 타입으로 작성
   - Phase 4에서는 `PluginManifest` 타입으로 강제됩니다

2. **`@collab/plugin-sdk`** — 외부 플러그인 진입점 패키지
   - 각 서비스의 플러그인 계약 타입 re-export
   - 현재 각 `features/*/rsc.ts`에서 직접 import하는 방식을 단일 패키지로 통합

3. **외부 플러그인 파이프라인** — 등록, 버전 관리, 활성화 자동화
   - 자세한 설계는 [registration-pipeline.md](./registration-pipeline.md) 참고

Phase 4 이전에 작성된 플러그인도 동일한 manifest 구조를 따르면 자동으로 호환됩니다.
