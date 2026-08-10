import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import type {
  AppendModelCostSessionRecordResult,
  ModelCostSessionFactsSnapshot,
  ModelCostSessionRecord,
  ModelCostSessionStore,
  ModelPolicyDecisionRecord,
  RebuildModelCostSessionProjectionInput,
  RebuildModelCostSessionProjectionResult,
  StoredModelCostSessionRecord,
} from '../../../application/ports/outbound/model-cost-session-store.js';
import type {
  Phase6CanonicalDecisionRecord,
  Phase6ReserveModelCostPolicyDecisionInput,
  Phase6ReserveModelCostPolicyDecisionResult,
} from '../../../application/model-execution/phase6-model-cost-routing-coordinator.js';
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

  async readPhase(phaseRef: string) {
    const rows = this.db
      .prepare(`SELECT * FROM model_cost_record WHERE phase_ref = ? ORDER BY record_offset`)
      .all(phaseRef) as Array<Record<string, unknown>>;
    return { phaseRef, records: rows.map(decodeModelCostSessionRecord) };
  }

  async readCanonicalDecision(
    decisionId: string,
  ): Promise<Phase6CanonicalDecisionRecord | undefined> {
    const row = this.db
      .prepare(
        `SELECT decision_id, session_id, assignment_id, kind, authority, outcome,
                evidence_refs_json, created_at
         FROM decision_record WHERE decision_id = ?`,
      )
      .get(decisionId) as Record<string, unknown> | undefined;
    if (!row) return undefined;
    let evidenceRefs: unknown;
    try {
      evidenceRefs = JSON.parse(String(row['evidence_refs_json']));
    } catch {
      return undefined;
    }
    if (!Array.isArray(evidenceRefs) || !evidenceRefs.every(ref => typeof ref === 'string')) {
      return undefined;
    }
    return Object.freeze({
      decisionId: String(row['decision_id']),
      sessionId: String(row['session_id']),
      assignmentId: row['assignment_id'] === null ? null : String(row['assignment_id']),
      kind: String(row['kind']),
      authority: String(row['authority']),
      outcome: String(row['outcome']),
      evidenceRefs: Object.freeze([...evidenceRefs]),
      createdAt: String(row['created_at']),
    });
  }

  async reserve(
    input: Phase6ReserveModelCostPolicyDecisionInput,
  ): Promise<Phase6ReserveModelCostPolicyDecisionResult> {
    const decision = input.decision;
    let result: Phase6ReserveModelCostPolicyDecisionResult | undefined;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const phaseRows = this.db
        .prepare(`SELECT * FROM model_cost_record WHERE phase_ref = ? ORDER BY record_offset`)
        .all(decision.phaseRef) as Array<Record<string, unknown>>;
      const phaseRecords = phaseRows.map(decodeModelCostSessionRecord);
      const existing = phaseRecords.find(entry => entry.record.recordId === decision.recordId);
      if (existing) {
        if (canonicalJson(existing.record) !== canonicalJson(decision)) {
          throw new Error(`Conflicting model-cost record id: ${decision.recordId}`);
        }
        result = {
          status: 'reserved',
          recordId: decision.recordId,
          canonicalOffset: existing.offset,
          idempotent: true,
          settled: reservationSettled(phaseRecords, decision.recordId),
          projection: 'current',
        };
      } else {
        const assignment = canonicalCostState(
          phaseRecords,
          candidate => candidate.assignmentId === decision.assignmentId,
        );
        const phase = canonicalCostState(phaseRecords, () => true);
        if (assignment.actual === null || phase.actual === null) {
          result = { status: 'rejected', reason: 'UNKNOWN_ACTUAL_COST' };
        } else if (
          assignment.actual + assignment.outstanding + (decision.estimatedCostMicrousd ?? 0) >
          input.maxActualAssignmentCostMicrousd
        ) {
          result = { status: 'rejected', reason: 'ASSIGNMENT_CAP_EXCEEDED' };
        } else if (
          phase.actual + phase.outstanding + (decision.estimatedCostMicrousd ?? 0) >
          input.maxActualPhaseCostMicrousd
        ) {
          result = { status: 'rejected', reason: 'PHASE_CAP_EXCEEDED' };
        } else {
          const encoded = encodeModelCostSessionRecord(decision);
          const inserted = this.insertEncoded(encoded);
          result = {
            status: 'reserved',
            recordId: decision.recordId,
            canonicalOffset: inserted,
            idempotent: false,
            settled: false,
            projection: 'current',
          };
        }
      }
      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Preserve the canonical reservation failure.
      }
      throw error;
    }

    if (!result || result.status === 'rejected') return result!;
    let projection: 'current' | 'pending' = 'current';
    try {
      this.projection.rebuild(decision.sessionId);
    } catch {
      projection = 'pending';
    }
    return { ...result, projection };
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

  private insertEncoded(encoded: ReturnType<typeof encodeModelCostSessionRecord>): number {
    const inserted = this.db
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
    return Number(inserted.lastInsertRowid);
  }
}

function reservationSettled(
  records: readonly StoredModelCostSessionRecord[],
  reservationRecordId: string,
): boolean {
  return records.some(
    entry =>
      entry.record.kind === 'model_usage_observation' &&
      entry.record.causationId === reservationRecordId,
  );
}

function canonicalCostState(
  records: readonly StoredModelCostSessionRecord[],
  includes: (record: ModelPolicyDecisionRecord) => boolean,
): { readonly actual: number | null; readonly outstanding: number } {
  const usages = records.filter(
    (
      entry,
    ): entry is StoredModelCostSessionRecord & {
      readonly record: Extract<
        StoredModelCostSessionRecord['record'],
        { kind: 'model_usage_observation' }
      >;
    } => entry.record.kind === 'model_usage_observation',
  );
  const relevantUsage = usages.filter(entry => {
    const reservation = entry.record.causationId
      ? records.find(candidate => candidate.record.recordId === entry.record.causationId)?.record
      : undefined;
    return reservation?.kind === 'model_policy_decision' && includes(reservation);
  });
  const actual = relevantUsage.some(entry => entry.record.actualCostMicrousd === undefined)
    ? null
    : relevantUsage.reduce((sum, entry) => sum + (entry.record.actualCostMicrousd ?? 0), 0);
  const settled = new Set(relevantUsage.map(entry => entry.record.causationId));
  const outstanding = records.reduce((sum, entry) => {
    if (
      entry.record.kind !== 'model_policy_decision' ||
      !includes(entry.record) ||
      settled.has(entry.record.recordId)
    ) {
      return sum;
    }
    return sum + (entry.record.estimatedCostMicrousd ?? 0);
  }, 0);
  return { actual, outstanding };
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
