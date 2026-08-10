import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type {
  ModelCostEnvelopeRecord,
  ModelCostOutcomeRecord,
  ModelCostSessionRecord,
  ModelCostSummaryRecord,
  ModelPolicyDecisionRecord,
  ModelUsageObservationRecord,
  ModelWorkloadFactsRecord,
} from '../application/ports/outbound/model-cost-session-store.js';
import {
  CHAT_SESSION_SCHEMA_V4_DDL,
  migrateChatSessionDatabase,
} from '../adapters/outbound/session-store/chat-session-migrations.js';
import { CHAT_SESSION_SCHEMA } from '../adapters/outbound/session-store/chat-session-schema.js';
import { createSqliteModelCostSessionStore } from '../adapters/outbound/session-store/sqlite-model-cost-session-store.js';
import { createSqliteSessionStore } from '../adapters/outbound/session-store/sqlite-session-store.js';
import { createRuntimeModelCostSessionPersistence } from '../composition/runtime-session-adapters.js';

const require = createRequire(import.meta.url);
const sqlite = require('node:sqlite') as {
  DatabaseSync: new (path: string) => DatabaseSyncInstance;
};
const tempRoots: string[] = [];

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('strict model-cost schema migration', () => {
  it('migrates a populated pre-v3 database in order and preserves legacy rows', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE runtime_schema_version (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      INSERT INTO runtime_schema_version VALUES (2, CURRENT_TIMESTAMP);
      CREATE TABLE session (
        session_id TEXT PRIMARY KEY, team_id TEXT, project_id TEXT, workspace_path TEXT,
        created_at INTEGER NOT NULL, last_active_at INTEGER NOT NULL
      );
      INSERT INTO session VALUES ('legacy-session', NULL, NULL, '/workspace', 1, 2);
    `);

    const result = migrateChatSessionDatabase({ db, dbPath });

    expect(result).toMatchObject({ initialVersion: 2, currentVersion: 4, journalMode: 'wal' });
    expect(result.backupPath && existsSync(result.backupPath)).toBe(true);
    expect(db.prepare('SELECT session_id FROM session').get()).toMatchObject({
      session_id: 'legacy-session',
    });
    expect(db.prepare('SELECT version FROM runtime_schema_version ORDER BY version').all()).toEqual(
      [{ version: 2 }, { version: 3 }, { version: 4 }],
    );
    expect(tableExists(db, 'model_cost_record')).toBe(true);
    db.close();
  });

  it('migrates v3 once, is rerunnable, and configures WAL plus a busy timeout', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    db.prepare(
      `INSERT INTO session
         (session_id, team_id, project_id, workspace_path, created_at, last_active_at)
       VALUES ('v3-session', NULL, NULL, '/workspace', 1, 1)`,
    ).run();

    const first = migrateChatSessionDatabase({ db, dbPath, busyTimeoutMs: 2_345 });
    const second = migrateChatSessionDatabase({ db, dbPath, busyTimeoutMs: 2_345 });

    expect(first.initialVersion).toBe(3);
    expect(first.backupPath && existsSync(first.backupPath)).toBe(true);
    expect(second).toMatchObject({ initialVersion: 4, currentVersion: 4 });
    expect(second.backupPath).toBeUndefined();
    expect(db.prepare('PRAGMA busy_timeout').get()).toMatchObject({ timeout: 2_345 });
    expect(db.prepare('PRAGMA journal_mode').get()).toMatchObject({ journal_mode: 'wal' });
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM runtime_schema_version WHERE version = 4').get(),
    ).toMatchObject({ count: 1 });
    db.close();
  });

  it('rolls back an injected v4 migration failure before publishing the marker', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);

    expect(() => migrateChatSessionDatabase({ db, dbPath, failpoint: 'after_v4_ddl' })).toThrow(
      'Injected migration failure',
    );
    expect(tableExists(db, 'model_cost_record')).toBe(false);
    expect(
      db.prepare('SELECT MAX(version) AS version FROM runtime_schema_version').get(),
    ).toMatchObject({ version: 3 });
    db.close();
  });

  it('rejects v3 same-column constraint drift before publishing the v4 marker', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    db.exec(
      CHAT_SESSION_SCHEMA_V4_DDL.replace(
        'partial                  INTEGER CHECK (partial IN (0, 1)),',
        'partial                  INTEGER,',
      ),
    );

    expect(() => migrateChatSessionDatabase({ db, dbPath })).toThrow(
      'definition or constraints do not match the strict contract',
    );
    expect(db.prepare('SELECT version FROM runtime_schema_version ORDER BY version').all()).toEqual(
      [{ version: 3 }],
    );
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM runtime_schema_version WHERE version = 4').get(),
    ).toMatchObject({ count: 0 });
    db.close();
  });

  it('rejects a higher schema version without mutating it', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE runtime_schema_version (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      INSERT INTO runtime_schema_version VALUES (5, CURRENT_TIMESTAMP);
    `);
    expect(() => migrateChatSessionDatabase({ db, dbPath })).toThrow(
      'Unsupported session schema version 5',
    );
    expect(tableExists(db, 'model_cost_record')).toBe(false);
    db.close();
  });

  it('rejects a same-version table whose columns or constraints drifted', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    db.exec(`
      INSERT INTO runtime_schema_version VALUES (4, CURRENT_TIMESTAMP);
      CREATE TABLE model_cost_record (record_offset INTEGER PRIMARY KEY);
    `);
    expect(() => migrateChatSessionDatabase({ db, dbPath })).toThrow(
      'columns do not match the strict contract',
    );
    expect(
      (
        db.prepare(`PRAGMA table_info('model_cost_record')`).all() as Array<Record<string, unknown>>
      ).map(row => row['name']),
    ).toEqual(['record_offset']);
    db.close();
  });

  it('rejects already-versioned v4 no-op append-only triggers', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    migrateChatSessionDatabase({ db, dbPath });
    db.exec(`
      DROP TRIGGER model_cost_record_no_update;
      DROP TRIGGER model_cost_record_no_delete;
      CREATE TRIGGER model_cost_record_no_update
      BEFORE UPDATE ON model_cost_record
      BEGIN
        SELECT 1;
      END;
      CREATE TRIGGER model_cost_record_no_delete
      BEFORE DELETE ON model_cost_record
      BEGIN
        SELECT 1;
      END;
    `);

    expect(() => migrateChatSessionDatabase({ db, dbPath })).toThrow(
      'trigger model_cost_record_no_update does not enforce append-only writes',
    );
    db.close();
  });

  it('rejects already-versioned v4 indexes with wrong key columns', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    migrateChatSessionDatabase({ db, dbPath });
    db.exec(`
      DROP INDEX idx_model_cost_session_offset;
      CREATE INDEX idx_model_cost_session_offset
        ON model_cost_record(record_offset, session_id);
    `);

    expect(() => migrateChatSessionDatabase({ db, dbPath })).toThrow(
      'index idx_model_cost_session_offset columns do not match the strict contract',
    );
    db.close();
  });

  it('keeps canonical rows append-only at the database boundary', () => {
    const { dbPath } = paths();
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(CHAT_SESSION_SCHEMA);
    migrateChatSessionDatabase({ db, dbPath });
    db.prepare(
      `INSERT INTO model_cost_record
         (record_id, session_id, slice_ref, run_id, assignment_id, phase_ref, kind,
          scope_kind, scope_ref, correlation_id, contract_revision, projection_revision,
          payload_json, created_at)
       VALUES ('r', 's', 'slice', 'run', 'assignment', 'phase', 'model_workload_facts',
               'assignment', 'assignment', 'correlation', 'v1', 1, '{}', '2026-08-10T00:00:00Z')`,
    ).run();
    expect(() => db.prepare(`UPDATE model_cost_record SET scope_ref = 'changed'`).run()).toThrow(
      'append-only',
    );
    expect(() => db.prepare('DELETE FROM model_cost_record').run()).toThrow('append-only');
    db.close();
  });
});

