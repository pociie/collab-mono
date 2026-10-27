import { describe, expect, it, vi } from 'vitest';
import { WorkspaceAuthorizationScopeUnavailableError } from '../../../application/ports/outbound/workspace-authorization-scope-reader.js';
import { WorkspaceStorageSession } from '../storage/workspace-storage-session.js';
import { WorkspaceAuthorizationScopeProjection } from './workspace-authorization-scope.reader.js';
import { WorkspaceProjectionReader } from './workspace-projection.reader.js';

describe('Workspace authorization projections', () => {
  it('resolves document, mission, and goal ownership from stored server state', async () => {
    const session = storageSession([document('team-1', 'project-1', 'document-1')]);
    const scopes = new WorkspaceAuthorizationScopeProjection(
      session as never,
      {
        isReady: () => true,
        get: () => ({ doc: { team: 'team-1', projectId: 'project-1' } }),
      } as never,
    );

    await expect(scopes.resolve({ kind: 'document', documentId: 'document-1' })).resolves.toEqual({
      teamId: 'team-1',
      projectId: 'project-1',
    });
    await expect(
      scopes.resolve({ kind: 'mission', missionId: 'mission-document-1' }),
    ).resolves.toEqual({ teamId: 'team-1', projectId: 'project-1' });
    await expect(scopes.resolve({ kind: 'goal', goalId: 'goal-document-1' })).resolves.toEqual({
      teamId: 'team-1',
      projectId: 'project-1',
    });
    await expect(
      scopes.resolve({ kind: 'mission', missionId: 'missing' }),
    ).resolves.toBeUndefined();
  });

  it('keeps a Team revision stable when only another Team changes', () => {
    const session = storageSession([
      document('team-1', 'project-1', 'document-1'),
      document('team-2', 'project-2', 'document-2'),
    ]);
    const projection = new WorkspaceProjectionReader(session as never);
    const before = projection.findScopedRevision('team-1', ['project-1']).revision;

    session.snapshot.documents[1]!.doc.title = 'Changed other Team';
    const afterOtherTeam = projection.findScopedRevision('team-1', ['project-1']).revision;
    session.snapshot.documents[0]!.doc.title = 'Changed authorized Team';
    const afterOwnTeam = projection.findScopedRevision('team-1', ['project-1']).revision;

    expect(afterOtherTeam).toBe(before);
    expect(afterOwnTeam).not.toBe(before);
  });

  it('resolves extracted Mission Pool entries through the same authorization scope', async () => {
    const session = storageSession([document('team-1', 'project-1', 'document-1')]);
    const extractedMission = {
      id: 'mission-extracted-1',
      title: 'Extracted mission',
      teamId: 'team-1',
      projectId: 'project-1',
      status: 'pending',
      source: 'doc',
      fromDocId: 'document-1',
      goals: [{ id: 'goal-extracted-1' }],
    };
    const scopes = new WorkspaceAuthorizationScopeProjection(
      session as never,
      { isReady: () => false } as never,
      { getExtractedMissions: () => [extractedMission] } as never,
    );

    await expect(
      scopes.resolve({ kind: 'mission', missionId: 'mission-extracted-1' }),
    ).resolves.toEqual({ teamId: 'team-1', projectId: 'project-1' });
    await expect(scopes.resolve({ kind: 'goal', goalId: 'goal-extracted-1' })).resolves.toEqual({
      teamId: 'team-1',
      projectId: 'project-1',
    });
    await expect(
      scopes.goalBelongsToMission('goal-extracted-1', 'mission-extracted-1'),
    ).resolves.toBe(true);
    await expect(
      scopes.missionBelongsToDocument('mission-extracted-1', 'document-1'),
    ).resolves.toBe(true);
  });

  it('fails authoritative scope closed through outage and replaces the projection on recovery', async () => {
    const providerCanary =
      'provider https://internal.example/notion/db-123 request req-secret token tok_secret /private/vault';
    const loadSnapshot = vi
      .fn()
      .mockResolvedValueOnce(snapshot([document('team-1', 'project-1', 'document-1')], 'before'))
      .mockRejectedValueOnce(new Error(providerCanary))
      .mockResolvedValueOnce(snapshot([document('team-2', 'project-2', 'document-1')], 'after'));
    const session = new WorkspaceStorageSession(
      {
        adapter: 'obsidian',
        available: ['obsidian', 'notion'],
        refreshMs: 60_000,
        obsidianConfigured: true,
        notionConfigured: true,
      } as never,
      { createReader: vi.fn(() => ({ loadSnapshot })) } as never,
    );
    const scopes = new WorkspaceAuthorizationScopeProjection(session, {
      isReady: () => false,
    } as never);
    await session.reload();
    await expect(scopes.resolve({ kind: 'document', documentId: 'document-1' })).resolves.toEqual({
      teamId: 'team-1',
      projectId: 'project-1',
    });

    await session.reload();
    await expect(
      scopes.resolve({ kind: 'document', documentId: 'document-1' }),
    ).rejects.toBeInstanceOf(WorkspaceAuthorizationScopeUnavailableError);
    expect(session.snapshot.revision).toBe('before');
    expect(session.status.error).toBe('storage.unavailable');
    expect(JSON.stringify(session.status)).not.toContain(providerCanary);
    expect(JSON.stringify(session.status)).not.toContain('https://');
    expect(JSON.stringify(session.status)).not.toContain('db-123');
    expect(JSON.stringify(session.status)).not.toContain('tok_secret');
    expect(JSON.stringify(session.status)).not.toContain('/private/vault');

    await session.reload();
    expect(session.status.error).toBeUndefined();
    await expect(scopes.resolve({ kind: 'document', documentId: 'document-1' })).resolves.toEqual({
      teamId: 'team-2',
      projectId: 'project-2',
    });
    expect(session.snapshot.revision).toBe('after');
    expect(loadSnapshot).toHaveBeenCalledTimes(3);
  });
});

function storageSession(documents: ReturnType<typeof document>[]) {
  return {
    ensureFresh: vi.fn(async () => undefined),
    snapshot: {
      source: 'obsidian',
      revision: 'global',
      syncedAt: '2026-08-05T00:00:00.000Z',
      documentCount: documents.length,
      documents,
      overviews: [],
      summaries: [],
      deadlines: [],
    },
    status: {
      revision: 'global',
      itemCount: documents.length,
    },
  };
}

function document(teamId: string, projectId: string, id: string) {
  return {
    version: 1,
    doc: {
      id,
      title: id,
      teamId,
      projectId,
      workAreaId: 'work-area-1',
      dueDate: '2026-08-05',
      syncedAt: '2026-08-05T00:00:00.000Z',
    },
    missions: [
      {
        id: `mission-${id}`,
        title: 'Mission',
        goals: [{ id: `goal-${id}`, title: 'Goal', category: 'Code', order: 1 }],
      },
    ],
  };
}

function snapshot(documents: ReturnType<typeof document>[], revision: string) {
  return {
    source: 'obsidian' as const,
    revision,
    syncedAt: '2026-08-05T00:00:00.000Z',
    documentCount: documents.length,
    documents,
    overviews: [],
    summaries: [],
    deadlines: [],
    excludedDocumentCount: 0,
  };
}
