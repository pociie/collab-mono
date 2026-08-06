import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TEAM_INVITATION_TTL_MS,
  InvitationExpiredError,
  InvitationInvalidTransitionError,
  InvitationOwnerRoleNotAllowedError,
  createTeamInvitationExpiryPolicy,
  isTeamInvitationStuck,
  teamInvitationClaimed,
  teamInvitationExpired,
  teamInvitationIssued,
  teamInvitationRedeemed,
  teamInvitationRevoked,
  teamInvitationRotated,
  type TeamInvitation,
} from '../domain/invitation/index.js';

const createdAt = new Date('2026-07-27T00:00:00.000Z');

describe('TeamInvitation domain', () => {
  it('issues a pending invitation with the pure default seven-day policy', () => {
    const policy = createTeamInvitationExpiryPolicy();
    const decision = teamInvitationIssued(invitationInput(), policy.expiresAt(createdAt));

    expect(decision.invitation).toMatchObject({
      inviteId: 'invite-1',
      role: 'member',
      status: 'pending',
      revision: 1,
    });
    expect(decision.invitation.expiresAt.getTime() - decision.invitation.createdAt.getTime()).toBe(
      DEFAULT_TEAM_INVITATION_TTL_MS,
    );
    expect(decision.events).toEqual([
      expect.objectContaining({
        kind: 'TeamInvitationIssued',
        inviteId: 'invite-1',
        prospectiveUserId: 'user-2',
      }),
    ]);
  });

  it('rejects owner invitations to preserve owner enrollment policy', () => {
    const input = { ...invitationInput(), role: 'owner' as const };
    expect(() =>
      teamInvitationIssued(input, createTeamInvitationExpiryPolicy().expiresAt(createdAt)),
    ).toThrow(InvitationOwnerRoleNotAllowedError);
  });

  it('claims and redeems once while duplicate retries are idempotent', () => {
    const pending = pendingInvitation();
    const claimedAt = new Date('2026-07-28T00:00:00.000Z');
    const claimed = teamInvitationClaimed(pending, claimedAt);
    const duplicateClaim = teamInvitationClaimed(claimed.invitation, claimedAt);
    const redeemedAt = new Date('2026-07-28T00:01:00.000Z');
    const redeemed = teamInvitationRedeemed(claimed.invitation, redeemedAt);
    const duplicateRedeem = teamInvitationRedeemed(redeemed.invitation, redeemedAt);

    expect(claimed.invitation).toMatchObject({ status: 'redeeming', revision: 2 });
    expect(claimed.events[0]?.kind).toBe('TeamInvitationClaimed');
    expect(duplicateClaim.invitation).toBe(claimed.invitation);
    expect(duplicateClaim.events).toEqual([]);
    expect(() =>
      teamInvitationClaimed(claimed.invitation, new Date('2026-07-28T00:00:01.000Z')),
    ).toThrow(InvitationInvalidTransitionError);
    expect(redeemed.invitation).toMatchObject({ status: 'redeemed', revision: 3 });
    expect(redeemed.events[0]?.kind).toBe('TeamInvitationRedeemed');
    expect(duplicateRedeem.invitation).toBe(redeemed.invitation);
    expect(duplicateRedeem.events).toEqual([]);
  });

  it('expires a pending invitation and rejects a late claim', () => {
    const pending = pendingInvitation();
    const expiresAt = pending.expiresAt;
    const expired = teamInvitationExpired(pending, expiresAt);

    expect(expired.invitation).toMatchObject({ status: 'expired', revision: 2 });
    expect(expired.events[0]?.kind).toBe('TeamInvitationExpired');
    expect(() => teamInvitationClaimed(pending, expiresAt)).toThrow(InvitationExpiredError);
    expect(teamInvitationExpired(expired.invitation, expiresAt).events).toEqual([]);
  });

  it('revokes pending or redeeming invitations and rejects terminal transitions', () => {
    const revokedAt = new Date('2026-07-28T00:00:00.000Z');
    const revoked = teamInvitationRevoked(pendingInvitation(), revokedAt, 'owner-1');

    expect(revoked.invitation).toMatchObject({ status: 'revoked', revision: 2 });
    expect(teamInvitationRevoked(revoked.invitation, revokedAt, 'owner-1').events).toEqual([]);
    expect(() => teamInvitationRedeemed(revoked.invitation, revokedAt)).toThrow(
      InvitationInvalidTransitionError,
    );
    expect(() =>
      teamInvitationRotated(revoked.invitation, revokedAt, 'owner-1', future(revokedAt)),
    ).toThrow(InvitationInvalidTransitionError);
  });

  it('rotates only pending invitations and treats the same rotation as a retry', () => {
    const rotatedAt = new Date('2026-07-29T00:00:00.000Z');
    const expiresAt = future(rotatedAt);
    const rotated = teamInvitationRotated(pendingInvitation(), rotatedAt, 'owner-1', expiresAt);
    const duplicate = teamInvitationRotated(rotated.invitation, rotatedAt, 'owner-1', expiresAt);

    expect(rotated.invitation).toMatchObject({
      revision: 2,
      rotatedAt,
      rotatedBy: 'owner-1',
      expiresAt,
    });
    expect(rotated.events[0]?.kind).toBe('TeamInvitationRotated');
    expect(duplicate.invitation).toBe(rotated.invitation);
    expect(duplicate.events).toEqual([]);

    const differentActor = teamInvitationRotated(
      rotated.invitation,
      rotatedAt,
      'owner-2',
      expiresAt,
    );
    expect(differentActor.invitation).toMatchObject({ revision: 3, rotatedBy: 'owner-2' });
    expect(differentActor.events[0]).toMatchObject({
      kind: 'TeamInvitationRotated',
      rotatedBy: 'owner-2',
    });
  });

  it('detects only redeeming invitations older than the injected threshold', () => {
    const claimedAt = new Date('2026-07-28T00:00:00.000Z');
    const redeeming = teamInvitationClaimed(pendingInvitation(), claimedAt).invitation;

    expect(
      isTeamInvitationStuck(redeeming, new Date('2026-07-28T00:09:59.999Z'), 10 * 60 * 1_000),
    ).toBe(false);
    expect(
      isTeamInvitationStuck(redeeming, new Date('2026-07-28T00:10:00.000Z'), 10 * 60 * 1_000),
    ).toBe(true);
    expect(isTeamInvitationStuck(pendingInvitation(), future(createdAt), 0)).toBe(false);
  });
});

function invitationInput() {
  return {
    inviteId: 'invite-1',
    teamId: 'team-1',
    prospectiveUserId: 'user-2',
    displayName: 'Invitee',
    role: 'member' as const,
    title: 'Engineer',
    createdBy: 'owner-1',
    createdAt,
  };
}

function pendingInvitation(): TeamInvitation {
  return teamInvitationIssued(
    invitationInput(),
    createTeamInvitationExpiryPolicy().expiresAt(createdAt),
  ).invitation;
}

function future(from: Date): Date {
  return new Date(from.getTime() + DEFAULT_TEAM_INVITATION_TTL_MS);
}
