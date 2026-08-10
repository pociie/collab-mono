// Chat 세션 로컬 SQLite 스키마 (node:sqlite).
//
// tsc 단독 빌드는 .sql 파일을 dist로 복사하지 않으므로, 런타임에서 안정적으로 적용되도록
// DDL을 TS 상수로 인라인한다. 이 문자열이 스키마의 단일 원천이다.
//
// 설계 문서: resources/plan/context-engineering-session-store.md §3

export const CHAT_SESSION_SCHEMA_V3_DDL = `
CREATE TABLE IF NOT EXISTS runtime_schema_version (
  version    INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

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

-- 실행 세션의 정식 제어 면. 기존 session/run/message 테이블은 recall 호환 면으로 유지한다.
CREATE TABLE IF NOT EXISTS work_session (
  session_id                    TEXT PRIMARY KEY,
  team_id                       TEXT,
  project_id                    TEXT,
  workspace_path                TEXT,
  state                         TEXT NOT NULL,
  revision                      INTEGER NOT NULL,
  plan_ref                      TEXT,
  readiness_ref                 TEXT,
  active_slice_ref              TEXT,
  composition_ref               TEXT,
  coordinator_mode              TEXT,
  integration_owner_binding_ref TEXT,
  created_at                    TEXT NOT NULL,
  updated_at                    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS composition_snapshot (
  composition_id                TEXT PRIMARY KEY,
  session_id                    TEXT NOT NULL,
  loop_id                       TEXT NOT NULL,
  framework_catalog_ref         TEXT NOT NULL,
  project_authority_map_ref     TEXT,
  merge_order_json              TEXT NOT NULL,
  coordinator_mode              TEXT NOT NULL,
  integration_owner_binding_ref TEXT,
  profile_refs_json             TEXT NOT NULL,
  human_gates_json              TEXT NOT NULL,
  user_runtime_selection_ref    TEXT,
  narrowed_fields_json          TEXT NOT NULL,
  source_digest                 TEXT,
  resolved_at                   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_composition_session
  ON composition_snapshot(session_id, resolved_at);

CREATE TABLE IF NOT EXISTS agent_binding (
  binding_id              TEXT PRIMARY KEY,
  composition_id          TEXT NOT NULL,
  session_id              TEXT NOT NULL,
  agent_id                TEXT NOT NULL,
  responsibility_class    TEXT NOT NULL,
  source_layer            TEXT NOT NULL,
  profile_ref             TEXT,
  activation              TEXT NOT NULL,
  authority_mode          TEXT NOT NULL,
  outcome_contract        TEXT NOT NULL,
  output_contract         TEXT NOT NULL,
  parent_binding_id       TEXT,
  validator_binding_id    TEXT,
  decision_scopes_json    TEXT NOT NULL,
  non_authority_json      TEXT NOT NULL,
  delegation_policy_json  TEXT NOT NULL,
  commit_boundary         TEXT NOT NULL,
  escalation_triggers_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_agent_binding_session
  ON agent_binding(session_id, composition_id);

CREATE TABLE IF NOT EXISTS assignment (
  assignment_id             TEXT PRIMARY KEY,
  session_id                TEXT NOT NULL,
  run_id                    TEXT NOT NULL,
  parent_assignment_id      TEXT,
  binding_id                TEXT NOT NULL,
  worker_ref                TEXT NOT NULL,
  agent_id                  TEXT NOT NULL,
  objective                 TEXT NOT NULL,
  output_contract           TEXT NOT NULL,
  status                    TEXT NOT NULL,
  read_refs_json            TEXT NOT NULL,
  write_scope_json          TEXT NOT NULL,
  resource_claim_refs_json  TEXT NOT NULL,
  validation_refs_json      TEXT NOT NULL,
  stop_conditions_json      TEXT NOT NULL,
  user_runtime_selection_ref TEXT,
  narrowed_fields_json      TEXT NOT NULL,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_assignment_session
  ON assignment(session_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_assignment_parent
  ON assignment(parent_assignment_id);

CREATE TABLE IF NOT EXISTS ownership_claim (
  claim_id                  TEXT PRIMARY KEY,
  session_id                TEXT NOT NULL,
  assignment_id             TEXT NOT NULL,
  owner_agent_id            TEXT NOT NULL,
  scope_kind                TEXT NOT NULL,
  scope_ref                 TEXT NOT NULL,
  mode                      TEXT NOT NULL,
  state                     TEXT NOT NULL,
  lease_expires_at          TEXT,
  transferred_from_claim_id TEXT,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_claim_active_scope
  ON ownership_claim(session_id, state, scope_ref);

CREATE TABLE IF NOT EXISTS decision_record (
  decision_id       TEXT PRIMARY KEY,
  session_id        TEXT NOT NULL,
  assignment_id     TEXT,
  kind              TEXT NOT NULL,
  authority         TEXT NOT NULL,
  outcome           TEXT NOT NULL,
  rationale         TEXT NOT NULL,
  evidence_refs_json TEXT NOT NULL,
  created_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session_event (
  event_offset  INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id      TEXT NOT NULL UNIQUE,
  session_id    TEXT NOT NULL,
  slice_ref     TEXT,
  run_id        TEXT,
  assignment_id TEXT,
  type          TEXT NOT NULL,
  status        TEXT NOT NULL,
  correlation_id TEXT,
  causation_id  TEXT,
  payload_json  TEXT,
  created_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_event_stream
  ON session_event(session_id, event_offset);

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

/**
 * Legacy schema bootstrap retained for the recall store. The strict model-cost
 * store uses the ordered migrator and therefore inserts every version marker
 * only after its migration transaction has completed.
 */
export const CHAT_SESSION_SCHEMA = `${CHAT_SESSION_SCHEMA_V3_DDL}
INSERT OR IGNORE INTO runtime_schema_version (version, applied_at)
VALUES (3, CURRENT_TIMESTAMP);
`;
