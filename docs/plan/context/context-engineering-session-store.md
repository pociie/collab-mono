# Context Engineering — 로컬 Agent 세션 저장소 설계

이 문서는 `resources/plan/context-engineering.md`의 **Phase 3 (Chat Session Search Store)** 를
현재 코드 상태와 **배포 토폴로지**에 맞춰 구체화한 구현 설계다.

상위 문서와의 핵심 차이는 **저장소 소유권**이다.

> 상위 문서 §5.2는 "SQLite는 `apps/services/chat-gateway` 내부 저장소 adapter가 관리한다"라고 적혀 있다.
> 이는 chat 서비스가 사용자 로컬에서 도는 전제에서 나온 서술이다.
> 실제 배포에서는 **chat 서비스가 서버 측 런타임 컴포넌트**이고,
> 사용자 로컬에는 **agent 모듈이 별도로 배포·설치**된다.
> 따라서 채팅 세션 원문/recall 저장소는 서버가 아니라 **로컬 agent 모듈이 소유**한다.
> 이 문서는 그 정정을 반영한다.

---

## 1. 배포 토폴로지와 저장소 소유권

```text
┌─────────────────────────────────────┐        ┌──────────────────────────────────────────┐
│ Server runtime                       │        │ Local runtime (사용자 머신)                 │
│                                      │        │                                            │
│ apps/services/chat-gateway (ChatGateway)     │        │ @collab/feature-agent (별도 배포·설치)       │
│  - 세션 orchestration / 라우팅        │        │  - 로컬 CLI 실행 (claude/codex/ollama)       │
│  - approval / run 상태 emit          │        │  - 로컬 워크스페이스 파일 접근                │
│  - WorkflowAgentPanel 관측 이벤트     │  port  │  - 로컬 컨텍스트 hydration                   │
│                                      │◀──────▶│  - ★ 로컬 SQLite 세션 저장소 (이 문서)        │
│  ※ ephemeral / multi-tenant 가능      │        │  - ★ Session recall / FTS 검색               │
└─────────────────────────────────────┘        └──────────────────────────────────────────┘
                                                  로컬 DB 파일은 사용자 머신에만 존재
```

원칙:

- **서버 컴포넌트는 채팅 원문을 영속 보관하지 않는다.** 서버는 ephemeral·멀티테넌트가 될 수 있으므로,
  대화 원문/추론/trace를 서버 디스크에 두면 데이터 위치와 수명이 불명확해진다.
- **채팅 세션 원문·recall의 단일 진실 원천은 로컬 agent 모듈의 SQLite 파일**이다.
- chat 서버는 세션 저장소를 **직접 알지 않고**, agent 모듈이 제공하는 port로만 append/recall을 요청한다.
- 현재 chat 서비스는 `@collab/feature-agent`를 in-process로 직접 import한다
  ([server-ai-clients.ts](../../../apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts)).
  이 직접 호출 경계가 향후 배포에서 **transport 경계**로 승격된다. 포트 시그니처를 지금 그 경계 기준으로 설계해두면
  배포 분리 시 어댑터만 교체하면 된다(아래 §6).

---

## 2. 현재 상태 (점검 요약)

