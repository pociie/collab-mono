import type {
  TeamInvitation,
  TeamInvitationRole,
  TeamInvitationStatus,
} from './team-invitation.js';

export interface TeamInvitationReadModel {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationRole;
  readonly title?: string;
  readonly status: TeamInvitationStatus;
  readonly expiresAt: string;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly claimedAt?: string;
  readonly redeemedAt?: string;
  readonly revokedAt?: string;
  readonly rotatedAt?: string;
  readonly rotatedBy?: string;
  readonly revision: number;
}

export function projectTeamInvitation(invitation: TeamInvitation): TeamInvitationReadModel {
  return {
    inviteId: invitation.inviteId,
    teamId: invitation.teamId,
    prospectiveUserId: invitation.prospectiveUserId,
    displayName: invitation.displayName,
    role: invitation.role,
    title: invitation.title,
    status: invitation.status,
    expiresAt: invitation.expiresAt.toISOString(),
    createdBy: invitation.createdBy,
    createdAt: invitation.createdAt.toISOString(),
    claimedAt: invitation.claimedAt?.toISOString(),
    redeemedAt: invitation.redeemedAt?.toISOString(),
    revokedAt: invitation.revokedAt?.toISOString(),
    rotatedAt: invitation.rotatedAt?.toISOString(),
    rotatedBy: invitation.rotatedBy,
    revision: invitation.revision,
  };
}
