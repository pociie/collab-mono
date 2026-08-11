import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { CHAT_SESSION_SCHEMA_V3_DDL } from './chat-session-schema.js';

export const CURRENT_CHAT_SESSION_SCHEMA_VERSION = 4;

export const CHAT_SESSION_SCHEMA_V4_DDL = `
CREATE TABLE IF NOT EXISTS model_cost_record (
  record_offset            INTEGER PRIMARY KEY AUTOINCREMENT,
  record_id                TEXT NOT NULL UNIQUE,
  session_id               TEXT NOT NULL,
  slice_ref                TEXT NOT NULL,
  run_id                   TEXT NOT NULL,
  assignment_id            TEXT NOT NULL,
  phase_ref                TEXT NOT NULL,
  kind                     TEXT NOT NULL CHECK (kind IN (
    'model_workload_facts',
    'model_cost_envelope',
    'model_policy_decision',
    'model_usage_observation',
    'model_cost_outcome',
    'model_cost_summary'
  )),
  scope_kind               TEXT NOT NULL CHECK (scope_kind IN ('assignment', 'phase', 'session')),
  scope_ref                TEXT NOT NULL,
  correlation_id           TEXT NOT NULL,
  causation_id             TEXT,
  contract_revision        TEXT NOT NULL,
  catalog_revision         TEXT,
  pricing_revision         TEXT,
  projection_revision      INTEGER NOT NULL CHECK (projection_revision >= 1),
  classification           TEXT CHECK (classification IN ('exact', 'estimated', 'inferred', 'unknown')),
  partial                  INTEGER CHECK (partial IN (0, 1)),
  estimated_cost_microusd  INTEGER CHECK (estimated_cost_microusd >= 0),
  actual_cost_microusd     INTEGER CHECK (actual_cost_microusd >= 0),
  source_high_water_offset INTEGER CHECK (source_high_water_offset >= 0),
  payload_json             TEXT NOT NULL CHECK (json_valid(payload_json)),
  created_at               TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_model_cost_session_offset
  ON model_cost_record(session_id, record_offset);
CREATE INDEX IF NOT EXISTS idx_model_cost_assignment_offset
  ON model_cost_record(assignment_id, record_offset);
CREATE INDEX IF NOT EXISTS idx_model_cost_decision_kind
  ON model_cost_record(session_id, kind, record_offset);
CREATE INDEX IF NOT EXISTS idx_model_cost_scope_offset
  ON model_cost_record(session_id, scope_kind, scope_ref, record_offset);

CREATE TRIGGER IF NOT EXISTS model_cost_record_no_update
BEFORE UPDATE ON model_cost_record
BEGIN
  SELECT RAISE(ABORT, 'model_cost_record is append-only');
END;

CREATE TRIGGER IF NOT EXISTS model_cost_record_no_delete
BEFORE DELETE ON model_cost_record
BEGIN
  SELECT RAISE(ABORT, 'model_cost_record is append-only');
END;
`;

const MODEL_COST_COLUMNS = [
  'record_offset',
  'record_id',
  'session_id',
  'slice_ref',
  'run_id',
  'assignment_id',
  'phase_ref',
  'kind',
  'scope_kind',
  'scope_ref',
  'correlation_id',
  'causation_id',
  'contract_revision',
  'catalog_revision',
  'pricing_revision',
  'projection_revision',
  'classification',
  'partial',
  'estimated_cost_microusd',
  'actual_cost_microusd',
  'source_high_water_offset',
  'payload_json',
  'created_at',
] as const;

const MODEL_COST_INDEXES = [
  'idx_model_cost_session_offset',
  'idx_model_cost_assignment_offset',
  'idx_model_cost_decision_kind',
  'idx_model_cost_scope_offset',
] as const;

const MODEL_COST_INDEX_COLUMNS: Readonly<
  Record<(typeof MODEL_COST_INDEXES)[number], readonly string[]>
> = {
  idx_model_cost_session_offset: ['session_id', 'record_offset'],
  idx_model_cost_assignment_offset: ['assignment_id', 'record_offset'],
  idx_model_cost_decision_kind: ['session_id', 'kind', 'record_offset'],
  idx_model_cost_scope_offset: ['session_id', 'scope_kind', 'scope_ref', 'record_offset'],
};

