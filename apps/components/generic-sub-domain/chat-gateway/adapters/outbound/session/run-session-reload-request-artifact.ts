import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { RunTraceEvent } from '../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../application/ports/outbound/session/session-persistence.js';
import { sessionArtifactFilename, sessionProjectionSegment } from './session-artifact-filename.js';

export class RunSessionReloadRequestArtifact {
  static async write(persist: SessionPersistence, trace: RunTraceEvent): Promise<void> {
    if (
      !persist.workspacePath ||
      (trace.type !== 'handoff_reload_requested' && trace.type !== 'handoff_reload_loaded')
    )
      return;
    const detail =
      trace.detail && typeof trace.detail === 'object'
        ? (trace.detail as Record<string, unknown>)
        : {};
    if (trace.type === 'handoff_reload_loaded') {
      const requestIds = Array.isArray(detail.requestIds)
        ? detail.requestIds.filter((item): item is string => typeof item === 'string')
        : [];
      const dir = resolve(
        persist.workspacePath,
        '.collab',
        'memory',
        'sessions',
        sessionProjectionSegment(persist.sessionId),
        'decisions',
        'reload-requests',
      );
      await mkdir(dir, { recursive: true });
      await Promise.all(
        requestIds.map(async requestId => {
          const path = resolve(dir, `${sessionArtifactFilename(requestId)}.json`);
          const existing = await readFile(path, 'utf-8')
            .then(text => JSON.parse(text) as Record<string, unknown>)
            .catch(() => ({ id: requestId }));
          await writeFile(
            path,
            JSON.stringify(
              {
                ...existing,
                id: requestId,
                status: 'loaded',
                loadedAt: trace.ts,
                loadedByRunId: trace.runId,
                resultingHandoffPackageId:
                  typeof detail.resultingHandoffPackageId === 'string'
                    ? detail.resultingHandoffPackageId
                    : undefined,
                loadedTraceId: trace.id,
              },
              null,
              2,
            ),
            'utf-8',
          );
        }),
      );
      return;
    }
    const requestId = typeof detail.requestId === 'string' ? detail.requestId : trace.id;
    const dir = resolve(
      persist.workspacePath,
      '.collab',
      'memory',
      'sessions',
      sessionProjectionSegment(persist.sessionId),
      'decisions',
      'reload-requests',
    );
    await mkdir(dir, { recursive: true });
    await writeFile(
      resolve(dir, `${sessionArtifactFilename(requestId)}.json`),
      JSON.stringify(
        {
          id: requestId,
          runId: trace.runId,
          traceId: trace.id,
          summary: trace.summary,
          status: trace.status,
          createdAt: trace.ts,
          detail,
        },
        null,
        2,
      ),
      'utf-8',
    );
  }
}
