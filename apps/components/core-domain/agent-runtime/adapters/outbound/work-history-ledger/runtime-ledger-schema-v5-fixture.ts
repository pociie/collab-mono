import {
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES,
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES,
  RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT,
} from './runtime-ledger-schema.js';

/**
 * Schema 5 is deliberately fixture-only. Schema 4 remains the maximum production schema and its
 * DDL/digest input is not changed by this forward-migration exercise.
 */
export const RUNTIME_LEDGER_SCHEMA_5_FIXTURE_VERSION = 5 as const;
export const RUNTIME_LEDGER_SCHEMA_5_FIXTURE_MIGRATION_ID =
  'collab-memory-ledger-v5-external-change-recovery-graph-fixture-1' as const;

export const RUNTIME_LEDGER_V5_FIXTURE_TABLES = [
  'external_change_recovery_artifact',
  'external_change_recovery_assignment',
  'external_change_recovery_checkpoint',
  'external_change_recovery_evidence_transition',
  'external_change_recovery_graph',
  'external_change_recovery_receipt',
] as const;

export const RUNTIME_LEDGER_V5_FIXTURE_INDEXES = [
  'external_change_recovery_artifact_graph',
  'external_change_recovery_assignment_graph',
  'external_change_recovery_checkpoint_graph',
  'external_change_recovery_evidence_graph',
  'external_change_recovery_graph_session',
  'external_change_recovery_receipt_graph',
] as const;

export const RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_TABLES = [
  ...RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES,
  ...RUNTIME_LEDGER_V5_FIXTURE_TABLES,
] as const;

export const RUNTIME_LEDGER_SCHEMA_5_FIXTURE_APPLICATION_INDEXES = [
  ...RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES,
  ...RUNTIME_LEDGER_V5_FIXTURE_INDEXES,
] as const;

export const RUNTIME_LEDGER_V5_FIXTURE_STATE_DDL = `
ALTER TABLE runtime_schema_state RENAME TO runtime_schema_state_v4;

CREATE TABLE runtime_schema_state (
  singleton_id       INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  version            INTEGER NOT NULL CHECK (version = 5),
  migration_id       TEXT NOT NULL,
  applied_digest     TEXT NOT NULL CHECK (length(applied_digest) = 64),
  base_schema_version INTEGER NOT NULL CHECK (base_schema_version = 4),
  base_schema_digest TEXT NOT NULL CHECK (length(base_schema_digest) = 64),
  migration_status   TEXT NOT NULL CHECK (migration_status IN ('accepted', 'failed')),
  failure_code       TEXT,
  applied_at         TEXT NOT NULL
);
`;

