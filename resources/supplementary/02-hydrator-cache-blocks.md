# 02. Hydrator 잔여 — mtime 캐시 · 문서 blocks 전문 (Phase 2)

## 목표

Phase 2 Hydrator 강화의 남은 두 가지:
1. **mtime 기반 cross-request 캐시** — 같은 파일을 요청마다 다시 읽지 않는다.
2. **문서 blocks 전문 hydration** — `@document` body를 현재의 `lines` 요약 대신 blocks 전문(요약)까지.

현재 상태: request-local dedup(같은 콜 내)과 디렉터리 context-file discovery는 완료.
`@document` body는 `dashboard-overview.activeDocument.lines`(goal 요약)까지만.

## 현재 상태 (근거)

- Hydrator: `features/agent-runtime/adapters/outbound/model-execution/node-workspace-context-hydrator.ts`
  - `seen` set으로 **한 hydrate() 콜 내** 중복만 방지(요청 간 캐시 없음).
- `@document` body: `apps/services/chat-gateway/ai/workspace-document-client.ts` — `lines`만 사용.
  - workspace 엔드포인트 `dashboard-overview`의 `activeDocument.blocks`는 미사용.
  - 정의: `apps/services/workspace-api/store/workspace-projection.ts:311` 부근(activeDocument).
- 설계: `resources/plan/context-engineering-hydrator.md` §6(연기 항목).

## 진행 방법

### A. mtime cross-request 캐시

1. `node-workspace-context-hydrator.ts`에 모듈 레벨 캐시:
   `Map<absPath, { mtimeMs: number; content: string; truncated: boolean }>`.
2. 파일 read 전 `stat(absPath)`로 mtimeMs 확인 → 캐시 hit & mtime 동일하면 재사용, 아니면 read 후 갱신.
3. 캐시 크기 상한(LRU 또는 단순 cap) + 디렉터리 tree는 캐시 제외(변경 잦음) 또는 짧은 TTL.
4. **주의**: 로컬 agent 런타임이 장수명일 때만 의미. 정확성(stale) 위해 반드시 mtime 비교.

### B. 문서 blocks 전문(요약)

1. `workspace-document-client.ts`의 미러 DTO에 `activeDocument.blocks` 추가(text/heading 필드 확인 필요 —
   `workspace-projection.ts`의 block 구조 참조).
2. body 조립을 `lines` → `blocks`의 텍스트를 순서대로 이어붙인 뒤 budget(8k) 캡 + 마커.
   `lines`는 fallback으로 유지.
3. budget: mission_doc은 이미 `explicitFileRefs`로 매핑되고 compaction 대상(body 필드). 변경 불필요.

## 참조 파일

- Hydrator: `features/agent-runtime/adapters/outbound/model-execution/node-workspace-context-hydrator.ts`
- 문서 클라이언트: `apps/services/chat-gateway/ai/workspace-document-client.ts`
- workspace 투영: `apps/services/workspace-api/store/workspace-projection.ts` (activeDocument/blocks 구조)
- 설계: `resources/plan/context-engineering-hydrator.md`

## 완료 기준

- 같은 파일 path를 요청 간에도 mtime 변화 없으면 재read하지 않는다.
- `@document` body가 blocks 텍스트(요약/캡)까지 모델 입력에 들어간다(표시 excerpt는 불변 유지).

## 주의

- 표시 보존: blocks를 `mission_doc.body`(prompt 전용)에만 싣고, manifest loadedContext excerpt는 그대로.
- 캐시 stale 버그가 가장 흔한 함정 — mtime 비교 누락 금지.