const EXPECTED_MODEL_COST_TABLE_SQL = normalizeSql(
  CHAT_SESSION_SCHEMA_V4_DDL.split('CREATE INDEX IF NOT EXISTS')[0]!.replace(
    'CREATE TABLE IF NOT EXISTS',
    'CREATE TABLE',
  ),
);

const EXPECTED_MODEL_COST_TRIGGER_SQL: Readonly<Record<string, string>> = {
  model_cost_record_no_update: normalizeSql(`
    CREATE TRIGGER model_cost_record_no_update
    BEFORE UPDATE ON model_cost_record
    BEGIN
      SELECT RAISE(ABORT, 'model_cost_record is append-only');
    END
  `),
  model_cost_record_no_delete: normalizeSql(`
    CREATE TRIGGER model_cost_record_no_delete
    BEFORE DELETE ON model_cost_record
    BEGIN
      SELECT RAISE(ABORT, 'model_cost_record is append-only');
    END
  `),
};

export type ChatSessionMigrationFailpoint = 'after_v3_ddl' | 'after_v4_ddl' | 'before_v4_commit';

export interface MigrateChatSessionDatabaseInput {
  readonly db: DatabaseSync;
  readonly dbPath: string;
  readonly busyTimeoutMs?: number;
  readonly failpoint?: ChatSessionMigrationFailpoint;
}

export interface ChatSessionMigrationResult {
  readonly initialVersion: number;
  readonly currentVersion: 4;
  readonly backupPath?: string;
  readonly journalMode: string;
  readonly busyTimeoutMs: number;
}

/** Ordered, forward-only migration for the strict model-cost persistence path. */
export function migrateChatSessionDatabase(
  input: MigrateChatSessionDatabaseInput,
): ChatSessionMigrationResult {
  const busyTimeoutMs = input.busyTimeoutMs ?? 5_000;
  if (!Number.isSafeInteger(busyTimeoutMs) || busyTimeoutMs < 1) {
    throw new Error('busyTimeoutMs must be a positive safe integer.');
  }
  const initialVersion = readSchemaVersion(input.db);
  if (initialVersion > CURRENT_CHAT_SESSION_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported session schema version ${initialVersion}; expected at most ${CURRENT_CHAT_SESSION_SCHEMA_VERSION}.`,
    );
  }
  input.db.exec(`PRAGMA busy_timeout = ${busyTimeoutMs}`);
  const journalMode = String(
    (input.db.prepare('PRAGMA journal_mode = WAL').get() as Record<string, unknown>)?.[
      'journal_mode'
    ] ?? 'unknown',
  );

  const backupPath =
    initialVersion > 0 && initialVersion < CURRENT_CHAT_SESSION_SCHEMA_VERSION
      ? createLiveBackup(input.db, input.dbPath, initialVersion)
      : undefined;

  let currentVersion = initialVersion;
  if (currentVersion < 3) {
    transaction(input.db, () => {
      input.db.exec(CHAT_SESSION_SCHEMA_V3_DDL);
      fail(input.failpoint, 'after_v3_ddl');
      input.db
        .prepare(
          `INSERT OR IGNORE INTO runtime_schema_version (version, applied_at)
           VALUES (3, CURRENT_TIMESTAMP)`,
        )
        .run();
    });
    currentVersion = 3;
  } else {
    // A v3 database must already expose the complete legacy compatibility shape.
    assertRequiredTables(input.db, ['session', 'run', 'message', 'work_session', 'session_event']);
  }

  if (currentVersion < 4) {
    transaction(input.db, () => {
      input.db.exec(CHAT_SESSION_SCHEMA_V4_DDL);
      fail(input.failpoint, 'after_v4_ddl');
      // Validate the complete DDL before publishing v4. A pre-existing
      // same-column table with drifted constraints must not acquire the marker.
      assertV4Shape(input.db);
      input.db
        .prepare(
          `INSERT INTO runtime_schema_version (version, applied_at)
           VALUES (4, CURRENT_TIMESTAMP)`,
        )
        .run();
      fail(input.failpoint, 'before_v4_commit');
    });
  } else {
    // Version markers are not trust; already-versioned databases must attest
    // complete constraints, exact index keys, and functional append-only guards.
    assertV4Shape(input.db);
  }

  const installedVersion = readSchemaVersion(input.db);
  if (installedVersion !== CURRENT_CHAT_SESSION_SCHEMA_VERSION) {
    throw new Error(`Session schema migration stopped at version ${installedVersion}.`);
  }
  return {
    initialVersion,
    currentVersion: CURRENT_CHAT_SESSION_SCHEMA_VERSION,
    ...(backupPath ? { backupPath } : {}),
    journalMode,
    busyTimeoutMs,
  };
}

function readSchemaVersion(db: DatabaseSync): number {
  const table = db
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'runtime_schema_version'`,
    )
    .get();
  if (!table) return 0;
  const row = db.prepare('SELECT MAX(version) AS version FROM runtime_schema_version').get() as
    | Record<string, unknown>
    | undefined;
  return row?.['version'] == null ? 0 : Number(row['version']);
}

