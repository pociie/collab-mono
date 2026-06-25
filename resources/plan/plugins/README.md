# Collab 플러그인 개발자 가이드

외부 플러그인을 작성하고 등록하기 위한 공식 가이드입니다.

## 목차

- [플러그인이란](#플러그인이란)
- [빠른 시작](#빠른-시작)
- [플러그인 구조](#플러그인-구조)
- [서비스 인터페이스 사용](#서비스-인터페이스-사용)
- [플러그인 등록](#플러그인-등록)
- [관련 문서](#관련-문서)

---

## 플러그인이란

플러그인은 Collab의 렌더링 파이프라인에 참여하는 독립 패키지입니다. 플러그인은 다음 세 가지 방식으로 동작합니다.

| 역할 | 설명 | 예시 |
|------|------|------|
| **Enhance** | 기본 렌더링을 유지하면서 데이터·UI를 보강 | `document-viewer` |
| **Additive** | 새로운 슬롯 또는 패널을 추가 | `report-viewer` |
| **Substitute** | 기존 슬롯 렌더링을 대체 | `design-editor` |

플러그인은 **서비스 기능 모듈이 외부로 공개한 인터페이스**만 사용할 수 있습니다. 서비스 내부 구현에 직접 접근하거나 수정할 수 없습니다.

---

## 빠른 시작

### 1. 패키지 생성

```bash
mkdir my-plugin && cd my-plugin
npm init -y
npm install --save-peer @collab/plugin-sdk
```

> `@collab/plugin-sdk`는 각 서비스 모듈이 외부로 공개하는 인터페이스를 단일 진입점으로 re-export합니다.
> 자세한 내용은 [service-interfaces.md](./service-interfaces.md)를 참고하세요.

### 2. 최소 구조 작성

```
my-plugin/
├── manifest.ts      ← 필수: 플러그인 선언
├── plugin.ts        ← 필수: 계약 구현
├── types.ts         ← 권장: ViewModel 타입
├── transforms/      ← 데이터 변환 로직
├── renderers/       ← 블록 렌더러 컴포넌트
└── mcp/             ← 기능 수반 시 MCP 도구
    └── tools/
```

### 3. manifest.ts 작성

```typescript
export const myPluginManifest = {
  id:              'my-plugin',
  name:            'My Plugin',
  version:         '1.0.0',
  compatibleSlots: ['doc-viewer'],      // 사용할 슬롯
  requiredService: 'workspace.rsc',     // 의존하는 서비스
  serviceInterface: {
    serviceId:  'workspace.rsc',
    views:      ['viewer'],
    dataTypes:  ['WorkspaceDashboardOverviewView'],
    operations: [],
  },
  dependencies: [] as string[],        // 다른 플러그인 의존성
  configSchema: {
    showBadge: {
      type: 'boolean' as const,
      default: true,
      label: '배지 표시',
    },
  },
} as const;
```

전체 필드 설명은 [manifest-reference.md](./manifest-reference.md)를 참고하세요.

### 4. plugin.ts 작성

```typescript
import type { DocumentViewerPlugin } from '@collab/plugin-sdk';
import { MyBlock } from './renderers/MyBlock.js';
import { myTransform } from './transforms/my-transform.js';

export const myPlugin: DocumentViewerPlugin = {
  id: 'my-plugin',

  transformOverview: myTransform,

  blockRenderers: {
    'my-block-type': block => <MyBlock block={block} />,
  },
};
```

서비스별 계약 인터페이스는 [service-interfaces.md](./service-interfaces.md)를 참고하세요.

### 5. 외부 플러그인 등록

완성된 플러그인을 Collab 플러그인 레포지토리에 등록하면 별도의 파이프라인을 통해 활성화됩니다.
등록 절차는 [registration-pipeline.md](./registration-pipeline.md)를 참고하세요.

---

## 플러그인 구조

### 의존성 계층 (불변)

```
@collab/plugin-sdk          ← 서비스 인터페이스 진입점
        ↓
   plugins/*                ← 플러그인 구현체 (외부 포함)
        ↓
apps/services/*/rsc/        ← 파이프라인 실행 (Collab 내부)
        ↓
   apps/web/react/          ← 슬롯 렌더링
```

**원칙: 플러그인은 서비스 계약을 알지만, 서비스는 플러그인을 모른다.**

플러그인이 서비스 내부를 참조하거나, 서비스가 플러그인을 직접 import하는 구조는 허용되지 않습니다.

### 슬롯

슬롯은 플러그인이 렌더링에 참여할 수 있는 위치입니다.

| 슬롯 ID | 서비스 | 설명 |
|---------|--------|------|
| `doc-viewer` | `workspace.rsc` | 문서 뷰어 영역 |
| `docs-board` | `workspace` | 문서 목록 보드 |
| `report-content` | `report.rsc` | 보고서 본문 |
| `design-mockup` | `report.rsc` | 디자인 편집 영역 |

---

## 서비스 인터페이스 사용

각 서비스는 플러그인에게 공개하는 인터페이스를 `@collab/plugin-sdk`를 통해 제공합니다.

```typescript
// workspace 서비스 인터페이스 사용
import type {
  DocumentViewerPlugin,
  WorkspaceDashboardOverviewView,
  DashboardDocumentBlockView,
  PluginContext,
} from '@collab/plugin-sdk';
```

사용 가능한 전체 인터페이스 목록은 [service-interfaces.md](./service-interfaces.md)를 참고하세요.

---

## 플러그인 등록

외부 플러그인은 Collab 내부 플러그인과 동일한 방식으로 동작하지만, 등록 과정이 다릅니다.

1. 플러그인을 npm 패키지로 배포 (`@collab-plugins/my-plugin`)
2. Collab 플러그인 레포지토리에 PR 제출
3. 리뷰 통과 후 파이프라인을 통해 플러그인 카탈로그에 등록

> 기능(서버 사이드 작업)이 수반되는 플러그인은 MCP 도구를 반드시 함께 제출해야 합니다.
> 자세한 내용은 [mcp-tools-guide.md](./mcp-tools-guide.md)를 참고하세요.

---

## 관련 문서

| 문서 | 내용 |
|------|------|
| [architecture.md](./architecture.md) | 3단계 파이프라인, 의존성 계층 상세 설명 |
| [manifest-reference.md](./manifest-reference.md) | manifest.ts 전체 필드 레퍼런스 |
| [service-interfaces.md](./service-interfaces.md) | 서비스별 공개 인터페이스 목록 |
| [mcp-tools-guide.md](./mcp-tools-guide.md) | 기능 수반 플러그인의 MCP 도구 작성 |
| [registration-pipeline.md](./registration-pipeline.md) | 외부 플러그인 등록 파이프라인 설계 |
