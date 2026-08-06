import type {
  ClaimTeamInvitationByCodeResult,
  TeamInvitationAccessView,
  TeamInvitationClaimed,
  TeamInvitationSecurityLifecycle,
  TeamInvitationUnavailable,
} from '../../ports/inbound/team-invitation-security.js';
import type { InvitationCodeSecurity } from '../../ports/outbound/invitation-code-security.js';
import type {
  InvitationSecurityAuditEvent,
  InvitationSecurityAuditPublisher,
  InvitationVerificationFailureCause,
} from '../../ports/outbound/invitation-security-audit.js';
import type {
  InvitationSecurityRecord,
  InvitationSecurityRepository,
} from '../../ports/outbound/invitation-security-repository.js';
import {
  InvitationRedemptionUnavailableError,
  InvitationSecurityStateConflictError,
} from './team-invitation-security-errors.js';

export interface TeamInvitationSecurityLifecycleDependencies {
  readonly codes: InvitationCodeSecurity;
  readonly records: InvitationSecurityRepository;
  readonly audit: InvitationSecurityAuditPublisher;
}

const unavailable = (): TeamInvitationUnavailable => ({
  outcome: 'unavailable',
  code: 'INVITATION_UNAVAILABLE',
});

export function createTeamInvitationSecurityLifecycle(
  dependencies: TeamInvitationSecurityLifecycleDependencies,
): TeamInvitationSecurityLifecycle {
  return {
    issue: {
      async conduct(input) {
        assertFutureExpiry(input.issuedAt, input.expiresAt);
        const issued = await dependencies.codes.issueCode();
        const record: InvitationSecurityRecord = {
          inviteId: input.inviteId,
          teamId: input.teamId,
          prospectiveUserId: input.prospectiveUserId,
          displayName: input.displayName,
          role: input.role,
          title: input.title,
          protectedCode: issued.protectedCode,
          status: 'pending',
          issuedAt: copyDate(input.issuedAt),
          expiresAt: copyDate(input.expiresAt),
          issuedBy: input.issuedBy,
          revision: 1,
        };
        if (!(await dependencies.records.insert(record))) {
          throw new InvitationSecurityStateConflictError();
        }
        await publishAudit(dependencies.audit, {
          action: 'issued',
          occurredAt: input.issuedAt,
          inviteId: input.inviteId,
          teamId: input.teamId,
          actorId: input.issuedBy,
        });
        return {
          code: issued.code,
          invitation: project(record),
        };
      },
    },

    rotate: {
      async conduct(input) {
        assertFutureExpiry(input.rotatedAt, input.expiresAt);
        const current = await requireRecord(dependencies.records, input.inviteId);
        if (current.status !== 'pending') {
          throw new InvitationSecurityStateConflictError();
        }

        const issued = await dependencies.codes.issueCode();
        const next: InvitationSecurityRecord = {
          ...current,
          protectedCode: issued.protectedCode,
          expiresAt: copyDate(input.expiresAt),
          rotatedAt: copyDate(input.rotatedAt),
          rotatedBy: input.rotatedBy,
          revision: current.revision + 1,
        };
        if (!(await dependencies.records.compareAndSet(current.inviteId, current.revision, next))) {
          throw new InvitationSecurityStateConflictError();
        }
        await publishAudit(dependencies.audit, {
          action: 'rotated',
          occurredAt: input.rotatedAt,
          inviteId: current.inviteId,
          teamId: current.teamId,
          actorId: input.rotatedBy,
        });
        return {
          code: issued.code,
          invitation: project(next),
        };
      },
    },

    revoke: {
      async conduct(input) {
        const current = await requireRecord(dependencies.records, input.inviteId);
        if (current.status === 'revoked') return project(current);
        if (current.status !== 'pending' && current.status !== 'redeeming') {
          throw new InvitationSecurityStateConflictError();
        }

        const next: InvitationSecurityRecord = {
          ...current,
          status: 'revoked',
          revokedAt: copyDate(input.revokedAt),
          revokedBy: input.revokedBy,
          revision: current.revision + 1,
        };
        if (!(await dependencies.records.compareAndSet(current.inviteId, current.revision, next))) {
          throw new InvitationSecurityStateConflictError();
        }
        await publishAudit(dependencies.audit, {
          action: 'revoked',
          occurredAt: input.revokedAt,
          inviteId: current.inviteId,
          teamId: current.teamId,
          actorId: input.revokedBy,
          redemptionId: current.redemptionId,
        });
        return project(next);
      },
    },

    claim: {
      async conduct(input): Promise<ClaimTeamInvitationByCodeResult> {
        const codePrefix = dependencies.codes.readCodePrefix(input.code);
        const current = codePrefix
          ? await dependencies.records.findByCodePrefix(codePrefix)
          : undefined;
        const matches = await dependencies.codes.matches(input.code, current?.protectedCode);

        if (!current) {
          await publishVerificationFailure(dependencies.audit, input.claimedAt, 'not_found');
          return unavailable();
        }
        if (!matches) {
          await publishVerificationFailure(
            dependencies.audit,
            input.claimedAt,
            'code_mismatch',
            current,
          );
          return unavailable();
        }
        if (input.claimedAt.getTime() >= current.expiresAt.getTime()) {
          await expireIfPending(current, input.claimedAt, dependencies);
          await publishVerificationFailure(dependencies.audit, input.claimedAt, 'expired', current);
          return unavailable();
        }
        if (current.status !== 'pending') {
          await publishVerificationFailure(
            dependencies.audit,
            input.claimedAt,
            'not_pending',
            current,
          );
          return unavailable();
        }

        const redemptionId = await dependencies.codes.issueRedemptionId();
        const next: InvitationSecurityRecord = {
          ...current,
          status: 'redeeming',
          redemptionId,
          claimedAt: copyDate(input.claimedAt),
          revision: current.revision + 1,
        };
        if (!(await dependencies.records.compareAndSet(current.inviteId, current.revision, next))) {
          await publishVerificationFailure(
            dependencies.audit,
            input.claimedAt,
            'claim_conflict',
            current,
          );
          return unavailable();
        }

        await publishAudit(dependencies.audit, {
          action: 'claimed',
          occurredAt: input.claimedAt,
          inviteId: current.inviteId,
          teamId: current.teamId,
          redemptionId,
        });
        return claimed(next);
      },
    },

    resume: {
      async conduct(input) {
        const record = await dependencies.records.findByRedemptionId(input.redemptionId);
        if (!record || record.status !== 'redeeming') return unavailable();
        return claimed(record);
      },
    },

    resumeByInviteId: {
      async conduct(input) {
        const record = await dependencies.records.findByInviteId(input.inviteId);
        if (!record || record.status !== 'redeeming') return unavailable();
        return claimed(record);
      },
    },

    complete: {
      async conduct(input) {
        const current = await dependencies.records.findByRedemptionId(input.redemptionId);
        if (!current) throw new InvitationRedemptionUnavailableError();
        if (current.status === 'redeemed') return project(current);
        if (current.status !== 'redeeming') {
          throw new InvitationRedemptionUnavailableError();
        }

        const next: InvitationSecurityRecord = {
          ...current,
          status: 'redeemed',
          redeemedAt: copyDate(input.redeemedAt),
          revision: current.revision + 1,
        };
        if (!(await dependencies.records.compareAndSet(current.inviteId, current.revision, next))) {
          const latest = await dependencies.records.findByRedemptionId(input.redemptionId);
          if (latest?.status === 'redeemed') return project(latest);
          throw new InvitationRedemptionUnavailableError();
        }
        await publishAudit(dependencies.audit, {
          action: 'redeemed',
          occurredAt: input.redeemedAt,
          inviteId: current.inviteId,
          teamId: current.teamId,
          redemptionId: input.redemptionId,
        });
        return project(next);
      },
    },

    reconcileStuck: {
      async conduct(input) {
        if (!Number.isFinite(input.stuckAfterMs) || input.stuckAfterMs < 0) {
          throw new InvitationSecurityStateConflictError();
        }
        const threshold = new Date(input.evaluatedAt.getTime() - input.stuckAfterMs);
        const records = await dependencies.records.findRedeemingBefore(threshold);
        for (const record of records) {
          await publishAudit(dependencies.audit, {
            action: 'stuck_redemption_detected',
            occurredAt: input.evaluatedAt,
            inviteId: record.inviteId,
            teamId: record.teamId,
            redemptionId: record.redemptionId,
          });
        }
        return {
          redemptions: records.flatMap(record => {
            if (!record.redemptionId || !record.claimedAt) return [];
            return [
              {
                redemptionId: record.redemptionId,
                inviteId: record.inviteId,
                teamId: record.teamId,
                claimedAt: record.claimedAt.toISOString(),
                recovery: 'resume_or_revoke' as const,
              },
            ];
          }),
        };
      },
    },

    read: {
      async conduct(input) {
        const record = await dependencies.records.findByInviteId(input.inviteId);
        return record ? project(record) : undefined;
      },
    },

    listByTeam: {
      async conduct(input) {
        const records = await dependencies.records.listByTeam(input.teamId);
        return {
          invitations: records.map(project),
        };
      },
    },
  };
}

