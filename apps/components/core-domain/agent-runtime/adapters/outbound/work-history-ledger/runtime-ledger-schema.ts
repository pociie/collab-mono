import { CHAT_SESSION_SCHEMA } from '../session-store/chat-session-schema.js';

export const RUNTIME_LEDGER_SCHEMA_VERSION = 4 as const;
export const RUNTIME_LEDGER_MIGRATION_ID = 'collab-memory-ledger-v4-design-2' as const;

/**
 * The Phase 0R plan fixes both the logical identity and the supported schema-3
 * carrier families for each output. The migration may discover concrete refs
 * inside a session, but it must never accept a caller-invented document id,
 * role, or carrier-family mapping.
 */
export const PHASE_0R_MANAGED_DOCUMENT_IDENTITIES = [
  {
    documentId: 'issue42.phase0r.baseline-preflight',
    role: 'baseline and tool-readiness evidence',
    schema3CarrierKinds: ['run', 'trace_event', 'session_event'],
  },
  {
    documentId: 'issue42.phase0r.runtime-contract-drift',
    role: 'cross-module finding/fan-in report',
    schema3CarrierKinds: ['assignment', 'run', 'trace_event', 'decision_record'],
  },
  {
    documentId: 'issue42.phase0r.engineering-routing-contract',
    role: 'candidate routing contract',
    schema3CarrierKinds: ['run', 'decision_record'],
  },
  {
    documentId: 'issue42.phase0r.routing-acceptance-corpus',
    role: 'value-safe routing fixture corpus',
    schema3CarrierKinds: ['session_event'],
  },
  {
    documentId: 'issue42.phase0r.routing-coverage',
    role: 'coverage, mismatch, and residual-risk report',
    schema3CarrierKinds: ['trace_event', 'run', 'session_event'],
  },
  {
    documentId: 'issue42.phase0r.active-slice-context',
    role: 'compact context capsule',
    schema3CarrierKinds: ['manifest_snapshot', 'decision_record'],
  },
  {
    documentId: 'issue42.phase0r.gateway-dormant-path',
    role: 'behavior-preserving disposition',
    schema3CarrierKinds: ['decision_record'],
  },
  {
    documentId: 'issue42.phase0r.composition-delivery',
    role: 'composition and delivery resolution',
    schema3CarrierKinds: [
      'composition_snapshot',
      'agent_binding',
      'assignment',
      'ownership_claim',
      'decision_record',
    ],
  },
  {
    documentId: 'issue42.phase0r.memory-ledger-design',
    role: 'schema/projection design',
    schema3CarrierKinds: ['run', 'decision_record'],
  },
  {
    documentId: 'issue42.phase0r.readiness',
    role: 'full readiness review',
    schema3CarrierKinds: ['decision_record', 'session_event'],
  },
] as const;

export type Phase0RSchema3CarrierKind =
  (typeof PHASE_0R_MANAGED_DOCUMENT_IDENTITIES)[number]['schema3CarrierKinds'][number];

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
  'managed_document_payload_expiry_event',
  'managed_document_revision',
  'managed_document_validation',
  'migration_finding',
  'operation_receipt',
  'ownership_claim_event',
  'pre_dispatch_checkpoint_fact',
  'projection_cursor',
  'runtime_evidence',
  'runtime_evidence_expiry_event',
  'runtime_evidence_link',
  'runtime_evidence_verification',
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
  'managed_document_payload_expiry_payload',
  'managed_document_revision_document',
  'managed_document_validation_revision',
  'migration_finding_session',
  'operation_receipt_session',
  'ownership_claim_event_session',
  'runtime_evidence_session',
  'runtime_evidence_expiry_evidence',
  'runtime_evidence_link_evidence',
  'runtime_evidence_verification_evidence',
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
  applied_digest   TEXT NOT NULL CHECK (length(applied_digest) = 64),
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
  request_digest   TEXT NOT NULL CHECK (length(request_digest) = 64),
  operation_kind   TEXT NOT NULL,
  session_id       TEXT REFERENCES runtime_ledger_session(session_id),
  outcome          TEXT NOT NULL CHECK (outcome IN ('committed', 'revision_conflict', 'rejected')),
  session_revision INTEGER CHECK (session_revision IS NULL OR session_revision >= 0),
  event_offset     INTEGER CHECK (event_offset IS NULL OR event_offset >= 0),
  refs_json        TEXT NOT NULL CHECK (json_valid(refs_json)),
  failure_code     TEXT,
  created_at       TEXT NOT NULL
);
CREATE INDEX operation_receipt_session
  ON operation_receipt(session_id, created_at);