| 항목                    | 위치                                                                                                                                       | 상태                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| run/trace/manifest 상태 | [chat.gateway.ts:698-706](../../../apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts#L698-L706)   | in-memory `Map`. 서버 재시작 시 소실                |
| `@` 컨텍스트 hydration  | [chat.gateway.ts:270-295](../../../apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts#L270-L295)   | 동작하나 캐시/디렉터리 context-file discovery 없음  |
| manifest snapshot       | [chat.gateway.ts:992-1070](../../../apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts#L992-L1070) | 생성·emit 동작, 영속화 없음                         |
| 세션 저장소             | —                                                                                                                                          | **없음** (`apps/services/chat-gateway/store/` 부재) |
| `SessionRecallPort`     | —                                                                                                                                          | **없음**                                            |
| 컨텍스트 검사 use-case  | —                                                                                                                                          | **없음**                                            |

결론: Phase 3은 "in-memory Map → 로컬 agent 모듈의 append-only SQLite"로 옮기는 작업이며,
이것이 Phase 8 (recall/inspection)의 전제 포트를 제공한다.

---

## 3. 저장소 스키마

로컬 SQLite. 드라이버는 **Node 내장 `node:sqlite`** 를 기본으로 한다 (현재 런타임 `v24.16.0`,
의존성 0, FTS5 포함, "로컬 설치 sqlite" 요구에 부합). 네이티브 빌드가 필요한 `better-sqlite3`는
대체안으로만 둔다.

파일 배치: `features/agent-runtime/adapters/outbound/session-store/chat-session-schema.sql`

```sql
-- 세션: 로컬 워크스페이스 단위. userId를 경로/키에 넣지 않는다(상위 문서 §4.3).
CREATE TABLE IF NOT EXISTS session (
  session_id     TEXT PRIMARY KEY,
  team_id        TEXT,
  project_id     TEXT,
  workspace_path TEXT,
  created_at     INTEGER NOT NULL,
  last_active_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS message (
  message_id        TEXT PRIMARY KEY,
  session_id        TEXT NOT NULL REFERENCES session(session_id),
  request_ref_id    TEXT,
  role              TEXT NOT NULL,          -- user | assistant
  content           TEXT NOT NULL,
  created_at        INTEGER NOT NULL,
  parent_message_id TEXT
);

CREATE TABLE IF NOT EXISTS run (
  run_id               TEXT PRIMARY KEY,
  session_id           TEXT NOT NULL REFERENCES session(session_id),
  request_ref_id       TEXT,
  kind                 TEXT NOT NULL,        -- orchestrator | sub_agent
  status               TEXT NOT NULL,
  agent_label          TEXT,
  manifest_snapshot_id TEXT,
  created_at           INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS trace_event (
  trace_id    TEXT PRIMARY KEY,
  run_id      TEXT NOT NULL REFERENCES run(run_id),
  type        TEXT NOT NULL,
  status      TEXT,
  summary     TEXT NOT NULL,
  detail_json TEXT,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS manifest_snapshot (
  manifest_snapshot_id TEXT PRIMARY KEY,
  run_id               TEXT NOT NULL REFERENCES run(run_id),
  provider             TEXT,
  model                TEXT,
  loaded_context_json  TEXT,
  handoff_json         TEXT,
  budget_report_json   TEXT,
  created_at           INTEGER NOT NULL
);

-- FTS5: 사용자 메시지, assistant 최종 응답, subagent output summary,
--       trace summary, manifest loaded-context label/excerpt (상위 문서 §5.2)
CREATE VIRTUAL TABLE IF NOT EXISTS recall_fts USING fts5(
  kind,            -- message | run_output | trace | manifest_context
  ref_id,          -- 원본 행 식별자
  session_id,
  run_id,
  body,            -- 검색 대상 원문
  tokenize = 'unicode61'
);
```

저장 규칙(상위 문서 §5.2):

- 모든 쓰기는 **append-only**. run 상태 변화는 새 trace_event로 남기고 run.status만 갱신.
- 민감 정보·첨부 전문은 정책에 따라 저장하지 않거나 redact (현재 hydrator의 `BLOCKED_PATTERNS` 재사용).
- 검색 결과는 LLM 요약이 아니라 **원문 message + 주변 run metadata**를 함께 반환.

DB 파일 위치: 로컬 agent 런타임 데이터 디렉터리. 워크스페이스 단위로 분리.
예) `<workspaceRoot>/.collab/memory/session.db`
(이미 gateway가 `.collab.artifact/agents/...`를 로컬에서 읽으므로 동일 루트 규약 사용).

---

## 4. 포트 설계 (`features/agent-runtime`)

저장소는 agent 모듈이 소유하되, 도메인/use-case는 SQLite를 알지 않는다.

### 4.1 Outbound port — `session-recall-port.ts`

`features/agent-runtime/application/ports/outbound/session-recall-port.ts`

```typescript
export interface SessionLogAppend {
  // append-only 기록 (orchestrator/subagent run, message, trace, manifest)
  appendMessage(input: AppendMessageInput): Promise<void>;
  appendRun(input: AppendRunInput): Promise<void>;
  updateRunStatus(runId: string, status: string): Promise<void>;
  appendTrace(input: AppendTraceInput): Promise<void>;
  appendManifest(input: AppendManifestInput): Promise<void>;
}

export interface SessionRecallQuery {
  // FTS 검색 — 원문 + 주변 run metadata 반환
  search(input: {
    sessionId?: string;
    query: string;
    kinds?: Array<'message' | 'run_output' | 'trace' | 'manifest_context'>;
    limit?: number;
  }): Promise<SessionRecallHit[]>;
}

export interface SessionRecallHit {
  kind: 'message' | 'run_output' | 'trace' | 'manifest_context';
  refId: string;
  sessionId: string;
  runId?: string;
  excerpt: string; // 매칭 본문
  source: string; // Context Stack 출처 표기용 label
  createdAt: number;
}

export type SessionRecallPort = SessionLogAppend & SessionRecallQuery;
```

### 4.2 Inbound port + use-case — recall 판단

`features/agent-runtime/application/ports/inbound/recall-session.ts`
`features/agent-runtime/application/use-cases/recall-session-use-case.ts`

- Orchestrator가 "이전 분석 이어서" 류 요청을 받으면 recall 필요 여부를 판단하고,
  `SessionRecallPort.search()` 결과를 budget 안에서 context block으로 조립한다.
- 이 use-case는 Phase 8 inspection (`inspect-context-use-case`)과 같은 디렉터리에 들어가며,
  inspection이 recall 결과의 출처를 manifest `loadedContext`에 반영한다.

### 4.3 Adapter — 로컬 SQLite 구현

`features/agent-runtime/adapters/outbound/session-store/sqlite-session-store.ts`

- `node:sqlite`의 `DatabaseSync` 사용. 스키마는 §3의 `.sql`을 부팅 시 `exec()`.
- `index.ts`에서 `createSqliteSessionStore({ dbPath })` 팩토리로 export
  (`nodeWorkspaceContextHydrator`와 동일한 노출 패턴, [index.ts:207-209](../../features/agent-runtime/index.ts#L207-L209)).
- 쓰기는 트랜잭션으로 묶고, message/run/trace 기록 시 `recall_fts`에 동시 insert.

---

## 5. Gateway 마이그레이션 (in-memory Map → port)

[chat.gateway.ts:698-706](../../../apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts#L698-L706)의 Map들을 단계적으로 교체:

1. `createOrchestratorRun` / `createSubAgentRun` → `appendRun`
2. `emitRunTrace` → emit 후 `appendTrace` (이벤트 emit은 그대로 유지: WorkflowAgentPanel은 실시간 stream + 영속 log 둘 다 사용)
3. `createManifestSnapshot` → emit 후 `appendManifest`
4. `updateOrchestratorRun`/`updateSubAgentRun`의 status 변경 → `updateRunStatus`
5. `statusSnapshot()`의 즉시 조회용 Map은 **세션 내 hot cache로 유지**하고,
   재시작/recall은 SQLite를 원천으로 한다 (UI 현재 상태 = projection, 장기 원천 = append log; 상위 문서 §5.2).

주의: 이 단계에서 gateway는 여전히 `@collab/feature-agent`를 직접 import하므로
**port 주입은 in-process**다. §6에서 transport로 분리.

---

## 6. 배포 분리 시 경계 (향후)

현재(in-process) → 향후(서버/로컬 분리) 전환은 **어댑터 교체**로 끝나도록 포트를 설계한다.

```text
[현재]  ChatGateway ──(직접 import)──▶ SqliteSessionStore (같은 프로세스, 로컬)

[향후]  ChatGateway(서버) ──(RPC/WS transport)──▶ Local Agent Runtime ──▶ SqliteSessionStore
                                                   (사용자 머신)
```

- 포트 시그니처는 전부 `Promise` 비동기 → transport 승격 시에도 호출부 변경 없음.
- 서버는 `SessionRecallPort`의 **transport client 어댑터**를 주입받고,
  로컬 agent 런타임이 **server 어댑터**로 동일 포트를 구현한다.
- `WorkflowAITraceEvent`/manifest DTO는 이미 직렬화 가능한 평면 구조라 transport에 적합.

이 문서의 §3~§5는 transport 분리 전에도 **로컬 agent 모듈 안에서 완결**되도록 작성되어 있어,
배포 토폴로지가 확정되기 전에 선구현이 가능하다.

---

## 7. 작업 체크리스트

- [x] `features/agent-runtime/application/ports/outbound/session-recall-port.ts` 추가
- [x] `features/agent-runtime/adapters/outbound/session-store/chat-session-schema.ts` 추가
      (tsc 단독 빌드가 `.sql`을 복사하지 않아 `.sql` → `.ts` 인라인 상수로 조정)
- [x] `features/agent-runtime/adapters/outbound/session-store/sqlite-session-store.ts` (`node:sqlite`) 추가
- [x] `features/agent-runtime/index.ts`에 `createSqliteSessionStore` export
- [x] `node:sqlite` 가용성 가드 (`createRequire`로 로드 실패 시 no-op 저장소 폴백)
- [x] append + FTS search 스모크 테스트 통과 (한/영 혼합, kind 필터, 세션 스코프)
- [x] `appendRunOutput` 포트/어댑터 추가 (subagent 산출물 recall 인덱싱)
- [x] gateway에 워크스페이스별 store 레지스트리 + `runPersistence` 배선 (§5)
      — `createOrchestratorRun`/`createSubAgentRun`/`emitRunTrace`/`updateSubAgentRun`/
      `updateOrchestratorRun`/`createManifestSnapshot`에 append 호출 추가 (기존 Map·emit 불변, 추가 계층)
- [x] 파일 기반 영속화 + 재시작 후 recall 검증 (`<workspaceRoot>/.collab/memory/session.db`)
- [x] `.gitignore`에 `.collab/memory/` 추가
- [x] **recall 발동 = 채팅 `@` 미션/채팅 컨텍스트 참조 (상의 확정).** 자동 휴리스틱/항상-recall 아님
- [x] `getRunRecall(runId)` 포트/어댑터 (by-id 복원) + sub-agent `instruction` 저장
- [x] `hydrateContextRefs`에 store fallback 추가 — @ run 참조가 in-memory Map에 없으면(재시작 등) durable recall
- [x] `contextRefsPrompt`가 recall된 ref 내용을 모델 입력에 주입 (Map 우선, store fallback)
- [x] Context Stack 출처 표기 — recall된 run 참조를 `session_recall` kind로 manifest loadedContext에 표기.
      **WorkflowAgentPanel 코드 변경 없음**: 기존 loadedContext 렌더링이 `kind.replace(/_/g,' ')` → "session recall"로 기존 스타일대로 표시
- [x] by-id recall 재시작 복원 스모크 테스트 통과 (orchestrator/sub)
- [ ] 다음: `@chat`/`@session`/`@mission` 멘션 UI에서 FTS 검색 기반 참조 추가 (현재는 기존 run 참조의 durable hydration까지)
- [ ] 첨부 파일 redact 정책 + FTS 한/영 토크나이저 전략

### 후속 메모

- FTS 한/영 교착(예: "Hermes는"이 한 토큰) → 공백 분리 용어만 매칭. recall 증분에서
  토크나이저/쿼리 전략(트라이그램 등) 재검토.
- `runPersistence`/기존 run Map은 현재 무한 증가(기존 코드와 동일 특성). 세션 GC는 후속 과제.

## 8. 완료 기준 (상위 문서 §5.2)

- 채팅 메시지·run·trace가 로컬 SQLite에 append-only로 저장된다.
- 서버 재시작 후에도 로컬에서 이전 응답/subagent 결과/trace summary를 FTS로 찾을 수 있다.
- "지난번 분석 이어서" 요청 시 SQLite 검색 결과가 budget 통과 후 context로 주입된다.
- 검색 결과 출처가 WorkflowAgentPanel Context Stack에 표시된다.
- **서버 chat 컴포넌트는 채팅 원문을 영속 보관하지 않는다.**

---

## 9. 결정 사항 / 미해결

확정 (2026-06-21):

- **로컬 DB 파일 위치: `<workspaceRoot>/.collab/memory/session.db`**.
  워크스페이스 git 동기화 대상에서 제외 (`.gitignore`에 `.collab.artifact/` 또는 `.collab/memory/` 확인·추가).
- **드라이버: Node 내장 `node:sqlite`** (`DatabaseSync`). 네이티브 빌드 의존성 없음.
- 멀티 워크스페이스: **workspaceRoot 1개 = session.db 1개** 가정.

gateway 배선 결정 (2026-06-21 상의 확정):

- **저장소 획득: workspaceRoot별 레지스트리 캐시.** gateway 상단에 `getSessionStore(workspaceRoot)`
  헬퍼를 두고 `workspaceRoot → SessionRecallPort`를 lazy 생성·캐시한다. DB는 `<workspaceRoot>/.collab/memory/session.db`.
- **sessionId: workspacePath 파생, 워크스페이스당 1세션.** `ws:<sha1(workspacePath)>`.
  `teamId`/`projectId`는 session 행의 메타 컬럼으로 저장.
- **workspacePath 부재 시: 기존 구조 재사용.** SQLite는 기존 in-memory Map(run/trace/manifest hot cache)
  **위에 얹는 추가 영속 계층**이다. workspaceRoot가 없으면 no-op 저장소를 반환해 동작이 오늘과 동일하게 유지된다.
  영속화는 항상 "기존 Map write + emit"에 더해지는 추가 호출이라, 저장소가 no-op이어도 기존 경로가 그대로 동작한다.

배선 방식 (구현 세부):

- 동시 소켓 환경에서 runId가 어느 store/session에 속하는지 추적하기 위해 모듈 레벨
  `runPersistence: Map<runId, { store; sessionId }>`를 둔다.
- `createOrchestratorRun`은 핸들러에서 resolve한 `{ store, sessionId }`를 받아 `ensureSession` + `appendRun` 후
  `runPersistence`에 등록한다. `createSubAgentRun`은 부모 orchestratorRun의 persistence를 상속한다.
- `emitRunTrace`/`createManifestSnapshot`은 runId로 `runPersistence`를 조회해 추가 append한다.
- run status 전이는 `updateOrchestratorRun`/`updateSubAgentRun`에서 `patch.status`가 있을 때 `updateRunStatus`.
- 사용자 메시지·최종 assistant 응답은 핸들러에서 `appendMessage`.
- 이 증분은 **append-only 영속화까지만**이다. recall(search → context 주입)은 Phase 8과 함께 별도 증분.

recall 발동 결정 (2026-06-25 상의 확정):

- **recall은 채팅 창에서 `@`로 미션/채팅 컨텍스트를 참조했을 때만 발동.** 자동 휴리스틱 키워드 트리거나
  매 프롬프트 top-K recall이 아니다. 즉 recall = `@` run/chat 참조의 **durable hydration 백엔드**다.
  현재 증분은 기존 `orchestrator_run`/`sub_agent_run` 참조를 in-memory Map이 비었을 때 SQLite에서 복원하는 데까지.
  FTS 검색 기반 `@session`/`@mission` 신규 멘션은 다음 증분(멘션 UI 포함).

아직 미해결:

- 첨부 파일 전문 redact 정책의 구체 규칙 (FTS 검색 멘션 증분 진입 시 상의).
- FTS 한/영 교착 토크나이저 전략 (검색 멘션 증분에서 재검토).