async function expireIfPending(
  current: InvitationSecurityRecord,
  evaluatedAt: Date,
  dependencies: TeamInvitationSecurityLifecycleDependencies,
): Promise<void> {
  if (current.status !== 'pending') return;
  const expired: InvitationSecurityRecord = {
    ...current,
    status: 'expired',
    revision: current.revision + 1,
  };
  await dependencies.records.compareAndSet(current.inviteId, current.revision, expired);
}

async function requireRecord(
  records: InvitationSecurityRepository,
  inviteId: string,
): Promise<InvitationSecurityRecord> {
  const record = await records.findByInviteId(inviteId);
  if (!record) throw new InvitationSecurityStateConflictError();
  return record;
}

function assertFutureExpiry(occurredAt: Date, expiresAt: Date): void {
  if (
    !Number.isFinite(occurredAt.getTime()) ||
    !Number.isFinite(expiresAt.getTime()) ||
    expiresAt.getTime() <= occurredAt.getTime()
  ) {
    throw new InvitationSecurityStateConflictError();
  }
}

function project(record: InvitationSecurityRecord): TeamInvitationAccessView {
  return {
    inviteId: record.inviteId,
    teamId: record.teamId,
    prospectiveUserId: record.prospectiveUserId,
    displayName: record.displayName,
    role: record.role,
    title: record.title,
    status: record.status,
    issuedAt: record.issuedAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
    ...(record.claimedAt ? { claimedAt: record.claimedAt.toISOString() } : {}),
    revision: record.revision,
  };
}

