import { describe, expect, it, vi } from 'vitest';
import type { AdminSecurityApplicationService } from '../../../../application/security-control/admin-security-application.service.js';
import { RequestAuthorityHttpResolver } from './request-authority-http-resolver.js';
import type { SecurityHttpRequest } from './http-types.js';

const serviceToken = 'service-token-that-is-at-least-thirty-two-bytes';
const oboToken = 'normal-session-that-is-at-least-thirty-two-bytes';

describe('RequestAuthorityHttpResolver', () => {
  it('derives browser authority only from the opaque session cookie', async () => {
    const resolveBrowserAuthority = vi.fn(async (token?: string) =>
      token === 'valid-session'
        ? ({
            kind: 'browser',
            sessionId: 'session-1',
            principalId: 'user-1',
            memberships: [membership('member')],
            systemPermissions: [],
          } as const)
        : undefined,
    );
    const resolver = new RequestAuthorityHttpResolver({
      resolveBrowserAuthority,
    } as unknown as AdminSecurityApplicationService);

    await expect(
      resolver.resolve(request({ cookie: 'collab_session=valid-session' })),
    ).resolves.toMatchObject({
      outcome: 'available',
      authority: { kind: 'browser', principalId: 'user-1' },
    });
    await expect(resolver.resolve(request({ cookie: 'collab_user_id=user-1' }))).resolves.toEqual({
      outcome: 'available',
      authority: { kind: 'public' },
    });
  });

  it('fails invalid service headers without falling back to a browser cookie', async () => {
    const resolver = resolverWithService();
    await expect(
      resolver.resolve(
        request({
          cookie: 'collab_session=valid-session',
          'x-collab-service-id': 'workspace-rsc',
          'x-collab-service-audience': 'admin',
          'x-collab-service-token': `${serviceToken}-wrong`,
        }),
      ),
    ).resolves.toEqual({ outcome: 'invalid-service' });
  });

  it('takes service capabilities from configuration and verifies OBO through a current session', async () => {
    const resolver = resolverWithService();
    await expect(
      resolver.resolve(
        request({
          'x-collab-service-id': 'workspace-rsc',
          'x-collab-service-audience': 'admin',
          'x-collab-service-token': serviceToken,
          'x-collab-on-behalf-of-session': oboToken,
        }),
      ),
    ).resolves.toEqual({
      outcome: 'available',
      authority: {
        kind: 'service',
        serviceId: 'workspace-rsc',
        audience: 'admin',
        capabilities: ['team:read'],
        onBehalfOf: {
          principalId: 'user-1',
          memberships: [membership('observer')],
        },
      },
    });
  });
});

function resolverWithService() {
  return new RequestAuthorityHttpResolver(
    {
      async resolveBrowserAuthority(token?: string) {
        if (token !== oboToken) return undefined;
        return {
          kind: 'browser',
          sessionId: 'session-1',
          principalId: 'user-1',
          memberships: [membership('observer')],
          systemPermissions: [],
        } as const;
      },
    } as AdminSecurityApplicationService,
    [
      {
        serviceId: 'workspace-rsc',
        audience: 'admin',
        capabilities: ['team:read'],
        token: serviceToken,
      },
    ],
  );
}

function request(headers: SecurityHttpRequest['headers']): SecurityHttpRequest {
  return { headers };
}

function membership(role: 'owner' | 'member' | 'observer') {
  return { teamId: 'team-1', role, projectIds: ['project-1'] } as const;
}