describe('strict model-cost canonical store and projections', () => {
  it('stores every canonical kind and treats an identical record idempotently', async () => {
    const { dbPath } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    const records: readonly ModelCostSessionRecord[] = [
      workloadRecord(),
      envelopeRecord(),
      decisionRecord(),
      usageRecord({ recordId: 'usage-1', actualCostMicrousd: 240, classification: 'exact' }),
      outcomeRecord(),
      summaryRecord(),
    ];
    for (const record of records) expect((await store.append(record)).projection).toBe('current');

    const duplicate = await store.append(records[0]!);
    expect(duplicate).toMatchObject({ canonicalOffset: 1, idempotent: true });
    await expect(store.append({ ...records[0]!, sliceRef: 'different-slice' })).rejects.toThrow(
      'Conflicting model-cost record id',
    );

    const snapshot = await store.read('session-1');
    expect(snapshot.records.map(record => record.record.kind)).toEqual([
      'model_workload_facts',
      'model_cost_envelope',
      'model_policy_decision',
      'model_usage_observation',
      'model_cost_outcome',
      'model_cost_summary',
    ]);
    expect(snapshot.sourceHighWaterOffset).toBe(6);
    store.close();
  });

  it('aggregates failed and accepted paid attempts at assignment, phase, and session scope', async () => {
    const { dbPath } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    await store.append(
      usageRecord({
        recordId: 'attempt-failed',
        actualCostMicrousd: 400,
        classification: 'exact',
        outputContractPassed: false,
        validationPassed: false,
      }),
    );
    await store.append(
      usageRecord({
        recordId: 'attempt-accepted',
        actualCostMicrousd: 600,
        classification: 'estimated',
        outputContractPassed: true,
        validationPassed: true,
      }),
    );
    const snapshot = await store.read('session-1');

    expect(snapshot.summaries).toHaveLength(3);
    for (const summary of snapshot.summaries) {
      expect(summary).toMatchObject({
        paidAttemptCount: 2,
        acceptedTaskCount: 1,
        totalPaidCostMicrousd: 1_000,
        costPerAcceptedTaskMicrousd: 1_000,
        classification: 'estimated',
        conservative: true,
        authorityEffect: 'none',
      });
    }
    store.close();
  });

  it('enforces one assignment cap across sessions for actual costs and outstanding reservations', async () => {
    const { dbPath } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    const first = decisionRecord({
      recordId: 'reservation-request-1',
      sessionId: 'request-1',
      runId: 'run-request-1',
      assignmentId: 'assignment-shared',
      phaseRef: 'phase-6',
      scopeRef: 'assignment-shared',
      correlationId: 'correlation-request-1',
      estimatedCostMicrousd: 20_000,
    });
    await expect(
      store.reserve({
        decision: first,
        maxActualAssignmentCostMicrousd: 40_000,
        maxActualPhaseCostMicrousd: 5_000_000,
      }),
    ).resolves.toMatchObject({ status: 'reserved' });
    await store.append(
      usageRecord({
        recordId: 'usage-request-1',
        sessionId: 'request-1',
        runId: 'run-request-1',
        assignmentId: 'assignment-shared',
        phaseRef: 'phase-6',
        scopeRef: 'assignment-shared',
        correlationId: 'correlation-request-1',
        causationId: first.recordId,
        actualCostMicrousd: 30_000,
      }),
    );

    const restarted = createSqliteModelCostSessionStore({ dbPath });
    const second = decisionRecord({
      recordId: 'reservation-request-2',
      sessionId: 'request-2',
      runId: 'run-request-2',
      assignmentId: 'assignment-shared',
      phaseRef: 'phase-6',
      scopeRef: 'assignment-shared',
      correlationId: 'correlation-request-2',
      estimatedCostMicrousd: 20_000,
    });
    await expect(
      restarted.reserve({
        decision: second,
        maxActualAssignmentCostMicrousd: 40_000,
        maxActualPhaseCostMicrousd: 5_000_000,
      }),
    ).resolves.toEqual({ status: 'rejected', reason: 'ASSIGNMENT_CAP_EXCEEDED' });

    const differentAssignment = decisionRecord({
      ...second,
      recordId: 'reservation-different-assignment',
      assignmentId: 'assignment-other',
      scopeRef: 'assignment-other',
    });
    await expect(
      restarted.reserve({
        decision: differentAssignment,
        maxActualAssignmentCostMicrousd: 40_000,
        maxActualPhaseCostMicrousd: 5_000_000,
      }),
    ).resolves.toMatchObject({ status: 'reserved' });
    restarted.close();
    store.close();

    const outstandingPaths = paths();
    const outstanding = createSqliteModelCostSessionStore({ dbPath: outstandingPaths.dbPath });
    const reserve = (recordId: string, sessionId: string) =>
      outstanding.reserve({
        decision: decisionRecord({
          recordId,
          sessionId,
          runId: `run-${sessionId}`,
          assignmentId: 'assignment-concurrent',
          phaseRef: 'phase-6',
          scopeRef: 'assignment-concurrent',
          correlationId: `correlation-${sessionId}`,
          estimatedCostMicrousd: 20_000,
        }),
        maxActualAssignmentCostMicrousd: 40_000,
        maxActualPhaseCostMicrousd: 5_000_000,
      });
    await expect(reserve('reservation-a', 'request-a')).resolves.toMatchObject({
      status: 'reserved',
    });
    await expect(reserve('reservation-b', 'request-b')).resolves.toMatchObject({
      status: 'reserved',
    });
    await expect(reserve('reservation-c', 'request-c')).resolves.toEqual({
      status: 'rejected',
      reason: 'ASSIGNMENT_CAP_EXCEEDED',
    });
    outstanding.close();
  });

  it('preserves unknown cost as null rather than fabricating zero', async () => {
    const { dbPath } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    await store.append(
      usageRecord({ recordId: 'known', actualCostMicrousd: 100, classification: 'inferred' }),
    );
    await store.append(
      usageRecord({
        recordId: 'unknown',
        classification: 'unknown',
        actualCostMicrousd: undefined,
      }),
    );
    const snapshot = await store.read('session-1');
    expect(snapshot.summaries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeKind: 'session',
          paidAttemptCount: 2,
          totalPaidCostMicrousd: null,
          costPerAcceptedTaskMicrousd: null,
          classification: 'unknown',
        }),
      ]),
    );
    store.close();
  });

  it('rolls back a mid-transaction append and never projects the failed record', async () => {
    const { dbPath, memoryRoot } = paths();
    const store = createSqliteModelCostSessionStore({
      dbPath,
      appendFailpoint: 'after_insert_before_commit',
    });
    await expect(store.append(workloadRecord())).rejects.toThrow('Injected append failure');
    expect((await store.read('session-1')).records).toEqual([]);
    expect(
      existsSync(join(memoryRoot, 'model-cost', 'sessions', 'session-1', 'current.json')),
    ).toBe(false);
    store.close();
  });

  it('reports committed projection failure as pending and repairs deletion or corruption', async () => {
    const { dbPath, memoryRoot } = paths();
    let failProjection = false;
    const store = createSqliteModelCostSessionStore({
      dbPath,
      projectionOptions: {
        beforeWrite() {
          if (failProjection) throw new Error('projection unavailable');
        },
      },
    });
    failProjection = true;
    const result = await store.append(workloadRecord());
    expect(result.projection).toBe('pending');
    expect((await store.read('session-1')).records).toHaveLength(1);

    const projectionPath = join(memoryRoot, 'model-cost', 'sessions', 'session-1', 'current.json');
    failProjection = false;
    await store.rebuildProjections({ sessionId: 'session-1' });
    const first = readFileSync(projectionPath, 'utf8');
    writeFileSync(projectionPath, '{corrupt', 'utf8');
    await store.rebuildProjections({ sessionId: 'session-1' });
    expect(readFileSync(projectionPath, 'utf8')).toBe(first);
    rmSync(projectionPath);
    await store.rebuildProjections({ sessionId: 'session-1' });
    expect(readFileSync(projectionPath, 'utf8')).toBe(first);
    store.close();
  });

  it('allocates unique monotonic offsets across two connections', async () => {
    const { dbPath } = paths();
    const first = createSqliteModelCostSessionStore({ dbPath });
    const second = createSqliteModelCostSessionStore({ dbPath });
    const [left, right] = await Promise.all([
      first.append(workloadRecord({ recordId: 'connection-a' })),
      second.append(workloadRecord({ recordId: 'connection-b', correlationId: 'correlation-b' })),
    ]);
    expect([left.canonicalOffset, right.canonicalOffset].sort((a, b) => a - b)).toEqual([1, 2]);
    expect((await first.read('session-1')).records.map(record => record.offset)).toEqual([1, 2]);
    first.close();
    second.close();
  });

  it('rejects non-value-safe material and writes only under .collab/memory', async () => {
    const { dbPath, root, memoryRoot } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    const unsafe = {
      ...workloadRecord(),
      facts: { ...workloadRecord().facts, prompt: 'raw secret prompt' },
    } as unknown as ModelCostSessionRecord;
    await expect(store.append(unsafe)).rejects.toThrow('Unsafe or unsupported');
    await store.append(workloadRecord());
    const serialized = readFileSync(
      join(memoryRoot, 'model-cost', 'sessions', 'session-1', 'current.json'),
      'utf8',
    );
    expect(serialized).not.toContain('raw secret prompt');
    expect(serialized).not.toMatch(/apiKey|privateReasoning|authorityToken/);
    expect(existsSync(join(root, 'model-cost'))).toBe(false);
    store.close();
  });

  it('rejects malformed or non-finite numeric facts before opening a transaction', async () => {
    const { dbPath } = paths();
    const store = createSqliteModelCostSessionStore({ dbPath });
    const negative = {
      ...workloadRecord(),
      facts: { ...workloadRecord().facts, expectedInputTokens: -1 },
    } as ModelWorkloadFactsRecord;
    const nonFinite = {
      ...workloadRecord({ recordId: 'not-finite' }),
      facts: { ...workloadRecord().facts, expectedOutputTokens: Number.NaN },
    } as ModelWorkloadFactsRecord;
    await expect(store.append(negative)).rejects.toThrow('expectedInputTokens');
    await expect(store.append(nonFinite)).rejects.toThrow('finite');
    expect((await store.read('session-1')).records).toEqual([]);
    store.close();
  });
});

