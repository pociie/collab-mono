import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type {
  ChatSessionRecallStore,
  SessionPersistence,
  SessionPersistenceResolver,
} from '../../../application/ports/outbound/session/session-persistence.js';

export interface LocalSessionPersistenceStoreFactory {
  create(input: { readonly dbPath: string }): ChatSessionRecallStore;
}

@Injectable()
export class LocalSessionPersistenceResolverService implements SessionPersistenceResolver {
  private readonly storesByRoot = new Map<string, ChatSessionRecallStore>();
  private readonly defaultSessionIdsByRoot = new Map<string, string>();

  constructor(private readonly storeFactory: LocalSessionPersistenceStoreFactory) {}

  resolve(input: {
    readonly workspacePath: string | undefined;
    readonly teamId?: string;
    readonly projectId?: string;
    readonly workSessionId?: string;
  }): SessionPersistence | undefined {
    if (!input.workspacePath?.trim()) return undefined;
    const root = resolve(input.workspacePath);
    return {
      store: this.storeFor(root),
      sessionId: input.workSessionId?.trim() || this.defaultSessionIdFor(root),
      teamId: input.teamId,
      projectId: input.projectId,
      workspacePath: root,
    };
  }

  private storeFor(workspaceRoot: string): ChatSessionRecallStore {
    const existing = this.storesByRoot.get(workspaceRoot);
    if (existing) return existing;
    const created = this.storeFactory.create({
      dbPath: resolve(workspaceRoot, '.collab', 'memory', 'session.db'),
    });
    this.storesByRoot.set(workspaceRoot, created);
    return created;
  }

  private defaultSessionIdFor(workspaceRoot: string): string {
    const existing = this.defaultSessionIdsByRoot.get(workspaceRoot);
    if (existing) return existing;
    const created = this.resumableSessionId(workspaceRoot) ?? `session-${randomUUID()}`;
    this.defaultSessionIdsByRoot.set(workspaceRoot, created);
    return created;
  }

  private resumableSessionId(workspaceRoot: string): string | undefined {
    try {
      const index = JSON.parse(
        readFileSync(resolve(workspaceRoot, '.collab', 'memory', 'index.json'), 'utf8'),
      ) as {
        readonly sessions?: ReadonlyArray<{
          readonly sessionId?: unknown;
          readonly state?: unknown;
        }>;
      };
      const resumable = index.sessions?.find(
        session =>
          typeof session.sessionId === 'string' &&
          session.sessionId.length > 0 &&
          session.state !== 'completed' &&
          session.state !== 'superseded' &&
          session.state !== 'archived',
      );
      return typeof resumable?.sessionId === 'string' ? resumable.sessionId : undefined;
    } catch {
      return undefined;
    }
  }
}
