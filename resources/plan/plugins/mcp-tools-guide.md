# MCP 도구 작성 가이드

플러그인에 서버 사이드 기능이 필요한 경우 MCP 도구를 함께 작성합니다.
렌더링만 담당하는 플러그인은 MCP 도구 없이도 동작합니다.

## 언제 MCP 도구가 필요한가

| 기능 유형 | MCP 필요 여부 |
|-----------|--------------|
| 데이터 읽기 전용 렌더링 (블록 렌더러, ShellComponent) | 불필요 |
| 뷰모델 데이터 보강 (transformOverview) | 불필요 (Collab API 사용 시 불필요) |
| **파일 쓰기, 문서 생성·수정** | **필요** |
| **외부 서비스 연동 (AI 초안 생성, 동기화 등)** | **필요** |
| **사용자 액션 → 서버 상태 변경** | **필요** |

---

## MCP 도구 구조

```
my-plugin/
├── manifest.ts          ← mcp.tools 필드 선언 필수
├── plugin.ts
└── mcp/
    └── tools/
        ├── create-item.ts    ← 도구 구현
        ├── update-item.ts
        └── index.ts          ← registerMyPluginTools 익스포트
```

---

## 도구 구현 패턴

`collab-agent-mcp`의 도구 작성 패턴을 그대로 따릅니다.

### 기본 구조

```typescript
// mcp/tools/create-item.ts

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RuntimeContext } from '@collab/plugin-sdk/mcp';
import { toolResult, toolError } from '@collab/plugin-sdk/mcp';

export function registerCreateItemTool(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'my-plugin/create-item',          // 도구 이름: 'plugin-id/action' 형식
    {
      title: 'Create item',
      description: '...',
      inputSchema: {
        teamId:  z.string().optional(),
        title:   z.string(),
        content: z.string().optional(),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope({ teamId: input.teamId });

        const result = await ctx.clients.workspace.post('/items', {
          teamId:  scope.teamId,
          title:   input.title,
          content: input.content ?? '',
        });

        return toolResult({ id: result.id, title: result.title });
      } catch (error) {
        return toolError(error);
      }
    },
  );
}
```

### 여러 도구 일괄 등록

```typescript
// mcp/tools/index.ts

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RuntimeContext } from '@collab/plugin-sdk/mcp';
import { registerCreateItemTool } from './create-item.js';
import { registerUpdateItemTool } from './update-item.js';

export function registerMyPluginTools(server: McpServer, ctx: RuntimeContext) {
  registerCreateItemTool(server, ctx);
  registerUpdateItemTool(server, ctx);
}
```

---

## manifest에 MCP 선언

도구를 작성했다면 manifest의 `mcp.tools` 필드에 반드시 선언해야 합니다.

```typescript
export const myPluginManifest = {
  id: 'my-plugin',
  // ...
  mcp: {
    tools: [
      'my-plugin/create-item',
      'my-plugin/update-item',
    ],
  },
  // ...
} as const;
```

선언하지 않은 도구는 파이프라인에서 등록되지 않습니다.

---

## collab-agent-mcp 연동

외부 플러그인의 MCP 도구는 `collab-agent-mcp` 서버에 플러그인 파이프라인을 통해 자동 등록됩니다.

### 현재 collab-agent-mcp 구조

```typescript
// artifacts/mcp/collab-agent-mcp/src/server.ts

const server = new McpServer({ name: 'collab-agent', version: '0.1.0' });

// 기본 도구 (Collab 내장)
registerWorkspaceTools(server, context);
registerDocumentTools(server, context);
registerDashboardTools(server, context);
registerPresetTools(server, context);
registerChatTools(server, context);

// 플러그인 도구 (파이프라인이 자동 주입)
// registerMyPluginTools(server, context); ← 등록 파이프라인이 처리
```

등록 파이프라인 상세는 [registration-pipeline.md](./registration-pipeline.md)를 참고하세요.

---

## RuntimeContext 사용

`RuntimeContext`는 MCP 도구에서 Collab 서비스에 접근하는 통로입니다.

```typescript
interface RuntimeContext {
  // Collab 서비스 HTTP 클라이언트
  clients: {
    workspace: CollabHttpClient;  // workspace API
    chat: CollabHttpClient;       // chat API
    team: CollabHttpClient;       // team API
  };

  // 사용자/팀 컨텍스트 해석
  resolveScope(input: {
    userId?: string;
    teamId?: string;
    projectId?: string;
  }): Promise<{
    userId: string;
    teamId: string;
    projectId: string;
  }>;
}
```

### CollabHttpClient 사용

```typescript
// GET 요청
const data = await ctx.clients.workspace.get<ResponseType>('/path', {
  teamId: scope.teamId,
  projectId: scope.projectId,
});

// POST 요청
const result = await ctx.clients.workspace.post<ResponseType>('/path', {
  teamId: scope.teamId,
  title: 'New Document',
});
```

---

## 도구 응답 형식

모든 도구는 `toolResult` 또는 `toolError`를 사용해 응답합니다.

```typescript
import { toolResult, toolError, summarizeError } from '@collab/plugin-sdk/mcp';

// 성공 응답
return toolResult({
  id: 'created-id',
  title: 'Document Title',
  message: '생성되었습니다',
});

// 오류 응답
return toolError(error);

// 오류 메시지 추출 (로깅용)
const message = summarizeError(error);
```

---

## 도구 이름 규칙

```
'plugin-id/action-name'
```

| 규칙 | 예시 |
|------|------|
| plugin-id는 manifest.id와 동일 | `document-editor/` |
| action은 동사-명사 형태 | `create-document`, `edit-document` |
| 도구 이름 전체는 kebab-case | `document-editor/ai-draft` |
| 동일한 플러그인의 도구는 prefix 공유 | `document-editor/*` |

```typescript
// 좋은 예
'document-editor/create-document'
'document-editor/edit-document'
'document-editor/ai-draft'

// 나쁜 예 — plugin-id prefix 없음
'create-document'
'editDoc'
```

---

## 실제 구현 참고

`document-editor` 플러그인의 MCP 도구 구현을 참고하세요:

- 구현 참고: `apps/web/react/src/application/workflows/create-document.ts`
- MCP 연동: `artifacts/mcp/collab-agent-mcp/src/tools/document-tools.ts`
- 서비스 클라이언트: `artifacts/mcp/collab-agent-mcp/src/clients/collab-clients.ts`
