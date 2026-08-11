import { createHash } from 'node:crypto';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { CostValueClassification } from '../../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  ModelCostScopeSummary,
  ModelCostSessionFactsSnapshot,
  ModelCostSummaryScope,
  StoredModelCostSessionRecord,
} from '../../../application/ports/outbound/model-cost-session-store.js';
import { canonicalJson, decodeModelCostSessionRecord } from './model-cost-record-codec.js';

export const MODEL_COST_PROJECTION_VERSION = 2;

export interface ModelCostProjectionWriterOptions {
  readonly beforeWrite?: (path: string) => void;
}

/** Replaceable projections rebuilt only from canonical model_cost_record rows. */
export class SqliteModelCostProjectionWriter {
  private readonly projectionRoot: string;

  constructor(
    memoryRoot: string,
    private readonly db: DatabaseSync,
    private readonly options: ModelCostProjectionWriterOptions = {},
  ) {
    this.projectionRoot = resolve(memoryRoot, 'model-cost');
  }

  rebuild(sessionId?: string): { sessionIds: readonly string[]; sourceHighWaterOffset: number } {
    const sessionIds = sessionId ? [sessionId] : this.sessionIds();
    let sourceHighWaterOffset = 0;
    for (const id of sessionIds) {
      const snapshot = this.readSnapshot(id);
      sourceHighWaterOffset = Math.max(sourceHighWaterOffset, snapshot.sourceHighWaterOffset);
      this.writeSnapshot(snapshot);
    }
    this.writeIndex();
    return { sessionIds, sourceHighWaterOffset };
  }

  readSnapshot(sessionId: string): ModelCostSessionFactsSnapshot {
    const rows = this.db
      .prepare(`SELECT * FROM model_cost_record WHERE session_id = ? ORDER BY record_offset`)
      .all(sessionId) as Array<Record<string, unknown>>;
    const records = rows.map(decodeModelCostSessionRecord);
    const sourceHighWaterOffset = records.at(-1)?.offset ?? 0;
    return {
      sessionId,
      sourceHighWaterOffset,
      records,
      summaries: summariesFor(sessionId, records, sourceHighWaterOffset),
    };
  }

  private sessionIds(): string[] {
    return (
      this.db
        .prepare(`SELECT DISTINCT session_id FROM model_cost_record ORDER BY session_id`)
        .all() as Array<Record<string, unknown>>
    ).map(row => String(row['session_id']));
  }

  private writeSnapshot(snapshot: ModelCostSessionFactsSnapshot): void {
    const projection = {
      kind: 'collab-memory-model-cost-session-projection',
      version: MODEL_COST_PROJECTION_VERSION,
      canonicalStore: 'session.db',
      ...snapshot,
      authorityEffect: 'none' as const,
    };
    atomicJson(
      resolve(this.projectionRoot, 'sessions', segment(snapshot.sessionId), 'current.json'),
      withDigest(projection),
      this.options,
    );
  }

  private writeIndex(): void {
    const rows = this.db
      .prepare(
        `SELECT session_id, MAX(record_offset) AS source_high_water_offset,
                COUNT(*) AS record_count
         FROM model_cost_record GROUP BY session_id ORDER BY session_id`,
      )
      .all() as Array<Record<string, unknown>>;
    const index = {
      kind: 'collab-memory-model-cost-index',
      version: MODEL_COST_PROJECTION_VERSION,
      canonicalStore: 'session.db',
      sessions: rows.map(row => ({
        sessionId: String(row['session_id']),
        sourceHighWaterOffset: Number(row['source_high_water_offset']),
        recordCount: Number(row['record_count']),
        projectionRef: `model-cost/sessions/${segment(String(row['session_id']))}/current.json`,
      })),
    };
    atomicJson(resolve(this.projectionRoot, 'index.json'), withDigest(index), this.options);
  }
}

function summariesFor(
  sessionId: string,
  records: readonly StoredModelCostSessionRecord[],
  sourceHighWaterOffset: number,
): readonly ModelCostScopeSummary[] {
  const buckets = new Map<
    string,
    {
      scopeKind: ModelCostSummaryScope;
      scopeRef: string;
      paidAttemptCount: number;
      acceptedTaskCount: number;
      knownCost: number;
      classification: CostValueClassification;
      hasUnknown: boolean;
    }
  >();
  for (const stored of records) {
    if (stored.record.kind !== 'model_usage_observation') continue;
    const usage = stored.record;
    for (const [scopeKind, scopeRef] of [
      ['assignment', usage.assignmentId],
      ['phase', usage.phaseRef],
      ['session', sessionId],
    ] as const) {
      const key = `${scopeKind}\u0000${scopeRef}`;
      const bucket = buckets.get(key) ?? {
        scopeKind,
        scopeRef,
        paidAttemptCount: 0,
        acceptedTaskCount: 0,
        knownCost: 0,
        classification: 'exact' as const,
        hasUnknown: false,
      };
      bucket.paidAttemptCount += 1;
      if (usage.facts.outputContractPassed && usage.facts.validationPassed) {
        bucket.acceptedTaskCount += 1;
      }
      if (usage.actualCostMicrousd === undefined) {
        bucket.hasUnknown = true;
      } else {
        bucket.knownCost += usage.actualCostMicrousd;
      }
      bucket.classification = combineClassification(bucket.classification, usage.classification);
      buckets.set(key, bucket);
    }
  }
  return [...buckets.values()]
    .sort((left, right) =>
      `${left.scopeKind}:${left.scopeRef}`.localeCompare(`${right.scopeKind}:${right.scopeRef}`),
    )
    .map(bucket => {
      const totalPaidCostMicrousd = bucket.hasUnknown ? null : bucket.knownCost;
      return {
        scopeKind: bucket.scopeKind,
        scopeRef: bucket.scopeRef,
        paidAttemptCount: bucket.paidAttemptCount,
        acceptedTaskCount: bucket.acceptedTaskCount,
        totalPaidCostMicrousd,
        costPerAcceptedTaskMicrousd:
          totalPaidCostMicrousd === null || bucket.acceptedTaskCount === 0
            ? null
            : Math.ceil(totalPaidCostMicrousd / bucket.acceptedTaskCount),
        classification: bucket.hasUnknown ? 'unknown' : bucket.classification,
        sourceHighWaterOffset,
        conservative: bucket.hasUnknown || bucket.classification !== 'exact',
        authorityEffect: 'none',
      };
    });
}

function combineClassification(
  left: CostValueClassification,
  right: CostValueClassification,
): CostValueClassification {
  const rank: Record<CostValueClassification, number> = {
    exact: 0,
    estimated: 1,
    inferred: 2,
    unknown: 3,
  };
  return rank[left] >= rank[right] ? left : right;
}

function withDigest<T extends object>(value: T): T & { readonly sourceDigest: string } {
  return {
    ...value,
    sourceDigest: createHash('sha256').update(canonicalJson(value)).digest('hex'),
  };
}

function atomicJson(path: string, value: unknown, options: ModelCostProjectionWriterOptions): void {
  options.beforeWrite?.(path);
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  renameSync(temporary, path);
}

function segment(value: string): string {
  return encodeURIComponent(value.trim() || 'unknown').replace(/\./g, '%2E');
}
