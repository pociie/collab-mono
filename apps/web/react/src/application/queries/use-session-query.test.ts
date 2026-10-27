import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthSessionDto } from './use-session-query.js';
import {
  authSessionQueryKey,
  clearPrincipalContextQueries,
  establishDirectDashboardSession,
  sessionQueryOptions,
} from './use-session-query.js';

const allowedSession: AuthSessionDto = {
  authenticated: true,
  user: {
    userId: 'owner-1',
    displayName: 'Owner One',
    activeTeamIds: ['team-1', 'team-2'],
  },
  memberships: [
    { teamId: 'team-1', role: 'owner', projectIds: [] },
    { teamId: 'team-2', role: 'owner', projectIds: [] },
  ],
  capabilities: {
    system: [],
    teams: [
      { teamId: 'team-1', values: ['team:members:manage'] },
      { teamId: 'team-2', values: ['team:members:manage'] },
    ],
  },
  expiresAt: '2026-08-05T12:00:00.000Z',
};

const deniedSession: AuthSessionDto = {
  ...allowedSession,
  capabilities: {
    system: [],
    teams: [
      { teamId: 'team-1', values: [] },
      { teamId: 'team-2', values: [] },
    ],
  },
};

describe('principal context cache cleanup', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('removes the protected member-administration cache on session authority loss', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['team-members-administration', 'team-1'], {
      members: [{ userId: 'member-1' }],
    });
    queryClient.setQueryData(['unrelated-public-state'], { retained: true });

    await clearPrincipalContextQueries(queryClient);

    expect(queryClient.getQueryData(['team-members-administration', 'team-1'])).toBeUndefined();
    expect(queryClient.getQueryData(['unrelated-public-state'])).toEqual({ retained: true });
  });

  it('cleans and cancels protected caches before a successful session refresh publishes lost authority', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const teamKeys = [
      ['team-members-administration', 'team-1'],
      ['team-members-administration', 'team-2'],
    ] as const;
    const cancelledTeams = new Set<string>();

    queryClient.setQueryData(authSessionQueryKey, allowedSession);
    queryClient.setQueryData(teamKeys[0], { members: [{ userId: 'member-1' }] });
    queryClient.setQueryData(teamKeys[1], { members: [{ userId: 'member-2' }] });
    queryClient.setQueryData(['unrelated-public-state'], { retained: true });

    const pendingProtectedReads = teamKeys.map(queryKey =>
      queryClient
        .fetchQuery({
          queryKey,
          queryFn: ({ signal }) =>
            new Promise<never>((_resolve, reject) => {
              signal.addEventListener(
                'abort',
                () => {
                  cancelledTeams.add(queryKey[1]);
                  reject(signal.reason);
                },
                { once: true },
              );
            }),
        })
        .catch(() => undefined),
    );

    const protectedStateWhenDeniedWasPublished: unknown[][] = [];
    const unsubscribe = queryClient.getQueryCache().subscribe(event => {
      if (event.type !== 'updated' || event.query.queryKey[0] !== authSessionQueryKey[0]) return;
      const session = event.query.state.data as AuthSessionDto | undefined;
      if (
        session?.authenticated &&
        session.capabilities.teams.every(team => team.values.length === 0)
      ) {
        protectedStateWhenDeniedWasPublished.push(
          teamKeys.map(queryKey => queryClient.getQueryData(queryKey)),
        );
      }
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(deniedSession), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await queryClient.fetchQuery({
      ...sessionQueryOptions(queryClient),
      staleTime: 0,
    });
    await Promise.all(pendingProtectedReads);
    unsubscribe();

    expect(fetch).toHaveBeenCalledWith(
      '/auth/session',
      expect.objectContaining({ cache: 'no-store' }),
    );
    expect(cancelledTeams).toEqual(new Set(['team-1', 'team-2']));
    expect(queryClient.getQueryData(teamKeys[0])).toBeUndefined();
    expect(queryClient.getQueryData(teamKeys[1])).toBeUndefined();
    expect(queryClient.getQueryData(['unrelated-public-state'])).toEqual({ retained: true });
    expect(protectedStateWhenDeniedWasPublished.length).toBeGreaterThan(0);
    expect(protectedStateWhenDeniedWasPublished).toEqual(
      protectedStateWhenDeniedWasPublished.map(() => [undefined, undefined]),
    );
  });

  it('establishes a session only from a user discovered in configured storage', async () => {
    const queryClient = new QueryClient();
    const storageSession: AuthSessionDto = {
      ...allowedSession,
      memberships: [{ teamId: 'team-1', role: 'owner', projectIds: ['project-1'] }],
    };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ authenticated: false }))
        .mockResolvedValueOnce(
          jsonResponse({
            users: [{ userId: 'owner-1', displayName: 'Owner One', activeTeamIds: ['team-1'] }],
          }),
        )
        .mockResolvedValueOnce(jsonResponse(storageSession)),
    );

    await expect(establishDirectDashboardSession(queryClient)).resolves.toEqual(storageSession);
    expect(fetch).toHaveBeenNthCalledWith(
      3,
      '/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ userId: 'owner-1' }),
      }),
    );
    expect(queryClient.getQueryData(authSessionQueryKey)).toEqual(storageSession);
  });
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}
