import type { TeamInvitationRedemptionClaim } from './team-invitation-security.js';

export type TeamInvitationMembershipPresenceOutcome = 'created' | 'matched' | 'reconciled';

export interface EnsureClaimedTeamInvitationMembershipInput {
  /**
   * Protected immutable intent returned by claim/resume. Callers must not
   * reconstruct this data from request parameters or a second invitation store.
   */
  readonly claim: TeamInvitationRedemptionClaim;
}

export interface TeamInvitationMembershipPresenceReceipt {
  readonly version: 1;
  readonly receiptId: string;
  readonly disposition: 'present';
  readonly user: TeamInvitationMembershipPresenceOutcome;
  readonly membership: TeamInvitationMembershipPresenceOutcome;
}

export interface TeamInvitationMembershipPresenceSuccess {
  readonly ok: true;
  readonly receipt: TeamInvitationMembershipPresenceReceipt;
}

export type TeamInvitationMembershipPresenceFailureCode =
  | 'invalid-input'
  | 'invalid-binding'
  | 'conflict'
  | 'unavailable'
  | 'unknown-create-outcome'
  | 'internal';

export interface TeamInvitationMembershipPresenceFailure {
  readonly ok: false;
  readonly failureCode: TeamInvitationMembershipPresenceFailureCode;
  readonly retryable: boolean;
  /**
   * True once either provider create may have happened. The invitation must
   * remain redeeming until this collaboration is retried or reconciled.
   */
  readonly reconciliationRequired: boolean;
}

export type EnsureClaimedTeamInvitationMembershipResult =
  | TeamInvitationMembershipPresenceSuccess
  | TeamInvitationMembershipPresenceFailure;

/**
 * Protected provider-neutral collaboration. A coordinator calls this after
 * claim/resume and before completing invitation security or issuing a session.
 */
export interface EnsureClaimedTeamInvitationMembership {
  conduct(
    input: EnsureClaimedTeamInvitationMembershipInput,
  ): Promise<EnsureClaimedTeamInvitationMembershipResult>;
}
