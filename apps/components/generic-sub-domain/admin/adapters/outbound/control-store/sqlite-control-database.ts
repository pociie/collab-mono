import { chmodSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

export const ADMIN_CONTROL_SCHEMA_VERSION = 9;

const REQUIRED_TABLES = [
  'bootstrap_control',
  'setup_session',
  'normal_session',
  'system_permission',
  'security_audit',
  'encrypted_secret',
  'storage_configuration',
  'bootstrap_operation',
  'bootstrap_storage_binding',
  'recovery_credential',
  'invitation_security',
  'terminal_session_handoff',
  'team_member_mutation_lease',
] as const;

const SCHEMA_V1 = `
CREATE TABLE bootstrap_control (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  state TEXT NOT NULL CHECK (state IN ('uninitialized', 'configuring', 'ready', 'storage-error')),
  revision INTEGER NOT NULL,
  token_hash TEXT,
  resumable INTEGER,
  retryable INTEGER,
  updated_at TEXT NOT NULL
);

INSERT INTO bootstrap_control
  (singleton, state, revision, token_hash, resumable, retryable, updated_at)
VALUES
  (1, 'uninitialized', 0, NULL, NULL, NULL, '1970-01-01T00:00:00.000Z');

CREATE TABLE setup_session (
  setup_session_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX setup_session_expiry_idx ON setup_session(expires_at);

CREATE TABLE normal_session (
  session_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  principal_id TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  rotated_from_session_id TEXT,
  FOREIGN KEY (rotated_from_session_id) REFERENCES normal_session(session_id)
);
CREATE INDEX normal_session_principal_idx ON normal_session(principal_id);
CREATE INDEX normal_session_expiry_idx ON normal_session(expires_at);

CREATE TABLE system_permission (
  principal_id TEXT NOT NULL,
  permission TEXT NOT NULL CHECK (permission = 'storage:manage'),
  granted_at TEXT NOT NULL,
  granted_by TEXT NOT NULL,
  revoked_at TEXT,
  revoked_by TEXT,
  revision INTEGER NOT NULL,
  PRIMARY KEY (principal_id, permission)
);

CREATE TABLE security_audit (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_id TEXT,
  subject_id TEXT,
  occurred_at TEXT NOT NULL
);
CREATE INDEX security_audit_time_idx ON security_audit(occurred_at, event_id);

CREATE TABLE encrypted_secret (
  secret_id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL,
  key_version INTEGER NOT NULL,
  algorithm TEXT NOT NULL,
  nonce BLOB NOT NULL,
  ciphertext BLOB NOT NULL,
  auth_tag BLOB NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

const SCHEMA_V2 = `
ALTER TABLE encrypted_secret
ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;

CREATE TABLE storage_configuration (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  provider TEXT NOT NULL CHECK (provider IN ('notion', 'obsidian')),
  endpoint_origin TEXT CHECK (endpoint_origin IS NULL OR length(endpoint_origin) <= 2048),
  resource_kind TEXT CHECK (
    resource_kind IS NULL OR
    resource_kind IN ('notion-parent', 'notion-database', 'obsidian-vault')
  ),
  resource_id TEXT CHECK (resource_id IS NULL OR length(resource_id) <= 200),
  secret_id TEXT NOT NULL CHECK (length(secret_id) <= 200),
  revision INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (secret_id) REFERENCES encrypted_secret(secret_id),
  CHECK (
    (resource_kind IS NULL AND resource_id IS NULL) OR
    (resource_kind IS NOT NULL AND resource_id IS NOT NULL)
  ),
  CHECK (
    (provider = 'notion' AND (resource_kind IS NULL OR resource_kind != 'obsidian-vault')) OR
    (provider = 'obsidian' AND (resource_kind IS NULL OR resource_kind = 'obsidian-vault'))
  )
);
`;

const SCHEMA_V3 = `
CREATE TABLE bootstrap_operation (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  operation_id TEXT NOT NULL UNIQUE CHECK (length(operation_id) BETWEEN 1 AND 200),
  setup_session_id TEXT NOT NULL CHECK (length(setup_session_id) BETWEEN 1 AND 200),
  idempotency_key_digest TEXT NOT NULL UNIQUE CHECK (
    length(idempotency_key_digest) BETWEEN 20 AND 200
  ),
  request_fingerprint TEXT NOT NULL CHECK (length(request_fingerprint) BETWEEN 20 AND 200),
  state TEXT NOT NULL CHECK (state IN ('prepared', 'committed', 'failed')),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  principal_id TEXT NOT NULL CHECK (length(principal_id) BETWEEN 1 AND 200),
  principal_display_name TEXT NOT NULL CHECK (length(principal_display_name) BETWEEN 1 AND 200),
  team_id TEXT NOT NULL CHECK (length(team_id) BETWEEN 1 AND 200),
  team_name TEXT NOT NULL CHECK (length(team_name) BETWEEN 1 AND 200),
  team_handle TEXT NOT NULL CHECK (length(team_handle) BETWEEN 1 AND 200),
  project_id TEXT NOT NULL CHECK (length(project_id) BETWEEN 1 AND 200),
  project_name TEXT NOT NULL CHECK (length(project_name) BETWEEN 1 AND 200),
  storage_configuration_revision INTEGER NOT NULL CHECK (storage_configuration_revision >= 0),
  storage_secret_id TEXT NOT NULL CHECK (length(storage_secret_id) BETWEEN 1 AND 200),
  team_storage_state TEXT NOT NULL CHECK (team_storage_state IN ('pending', 'succeeded', 'failed')),
  team_storage_receipt_id TEXT CHECK (
    team_storage_receipt_id IS NULL OR length(team_storage_receipt_id) BETWEEN 1 AND 200
  ),
  workspace_storage_state TEXT NOT NULL CHECK (
    workspace_storage_state IN ('pending', 'succeeded', 'failed')
  ),
  workspace_storage_receipt_id TEXT CHECK (
    workspace_storage_receipt_id IS NULL OR
    length(workspace_storage_receipt_id) BETWEEN 1 AND 200
  ),
  first_directory_state TEXT NOT NULL CHECK (
    first_directory_state IN ('pending', 'succeeded', 'failed')
  ),
  first_directory_receipt_id TEXT CHECK (
    first_directory_receipt_id IS NULL OR
    length(first_directory_receipt_id) BETWEEN 1 AND 200
  ),
  failure_step TEXT CHECK (
    failure_step IS NULL OR
    failure_step IN ('team-storage', 'workspace-storage', 'first-directory', 'local-commit')
  ),
  failure_code TEXT CHECK (
    failure_code IS NULL OR
    failure_code IN (
      'unavailable',
      'conflict',
      'read-only',
      'invalid-schema',
      'cleanup-required',
      'internal'
    )
  ),
  retryable INTEGER CHECK (retryable IS NULL OR retryable IN (0, 1)),
  reconciliation_required INTEGER NOT NULL CHECK (reconciliation_required IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  committed_at TEXT,
  FOREIGN KEY (setup_session_id) REFERENCES setup_session(setup_session_id),
  CHECK (
    (state = 'prepared' AND failure_step IS NULL AND failure_code IS NULL
      AND retryable IS NULL AND committed_at IS NULL) OR
    (state = 'failed' AND failure_step IS NOT NULL AND failure_code IS NOT NULL
      AND retryable IS NOT NULL AND committed_at IS NULL) OR
    (state = 'committed' AND failure_step IS NULL AND failure_code IS NULL
      AND retryable IS NULL AND committed_at IS NOT NULL
      AND team_storage_state = 'succeeded'
      AND workspace_storage_state = 'succeeded'
      AND first_directory_state = 'succeeded'
      AND reconciliation_required = 0)
  )
);
CREATE INDEX bootstrap_operation_setup_session_idx
ON bootstrap_operation(setup_session_id);
`;

const SCHEMA_V4 = `
ALTER TABLE bootstrap_operation
ADD COLUMN storage_provider TEXT NOT NULL DEFAULT 'notion'
CHECK (storage_provider IN ('notion', 'obsidian'));

ALTER TABLE bootstrap_operation
ADD COLUMN work_area_ids_json TEXT NOT NULL DEFAULT '["planning"]'
CHECK (length(work_area_ids_json) BETWEEN 2 AND 8192);
`;

const SCHEMA_V5 = `
CREATE TABLE bootstrap_storage_binding (
  configuration_revision INTEGER NOT NULL CHECK (configuration_revision > 0),
  resource TEXT NOT NULL CHECK (
    resource IN ('teams', 'users', 'memberships', 'projects', 'work-areas')
  ),
  operation_id TEXT NOT NULL CHECK (length(operation_id) BETWEEN 1 AND 200),
  provider TEXT NOT NULL CHECK (provider IN ('notion', 'obsidian')),
  parent_id TEXT NOT NULL CHECK (length(parent_id) BETWEEN 1 AND 512),
  container_id TEXT NOT NULL CHECK (length(container_id) BETWEEN 1 AND 512),
  collection_id TEXT NOT NULL CHECK (length(collection_id) BETWEEN 1 AND 512),
  schema_contract_version TEXT NOT NULL CHECK (
    length(schema_contract_version) BETWEEN 1 AND 200
  ),
  created_at TEXT NOT NULL,
  PRIMARY KEY (configuration_revision, resource)
);
CREATE INDEX bootstrap_storage_binding_operation_idx
ON bootstrap_storage_binding(operation_id);
`;

const SCHEMA_V6 = `
CREATE TABLE recovery_credential (
  recovery_id TEXT PRIMARY KEY CHECK (length(recovery_id) BETWEEN 1 AND 200),
  token_hash TEXT NOT NULL UNIQUE CHECK (length(token_hash) BETWEEN 20 AND 200),
  principal_id TEXT NOT NULL CHECK (length(principal_id) BETWEEN 1 AND 200),
  issued_at TEXT NOT NULL,
  redeemed_at TEXT,
  revoked_at TEXT,
  CHECK (redeemed_at IS NULL OR revoked_at IS NULL)
);
CREATE INDEX recovery_credential_principal_idx
ON recovery_credential(principal_id, issued_at);
`;

const SCHEMA_V7 = `
CREATE TABLE invitation_security (
  invite_id TEXT PRIMARY KEY CHECK (length(invite_id) BETWEEN 1 AND 200),
  team_id TEXT NOT NULL CHECK (length(team_id) BETWEEN 1 AND 200),
  prospective_user_id TEXT NOT NULL CHECK (
    length(prospective_user_id) BETWEEN 1 AND 200
  ),
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 200),
  role TEXT NOT NULL CHECK (role IN ('member', 'observer')),
  title TEXT CHECK (title IS NULL OR length(title) BETWEEN 1 AND 200),
  code_prefix TEXT NOT NULL UNIQUE CHECK (length(code_prefix) BETWEEN 1 AND 200),
  code_digest TEXT NOT NULL CHECK (length(code_digest) BETWEEN 20 AND 200),
  code_key_id TEXT NOT NULL CHECK (length(code_key_id) BETWEEN 1 AND 200),
  digest_algorithm TEXT NOT NULL CHECK (digest_algorithm = 'hmac-sha256'),
  status TEXT NOT NULL CHECK (
    status IN ('pending', 'redeeming', 'redeemed', 'revoked', 'expired')
  ),
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  issued_by TEXT NOT NULL CHECK (length(issued_by) BETWEEN 1 AND 200),
  redemption_id TEXT UNIQUE CHECK (
    redemption_id IS NULL OR length(redemption_id) BETWEEN 1 AND 200
  ),
  claimed_at TEXT,
  redeemed_at TEXT,
  revoked_at TEXT,
  revoked_by TEXT CHECK (revoked_by IS NULL OR length(revoked_by) BETWEEN 1 AND 200),
  rotated_at TEXT,
  rotated_by TEXT CHECK (rotated_by IS NULL OR length(rotated_by) BETWEEN 1 AND 200),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  CHECK (
    (status = 'redeeming' AND redemption_id IS NOT NULL AND claimed_at IS NOT NULL) OR
    status != 'redeeming'
  )
);
CREATE INDEX invitation_security_team_idx
ON invitation_security(team_id, issued_at DESC, invite_id);
CREATE INDEX invitation_security_stuck_idx
ON invitation_security(status, claimed_at, invite_id);
`;

const SCHEMA_V8 = `
CREATE TABLE terminal_session_handoff (
  kind TEXT NOT NULL CHECK (kind IN ('bootstrap', 'invitation')),
  lookup_digest TEXT NOT NULL CHECK (length(lookup_digest) BETWEEN 20 AND 200),
  subject_id TEXT NOT NULL CHECK (length(subject_id) BETWEEN 1 AND 200),
  principal_id TEXT NOT NULL CHECK (length(principal_id) BETWEEN 1 AND 200),
  secret_id TEXT NOT NULL UNIQUE CHECK (length(secret_id) BETWEEN 1 AND 200),
  normal_session_id TEXT NOT NULL UNIQUE CHECK (
    length(normal_session_id) BETWEEN 1 AND 200
  ),
  recovery_id TEXT UNIQUE CHECK (
    recovery_id IS NULL OR length(recovery_id) BETWEEN 1 AND 200
  ),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (kind, lookup_digest),
  UNIQUE (kind, subject_id),
  FOREIGN KEY (secret_id) REFERENCES encrypted_secret(secret_id),
  FOREIGN KEY (normal_session_id) REFERENCES normal_session(session_id),
  FOREIGN KEY (recovery_id) REFERENCES recovery_credential(recovery_id),
  CHECK (
    (kind = 'bootstrap' AND recovery_id IS NOT NULL) OR
    (kind = 'invitation' AND recovery_id IS NULL)
  )
);
CREATE INDEX terminal_session_handoff_expiry_idx
ON terminal_session_handoff(expires_at, kind);
`;

const SCHEMA_V9 = `
CREATE TABLE team_member_mutation_lease (
  team_id TEXT PRIMARY KEY CHECK (length(team_id) BETWEEN 1 AND 200),
  holder_id TEXT NOT NULL CHECK (length(holder_id) BETWEEN 1 AND 200),
  acquired_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX team_member_mutation_lease_expiry_idx
ON team_member_mutation_lease(expires_at);
`;

const require = createRequire(import.meta.url);

interface SqliteModule {
  readonly DatabaseSync: new (
    path: string,
    options?: {
      readonly allowExtension?: boolean;
      readonly enableForeignKeyConstraints?: boolean;
    },
  ) => DatabaseSync;
}

export class ControlStoreUnavailableError extends Error {
  constructor(message = 'Admin control store is unavailable', options?: ErrorOptions) {
    super(message, options);
    this.name = 'ControlStoreUnavailableError';
  }
}

export function defaultAdminControlDatabasePath(workspaceRoot: string): string {
  return join(workspaceRoot, '.collab', 'memory', 'control', 'admin-control.db');
}

export function openControlDatabase(databasePath: string): DatabaseSync {
  let database: DatabaseSync | undefined;
  try {
    const sqlite = require('node:sqlite') as SqliteModule;
    prepareOwnerOnlyPath(databasePath);
    database = new sqlite.DatabaseSync(databasePath, {
      allowExtension: false,
      enableForeignKeyConstraints: true,
    });
    if (databasePath !== ':memory:' && process.platform !== 'win32') {
      chmodSync(databasePath, 0o600);
    }

    migrate(database);
    assertIntegrity(database);
    assertRequiredTables(database);
    assertRequiredColumns(database, 'encrypted_secret', [
      'secret_id',
      'purpose',
      'key_version',
      'algorithm',
      'nonce',
      'ciphertext',
      'auth_tag',
      'revision',
      'created_at',
      'updated_at',
    ]);
    assertRequiredColumns(database, 'storage_configuration', [
      'provider',
      'endpoint_origin',
      'resource_kind',
      'resource_id',
      'secret_id',
      'revision',
      'created_at',
      'updated_at',
    ]);
    assertRequiredColumns(database, 'bootstrap_operation', [
      'singleton',
      'operation_id',
      'setup_session_id',
      'idempotency_key_digest',
      'request_fingerprint',
      'state',
      'revision',
      'principal_id',
      'principal_display_name',
      'team_id',
      'team_name',
      'team_handle',
      'project_id',
      'project_name',
      'storage_provider',
      'work_area_ids_json',
      'storage_configuration_revision',
      'storage_secret_id',
      'team_storage_state',
      'team_storage_receipt_id',
      'workspace_storage_state',
      'workspace_storage_receipt_id',
      'first_directory_state',
      'first_directory_receipt_id',
      'failure_step',
      'failure_code',
      'retryable',
      'reconciliation_required',
      'created_at',
      'updated_at',
      'committed_at',
    ]);
    assertRequiredColumns(database, 'bootstrap_storage_binding', [
      'configuration_revision',
      'resource',
      'operation_id',
      'provider',
      'parent_id',
      'container_id',
      'collection_id',
      'schema_contract_version',
      'created_at',
    ]);
    assertRequiredColumns(database, 'recovery_credential', [
      'recovery_id',
      'token_hash',
      'principal_id',
      'issued_at',
      'redeemed_at',
      'revoked_at',
    ]);
    assertRequiredColumns(database, 'invitation_security', [
      'invite_id',
      'team_id',
      'prospective_user_id',
      'display_name',
      'role',
      'title',
      'code_prefix',
      'code_digest',
      'code_key_id',
      'digest_algorithm',
      'status',
      'issued_at',
      'expires_at',
      'issued_by',
      'redemption_id',
      'claimed_at',
      'redeemed_at',
      'revoked_at',
      'revoked_by',
      'rotated_at',
      'rotated_by',
      'revision',
    ]);
    assertRequiredColumns(database, 'terminal_session_handoff', [
      'kind',
      'lookup_digest',
      'subject_id',
      'principal_id',
      'secret_id',
      'normal_session_id',
      'recovery_id',
      'created_at',
      'expires_at',
    ]);
    assertRequiredColumns(database, 'team_member_mutation_lease', [
      'team_id',
      'holder_id',
      'acquired_at',
      'expires_at',
    ]);
    if (typeof database.enableDefensive === 'function') {
      database.enableDefensive(true);
    }
    return database;
  } catch (cause) {
    if (database?.isOpen) {
      database.close();
    }
    throw new ControlStoreUnavailableError(undefined, { cause });
  }
}

function prepareOwnerOnlyPath(databasePath: string): void {
  if (databasePath === ':memory:') return;
  const directory = dirname(databasePath);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') {
    chmodSync(directory, 0o700);
  }
}

function migrate(database: DatabaseSync): void {
  const row = database.prepare('PRAGMA user_version').get() as
    | { user_version?: number | bigint }
    | undefined;
  const version = Number(row?.user_version ?? -1);
  if (!Number.isSafeInteger(version) || version < 0) {
    throw new Error('Invalid control-store schema version');
  }
  if (version > ADMIN_CONTROL_SCHEMA_VERSION) {
    throw new Error('Unsupported control-store schema version');
  }
  if (version === ADMIN_CONTROL_SCHEMA_VERSION) return;

  database.exec('BEGIN EXCLUSIVE');
  try {
    let migratedVersion = version;
    if (migratedVersion === 0) {
      database.exec(SCHEMA_V1);
      database.exec('PRAGMA user_version = 1');
      migratedVersion = 1;
    }
    if (migratedVersion === 1) {
      database.exec(SCHEMA_V2);
      database.exec('PRAGMA user_version = 2');
      migratedVersion = 2;
    }
    if (migratedVersion === 2) {
      database.exec(SCHEMA_V3);
      database.exec('PRAGMA user_version = 3');
      migratedVersion = 3;
    }
    if (migratedVersion === 3) {
      database.exec(SCHEMA_V4);
      database.exec('PRAGMA user_version = 4');
      migratedVersion = 4;
    }
    if (migratedVersion === 4) {
      database.exec(SCHEMA_V5);
      database.exec('PRAGMA user_version = 5');
      migratedVersion = 5;
    }
    if (migratedVersion === 5) {
      database.exec(SCHEMA_V6);
      database.exec('PRAGMA user_version = 6');
      migratedVersion = 6;
    }
    if (migratedVersion === 6) {
      database.exec(SCHEMA_V7);
      database.exec('PRAGMA user_version = 7');
      migratedVersion = 7;
    }
    if (migratedVersion === 7) {
      database.exec(SCHEMA_V8);
      database.exec('PRAGMA user_version = 8');
      migratedVersion = 8;
    }
    if (migratedVersion === 8) {
      database.exec(SCHEMA_V9);
      database.exec('PRAGMA user_version = 9');
      migratedVersion = 9;
    }
    if (migratedVersion !== ADMIN_CONTROL_SCHEMA_VERSION) {
      throw new Error('Control-store migration path is incomplete');
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function assertIntegrity(database: DatabaseSync): void {
  const row = database.prepare('PRAGMA integrity_check').get() as
    | { integrity_check?: string }
    | undefined;
  if (row?.integrity_check !== 'ok') {
    throw new Error('Control-store integrity check failed');
  }
}

function assertRequiredTables(database: DatabaseSync): void {
  const rows = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as Array<{ name?: string }>;
  const names = new Set(rows.map(row => row.name));
  if (REQUIRED_TABLES.some(table => !names.has(table))) {
    throw new Error('Control-store schema is incomplete');
  }
}

function assertRequiredColumns(
  database: DatabaseSync,
  table: string,
  requiredColumns: readonly string[],
): void {
  const rows = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name?: string;
  }>;
  const columns = new Set(rows.map(row => row.name));
  if (requiredColumns.some(column => !columns.has(column))) {
    throw new Error('Control-store schema is incomplete');
  }
}
