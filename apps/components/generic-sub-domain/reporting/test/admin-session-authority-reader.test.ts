import { describe, expect, it, vi } from 'vitest';
import { AdminSessionAuthorityReader } from '../adapters/outbound/http/admin-session-authority.reader.js';

const SESSION = 'normal-session-that-is-long-enough-1234567890';

describe('Admin session authority reader', () => {
  it('resolves only through exact Admin /auth/session with no-store and the opaque cookie', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      authenticated: true,
      user: { userId: 'principal-1' },
      memberships: [{ teamId: 'team-1', role: 'member', projectIds: [] }],
    }), { status: 200 }));
    const reader = new AdminSessionAuthorityReader({
      adminOrigin: 'https://admin.internal',
      fetch: request,
    });

    await expect(reader.read(SESSION)).resolves.toEqual({
      principalId: 'principal-1',
      memberships: [{ teamId: 'team-1', role: 'member' }],
    });
    expect(request).toHaveBeenCalledWith('https://admin.internal/auth/session', {
      cache: 'no-store',
      headers: { cookie: `collab_session=${encodeURIComponent(SESSION)}` },
    });
  });

  it('fails closed for malformed, duplicate-membership, unavailable, and uncredentialed authority', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        authenticated: true,
        user: { userId: 'principal-1' },
        memberships: [
          { teamId: 'team-1', role: 'member' },
          { teamId: 'team-1', role: 'owner' },
        ],
      })))
      .mockRejectedValueOnce(new Error('secret upstream detail'));
    const reader = new AdminSessionAuthorityReader({ adminOrigin: 'https://admin.internal', fetch: request });
    await expect(reader.read('short')).resolves.toBeUndefined();
    await expect(reader.read(SESSION)).resolves.toBeUndefined();
    await expect(reader.read(SESSION)).resolves.toBeUndefined();
  });
});
