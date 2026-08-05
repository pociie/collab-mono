import type { TeamInvitationAccessStatus } from '../inbound/team-invitation-security.js';
import type { TeamInvitationAccessRole } from '../inbound/team-invitation-security.js';
import type { ProtectedInvitationCode } from './invitation-code-security.js';

export interface InvitationSecurityRecord {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationAccessRole;
  readonly title?: string;
  readonly protectedCode: ProtectedInvitationCode;
  readonly status: TeamInvitationAccessStatus;
  readonly issuedAt: Date;
  readonly expiresAt: Date;
  readonly issuedBy: string;
  readonly redemptionId?: string;
  readonly claimedAt?: Date;
  readonly redeemedAt?: Date;
  readonly revokedAt?: Date;
  readonly revokedBy?: string;
  readonly rotatedAt?: Date;
  readonly rotatedBy?: string;
  readonly revision: number;
}

/**
 * Durable implementations must make insert and compareAndSet atomic. The
 * revision CAS is the single-winner boundary for claim, rotate, revoke, and
 * redemption completion.
 */
export interface InvitationSecurityRepository {
  insert(record: InvitationSecurityRecord): Promise<boolean>;
  findByInviteId(inviteId: string): Promise<InvitationSecurityRecord | undefined>;
  findByCodePrefix(codePrefix: string): Promise<InvitationSecurityRecord | undefined>;
  findByRedemptionId(redemptionId: string): Promise<InvitationSecurityRecord | undefined>;
  listByTeam(teamId: string): Promise<readonly InvitationSecurityRecord[]>;
  findRedeemingBefore(claimedAtInclusive: Date): Promise<readonly InvitationSecurityRecord[]>;
  compareAndSet(
    inviteId: string,
    expectedRevision: number,
    next: InvitationSecurityRecord,
  ): Promise<boolean>;
}