CREATE TABLE immutable_artifact (
  content_digest TEXT PRIMARY KEY CHECK (length(content_digest) = 64),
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
  evidence_refs_json    TEXT NOT NULL CHECK (json_valid(evidence_refs_json)),
  payload_digest        TEXT NOT NULL CHECK (length(payload_digest) = 64),
  previous_event_digest TEXT CHECK (previous_event_digest IS NULL OR length(previous_event_digest) = 64),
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
  recovery_epoch         INTEGER NOT NULL CHECK (recovery_epoch >= 0),
  canonical_event_offset INTEGER NOT NULL CHECK (canonical_event_offset >= 0),
  session_sequence       INTEGER NOT NULL CHECK (session_sequence >= 0),
  session_revision       INTEGER NOT NULL CHECK (session_revision >= 0),
  projection_revision    INTEGER NOT NULL CHECK (projection_revision >= 0),
  state_digest           TEXT NOT NULL CHECK (length(state_digest) = 64),
  source_revision_ref    TEXT,
  validation_refs_json   TEXT NOT NULL CHECK (json_valid(validation_refs_json)),
  decision_refs_json     TEXT NOT NULL CHECK (json_valid(decision_refs_json)),
  external_refs_json     TEXT NOT NULL CHECK (json_valid(external_refs_json)),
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
  content_digest      TEXT NOT NULL CHECK (length(content_digest) = 64),
  artifact_ref        TEXT,
  recovery            TEXT NOT NULL CHECK (recovery IN ('restorable', 'reference_only')),
  PRIMARY KEY(checkpoint_id, resource_ref)
);

CREATE TABLE pre_dispatch_checkpoint_fact (
  checkpoint_id             TEXT PRIMARY KEY REFERENCES work_checkpoint(checkpoint_id),
  checkpoint_event_id       TEXT NOT NULL UNIQUE REFERENCES work_history_event(event_id),
  candidate_envelope_ref    TEXT NOT NULL,
  effective_envelope_ref    TEXT NOT NULL,
  owner_decision_refs_json  TEXT NOT NULL CHECK (json_valid(owner_decision_refs_json)),
  composition_revision_ref  TEXT NOT NULL REFERENCES composition_revision(revision_id),
  binding_revision_refs_json TEXT NOT NULL CHECK (json_valid(binding_revision_refs_json)),
  assignment_revision_refs_json TEXT NOT NULL CHECK (json_valid(assignment_revision_refs_json)),
  ownership_claim_event_refs_json TEXT NOT NULL CHECK (json_valid(ownership_claim_event_refs_json)),
  evidence_requirement_refs_json TEXT NOT NULL CHECK (json_valid(evidence_requirement_refs_json)),
  human_gate_refs_json      TEXT NOT NULL CHECK (json_valid(human_gate_refs_json)),
  requested_effect_refs_json TEXT NOT NULL CHECK (json_valid(requested_effect_refs_json)),
  allowed_effect_refs_json  TEXT NOT NULL CHECK (json_valid(allowed_effect_refs_json)),
  degraded_outcome_refs_json TEXT NOT NULL CHECK (json_valid(degraded_outcome_refs_json)),
  unresolved_outcome_refs_json TEXT NOT NULL CHECK (json_valid(unresolved_outcome_refs_json)),
  created_at                TEXT NOT NULL
);