describe('private composition and legacy fallback', () => {
  it('is default-off and keeps the legacy recall API operational after v4 migration', async () => {
    const { dbPath } = paths();
    expect(createRuntimeModelCostSessionPersistence()).toBeUndefined();
    const recall = createSqliteSessionStore({ dbPath });
    await recall.ensureSession({ sessionId: 'legacy', createdAt: 1 });
    await recall.appendRun({
      sessionId: 'legacy',
      runId: 'legacy-run',
      kind: 'orchestrator',
      status: 'completed',
      outputSummary: 'legacy output',
      createdAt: 1,
    });

    const strict = createRuntimeModelCostSessionPersistence({ enabled: true, dbPath });
    expect(strict).toBeDefined();
    await strict!.append(workloadRecord({ sessionId: 'legacy', runId: 'legacy-run' }));
    expect(await recall.getRunRecall('legacy-run')).toMatchObject({
      runId: 'legacy-run',
      outputSummary: 'legacy output',
    });
    const db = new sqlite.DatabaseSync(dbPath);
    expect(
      db.prepare('SELECT MAX(version) AS version FROM runtime_schema_version').get(),
    ).toMatchObject({ version: 4 });
    db.close();
  });

  it('fails closed outside .collab/memory and leaves the legacy factory policy unchanged', () => {
    const root = mkdtempSync(join(tmpdir(), 'collab-model-cost-outside-'));
    tempRoots.push(root);
    expect(() => createSqliteModelCostSessionStore({ dbPath: join(root, 'session.db') })).toThrow(
      '.collab/memory',
    );
    expect(() => createSqliteModelCostSessionStore({ dbPath: ':memory:' })).toThrow('durable');
  });
});