export const RUNTIME_LEDGER_V5_FIXTURE_DDL = `
CREATE TABLE external_change_recovery_graph (
  graph_id                    TEXT PRIMARY KEY,
  graph_schema_version        TEXT NOT NULL CHECK (graph_schema_version = 'collab-external-change-recovery-graph/v1'),
  operation_id                TEXT NOT NULL UNIQUE,
  request_digest              TEXT NOT NULL CHECK (length(request_digest) = 64),
  session_id                  TEXT NOT NULL REFERENCES runtime_ledger_session(session_id),
  slice_ref                   TEXT NOT NULL,
  prior_objective_ref         TEXT NOT NULL,
  prior_objective_revision    INTEGER NOT NULL CHECK (prior_objective_revision >= 1),
  prior_plan_ref              TEXT NOT NULL,
  prior_plan_revision         INTEGER NOT NULL CHECK (prior_plan_revision >= 1),
  prior_revision_digest       TEXT NOT NULL CHECK (length(prior_revision_digest) = 64),
  next_objective_ref          TEXT NOT NULL,
  next_objective_revision     INTEGER NOT NULL CHECK (next_objective_revision >= 2),
  next_plan_ref               TEXT NOT NULL,
  next_plan_revision          INTEGER NOT NULL CHECK (next_plan_revision >= 2),
  next_revision_digest        TEXT NOT NULL CHECK (length(next_revision_digest) = 64),
  impact_review_ref           TEXT NOT NULL,
  impact_packet_digest        TEXT NOT NULL CHECK (length(impact_packet_digest) = 64),
  hitl_decision_ref           TEXT NOT NULL,
  hitl_decision_digest        TEXT NOT NULL CHECK (length(hitl_decision_digest) = 64),
  hitl_decision               TEXT NOT NULL CHECK (hitl_decision IN ('approve_pause_and_replan', 'approve_owner_transfer')),
  hitl_authority_ref          TEXT NOT NULL,
  repository_ref              TEXT NOT NULL,
  commit_ref                  TEXT NOT NULL,
  tree_ref                    TEXT NOT NULL,
  worktree_ref                TEXT NOT NULL,
  selected_base_ref           TEXT NOT NULL,
  integration_target_ref      TEXT NOT NULL,
  refreshed_context_digest    TEXT NOT NULL CHECK (length(refreshed_context_digest) = 64),
  recovery_plan_ref           TEXT NOT NULL,
  recovery_plan_digest        TEXT NOT NULL CHECK (length(recovery_plan_digest) = 64),
  old_recovery_epoch          INTEGER NOT NULL CHECK (old_recovery_epoch >= 0),
  new_recovery_epoch          INTEGER NOT NULL CHECK (new_recovery_epoch = old_recovery_epoch + 1),
  prior_run_ref               TEXT NOT NULL,
  new_run_ref                 TEXT NOT NULL,
  prior_task_ref              TEXT NOT NULL,
  new_task_ref                TEXT NOT NULL,
  prior_dispatch_ref          TEXT NOT NULL,
  new_dispatch_ref            TEXT NOT NULL,
  prior_assignment_ref        TEXT NOT NULL,
  new_assignment_ref          TEXT NOT NULL,
  prior_attempt_ref           TEXT NOT NULL,
  new_attempt_ref             TEXT NOT NULL,
  created_at                  TEXT NOT NULL,
  CHECK (prior_objective_ref = next_objective_ref),
  CHECK (next_objective_revision = prior_objective_revision + 1),
  CHECK (next_plan_revision = prior_plan_revision + 1),
  CHECK (prior_plan_ref <> next_plan_ref),
  CHECK (prior_run_ref <> new_run_ref),
  CHECK (prior_task_ref <> new_task_ref),
  CHECK (prior_dispatch_ref <> new_dispatch_ref),
  CHECK (prior_assignment_ref <> new_assignment_ref),
  CHECK (prior_attempt_ref <> new_attempt_ref)
);
CREATE INDEX external_change_recovery_graph_session
  ON external_change_recovery_graph(session_id, created_at, graph_id);

CREATE TABLE external_change_recovery_checkpoint (
  graph_id       TEXT NOT NULL REFERENCES external_change_recovery_graph(graph_id),
  role           TEXT NOT NULL CHECK (role IN ('pre_change', 'pre_recovery', 'accepted_target')),
  checkpoint_ref TEXT NOT NULL REFERENCES work_checkpoint(checkpoint_id),
  state_digest   TEXT NOT NULL CHECK (length(state_digest) = 64),
  PRIMARY KEY(graph_id, role),
  UNIQUE(graph_id, checkpoint_ref)
);
CREATE INDEX external_change_recovery_checkpoint_graph
  ON external_change_recovery_checkpoint(graph_id, role);

CREATE TABLE external_change_recovery_assignment (
  graph_id             TEXT NOT NULL REFERENCES external_change_recovery_graph(graph_id),
  prior_assignment_ref TEXT NOT NULL,
  disposition          TEXT NOT NULL CHECK (disposition IN ('affected', 'preserved')),
  next_assignment_ref  TEXT,
  contribution_refs_json TEXT NOT NULL CHECK (json_valid(contribution_refs_json)),
  PRIMARY KEY(graph_id, prior_assignment_ref)
);
CREATE INDEX external_change_recovery_assignment_graph
  ON external_change_recovery_assignment(graph_id, disposition, prior_assignment_ref);

CREATE TABLE external_change_recovery_receipt (
  graph_id       TEXT NOT NULL REFERENCES external_change_recovery_graph(graph_id),
  role           TEXT NOT NULL CHECK (role IN ('operation', 'final_validation', 'settlement', 'generation_gc', 'rollback_selection')),
  receipt_ref    TEXT NOT NULL,
  receipt_digest TEXT NOT NULL CHECK (length(receipt_digest) = 64),
  outcome        TEXT NOT NULL CHECK (outcome IN ('committed', 'passed', 'settled', 'eligible', 'activation_off_selected')),
  occurred_at    TEXT NOT NULL,
  PRIMARY KEY(graph_id, role),
  UNIQUE(graph_id, receipt_ref)
);
CREATE INDEX external_change_recovery_receipt_graph
  ON external_change_recovery_receipt(graph_id, role);

CREATE TABLE external_change_recovery_artifact (
  graph_id            TEXT NOT NULL REFERENCES external_change_recovery_graph(graph_id),
  artifact_ref        TEXT NOT NULL,
  content_digest      TEXT NOT NULL CHECK (length(content_digest) = 64),
  classification      TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'restricted')),
  content_mode        TEXT NOT NULL CHECK (content_mode IN ('source_ref', 'metadata_only')),
  source_ref          TEXT,
  retention_policy_ref TEXT NOT NULL,
  lifecycle_state     TEXT NOT NULL CHECK (lifecycle_state IN ('active', 'expired', 'legal_hold', 'superseded')),
  expires_at          TEXT,
  expiry_receipt_ref  TEXT,
  legal_hold_ref      TEXT,
  superseded_by_ref   TEXT,
  PRIMARY KEY(graph_id, artifact_ref),
  CHECK (classification <> 'restricted' OR content_mode = 'metadata_only'),
  CHECK (content_mode <> 'source_ref' OR source_ref IS NOT NULL),
  CHECK (lifecycle_state <> 'expired' OR (expires_at IS NOT NULL AND expiry_receipt_ref IS NOT NULL)),
  CHECK (lifecycle_state <> 'legal_hold' OR legal_hold_ref IS NOT NULL),
  CHECK (lifecycle_state <> 'superseded' OR superseded_by_ref IS NOT NULL)
);
CREATE INDEX external_change_recovery_artifact_graph
  ON external_change_recovery_artifact(graph_id, classification, lifecycle_state);

CREATE TABLE external_change_recovery_evidence_transition (
  graph_id        TEXT NOT NULL REFERENCES external_change_recovery_graph(graph_id),
  evidence_ref    TEXT NOT NULL,
  transition      TEXT NOT NULL CHECK (transition IN ('invalidated', 'superseded')),
  decision_ref    TEXT NOT NULL,
  replacement_ref TEXT,
  PRIMARY KEY(graph_id, evidence_ref),
  CHECK (transition <> 'superseded' OR replacement_ref IS NOT NULL)
);
CREATE INDEX external_change_recovery_evidence_graph
  ON external_change_recovery_evidence_transition(graph_id, transition, evidence_ref);
`;

export const RUNTIME_LEDGER_SCHEMA_5_FIXTURE_DIGEST_INPUT = `${RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT}\n${RUNTIME_LEDGER_V5_FIXTURE_STATE_DDL}\n${RUNTIME_LEDGER_V5_FIXTURE_DDL}`;
