import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '../../../../application/security-control/request-authority.js';
import type { TeamServiceClient } from '../../../outbound/http-client/team-service-client.js';
import { handleTeamRscRoute, type TeamRscRouteOptions } from './team-rsc.route.js';

vi.mock('@vitejs/plugin-rsc/rsc', () => ({
  renderToReadableStream: () => new ReadableStream(),
}));

describe('team RSC authorization', () => {
  it('rejects public RSC requests with a safe unauthenticated response', async () => {
    const response = await handleTeamRscRoute(
      new Request('http://localhost/team.rsc?view=dashboard&teamId=team-1'),
      options({ kind: 'public' }),
    );
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: 'auth.unauthenticated' });
  });

  it('does not distinguish malformed from out-of-scope team targets', async () => {
    const authority = browser('member');
    const malformed = await handleTeamRscRoute(
      new Request('http://localhost/team.rsc?view=dashboard'),
      options(authority),
    );
    const outOfScope = await handleTeamRscRoute(
      new Request('http://localhost/team.rsc?view=dashboard&teamId=team-2'),
      options(authority),
    );
    expect(malformed.status).toBe(404);
    expect(outOfScope.status).toBe(404);
    await expect(malformed.json()).resolves.toMatchObject({ code: 'resource.not-found' });
    await expect(outOfScope.json()).resolves.toMatchObject({ code: 'resource.not-found' });
  });

  it('keeps protected storage RSC separate from team ownership', async () => {
    const response = await handleTeamRscRoute(
      new Request('http://localhost/team.rsc?view=storage'),
      options(browser('owner')),
    );
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: 'auth.forbidden' });
  });

  it('rejects service identity without verified OBO before resource lookup', async () => {
    const response = await handleTeamRscRoute(
      new Request('http://localhost/team.rsc?view=dashboard&teamId=team-1'),
      options({
        kind: 'service',
        serviceId: 'workspace-rsc',
        audience: 'admin',
        capabilities: ['team:read'],
      }),
    );
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: 'auth.forbidden' });
  });
});

function options(authority: RequestAuthority): TeamRscRouteOptions {
  return {
    teamClient: {} as TeamServiceClient,
    async resolveAuthority() {
      return authority;
    },
    teamServiceUrl: 'http://localhost:3003',
    workspaceServiceUrl: 'http://localhost:3002',
  };
}

function browser(role: 'owner' | 'member' | 'observer'): RequestAuthority {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'user-1',
    memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
    systemPermissions: [],
  };
}