function claimed(record: InvitationSecurityRecord): TeamInvitationClaimed {
  if (!record.redemptionId || !record.claimedAt) {
    throw new InvitationRedemptionUnavailableError();
  }
  return {
    outcome: 'claimed',
    claim: {
      redemptionId: record.redemptionId,
      inviteId: record.inviteId,
      teamId: record.teamId,
      prospectiveUserId: record.prospectiveUserId,
      displayName: record.displayName,
      role: record.role,
      title: record.title,
      claimedAt: record.claimedAt.toISOString(),
    },
  };
}

async function publishVerificationFailure(
  audit: InvitationSecurityAuditPublisher,
  occurredAt: Date,
  failureCause: InvitationVerificationFailureCause,
  record?: InvitationSecurityRecord,
): Promise<void> {
  await publishAudit(audit, {
    action: 'verification_failed',
    occurredAt,
    inviteId: record?.inviteId,
    teamId: record?.teamId,
    failureCause,
  });
}

async function publishAudit(
  audit: InvitationSecurityAuditPublisher,
  event: InvitationSecurityAuditEvent,
): Promise<void> {
  await audit.publish({
    ...event,
    occurredAt: copyDate(event.occurredAt),
  });
}

function copyDate(value: Date): Date {
  return new Date(value.getTime());
}
