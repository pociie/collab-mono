// Chat 세션 로컬 SQLite 스키마 (node:sqlite).
//
// tsc 단독 빌드는 .sql 파일을 dist로 복사하지 않으므로, 런타임에서 안정적으로 적용되도록
// DDL을 TS 상수로 인라인한다. 이 문자열이 스키마의 단일 원천이다.
//
// 설계 문서: resources/plan/context-engineering-session-store.md §3

export const CHAT_SESSION_SCHEMA = `
-- 세션: 로컬 워크스페이스 단위. userId를 경로/키에 넣지 않는다.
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
  session_id        TEXT NOT NULL,
  request_ref_id    TEXT,
  role              TEXT NOT NULL,
  content           TEXT NOT NULL,
  created_at        INTEGER NOT NULL,
  parent_message_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_message_session ON message(session_id, created_at);

CREATE TABLE IF NOT EXISTS run (
  run_id               TEXT PRIMARY KEY,
  session_id           TEXT NOT NULL,
  request_ref_id       TEXT,
  kind                 TEXT NOT NULL,
  status               TEXT NOT NULL,
  agent_label          TEXT,
  instruction          TEXT,
  manifest_snapshot_id TEXT,
  output_summary       TEXT,
  created_at           INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_run_session ON run(session_id, created_at);

CREATE TABLE IF NOT EXISTS trace_event (
  trace_id    TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL,
  run_id      TEXT NOT NULL,
  type        TEXT NOT NULL,
  status      TEXT,
  summary     TEXT NOT NULL,
  detail_json TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trace_run ON trace_event(run_id, created_at);

CREATE TABLE IF NOT EXISTS manifest_snapshot (
  manifest_snapshot_id TEXT PRIMARY KEY,
  session_id           TEXT NOT NULL,
  run_id               TEXT NOT NULL,
  provider             TEXT,
  model                TEXT,
  loaded_context_json  TEXT,
  handoff_json         TEXT,
  budget_report_json   TEXT,
  created_at           INTEGER NOT NULL
);

-- FTS5: 사용자 메시지, assistant 최종 응답, subagent output summary,
--       trace summary, manifest loaded-context label/excerpt.
-- 검색 대상은 source/body만 인덱싱하고, 나머지 메타 컬럼은 UNINDEXED로 보관한다.
CREATE VIRTUAL TABLE IF NOT EXISTS recall_fts USING fts5(
  kind UNINDEXED,
  ref_id UNINDEXED,
  session_id UNINDEXED,
  run_id UNINDEXED,
  source,
  body,
  created_at UNINDEXED,
  tokenize = 'unicode61'
);
`;
