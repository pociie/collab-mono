import { describe, expect, it } from 'vitest';
import {
  authorizeTeamScope,
  canManageStorage,
  type RequestAuthority,
} from './request-authority.js';

describe('request authority contract', () => {
  it('keeps missing and out-of-scope teams on one not-found decision', () => {
    const authority = browser('member');
    expect(authorizeTeamScope(authority, 'other-team', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
    expect(authorizeTeamScope(authority, '', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
  });

  it('allows observer reads but rejects writes and owner actions', () => {
    const authority = browser('observer');
    expect(authorizeTeamScope(authority, 'team-1', 'read', 'team:read')).toMatchObject({
      allowed: true,
    });
    expect(authorizeTeamScope(authority, 'team-1', 'write', 'team:write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeTeamScope(authority, 'team-1', 'owner', 'team:write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
  });

  it('requires explicit service capability and verified on-behalf-of scope', () => {
    const service: RequestAuthority = {
      kind: 'service',
      serviceId: 'workspace-rsc',
      audience: 'board',
      capabilities: ['team:read'],
    };
    expect(authorizeTeamScope(service, 'team-1', 'read', 'team:read')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(
      authorizeTeamScope(
        {
          ...service,
          onBehalfOf: {
            principalId: 'user-1',
            memberships: [membership('member')],
          },
        },
        'team-1',
        'read',
        'team:read',
      ),
    ).toMatchObject({ allowed: true, principalId: 'user-1' });
  });

  it('keeps storage permission independent from team owner role', () => {
    expect(canManageStorage(browser('owner'))).toBe(false);
    expect(canManageStorage({ ...browser('member'), systemPermissions: ['storage:manage'] })).toBe(
      true,
    );
  });
});

function browser(
  role: 'owner' | 'member' | 'observer',
): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'user-1',
    memberships: [membership(role)],
    systemPermissions: [],
  };
}

function membership(role: 'owner' | 'member' | 'observer') {
  return {
    teamId: 'team-1',
    role,
    projectIds: ['project-1'],
  } as const;
}
