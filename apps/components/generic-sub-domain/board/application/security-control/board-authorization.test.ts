import { describe, expect, it } from 'vitest';
import type { RequestAuthority } from '@collab/app-admin/inbound';
import {
  authorizeBoardResource,
  canManageBoardStorage,
  canReadBoardDiagnostics,
} from './board-authorization.js';

describe('Board authorization policy', () => {
  it('keeps malformed, missing, and cross-team targets non-enumerating', () => {
    const authority = browser('member');
    for (const target of [
      { teamId: '' },
      { teamId: 'other-team' },
      { teamId: 'team-1', projectId: 'other-project' },
    ]) {
      expect(authorizeBoardResource(authority, target, 'read')).toEqual({
        allowed: false,
        reason: 'not-found',
      });
    }
  });

  it('allows observer reads but rejects observer writes', () => {
    const authority = browser('observer');
    expect(
      authorizeBoardResource(authority, { teamId: 'team-1', projectId: 'project-1' }, 'read'),
    ).toMatchObject({ allowed: true, principalId: 'principal-1' });
    expect(
      authorizeBoardResource(authority, { teamId: 'team-1', projectId: 'project-1' }, 'write'),
    ).toEqual({ allowed: false, reason: 'forbidden' });
  });

  it('requires the Board audience, exact capability, and verified OBO scope for services', () => {
    const service: RequestAuthority = {
      kind: 'service',
      serviceId: 'chat-gateway',
      audience: 'board',
      capabilities: ['workspace:read'],
    };
    expect(authorizeBoardResource(service, { teamId: 'team-1' }, 'read')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(
      authorizeBoardResource(
        {
          ...service,
          onBehalfOf: { principalId: 'principal-1', memberships: [membership('member')] },
        },
        { teamId: 'team-1', projectId: 'project-1' },
        'read',
      ),
    ).toMatchObject({ allowed: true });
    expect(
      authorizeBoardResource(
        {
          ...service,
          capabilities: ['workspace:write'],
          onBehalfOf: { principalId: 'principal-1', memberships: [membership('member')] },
        },
        { teamId: 'team-1', projectId: 'project-1' },
        'read',
      ),
    ).toEqual({ allowed: false, reason: 'forbidden' });
  });

  it('keeps storage administration browser-only and diagnostics capability-specific', () => {
    expect(canManageBoardStorage(browser('owner'))).toBe(false);
    expect(
      canManageBoardStorage({ ...browser('member'), systemPermissions: ['storage:manage'] }),
    ).toBe(true);
    expect(
      canReadBoardDiagnostics({
        kind: 'service',
        serviceId: 'observer',
        audience: 'board',
        capabilities: ['storage:diagnostics'],
      }),
    ).toBe(true);
  });
});

function browser(
  role: 'owner' | 'member' | 'observer',
): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'principal-1',
    memberships: [membership(role)],
    systemPermissions: [],
  };
}

function membership(role: 'owner' | 'member' | 'observer') {
  return { teamId: 'team-1', role, projectIds: ['project-1'] } as const;
}
