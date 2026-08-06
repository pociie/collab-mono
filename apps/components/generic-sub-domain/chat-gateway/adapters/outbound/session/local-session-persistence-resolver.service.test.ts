import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { ChatSessionRecallStore } from '../../../application/ports/outbound/session/session-persistence.js';
import { LocalSessionPersistenceResolverService } from './local-session-persistence-resolver.service.js';

describe('LocalSessionPersistenceResolverService', () => {
  it('uses the canonical session root and accepts multiple explicit work sessions', () => {
    const store = {} as ChatSessionRecallStore;
    const create = vi.fn(() => store);
    const resolver = new LocalSessionPersistenceResolverService({ create });

    const first = resolver.resolve({
      workspacePath: '/workspace/project',
      workSessionId: 'work-session-a',
    });
    const second = resolver.resolve({
      workspacePath: '/workspace/project',
      workSessionId: 'work-session-b',
    });

    expect(first?.sessionId).toBe('work-session-a');
    expect(second?.sessionId).toBe('work-session-b');
    expect(first?.store).toBe(second?.store);
    expect(create).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledWith({
      dbPath: '/workspace/project/.collab/memory/session.db',
    });
  });

  it('resumes the latest non-terminal projected session when no id is selected', () => {
    const root = mkdtempSync(join(tmpdir(), 'collab-session-resolver-'));
    const memoryRoot = join(root, '.collab', 'memory');
    mkdirSync(memoryRoot, { recursive: true });
    writeFileSync(
      join(memoryRoot, 'index.json'),
      JSON.stringify({
        sessions: [
          { sessionId: 'session-complete', state: 'completed' },
          { sessionId: 'session-active', state: 'active' },
        ],
      }),
    );
    try {
      const resolver = new LocalSessionPersistenceResolverService({
        create: () => ({}) as ChatSessionRecallStore,
      });

      expect(resolver.resolve({ workspacePath: root })?.sessionId).toBe('session-active');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
