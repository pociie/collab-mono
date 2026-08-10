import { CHAT_SESSION_SCHEMA } from '../session-store/chat-session-schema.js';

export const RUNTIME_LEDGER_SCHEMA_VERSION = 4 as const;

export const SCHEMA_3_APPLICATION_TABLES = [
  'agent_binding',
  'assignment',
  'composition_snapshot',
  'decision_record',
  'manifest_snapshot',
  'message',
  'ownership_claim',
  'recall_fts',
  'run',
  'runtime_schema_version',
  'session',
  'session_event',
  'trace_event',
  'work_session',
] as const;

export const SCHEMA_3_APPLICATION_INDEXES = [
  'idx_agent_binding_session',
  'idx_assignment_parent',
  'idx_assignment_session',
  'idx_claim_active_scope',
  'idx_composition_session',
  'idx_message_session',
  'idx_run_session',
  'idx_session_event_stream',
  'idx_trace_run',
] as const;

export const RUNTIME_LEDGER_V4_TABLES = [
  'assignment_revision',
  'binding_revision',
  'composition_revision',
  'immutable_artifact',
  'managed_document',
  'managed_document_acceptance',
  'managed_document_link',
  'managed_document_payload',
  'managed_document_revision',
  'managed_document_validation',
  'migration_finding',
  'operation_receipt',
  'ownership_claim_event',
  'pre_dispatch_checkpoint_fact',
  'projection_cursor',
  'runtime_evidence',
  'runtime_ledger_session',
  'runtime_schema_state',
  'source_promotion',
  'work_checkpoint',
  'work_checkpoint_resource',
  'work_history_event',
] as const;

export const RUNTIME_LEDGER_V4_INDEXES = [
  'assignment_revision_session',
  'binding_revision_session',
  'composition_revision_session',
  'managed_document_acceptance_revision',
  'managed_document_link_revision',
  'managed_document_revision_document',
  'managed_document_validation_revision',
  'migration_finding_session',
  'operation_receipt_session',
  'ownership_claim_event_session',
  'runtime_evidence_session',
  'source_promotion_revision',
  'work_checkpoint_session',
  'work_history_event_stream',
] as const;

export const RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES = [
  ...SCHEMA_3_APPLICATION_TABLES,
  ...RUNTIME_LEDGER_V4_TABLES,
] as const;

export const RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES = [
  ...SCHEMA_3_APPLICATION_INDEXES,
  ...RUNTIME_LEDGER_V4_INDEXES,
] as const;

const SCHEMA_3_VERSION_INSERT = `INSERT OR IGNORE INTO runtime_schema_version (version, applied_at)
VALUES (3, CURRENT_TIMESTAMP);`;

export const SCHEMA_3_COMPATIBILITY_DDL = CHAT_SESSION_SCHEMA.replace(SCHEMA_3_VERSION_INSERT, '');