function paths(): { root: string; memoryRoot: string; dbPath: string } {
  const root = mkdtempSync(join(tmpdir(), 'collab-model-cost-'));
  tempRoots.push(root);
  const memoryRoot = join(root, '.collab', 'memory');
  mkdirSync(memoryRoot, { recursive: true });
  const dbPath = join(memoryRoot, 'session.db');
  return { root, memoryRoot, dbPath };
}

function identity(
  overrides: Partial<ModelWorkloadFactsRecord> = {},
): Omit<ModelWorkloadFactsRecord, 'kind' | 'facts'> {
  return {
    recordId: 'workload-1',
    sessionId: 'session-1',
    sliceRef: 'phase-3',
    runId: 'run-1',
    assignmentId: 'assignment-1',
    phaseRef: 'phase-3',
    scopeKind: 'assignment',
    scopeRef: 'assignment-1',
    correlationId: 'correlation-1',
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'openai-gpt-5-6/v1',
    pricingRevision: 'openai-pricing/2026-08-07',
    projectionRevision: 2,
    createdAt: '2026-08-10T00:00:00.000Z',
    ...overrides,
  };
}

function workloadRecord(
  overrides: Partial<ModelWorkloadFactsRecord> = {},
): ModelWorkloadFactsRecord {
  return {
    ...identity(overrides),
    kind: 'model_workload_facts',
    facts: {
      workloadRef: 'workload:1',
      taskClass: 'schema-change',
      riskClass: 'high',
      uncertaintyClass: 'medium',
      reversibility: 'bounded',
      expectedInputTokens: 2_000,
      expectedCachedInputTokens: 500,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 1_000,
      contextClass: 'short',
      validationStrength: 'deterministic',
      evidenceRefs: ['plan:phase-3'],
    },
    ...overrides,
  };
}

