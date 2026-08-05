import type {
  InvitationSecurityAuditAction,
  InvitationSecurityAuditEvent,
  InvitationSecurityAuditPublisher,
} from '@collab/feature-team-collaboration/composition';
import type { SecurityAuditEventType } from '../../../domain/security-control/index.js';
import type { ControlStore } from '../../../application/security-control/ports/control-store.js';

const EVENT_TYPES: Readonly<Record<InvitationSecurityAuditAction, SecurityAuditEventType>> = {
  issued: 'invitation-issued',
  rotated: 'invitation-rotated',
  revoked: 'invitation-revoked',
  claimed: 'invitation-claimed',
  redeemed: 'invitation-redeemed',
  verification_failed: 'invitation-verification-failed',
  stuck_redemption_detected: 'invitation-stuck-redemption-detected',
};

export interface ControlStoreInvitationSecurityAuditPublisherOptions {
  readonly store: ControlStore;
  readonly issueEventId: () => string;
}

export class ControlStoreInvitationSecurityAuditPublisher implements InvitationSecurityAuditPublisher {
  constructor(private readonly options: ControlStoreInvitationSecurityAuditPublisherOptions) {}

  async publish(event: InvitationSecurityAuditEvent): Promise<void> {
    this.options.store.transaction(transaction =>
      transaction.appendAudit({
        eventId: this.options.issueEventId(),
        type: EVENT_TYPES[event.action],
        ...(event.actorId ? { actorId: event.actorId } : {}),
        ...(event.inviteId
          ? { subjectId: event.inviteId }
          : event.redemptionId
            ? { subjectId: event.redemptionId }
            : {}),
        occurredAt: event.occurredAt.toISOString(),
      }),
    );
  }
}
