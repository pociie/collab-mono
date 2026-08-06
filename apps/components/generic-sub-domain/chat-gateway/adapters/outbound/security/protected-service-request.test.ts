import { describe, expect, it, vi } from 'vitest';
import { runWithSocketRequestAuthority } from '../../security/socket-request-authority-context.js';
import { fetchTeamModelSettings } from '../team-settings/team-settings-client.js';
import { fetchDocumentBody } from '../workspace-document/workspace-document-client.js';

const ADMIN_TOKEN = 'a'.repeat(48);
const BOARD_TOKEN = 'b'.repeat(48);

function context(opaqueSession: string, principalId: string, teamId: string) {
  return {
    opaqueSession,
    principalId,
    memberships: [{ teamId, role: 'member' as const, projectIds: [] }],
    expiresAt: '2099-01-01T00:00:00.000Z',
  };
}

describe('request-scoped protected service authority', () => {
  it('sends exact Admin and Board identities plus current OBO with no-store', async () => {
    const session = 's'.repeat(48);
    const fetcher = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('agent-settings')) return Response.json({ modelProviders: [] });
      if (url.includes('personal-agent-settings')) return Response.json({ modelAuth: [] });
      return Response.json({
        activeDocument: { id: 'doc-1', title: 'Document', lines: ['body'] },
      });
    });

    await runWithSocketRequestAuthority(context(session, 'principal-1', 'team-1'), async () => {
      await fetchTeamModelSettings('team-1', 'principal-1', {
        serviceUrl: 'http://admin.internal',
        authority: { serviceId: 'chat-admin', audience: 'admin', token: ADMIN_TOKEN },
        fetcher: fetcher as typeof fetch,
      });
      await fetchDocumentBody('team-1', 'doc-1', {
        serviceUrl: 'http://board.internal',
        authority: { serviceId: 'chat-board', audience: 'board', token: BOARD_TOKEN },
        fetcher: fetcher as typeof fetch,
      });
    });

    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        cache: 'no-store',
        headers: {
          'x-collab-service-id': 'chat-admin',
          'x-collab-service-audience': 'admin',
          'x-collab-service-token': ADMIN_TOKEN,
          'x-collab-on-behalf-of-session': session,
        },
      }),
    );
    expect(fetcher.mock.calls[2]?.[1]).toEqual(
      expect.objectContaining({
        cache: 'no-store',
        headers: {
          'x-collab-service-id': 'chat-board',
          'x-collab-service-audience': 'board',
          'x-collab-service-token': BOARD_TOKEN,
          'x-collab-on-behalf-of-session': session,
        },
      }),
    );
  });

  it('keeps concurrent OBO sessions isolated across async work', async () => {
    const observed: string[] = [];
    const fetcher = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      await Promise.resolve();
      observed.push(
        (init?.headers as Record<string, string>)['x-collab-on-behalf-of-session'] ?? '',
      );
      return Response.json({});
    });
    const read = (session: string, principal: string, team: string) =>
      runWithSocketRequestAuthority(context(session, principal, team), () =>
        fetchTeamModelSettings(team, principal, {
          serviceUrl: 'http://admin.internal',
          authority: { serviceId: 'chat-admin', audience: 'admin', token: ADMIN_TOKEN },
          fetcher: fetcher as typeof fetch,
        }),
      );

    await Promise.all([
      read('1'.repeat(48), 'principal-1', 'team-1'),
      read('2'.repeat(48), 'principal-2', 'team-2'),
    ]);

    expect(observed).toHaveLength(4);
    expect(observed.filter(value => value === '1'.repeat(48))).toHaveLength(2);
    expect(observed.filter(value => value === '2'.repeat(48))).toHaveLength(2);
  });

  it('does not let CLI or later work inherit the last socket authority', async () => {
    const fetcher = vi.fn(async () => Response.json({}));
    const dependencies = {
      serviceUrl: 'http://admin.internal',
      authority: { serviceId: 'chat-admin', audience: 'admin' as const, token: ADMIN_TOKEN },
      fetcher: fetcher as typeof fetch,
    };

    await runWithSocketRequestAuthority(context('s'.repeat(48), 'principal-1', 'team-1'), () =>
      fetchTeamModelSettings('team-1', 'principal-1', dependencies),
    );
    expect(fetcher).toHaveBeenCalledTimes(2);

    await expect(fetchTeamModelSettings('team-1', 'principal-1', dependencies)).rejects.toThrow(
      'internal.unavailable',
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('rejects cross-team or mismatched-principal protected calls before fetch', async () => {
    const fetcher = vi.fn(async () => Response.json({}));
    await expect(
      runWithSocketRequestAuthority(context('s'.repeat(48), 'principal-1', 'team-1'), () =>
        fetchTeamModelSettings('team-2', 'attacker', {
          serviceUrl: 'http://admin.internal',
          authority: { serviceId: 'chat-admin', audience: 'admin', token: ADMIN_TOKEN },
          fetcher: fetcher as typeof fetch,
        }),
      ),
    ).rejects.toThrow('internal.unavailable');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
