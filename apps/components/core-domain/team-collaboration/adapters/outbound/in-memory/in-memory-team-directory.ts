import type { TeamInvitation, TeamInvitationStatus } from '../../../domain/invitation/index.js';
import type {
  TeamDirectoryMembershipRecord,
  TeamDirectoryProjectRecord,
  TeamDirectoryTeamRecord,
  TeamDirectoryUserRecord,
  TeamInvitationDirectory,
  TeamMembershipDirectory,
  TeamProjectDirectory,
  TeamRecordDirectory,
  TeamUserDirectory,
} from '../../../application/ports/outbound/team-directory.js';

export class InMemoryTeamDirectory
  implements
    TeamUserDirectory,
    TeamRecordDirectory,
    TeamMembershipDirectory,
    TeamProjectDirectory,
    TeamInvitationDirectory
{
  private readonly users = new Map<string, TeamDirectoryUserRecord>();
  private readonly teams = new Map<string, TeamDirectoryTeamRecord>();
  private readonly memberships = new Map<string, TeamDirectoryMembershipRecord>();
  private readonly projects = new Map<string, TeamDirectoryProjectRecord>();
  private readonly invitations = new Map<string, TeamInvitation>();

  async findUserById(userId: string): Promise<TeamDirectoryUserRecord | undefined> {
    return this.users.get(userId);
  }

  async upsertUser(record: TeamDirectoryUserRecord): Promise<TeamDirectoryUserRecord> {
    this.users.set(record.userId, record);
    return record;
  }

  async findTeamById(teamId: string): Promise<TeamDirectoryTeamRecord | undefined> {
    return this.teams.get(teamId);
  }

  async upsertTeam(record: TeamDirectoryTeamRecord): Promise<TeamDirectoryTeamRecord> {
    this.teams.set(record.teamId, record);
    return record;
  }

  async findMembership(
    teamId: string,
    userId: string,
  ): Promise<TeamDirectoryMembershipRecord | undefined> {
    return this.memberships.get(membershipKey(teamId, userId));
  }

  async upsertMembership(
    record: TeamDirectoryMembershipRecord,
  ): Promise<TeamDirectoryMembershipRecord> {
    this.memberships.set(membershipKey(record.teamId, record.userId), record);
    return record;
  }

  async findProjectById(projectId: string): Promise<TeamDirectoryProjectRecord | undefined> {
    return this.projects.get(projectId);
  }

  async upsertProject(record: TeamDirectoryProjectRecord): Promise<TeamDirectoryProjectRecord> {
    this.projects.set(record.projectId, record);
    return record;
  }

  async findInvitationById(inviteId: string): Promise<TeamInvitation | undefined> {
    return this.invitations.get(inviteId);
  }

  async findInvitationsByStatus(status: TeamInvitationStatus): Promise<readonly TeamInvitation[]> {
    return [...this.invitations.values()].filter(invitation => invitation.status === status);
  }

  async upsertInvitation(invitation: TeamInvitation): Promise<TeamInvitation> {
    this.invitations.set(invitation.inviteId, invitation);
    return invitation;
  }
}

function membershipKey(teamId: string, userId: string): string {
  return `${teamId}\u0000${userId}`;
}
