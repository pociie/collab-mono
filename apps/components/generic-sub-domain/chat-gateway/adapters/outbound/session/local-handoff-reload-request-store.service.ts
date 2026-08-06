import { Injectable } from '@nestjs/common';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { HandoffReloadRequest } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { HandoffReloadRequestStore } from '../../../application/ports/outbound/session/handoff-reload-request-store.js';
import { StoredHandoffReloadRequest } from '../../../domain/run-quality/index.js';
import { sessionProjectionSegment } from './session-artifact-filename.js';

function sessionsRoot(workspacePath: string): string {
  return resolve(workspacePath, '.collab', 'memory', 'sessions');
}

function reloadRequestDir(workspacePath: string, sessionId: string): string {
  return resolve(
    sessionsRoot(workspacePath),
    sessionProjectionSegment(sessionId),
    'decisions',
    'reload-requests',
  );
}

function safeFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120) || 'reload-request';
}

@Injectable()
export class LocalHandoffReloadRequestStoreService implements HandoffReloadRequestStore {
  private readonly requestSessionIds = new Map<string, string>();

  async pendingRequests(input: {
    readonly workspacePath?: string;
    readonly sessionId?: string;
  }): Promise<readonly HandoffReloadRequest[]> {
    if (!input.workspacePath || !input.sessionId) return [];
    const dir = reloadRequestDir(input.workspacePath, input.sessionId);
    const files = await readdir(dir).catch(() => []);
    const requests: HandoffReloadRequest[] = [];
    for (const file of files.filter(name => name.endsWith('.json'))) {
      const parsed = await readFile(resolve(dir, file), 'utf-8')
        .then(text => StoredHandoffReloadRequest.parse(JSON.parse(text)))
        .catch(() => undefined);
      if (parsed) {
        this.requestSessionIds.set(parsed.id, input.sessionId);
        requests.push(parsed);
      }
    }
    return requests;
  }

  async markLoaded(input: {
    readonly workspacePath?: string;
    readonly requestIds: readonly string[];
    readonly loadedByRunId: string;
    readonly resultingHandoffPackageId?: string;
  }): Promise<void> {
    if (!input.workspacePath || input.requestIds.length === 0) return;
    const now = new Date().toISOString();
    await Promise.all(
      input.requestIds.map(async requestId => {
        const sessionId = this.requestSessionIds.get(requestId);
        if (!sessionId) return;
        const path = resolve(
          reloadRequestDir(input.workspacePath!, sessionId),
          `${safeFilename(requestId)}.json`,
        );
        const existing = await readFile(path, 'utf-8')
          .then(text => JSON.parse(text) as Record<string, unknown>)
          .catch(() => undefined);
        if (!existing) return;
        await writeFile(
          path,
          JSON.stringify(
            {
              ...existing,
              id: requestId,
              status: 'loaded',
              loadedAt: now,
              loadedByRunId: input.loadedByRunId,
              resultingHandoffPackageId: input.resultingHandoffPackageId,
            },
            null,
            2,
          ),
          'utf-8',
        );
        this.requestSessionIds.delete(requestId);
      }),
    );
  }
}
