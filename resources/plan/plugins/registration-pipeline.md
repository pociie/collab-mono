# 외부 플러그인 등록 파이프라인

외부에서 작성된 플러그인이 Collab에 등록되고 사용자에게 제공되는 전체 흐름을 설명합니다.

## 개요

```
외부 개발자
    │
    │  1. 플러그인 npm 패키지 작성 (@collab-plugins/my-plugin)
    │  2. Collab 플러그인 레포지토리에 PR 제출
    ↓
플러그인 레포지토리 (plugin-registry repo)
    │
    │  3. 자동 검증 (manifest 유효성, 의존성, 보안)
    │  4. 리뷰어 승인
    │  5. catalog.json 업데이트
    ↓
Collab 플러그인 파이프라인
    │
    │  6. 플러그인 카탈로그 업데이트 감지
    │  7. 플러그인 번들 로드 및 레지스트리 주입
    │  8. MCP 도구 collab-agent에 등록
    ↓
사용자
    │
    │  9. 플러그인 카탈로그에서 검색 및 활성화
    │  10. slotPluginMap에 저장
    ↓
RSC 파이프라인 실행
    │
    │  11. 활성 플러그인 조회
    │  12. 3단계 파이프라인 실행 (Transform → Render → Wrap)
    ↓
렌더링 완료
```

---

## 1단계: 플러그인 패키지 작성

### 패키지 구조

```
@collab-plugins/my-plugin/
├── package.json
├── manifest.ts              ← 필수: 플러그인 메타데이터
├── plugin.ts                ← 필수: 계약 구현
├── types.ts                 ← 권장
├── transforms/
├── renderers/
└── mcp/                     ← 기능 수반 시 필수
    └── tools/
        └── index.ts         ← registerMyPluginTools export
```

### package.json 요구사항

```json
{
  "name": "@collab-plugins/my-plugin",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".":        "./dist/plugin.js",
    "./manifest": "./dist/manifest.js",
    "./mcp":    "./dist/mcp/tools/index.js"
  },
  "peerDependencies": {
    "@collab/plugin-sdk": ">=1.0.0",
    "react": ">=18.0.0"
  }
}
```

**진입점 규칙:**
- `.` — `plugin.ts` 빌드 결과 (플러그인 구현체)
- `./manifest` — `manifest.ts` 빌드 결과 (반드시 분리 export)
- `./mcp` — MCP 도구 등록 함수 (도구가 있는 경우 필수)

---

## 2단계: 플러그인 레포지토리 PR 제출

플러그인 레포지토리(`collab-plugin-registry`)에 다음 파일을 추가하는 PR을 제출합니다:

```
plugins/
└── my-plugin/
    ├── plugin.json      ← 등록 정보
    └── README.md        ← 플러그인 설명
```

### plugin.json 형식

```json
{
  "id": "my-plugin",
  "package": "@collab-plugins/my-plugin",
  "version": "1.0.0",
  "author": {
    "name": "개발자 이름",
    "email": "contact@example.com",
    "url": "https://github.com/author"
  },
  "repository": "https://github.com/author/my-plugin",
  "license": "MIT",
  "category": "viewer",
  "keywords": ["keyword1", "keyword2"],
  "logo": "logo.svg",
  "accent": "#4A90E2"
}
```

---

## 3단계: 자동 검증 파이프라인

PR이 제출되면 CI가 다음 항목을 자동으로 검증합니다.

### 검증 항목

```
[manifest 검증]
  ✓ id — 기존 플러그인과 충돌 없음
  ✓ compatibleSlots — 유효한 슬롯 ID만 사용
  ✓ requiredService — 존재하는 서비스 ID
  ✓ dependencies — 존재하는 플러그인 ID, 순환 의존성 없음
  ✓ mcp.tools — 선언된 도구가 ./mcp 진입점에서 실제로 export됨

[패키지 검증]
  ✓ peerDependencies에 @collab/plugin-sdk 포함
  ✓ 금지된 내부 패키지 직접 참조 없음
    (features/*, apps/*, services/*, engine/* 직접 import 불가)
  ✓ dist 빌드 성공
  ✓ TypeScript 타입 오류 없음

[보안 검증]
  ✓ 알려진 취약점 패키지 미포함
  ✓ 외부 네트워크 접근 선언 (허용 도메인 명시 필요)
```

### 금지 사항

외부 플러그인은 다음 패키지를 직접 import할 수 없습니다:

```typescript
// 불가 — 내부 패키지 직접 참조
import type { DocumentViewerPlugin } from '@collab/feature-workspace/rsc';
import type { Mission } from '@collab/feature-workspace';
import type { AgentWorkflow } from '@collab/feature-agent';

// 가능 — plugin-sdk를 통한 접근만 허용
import type { DocumentViewerPlugin } from '@collab/plugin-sdk';
```