export const RUNTIME_LEDGER_V4_DDL = `
CREATE TABLE runtime_schema_state (
  singleton_id     INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  version          INTEGER NOT NULL CHECK (version = 4),
  migration_id     TEXT NOT NULL,
  applied_digest   TEXT NOT NULL,
  migration_status TEXT NOT NULL CHECK (migration_status IN ('accepted', 'failed')),
  failure_code     TEXT,
  applied_at       TEXT NOT NULL
);

CREATE TABLE runtime_ledger_session (
  session_id       TEXT PRIMARY KEY,
  revision         INTEGER NOT NULL CHECK (revision >= 0),
  plan_ref         TEXT,
  readiness_ref    TEXT,
  active_slice_ref TEXT NOT NULL,
  recovery_epoch   INTEGER NOT NULL DEFAULT 0 CHECK (recovery_epoch >= 0),
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE operation_receipt (
  operation_id     TEXT PRIMARY KEY,
  request_digest   TEXT NOT NULL,
  operation_kind   TEXT NOT NULL,
  session_id       TEXT,
  outcome          TEXT NOT NULL,
  session_revision INTEGER,
  event_offset     INTEGER,
  refs_json        TEXT NOT NULL,
  failure_code     TEXT,
  created_at       TEXT NOT NULL
);
CREATE INDEX operation_receipt_session
  ON operation_receipt(session_id, created_at);

CREATE TABLE immutable_artifact (
  content_digest TEXT PRIMARY KEY,
  relative_path  TEXT NOT NULL UNIQUE,
  byte_length    INTEGER NOT NULL CHECK (byte_length >= 0),
  media_type     TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('public', 'internal')),
  created_at     TEXT NOT NULL
);

CREATE TABLE work_history_event (
  event_offset          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id              TEXT NOT NULL UNIQUE,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  event_type            TEXT NOT NULL,
  slice_ref             TEXT,
  run_id                TEXT,
  assignment_id         TEXT,
  session_sequence      INTEGER NOT NULL CHECK (session_sequence >= 1),
  recovery_epoch        INTEGER NOT NULL CHECK (recovery_epoch >= 0),
  correlation_id        TEXT NOT NULL,
  causation_id          TEXT NOT NULL,
  actor_ref             TEXT NOT NULL,
  authority_ref         TEXT,
  classification        TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'restricted')),
  occurred_at           TEXT NOT NULL,
  evidence_refs_json    TEXT NOT NULL,
  payload_digest        TEXT NOT NULL,
  previous_event_digest TEXT,
  UNIQUE(session_id, session_sequence)
);
CREATE INDEX work_history_event_stream
  ON work_history_event(session_id, event_offset);

CREATE TABLE work_checkpoint (
  checkpoint_id          TEXT PRIMARY KEY,
  checkpoint_kind        TEXT NOT NULL,
  session_id             TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  slice_ref              TEXT NOT NULL,
  run_id                 TEXT NOT NULL,
  recovery_epoch         INTEGER NOT NULL,
  canonical_event_offset INTEGER NOT NULL,
  session_sequence       INTEGER NOT NULL,
  session_revision       INTEGER NOT NULL,
  projection_revision    INTEGER NOT NULL,
  state_digest           TEXT NOT NULL,
  source_revision_ref    TEXT,
  validation_refs_json   TEXT NOT NULL,
  decision_refs_json     TEXT NOT NULL,
  external_refs_json     TEXT NOT NULL,
  continuation_ref       TEXT NOT NULL,
  created_at             TEXT NOT NULL,
  created_by             TEXT NOT NULL
);
CREATE INDEX work_checkpoint_session
  ON work_checkpoint(session_id, canonical_event_offset);

CREATE TABLE work_checkpoint_resource (
  checkpoint_id       TEXT NOT NULL REFERENCES work_checkpoint(checkpoint_id),
  resource_ref        TEXT NOT NULL,
  ownership_claim_ref TEXT NOT NULL,
  content_digest      TEXT NOT NULL,
  artifact_ref        TEXT,
  recovery            TEXT NOT NULL CHECK (recovery IN ('restorable', 'reference_only')),
  PRIMARY KEY(checkpoint_id, resource_ref)
);

CREATE TABLE pre_dispatch_checkpoint_fact (
  checkpoint_id             TEXT PRIMARY KEY REFERENCES work_checkpoint(checkpoint_id),
  checkpoint_event_id       TEXT NOT NULL UNIQUE REFERENCES work_history_event(event_id),
  candidate_envelope_ref    TEXT NOT NULL,
  effective_envelope_ref    TEXT NOT NULL,
  owner_decision_refs_json  TEXT NOT NULL,
  composition_revision_ref  TEXT NOT NULL REFERENCES composition_revision(revision_id),
  binding_revision_refs_json TEXT NOT NULL,
  assignment_revision_refs_json TEXT NOT NULL,
  ownership_claim_event_refs_json TEXT NOT NULL,
  evidence_requirement_refs_json TEXT NOT NULL,
  human_gate_refs_json      TEXT NOT NULL,
  requested_effect_refs_json TEXT NOT NULL,
  allowed_effect_refs_json  TEXT NOT NULL,
  degraded_outcome_refs_json TEXT NOT NULL,
  unresolved_outcome_refs_json TEXT NOT NULL,
  created_at                TEXT NOT NULL
);

CREATE TABLE projection_cursor (
  session_id       TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  projection_name  TEXT NOT NULL,
  session_revision INTEGER NOT NULL,
  event_offset     INTEGER NOT NULL,
  generation_id   TEXT,
  manifest_digest TEXT,
  generation_digest TEXT,
  pointer_digest  TEXT,
  state            TEXT NOT NULL CHECK (state IN ('fresh', 'stale', 'rebuild_required', 'rebuild_failed', 'orphan_review_required')),
  last_error       TEXT,
  updated_at       TEXT NOT NULL,
  PRIMARY KEY(session_id, projection_name)
);

CREATE TABLE managed_document (
  session_id          TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  document_id         TEXT NOT NULL,
  slice_ref           TEXT NOT NULL,
  role                TEXT NOT NULL,
  media_type          TEXT NOT NULL,
  owner_binding_ref   TEXT NOT NULL,
  output_contract_ref TEXT NOT NULL,
  classification      TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'restricted')),
  durability          TEXT NOT NULL CHECK (durability IN ('canonical', 'retention_scoped')),
  status              TEXT NOT NULL CHECK (status IN ('declared', 'revised', 'validated', 'accepted', 'rejected', 'superseded', 'migrated')),
  current_revision_id TEXT,
  accepted_revision_id TEXT,
  projection_state    TEXT NOT NULL CHECK (projection_state IN ('fresh', 'stale', 'rebuild_required', 'rebuild_failed')),
  PRIMARY KEY(session_id, document_id)
);

CREATE TABLE managed_document_revision (
  revision_id         TEXT PRIMARY KEY,
  session_id          TEXT NOT NULL,
  document_id         TEXT NOT NULL,
  ordinal             INTEGER NOT NULL,
  content_mode        TEXT NOT NULL CHECK (content_mode IN ('inline_value_safe', 'source_ref', 'metadata_only')),
  payload_ref         TEXT,
  source_ref          TEXT,
  content_digest      TEXT NOT NULL,
  evidence_refs_json  TEXT NOT NULL,
  correlation_id      TEXT NOT NULL,
  causation_id        TEXT NOT NULL,
  author_assignment_id TEXT,
  created_at          TEXT NOT NULL,
  FOREIGN KEY(session_id, document_id) REFERENCES managed_document(session_id, document_id),
  FOREIGN KEY(payload_ref) REFERENCES managed_document_payload(payload_id),
  CHECK (
    (content_mode = 'inline_value_safe' AND payload_ref IS NOT NULL AND source_ref IS NULL) OR
    (content_mode = 'source_ref' AND payload_ref IS NULL AND source_ref IS NOT NULL) OR
    (content_mode = 'metadata_only' AND payload_ref IS NULL)
  ),
  UNIQUE(session_id, document_id, ordinal)
);
CREATE INDEX managed_document_revision_document
  ON managed_document_revision(session_id, document_id, ordinal);

CREATE TABLE managed_document_payload (
  payload_id       TEXT PRIMARY KEY,
  revision_id      TEXT NOT NULL UNIQUE REFERENCES managed_document_revision(revision_id),
  safe_byte_digest TEXT NOT NULL CHECK (length(safe_byte_digest) = 64),
  encoding         TEXT NOT NULL,
  encryption_ref   TEXT,
  expiry_state     TEXT NOT NULL CHECK (expiry_state IN ('retained', 'expired')),
  expired_at       TEXT,
  created_at       TEXT NOT NULL,
  CHECK (
    (expiry_state = 'retained' AND expired_at IS NULL) OR
    (expiry_state = 'expired' AND expired_at IS NOT NULL)
  )
);

CREATE TABLE managed_document_link (
  link_id          TEXT PRIMARY KEY,
  from_revision_id TEXT NOT NULL REFERENCES managed_document_revision(revision_id),
  relation         TEXT NOT NULL CHECK (relation IN ('input', 'validation', 'evidence', 'supersession', 'handoff', 'delivery', 'promotion', 'migration_unresolved')),
  target_kind      TEXT NOT NULL,
  target_ref       TEXT NOT NULL,
  created_at       TEXT NOT NULL
);
CREATE INDEX managed_document_link_revision
  ON managed_document_link(from_revision_id, relation);

CREATE TABLE managed_document_validation (
  validation_id          TEXT PRIMARY KEY,
  revision_id            TEXT NOT NULL REFERENCES managed_document_revision(revision_id),
  validator_binding_ref  TEXT NOT NULL,
  validator_assignment_ref TEXT,
  contract_ref           TEXT NOT NULL,
  check_refs_json        TEXT NOT NULL,
  outcome                TEXT NOT NULL CHECK (outcome IN ('passed', 'failed')),
  findings_digest        TEXT NOT NULL CHECK (length(findings_digest) = 64),
  created_at             TEXT NOT NULL
);
CREATE INDEX managed_document_validation_revision
  ON managed_document_validation(revision_id, created_at);

CREATE TABLE managed_document_acceptance (
  acceptance_id        TEXT PRIMARY KEY,
  revision_id          TEXT NOT NULL REFERENCES managed_document_revision(revision_id),
  authority_binding_ref TEXT NOT NULL,
  outcome              TEXT NOT NULL CHECK (outcome IN ('accepted', 'rejected')),
  rationale_digest     TEXT NOT NULL CHECK (length(rationale_digest) = 64),
  validation_refs_json TEXT NOT NULL,
  created_at           TEXT NOT NULL
);
CREATE INDEX managed_document_acceptance_revision
  ON managed_document_acceptance(revision_id, created_at);

CREATE TABLE source_promotion (
  promotion_id                 TEXT PRIMARY KEY,
  accepted_revision_id        TEXT NOT NULL REFERENCES managed_document_revision(revision_id),
  target_path                  TEXT NOT NULL,
  expected_digest             TEXT NOT NULL CHECK (length(expected_digest) = 64),
  integration_owner_binding_ref TEXT NOT NULL,
  commit_policy               TEXT NOT NULL,
  materialized_digest         TEXT,
  commit_ref                  TEXT,
  reconciliation_outcome      TEXT NOT NULL CHECK (reconciliation_outcome IN ('pending', 'materialized', 'committed', 'rejected', 'failed')),
  created_at                  TEXT NOT NULL
);
CREATE INDEX source_promotion_revision
  ON source_promotion(accepted_revision_id, created_at);

CREATE TABLE composition_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  composition_logical_id TEXT NOT NULL,
  source_composition_id TEXT NOT NULL,
  source_digest         TEXT NOT NULL CHECK (length(source_digest) = 64),
  snapshot_json         TEXT NOT NULL,
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, composition_logical_id)
);
CREATE INDEX composition_revision_session
  ON composition_revision(session_id, created_at);

CREATE TABLE binding_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  binding_logical_id    TEXT NOT NULL,
  source_binding_id     TEXT NOT NULL,
  composition_revision_id TEXT NOT NULL REFERENCES composition_revision(revision_id),
  authority_contract_json TEXT NOT NULL,
  output_contract       TEXT NOT NULL,
  snapshot_json         TEXT NOT NULL,
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, binding_logical_id)
);
CREATE INDEX binding_revision_session
  ON binding_revision(session_id, composition_revision_id);

CREATE TABLE assignment_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  assignment_logical_id TEXT NOT NULL,
  source_assignment_id  TEXT NOT NULL,
  binding_revision_id   TEXT NOT NULL REFERENCES binding_revision(revision_id),
  run_id                TEXT NOT NULL,
  worker_ref            TEXT NOT NULL,
  output_contract       TEXT NOT NULL,
  scope_json            TEXT NOT NULL,
  status                TEXT NOT NULL,
  snapshot_json         TEXT NOT NULL,
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, assignment_logical_id)
);
CREATE INDEX assignment_revision_session
  ON assignment_revision(session_id, binding_revision_id);

CREATE TABLE ownership_claim_event (
  claim_event_id        TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  claim_logical_id      TEXT NOT NULL,
  source_claim_id       TEXT NOT NULL,
  assignment_revision_id TEXT NOT NULL REFERENCES assignment_revision(revision_id),
  scope_kind            TEXT NOT NULL,
  scope_ref             TEXT NOT NULL,
  mode                  TEXT NOT NULL,
  transition            TEXT NOT NULL CHECK (transition IN ('acquired', 'released', 'transferred', 'conflicted')),
  snapshot_json         TEXT NOT NULL,
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, claim_logical_id, created_at)
);
CREATE INDEX ownership_claim_event_session
  ON ownership_claim_event(session_id, scope_ref, created_at);

CREATE TABLE migration_finding (
  finding_id      TEXT PRIMARY KEY,
  session_id      TEXT REFERENCES runtime_ledger_session(session_id),
  finding_kind    TEXT NOT NULL,
  source_ref      TEXT NOT NULL,
  details_digest  TEXT NOT NULL CHECK (length(details_digest) = 64),
  resolution      TEXT NOT NULL CHECK (resolution IN ('unresolved', 'quarantined', 'accepted')),
  created_at      TEXT NOT NULL
);
CREATE INDEX migration_finding_session
  ON migration_finding(session_id, resolution, finding_kind);

CREATE TABLE runtime_evidence (
  evidence_id       TEXT PRIMARY KEY,
  session_id        TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  kind              TEXT NOT NULL,
  classification    TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'restricted')),
  content_digest    TEXT NOT NULL,
  source_ref        TEXT,
  related_refs_json TEXT NOT NULL,
  verification      TEXT NOT NULL,
  expired_at        TEXT,
  created_at        TEXT NOT NULL
);
CREATE INDEX runtime_evidence_session
  ON runtime_evidence(session_id, created_at);
`;

export const RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT = `${SCHEMA_3_COMPATIBILITY_DDL}\n${RUNTIME_LEDGER_V4_DDL}`;
