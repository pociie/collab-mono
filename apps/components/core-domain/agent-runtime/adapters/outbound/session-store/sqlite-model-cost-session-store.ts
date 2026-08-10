import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import type {
  AppendModelCostSessionRecordResult,
  ModelCostSessionFactsSnapshot,
  ModelCostSessionRecord,
  ModelCostSessionStore,
  RebuildModelCostSessionProjectionInput,
  RebuildModelCostSessionProjectionResult,
} from '../../../application/ports/outbound/model-cost-session-store.js';
import {
  migrateChatSessionDatabase,
  type ChatSessionMigrationFailpoint,
  type ChatSessionMigrationResult,
} from './chat-session-migrations.js';
import {
  canonicalJson,
  decodeModelCostSessionRecord,
  encodeModelCostSessionRecord,
} from './model-cost-record-codec.js';
import {
  SqliteModelCostProjectionWriter,
  type ModelCostProjectionWriterOptions,
} from './sqlite-model-cost-projection-writer.js';

const require = createRequire(import.meta.url);

type SqliteModule = { DatabaseSync: new (path: string) => DatabaseSyncInstance };
export type ModelCostAppendFailpoint =
  | 'after_insert_before_commit'
  | 'after_commit_before_projection';

export interface CreateSqliteModelCostSessionStoreInput {
  readonly dbPath: string;
  readonly busyTimeoutMs?: number;
  readonly migrationFailpoint?: ChatSessionMigrationFailpoint;
  readonly appendFailpoint?: ModelCostAppendFailpoint;
  readonly projectionOptions?: ModelCostProjectionWriterOptions;
}

/**
 * Concrete fail-closed store. Callers should normally obtain it from the
 * package-private runtime-session composition helper.
 */
export class SqliteModelCostSessionStore implements ModelCostSessionStore {
  readonly migration: ChatSessionMigrationResult;
  private readonly projection: SqliteModelCostProjectionWriter;

  constructor(
    private readonly db: DatabaseSyncInstance,
    private readonly input: CreateSqliteModelCostSessionStoreInput,
  ) {
    this.migration = migrateChatSessionDatabase({
      db,
      dbPath: input.dbPath,
      ...(input.busyTimeoutMs === undefined ? {} : { busyTimeoutMs: input.busyTimeoutMs }),
      ...(input.migrationFailpoint === undefined ? {} : { failpoint: input.migrationFailpoint }),
    });
    this.projection = new SqliteModelCostProjectionWriter(
      dirname(input.dbPath),
      db,
      input.projectionOptions,
    );
    this.projection.rebuild();
  }

  async append(record: ModelCostSessionRecord): Promise<AppendModelCostSessionRecordResult> {
    const encoded = encodeModelCostSessionRecord(record);
    let canonicalOffset: number | undefined;
    let idempotent = false;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const existing = this.db
        .prepare(`SELECT * FROM model_cost_record WHERE record_id = ?`)
        .get(encoded.recordId) as Record<string, unknown> | undefined;
      if (existing) {
        const decoded = decodeModelCostSessionRecord(existing);
        if (canonicalJson(decoded.record) !== canonicalJson(record)) {
          throw new Error(`Conflicting model-cost record id: ${encoded.recordId}`);
        }
        canonicalOffset = decoded.offset;
        idempotent = true;
      } else {
        const result = this.db
          .prepare(
            `INSERT INTO model_cost_record
               (record_id, session_id, slice_ref, run_id, assignment_id, phase_ref,
                kind, scope_kind, scope_ref, correlation_id, causation_id,
                contract_revision, catalog_revision, pricing_revision,
                projection_revision, classification, partial, estimated_cost_microusd,
                actual_cost_microusd, source_high_water_offset, payload_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            encoded.recordId,
            encoded.sessionId,
            encoded.sliceRef,
            encoded.runId,
            encoded.assignmentId,
            encoded.phaseRef,
            encoded.kind,
            encoded.scopeKind,
            encoded.scopeRef,
            encoded.correlationId,
            encoded.causationId,
            encoded.contractRevision,
            encoded.catalogRevision,
            encoded.pricingRevision,
            encoded.projectionRevision,
            encoded.classification,
            encoded.partial,
            encoded.estimatedCostMicrousd,
            encoded.actualCostMicrousd,
            encoded.sourceHighWaterOffset,
            encoded.payloadJson,
            encoded.createdAt,
          );
        canonicalOffset = Number(result.lastInsertRowid);
        this.fail('after_insert_before_commit');
      }
      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Preserve the canonical write failure.
      }
      throw error;
    }

    let projection: AppendModelCostSessionRecordResult['projection'] = 'current';
    try {
      this.fail('after_commit_before_projection');
      this.projection.rebuild(record.sessionId);
    } catch {
      projection = 'pending';
    }
    return {
      recordId: record.recordId,
      canonicalOffset: canonicalOffset ?? 0,
      idempotent,
      projection,
    };
  }

  async read(sessionId: string): Promise<ModelCostSessionFactsSnapshot> {
    return this.projection.readSnapshot(sessionId);
  }

  async rebuildProjections(
    input: RebuildModelCostSessionProjectionInput = {},
  ): Promise<RebuildModelCostSessionProjectionResult> {
    return this.projection.rebuild(input.sessionId);
  }

  close(): void {
    this.db.close();
  }

  private fail(stage: ModelCostAppendFailpoint): void {
    if (this.input.appendFailpoint === stage) throw new Error(`Injected append failure: ${stage}`);
  }
}

export function createSqliteModelCostSessionStore(
  input: CreateSqliteModelCostSessionStoreInput,
): SqliteModelCostSessionStore {
  const sqlite = loadSqlite();
  if (!sqlite) {
    throw new Error('Strict model-cost persistence requires node:sqlite.');
  }
  if (input.dbPath === ':memory:') {
    throw new Error('Strict model-cost persistence requires a durable .collab/memory database.');
  }
  const memoryRoot = dirname(input.dbPath);
  if (basename(memoryRoot) !== 'memory' || basename(dirname(memoryRoot)) !== '.collab') {
    throw new Error('Strict model-cost persistence is confined to a .collab/memory root.');
  }
  mkdirSync(memoryRoot, { recursive: true });
  const db = new sqlite.DatabaseSync(input.dbPath);
  try {
    return new SqliteModelCostSessionStore(db, input);
  } catch (error) {
    db.close();
    throw error;
  }
}

function loadSqlite(): SqliteModule | null {
  try {
    return require('node:sqlite') as SqliteModule;
  } catch {
    return null;
  }
}
