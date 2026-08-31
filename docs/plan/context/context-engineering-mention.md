# Context Engineering — @ 멘션 확장 설계

`@`로 첨부하는 컨텍스트를 **기존 파일/디렉터리 멘션 인프라를 재사용**해 확장한다.
새 UI를 만들지 않고 `useMentionSearch` + `MentionFileFinder` + 칩 렌더를 그대로 쓴다.
UI에는 기능에 불필요한 내용을 넣지 않는다(사용자 요구).

## 현재 멘션 인프라 (재사용 대상)

- [use-mention-search.ts](../../../apps/web/react/src/pages/workspace/components/chat/use-mention-search.ts):
  `matches()` 필터로 그룹 구성(미션 문서 / 대화 컨텍스트 / 워크스페이스 파일 / 최근 파일).
- [MentionFileFinder.tsx](../../../apps/web/react/src/pages/workspace/components/chat/MentionFileFinder.tsx): 그룹/아이템 렌더(아이콘·label·subtitle·badge).
- `handleMentionSelect`: 선택 시 `ChatContextRefDto`를 만들어 `setContextRefs`에 추가. 칩은 `💬 label`로 균일 렌더.

## 1. @document / @mission — 완료

목표: 파일/디렉터리처럼 `@`로 문서/미션을 첨부. 기존 필터·렌더 재사용.

- `useMentionSearch`: '미션 문서' 그룹을 `documentsById` 검색으로 확장(현재 미션 문서 우선 정렬, 캡 6).
  각 항목에 `context.contextRef = { kind:'mission_doc', id, label, excerpt }` 부착.
- `handleMentionSelect`: 분기를 `item.kind==='chat-context'` → **`item.context`** 로 일반화.
  chat-context와 mission-doc가 같은 경로로 첨부된다.
- 서버: `mission_doc`는 `contextRefsPrompt`/manifest/inspection budget 전 경로가 이미 처리 → gateway 변경 불필요.
- 스코프: 스토어에 title+메타만 있어 contextRef는 title+메타(source/dueDate/미션후보 수)까지. **full body hydration은 연기**
  (workspace read API 증분, `context-engineering-hydrator.md` §5).

상태: ✅ 구현·React typecheck 통과. 기존 멘션 UI/칩 그대로, 추가 UI 없음.

## 2. @session — FTS 검색 멘션 — 완료

결정(상의): @session도 다른 @ 그룹과 **동일 멘션 UI/기능 내에서** 제공.
FTS는 서버 세션 저장소(per-workspace SQLite)에 있으므로, 워크스페이스 파일 인덱스가 비동기로 채워지는 것과
같은 방식으로 **서버 FTS를 비동기 멘션 그룹('세션 검색')으로 통합**한다.

데이터 흐름(서버 라운드트립):

```text
@ 입력(디바운스 200ms)
  → searchSession(query, workspacePath)  [connected일 때만]
  → search_session 소켓 커맨드
  → gateway handleSearchSession: sessionPersistenceFor(workspacePath) → store.search(kinds: message|run_output, limit 8)
  → session_search_results 이벤트
  → useChatSession이 최신 queryId 결과만 반영(stale 무시)
  → '세션 검색' 멘션 그룹 (인메모리 대화 컨텍스트와 sourceId 중복 제외)
```

선택 시 첨부 매핑:

- `run_output` hit → `sub_agent_run` ref (durable recall hydration 활용).
- `message` hit → `chat_message` ref (excerpt를 content로).

변경 파일:

- 계약: `search_session` inbound, `session_search_results` outbound, `SessionSearchHitDto`.
- `chat-service-client.ts`: 커맨드 emit + 결과 리스닝.
- `chat.gateway.ts`: `@SubscribeMessage('search_session')` 핸들러(서버 FTS 호출).
- `use-chat-session.ts`: `sessionSearchHits` 상태 + `searchSession` 액션 + 최신 queryId 가드.
- `OrchestratorChat`: 디바운스 검색(connected 가드) + hit→mention 매핑.
- `use-mention-search.ts`: '세션 검색' 그룹(중복 제외, 서버가 이미 FTS 필터하므로 재필터 안 함).

UI: 기존 MentionFileFinder 렌더 재사용, badge 'SESSION'만. 추가 UI chrome 없음.

상태: ✅ 구현·chat typecheck·React 0 에러. 그룹은 서버 hit가 있을 때만 표시.