function createLiveBackup(db: DatabaseSync, dbPath: string, version: number): string | undefined {
  if (dbPath === ':memory:' || !existsSync(dbPath)) return undefined;
  const backupPath = resolve(
    dirname(dbPath),
    `${basename(dbPath) || 'session.db'}.v${version}-backup-${Date.now()}-${randomUUID()}.db`,
  );
  db.exec(`VACUUM main INTO ${sqlString(backupPath)}`);
  return backupPath;
}

function transaction(db: DatabaseSync, operation: () => void): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    operation();
    db.exec('COMMIT');
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Preserve the original migration failure.
    }
    throw error;
  }
}

function assertRequiredTables(db: DatabaseSync, tables: readonly string[]): void {
  const statement = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`);
  for (const table of tables) {
    if (!statement.get(table))
      throw new Error(`Session schema is missing required table ${table}.`);
  }
}

function assertV4Shape(db: DatabaseSync): void {
  assertRequiredTables(db, ['model_cost_record']);
  const columns = (
    db.prepare(`PRAGMA table_info('model_cost_record')`).all() as Array<Record<string, unknown>>
  ).map(row => String(row['name']));
  if (columns.join('\u0000') !== MODEL_COST_COLUMNS.join('\u0000')) {
    throw new Error(
      'Session schema v4 model_cost_record columns do not match the strict contract.',
    );
  }
  const tableSql = String(
    (
      db
        .prepare(
          `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'model_cost_record'`,
        )
        .get() as Record<string, unknown>
    )['sql'],
  );
  if (normalizeSql(tableSql) !== EXPECTED_MODEL_COST_TABLE_SQL) {
    throw new Error(
      'Session schema v4 model_cost_record definition or constraints do not match the strict contract.',
    );
  }
  assertRequiredIndexes(db);
  assertRequiredTriggers(db);
}

function assertRequiredIndexes(db: DatabaseSync): void {
  const indexDefinition = db.prepare(
    `SELECT tbl_name FROM sqlite_master WHERE type = 'index' AND name = ?`,
  );
  for (const index of MODEL_COST_INDEXES) {
    const definition = indexDefinition.get(index) as Record<string, unknown> | undefined;
    if (definition?.['tbl_name'] !== 'model_cost_record') {
      throw new Error(`Session schema v4 is missing required index ${index}.`);
    }
    const columns = (
      db.prepare(`PRAGMA index_info('${index}')`).all() as Array<Record<string, unknown>>
    )
      .sort((left, right) => Number(left['seqno']) - Number(right['seqno']))
      .map(row => String(row['name']));
    if (columns.join('\u0000') !== MODEL_COST_INDEX_COLUMNS[index].join('\u0000')) {
      throw new Error(`Session schema v4 index ${index} columns do not match the strict contract.`);
    }
  }
}

function assertRequiredTriggers(db: DatabaseSync): void {
  const statement = db.prepare(
    `SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = ? AND tbl_name = 'model_cost_record'`,
  );
  for (const [trigger, expectedSql] of Object.entries(EXPECTED_MODEL_COST_TRIGGER_SQL)) {
    const definition = statement.get(trigger) as Record<string, unknown> | undefined;
    if (!definition || normalizeSql(String(definition['sql'])) !== expectedSql) {
      throw new Error(`Session schema v4 trigger ${trigger} does not enforce append-only writes.`);
    }
  }
}

function normalizeSql(sql: string): string {
  return sql.toLowerCase().replaceAll(/\s+/g, ' ').trim().replace(/;$/, '');
}

function fail(
  selected: ChatSessionMigrationFailpoint | undefined,
  current: ChatSessionMigrationFailpoint,
): void {
  if (selected === current) throw new Error(`Injected migration failure: ${current}`);
}

function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}