---

## 4단계: 레지스트리 주입 파이프라인

승인된 플러그인은 Collab의 RSC 레지스트리에 런타임으로 주입됩니다.

### 현재 내부 플러그인 등록 방식 (참고)

```typescript
// apps/services/workspace-api/rsc/index.tsx (Collab 내부)

import { documentViewerPlugin } from '@collab/plugin-document-viewer';
import { documentEditorPlugin } from '@collab/plugin-document-editor';

const registry: DocumentViewerPluginRegistry = {
  get(id) {
    const plugins = {
      'document-viewer': documentViewerPlugin,
      'document-editor': documentEditorPlugin,
    };
    return plugins[id];
  }
};
```

### 외부 플러그인 동적 주입 (설계)

```typescript
// apps/services/workspace-api/rsc/plugin-loader.ts (Phase 4 설계)

import type { DocumentViewerPluginRegistry } from '@collab/plugin-sdk';
import { loadPluginCatalog } from '@collab/plugin-pipeline';

export async function buildPluginRegistry(
  activePluginIds: string[],
): Promise<DocumentViewerPluginRegistry> {
  const catalog = await loadPluginCatalog();

  const plugins = await Promise.all(
    activePluginIds
      .filter(id => catalog.has(id))
      .map(id => catalog.load(id)),
  );

  const map = new Map(plugins.map(p => [p.id, p]));

  return {
    get: (id) => map.get(id),
  };
}
```

---

## 5단계: MCP 도구 자동 등록

플러그인의 MCP 도구는 `collab-agent-mcp` 서버 시작 시 자동으로 로드됩니다.

### 설계

```typescript
// artifacts/mcp/collab-agent-mcp/src/server.ts (Phase 4 설계)

import { loadActivePluginMcpTools } from '@collab/plugin-pipeline/mcp';

export async function createCollabAgentMcpServer() {
  const server = new McpServer({ name: 'collab-agent', version: '0.1.0' });

  // 내장 도구
  registerWorkspaceTools(server, context);
  registerDocumentTools(server, context);
  // ...

  // 활성 플러그인 MCP 도구 자동 등록
  const pluginToolLoaders = await loadActivePluginMcpTools(context);
  for (const registerTools of pluginToolLoaders) {
    registerTools(server, context);
  }

  return server;
}
```

플러그인 패키지의 `./mcp` 진입점에서 export된 `register*Tools` 함수가 호출됩니다.

---

## 6단계: 사용자 플러그인 카탈로그 UI

승인된 플러그인은 앱의 플러그인 카탈로그(`PluginsPanel`)에 표시됩니다.

### 카탈로그 진입점

```typescript
// apps/web/react/src/pages/preset/panels/plugins/types.ts

export const PLUGIN_CATALOG: PluginDescriptor[] = [
  // 내장 플러그인
  {
    id: 'document-viewer',
    label: 'Document Viewer',
    // ...
  },
  // 외부 플러그인 (등록 파이프라인이 자동 추가)
  {
    id: 'my-plugin',
    label: 'My Plugin',
    // ...
  },
];
```

플러그인을 활성화하면 `slotPluginMap`에 저장되고, 다음 RSC 요청부터 파이프라인에 참여합니다.

---

## 플러그인 업데이트

외부 플러그인의 버전을 올리면 다음 절차를 따릅니다:

1. npm 패키지 새 버전 배포
2. 플러그인 레포 `plugins/my-plugin/plugin.json`의 `version` 필드 업데이트 PR 제출
3. 자동 검증 통과 후 등록 파이프라인이 새 버전으로 교체

**파괴적 변경(id 변경, 슬롯 제거 등)은 major 버전 변경으로 처리합니다.**
기존 사용자 `slotPluginMap`의 id가 유지되어야 합니다.

---

## 개발 환경 로컬 테스트

등록 전에 로컬에서 외부 플러그인을 테스트하는 방법:

```bash
# 1. 플러그인 패키지를 로컬 monorepo에 링크
cd my-plugin && npm link

# 2. Collab 레포에서 링크 사용
cd /path/to/Collab
npm link @collab-plugins/my-plugin

# 3. 내부 플러그인처럼 레지스트리에 수동 등록
# apps/services/workspace-api/rsc/index.tsx 에 임시로 추가
```

또는 `plugins/` 디렉토리에 직접 추가하여 내부 플러그인처럼 테스트할 수 있습니다.
테스트가 완료된 후 외부 패키지로 분리하여 제출하세요.
