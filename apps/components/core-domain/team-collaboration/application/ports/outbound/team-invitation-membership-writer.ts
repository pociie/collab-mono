import type { TeamInvitationAccessRole } from '../inbound/team-invitation-security.js';

export interface ClaimedTeamInvitationMembershipIntent {
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationAccessRole;
  readonly title?: string;
  readonly enrolledAt: string;
}

export type TeamInvitationMembershipWriteOutcome = 'created' | 'matched' | 'reconciled';

export interface TeamInvitationMembershipWriteSuccess {
  readonly ok: true;
  readonly user: TeamInvitationMembershipWriteOutcome;
  readonly membership: TeamInvitationMembershipWriteOutcome;
}

export type TeamInvitationMembershipWriteFailureCode =
  | 'invalid-binding'
  | 'conflict'
  | 'unavailable'
  | 'unknown-create-outcome';

export interface TeamInvitationMembershipWriteFailure {
  readonly ok: false;
  readonly failureCode: TeamInvitationMembershipWriteFailureCode;
  readonly retryable: boolean;
  readonly reconciliationRequired: boolean;
}

export type TeamInvitationMembershipWriteResult =
  | TeamInvitationMembershipWriteSuccess
  | TeamInvitationMembershipWriteFailure;

export interface TeamInvitationMembershipWriter {
  ensurePresent(
    intent: ClaimedTeamInvitationMembershipIntent,
  ): Promise<TeamInvitationMembershipWriteResult>;
}

export interface TeamInvitationMembershipReceiptDigester {
  digest(canonicalReceipt: string): Promise<string>;
}
