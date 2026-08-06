import { describe, expect, it, vi } from 'vitest';
import {
  AdminSessionAuthorityResolver,
  readCollabSessionCookie,
} from './admin-session-authority-resolver.js';

const SESSION = 's'.repeat(48);

describe('AdminSessionAuthorityResolver', () => {
  it('uses only the opaque cookie server-side with no-store and validates the projection', async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            authenticated: true,
            user: { userId: 'principal-1', displayName: 'User', activeTeamIds: ['team-1'] },
            memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
            capabilities: { system: [], teams: [] },
            expiresAt: '2099-01-01T00:00:00.000Z',
          }),
          { status: 200 },
        ),
    );
    const resolver = new AdminSessionAuthorityResolver('http://localhost:3003', fetcher, () =>
      Date.parse('2026-08-05T00:00:00.000Z'),
    );

    await expect(resolver.resolve(SESSION)).resolves.toEqual({
      outcome: 'authenticated',
      subject: {
        principalId: 'principal-1',
        memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
        expiresAt: '2099-01-01T00:00:00.000Z',
      },
    });
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:3003/auth/session',
      expect.objectContaining({
        cache: 'no-store',
        headers: { cookie: `collab_session=${SESSION}` },
      }),
    );
  });

  it.each([
    { authenticated: false },
    { authenticated: true, user: { userId: 'principal-1' }, memberships: [], expiresAt: 'expired' },
    {
      authenticated: true,
      user: { userId: 'principal-1' },
      memberships: [
        { teamId: 'team-1', role: 'member', projectIds: [] },
        { teamId: 'team-1', role: 'owner', projectIds: [] },
      ],
      expiresAt: '2099-01-01T00:00:00.000Z',
    },
  ])('fails closed for malformed or unauthenticated projection %#', async body => {
    const resolver = new AdminSessionAuthorityResolver(
      'http://localhost:3003',
      vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })),
    );
    await expect(resolver.resolve(SESSION)).resolves.toEqual({ outcome: 'unauthenticated' });
  });

  it('fails closed when Admin is unavailable', async () => {
    const resolver = new AdminSessionAuthorityResolver(
      'http://localhost:3003',
      vi.fn(async () => {
        throw new Error('upstream body with secrets');
      }),
    );
    await expect(resolver.resolve(SESSION)).resolves.toEqual({ outcome: 'unauthenticated' });
  });

  it('rejects an oversized session projection before accepting authority', async () => {
    const resolver = new AdminSessionAuthorityResolver(
      'http://localhost:3003',
      vi.fn(
        async () =>
          new Response('x'.repeat(64 * 1024 + 1), {
            status: 200,
            headers: { 'content-length': String(64 * 1024 + 1) },
          }),
      ),
    );
    await expect(resolver.resolve(SESSION)).resolves.toEqual({ outcome: 'unauthenticated' });
  });

  it('rejects absent, duplicate, malformed, short, and ambiguous cookies', () => {
    expect(readCollabSessionCookie(undefined)).toBeUndefined();
    expect(
      readCollabSessionCookie(`collab_session=${SESSION}; collab_session=${SESSION}`),
    ).toBeUndefined();
    expect(readCollabSessionCookie('collab_session=%zz')).toBeUndefined();
    expect(readCollabSessionCookie('collab_session=short')).toBeUndefined();
    expect(readCollabSessionCookie(`other=x; collab_session=${SESSION}`)).toBe(SESSION);
  });
});