function envelopeRecord(): ModelCostEnvelopeRecord {
  return {
    ...identity({ recordId: 'envelope-1' }),
    kind: 'model_cost_envelope',
    facts: {
      envelopeRef: 'envelope:1',
      currency: 'USD',
      maxEstimatedCallCostMicrousd: 10_000,
      maxActualAssignmentCostMicrousd: 20_000,
      maxActualPhaseCostMicrousd: 100_000,
      warningThresholdMillionths: 800_000,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      budgetOwnerRef: 'owner:budget',
      roleBoundsRef: 'role:implementer',
      overrideState: 'none',
    },
  };
}

function decisionRecord(
  overrides: Partial<ModelPolicyDecisionRecord> = {},
): ModelPolicyDecisionRecord {
  return {
    ...identity({ recordId: overrides.recordId ?? 'decision-1' }),
    kind: 'model_policy_decision',
    classification: 'estimated',
    partial: true,
    estimatedCostMicrousd: 300,
    facts: {
      decisionRef: 'decision:1',
      workloadRef: 'workload:1',
      envelopeRef: 'envelope:1',
      selectedCandidateRef: 'candidate:terra',
      selectedProviderId: 'openai',
      selectedModelId: 'gpt-5.6-terra',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'medium',
      selectedServiceClass: 'standard',
      selectedEndpoint: 'responses',
      rejectedCandidateRefs: ['candidate:luna'],
      reasonCodes: ['QUALITY_BOUND'],
      authorityEffect: 'none',
    },
    ...overrides,
  };
}

