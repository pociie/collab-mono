import { describe, expect, it } from 'vitest';
import { InMemoryTeamDirectory } from '../adapters/outbound/in-memory/in-memory-team-directory.js';
import {
  TeamInvitationIdentityConflictError,
  createClaimTeamInvitationUseCase,
  createIssueTeamInvitationUseCase,
  createReconcileStuckTeamInvitationsUseCase,
  createRedeemTeamInvitationUseCase,
  createRevokeTeamInvitationUseCase,
  createRotateTeamInvitationUseCase,
} from '../application/use-cases/invitation/index.js';
import type {
  EventPublisher,
  TeamDomainEvent,
} from '../application/ports/outbound/event-publisher.js';
import { InvitationExpiredError } from '../domain/invitation/index.js';

const createdAt = new Date('2026-07-27T00:00:00.000Z');

describe('Team invitation application capabilities', () => {
  it('issues by stable ID and makes an exact duplicate retry idempotent', async () => {
    const harness = createHarness();
    const issue = createIssueTeamInvitationUseCase(harness.dependencies);

    const first = await issue.conduct(issueInput());
    const duplicate = await issue.conduct(issueInput());

    expect(duplicate).toEqual(first);
    expect(harness.events.map(event => event.kind)).toEqual(['TeamInvitationIssued']);
    await expect(
      issue.conduct({ ...issueInput(), prospectiveUserId: 'different-user' }),
    ).rejects.toBeInstanceOf(TeamInvitationIdentityConflictError);
    await expect(
      issue.conduct({
        ...issueInput(),
        createdAt: new Date('2026-07-27T00:00:01.000Z'),
      }),
    ).rejects.toBeInstanceOf(TeamInvitationIdentityConflictError);
  });

  it('supports revoke and rotate capabilities without secret material', async () => {
    const harness = createHarness();
    await createIssueTeamInvitationUseCase(harness.dependencies).conduct(issueInput());
    const rotate = createRotateTeamInvitationUseCase(harness.dependencies);
    const rotatedAt = new Date('2026-07-28T00:00:00.000Z');

    const rotated = await rotate.conduct({
      inviteId: 'invite-1',
      rotatedAt,
      rotatedBy: 'owner-1',
    });
    const duplicateRotation = await rotate.conduct({
      inviteId: 'invite-1',
      rotatedAt,
      rotatedBy: 'owner-1',
    });
    const revoked = await createRevokeTeamInvitationUseCase(harness.dependencies).conduct({
      inviteId: 'invite-1',
      revokedAt: new Date('2026-07-28T00:01:00.000Z'),
      revokedBy: 'owner-1',
    });

    expect(rotated.status).toBe('pending');
    expect(duplicateRotation.revision).toBe(rotated.revision);
    expect(revoked.status).toBe('revoked');
    expect(harness.events.map(event => event.kind)).toEqual([
      'TeamInvitationIssued',
      'TeamInvitationRotated',
      'TeamInvitationRevoked',
    ]);
  });

  it('expires and persists a late claim before returning a domain error', async () => {
    const harness = createHarness();
    const issued = await createIssueTeamInvitationUseCase(harness.dependencies).conduct(
      issueInput(),
    );

    await expect(
      createClaimTeamInvitationUseCase(harness.dependencies).conduct({
        inviteId: issued.inviteId,
        claimedAt: new Date(issued.expiresAt),
      }),
    ).rejects.toBeInstanceOf(InvitationExpiredError);

    await expect(harness.directory.findInvitationById(issued.inviteId)).resolves.toMatchObject({
      status: 'expired',
    });
    expect(harness.events.map(event => event.kind)).toEqual([
      'TeamInvitationIssued',
      'TeamInvitationExpired',
    ]);
  });

  it('resumes redemption through idempotent user and membership upserts', async () => {
    const harness = createHarness();
    await createIssueTeamInvitationUseCase(harness.dependencies).conduct(issueInput());
    const claim = createClaimTeamInvitationUseCase(harness.dependencies);
    await claim.conduct({
      inviteId: 'invite-1',
      claimedAt: new Date('2026-07-28T00:00:00.000Z'),
    });

    const redeem = createRedeemTeamInvitationUseCase({
      ...harness.dependencies,
      users: harness.directory,
      memberships: harness.directory,
    });
    const redeemedAt = new Date('2026-07-28T00:01:00.000Z');
    const first = await redeem.conduct({ inviteId: 'invite-1', redeemedAt });
    const userAfterFirst = await harness.directory.findUserById('user-2');
    const membershipAfterFirst = await harness.directory.findMembership('team-1', 'user-2');
    const duplicate = await redeem.conduct({
      inviteId: 'invite-1',
      redeemedAt: new Date('2026-07-28T01:01:00.000Z'),
    });

    expect(first.status).toBe('redeemed');
    expect(duplicate).toEqual(first);
    const userAfterDuplicate = await harness.directory.findUserById('user-2');
    const membershipAfterDuplicate = await harness.directory.findMembership('team-1', 'user-2');
    expect(userAfterDuplicate).toBe(userAfterFirst);
    expect(membershipAfterDuplicate).toBe(membershipAfterFirst);
    expect(userAfterDuplicate).toEqual({
      userId: 'user-2',
      displayName: 'Invitee',
    });
    expect(membershipAfterDuplicate).toMatchObject({
      teamId: 'team-1',
      userId: 'user-2',
      role: 'observer',
      title: 'Reviewer',
      enrolledAt: redeemedAt,
    });
    expect(harness.events.map(event => event.kind)).toEqual([
      'TeamInvitationIssued',
      'TeamInvitationClaimed',
      'TeamInvitationRedeemed',
    ]);
  });

  it('retries a partial redeem from redeeming before marking the invitation redeemed', async () => {
    const harness = createHarness();
    await createIssueTeamInvitationUseCase(harness.dependencies).conduct(issueInput());
    await createClaimTeamInvitationUseCase(harness.dependencies).conduct({
      inviteId: 'invite-1',
      claimedAt: new Date('2026-07-28T00:00:00.000Z'),
    });

    let membershipAttempts = 0;
    const redeem = createRedeemTeamInvitationUseCase({
      ...harness.dependencies,
      users: harness.directory,
      memberships: {
        findMembership: (teamId, userId) => harness.directory.findMembership(teamId, userId),
        async upsertMembership(record) {
          membershipAttempts += 1;
          if (membershipAttempts === 1) throw new Error('simulated partial failure');
          return harness.directory.upsertMembership(record);
        },
      },
    });
    const redeemedAt = new Date('2026-07-28T00:01:00.000Z');

    await expect(redeem.conduct({ inviteId: 'invite-1', redeemedAt })).rejects.toThrow(
      'simulated partial failure',
    );
    await expect(harness.directory.findInvitationById('invite-1')).resolves.toMatchObject({
      status: 'redeeming',
    });
    await expect(harness.directory.findUserById('user-2')).resolves.toEqual({
      userId: 'user-2',
      displayName: 'Invitee',
    });

    await expect(redeem.conduct({ inviteId: 'invite-1', redeemedAt })).resolves.toMatchObject({
      status: 'redeemed',
    });
    expect(membershipAttempts).toBe(2);
    await expect(harness.directory.findMembership('team-1', 'user-2')).resolves.toMatchObject({
      enrolledAt: redeemedAt,
    });
  });

  it('reports stuck redeeming records without mutating their state', async () => {
    const harness = createHarness();
    const issue = createIssueTeamInvitationUseCase(harness.dependencies);
    const claim = createClaimTeamInvitationUseCase(harness.dependencies);

    await issue.conduct(issueInput());
    await claim.conduct({
      inviteId: 'invite-1',
      claimedAt: new Date('2026-07-28T00:00:00.000Z'),
    });
    await issue.conduct({ ...issueInput(), inviteId: 'invite-2' });
    await claim.conduct({
      inviteId: 'invite-2',
      claimedAt: new Date('2026-07-28T00:09:00.000Z'),
    });

    const result = await createReconcileStuckTeamInvitationsUseCase({
      invitations: harness.directory,
    }).conduct({
      evaluatedAt: new Date('2026-07-28T00:10:00.000Z'),
      stuckAfterMs: 5 * 60 * 1_000,
    });

    expect(result.invitations.map(invitation => invitation.inviteId)).toEqual(['invite-1']);
    await expect(harness.directory.findInvitationById('invite-1')).resolves.toMatchObject({
      status: 'redeeming',
    });
  });
});

function createHarness() {
  const directory = new InMemoryTeamDirectory();
  const events: TeamDomainEvent[] = [];
  const eventPublisher: EventPublisher = {
    async publish(event) {
      events.push(event);
    },
  };
  return {
    directory,
    events,
    dependencies: {
      invitations: directory,
      events: eventPublisher,
    },
  };
}

function issueInput() {
  return {
    inviteId: 'invite-1',
    teamId: 'team-1',
    prospectiveUserId: 'user-2',
    displayName: 'Invitee',
    role: 'observer' as const,
    title: 'Reviewer',
    createdBy: 'owner-1',
    createdAt,
  };
}
