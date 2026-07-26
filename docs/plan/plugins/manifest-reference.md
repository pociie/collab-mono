# manifest.ts 레퍼런스

모든 플러그인은 `manifest.ts` 파일을 반드시 포함해야 합니다.
manifest는 플러그인의 정체성, 의존성, 설정 스키마를 선언합니다.

## 전체 예시

```typescript
// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
export const myPluginManifest = {
  id:              'my-plugin',
  name:            'My Plugin',
  version:         '1.0.0',
  intent:          'enhance',
  compatibleSlots: ['doc-viewer'],
  requiredService: 'workspace.rsc',
  serviceInterface: {
    serviceId:  'workspace.rsc',
    views:      ['viewer'],
    dataTypes:  ['WorkspaceDashboardOverviewView'],
    operations: ['myOperation'],
  },
  dependencies: ['document-viewer'] as string[],
  mcp: {
    tools: ['my-plugin/create-item', 'my-plugin/update-item'],
  },
  configSchema: {
    showBadge: {
      type: 'boolean' as const,
      default: true,
      label: '배지 표시',
    },
    zoomLevel: {
      type: 'number' as const,
      default: 1.0,
      label: '줌 배율',
      min: 0.5,
      max: 2.0,
    },
    layout: {
      type: 'select' as const,
      default: 'compact',
      label: '레이아웃',
      options: [
        { value: 'compact', label: '컴팩트' },
        { value: 'wide',    label: '넓게'   },
      ],
    },
  },
} as const;
```

---

## 필드 레퍼런스

### `id` — 플러그인 식별자

```typescript
id: string
```

- 전역 고유 값. kebab-case 사용.
- 다른 플러그인의 `dependencies` 배열에서 이 값으로 참조됩니다.
- 슬롯 플러그인 맵(`slotPluginMap`)에서도 이 값으로 활성화됩니다.
- 한번 결정된 id는 변경하지 않습니다 (변경 시 기존 사용자 설정이 손상됨).

```typescript
// 권장
id: 'my-company-document-enhancer'

// 지양 — 너무 일반적
id: 'enhancer'
```

---

### `name` — 사람이 읽는 이름

```typescript
name: string
```

- 플러그인 카탈로그 UI에 표시됩니다.
- 한국어 사용 가능.

---

### `version` — 버전

```typescript
version: string  // semver
```

- semver 형식을 따릅니다.
- 외부 플러그인 파이프라인에서 업데이트 감지에 사용합니다.

---

### `intent` — 플러그인 역할

```typescript
intent: 'enhance' | 'additive' | 'substitute'
```

| 값 | 설명 |
|----|------|
| `enhance` | 기본 렌더링 유지, 데이터·UI 보강 |
| `additive` | 새로운 슬롯·패널 추가 |
| `substitute` | 기존 슬롯 렌더링 완전 대체 |

역할에 따른 구현 방식은 [architecture.md](./architecture.md)를 참고하세요.

---

### `compatibleSlots` — 사용 가능한 슬롯

```typescript
compatibleSlots: string[]
```

사용자가 이 슬롯에서 플러그인을 활성화할 수 있습니다.
선언하지 않은 슬롯에는 등록되지 않습니다.

현재 사용 가능한 슬롯:

| 슬롯 ID | 서비스 | 설명 |
|---------|--------|------|
| `doc-viewer` | `workspace.rsc` | 문서 뷰어 |
| `docs-board` | `workspace` | 문서 목록 보드 |
| `report-content` | `report.rsc` | 보고서 본문 |
| `design-mockup` | `report.rsc` | 디자인 편집 영역 |

---

### `requiredService` — 의존 서비스

```typescript
requiredService: string
```

이 서비스가 활성화되어 있지 않으면 플러그인이 실행되지 않습니다.

| 서비스 ID | 설명 |
|-----------|------|
| `workspace.rsc` | 워크스페이스 RSC 서비스 |
| `workspace` | 워크스페이스 서비스 (non-RSC) |
| `report.rsc` | 보고서 RSC 서비스 |

