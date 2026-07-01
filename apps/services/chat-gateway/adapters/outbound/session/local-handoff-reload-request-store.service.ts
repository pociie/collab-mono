import { Injectable } from '@nestjs/common';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type {
  HandoffReloadRequest,
} from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type {
  HandoffReloadRequestStore,
} from '../../../application/ports/outbound/session/handoff-reload-request-store.js';
import {
  StoredHandoffReloadRequest,
} from '../../../domain/run-quality/index.js';

function reloadRequestDir(workspacePath: string): string {
  return resolve(workspacePath, '.collab.artifact', 'session', 'reload-requests');
}

function safeFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120) || 'reload-request';
}

@Injectable()
export class LocalHandoffReloadRequestStoreService implements HandoffReloadRequestStore {
  async pendingRequests(input: {
    readonly workspacePath?: string;
  }): Promise<readonly HandoffReloadRequest[]> {
    if (!input.workspacePath) return [];
    const dir = reloadRequestDir(input.workspacePath);
    const files = await readdir(dir).catch(() => []);
    const requests: HandoffReloadRequest[] = [];
    for (const file of files.filter(name => name.endsWith('.json') && name !== 'active-index.json')) {
      const parsed = await readFile(resolve(dir, file), 'utf-8')
        .then(text => StoredHandoffReloadRequest.parse(JSON.parse(text)))
        .catch(() => undefined);
      if (parsed) requests.push(parsed);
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
    const dir = reloadRequestDir(input.workspacePath);
    await mkdir(dir, { recursive: true });
    const now = new Date().toISOString();
    await Promise.all(input.requestIds.map(async requestId => {
      const path = resolve(dir, `${safeFilename(requestId)}.json`);
      const existing = await readFile(path, 'utf-8')
        .then(text => JSON.parse(text) as Record<string, unknown>)
        .catch(() => ({ id: requestId }));
      await writeFile(path, JSON.stringify({
        ...existing,
        id: requestId,
        status: 'loaded',
        loadedAt: now,
        loadedByRunId: input.loadedByRunId,
        resultingHandoffPackageId: input.resultingHandoffPackageId,
      }, null, 2), 'utf-8');
    }));
  }
}
