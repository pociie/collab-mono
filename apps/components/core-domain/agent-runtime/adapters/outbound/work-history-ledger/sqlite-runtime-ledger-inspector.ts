import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import type { RuntimeLedgerSchemaInspection } from '../../../application/ports/outbound/runtime-ledger-session-port.js';
import {
  RUNTIME_LEDGER_MIGRATION_ID,
  RUNTIME_LEDGER_SCHEMA_VERSION,
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES,
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES,
  RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT,
  RUNTIME_LEDGER_V4_DDL,
  SCHEMA_3_COMPATIBILITY_DDL,
  SCHEMA_3_APPLICATION_INDEXES,
  SCHEMA_3_APPLICATION_TABLES,
} from './runtime-ledger-schema.js';

const require = createRequire(import.meta.url);

interface SqliteModule {
  readonly DatabaseSync: new (
    path: string,
    options?: { readonly readOnly?: boolean },
  ) => DatabaseSyncInstance;
}

function loadSqlite(): SqliteModule | null {
  try {
    return require('node:sqlite') as SqliteModule;
  } catch {
    return null;
  }
}

function applicationTableNames(db: DatabaseSyncInstance): readonly string[] {
  const rows = db
    .prepare(
      `SELECT name
         FROM sqlite_master
        WHERE type IN ('table', 'view')
        ORDER BY name`,
    )
    .all() as Array<{ name: string }>;
  return rows
    .map(row => row.name)
    .filter(name => !name.startsWith('sqlite_') && !name.startsWith('recall_fts_'));
}

function applicationIndexNames(db: DatabaseSyncInstance): readonly string[] {
  return (
    db
      .prepare(
        `SELECT name
           FROM sqlite_master
          WHERE type = 'index' AND sql IS NOT NULL
          ORDER BY name`,
      )
      .all() as Array<{ name: string }>
  ).map(row => row.name);
}

interface SchemaObjectRow {
  readonly type: string;
  readonly name: string;
  readonly table_name: string;
  readonly sql: string;
}

function normalizedSql(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([(),])\s*/g, '$1');
}

function applicationSchemaObjects(db: DatabaseSyncInstance): readonly SchemaObjectRow[] {
  return (
    db
      .prepare(
        `SELECT type, name, tbl_name AS table_name, sql
           FROM sqlite_master
          WHERE type IN ('table', 'view', 'index', 'trigger')
            AND sql IS NOT NULL
            AND name NOT LIKE 'sqlite_%'
            AND name NOT LIKE 'recall_fts_%'
          ORDER BY type, name`,
      )
      .all() as unknown as SchemaObjectRow[]
  ).map(row => ({ ...row, sql: normalizedSql(row.sql) }));
}

export function runtimeLedgerSchemaShapeDigest(db: DatabaseSyncInstance): string {
  return createHash('sha256')
    .update(JSON.stringify(applicationSchemaObjects(db)))
    .digest('hex');
}

function expectedSchemaShapeDigest(version: 3 | 4): string {
  const sqlite = loadSqlite();
  if (!sqlite) throw new Error('node_sqlite_unavailable');
  const expected = new sqlite.DatabaseSync(':memory:');
  try {
    expected.exec('PRAGMA foreign_keys = ON;');
    expected.exec(SCHEMA_3_COMPATIBILITY_DDL);
    if (version === 4) expected.exec(RUNTIME_LEDGER_V4_DDL);
    return runtimeLedgerSchemaShapeDigest(expected);
  } finally {
    expected.close();
  }
}

export function runtimeLedgerSchemaMatchesExpectedShape(
  db: DatabaseSyncInstance,
  version: 3 | 4,
): boolean {
  return runtimeLedgerSchemaShapeDigest(db) === expectedSchemaShapeDigest(version);
}

function integerValues(
  db: DatabaseSyncInstance,
  tableName: string,
  columnName: string,
): readonly number[] {
  return (
    db
      .prepare(`SELECT ${columnName} AS value FROM ${tableName} ORDER BY ${columnName}`)
      .all() as Array<{
      value: number;
    }>
  ).map(row => Number(row.value));
}

function exactSchema3Fingerprint(
  tableNames: readonly string[],
  indexNames: readonly string[],
): boolean {
  return (
    exactNames(tableNames, SCHEMA_3_APPLICATION_TABLES) &&
    exactNames(indexNames, SCHEMA_3_APPLICATION_INDEXES)
  );
}

function exactNames(actualNames: readonly string[], expectedNames: readonly string[]): boolean {
  const actual = [...actualNames].sort();
  const expected = [...expectedNames].sort();
  return (
    actual.length === expected.length && actual.every((name, index) => name === expected[index])
  );
}

function schemaDigest(): string {
  return createHash('sha256').update(RUNTIME_LEDGER_SCHEMA_DIGEST_INPUT).digest('hex');
}

export interface InspectRuntimeLedgerSchemaInput {
  readonly dbPath: string;
  readonly onReadOnlyOpen?: () => void;
}