type UsageRecordOverrides = Partial<
  Omit<ModelUsageObservationRecord, 'facts' | 'actualCostMicrousd'>
> & {
  readonly actualCostMicrousd?: number | undefined;
  readonly outputContractPassed?: boolean;
  readonly validationPassed?: boolean;
  readonly facts?: Partial<ModelUsageObservationRecord['facts']>;
};

function usageRecord(overrides: UsageRecordOverrides = {}): ModelUsageObservationRecord {
  const { facts, outputContractPassed, validationPassed, actualCostMicrousd, ...recordOverrides } =
    overrides;
  const classification = overrides.classification ?? 'exact';
  return {
    ...identity({ recordId: overrides.recordId ?? 'usage-default' }),
    kind: 'model_usage_observation',
    classification,
    partial: classification !== 'exact',
    ...(classification === 'unknown' ? {} : { actualCostMicrousd: actualCostMicrousd ?? 100 }),
    facts: {
      attemptRef: overrides.recordId ?? 'attempt:default',
      requestedModelId: 'gpt-5.6-terra',
      returnedModelId: 'gpt-5.6-terra',
      serviceClass: 'standard',
      inputTokens: 2_000,
      cachedInputTokens: 500,
      outputTokens: 1_000,
      reasoningTokens: 300,
      latencyMs: 2_000,
      outputContractPassed: outputContractPassed ?? true,
      validationPassed: validationPassed ?? true,
      unknownFields: classification === 'unknown' ? ['actualCostMicrousd'] : [],
      ...facts,
    },
    ...recordOverrides,
  };
}

function outcomeRecord(): ModelCostOutcomeRecord {
  return {
    ...identity({ recordId: 'outcome-1' }),
    kind: 'model_cost_outcome',
    classification: 'exact',
    partial: false,
    actualCostMicrousd: 240,
    facts: {
      attemptRef: 'attempt:1',
      action: 'accept',
      outputContractPassed: true,
      validationPassed: true,
      escalationCount: 0,
      evidenceRefs: ['validation:1'],
      authorityEffect: 'none',
    },
  };
}

function summaryRecord(): ModelCostSummaryRecord {
  return {
    ...identity({ recordId: 'summary-1' }),
    kind: 'model_cost_summary',
    classification: 'exact',
    partial: false,
    actualCostMicrousd: 240,
    sourceHighWaterOffset: 5,
    facts: {
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      costPerAcceptedTaskMicrousd: 240,
      conservative: false,
      authorityEffect: 'none',
    },
  };
}

function tableExists(db: DatabaseSyncInstance, table: string): boolean {
  return Boolean(
    db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`).get(table),
  );
}
