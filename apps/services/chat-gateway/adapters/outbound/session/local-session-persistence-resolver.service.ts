import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import type {
  ChatSessionRecallStore,
  SessionPersistence,
  SessionPersistenceResolver,
} from '../../../application/ports/outbound/session/session-persistence.js';

function sessionIdForWorkspaceRoot(root: string): string {
  return `ws:${createHash('sha1').update(root).digest('hex')}`;
}

export interface LocalSessionPersistenceStoreFactory {
  create(input: { readonly dbPath: string }): ChatSessionRecallStore;
}

@Injectable()
export class LocalSessionPersistenceResolverService implements SessionPersistenceResolver {
  private readonly storesByRoot = new Map<string, ChatSessionRecallStore>();

  constructor(
    private readonly storeFactory: LocalSessionPersistenceStoreFactory,
  ) {}

  resolve(input: {
    readonly workspacePath: string | undefined;
    readonly teamId?: string;
    readonly projectId?: string;
  }): SessionPersistence | undefined {
    if (!input.workspacePath?.trim()) return undefined;
    const root = resolve(input.workspacePath);
    return {
      store: this.storeFor(root),
      sessionId: sessionIdForWorkspaceRoot(root),
      teamId: input.teamId,
      projectId: input.projectId,
      workspacePath: root,
    };
  }

  private storeFor(workspaceRoot: string): ChatSessionRecallStore {
    const existing = this.storesByRoot.get(workspaceRoot);
    if (existing) return existing;
    const created = this.storeFactory.create({
      dbPath: resolve(workspaceRoot, '.collab.artifact', 'session', 'session.db'),
    });
    this.storesByRoot.set(workspaceRoot, created);
    return created;
  }
}