CREATE TABLE projection_cursor (
  session_id       TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  projection_name  TEXT NOT NULL,
  session_revision INTEGER NOT NULL CHECK (session_revision >= 0),
  event_offset     INTEGER NOT NULL CHECK (event_offset >= 0),
  generation_id   TEXT,
  manifest_digest TEXT CHECK (manifest_digest IS NULL OR length(manifest_digest) = 64),
  generation_digest TEXT CHECK (generation_digest IS NULL OR length(generation_digest) = 64),
  pointer_digest  TEXT CHECK (pointer_digest IS NULL OR length(pointer_digest) = 64),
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
  status              TEXT NOT NULL CHECK (status IN ('declared', 'materialized', 'validated', 'accepted', 'promoted', 'archived', 'rejected', 'superseded')),
  current_revision_id TEXT,
  accepted_revision_id TEXT,
  projection_state    TEXT NOT NULL CHECK (projection_state IN ('fresh', 'stale', 'rebuild_required', 'rebuild_failed')),
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  PRIMARY KEY(session_id, document_id),
  FOREIGN KEY(session_id, document_id, current_revision_id)
    REFERENCES managed_document_revision(session_id, document_id, revision_id)
    DEFERRABLE INITIALLY DEFERRED,
  FOREIGN KEY(session_id, document_id, accepted_revision_id)
    REFERENCES managed_document_revision(session_id, document_id, revision_id)
    DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE managed_document_revision (
  revision_id         TEXT PRIMARY KEY,
  session_id          TEXT NOT NULL,
  document_id         TEXT NOT NULL,
  ordinal             INTEGER NOT NULL,
  content_mode        TEXT NOT NULL CHECK (content_mode IN ('inline_value_safe', 'source_ref', 'metadata_only')),
  payload_ref         TEXT,
  source_ref          TEXT,
  content_digest      TEXT NOT NULL CHECK (length(content_digest) = 64),
  evidence_refs_json  TEXT NOT NULL CHECK (json_valid(evidence_refs_json)),
  correlation_id      TEXT NOT NULL,
  causation_id        TEXT NOT NULL,
  author_assignment_id TEXT,
  created_at          TEXT NOT NULL,
  FOREIGN KEY(session_id, document_id) REFERENCES managed_document(session_id, document_id),
  FOREIGN KEY(session_id, author_assignment_id)
    REFERENCES assignment_revision(session_id, revision_id)
    DEFERRABLE INITIALLY DEFERRED,
  FOREIGN KEY(payload_ref) REFERENCES managed_document_payload(payload_id)
    DEFERRABLE INITIALLY DEFERRED,
  CHECK (
    (content_mode = 'inline_value_safe' AND payload_ref IS NOT NULL AND source_ref IS NULL) OR
    (content_mode = 'source_ref' AND payload_ref IS NULL AND source_ref IS NOT NULL) OR
    (content_mode = 'metadata_only' AND payload_ref IS NULL)
  ),
  UNIQUE(session_id, document_id, ordinal),
  UNIQUE(session_id, document_id, revision_id)
);
CREATE INDEX managed_document_revision_document
  ON managed_document_revision(session_id, document_id, ordinal);

CREATE TABLE managed_document_payload (
  payload_id       TEXT PRIMARY KEY,
  revision_id      TEXT NOT NULL UNIQUE REFERENCES managed_document_revision(revision_id)
    DEFERRABLE INITIALLY DEFERRED,
  safe_byte_digest TEXT NOT NULL CHECK (length(safe_byte_digest) = 64),
  safe_bytes       BLOB,
  encoding         TEXT NOT NULL,
  encryption_ref   TEXT,
  retention_expires_at TEXT,
  expiry_state     TEXT NOT NULL CHECK (expiry_state IN ('retained', 'expired')),
  expired_at       TEXT,
  created_at       TEXT NOT NULL,
  CHECK (
    (expiry_state = 'retained' AND expired_at IS NULL AND safe_bytes IS NOT NULL) OR
    (expiry_state = 'expired' AND expired_at IS NOT NULL AND safe_bytes IS NULL)
  )
);

CREATE TABLE managed_document_payload_expiry_event (
  expiry_event_id TEXT PRIMARY KEY,
  payload_id      TEXT NOT NULL REFERENCES managed_document_payload(payload_id),
  decision_ref    TEXT NOT NULL,
  expired_at      TEXT NOT NULL
);
CREATE INDEX managed_document_payload_expiry_payload
  ON managed_document_payload_expiry_event(payload_id, expired_at);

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
  check_refs_json        TEXT NOT NULL CHECK (json_valid(check_refs_json)),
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
  validation_refs_json TEXT NOT NULL CHECK (json_valid(validation_refs_json)),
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
  created_at                  TEXT NOT NULL,
  CHECK (materialized_digest IS NULL OR length(materialized_digest) = 64),
  UNIQUE(accepted_revision_id, target_path)
);
CREATE INDEX source_promotion_revision
  ON source_promotion(accepted_revision_id, created_at);

CREATE TABLE composition_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  composition_logical_id TEXT NOT NULL,
  source_composition_id TEXT NOT NULL,
  source_digest         TEXT NOT NULL CHECK (length(source_digest) = 64),
  snapshot_json         TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, composition_logical_id),
  UNIQUE(session_id, revision_id)
);
CREATE INDEX composition_revision_session
  ON composition_revision(session_id, created_at);

