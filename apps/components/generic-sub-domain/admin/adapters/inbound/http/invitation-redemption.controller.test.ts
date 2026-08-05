import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { InvitationRedemptionService } from '../../../application/security-control/invitation-redemption.service.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { InvitationRedemptionController } from './invitation-redemption.controller.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';

describe('InvitationRedemptionController', () => {
  it('sets no-store and an opaque session cookie only after accepted redemption', async () => {
    const redeem = vi.fn(async () => ({
      outcome: 'accepted' as const,
      session: {
        token: 'opaque-session-token',
        expiresAt: '2026-07-29T00:00:00.000Z',
        projection: {
          authenticated: true as const,
          user: { userId: 'user-1', displayName: 'Member', activeTeamIds: ['team-1'] },
          memberships: [{ teamId: 'team-1', role: 'member' as const, projectIds: ['project-1'] }],
          capabilities: { system: [], teams: [] },
          expiresAt: '2026-07-29T00:00:00.000Z',
        },
      },
    }));
    const controller = createController({ redeem });
    const response = responseRecorder();

    await expect(
      controller.redeem({ code: '  tiv1_selector_secret  ' }, request(), response),
    ).resolves.toEqual({ outcome: 'accepted' });

    expect(redeem).toHaveBeenCalledWith('  tiv1_selector_secret  ', '127.0.0.1');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('Set-Cookie')).toEqual(
      expect.arrayContaining([
        expect.stringContaining('collab_session=opaque-session-token'),
        expect.stringContaining('collab_user_id='),
      ]),
    );
  });

  it('returns one generic failure body for rejected redemption and sets no cookie', async () => {
    const controller = createController({
      redeem: vi.fn(async () => ({ outcome: 'failed' as const })),
    });
    const response = responseRecorder();

    const error = await capture(controller.redeem({ code: 'anything' }, request(), response));
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(400);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: 'invitation.redeem-failed',
      retryable: true,
    });
    expect(response.headers.has('Set-Cookie')).toBe(false);
  });

  it('rejects missing or untrusted origins before calling redemption', async () => {
    const redeem = vi.fn();
    const controller = createController({ redeem });
    const response = responseRecorder();
    const error = await capture(
      controller.redeem({ code: 'anything' }, { headers: {}, ip: '127.0.0.1' }, response),
    );

    expect((error as HttpException).getStatus()).toBe(403);
    expect(redeem).not.toHaveBeenCalled();
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });
});

function createController(
  service: Pick<InvitationRedemptionService, 'redeem'>,
): InvitationRedemptionController {
  return new InvitationRedemptionController(
    service as InvitationRedemptionService,
    new SecurityHttpPolicy({
      authMode: 'session',
      trustedOrigins: ['http://localhost:5173'],
      secureCookies: false,
    }),
  );
}

function request(): SecurityHttpRequest {
  return {
    ip: '127.0.0.1',
    headers: { origin: 'http://localhost:5173' },
  };
}

function responseRecorder(): SecurityHttpResponse & {
  readonly headers: Map<string, string | readonly string[]>;
} {
  const headers = new Map<string, string | readonly string[]>();
  return {
    headers,
    setHeader(name, value) {
      headers.set(name, value);
    },
  };
}

async function capture(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
    throw new Error('expected rejection');
  } catch (error) {
    return error;
  }
}
