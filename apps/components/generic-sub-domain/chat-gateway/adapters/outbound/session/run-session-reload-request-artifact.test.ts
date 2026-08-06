import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import type { RunTraceEvent } from '../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../application/ports/outbound/session/session-persistence.js';
import { RunSessionReloadRequestArtifact } from './run-session-reload-request-artifact.js';

let workspacePath: string | undefined;

const trace = (overrides: Partial<RunTraceEvent>): RunTraceEvent => ({
  id: 'trace-1',
  runId: 'run-1',
  runKind: 'sub_agent',
  ts: 100,
  type: 'handoff_reload_requested',
  status: 'running',
  summary: 'Reload requested',
  ...overrides,
});

const persistence = (workspacePath: string): SessionPersistence => ({
  workspacePath,
  sessionId: 'session-1',
  store: {} as never,
});

describe('RunSessionReloadRequestArtifact', () => {
  afterEach(async () => {
    if (workspacePath) await rm(workspacePath, { recursive: true, force: true });
    workspacePath = undefined;
  });

  it('writes reload request traces as session artifacts', async () => {
    workspacePath = await mkdtemp(join(tmpdir(), 'collab-reload-request-'));

    await RunSessionReloadRequestArtifact.write(
      persistence(workspacePath),
      trace({
        detail: { requestId: 'reload/needs context', missingEvidence: ['plan'] },
      }),
    );

    const saved = JSON.parse(
      await readFile(
        join(
          workspacePath,
          '.collab/memory/sessions/session-1/decisions/reload-requests/reload-needs-context.json',
        ),
        'utf-8',
      ),
    ) as Record<string, unknown>;
    expect(saved).toMatchObject({
      id: 'reload/needs context',
      runId: 'run-1',
      traceId: 'trace-1',
      status: 'running',
      createdAt: 100,
      detail: { missingEvidence: ['plan'] },
    });
  });

  it('marks existing reload request artifacts as loaded', async () => {
    workspacePath = await mkdtemp(join(tmpdir(), 'collab-reload-loaded-'));
    await RunSessionReloadRequestArtifact.write(
      persistence(workspacePath),
      trace({
        detail: { requestId: 'reload-1' },
      }),
    );

    await RunSessionReloadRequestArtifact.write(
      persistence(workspacePath),
      trace({
        id: 'trace-loaded',
        type: 'handoff_reload_loaded',
        status: 'success',
        detail: {
          requestIds: ['reload-1'],
          resultingHandoffPackageId: 'handoff-1',
        },
      }),
    );

    const saved = JSON.parse(
      await readFile(
        join(
          workspacePath,
          '.collab/memory/sessions/session-1/decisions/reload-requests/reload-1.json',
        ),
        'utf-8',
      ),
    ) as Record<string, unknown>;
    expect(saved).toMatchObject({
      id: 'reload-1',
      status: 'loaded',
      loadedAt: 100,
      loadedByRunId: 'run-1',
      resultingHandoffPackageId: 'handoff-1',
      loadedTraceId: 'trace-loaded',
    });
  });
});