export function inspectRuntimeLedgerSchema(
  input: InspectRuntimeLedgerSchemaInput,
): RuntimeLedgerSchemaInspection {
  if (input.dbPath === ':memory:' || !existsSync(input.dbPath)) {
    return { kind: 'virgin_database' };
  }

  const sqlite = loadSqlite();
  if (!sqlite) return { kind: 'inspection_failed', reason: 'node_sqlite_unavailable' };

  let db: DatabaseSyncInstance | undefined;
  try {
    db = new sqlite.DatabaseSync(input.dbPath, { readOnly: true });
    db.exec('PRAGMA query_only = ON;');
    input.onReadOnlyOpen?.();
    const tableNames = applicationTableNames(db);
    const userVersion = Number(
      (db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined)
        ?.user_version ?? 0,
    );

    if (userVersion > RUNTIME_LEDGER_SCHEMA_VERSION) {
      return { kind: 'unsupported_newer', version: userVersion };
    }

    if (tableNames.length === 0 && userVersion === 0) return { kind: 'virgin_database' };

    if (tableNames.includes('runtime_schema_state')) {
      const versions = integerValues(db, 'runtime_schema_state', 'version');
      const newerVersion = versions.find(version => version > RUNTIME_LEDGER_SCHEMA_VERSION);
      if (newerVersion !== undefined) return { kind: 'unsupported_newer', version: newerVersion };
      const stateColumns = (
        db.prepare(`PRAGMA table_info('runtime_schema_state')`).all() as Array<{ name: string }>
      ).map(row => row.name);
      if (
        !exactNames(stateColumns, [
          'applied_at',
          'applied_digest',
          'failure_code',
          'migration_id',
          'migration_status',
          'singleton_id',
          'version',
        ])
      ) {
        return {
          kind: 'contradictory_version',
          reason: 'runtime_schema_state_column_fingerprint_mismatch',
          tableNames,
        };
      }
      const states = db
        .prepare(
          `SELECT singleton_id, version, migration_id, applied_digest, migration_status,
                  failure_code, applied_at
             FROM runtime_schema_state`,
        )
        .all() as Array<{
        singleton_id: number;
        version: number;
        migration_id: string;
        applied_digest: string;
        migration_status: string;
        failure_code: string | null;
        applied_at: string;
      }>;
      if (states.length !== 1 || states[0]?.singleton_id !== 1) {
        return {
          kind: 'contradictory_version',
          reason: 'runtime_schema_state_must_contain_exactly_one_row',
          tableNames,
        };
      }
      const state = states[0];
      const version = state.version;
      if (version !== RUNTIME_LEDGER_SCHEMA_VERSION) {
        return {
          kind: 'contradictory_version',
          reason: 'runtime_schema_state_version_is_not_supported',
          tableNames,
        };
      }
      if (userVersion !== RUNTIME_LEDGER_SCHEMA_VERSION) {
        return {
          kind: 'contradictory_version',
          reason: 'pragma_user_version_disagrees_with_schema_4',
          tableNames,
        };
      }
      if (state.migration_status !== 'accepted' || state.failure_code !== null) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_state_is_not_singleton_accepted',
          tableNames,
        };
      }
      if (
        state.migration_id !== RUNTIME_LEDGER_MIGRATION_ID ||
        !state.applied_at ||
        !Number.isFinite(Date.parse(state.applied_at))
      ) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_state_identity_or_time_mismatch',
          tableNames,
        };
      }
      if (state.applied_digest !== schemaDigest()) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_applied_digest_mismatch',
          tableNames,
        };
      }
      if (!exactNames(tableNames, RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES)) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_table_fingerprint_mismatch',
          tableNames,
        };
      }
      if (!exactNames(applicationIndexNames(db), RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES)) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_index_fingerprint_mismatch',
          tableNames,
        };
      }
      if (!runtimeLedgerSchemaMatchesExpectedShape(db, 4)) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_shape_fingerprint_mismatch',
          tableNames,
        };
      }
      const legacyVersionCount = Number(
        (
          db.prepare('SELECT COUNT(*) AS count FROM runtime_schema_version').get() as {
            count: number;
          }
        ).count,
      );
      if (legacyVersionCount !== 0) {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_legacy_version_rows_must_be_empty',
          tableNames,
        };
      }
      const foreignKeyFailures = db.prepare('PRAGMA foreign_key_check').all();
      const quickCheck = db.prepare('PRAGMA quick_check').get() as
        | { quick_check?: string }
        | undefined;
      if (foreignKeyFailures.length > 0 || quickCheck?.quick_check !== 'ok') {
        return {
          kind: 'contradictory_version',
          reason: 'schema_4_integrity_check_failed',
          tableNames,
        };
      }
      return { kind: 'supported_schema_4' };
    }

    if (!tableNames.includes('runtime_schema_version')) {
      return { kind: 'empty_or_missing_version', tableNames };
    }
    const versions = integerValues(db, 'runtime_schema_version', 'version');
    const newerVersion = versions.find(version => version > RUNTIME_LEDGER_SCHEMA_VERSION);
    if (newerVersion !== undefined) return { kind: 'unsupported_newer', version: newerVersion };
    if (versions.length !== 1 || versions[0] !== 3) {
      return {
        kind: 'contradictory_version',
        reason: 'schema_3_requires_exactly_one_version_3_row',
        tableNames,
      };
    }
    if (userVersion !== 0 && userVersion !== 3) {
      return {
        kind: 'contradictory_version',
        reason: 'pragma_user_version_disagrees_with_schema_3',
        tableNames,
      };
    }
    if (!exactSchema3Fingerprint(tableNames, applicationIndexNames(db))) {
      return {
        kind: 'contradictory_version',
        reason: 'schema_3_table_fingerprint_mismatch',
        tableNames,
      };
    }
    if (!runtimeLedgerSchemaMatchesExpectedShape(db, 3)) {
      return {
        kind: 'contradictory_version',
        reason: 'schema_3_shape_fingerprint_mismatch',
        tableNames,
      };
    }
    return { kind: 'supported_schema_3', legacyTableNames: tableNames };
  } catch (error) {
    return {
      kind: 'inspection_failed',
      reason: error instanceof Error ? error.name : 'unknown_inspection_failure',
    };
  } finally {
    db?.close();
  }
}
