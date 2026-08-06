import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LocalHandoffReloadRequestStoreService } from './local-handoff-reload-request-store.service.js';

function requestPath(root: string, sessionId: string): string {
  return join(
    root,
    '.collab',
    'memory',
    'sessions',
    sessionId,
    'decisions',
    'reload-requests',
    'reload-1.json',
  );
}

describe('LocalHandoffReloadRequestStoreService', () => {
  it('marks a request only in the session from which it was loaded', async () => {
    const root = mkdtempSync(join(tmpdir(), 'collab-reload-store-'));
    const sessionA = requestPath(root, 'session-a');
    const sessionB = requestPath(root, 'session-b');
    const request = {
      id: 'reload-1',
      runId: 'run-1',
      status: 'open',
      createdAt: '2026-08-06T00:00:00.000Z',
    };
    for (const path of [sessionA, sessionB]) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(request));
    }

    try {
      const store = new LocalHandoffReloadRequestStoreService();
      await store.pendingRequests({ workspacePath: root, sessionId: 'session-a' });
      await store.markLoaded({
        workspacePath: root,
        requestIds: ['reload-1'],
        loadedByRunId: 'run-loader',
      });

      expect(JSON.parse(readFileSync(sessionA, 'utf8'))).toMatchObject({
        status: 'loaded',
        loadedByRunId: 'run-loader',
      });
      expect(JSON.parse(readFileSync(sessionB, 'utf8'))).toMatchObject({ status: 'open' });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
