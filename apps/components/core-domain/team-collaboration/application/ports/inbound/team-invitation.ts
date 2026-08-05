import type { TeamInvitationRole } from '../../../domain/invitation/team-invitation.js';
import type { TeamInvitationReadModel } from '../../../domain/invitation/team-invitation-read-model.js';

export type {
  TeamInvitationRole,
  TeamInvitationStatus,
} from '../../../domain/invitation/team-invitation.js';

export interface IssueTeamInvitationInput {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationRole | 'owner';
  readonly title?: string;
  readonly createdBy: string;
  readonly createdAt: Date;
}

export interface IssueTeamInvitation {
  conduct(input: IssueTeamInvitationInput): Promise<TeamInvitationReadModel>;
}

export interface RevokeTeamInvitationInput {
  readonly inviteId: string;
  readonly revokedAt: Date;
  readonly revokedBy: string;
}

export interface RevokeTeamInvitation {
  conduct(input: RevokeTeamInvitationInput): Promise<TeamInvitationReadModel>;
}

export interface RotateTeamInvitationInput {
  readonly inviteId: string;
  readonly rotatedAt: Date;
  readonly rotatedBy: string;
}

export interface RotateTeamInvitation {
  conduct(input: RotateTeamInvitationInput): Promise<TeamInvitationReadModel>;
}

export interface ClaimTeamInvitationInput {
  readonly inviteId: string;
  readonly claimedAt: Date;
}

export interface ClaimTeamInvitation {
  conduct(input: ClaimTeamInvitationInput): Promise<TeamInvitationReadModel>;
}

export interface RedeemTeamInvitationInput {
  readonly inviteId: string;
  readonly redeemedAt: Date;
}

export interface RedeemTeamInvitation {
  conduct(input: RedeemTeamInvitationInput): Promise<TeamInvitationReadModel>;
}

export interface ReconcileStuckTeamInvitationsInput {
  readonly evaluatedAt: Date;
  readonly stuckAfterMs: number;
}

export interface ReconcileStuckTeamInvitationsResult {
  readonly invitations: readonly TeamInvitationReadModel[];
}

export interface ReconcileStuckTeamInvitations {
  conduct(input: ReconcileStuckTeamInvitationsInput): Promise<ReconcileStuckTeamInvitationsResult>;
}
