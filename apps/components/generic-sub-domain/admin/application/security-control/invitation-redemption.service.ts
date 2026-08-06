import type {
  EnsureClaimedTeamInvitationMembership,
  TeamInvitationSecurityLifecycle,
} from '@collab/feature-team-collaboration/inbound';
import type { AuthenticatedSessionResult } from './admin-security-application.service.js';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import type { InvitationRedemptionRateLimit } from './invitation-redemption-rate-limiter.js';
import type {
  InvitationSessionHandoff,
  InvitationSessionHandoffService,
} from './invitation-session-handoff.service.js';

const MAXIMUM_INVITATION_CODE_LENGTH = 512;

export type InvitationRedemptionResult =
  | {
      readonly outcome: 'accepted';
      readonly session: AuthenticatedSessionResult;
    }
  | { readonly outcome: 'failed' };

export class InvitationRedemptionService {
  constructor(
    private readonly invitations: TeamInvitationSecurityLifecycle,
    private readonly memberships: EnsureClaimedTeamInvitationMembership,
    private readonly sessions: AdminSecurityApplicationService,
    private readonly handoffs: InvitationSessionHandoffService,
    private readonly rateLimit: InvitationRedemptionRateLimit,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async redeem(
    codeInput: string | undefined,
    clientKey: string,
  ): Promise<InvitationRedemptionResult> {
    const attemptedAt = this.now();
    if (!this.rateLimit.consume(clientKey, attemptedAt)) return failed();
    const code = normalizeCode(codeInput);
    if (!code) return failed();

    try {
      const existing = this.handoffs.read(code, clientKey);
      if (existing) return await this.completeHandoff(existing);

      const claimed = await this.invitations.claim.conduct({
        code,
        claimedAt: attemptedAt,
      });
      if (claimed.outcome !== 'claimed') return failed();

      const handoff = this.handoffs.prepare(code, claimed.claim, clientKey);
      return handoff ? await this.completeHandoff(handoff) : failed();
    } catch {
      return failed();
    }
  }

  private async completeHandoff(
    handoff: InvitationSessionHandoff,
  ): Promise<InvitationRedemptionResult> {
    const membership = await this.memberships.conduct({ claim: handoff.claim });
    if (!membership.ok) return failed();
    await this.invitations.complete.conduct({
      redemptionId: handoff.redemptionId,
      redeemedAt: this.now(),
    });
    const projection = await this.sessions.readSession(handoff.token);
    if (!projection.authenticated || projection.user.userId !== handoff.principalId) {
      return failed();
    }
    return {
      outcome: 'accepted',
      session: {
        token: handoff.token,
        expiresAt: handoff.session.expiresAt,
        projection,
      },
    };
  }
}

function normalizeCode(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  if (
    normalized.length < 1 ||
    normalized.length > MAXIMUM_INVITATION_CODE_LENGTH ||
    hasControlCharacter(normalized)
  ) {
    return undefined;
  }
  return normalized;
}

function hasControlCharacter(value: string): boolean {
  return [...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function failed(): InvitationRedemptionResult {
  return { outcome: 'failed' };
}
