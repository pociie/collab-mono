import { describe, expect, it, vi } from 'vitest';
import { authorizeBoardResource } from '../../../apps/components/generic-sub-domain/board/application/security-control/board-authorization.js';
import { WorkspaceAuthorizationScopeUnavailableError } from '../../../apps/components/generic-sub-domain/board/application/ports/outbound/workspace-authorization-scope-reader.js';
import { WorkspaceAuthorizationScopeProjection } from '../../../apps/components/generic-sub-domain/board/adapters/outbound/read-model/workspace-authorization-scope.reader.js';
import { WorkspaceStorageSession } from '../../../apps/components/generic-sub-domain/board/adapters/outbound/storage/workspace-storage-session.js';

describe('Phase 9 storage outage and recovery', () => {
  it('[P1] preserves identity, denies stale authorization, and uses the recovered projection', async () => {
    const providerCanary =
      'https://provider.invalid/db-secret req_secret tok_secret /private/team-vault';
    const loadSnapshot = vi
      .fn()
      .mockResolvedValueOnce(snapshot('team-1', 'project-1', 'before'))
      .mockRejectedValueOnce(new Error(providerCanary))
      .mockResolvedValueOnce(snapshot('team-2', 'project-2', 'after'));
    const storage = new WorkspaceStorageSession(
      {
        adapter: 'obsidian',
        available: ['obsidian', 'notion'],
        refreshMs: 60_000,
        obsidianConfigured: true,
        notionConfigured: true,
      } as never,
      { createReader: vi.fn(() => ({ loadSnapshot })) } as never,
    );
    const projection = new WorkspaceAuthorizationScopeProjection(storage, {
      isReady: () => false,
    } as never);
    const authority = {
      kind: 'browser' as const,
      sessionId: 'session-1',
      principalId: 'principal-1',
      memberships: [{ teamId: 'team-1', role: 'member' as const, projectIds: ['project-1'] }],
      systemPermissions: [] as const,
    };
    const identityBefore = JSON.stringify(authority);

    await storage.reload();
    const initial = await projection.resolve({ kind: 'document', documentId: 'document-1' });
    expect(initial).toEqual({ teamId: 'team-1', projectId: 'project-1' });
    expect(authorizeBoardResource(authority, initial!, 'write')).toMatchObject({ allowed: true });

    await storage.reload();
    await expect(
      projection.resolve({ kind: 'document', documentId: 'document-1' }),
    ).rejects.toBeInstanceOf(WorkspaceAuthorizationScopeUnavailableError);
    expect(storage.snapshot.revision).toBe('before');
    expect(storage.status.error).toBe('storage.unavailable');
    expect(JSON.stringify(storage.status)).not.toContain(providerCanary);
    expect(JSON.stringify(authority)).toBe(identityBefore);

    await storage.reload();
    const recovered = await projection.resolve({ kind: 'document', documentId: 'document-1' });
    expect(recovered).toEqual({ teamId: 'team-2', projectId: 'project-2' });
    expect(authorizeBoardResource(authority, recovered!, 'write')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
    expect(storage.snapshot.revision).toBe('after');
    expect(storage.status.error).toBeUndefined();
    expect(JSON.stringify(authority)).toBe(identityBefore);
    expect(loadSnapshot).toHaveBeenCalledTimes(3);
  });
});

function snapshot(teamId: string, projectId: string, revision: string) {
  return {
    source: 'obsidian' as const,
    revision,
    syncedAt: '2026-08-05T00:00:00.000Z',
    documentCount: 1,
    documents: [
      {
        version: 1,
        doc: {
          id: 'document-1',
          title: 'Document',
          teamId,
          projectId,
          workAreaId: 'work-area-1',
          dueDate: '2026-08-05',
          syncedAt: '2026-08-05T00:00:00.000Z',
        },
        missions: [],
      },
    ],
    overviews: [],
    summaries: [],
    deadlines: [],
    excludedDocumentCount: 0,
  };
}
