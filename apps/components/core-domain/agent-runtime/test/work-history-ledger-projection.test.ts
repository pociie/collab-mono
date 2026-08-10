import {
  existsSync,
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
import { AtomicRuntimeSessionProjection } from '../adapters/outbound/work-history-ledger/atomic-runtime-session-projection.js';
import { createSqliteWorkHistoryLedger } from '../adapters/outbound/work-history-ledger/sqlite-work-history-ledger.js';
import { sha256, temporaryLedgerPath } from './work-history-ledger-test-helpers.js';

const roots: string[] = [];
const occurredAt = '2026-08-10T02:00:00.000Z';

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function identity(operationId: string, expectedSessionRevision: number) {
  return {
    operationId,
    requestDigest: sha256(`request:${operationId}`),
    sessionId: 'session-1',
    expectedSessionRevision,
    sliceRef: 'slice:1',
    runId: 'run:1',
    assignmentId: 'assignment:1',
    principalRef: 'principal:1',
    authorityRef: 'authority:1',
    correlationId: 'correlation:1',
    causationId: 'root' as const,
  };
}

describe('work history ledger atomic projections', () => {
  it('publishes a verified generation before marking the canonical cursor fresh', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-1',
    });

    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    const rebuilt = await projection.rebuild('session-1');
    expect(rebuilt).toMatchObject({
      state: 'fresh',
      generationId: 'generation-1',
      sessionRevision: 1,
      eventOffset: 0,
      orphanPaths: [],
    });
    expect(await projection.inspectCursor('session-1')).toMatchObject({
      state: 'fresh',
      generationId: 'generation-1',
      manifestDigest: rebuilt.manifestDigest,
    });

    const sessionRoot = join(fixture.memoryRoot, 'sessions', 'session-1');
    const generationRoot = join(sessionRoot, 'generations', 'generation-1');
    const pointer = JSON.parse(
      readFileSync(join(sessionRoot, 'current-generation.json'), 'utf8'),
    ) as { generationId: string; manifestDigest: string };
    expect(pointer).toMatchObject({
      generationId: 'generation-1',
      manifestDigest: rebuilt.manifestDigest,
    });
    expect(existsSync(join(generationRoot, 'manifest.json'))).toBe(true);
    expect(existsSync(join(generationRoot, 'events.jsonl'))).toBe(true);
    expect(existsSync(join(sessionRoot, '.current-generation.tmp'))).toBe(false);
    ledger.close();
  });

  it('detects stale pointers after canonical writes and reports superseded generations as orphans', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    const generationIds = ['generation-1', 'generation-2'];
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => generationIds.shift() ?? 'unexpected-generation',
    });
    await projection.rebuild('session-1');
    await ledger.appendEvent({
      ...identity('operation:event:1', 1),
      event: {
        schemaVersion: 'collab-work-history-event/v1',
        eventId: 'event:1',
        eventType: 'work_progressed',
        sessionRef: 'session-1',
        sliceRef: 'slice:1',
        runRef: 'run:1',
        assignmentRef: 'assignment:1',
        sessionSequence: 1,
        recoveryEpoch: 0,
        correlationId: 'correlation:1',
        causationId: 'root',
        actorRef: 'worker:1',
        authorityRef: 'authority:1',
        classification: 'internal',
        occurredAt,
        evidenceRefs: [],
        payloadDigest: sha256('payload:1'),
      },
    });
    expect(await projection.inspectCursor('session-1')).toMatchObject({
      state: 'stale',
      sessionRevision: 2,
      eventOffset: 1,
    });

    expect(await projection.rebuild('session-1')).toMatchObject({
      state: 'orphan_review_required',
      generationId: 'generation-2',
      orphanPaths: ['generations/generation-1'],
    });
    expect(await projection.inspectCursor('session-1')).toMatchObject({
      state: 'orphan_review_required',
      generationId: 'generation-2',
    });
    ledger.close();
  });

  it('rejects traversal and symlinked projection roots without importing filesystem state', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-1',
    });
    expect(await projection.rebuild('../session-1')).toMatchObject({
      state: 'rebuild_failed',
      reason: 'session_id_is_not_a_safe_path_segment',
    });

    const outside = join(fixture.root, 'outside');
    mkdirSync(outside);
    symlinkSync(outside, join(fixture.memoryRoot, 'sessions'));
    expect(await projection.rebuild('session-1')).toMatchObject({
      state: 'rebuild_failed',
      reason: 'projection_symlink_escape_rejected',
    });
    expect(readFileSync(fixture.dbPath).byteLength).toBeGreaterThan(0);
    expect(existsSync(join(outside, 'session-1'))).toBe(false);
    ledger.close();
  });

  it('fails freshness on pointer, generation, manifest, and projected-file integrity attacks', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-projection-integrity-');
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-1',
    });
    await projection.rebuild('session-1');
    const sessionRoot = join(fixture.memoryRoot, 'sessions', 'session-1');
    const generationRoot = join(sessionRoot, 'generations', 'generation-1');
    const pointerPath = join(sessionRoot, 'current-generation.json');
    const manifestPath = join(generationRoot, 'manifest.json');
    const eventsPath = join(generationRoot, 'events.jsonl');
    const pointerBytes = readFileSync(pointerPath);
    const manifestBytes = readFileSync(manifestPath);
    const eventsBytes = readFileSync(eventsPath);

    const pointer = JSON.parse(pointerBytes.toString('utf8')) as Record<string, unknown>;
    writeFileSync(pointerPath, JSON.stringify({ ...pointer, generationDigest: '0'.repeat(64) }));
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    writeFileSync(pointerPath, pointerBytes);
    writeFileSync(pointerPath, JSON.stringify({ ...pointer, injected: true }));
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    writeFileSync(pointerPath, pointerBytes);
    writeFileSync(pointerPath, Buffer.concat([pointerBytes, Buffer.from('\n')]));
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    writeFileSync(pointerPath, pointerBytes);

    writeFileSync(manifestPath, Buffer.concat([manifestBytes, Buffer.from('tampered')]));
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    writeFileSync(manifestPath, manifestBytes);

    writeFileSync(eventsPath, Buffer.concat([eventsBytes, Buffer.from('tampered')]));
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    writeFileSync(eventsPath, eventsBytes);

    writeFileSync(join(generationRoot, 'unmanifested.json'), '{}');
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    rmSync(join(generationRoot, 'unmanifested.json'));

    const manifestBackup = join(generationRoot, 'manifest.backup.json');
    renameSync(manifestPath, manifestBackup);
    symlinkSync(manifestBackup, manifestPath);
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    rmSync(manifestPath);
    renameSync(manifestBackup, manifestPath);

    const eventsBackup = join(generationRoot, 'events.backup.jsonl');
    renameSync(eventsPath, eventsBackup);
    symlinkSync(eventsBackup, eventsPath);
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    rmSync(eventsPath);
    renameSync(eventsBackup, eventsPath);

    const generationBackup = join(sessionRoot, 'generations', 'generation-1-backup');
    renameSync(generationRoot, generationBackup);
    symlinkSync(generationBackup, generationRoot);
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    rmSync(generationRoot);
    renameSync(generationBackup, generationRoot);

    const pointerBackup = join(sessionRoot, 'current-generation.backup.json');
    renameSync(pointerPath, pointerBackup);
    symlinkSync(pointerBackup, pointerPath);
    expect(await projection.inspectCursor('session-1')).toMatchObject({ state: 'stale' });
    const rejectingPublisher = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-2',
    });
    expect(await rejectingPublisher.rebuild('session-1')).toMatchObject({
      state: 'rebuild_failed',
      reason: 'projection_pointer_is_not_a_regular_file',
    });
    ledger.close();
  });

  it('leaves every interrupted projection publication visibly non-fresh and cleans temporary files', async () => {
    const failpoints = [
      'projection:after_snapshot',
      'projection:after_directories',
      'projection:after_files',
      'projection:after_manifest',
      'projection:after_generation_publish',
      'projection:before_pointer_publish',
      'projection:after_pointer_publish',
      'projection:before_cursor_reconcile',
      'projection:after_cursor_reconcile',
    ] as const;
    for (const pointToFail of failpoints) {
      const fixture = temporaryLedgerPath(
        `collab-ledger-projection-failpoint-${pointToFail.replaceAll(':', '-')}-`,
      );
      roots.push(fixture.root);
      const ledger = createSqliteWorkHistoryLedger({
        dbPath: fixture.dbPath,
        now: () => occurredAt,
      });
      await ledger.initialize();
      await ledger.createOrResumeSession({
        ...identity('operation:create', 0),
        activeSliceRef: 'slice:1',
        occurredAt,
      });
      const projection = new AtomicRuntimeSessionProjection({
        memoryRoot: fixture.memoryRoot,
        ledger,
        generationId: () => 'generation-interrupted',
        failpoint: point => {
          if (point === pointToFail) throw new Error(`injected:${point}`);
        },
      });

      expect(await projection.rebuild('session-1')).toMatchObject({
        state: 'rebuild_failed',
        reason: `injected:${pointToFail}`,
      });
      expect(await projection.inspectCursor('session-1')).not.toMatchObject({ state: 'fresh' });
      const sessionRoot = join(fixture.memoryRoot, 'sessions', 'session-1');
      if (existsSync(sessionRoot)) {
        expect(
          readdirSync(sessionRoot, { recursive: true }).some(path => String(path).includes('.tmp')),
        ).toBe(false);
      }
      ledger.close();
    }
  });
});
