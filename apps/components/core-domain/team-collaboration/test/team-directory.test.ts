import { describe, expect, it } from 'vitest';
import { InMemoryTeamDirectory } from '../adapters/outbound/in-memory/in-memory-team-directory.js';
import {
  createTeamInvitationExpiryPolicy,
  teamInvitationIssued,
} from '../domain/invitation/index.js';

describe('InMemoryTeamDirectory idempotent contracts', () => {
  it('upserts users, teams, memberships, and projects by stable ID', async () => {
    const directory = new InMemoryTeamDirectory();
    await directory.upsertUser({ userId: 'user-1', displayName: 'Before' });
    await directory.upsertUser({ userId: 'user-1', displayName: 'After' });
    await directory.upsertTeam({
      teamId: 'team-1',
      name: 'Before',
      handle: 'BEF',
      status: 'active',
    });
    await directory.upsertTeam({
      teamId: 'team-1',
      name: 'After',
      handle: 'AFT',
      status: 'active',
    });
    await directory.upsertMembership({
      teamId: 'team-1',
      userId: 'user-1',
      role: 'member',
      enrolledAt: new Date('2026-07-27T00:00:00.000Z'),
    });
    await directory.upsertMembership({
      teamId: 'team-1',
      userId: 'user-1',
      role: 'observer',
      enrolledAt: new Date('2026-07-27T00:00:00.000Z'),
    });
    await directory.upsertProject({
      projectId: 'project-1',
      teamId: 'team-1',
      name: 'Before',
      status: 'active',
      activeWorkAreaIds: [],
    });
    await directory.upsertProject({
      projectId: 'project-1',
      teamId: 'team-1',
      name: 'After',
      status: 'active',
      activeWorkAreaIds: ['engineering'],
    });

    await expect(directory.findUserById('user-1')).resolves.toMatchObject({
      displayName: 'After',
    });
    await expect(directory.findTeamById('team-1')).resolves.toMatchObject({
      name: 'After',
    });
    await expect(directory.findMembership('team-1', 'user-1')).resolves.toMatchObject({
      role: 'observer',
    });
    await expect(directory.findProjectById('project-1')).resolves.toMatchObject({
      name: 'After',
      activeWorkAreaIds: ['engineering'],
    });
  });

  it('upserts invitation records by inviteId without duplicate rows', async () => {
    const directory = new InMemoryTeamDirectory();
    const createdAt = new Date('2026-07-27T00:00:00.000Z');
    const pending = teamInvitationIssued(
      {
        inviteId: 'invite-1',
        teamId: 'team-1',
        prospectiveUserId: 'user-2',
        displayName: 'Invitee',
        role: 'member',
        createdBy: 'owner-1',
        createdAt,
      },
      createTeamInvitationExpiryPolicy().expiresAt(createdAt),
    ).invitation;
    await directory.upsertInvitation(pending);
    await directory.upsertInvitation({ ...pending, displayName: 'Updated' });

    await expect(directory.findInvitationById('invite-1')).resolves.toMatchObject({
      displayName: 'Updated',
    });
    await expect(directory.findInvitationsByStatus('pending')).resolves.toHaveLength(1);
  });
});
