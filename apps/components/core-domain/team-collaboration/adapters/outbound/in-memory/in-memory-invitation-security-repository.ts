import type {
  InvitationSecurityRecord,
  InvitationSecurityRepository,
} from '../../../application/ports/outbound/invitation-security-repository.js';

export class InMemoryInvitationSecurityRepository implements InvitationSecurityRepository {
  private readonly records = new Map<string, InvitationSecurityRecord>();
  private readonly codePrefixes = new Map<string, string>();
  private readonly redemptionIds = new Map<string, string>();

  async insert(record: InvitationSecurityRecord): Promise<boolean> {
    if (
      this.records.has(record.inviteId) ||
      this.codePrefixes.has(record.protectedCode.codePrefix) ||
      (record.redemptionId && this.redemptionIds.has(record.redemptionId))
    ) {
      return false;
    }
    this.store(record);
    return true;
  }

  async findByInviteId(inviteId: string): Promise<InvitationSecurityRecord | undefined> {
    return cloneOptional(this.records.get(inviteId));
  }

  async findByCodePrefix(codePrefix: string): Promise<InvitationSecurityRecord | undefined> {
    const inviteId = this.codePrefixes.get(codePrefix);
    return inviteId ? cloneOptional(this.records.get(inviteId)) : undefined;
  }

  async findByRedemptionId(redemptionId: string): Promise<InvitationSecurityRecord | undefined> {
    const inviteId = this.redemptionIds.get(redemptionId);
    return inviteId ? cloneOptional(this.records.get(inviteId)) : undefined;
  }

  async listByTeam(teamId: string): Promise<readonly InvitationSecurityRecord[]> {
    return [...this.records.values()]
      .filter(record => record.teamId === teamId)
      .sort((left, right) => {
        const byIssuedAt = right.issuedAt.getTime() - left.issuedAt.getTime();
        return byIssuedAt || left.inviteId.localeCompare(right.inviteId);
      })
      .map(clone);
  }

  async findRedeemingBefore(
    claimedAtInclusive: Date,
  ): Promise<readonly InvitationSecurityRecord[]> {
    return [...this.records.values()]
      .filter(
        record =>
          record.status === 'redeeming' &&
          record.claimedAt !== undefined &&
          record.claimedAt.getTime() <= claimedAtInclusive.getTime(),
      )
      .sort((left, right) => {
        const byClaimedAt = (left.claimedAt?.getTime() ?? 0) - (right.claimedAt?.getTime() ?? 0);
        return byClaimedAt || left.inviteId.localeCompare(right.inviteId);
      })
      .map(clone);
  }

  async compareAndSet(
    inviteId: string,
    expectedRevision: number,
    next: InvitationSecurityRecord,
  ): Promise<boolean> {
    const current = this.records.get(inviteId);
    if (
      !current ||
      current.revision !== expectedRevision ||
      next.inviteId !== inviteId ||
      next.teamId !== current.teamId ||
      next.prospectiveUserId !== current.prospectiveUserId ||
      next.displayName !== current.displayName ||
      next.role !== current.role ||
      next.title !== current.title ||
      next.revision !== expectedRevision + 1
    ) {
      return false;
    }

    const prefixOwner = this.codePrefixes.get(next.protectedCode.codePrefix);
    if (prefixOwner && prefixOwner !== inviteId) return false;
    if (next.redemptionId) {
      const redemptionOwner = this.redemptionIds.get(next.redemptionId);
      if (redemptionOwner && redemptionOwner !== inviteId) return false;
    }

    if (current.protectedCode.codePrefix !== next.protectedCode.codePrefix) {
      this.codePrefixes.delete(current.protectedCode.codePrefix);
    }
    if (current.redemptionId && current.redemptionId !== next.redemptionId) {
      this.redemptionIds.delete(current.redemptionId);
    }
    this.store(next);
    return true;
  }

  snapshot(): readonly InvitationSecurityRecord[] {
    return [...this.records.values()].map(clone);
  }

  private store(record: InvitationSecurityRecord): void {
    const stored = clone(record);
    this.records.set(stored.inviteId, stored);
    this.codePrefixes.set(stored.protectedCode.codePrefix, stored.inviteId);
    if (stored.redemptionId) {
      this.redemptionIds.set(stored.redemptionId, stored.inviteId);
    }
  }
}

function cloneOptional(
  record: InvitationSecurityRecord | undefined,
): InvitationSecurityRecord | undefined {
  return record ? clone(record) : undefined;
}

function clone(record: InvitationSecurityRecord): InvitationSecurityRecord {
  return {
    ...record,
    protectedCode: { ...record.protectedCode },
    issuedAt: new Date(record.issuedAt.getTime()),
    expiresAt: new Date(record.expiresAt.getTime()),
    claimedAt: copyOptionalDate(record.claimedAt),
    redeemedAt: copyOptionalDate(record.redeemedAt),
    revokedAt: copyOptionalDate(record.revokedAt),
    rotatedAt: copyOptionalDate(record.rotatedAt),
  };
}

function copyOptionalDate(value: Date | undefined): Date | undefined {
  return value ? new Date(value.getTime()) : undefined;
}
