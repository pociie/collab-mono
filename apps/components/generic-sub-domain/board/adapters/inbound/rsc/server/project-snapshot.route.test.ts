import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '@collab/app-admin/inbound';
import { handleProjectSnapshotRoute } from './project-snapshot.route.js';

describe('project snapshot RSC authorization', () => {
  it('returns safe 401 before calling hidden clients for a public request', async () => {
    const options = routeOptions({ kind: 'public' });
    const response = await handleProjectSnapshotRoute(
      new Request(
        'https://collab.test/workspace/project-snapshot?teamId=team-1&projectId=project-1',
      ),
      new URL('https://collab.test/workspace/project-snapshot?teamId=team-1&projectId=project-1'),
      options,
    );
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: 'auth.unauthenticated',
      retryable: false,
    });
    expect(options.workspaceClient.getWorkspaceData).not.toHaveBeenCalled();
    expect(options.teamClient.getWorkspaceContext).not.toHaveBeenCalled();
  });

  it('uses the same not-found result for a cross-Team scope and mismatched compatibility actor', async () => {
    for (const url of [
      'https://collab.test/workspace/project-snapshot?teamId=other-team&projectId=project-1',
      'https://collab.test/workspace/project-snapshot?teamId=team-1&projectId=project-1&userId=attacker',
    ]) {
      const response = await handleProjectSnapshotRoute(
        new Request(url),
        new URL(url),
        routeOptions(browser()),
      );
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toMatchObject({ code: 'resource.not-found' });
    }
  });
});

function routeOptions(authority: RequestAuthority) {
  return {
    authorityResolver: { resolve: vi.fn(async () => authority) } as never,
    workspaceClient: { getWorkspaceData: vi.fn() } as never,
    teamClient: { getWorkspaceContext: vi.fn() } as never,
  };
}

function browser(): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'principal-1',
    memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
    systemPermissions: [],
  };
}
