# 01. `@diff` · `@url` Context Ref (Phase 1)

## 목표

`@` 멘션으로 **git diff**와 **URL(web fetch 결과)**를 컨텍스트로 첨부할 수 있게 한다.
상위 문서 §5.1의 `@diff`, `@url` 행. 기존 ref 6종(chat_message/workspace_file/workspace_directory/
mission_doc/orchestrator_run/sub_agent_run)에 2종을 추가한다.

## 현재 상태 (근거)

진척:

- ✅ `@diff`: 단일 "워크스페이스 변경" 멘션으로 현재 git diff를 컨텍스트에 첨부.
- ⏸️ `@url`: 외부 네트워크/SSRF/tool policy 세부 정책 확정 뒤 진행.

- `ChatContextRefDto`는 `git_diff`까지 확장됨. `@url`은 아직 없음.
  - 계약: `apps/web/react/src/lib/chat-client/chat-session-contract.ts:22-59`
  - gateway 미러 타입: `apps/services/chat-gateway/chat.gateway.ts` (ChatContextRefDto union)
- **빌딩 블록은 이미 있음**:
  - git diff: gateway `summarizeGitDiff()` / `filePatch()` (`chat.gateway.ts:538` 부근), trace type `git_diff` 존재.
  - web fetch: `features/agent-runtime/adapters/outbound/model-execution/browser-fetch.ts`, toolPolicy `browserFetch`.

## 진행 방법

### A. `@diff`

1. 계약 + gateway 미러에 ref 추가:
   ```ts
   | { kind: 'git_diff'; id: string; label: string; excerpt?: string;
       summary?: string; files?: Array<{ path: string; patch?: string }> }
   ```
2. 멘션 소스: `use-mention-search.ts`에 "변경(diff)" 그룹 추가. 현재 워크스페이스 변경 파일을
   로컬 FS 인덱스/`git status`로 노출하거나, "전체 변경" 단일 항목으로 시작(간단).
   - 단순안: 단일 `@diff` 항목 → 선택 시 `{ kind:'git_diff', id:'workspace-diff', label:'워크스페이스 변경' }` ref 첨부.
3. gateway hydrate: `hydrateContextRefs`에 `git_diff` 분기 추가 → `summarizeGitDiff(workspaceRoot, paths)` 재사용해
   summary + 파일별 patch를 ref에 채움(**budget 종류 = gitDiff 16k**, `budgetKindForContextKind`에 매핑 추가).
4. `contextRefsPrompt`에 `git_diff` 블록 렌더(요약 + 파일별 patch 일부).
5. budget: `context-budget.ts`의 `budgetKindForContextKind`에 `git_diff → 'gitDiff'` 추가.
   gateway `refPrimaryContentLength`/`applyCompaction`에 `git_diff` 분기 추가(patch 합 기준).

### B. `@url`

1. 계약 + gateway 미러에 ref 추가:
   ```ts
   | { kind: 'url'; id: string; url: string; label: string; content?: string; truncated?: boolean }
   ```
2. 멘션: 사용자가 `@https://...` 형태로 입력 시 URL을 감지해 ref 생성(멘션 검색 그룹 없이 입력 파싱).
   - `detectMention`/입력 핸들러에서 URL 패턴 감지 → `url` ref 후보.
3. gateway hydrate: `url` 분기에서 **tool policy(`browserFetch`) 확인 후** `browser-fetch.ts`로 fetch,
   결과를 content에 채움(크기 제한·truncated). policy가 disabled면 fetch 생략하고 라벨만.
4. `contextRefsPrompt` + budget(toolResults 또는 explicitFileRefs로 매핑) + compaction 분기 추가.

## 참조 파일

- 계약: `apps/web/react/src/lib/chat-client/chat-session-contract.ts`
- gateway: `apps/services/chat-gateway/chat.gateway.ts` (ChatContextRefDto, hydrateContextRefs, contextRefsPrompt, refPrimaryContentLength, applyCompaction, budgetItemsFromContext)
- git diff: `summarizeGitDiff`/`filePatch` (동 파일)
- web fetch: `features/agent-runtime/adapters/outbound/model-execution/browser-fetch.ts`
- budget: `features/agent-runtime/application/context-budget.ts` (`budgetKindForContextKind`)
- 멘션: `apps/web/react/src/pages/workspace/components/chat/use-mention-search.ts`, `OrchestratorChat.client.tsx`

## 완료 기준

- `@diff` 첨부 시 현재 워크스페이스 변경의 git diff 요약/patch가 모델 입력에 포함된다.
- `@url` 첨부 시 tool policy 허용 하에 fetch 결과가 포함되고, 거부 시 라벨만 남는다.
- 두 ref 모두 종류별 budget·compaction·inspection budget 매핑을 통과한다.
- Context Stack(loadedContext)에 출처가 기존 스타일대로 표시된다(표시 추가만, 기존 항목 불변).

## 주의

- `@url` fetch는 외부 네트워크 호출 — 반드시 `toolPolicy.browserFetch` 게이팅. 민감 URL/SSRF 방지 패턴 검토.
- 멘션 UI에 불필요한 항목을 늘리지 말 것(@diff 단일 항목으로 시작 권장).
