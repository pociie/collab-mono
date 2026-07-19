# Context Engineering — Hydrator 강화 설계 (Phase 2)

상위 문서 `resources/plan/context-engineering.md`의 **Phase 2 (Context Hydrator 단일화)** 중
이번 증분에서 진행하는 범위와, **프론트 노출 내용 보존** 제약을 어떻게 지키는지 정리한다.

## 1. 범위

| 항목 | 이번 증분 | 비고 |
|---|---|---|
| 디렉터리 context-file discovery | ✅ | 발견 내용은 **prompt에만** 주입, 표시 불변 |
| request-local 중복 제거 | ✅ | 같은 path는 한 번만 read (hydrate 1콜 내) |
| document/mission 서비스 조회 | ⏸️ 연기 | workspace read 클라이언트 필요 → 별도 증분 |
| cross-request 캐시 | ⏸️ 연기 | mtime 무효화 없이는 staleness 리스크 |

## 2. 노출 내용 보존 원칙

- WorkflowAgentPanel Context Stack의 **디렉터리 항목 excerpt는 tree 기반 그대로** 유지한다.
- discovery로 발견한 context 파일은 `HydratedWorkspaceDirectoryRef.contextFiles`로 실어 나르되,
  **manifest loadedContext의 디렉터리 excerpt 계산은 바꾸지 않는다**(여전히 `tree.slice(0,160)`).
- 즉 discovery는 `contextRefsPrompt`(모델 입력)에서만 렌더된다. 화면 표시 항목/내용은 변하지 않는다.

## 3. 구현

### 3.1 `nodeWorkspaceContextHydrator` (features/agent-runtime)

- `HydratedWorkspaceDirectoryRef`에 `contextFiles?: ReadonlyArray<{ name; path; content; truncated }>` 추가.
- 디렉터리 hydrate 시, target 디렉터리에서 **workspaceRoot까지 상위로 올라가며** 알려진 context 파일을 발견한다
  (Hermes "하위 디렉터리 접근 시 주변 context file 발견" 참고).
- `CONTEXT_FILE_NAMES = ['.collab.md', 'AGENTS.md', 'CLAUDE.md', '.cursorrules', '.hermes.md']`.
- 기존 가드 재사용: `isWithinRoot`, `BLOCKED_PATTERNS`, `maxFileChars`. 총 개수 캡(기본 6).
- request-local 중복 제거: `hydrate()` 한 콜 안에서 이미 읽은 file path는 다시 읽지 않는다.

### 3.2 Gateway

- `ChatContextRefDto`의 `workspace_directory`에 `contextFiles?` 추가(hydrated ref가 그대로 흐름).
- `contextRefsPrompt`의 디렉터리 분기에서 `contextFiles` 블록을 prompt에 덧붙인다.
- `createManifestSnapshot`의 loadedContext 디렉터리 매핑은 **변경하지 않는다**(excerpt = tree 기반 유지).

## 4. 완료 기준 / 진척

- [x] `HydratedWorkspaceDirectoryRef.contextFiles` + `DiscoveredContextFile` 타입 추가
- [x] `nodeWorkspaceContextHydrator`: 디렉터리→root 상위 walk로 context 파일 발견(`.collab.md`/AGENTS/CLAUDE/.cursorrules/.hermes.md, 캡 6)
- [x] request-local `seen` dedup — 같은 file path 1회만 read
- [x] gateway `ChatContextRefDto.workspace_directory.contextFiles` + `contextRefsPrompt` 디렉터리 분기에 prompt 블록
- [x] manifest loadedContext 디렉터리 excerpt = tree 기반 **불변** (표시 보존)
- [x] 스모크: 상위 walk 발견(CLAUDE+AGENTS) / `.env` 차단 / 중복 ref dedup 검증
- [x] agent 빌드 / chat typecheck / React 0 에러

검증된 완료 기준:

- @ 디렉터리 참조 시 주변 AGENTS/CLAUDE/.collab 지침이 모델 입력(prompt)에 포함된다.
- 같은 request에서 같은 파일 path를 두 번 read하지 않는다.
- WorkflowAgentPanel Context Stack의 표시 항목·excerpt는 이전과 동일하다(노출 내용 불변).

## 5. @document body hydration (workspace read)

연동 방식(확정): chat 서비스의 기존 패턴(team-settings-client) 재사용 — **HTTP fetch + DTO 로컬 미러링**,
cross-app 의존 없음. dapr invoke 아님.

- 엔드포인트: `GET {WORKSPACE_SERVICE_URL}/workspace/dashboard-overview?teamId&activeDocId=<docId>`.
  `activeDocument.lines`(goal DoD/title 상위 5)가 "body 요약"이다. `activeDocument.id !== docId`면 사용 안 함(오탐 방지).
- 클라이언트: `apps/services/chat-gateway/ai/workspace-document-client.ts` (`fetchDocumentBody(teamId, docId)`), 타임아웃·실패 시 null.
- gateway `hydrateContextRefs(refs, workspacePath, store, teamId)`: `mission_doc` ref에 body 요약을 채운다.
- **표시 보존**: body는 `mission_doc.body`(신규 필드)로 실어 `contextRefsPrompt`(모델 입력)에서만 렌더.
  manifest loadedContext의 mission_doc excerpt는 **클라이언트 메타 그대로**(디렉터리 contextFiles와 동일 원칙).

상태: ✅ 구현 대상(이번 증분).

## 6. 연기/후속

- mtime 기반 cross-request 캐시.
- 문서 전체 본문(blocks 전문) — 현재는 lines 요약까지.
