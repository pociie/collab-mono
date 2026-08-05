export type InvitationSecurityAuditAction =
  | 'issued'
  | 'rotated'
  | 'revoked'
  | 'claimed'
  | 'redeemed'
  | 'verification_failed'
  | 'stuck_redemption_detected';

export type InvitationVerificationFailureCause =
  | 'not_found'
  | 'code_mismatch'
  | 'expired'
  | 'not_pending'
  | 'claim_conflict';

/**
 * Protected evidence for an authorized audit sink. It deliberately excludes
 * plaintext codes, code prefixes, digests, and pepper/key material.
 */
export interface InvitationSecurityAuditEvent {
  readonly action: InvitationSecurityAuditAction;
  readonly occurredAt: Date;
  readonly inviteId?: string;
  readonly teamId?: string;
  readonly actorId?: string;
  readonly redemptionId?: string;
  readonly failureCause?: InvitationVerificationFailureCause;
}

export interface InvitationSecurityAuditPublisher {
  publish(event: InvitationSecurityAuditEvent): Promise<void>;
}
