export type TeamInvitationAccessStatus =
  | 'pending'
  | 'redeeming'
  | 'redeemed'
  | 'revoked'
  | 'expired';

export type TeamInvitationAccessRole = 'member' | 'observer';

export interface TeamInvitationAccessView {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationAccessRole;
  readonly title?: string;
  readonly status: TeamInvitationAccessStatus;
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly claimedAt?: string;
  readonly revision: number;
}

export interface IssueTeamInvitationAccessInput {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationAccessRole;
  readonly title?: string;
  readonly issuedAt: Date;
  readonly expiresAt: Date;
  readonly issuedBy: string;
}

export interface IssuedTeamInvitationAccess {
  /**
   * The only issue-time copy of the plaintext code. Callers must display or
   * deliver it once and must not persist, log, cache, or include it in a URL.
   */
  readonly code: string;
  readonly invitation: TeamInvitationAccessView;
}

export interface IssueTeamInvitationAccess {
  conduct(input: IssueTeamInvitationAccessInput): Promise<IssuedTeamInvitationAccess>;
}

export interface RotateTeamInvitationAccessInput {
  readonly inviteId: string;
  readonly rotatedAt: Date;
  readonly expiresAt: Date;
  readonly rotatedBy: string;
}

export interface RotateTeamInvitationAccess {
  conduct(input: RotateTeamInvitationAccessInput): Promise<IssuedTeamInvitationAccess>;
}

export interface RevokeTeamInvitationAccessInput {
  readonly inviteId: string;
  readonly revokedAt: Date;
  readonly revokedBy: string;
}

export interface RevokeTeamInvitationAccess {
  conduct(input: RevokeTeamInvitationAccessInput): Promise<TeamInvitationAccessView>;
}

export interface ClaimTeamInvitationByCodeInput {
  readonly code: string;
  readonly claimedAt: Date;
}

export interface TeamInvitationRedemptionClaim {
  readonly redemptionId: string;
  readonly inviteId: string;
  readonly teamId: string;
  /**
   * Protected member intent for the redemption coordinator. Public HTTP
   * responses must not project these fields before the session is issued.
   */
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationAccessRole;
  readonly title?: string;
  readonly claimedAt: string;
}

export interface TeamInvitationClaimed {
  readonly outcome: 'claimed';
  readonly claim: TeamInvitationRedemptionClaim;
}

export interface TeamInvitationUnavailable {
  readonly outcome: 'unavailable';
  readonly code: 'INVITATION_UNAVAILABLE';
}

export type ClaimTeamInvitationByCodeResult = TeamInvitationClaimed | TeamInvitationUnavailable;

export interface ClaimTeamInvitationByCode {
  conduct(input: ClaimTeamInvitationByCodeInput): Promise<ClaimTeamInvitationByCodeResult>;
}

export interface ResumeTeamInvitationRedemptionInput {
  readonly redemptionId: string;
}

export type ResumeTeamInvitationRedemptionResult =
  | TeamInvitationClaimed
  | TeamInvitationUnavailable;

/**
 * Protected reconciliation collaboration for a runtime coordinator. This is
 * not a public-code lookup and does not make a second claimant eligible.
 */
export interface ResumeTeamInvitationRedemption {
  conduct(
    input: ResumeTeamInvitationRedemptionInput,
  ): Promise<ResumeTeamInvitationRedemptionResult>;
}

export interface ResumeTeamInvitationRedemptionByInviteInput {
  readonly inviteId: string;
}

/**
 * Protected owner-reconciliation collaboration. It never reopens public code
 * eligibility and returns a claim only while the same invitation is redeeming.
 */
export interface ResumeTeamInvitationRedemptionByInvite {
  conduct(
    input: ResumeTeamInvitationRedemptionByInviteInput,
  ): Promise<ResumeTeamInvitationRedemptionResult>;
}

export interface CompleteTeamInvitationRedemptionInput {
  readonly redemptionId: string;
  readonly redeemedAt: Date;
}

/**
 * Protected runtime collaboration. The caller must first make external team
 * membership idempotently present; only then may it durably complete the
 * invitation and issue a normal session.
 */
export interface CompleteTeamInvitationRedemption {
  conduct(input: CompleteTeamInvitationRedemptionInput): Promise<TeamInvitationAccessView>;
}

export interface ReconcileStuckTeamInvitationRedemptionsInput {
  readonly evaluatedAt: Date;
  readonly stuckAfterMs: number;
}

export interface StuckTeamInvitationRedemption {
  readonly redemptionId: string;
  readonly inviteId: string;
  readonly teamId: string;
  readonly claimedAt: string;
  readonly recovery: 'resume_or_revoke';
}

export interface ReconcileStuckTeamInvitationRedemptionsResult {
  readonly redemptions: readonly StuckTeamInvitationRedemption[];
}

export interface ReconcileStuckTeamInvitationRedemptions {
  conduct(
    input: ReconcileStuckTeamInvitationRedemptionsInput,
  ): Promise<ReconcileStuckTeamInvitationRedemptionsResult>;
}

export interface ReadTeamInvitationAccessInput {
  readonly inviteId: string;
}

export interface ReadTeamInvitationAccess {
  conduct(input: ReadTeamInvitationAccessInput): Promise<TeamInvitationAccessView | undefined>;
}

export interface ListTeamInvitationAccessInput {
  readonly teamId: string;
}

export interface ListTeamInvitationAccessResult {
  readonly invitations: readonly TeamInvitationAccessView[];
}

export interface ListTeamInvitationAccess {
  conduct(input: ListTeamInvitationAccessInput): Promise<ListTeamInvitationAccessResult>;
}

export interface TeamInvitationSecurityLifecycle {
  readonly issue: IssueTeamInvitationAccess;
  readonly rotate: RotateTeamInvitationAccess;
  readonly revoke: RevokeTeamInvitationAccess;
  readonly claim: ClaimTeamInvitationByCode;
  readonly resume: ResumeTeamInvitationRedemption;
  readonly resumeByInviteId: ResumeTeamInvitationRedemptionByInvite;
  readonly complete: CompleteTeamInvitationRedemption;
  readonly reconcileStuck: ReconcileStuckTeamInvitationRedemptions;
  readonly read: ReadTeamInvitationAccess;
  readonly listByTeam: ListTeamInvitationAccess;
}
