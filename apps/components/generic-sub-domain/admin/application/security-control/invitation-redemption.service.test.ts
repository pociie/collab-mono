import type {
  EnsureClaimedTeamInvitationMembership,
  TeamInvitationSecurityLifecycle,
} from '../../../../core-domain/team-collaboration/inbound.js';
import { describe, expect, it, vi } from 'vitest';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import type { InvitationRedemptionRateLimit } from './invitation-redemption-rate-limiter.js';
import { InvitationRedemptionService } from './invitation-redemption.service.js';
import type { InvitationSessionHandoffService } from './invitation-session-handoff.service.js';

const at = new Date('2026-07-28T00:00:00.000Z');

describe('InvitationRedemptionService', () => {
  it('orders claim, protected handoff, durable membership, completion, then session projection', async () => {
    const calls: string[] = [];
    const invitations = invitationLifecycle(calls);
    const memberships: EnsureClaimedTeamInvitationMembership = {
      async conduct() {
        calls.push('membership');
        return {
          ok: true,
          receipt: {
            version: 1,
            receiptId: 'team-invitation-membership-v1-safe',
            disposition: 'present',
            user: 'created',
            membership: 'created',
          },
        };
      },
    };
    const sessions = {
      async readSession() {
        calls.push('session:user-1');
        return {
          authenticated: true,
          user: { userId: 'user-1', displayName: 'Member', activeTeamIds: ['team-1'] },
          memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
          capabilities: { system: [], teams: [] },
          expiresAt: '2026-07-29T00:00:00.000Z',
        };
      },
    } as Pick<AdminSecurityApplicationService, 'readSession'>;
    const service = new InvitationRedemptionService(
      invitations,
      memberships,
      sessions as AdminSecurityApplicationService,
      handoffService(calls),
      allowRateLimit(),
      () => new Date(at),
    );

    const result = await service.redeem('  tiv1_selector_secret  ', 'client-1');

    expect(result).toMatchObject({ outcome: 'accepted' });
    expect(calls).toEqual([
      'claim:tiv1_selector_secret',
      'handoff',
      'membership',
      'complete:redemption-1',
      'session:user-1',
    ]);
  });

  it('uses the same failure result for limits, malformed codes, claim rejection, and writes', async () => {
    const blockedClaim = vi.fn();
    const blocked = new InvitationRedemptionService(
      invitationLifecycle([], blockedClaim),
      successfulMembership(),
      sessionsThatMustNotRun(),
      handoffService([]),
      { consume: () => false },
      () => new Date(at),
    );
    await expect(blocked.redeem('tiv1_selector_secret', 'client-1')).resolves.toEqual({
      outcome: 'failed',
    });
    expect(blockedClaim).not.toHaveBeenCalled();

    const unavailable = invitationLifecycle([]);
    unavailable.claim.conduct = vi.fn(async () => ({
      outcome: 'unavailable' as const,
      code: 'INVITATION_UNAVAILABLE' as const,
    }));
    const rejected = new InvitationRedemptionService(
      unavailable,
      successfulMembership(),
      sessionsThatMustNotRun(),
      handoffService([]),
      allowRateLimit(),
      () => new Date(at),
    );
    await expect(rejected.redeem('tiv1_selector_secret', 'client-1')).resolves.toEqual({
      outcome: 'failed',
    });

    const failedMembership: EnsureClaimedTeamInvitationMembership = {
      async conduct() {
        return {
          ok: false,
          failureCode: 'unavailable',
          retryable: true,
          reconciliationRequired: true,
        };
      },
    };
    const writeFailure = new InvitationRedemptionService(
      invitationLifecycle([]),
      failedMembership,
      sessionsThatMustNotRun(),
      handoffService([]),
      allowRateLimit(),
      () => new Date(at),
    );
    await expect(writeFailure.redeem('tiv1_selector_secret', 'client-1')).resolves.toEqual({
      outcome: 'failed',
    });
  });
});

function invitationLifecycle(
  calls: string[],
  claimSpy: () => void = vi.fn(),
): TeamInvitationSecurityLifecycle {
  return {
    claim: {
      async conduct(input) {
        calls.push(`claim:${input.code}`);
        claimSpy();
        return {
          outcome: 'claimed',
          claim: {
            redemptionId: 'redemption-1',
            inviteId: 'invite-1',
            teamId: 'team-1',
            prospectiveUserId: 'user-1',
            displayName: 'Member',
            role: 'member',
            claimedAt: at.toISOString(),
          },
        };
      },
    },
    complete: {
      async conduct(input) {
        calls.push(`complete:${input.redemptionId}`);
        return invitationView('redeemed');
      },
    },
    issue: { conduct: vi.fn() },
    rotate: { conduct: vi.fn() },
    revoke: { conduct: vi.fn() },
    resume: { conduct: vi.fn() },
    resumeByInviteId: { conduct: vi.fn() },
    reconcileStuck: { conduct: vi.fn() },
    read: { conduct: vi.fn() },
    listByTeam: { conduct: vi.fn() },
  };
}

function invitationView(status: 'redeemed') {
  return {
    inviteId: 'invite-1',
    teamId: 'team-1',
    prospectiveUserId: 'user-1',
    displayName: 'Member',
    role: 'member' as const,
    status,
    issuedAt: at.toISOString(),
    expiresAt: '2026-08-04T00:00:00.000Z',
    revision: 3,
  };
}

function successfulMembership(): EnsureClaimedTeamInvitationMembership {
  return {
    async conduct() {
      return {
        ok: true,
        receipt: {
          version: 1,
          receiptId: 'team-invitation-membership-v1-safe',
          disposition: 'present',
          user: 'matched',
          membership: 'matched',
        },
      };
    },
  };
}

function sessionsThatMustNotRun(): AdminSecurityApplicationService {
  return {
    readSession: vi.fn(() => {
      throw new Error('session must not be issued');
    }),
  } as unknown as AdminSecurityApplicationService;
}

function handoffService(calls: string[]): InvitationSessionHandoffService {
  return {
    read: vi.fn(() => undefined),
    prepare: vi.fn((_code, claim) => {
      calls.push('handoff');
      return {
        redemptionId: claim.redemptionId,
        principalId: claim.prospectiveUserId,
        claim,
        token: 'opaque-session',
        session: {
          sessionId: 'session-1',
          principalId: claim.prospectiveUserId,
          issuedAt: at.toISOString(),
          expiresAt: '2026-07-29T00:00:00.000Z',
        },
      };
    }),
  } as unknown as InvitationSessionHandoffService;
}

function allowRateLimit(): InvitationRedemptionRateLimit {
  return { consume: () => true };
}
