import type { TeamMemberAdministration } from '@collab/feature-team-collaboration/inbound';
import { describe, expect, it, vi } from 'vitest';
import { MemberAdministrationController } from '../../adapters/inbound/http/member-administration.controller.js';
import { SecurityHttpPolicy } from '../../adapters/inbound/http/security/security-http-policy.js';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import { MemberAdministrationService } from './member-administration.service.js';
import type { SecurityControlService } from './security-control.service.js';

const ownerSnapshot = {
  teamId: 'team-1',
  members: [
    {
      userId: 'owner-1',
      displayName: 'Owner',
      role: 'owner' as const,
      enrolledAt: new Date('2026-08-05T00:00:00.000Z'),
    },
    {
      userId: 'member-1',
      displayName: 'Member',
      title: 'Engineer',
      role: 'member' as const,
      enrolledAt: new Date('2026-08-05T00:00:00.000Z'),
    },
  ],
};

describe('member administration facade', () => {
  it('projects owner-only actions and replaces every caller-supplied actor with the session actor', async () => {
    const { service, members } = harness('owner');

    await expect(service.list('session-token', 'team-1')).resolves.toEqual({
      outcome: 'available',
      value: {
        teamId: 'team-1',
        members: [
          {
            userId: 'owner-1',
            displayName: 'Owner',
            role: 'owner',
            allowedRoleTransitions: [],
            canRemove: false,
          },
          {
            userId: 'member-1',
            displayName: 'Member',
            title: 'Engineer',
            role: 'member',
            allowedRoleTransitions: ['owner', 'observer'],
            canRemove: true,
          },
        ],
      },
    });
    expect(members.list).toHaveBeenCalledWith({ teamId: 'team-1', actorId: 'owner-1' });
  });

  it('makes cross-team and missing teams indistinguishable and denies observers before the provider', async () => {
    const owner = harness('owner');
    await expect(owner.service.list('session-token', 'team-other')).resolves.toEqual({
      outcome: 'not-found',
    });
    expect(owner.members.list).not.toHaveBeenCalled();

    const observer = harness('observer');
    await expect(observer.service.list('session-token', 'team-1')).resolves.toEqual({
      outcome: 'forbidden',
    });
    expect(observer.members.list).not.toHaveBeenCalled();
  });

  it('revokes the affected principal sessions after role change and idempotent removal', async () => {
    const { service, security } = harness('owner');
    await expect(
      service.changeRole('session-token', 'team-1', 'member-1', 'observer'),
    ).resolves.toMatchObject({ outcome: 'available' });
    await expect(service.remove('session-token', 'team-1', 'member-1')).resolves.toEqual({
      outcome: 'available',
      value: undefined,
    });
    expect(security.revokePrincipalSessions).toHaveBeenNthCalledWith(1, 'member-1', 'owner-1');
    expect(security.revokePrincipalSessions).toHaveBeenNthCalledWith(2, 'member-1', 'owner-1');
  });

  it('requires exact Origin on mutations and emits only bounded errors', async () => {
    const { service } = harness('owner');
    const controller = new MemberAdministrationController(
      service,
      new SecurityHttpPolicy({
        authMode: 'session',
        trustedOrigins: ['https://app.example.test'],
        secureCookies: true,
      }),
    );
    const response = { setHeader: vi.fn() };
    const request = (origin: string) => ({
      headers: { origin, cookie: 'collab_session=session-token' },
    });

    await expect(
      controller.changeRole('team-1', 'member-1', { role: 'observer' }, request('*'), response),
    ).rejects.toMatchObject({ status: 403, response: { code: 'auth.forbidden' } });
    await expect(
      controller.changeRole(
        'team-1',
        'member-1',
        { role: 'observer' },
        request('https://app.example.test'),
        response,
      ),
    ).resolves.toMatchObject({ teamId: 'team-1' });
    expect(
      JSON.stringify(await service.changeRole('session-token', 'team-1', 'member-1', 'bad')),
    ).toBe('{"outcome":"invalid"}');
  });

  it('fails closed before session revocation or provider mutation when another composition holds the lease', async () => {
    const { service, security, members } = harness('owner', false);
    await expect(
      service.changeRole('session-token', 'team-1', 'member-1', 'observer'),
    ).resolves.toEqual({ outcome: 'conflict' });
    expect(security.revokePrincipalSessions).not.toHaveBeenCalled();
    expect(members.changeRole).not.toHaveBeenCalled();
  });
});

function harness(role: 'owner' | 'observer', leaseAvailable = true) {
  const sessions = {
    async resolveBrowserAuthority(token: string | undefined) {
      if (token !== 'session-token') return undefined;
      return {
        kind: 'browser' as const,
        principalId: role === 'owner' ? 'owner-1' : 'observer-1',
        memberships: [
          {
            teamId: 'team-1',
            role,
            projectIds: [],
          },
        ],
        systemPermissions: [],
      };
    },
  } as Pick<AdminSecurityApplicationService, 'resolveBrowserAuthority'>;
  const members = {
    list: vi.fn(async () => ({ ok: true as const, team: ownerSnapshot })),
    changeRole: vi.fn(async () => ({ ok: true as const, team: ownerSnapshot })),
    remove: vi.fn(async () => ({ ok: true as const, team: ownerSnapshot })),
  } satisfies TeamMemberAdministration;
  const security = {
    revokePrincipalSessions: vi.fn(() => 1),
  } as unknown as Pick<SecurityControlService, 'revokePrincipalSessions'>;
  return {
    members,
    security,
    service: new MemberAdministrationService(
      sessions as AdminSecurityApplicationService,
      security as SecurityControlService,
      members,
      { acquire: () => (leaseAvailable ? { release() {} } : undefined) },
    ),
  };
}