---

### `serviceInterface` — 서비스 인터페이스 선언

```typescript
serviceInterface: {
  serviceId: string;
  views: string[];
  dataTypes: string[];
  operations: string[];
}
```

플러그인이 실제로 사용하는 서비스 인터페이스를 명시적으로 선언합니다.
이 선언은 파이프라인에서 의존성 검증과 문서 생성에 사용됩니다.

| 필드 | 설명 |
|------|------|
| `serviceId` | `requiredService`와 동일한 값 |
| `views` | 사용하는 뷰 이름 목록 (예: `['viewer', 'dashboard']`) |
| `dataTypes` | 사용하는 ViewModel 타입 이름 목록 |
| `operations` | 플러그인이 수행하는 데이터 변환 작업 이름 목록 |

`operations`는 코드 동작에 영향을 주지 않습니다.
플러그인이 어떤 역할을 하는지 문서화하는 메타데이터입니다.

---

### `dependencies` — 플러그인 간 의존성

```typescript
dependencies: string[]  // 다른 플러그인의 id 목록
```

이 플러그인이 동작하기 위해 먼저 활성화되어 있어야 하는 플러그인 목록입니다.

```typescript
// design-editor는 report-viewer가 없으면 동작하지 않는다 (AD-23)
dependencies: ['report-viewer']
```

**규칙:**
- 의존 플러그인이 활성화되어 있지 않으면 파이프라인에서 이 플러그인이 건너뛰어집니다.
- 순환 의존성은 등록 시 거부됩니다.
- `dependencies`에 선언된 플러그인은 파이프라인에서 이 플러그인보다 먼저 실행됩니다.

---

### `mcp` — MCP 도구 선언 (선택)

```typescript
mcp?: {
  tools: string[];  // 'plugin-id/tool-name' 형식
}
```

플러그인이 서버 사이드 기능(파일 쓰기, API 호출, AI 실행 등)을 제공할 때 선언합니다.

```typescript
mcp: {
  tools: [
    'document-editor/create-document',
    'document-editor/edit-document',
    'document-editor/ai-draft',
  ],
}
```

MCP 도구 구현 방법은 [mcp-tools-guide.md](./mcp-tools-guide.md)를 참고하세요.

**선언하지 않아도 렌더링 전용 플러그인은 정상 동작합니다.**
MCP는 서버 사이드 작업이 필요한 경우에만 추가합니다.

---

### `configSchema` — 사용자 설정 스키마

```typescript
configSchema: {
  [key: string]: ConfigField
}
```

플러그인 설정 패널에 표시되는 사용자 설정 항목을 정의합니다.

#### ConfigField 타입

**boolean**
```typescript
{
  type: 'boolean' as const,
  default: true,
  label: '표시할 이름',
}
```

**number**
```typescript
{
  type: 'number' as const,
  default: 1.0,
  label: '표시할 이름',
  min: 0.0,   // 선택
  max: 2.0,   // 선택
}
```

**select**
```typescript
{
  type: 'select' as const,
  default: 'option-a',
  label: '표시할 이름',
  options: [
    { value: 'option-a', label: 'Option A' },
    { value: 'option-b', label: 'Option B' },
  ],
}
```

설정값은 `transformOverview`의 두 번째 인자 `ctx`를 통해 전달될 수 있습니다 (구현 예정).

---

## 실제 플러그인 manifest 비교

| 필드 | document-viewer | report-viewer | design-editor |
|------|----------------|---------------|---------------|
| `requiredService` | `workspace.rsc` | `report.rsc` | `report.rsc` |
| `compatibleSlots` | `['doc-viewer']` | `['report-content']` | `['design-mockup']` |
| `dependencies` | `[]` | `[]` | `['report-viewer']` |
| `mcp` | 없음 | 없음 | 없음 |
| configSchema 항목 수 | 3개 | 3개 | 2개 |