CREATE TABLE binding_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  binding_logical_id    TEXT NOT NULL,
  source_binding_id     TEXT NOT NULL,
  composition_revision_id TEXT NOT NULL,
  authority_contract_json TEXT NOT NULL CHECK (json_valid(authority_contract_json)),
  output_contract       TEXT NOT NULL,
  snapshot_json         TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, binding_logical_id),
  UNIQUE(session_id, revision_id),
  FOREIGN KEY(session_id, composition_revision_id)
    REFERENCES composition_revision(session_id, revision_id)
);
CREATE INDEX binding_revision_session
  ON binding_revision(session_id, composition_revision_id);

CREATE TABLE assignment_revision (
  revision_id           TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  assignment_logical_id TEXT NOT NULL,
  source_assignment_id  TEXT NOT NULL,
  binding_revision_id   TEXT NOT NULL,
  run_id                TEXT NOT NULL,
  worker_ref            TEXT NOT NULL,
  output_contract       TEXT NOT NULL,
  scope_json            TEXT NOT NULL CHECK (json_valid(scope_json)),
  status                TEXT NOT NULL,
  snapshot_json         TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, assignment_logical_id),
  UNIQUE(session_id, revision_id),
  FOREIGN KEY(session_id, binding_revision_id)
    REFERENCES binding_revision(session_id, revision_id)
);
CREATE INDEX assignment_revision_session
  ON assignment_revision(session_id, binding_revision_id);

CREATE TABLE ownership_claim_event (
  claim_event_id        TEXT PRIMARY KEY,
  session_id            TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  claim_logical_id      TEXT NOT NULL,
  source_claim_id       TEXT NOT NULL,
  assignment_revision_id TEXT NOT NULL,
  scope_kind            TEXT NOT NULL,
  scope_ref             TEXT NOT NULL,
  mode                  TEXT NOT NULL,
  transition            TEXT NOT NULL CHECK (transition IN ('acquired', 'released', 'transferred', 'conflicted')),
  snapshot_json         TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  created_at            TEXT NOT NULL,
  UNIQUE(session_id, claim_logical_id, created_at),
  FOREIGN KEY(session_id, assignment_revision_id)
    REFERENCES assignment_revision(session_id, revision_id)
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
  content_digest    TEXT NOT NULL CHECK (length(content_digest) = 64),
  source_ref        TEXT,
  related_refs_json TEXT NOT NULL CHECK (json_valid(related_refs_json)),
  created_at        TEXT NOT NULL
);
CREATE INDEX runtime_evidence_session
  ON runtime_evidence(session_id, created_at);

CREATE TABLE runtime_evidence_link (
  link_id        TEXT PRIMARY KEY,
  evidence_id    TEXT NOT NULL REFERENCES runtime_evidence(evidence_id),
  relation       TEXT NOT NULL CHECK (relation IN ('requirement', 'validation', 'decision', 'document', 'event')),
  target_ref     TEXT NOT NULL,
  created_at     TEXT NOT NULL
);
CREATE INDEX runtime_evidence_link_evidence
  ON runtime_evidence_link(evidence_id, created_at);

CREATE TABLE runtime_evidence_verification (
  verification_id      TEXT PRIMARY KEY,
  evidence_id          TEXT NOT NULL REFERENCES runtime_evidence(evidence_id),
  validator_binding_ref TEXT NOT NULL,
  contract_ref         TEXT NOT NULL,
  check_refs_json      TEXT NOT NULL CHECK (json_valid(check_refs_json)),
  outcome              TEXT NOT NULL CHECK (outcome IN ('verified', 'rejected')),
  created_at           TEXT NOT NULL
);
CREATE INDEX runtime_evidence_verification_evidence
  ON runtime_evidence_verification(evidence_id, created_at);

CREATE TABLE runtime_evidence_expiry_event (
  expiry_event_id    TEXT PRIMARY KEY,
  evidence_id        TEXT NOT NULL REFERENCES runtime_evidence(evidence_id),
  expiry_decision_ref TEXT NOT NULL,
  created_at         TEXT NOT NULL
);
CREATE INDEX runtime_evidence_expiry_evidence
  ON runtime_evidence_expiry_event(evidence_id, created_at);
`;

export const RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT = `${SCHEMA_3_COMPATIBILITY_DDL}\n${RUNTIME_LEDGER_V4_DDL}`;
