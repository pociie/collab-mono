import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync as DatabaseSyncInstance } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { RuntimeWorkSessionCompatibility } from '../../../domain/runtime-session/runtime-work-session.js';
import { createSqliteSessionStore } from './sqlite-session-store.js';

const require = createRequire(import.meta.url);
const tempRoots: string[] = [];

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('createSqliteSessionStore execution session records', () => {
  it('persists composition, bindings, assignments, and ordered session events', async () => {
    const root = mkdtempSync(join(tmpdir(), 'collab-runtime-session-'));
    tempRoots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const store = createSqliteSessionStore({ dbPath });
    const createdAt = '2026-08-06T00:00:00.000Z';

    await store.ensureSession({
      sessionId: 'session-1',
      workspacePath: root,
      createdAt: Date.parse(createdAt),
    });
    const composition = RuntimeWorkSessionCompatibility.composition('session-1', createdAt);
    const execution = RuntimeWorkSessionCompatibility.subAgentBinding({
      sessionId: 'session-1',
      runId: 'run-worker',
      parentRunId: 'run-root',
      agentId: 'researcher',
      objective: 'Collect evidence.',
      createdAt,
    });
    await store.appendComposition(composition);
    await store.appendAgentBinding(execution.binding);
    await store.appendRun({
      sessionId: 'session-1',
      runId: 'run-worker',
      kind: 'sub_agent',
      status: 'running',
      agentLabel: 'researcher',
      createdAt: Date.parse(createdAt),
    });
    await store.appendAssignment(execution.assignment);
    await store.appendSessionEvent({
      eventId: 'event-1',
      sessionId: 'session-1',
      runId: 'run-worker',
      assignmentId: execution.assignment.assignmentId,
      type: 'assignment_attached',
      status: 'running',
      createdAt,
    });

    const sqlite = require('node:sqlite') as {
      DatabaseSync: new (path: string) => DatabaseSyncInstance;
    };
    const db = new sqlite.DatabaseSync(dbPath);
    expect(
      db.prepare('SELECT composition_ref FROM work_session WHERE session_id = ?').get('session-1'),
    ).toMatchObject({ composition_ref: composition.compositionId });
    expect(
      db
        .prepare('SELECT authority_mode FROM agent_binding WHERE binding_id = ?')
        .get(execution.binding.bindingId),
    ).toMatchObject({ authority_mode: 'advisory' });
    expect(
      db
        .prepare('SELECT parent_assignment_id FROM assignment WHERE assignment_id = ?')
        .get(execution.assignment.assignmentId),
    ).toMatchObject({
      parent_assignment_id: 'assignment:run-root',
    });
    expect(
      db.prepare('SELECT event_offset FROM session_event WHERE event_id = ?').get('event-1'),
    ).toMatchObject({ event_offset: 1 });
    db.close();

    const memoryRoot = join(root, '.collab', 'memory');
    expect(JSON.parse(readFileSync(join(memoryRoot, 'schema-version.json'), 'utf8'))).toMatchObject(
      {
        schemaVersion: 3,
        canonicalStore: 'session.db',
      },
    );
    expect(JSON.parse(readFileSync(join(memoryRoot, 'index.json'), 'utf8'))).toMatchObject({
      sessions: [expect.objectContaining({ sessionId: 'session-1' })],
    });
    expect(
      JSON.parse(readFileSync(join(memoryRoot, 'sessions', 'session-1', 'current.json'), 'utf8')),
    ).toMatchObject({
      session: { sessionId: 'session-1', state: 'initializing' },
      lastEventOffset: 1,
    });
    expect(
      existsSync(join(memoryRoot, 'sessions', 'session-1', 'runs', 'run-worker', 'current.json')),
    ).toBe(true);
    expect(
      existsSync(
        join(
          memoryRoot,
          'sessions',
          'session-1',
          'workers',
          'assignment%3Arun-worker',
          'current.json',
        ),
      ),
    ).toBe(true);
    for (const directory of ['handoffs', 'decisions', 'metrics']) {
      expect(existsSync(join(memoryRoot, 'sessions', 'session-1', directory))).toBe(true);
    }
  });

  it('keeps multiple work-session projections isolated under one memory root', async () => {
    const root = mkdtempSync(join(tmpdir(), 'collab-runtime-memory-multiple-'));
    tempRoots.push(root);
    const dbPath = join(root, '.collab', 'memory', 'session.db');
    const store = createSqliteSessionStore({ dbPath });
    await store.ensureSession({
      sessionId: 'session-a',
      workspacePath: root,
      createdAt: Date.parse('2026-08-05T00:00:00.000Z'),
    });
    await store.ensureSession({
      sessionId: 'session-b',
      workspacePath: root,
      createdAt: Date.parse('2026-08-06T00:00:00.000Z'),
    });

    const memoryRoot = join(root, '.collab', 'memory');
    expect(existsSync(join(memoryRoot, 'sessions', 'session-a', 'current.json'))).toBe(true);
    expect(existsSync(join(memoryRoot, 'sessions', 'session-b', 'current.json'))).toBe(true);
    const index = JSON.parse(readFileSync(join(memoryRoot, 'index.json'), 'utf8')) as {
      sessions: Array<{ sessionId: string }>;
    };
    expect(index.sessions.map(session => session.sessionId).sort()).toEqual([
      'session-a',
      'session-b',
    ]);
  });
});
