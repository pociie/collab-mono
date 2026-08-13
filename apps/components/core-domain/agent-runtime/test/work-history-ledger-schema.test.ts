import {
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { inspectRuntimeLedgerSchema } from '../adapters/outbound/work-history-ledger/sqlite-runtime-ledger-inspector.js';
import {
  createSqliteExternalChangeRecoveryGraphFixture,
  inspectRuntimeLedgerSchemaV5Fixture,
  type RuntimeLedgerSchemaV5FixtureFailpoint,
} from '../adapters/outbound/work-history-ledger/sqlite-external-change-recovery-graph-fixture.js';
import {
  PHASE_0R_MANAGED_DOCUMENT_IDENTITIES,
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
  it('keeps schema 4 production-authoritative while migrating only an explicit temporary fixture to schema 5', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-v5-fixture-');
    roots.push(fixture.root);
    const productionLedger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    expect(await productionLedger.initialize()).toMatchObject({ schemaVersion: 4 });
    productionLedger.close();

    const fixtureLedger = createSqliteExternalChangeRecoveryGraphFixture({
      dbPath: fixture.dbPath,
      fixtureRoot: fixture.root,
      now: () => '2026-08-12T00:00:00.000Z',
    });
    expect(
      inspectRuntimeLedgerSchemaV5Fixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
      }),
    ).toEqual({ kind: 'supported_schema_4_fixture_source' });
    expect(await fixtureLedger.initialize()).toEqual({
      status: 'ready',
      schemaVersion: 5,
      migratedFrom: 4,
      fixtureOnly: true,
    });
    expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toEqual({
      kind: 'unsupported_newer',
      version: 5,
    });
    expect(
      inspectRuntimeLedgerSchemaV5Fixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
      }),
    ).toEqual({ kind: 'supported_schema_5_fixture' });

    const db = openDatabase(fixture.dbPath);
    expect(
      db
        .prepare(
          `SELECT version, base_schema_version, migration_status
             FROM runtime_schema_state`,
        )
        .get(),
    ).toEqual({ version: 5, base_schema_version: 4, migration_status: 'accepted' });
    expect(() =>
      db.prepare(`SELECT COUNT(*) AS count FROM runtime_schema_state_v4`).get(),
    ).toThrow();
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
    db.close();
  });

  it('rolls every schema-5 fixture migration stage back and converges after an after-commit interruption', async () => {
    const rollbackPoints: readonly RuntimeLedgerSchemaV5FixtureFailpoint[] = [
      'fixture_v5:before_recheck',
      'fixture_v5:after_lease',
      'fixture_v5:after_recheck',
      'fixture_v5:before_schema',
      'fixture_v5:after_schema',
      'fixture_v5:after_state',
      'fixture_v5:before_commit',
    ];
    for (const failAt of rollbackPoints) {
      const fixture = temporaryLedgerPath(`collab-ledger-v5-${failAt.replaceAll(':', '-')}-`);
      roots.push(fixture.root);
      const productionLedger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
      await productionLedger.initialize();
      productionLedger.close();
      const failed = createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
        failpoint: point => {
          if (point === failAt) throw new Error(`injected:${point}`);
        },
      });
      expect(await failed.initialize()).toMatchObject({
        status: 'migration_failed',
        reason: `injected:${failAt}`,
      });
      expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toEqual({
        kind: 'supported_schema_4',
      });
      const retry = createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
      });
      expect(await retry.initialize()).toMatchObject({ status: 'ready', schemaVersion: 5 });
    }

    const committed = temporaryLedgerPath('collab-ledger-v5-after-commit-');
    roots.push(committed.root);
    const productionLedger = createSqliteWorkHistoryLedger({ dbPath: committed.dbPath });
    await productionLedger.initialize();
    productionLedger.close();
    const interrupted = createSqliteExternalChangeRecoveryGraphFixture({
      dbPath: committed.dbPath,
      fixtureRoot: committed.root,
      failpoint: point => {
        if (point === 'fixture_v5:after_commit') throw new Error('injected:after_commit');
      },
    });
    expect(await interrupted.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: 'injected:after_commit',
    });
    expect(
      inspectRuntimeLedgerSchemaV5Fixture({
        dbPath: committed.dbPath,
        fixtureRoot: committed.root,
      }),
    ).toEqual({ kind: 'supported_schema_5_fixture' });
    expect(
      await createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: committed.dbPath,
        fixtureRoot: committed.root,
      }).initialize(),
    ).toEqual({ status: 'ready', schemaVersion: 5, fixtureOnly: true });
  }, 60_000);

  it('fails schema-5 fixture inspection closed on shape drift and rejects non-temporary paths', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-v5-drift-');
    roots.push(fixture.root);
    const productionLedger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    await productionLedger.initialize();
    productionLedger.close();
    const fixtureLedger = createSqliteExternalChangeRecoveryGraphFixture({
      dbPath: fixture.dbPath,
      fixtureRoot: fixture.root,
    });
    await fixtureLedger.initialize();
    const db = openDatabase(fixture.dbPath);
    db.exec(`ALTER TABLE external_change_recovery_graph ADD COLUMN injected_drift TEXT`);
    db.close();
    expect(
      inspectRuntimeLedgerSchemaV5Fixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
      }),
    ).toEqual({
      kind: 'contradictory_schema_5_fixture',
      reason: 'schema_5_shape_fingerprint_mismatch',
    });

    const forbidden = createSqliteExternalChangeRecoveryGraphFixture({
      dbPath: `${process.cwd()}/forbidden-fixture.db`,
      fixtureRoot: process.cwd(),
    });
    expect(await forbidden.initialize()).toEqual({
      status: 'fixture_guard_rejected',
      fixtureOnly: true,
      reason: 'fixture_root_is_not_temporary',
    });
  });

  it('rejects database-file and not-yet-created parent symlink escapes before schema inspection or DDL', async () => {
    const outside = temporaryLedgerPath('collab-ledger-v5-external-target-');
    const fileEscape = temporaryLedgerPath('collab-ledger-v5-file-symlink-');
    const parentEscape = temporaryLedgerPath('collab-ledger-v5-parent-symlink-');
    roots.push(outside.root, fileEscape.root, parentEscape.root);

    const outsideLedger = createSqliteWorkHistoryLedger({ dbPath: outside.dbPath });
    expect(await outsideLedger.initialize()).toMatchObject({ schemaVersion: 4 });
    outsideLedger.close();
    const outsideBytes = readFileSync(outside.dbPath);
    const outsideState = inspectRuntimeLedgerSchema({ dbPath: outside.dbPath });
    expect(outsideState).toEqual({ kind: 'supported_schema_4' });

    mkdirSync(fileEscape.memoryRoot, { recursive: true });
    symlinkSync(outside.dbPath, fileEscape.dbPath, 'file');
    const fileEscapeInput = {
      dbPath: fileEscape.dbPath,
      fixtureRoot: fileEscape.root,
    };
    expect(inspectRuntimeLedgerSchemaV5Fixture(fileEscapeInput)).toEqual({
      kind: 'unsupported_fixture_source',
      reason: 'database_path_is_symbolic_link',
    });
    expect(
      await createSqliteExternalChangeRecoveryGraphFixture(fileEscapeInput).initialize(),
    ).toEqual({
      status: 'fixture_guard_rejected',
      fixtureOnly: true,
      reason: 'database_path_is_symbolic_link',
    });

    const escapedParent = join(parentEscape.root, 'escaped-parent');
    symlinkSync(outside.memoryRoot, escapedParent, 'dir');
    const notYetCreatedExternalPath = join(outside.memoryRoot, 'not-yet-created.db');
    const parentEscapeInput = {
      dbPath: join(escapedParent, 'not-yet-created.db'),
      fixtureRoot: parentEscape.root,
    };
    expect(existsSync(notYetCreatedExternalPath)).toBe(false);
    expect(inspectRuntimeLedgerSchemaV5Fixture(parentEscapeInput)).toEqual({
      kind: 'unsupported_fixture_source',
      reason: 'database_is_outside_fixture_root',
    });
    expect(
      await createSqliteExternalChangeRecoveryGraphFixture(parentEscapeInput).initialize(),
    ).toEqual({
      status: 'fixture_guard_rejected',
      fixtureOnly: true,
      reason: 'database_is_outside_fixture_root',
    });

    expect(existsSync(notYetCreatedExternalPath)).toBe(false);
    expect(readFileSync(outside.dbPath)).toEqual(outsideBytes);
    expect(inspectRuntimeLedgerSchema({ dbPath: outside.dbPath })).toEqual(outsideState);
  });

  it('rejects a hard-linked fixture database without changing the outside schema-4 inode', async () => {
    const outside = temporaryLedgerPath('collab-ledger-v5-hardlink-source-');
    const alias = temporaryLedgerPath('collab-ledger-v5-hardlink-alias-');
    roots.push(outside.root, alias.root);
    const outsideLedger = createSqliteWorkHistoryLedger({ dbPath: outside.dbPath });
    await outsideLedger.initialize();
    outsideLedger.close();
    const outsideBytes = readFileSync(outside.dbPath);
    const outsideState = inspectRuntimeLedgerSchema({ dbPath: outside.dbPath });

    mkdirSync(alias.memoryRoot, { recursive: true });
    try {
      linkSync(outside.dbPath, alias.dbPath);
    } catch (error) {
      if (['EPERM', 'EOPNOTSUPP', 'EXDEV'].includes((error as NodeJS.ErrnoException).code ?? '')) {
        return;
      }
      throw error;
    }
    const aliasInput = { dbPath: alias.dbPath, fixtureRoot: alias.root };
    expect(inspectRuntimeLedgerSchemaV5Fixture(aliasInput)).toEqual({
      kind: 'unsupported_fixture_source',
      reason: 'database_inode_has_multiple_links',
    });
    expect(await createSqliteExternalChangeRecoveryGraphFixture(aliasInput).initialize()).toEqual({
      status: 'fixture_guard_rejected',
      fixtureOnly: true,
      reason: 'database_inode_has_multiple_links',
    });
    expect(readFileSync(outside.dbPath)).toEqual(outsideBytes);
    expect(inspectRuntimeLedgerSchema({ dbPath: outside.dbPath })).toEqual(outsideState);
  });

  it.each(['fixture_v5:before_writable_bind', 'fixture_v5:before_publish'] as const)(
    'rejects a migration target swap at %s without touching outside schema 4',
    async failAt => {
      const outside = temporaryLedgerPath(
        `collab-ledger-v5-outside-${failAt.replaceAll(':', '-')}-`,
      );
      const fixture = temporaryLedgerPath(`collab-ledger-v5-swap-${failAt.replaceAll(':', '-')}-`);
      roots.push(outside.root, fixture.root);
      for (const target of [outside, fixture]) {
        const ledger = createSqliteWorkHistoryLedger({ dbPath: target.dbPath });
        await ledger.initialize();
        ledger.close();
      }
      const outsideBytes = readFileSync(outside.dbPath);
      const outsideState = inspectRuntimeLedgerSchema({ dbPath: outside.dbPath });
      const admittedDatabase = join(fixture.memoryRoot, 'admitted-ledger.db');
      const ledger = createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
        failpoint: point => {
          if (point !== failAt) return;
          renameSync(fixture.dbPath, admittedDatabase);
          symlinkSync(outside.dbPath, fixture.dbPath, 'file');
        },
      });

      expect(await ledger.initialize()).toEqual({
        status: 'migration_failed',
        fixtureOnly: true,
        reason: 'database_path_is_symbolic_link',
      });
      expect(inspectRuntimeLedgerSchema({ dbPath: admittedDatabase })).toEqual({
        kind: 'supported_schema_4',
      });
      expect(readFileSync(outside.dbPath)).toEqual(outsideBytes);
      expect(inspectRuntimeLedgerSchema({ dbPath: outside.dbPath })).toEqual(outsideState);
    },
  );

  it.each(['fixture_v5:before_writable_bind', 'fixture_v5:before_publish'] as const)(
    'keeps publication and cleanup on the held parent when its absolute path is swapped at %s',
    async failAt => {
      const outside = temporaryLedgerPath(
        `collab-ledger-v5-parent-outside-${failAt.replaceAll(':', '-')}-`,
      );
      const fixture = temporaryLedgerPath(
        `collab-ledger-v5-parent-swap-${failAt.replaceAll(':', '-')}-`,
      );
      roots.push(outside.root, fixture.root);
      for (const target of [outside, fixture]) {
        const ledger = createSqliteWorkHistoryLedger({ dbPath: target.dbPath });
        await ledger.initialize();
        ledger.close();
      }
      const outsideBytes = readFileSync(outside.dbPath);
      const outsideState = inspectRuntimeLedgerSchema({ dbPath: outside.dbPath });
      const admittedParent = join(fixture.root, '.collab', 'admitted-memory');
      const ledger = createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
        failpoint: point => {
          if (point !== failAt) return;
          renameSync(fixture.memoryRoot, admittedParent);
          symlinkSync(outside.memoryRoot, fixture.memoryRoot, 'dir');
        },
      });

      expect(await ledger.initialize()).toEqual({
        status: 'migration_failed',
        fixtureOnly: true,
        reason: 'database_is_outside_fixture_root',
      });
      expect(inspectRuntimeLedgerSchema({ dbPath: join(admittedParent, 'session.db') })).toEqual({
        kind: 'supported_schema_4',
      });
      expect(readdirSync(admittedParent).filter(name => name.includes('.fixture-stage-'))).toEqual(
        [],
      );
      expect(readFileSync(outside.dbPath)).toEqual(outsideBytes);
      expect(inspectRuntimeLedgerSchema({ dbPath: outside.dbPath })).toEqual(outsideState);
    },
  );

  it('fails closed without staging when the fixed dir-fd helper is unavailable', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-v5-helper-unavailable-');
    roots.push(fixture.root);
    const productionLedger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    await productionLedger.initialize();
    productionLedger.close();
    const beforeBytes = readFileSync(fixture.dbPath);
    const beforeState = inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath });

    expect(
      await createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
        isPosixDirFdHelperAvailable: () => false,
      }).initialize(),
    ).toEqual({
      status: 'migration_failed',
      fixtureOnly: true,
      reason: 'fixture_posix_dir_fd_helper_unavailable',
    });
    expect(
      readdirSync(fixture.memoryRoot).filter(name => name.includes('.fixture-stage-')),
    ).toEqual([]);
    expect(readFileSync(fixture.dbPath)).toEqual(beforeBytes);
    expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toEqual(beforeState);
  });

  it('atomically restores a helper-window destination mismatch without overwriting either inode', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-v5-destination-cas-');
    const replacement = temporaryLedgerPath('collab-ledger-v5-destination-replacement-');
    roots.push(fixture.root, replacement.root);
    for (const target of [fixture, replacement]) {
      const ledger = createSqliteWorkHistoryLedger({ dbPath: target.dbPath });
      await ledger.initialize();
      ledger.close();
    }
    const admittedBytes = readFileSync(fixture.dbPath);
    const replacementBytes = readFileSync(replacement.dbPath);
    const siblingName = 'committed-helper-window-swap.db';
    const siblingPath = join(fixture.memoryRoot, siblingName);
    writeFileSync(siblingPath, replacementBytes, { mode: 0o600 });

    expect(
      await createSqliteExternalChangeRecoveryGraphFixture({
        dbPath: fixture.dbPath,
        fixtureRoot: fixture.root,
        publicationTestSiblingSwapName: siblingName,
      }).initialize(),
    ).toEqual({
      status: 'migration_failed',
      fixtureOnly: true,
      reason: 'fixture_destination_identity_mismatch_restored',
    });
    expect(readFileSync(fixture.dbPath)).toEqual(replacementBytes);
    expect(readFileSync(siblingPath)).toEqual(admittedBytes);
    expect(readFileSync(replacement.dbPath)).toEqual(replacementBytes);
    expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toEqual({
      kind: 'supported_schema_4',
    });
    expect(inspectRuntimeLedgerSchema({ dbPath: siblingPath })).toEqual({
      kind: 'supported_schema_4',
    });
    expect(
      readdirSync(fixture.memoryRoot).filter(name => name.includes('.fixture-stage-')),
    ).toEqual([]);
  }, 30_000);

  it('fixes the exact ten Phase 0R document identities and schema-3 carrier mappings', () => {
    expect(PHASE_0R_MANAGED_DOCUMENT_IDENTITIES).toEqual([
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
    ]);
    expect(PHASE_0R_MANAGED_DOCUMENT_IDENTITIES).toHaveLength(10);
  });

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

  it('commits an inline safe payload atomically and rejects a cross-document revision head', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-managed-document-shape-');
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    await ledger.initialize();
    ledger.close();

    const db = openDatabase(fixture.dbPath);
    db.exec('PRAGMA foreign_keys = ON; BEGIN IMMEDIATE;');
    db.prepare(
      `INSERT INTO runtime_ledger_session
         (session_id, revision, active_slice_ref, recovery_epoch, created_at, updated_at)
       VALUES ('session:document-shape', 0, 'slice:1', 0, ?, ?)`,
    ).run('2026-08-10T00:00:00.000Z', '2026-08-10T00:00:00.000Z');
    db.prepare(
      `INSERT INTO managed_document
         (session_id, document_id, slice_ref, role, media_type, owner_binding_ref,
          output_contract_ref, classification, durability, status, current_revision_id,
          projection_state, created_at, updated_at)
       VALUES ('session:document-shape', 'document:1', 'slice:1', 'test', 'application/json',
               'binding:owner', 'contract:output', 'internal', 'retention_scoped',
               'materialized', 'revision:1', 'stale', ?, ?)`,
    ).run('2026-08-10T00:00:00.000Z', '2026-08-10T00:00:00.000Z');
    db.prepare(
      `INSERT INTO managed_document_revision
         (revision_id, session_id, document_id, ordinal, content_mode, payload_ref,
          content_digest, evidence_refs_json, correlation_id, causation_id, created_at)
       VALUES ('revision:1', 'session:document-shape', 'document:1', 1,
               'inline_value_safe', 'payload:1', ?, '[]', 'correlation:1', 'root', ?)`,
    ).run(sha256('{"safe":true}'), '2026-08-10T00:00:00.000Z');
    db.prepare(
      `INSERT INTO managed_document_payload
         (payload_id, revision_id, safe_byte_digest, safe_bytes, encoding,
          retention_expires_at, expiry_state, created_at)
       VALUES ('payload:1', 'revision:1', ?, ?, 'utf-8', ?, 'retained', ?)`,
    ).run(
      sha256('{"safe":true}'),
      Buffer.from('{"safe":true}'),
      '2026-08-11T00:00:00.000Z',
      '2026-08-10T00:00:00.000Z',
    );
    db.exec('COMMIT;');
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);

    db.exec('BEGIN IMMEDIATE;');
    db.prepare(
      `INSERT INTO managed_document
         (session_id, document_id, slice_ref, role, media_type, owner_binding_ref,
          output_contract_ref, classification, durability, status, current_revision_id,
          projection_state, created_at, updated_at)
       VALUES ('session:document-shape', 'document:2', 'slice:1', 'test', 'application/json',
               'binding:owner', 'contract:output', 'internal', 'canonical',
               'materialized', 'revision:1', 'stale', ?, ?)`,
    ).run('2026-08-10T00:00:00.000Z', '2026-08-10T00:00:00.000Z');
    expect(() => db.exec('COMMIT;')).toThrow();
    db.exec('ROLLBACK;');
    db.close();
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
      count: 2,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM ownership_claim_event`).get()).toEqual({
      count: 1,
    });
    expect(db.prepare(`SELECT COUNT(*) AS count FROM managed_document`).get()).toEqual({
      count: 10,
    });
    expect(
      db.prepare(`SELECT document_id FROM managed_document ORDER BY document_id`).all(),
    ).toEqual(
      PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.map(identity => ({
        document_id: identity.documentId,
      })).sort((left, right) => left.document_id.localeCompare(right.document_id)),
    );
    expect(
      db.prepare(`SELECT document_id, role FROM managed_document ORDER BY document_id`).all(),
    ).toEqual(
      PHASE_0R_MANAGED_DOCUMENT_IDENTITIES.map(identity => ({
        document_id: identity.documentId,
        role: identity.role,
      })).sort((left, right) => left.document_id.localeCompare(right.document_id)),
    );
    for (const identity of PHASE_0R_MANAGED_DOCUMENT_IDENTITIES) {
      const registration = db
        .prepare(`SELECT detail_json FROM trace_event WHERE trace_id = ?`)
        .get(identity.documentId) as { detail_json: string };
      const detail = JSON.parse(registration.detail_json) as {
        recordedContentDigest: string;
        carrierRefs: Array<{ kind: string; ref: string }>;
      };
      expect(detail.carrierRefs.map(carrier => carrier.kind)).toEqual([
        ...identity.schema3CarrierKinds,
      ]);
      expect(
        db
          .prepare(
            `SELECT source_ref, content_digest, evidence_refs_json
               FROM managed_document_revision
              WHERE session_id = 'session-1' AND document_id = ?`,
          )
          .get(identity.documentId),
      ).toEqual({
        source_ref: `schema3:trace_event:${identity.documentId}`,
        content_digest: detail.recordedContentDigest,
        evidence_refs_json: JSON.stringify(
          [
            `schema3:trace_event:${identity.documentId}`,
            ...detail.carrierRefs.map(carrier => `schema3:${carrier.kind}:${carrier.ref}`),
          ].sort(),
        ),
      });
    }
    expect(db.prepare(`SELECT COUNT(*) AS count FROM managed_document_revision`).get()).toEqual({
      count: 10,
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
      count: 5,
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

  it('fingerprints full schema-3 and schema-4 object shapes, not object names alone', async () => {
    const legacy = temporaryLedgerPath('collab-ledger-v3-shape-');
    roots.push(legacy.root);
    mkdirSync(legacy.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(legacy.dbPath);
    const legacyDb = openDatabase(legacy.dbPath);
    legacyDb.exec(`ALTER TABLE work_session ADD COLUMN injected_shape_drift TEXT`);
    legacyDb.close();
    expect(inspectRuntimeLedgerSchema({ dbPath: legacy.dbPath })).toMatchObject({
      kind: 'contradictory_version',
      reason: 'schema_3_shape_fingerprint_mismatch',
    });

    const current = temporaryLedgerPath('collab-ledger-v4-shape-');
    roots.push(current.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: current.dbPath });
    await ledger.initialize();
    ledger.close();
    const currentDb = openDatabase(current.dbPath);
    currentDb.exec(`ALTER TABLE managed_document ADD COLUMN injected_shape_drift TEXT`);
    currentDb.close();
    expect(inspectRuntimeLedgerSchema({ dbPath: current.dbPath })).toMatchObject({
      kind: 'contradictory_version',
      reason: 'schema_4_shape_fingerprint_mismatch',
    });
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

  it('rejects partial Phase 0R logical-document identity coverage without inventing documents', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-partial-documents-');
    roots.push(fixture.root);
    mkdirSync(fixture.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(fixture.dbPath);
    const db = openDatabase(fixture.dbPath);
    db.exec(`DELETE FROM trace_event WHERE trace_id = 'issue42.phase0r.readiness'`);
    db.close();

    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath });
    expect(await ledger.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: 'migration_phase0r_logical_document_cardinality_mismatch',
    });
    expect(inspectRuntimeLedgerSchema({ dbPath: fixture.dbPath })).toMatchObject({
      kind: 'supported_schema_3',
    });
    const preserved = openDatabase(fixture.dbPath);
    expect(
      preserved
        .prepare(
          `SELECT COUNT(*) AS count FROM trace_event WHERE type = 'logical_document_registered'`,
        )
        .get(),
    ).toEqual({ count: 9 });
    expect(
      preserved
        .prepare(`SELECT COUNT(*) AS count FROM sqlite_master WHERE name = 'managed_document'`)
        .get(),
    ).toEqual({ count: 0 });
    preserved.close();
  });

  it('rejects arbitrary self-declared or ambiguously reused Phase 0R carrier identities', async () => {
    const arbitrary = temporaryLedgerPath('collab-ledger-arbitrary-document-id-');
    roots.push(arbitrary.root);
    mkdirSync(arbitrary.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(arbitrary.dbPath);
    const arbitraryDb = openDatabase(arbitrary.dbPath);
    const arbitraryDetail = arbitraryDb
      .prepare(`SELECT detail_json FROM trace_event WHERE trace_id = ?`)
      .get('issue42.phase0r.readiness') as { detail_json: string };
    const arbitraryRegistration = JSON.parse(arbitraryDetail.detail_json) as Record<
      string,
      unknown
    >;
    arbitraryRegistration['documentId'] = 'caller.phase0r.readiness';
    arbitraryDb
      .prepare(`UPDATE trace_event SET trace_id = ?, detail_json = ? WHERE trace_id = ?`)
      .run(
        'caller.phase0r.readiness',
        JSON.stringify(arbitraryRegistration),
        'issue42.phase0r.readiness',
      );
    arbitraryDb.close();
    const arbitraryLedger = createSqliteWorkHistoryLedger({ dbPath: arbitrary.dbPath });
    expect(await arbitraryLedger.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: 'migration_phase0r_logical_document_identity_mismatch',
    });
    expect(inspectRuntimeLedgerSchema({ dbPath: arbitrary.dbPath })).toMatchObject({
      kind: 'supported_schema_3',
    });

    const ambiguous = temporaryLedgerPath('collab-ledger-ambiguous-document-carrier-');
    roots.push(ambiguous.root);
    mkdirSync(ambiguous.memoryRoot, { recursive: true });
    createPopulatedSchema3Fixture(ambiguous.dbPath);
    const ambiguousDb = openDatabase(ambiguous.dbPath);
    const baseline = JSON.parse(
      (
        ambiguousDb
          .prepare(`SELECT detail_json FROM trace_event WHERE trace_id = ?`)
          .get('issue42.phase0r.baseline-preflight') as { detail_json: string }
      ).detail_json,
    ) as { carrierRefs: Array<{ kind: string; ref: string }> };
    const engineeringRow = ambiguousDb
      .prepare(`SELECT detail_json FROM trace_event WHERE trace_id = ?`)
      .get('issue42.phase0r.engineering-routing-contract') as { detail_json: string };
    const engineering = JSON.parse(engineeringRow.detail_json) as {
      carrierRefs: Array<{ kind: string; ref: string }>;
    };
    engineering.carrierRefs.find(carrier => carrier.kind === 'run')!.ref =
      baseline.carrierRefs.find(carrier => carrier.kind === 'run')!.ref;
    ambiguousDb
      .prepare(`UPDATE trace_event SET detail_json = ? WHERE trace_id = ?`)
      .run(JSON.stringify(engineering), 'issue42.phase0r.engineering-routing-contract');
    ambiguousDb.close();
    const ambiguousLedger = createSqliteWorkHistoryLedger({ dbPath: ambiguous.dbPath });
    expect(await ambiguousLedger.initialize()).toMatchObject({
      status: 'migration_failed',
      reason: 'migration_phase0r_logical_document_carrier_reused',
    });
    const preserved = openDatabase(ambiguous.dbPath);
    expect(preserved.prepare(`SELECT COUNT(*) AS count FROM runtime_schema_version`).get()).toEqual(
      { count: 1 },
    );
    expect(
      preserved
        .prepare(`SELECT COUNT(*) AS count FROM sqlite_master WHERE name = 'managed_document'`)
        .get(),
    ).toEqual({ count: 0 });
    preserved.close();
  });

  it('rolls back every pre-commit migration stage and converges after an after-commit interruption', async () => {
    const rollbackPoints = [
      'migration:before_recheck',
      'migration:after_lease',
      'migration:after_recheck',
      'migration:before_schema',
      'migration:after_schema',
      'migration:before_sessions',
      'migration:after_sessions',
      'migration:before_history_facts',
      'migration:after_history_facts',
      'migration:before_events',
      'migration:after_events',
      'migration:before_documents',
      'migration:after_documents',
      'migration:before_verification',
      'migration:after_verification',
      'migration:before_schema_state',
      'migration:after_schema_state',
      'migration:before_receipt',
      'migration:after_receipt',
      'migration:before_version_flip',
      'migration:after_version_flip',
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
  }, 60_000);
});
