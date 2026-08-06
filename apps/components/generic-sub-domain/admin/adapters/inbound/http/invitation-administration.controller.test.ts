import type { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { InvitationAdministrationService } from '../../../application/security-control/invitation-administration.service.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { InvitationAdministrationController } from './invitation-administration.controller.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';

describe('InvitationAdministrationController', () => {
  it('derives authority from the opaque cookie and marks owner reads no-store', async () => {
    const list = vi.fn(async () => ({
      outcome: 'available' as const,
      value: {
        teamId: 'team-1',
        evaluatedAt: '2026-07-28T00:00:00.000Z',
        items: [],
      },
    }));
    const controller = createController({ list });
    const response = responseRecorder();

    await expect(
      controller.list('team-1', request({ cookie: 'collab_session=opaque-token' }), response),
    ).resolves.toMatchObject({ teamId: 'team-1', items: [] });
    expect(list).toHaveBeenCalledWith('opaque-token', 'team-1');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('requires exact Origin before issue and never passes actor fields from HTTP', async () => {
    const issue = vi.fn();
    const controller = createController({ issue });
    const response = responseRecorder();
    const error = await capture(
      controller.issue(
        'team-1',
        { prospectiveUserId: 'user-2', displayName: 'Member', role: 'member' },
        request({ cookie: 'collab_session=opaque-token' }),
        response,
      ),
    );
    expect((error as HttpException).getStatus()).toBe(403);
    expect(issue).not.toHaveBeenCalled();
  });

  it('maps stale revisions to a bounded conflict without returning plaintext', async () => {
    const rotate = vi.fn(async () => ({ outcome: 'conflict' as const }));
    const controller = createController({ rotate });
    const response = responseRecorder();
    const error = await capture(
      controller.rotate(
        'team-1',
        'invite-1',
        { expectedRevision: 1 },
        request({
          cookie: 'collab_session=opaque-token',
          origin: 'http://localhost:5173',
        }),
        response,
      ),
    );
    expect((error as HttpException).getStatus()).toBe(409);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: 'invitation.conflict',
    });
    expect(JSON.stringify((error as HttpException).getResponse())).not.toContain('codePrefix');
  });
});

function createController(
  service: Partial<InvitationAdministrationService>,
): InvitationAdministrationController {
  return new InvitationAdministrationController(
    service as InvitationAdministrationService,
    new SecurityHttpPolicy({
      authMode: 'session',
      trustedOrigins: ['http://localhost:5173'],
      secureCookies: false,
    }),
  );
}

function request(headers: {
  readonly cookie?: string;
  readonly origin?: string;
}): SecurityHttpRequest {
  return { headers };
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
