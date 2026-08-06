import {
  createNodeInvitationCodeSecurity,
  createTeamInvitationSecurityComposition,
} from '../../../../core-domain/team-collaboration/composition/index.js';
import type { EnsureClaimedTeamInvitationMembership } from '../../../../core-domain/team-collaboration/inbound.js';
import { InMemoryInvitationSecurityRepository } from '../../../../core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-invitation-security-repository.js';
import { describe, expect, it } from 'vitest';
import { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import { InvitationAdministrationService } from './invitation-administration.service.js';

const now = new Date('2026-07-28T00:00:00.000Z');

describe('InvitationAdministrationService', () => {
  it('allows only the owning team capability and never returns old codes from reads', async () => {
    const harness = createHarness('owner');
    const issued = await harness.service.issue('session', 'team-1', {
      prospectiveUserId: 'user-2',
      displayName: 'Invited member',
      role: 'member',
      title: 'Engineer',
    });
    expect(issued.outcome).toBe('available');
    if (issued.outcome !== 'available') throw new Error('expected issue');

    const listed = await harness.service.list('session', 'team-1');
    expect(listed).toMatchObject({
      outcome: 'available',
      value: {
        teamId: 'team-1',
        items: [
          {
            prospectiveUserId: 'user-2',
            role: 'member',
            status: 'pending',
            allowedActions: ['rotate', 'revoke'],
          },
        ],
      },
    });
    expect(JSON.stringify(listed)).not.toContain(issued.value.code);

    await expect(harness.service.list('session', 'team-2')).resolves.toEqual({
      outcome: 'not-found',
    });
    await expect(createHarness('member').service.list('session', 'team-1')).resolves.toEqual({
      outcome: 'forbidden',
    });
    await expect(harness.service.list(undefined, 'team-1')).resolves.toEqual({
      outcome: 'unauthenticated',
    });
  });

  it('enforces revision guards and returns plaintext only for issue and rotate', async () => {
    const harness = createHarness('owner');
    const issued = await harness.service.issue('session', 'team-1', {
      prospectiveUserId: 'observer-1',
      displayName: 'Invited observer',
      role: 'observer',
    });
    if (issued.outcome !== 'available') throw new Error('expected issue');

    await expect(
      harness.service.rotate('session', 'team-1', issued.value.invitation.inviteId, 99),
    ).resolves.toEqual({ outcome: 'conflict' });
    const rotated = await harness.service.rotate(
      'session',
      'team-1',
      issued.value.invitation.inviteId,
      issued.value.invitation.revision,
    );
    expect(rotated.outcome).toBe('available');
    if (rotated.outcome !== 'available') throw new Error('expected rotate');
    expect(rotated.value.code).not.toBe(issued.value.code);

    const revoked = await harness.service.revoke(
      'session',
      'team-1',
      rotated.value.invitation.inviteId,
      rotated.value.invitation.revision,
    );
    expect(revoked).toMatchObject({
      outcome: 'available',
      value: { status: 'revoked', allowedActions: [] },
    });
    expect(JSON.stringify(revoked)).not.toContain(rotated.value.code);
  });

  it('recovers the same redeeming claim without issuing another session', async () => {
    const memberships: EnsureClaimedTeamInvitationMembership = {
      async conduct() {
        return {
          ok: true,
          receipt: {
            version: 1,
            receiptId: 'team-invitation-membership-v1-safe',
            disposition: 'present',
            user: 'matched',
            membership: 'created',
          },
        };
      },
    };
    const harness = createHarness('owner', memberships);
    const issued = await harness.service.issue('session', 'team-1', {
      prospectiveUserId: 'user-2',
      displayName: 'Invited member',
      role: 'member',
    });
    if (issued.outcome !== 'available') throw new Error('expected issue');
    const claimed = await harness.lifecycle.claim.conduct({
      code: issued.value.code,
      claimedAt: new Date('2026-07-28T00:01:00.000Z'),
    });
    if (claimed.outcome !== 'claimed') throw new Error('expected claim');

    await expect(
      harness.service.recover(
        'session',
        'team-1',
        claimed.claim.inviteId,
        issued.value.invitation.revision + 1,
      ),
    ).resolves.toMatchObject({
      outcome: 'available',
      value: {
        outcome: 'resolved',
        membershipChanged: true,
        invitation: { status: 'redeemed' },
      },
    });
  });
});

function createHarness(
  role: 'owner' | 'member',
  memberships?: EnsureClaimedTeamInvitationMembership,
) {
  const records = new InMemoryInvitationSecurityRepository();
  const lifecycle = createTeamInvitationSecurityComposition({
    codes: createNodeInvitationCodeSecurity({
      keyId: 'invitation-v1',
      pepper: new Uint8Array(32).fill(31),
    }),
    records,
    audit: { async publish() {} },
  });
  const tokens = new NodeSecurityTokenService();
  const sessions = {
    async resolveBrowserAuthority(token: string | undefined) {
      if (!token) return undefined;
      return {
        kind: 'browser',
        sessionId: 'session-1',
        principalId: 'owner-1',
        memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
        systemPermissions: [],
      } as const;
    },
  } as Pick<AdminSecurityApplicationService, 'resolveBrowserAuthority'>;
  return {
    records,
    lifecycle,
    service: new InvitationAdministrationService(
      sessions as AdminSecurityApplicationService,
      lifecycle,
      tokens,
      () => new Date(now),
      memberships,
    ),
  };
}
