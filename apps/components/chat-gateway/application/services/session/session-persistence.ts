import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import type { SessionRecallPort } from '@collab/feature-agent-runtime';
import { createSqliteSessionStore } from '@collab/feature-agent-runtime/session-store';

export type SessionPersistence = {
  store: SessionRecallPort;
  sessionId: string;
  teamId?: string;
  projectId?: string;
  workspacePath?: string;
};

const sessionStoresByRoot = new Map<string, SessionRecallPort>();

// runId -> persistence. Trace/manifest events need the same store/session that
// created the run, even when multiple sockets share the gateway process.
export const runPersistence = new Map<string, SessionPersistence>();

export function getSessionStore(workspaceRoot: string): SessionRecallPort {
  let store = sessionStoresByRoot.get(workspaceRoot);
  if (!store) {
    store = createSqliteSessionStore({
      dbPath: resolve(workspaceRoot, '.collab.artifact', 'session', 'session.db'),
    });
    sessionStoresByRoot.set(workspaceRoot, store);
  }
  return store;
}

export function sessionPersistenceFor(input: {
  workspacePath: string | undefined;
  teamId?: string;
  projectId?: string;
}): SessionPersistence | undefined {
  if (!input.workspacePath?.trim()) return undefined;
  const root = resolve(input.workspacePath);
  return {
    store: getSessionStore(root),
    sessionId: `ws:${createHash('sha1').update(root).digest('hex')}`,
    teamId: input.teamId,
    projectId: input.projectId,
    workspacePath: root,
  };
}
