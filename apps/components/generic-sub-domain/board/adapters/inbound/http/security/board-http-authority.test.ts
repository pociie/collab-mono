import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '@collab/app-admin/inbound';
import {
  BOARD_OBO_SESSION_HEADER,
  BOARD_SERVICE_AUDIENCE_HEADER,
  BOARD_SERVICE_ID_HEADER,
  BOARD_SERVICE_TOKEN_HEADER,
  BoardHttpAuthorityResolver,
  BoardServiceIdentityVerifier,
} from './board-http-authority.js';
import { hasExactBoardTrustedOrigin, normalizeBoardTrustedOrigins } from './trusted-origin.js';

const SERVICE_TOKEN = 'board-service-token-that-is-at-least-thirty-two-characters';

describe('Board HTTP authority adapters', () => {
  it('resolves opaque browser sessions without trusting actor-like headers', async () => {
    const browser = browserAuthority();
    const read = vi.fn(async () => browser);
    const resolver = new BoardHttpAuthorityResolver({ read }, new BoardServiceIdentityVerifier([]));

    await expect(
      resolver.resolve({
        headers: { cookie: 'collab_session=session-1', 'x-user-id': 'attacker' },
      }),
    ).resolves.toEqual(browser);
    expect(read).toHaveBeenCalledWith('session-1');
  });

  it('does not fall back to a browser session when a presented service credential is wrong', async () => {
    const read = vi.fn(async () => browserAuthority());
    const resolver = new BoardHttpAuthorityResolver(
      { read },
      new BoardServiceIdentityVerifier([
        {
          serviceId: 'chat-gateway',
          token: SERVICE_TOKEN,
          capabilities: ['workspace:read'],
        },
      ]),
    );

    await expect(
      resolver.resolve({
        headers: {
          cookie: 'collab_session=session-1',
          [BOARD_SERVICE_ID_HEADER]: 'chat-gateway',
          [BOARD_SERVICE_AUDIENCE_HEADER]: 'board',
          [BOARD_SERVICE_TOKEN_HEADER]: `${SERVICE_TOKEN}-wrong`,
        },
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(read).not.toHaveBeenCalled();
  });

  it('maps an exact service credential to fixed capabilities and a verified OBO subject', async () => {
    const resolver = new BoardHttpAuthorityResolver(
      { read: vi.fn(async () => browserAuthority()) },
      new BoardServiceIdentityVerifier([
        {
          serviceId: 'chat-gateway',
          token: SERVICE_TOKEN,
          capabilities: ['workspace:read'],
        },
      ]),
    );

    await expect(
      resolver.resolve({
        headers: {
          [BOARD_SERVICE_ID_HEADER]: 'chat-gateway',
          [BOARD_SERVICE_AUDIENCE_HEADER]: 'board',
          [BOARD_SERVICE_TOKEN_HEADER]: SERVICE_TOKEN,
          [BOARD_OBO_SESSION_HEADER]: 'session-token-that-is-at-least-thirty-two-characters',
        },
      }),
    ).resolves.toEqual({
      kind: 'service',
      serviceId: 'chat-gateway',
      audience: 'board',
      capabilities: ['workspace:read'],
      onBehalfOf: {
        principalId: 'principal-1',
        memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
      },
    });
  });

  it('accepts only normalized exact trusted origins', () => {
    const trusted = normalizeBoardTrustedOrigins(['https://collab.example']);
    expect(hasExactBoardTrustedOrigin(request('https://collab.example'), trusted)).toBe(true);
    for (const origin of [
      undefined,
      'https://collab.example.evil',
      'https://collab.example/path',
      'https://collab.example?proxy=true',
    ]) {
      expect(hasExactBoardTrustedOrigin(request(origin), trusted)).toBe(false);
    }
    expect(() => normalizeBoardTrustedOrigins(['*'])).toThrow();
  });
});

function browserAuthority(): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'principal-1',
    memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
    systemPermissions: [],
  };
}

function request(origin: string | undefined) {
  return { headers: { origin } };
}
