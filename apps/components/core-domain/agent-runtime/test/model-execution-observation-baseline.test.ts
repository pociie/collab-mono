import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createQualityObserver,
  registerPendingRun,
} from '../adapters/outbound/framework/openai-agents/quality-observer.js';
import { CHAT_SESSION_SCHEMA } from '../adapters/outbound/session-store/chat-session-schema.js';
import { createSqliteSessionStore } from '../adapters/outbound/session-store/sqlite-session-store.js';
import { OPENAI_LEGACY_USAGE_BASELINE } from './fixtures/model-cost-routing/usage-baseline.js';

const require = createRequire(import.meta.url);
const tempRoots: string[] = [];

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('model execution observation compatibility baseline', () => {
  it('sums only OpenAI input and output tokens into the legacy total', async () => {
    const observations: Parameters<typeof createQualityObserver>[0] extends (
      observation: infer T,
    ) => void
      ? T[]
      : never = [];
    const observer = createQualityObserver(observation => observations.push(observation));
    const traceId = 'phase-0-openai-usage-baseline';
    registerPendingRun(traceId, 'workflow-phase-0');

    await observer.onTraceStart({ traceId } as Parameters<typeof observer.onTraceStart>[0]);
    for (const generation of OPENAI_LEGACY_USAGE_BASELINE.generationSpans) {
      await observer.onSpanEnd({
        traceId,
        spanData: {
          type: 'generation',
          usage: generation.usage,
        },
      } as Parameters<typeof observer.onSpanEnd>[0]);
    }
    await observer.onSpanEnd({
      traceId,
      startedAt: '2026-08-10T00:00:00.000Z',
      endedAt: '2026-08-10T00:00:01.500Z',
      spanData: { type: 'agent' },
    } as Parameters<typeof observer.onSpanEnd>[0]);
    await observer.onTraceEnd({ traceId } as Parameters<typeof observer.onTraceEnd>[0]);

    expect(observations).toHaveLength(1);
    expect(observations[0]?.spans.totalTokens).toBe(
      OPENAI_LEGACY_USAGE_BASELINE.observed.totalInputAndOutputTokens.value,
    );
    expect(observations[0]?.spans.durationMs).toBe(
      OPENAI_LEGACY_USAGE_BASELINE.observed.executionTimeMs.value,
    );
    expect(observations[0]?.outcome).toBe(
      OPENAI_LEGACY_USAGE_BASELINE.observed.executionOutcome.value,
    );
  });

  it('classifies unavailable detailed usage without inventing zero values', () => {
    expect(OPENAI_LEGACY_USAGE_BASELINE.detailedUsage).toEqual({
      uncachedInputTokens: { availability: 'unavailable' },
      cachedInputTokens: { availability: 'unavailable' },
      cacheWriteTokens: { availability: 'unavailable' },
      outputTokens: { availability: 'unavailable' },
      reasoningTokens: { availability: 'unavailable' },
      toolOrContainerCost: { availability: 'unavailable' },
      returnedModelId: { availability: 'unavailable' },
      serviceTier: { availability: 'unavailable' },
      retryCount: { availability: 'unavailable' },
      validationOutcome: { availability: 'unavailable' },
    });
    expect(JSON.stringify(OPENAI_LEGACY_USAGE_BASELINE.detailedUsage)).not.toContain('value');
  });

  it('keeps the SQLite manifest provider/model schema and persisted row compatible', async () => {
    expect(CHAT_SESSION_SCHEMA).toContain('CREATE TABLE IF NOT EXISTS manifest_snapshot');

    const root = mkdtempSync(join(tmpdir(), 'collab-model-routing-baseline-'));
    tempRoots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const store = createSqliteSessionStore({ dbPath });

    await store.appendManifest({
      sessionId: 'session-phase-0',
      manifestSnapshotId: 'manifest-phase-0',
      runId: 'run-phase-0',
      provider: 'openai',
      model: 'gpt-5.5',
      createdAt: Date.parse('2026-08-10T00:00:00.000Z'),
    });

    const sqlite = require('node:sqlite') as {
      DatabaseSync: new (path: string) => DatabaseSyncInstance;
    };
    const db = new sqlite.DatabaseSync(dbPath);
    const columns = db.prepare('PRAGMA table_info(manifest_snapshot)').all() as Array<{
      name: string;
    }>;
    const manifest = db
      .prepare(
        `SELECT manifest_snapshot_id, session_id, run_id, provider, model, created_at
         FROM manifest_snapshot WHERE manifest_snapshot_id = ?`,
      )
      .get('manifest-phase-0');

    expect(columns.map(column => column.name)).toEqual([
      'manifest_snapshot_id',
      'session_id',
      'run_id',
      'provider',
      'model',
      'loaded_context_json',
      'handoff_json',
      'budget_report_json',
      'created_at',
    ]);
    expect(manifest).toEqual({
      manifest_snapshot_id: 'manifest-phase-0',
      session_id: 'session-phase-0',
      run_id: 'run-phase-0',
      provider: 'openai',
      model: 'gpt-5.5',
      created_at: Date.parse('2026-08-10T00:00:00.000Z'),
    });
    db.close();
  });
});
