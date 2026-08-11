import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { inspectRuntimeLedgerSchema } from '../adapters/outbound/work-history-ledger/sqlite-runtime-ledger-inspector.js';
import {
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES,
  RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES,
} from '../adapters/outbound/work-history-ledger/runtime-ledger-schema.js';
import { createSqliteWorkHistoryLedger } from '../adapters/outbound/work-history-ledger/sqlite-work-history-ledger.js';
import {
  createPopulatedSchema3Fixture,
  openDatabase,
  sha256,
  temporaryLedgerPath,
} from './work-history-ledger-test-helpers.js';

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('work history ledger schema inspection and migration', () => {
  it('bootstraps a virgin schema 4 store only after read-only inspection', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });

    expect(await ledger.inspectSchema()).toEqual({ kind: 'virgin_database' });
    expect(await ledger.initialize()).toMatchObject({
      status: 'virgin_database',
      schemaVersion: 4,
    });
    expect(await ledger.inspectSchema()).toEqual({ kind: 'supported_schema_4' });

    const db = openDatabase(fixture.dbPath);
    expect(db.prepare('SELECT version, migration_status FROM runtime_schema_state').get()).toEqual({
      version: 4,
      migration_status: 'accepted',
    });
    expect(db.prepare('SELECT COUNT(*) AS count FROM runtime_schema_version').get()).toEqual({
      count: 0,
    });
    const applicationTables = (
      db
        .prepare(`SELECT name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name`)
        .all() as Array<{ name: string }>
    )
      .map(row => row.name)
      .filter(name => !name.startsWith('sqlite_') && !name.startsWith('recall_fts_'));
    const applicationIndexes = (
      db
        .prepare(
          `SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name`,
        )
        .all() as Array<{ name: string }>
    ).map(row => row.name);
    expect(applicationTables.sort()).toEqual(
      [...RUNTIME_LEDGER_SCHEMA_4_APPLICATION_TABLES].sort(),
    );
    expect(applicationIndexes.sort()).toEqual(
      [...RUNTIME_LEDGER_SCHEMA_4_APPLICATION_INDEXES].sort(),
    );
    db.close();
    ledger.close();

    const reopened = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    expect(await reopened.initialize()).toMatchObject({
      status: 'ready',
      schemaVersion: 4,
    });
    reopened.close();
  });

  it('migrates the exact populated schema 3 fixture without deleting legacy tables or payloading legacy text', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    mkdirSync(fixture.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(fixture.dbPath);
    let inspectedReadOnly = false;
    const ledger = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      onReadOnlyInspectionOpen: () => {
        inspectedReadOnly = true;
      },
    });

    expect((await ledger.inspectSchema()).kind).toBe('supported_schema_3');
    expect(await ledger.initialize()).toMatchObject({
      status: 'ready',
      schemaVersion: 4,
      migratedFrom: 3,
      projectionState: 'rebuild_required',
    });
    expect(inspectedReadOnly).toBe(true);

    const db = openDatabase(fixture.dbPath);
    const tables = db
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
      .all() as Array<{ name: string }>;
    expect(tables.map(row => row.name)).toContain('session_event');
    expect(tables.map(row => row.name)).toContain('work_history_event');
    expect(
      db.prepare(`SELECT revision, active_slice_ref FROM runtime_ledger_session`).get(),
    ).toEqual({
      revision: 7,
      active_slice_ref: 'slice:1',
    });
    expect(
      db.prepare(`SELECT payload_digest, classification FROM work_history_event`).get(),
    ).toEqual({
      payload_digest: sha256(JSON.stringify({ summary: 'safe metadata is digested, not copied' })),
      classification: 'restricted',
    });
    expect(
      db.prepare(`SELECT sql FROM sqlite_master WHERE name = 'work_history_event'`).get(),
    ).not.toEqual(expect.objectContaining({ sql: expect.stringContaining('payload_json') }));
    expect(
      db
        .prepare(`SELECT outcome FROM operation_receipt WHERE operation_id = ?`)
        .get('migration:schema-3-to-4'),
    ).toEqual({ outcome: 'committed' });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM composition_revision`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM binding_revision`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM assignment_revision`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM ownership_claim_event`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM managed_document`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM managed_document_payload`).get()).toEqual({
      count: 0,
    });
    db.close();
    ledger.close();
  });

  it('fails closed on newer, missing, and contradictory versions without applying DDL', () => {
    const newer = temporaryLedgerPath('collab-ledger-newer-');
    roots.push(newer.root);
    mkdirSync(newer.memoryRoot, { recursive: true });
    const newerDb = openDatabase(newer.dbPath);
    newerDb.exec(
      `CREATE TABLE runtime_schema_state (version INTEGER); INSERT INTO runtime_schema_state VALUES (5);`,
    );
    newerDb.close();
    const bytesBefore = readFileSync(newer.dbPath);
    expect(inspectRuntimeLedgerSchema({ dbPath: newer.dbPath })).toEqual({
      kind: 'unsupported_newer',
      version: 5,
    });
    expect(readFileSync(newer.dbPath)).toEqual(bytesBefore);

    const missing = temporaryLedgerPath('collab-ledger-missing-');
    roots.push(missing.root);
    mkdirSync(missing.memoryRoot, { recursive: true });
    const missingDb = openDatabase(missing.dbPath);
    missingDb.exec('CREATE TABLE application_fact (id TEXT PRIMARY KEY);');
    missingDb.close();
    expect(inspectRuntimeLedgerSchema({ dbPath: missing.dbPath })).toMatchObject({
      kind: 'empty_or_missing_version',
    });

    const contradictory = temporaryLedgerPath('collab-ledger-contradictory-');
    roots.push(contradictory.root);
    mkdirSync(contradictory.memoryRoot, { recursive: true });
    const contradictoryDb = openDatabase(contradictory.dbPath);
    contradictoryDb.exec(
      `CREATE TABLE runtime_schema_version (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
       INSERT INTO runtime_schema_version VALUES (3, CURRENT_TIMESTAMP);`,
    );
    contradictoryDb.close();
    expect(inspectRuntimeLedgerSchema({ dbPath: contradictory.dbPath })).toMatchObject({
      kind: 'contradictory_version',
      reason: 'schema_3_table_fingerprint_mismatch',
    });
  });

  it('rolls bootstrap and migration failpoints back atomically while preserving committed outcomes', async () => {
    const virgin = temporaryLedgerPath('collab-ledger-bootstrap-fail-');
    roots.push(virgin.root);
    const failedBootstrap = createSqliteWorkHistoryLedger({
      dbPath: virgin.dbPath,
      failpoint: point => {
        if (point === 'bootstrap:after_schema') throw new Error('injected_bootstrap_failure');
      },
    });
    expect(await failedBootstrap.initialize()).toMatchObject({ status: 'canonical_store_failed' });
    expect(inspectRuntimeLedgerSchema({ dbPath: virgin.dbPath })).toEqual({
      kind: 'virgin_database',
    });

    const legacy = temporaryLedgerPath('collab-ledger-migration-fail-');
    roots.push(legacy.root);
    mkdirSync(legacy.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(legacy.dbPath);
    const failedMigration = createSqliteWorkHistoryLedger({
      dbPath: legacy.dbPath,
      failpoint: point => {
        if (point === 'migration:after_events') throw new Error('injected_migration_failure');
      },
    });
    expect(await failedMigration.initialize()).toMatchObject({ status: 'migration_failed' });
    expect(inspectRuntimeLedgerSchema({ dbPath: legacy.dbPath })).toMatchObject({
      kind: 'supported_schema_3',
    });
    const legacyDb = openDatabase(legacy.dbPath);
    expect(
      legacyDb
        .prepare(`SELECT COUNT(*) AS count FROM sqlite_master WHERE name = 'runtime_schema_state'`)
        .get(),
    ).toEqual({ count: 0 });
    expect(legacyDb.prepare('SELECT COUNT(*) AS count FROM session_event').get()).toEqual({
      count: 1,
    });
    legacyDb.close();
  });

  it('fails schema-4 inspection closed on marker, digest, table, and index fingerprint drift', async () => {
    const mutations = [
      `UPDATE runtime_schema_state SET migration_status = 'failed', failure_code = 'injected'`,
      `UPDATE runtime_schema_state SET applied_digest = '${'0'.repeat(64)}'`,
      `CREATE TABLE unexpected_v4_fact (id TEXT PRIMARY KEY)`,
      `DROP INDEX managed_document_link_revision`,
    ];
    const expectedReasons = [
      'schema_4_state_is_not_singleton_accepted',
      'schema_4_applied_digest_mismatch',
      'schema_4_table_fingerprint_mismatch',
      'schema_4_index_fingerprint_mismatch',
    ];
    for (const [index, mutation] of mutations.entries()) {
      const fixture = temporaryLedgerPath(`collab-ledger-v4-fingerprint-${index}-`);
      roots.push(fixture.root);
      const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
      await ledger.initialize();
      ledger.close();
      const db = openDatabase(fixture.dbPath);
      db.exec(mutation);
      db.close();
      expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toMatchObject({
        kind: 'contradictory_version',
        reason: expectedReasons[index],
      });
    }
  });

  it('rejects ambiguous topology before v4 DDL and rechecks drift under an exclusive lease', async () => {
    const ambiguous = temporaryLedgerPath('collab-ledger-ambiguous-topology-');
    roots.push(ambiguous.root);
    mkdirSync(ambiguous.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(ambiguous.dbPath);
    const ambiguousDb = openDatabase(ambiguous.dbPath);
    ambiguousDb.exec(`UPDATE agent_binding SET composition_id = 'composition:missing'`);
    ambiguousDb.close();
    const ambiguousLedger = createSqliteWorkHistoryLedger({ dbPath: ambiguous.dbPath });
    expect(await ambiguousLedger.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: expect.stringContaining('migration_unresolved_findings'),
    });
    expect(inspectRuntimeLedgerSchema({ dbPath: ambiguous.dbPath })).toMatchObject({
      kind: 'supported_schema_3',
    });

    const drifted = temporaryLedgerPath('collab-ledger-recheck-drift-');
    roots.push(drifted.root);
    mkdirSync(drifted.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(drifted.dbPath);
    const driftLedger = createSqliteWorkHistoryLedger({
      dbPath: drifted.dbPath,
      failpoint: point => {
        if (point === 'migration:before_recheck') {
          const external = openDatabase(drifted.dbPath);
          external.exec('CREATE TABLE concurrent_schema_drift (id TEXT PRIMARY KEY)');
          external.close();
        }
      },
    });
    expect(await driftLedger.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: 'schema_changed_under_migration_lease',
    });

    const leased = temporaryLedgerPath('collab-ledger-exclusive-lease-');
    roots.push(leased.root);
    mkdirSync(leased.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(leased.dbPath);
    let competingWriteWasBlocked = false;
    const leasedLedger = createSqliteWorkHistoryLedger({
      dbPath: leased.dbPath,
      failpoint: point => {
        if (point === 'migration:after_lease') {
          const external = openDatabase(leased.dbPath);
          external.exec('PRAGMA busy_timeout = 0');
          try {
            external.exec('CREATE TABLE forbidden_during_lease (id TEXT PRIMARY KEY)');
          } catch {
            competingWriteWasBlocked = true;
          } finally {
            external.close();
          }
        }
      },
    });
    expect(await leasedLedger.initialize()).toMatchObject({ status: 'ready', migratedFrom: 3 });
    expect(competingWriteWasBlocked).toBe(true);
    leasedLedger.close();
  });

  it('rolls back every pre-commit migration stage and converges after an after-commit interruption', async () => {
    const rollbackPoints = [
      'migration:after_lease',
      'migration:after_recheck',
      'migration:after_schema',
      'migration:after_sessions',
      'migration:after_history_facts',
      'migration:after_events',
      'migration:after_documents',
      'migration:after_verification',
      'migration:after_schema_state',
      'migration:after_receipt',
      'migration:before_commit',
    ] as const;
    for (const pointToFail of rollbackPoints) {
      const fixture = temporaryLedgerPath(
        `collab-ledger-failpoint-${pointToFail.replaceAll(':', '-')}-`,
      );
      roots.push(fixture.root);
      mkdirSync(fixture.memoryRoot, { recursive: true });
      createPopulatedSchema3Fixture(fixture.dbPath);
      const ledger = createSqliteWorkHistoryLedger({
        dbPath: fixture.dbPath,
        failpoint: point => {
          if (point === pointToFail) throw new Error(`injected:${point}`);
        },
      });
      expect(await ledger.initialize()).toMatchObject({ status: 'migration_failed' });
      expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toMatchObject({
        kind: 'supported_schema_3',
      });
    }

    const committed = temporaryLedgerPath('collab-ledger-after-commit-');
    roots.push(committed.root);
    mkdirSync(committed.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(committed.dbPath);
    const interrupted = createSqliteWorkHistoryLedger({
      dbPath: committed.dbPath,
      failpoint: point => {
        if (point === 'migration:after_commit') throw new Error('injected:after_commit');
      },
    });
    expect(await interrupted.initialize()).toMatchObject({ status: 'migration_failed' });
    expect(inspectRuntimeLedgerSchema({ dbPath: committed.dbPath })).toEqual({
      kind: 'supported_schema_4',
    });
    const reopened = createSqliteWorkHistoryLedger({ dbPath: committed.dbPath });
    expect(await reopened.initialize()).toMatchObject({ status: 'ready', schemaVersion: 4 });
    reopened.close();
  });
});
