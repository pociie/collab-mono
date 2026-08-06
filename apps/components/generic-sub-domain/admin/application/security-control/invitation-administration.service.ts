import type {
  EnsureClaimedTeamInvitationMembership,
  TeamInvitationAccessView,
  TeamInvitationSecurityLifecycle,
} from '@collab/feature-team-collaboration/inbound';
import type { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import type {
  IssueInvitationRequestDto,
  InvitationRecoveryResultDto,
  OneTimeInvitationCodeDto,
  TeamInvitationAdministrationItemDto,
  TeamInvitationsAdministrationDto,
} from './security-http.contracts.js';
import type { AdminSecurityApplicationService } from './admin-security-application.service.js';
import { authorizeTeamScope } from './request-authority.js';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1_000;
const STUCK_REDEMPTION_AFTER_MS = 10 * 60 * 1_000;

export type InvitationAdministrationFailure =
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'invalid'
  | 'conflict'
  | 'unavailable';

export type InvitationAdministrationResult<T> =
  | { readonly outcome: 'available'; readonly value: T }
  | { readonly outcome: InvitationAdministrationFailure };

export class InvitationAdministrationService {
  constructor(
    private readonly sessions: AdminSecurityApplicationService,
    private readonly invitations: TeamInvitationSecurityLifecycle,
    private readonly tokens: NodeSecurityTokenService,
    private readonly now: () => Date = () => new Date(),
    private readonly memberships?: EnsureClaimedTeamInvitationMembership,
  ) {}

  async list(
    sessionToken: string | undefined,
    teamId: string,
  ): Promise<InvitationAdministrationResult<TeamInvitationsAdministrationDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    try {
      const evaluatedAt = this.now();
      const listed = await this.invitations.listByTeam.conduct({ teamId });
      return {
        outcome: 'available',
        value: {
          teamId,
          evaluatedAt: evaluatedAt.toISOString(),
          items: listed.invitations.map(invitation => project(invitation, evaluatedAt)),
        },
      };
    } catch {
      return { outcome: 'unavailable' };
    }
  }

  async issue(
    sessionToken: string | undefined,
    teamId: string,
    input: IssueInvitationRequestDto,
  ): Promise<InvitationAdministrationResult<OneTimeInvitationCodeDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    const normalized = normalizeIssue(input);
    if (!normalized) return { outcome: 'invalid' };

    try {
      const issuedAt = this.now();
      const issued = await this.invitations.issue.conduct({
        inviteId: this.tokens.issueIdentifier('invitation'),
        teamId,
        ...normalized,
        issuedAt,
        expiresAt: new Date(issuedAt.getTime() + INVITATION_TTL_MS),
        issuedBy: authority.principalId,
      });
      return {
        outcome: 'available',
        value: {
          code: issued.code,
          invitation: project(issued.invitation, issuedAt),
        },
      };
    } catch {
      return { outcome: 'conflict' };
    }
  }

  async rotate(
    sessionToken: string | undefined,
    teamId: string,
    inviteId: string,
    expectedRevision: number,
  ): Promise<InvitationAdministrationResult<OneTimeInvitationCodeDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    const current = await this.currentForTeam(inviteId, teamId, expectedRevision);
    if (current.outcome !== 'available') return current;

    try {
      const rotatedAt = this.now();
      const rotated = await this.invitations.rotate.conduct({
        inviteId,
        rotatedAt,
        expiresAt: new Date(rotatedAt.getTime() + INVITATION_TTL_MS),
        rotatedBy: authority.principalId,
      });
      return {
        outcome: 'available',
        value: {
          code: rotated.code,
          invitation: project(rotated.invitation, rotatedAt),
        },
      };
    } catch {
      return { outcome: 'conflict' };
    }
  }

  async revoke(
    sessionToken: string | undefined,
    teamId: string,
    inviteId: string,
    expectedRevision: number,
  ): Promise<InvitationAdministrationResult<TeamInvitationAdministrationItemDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    const current = await this.currentForTeam(inviteId, teamId, expectedRevision);
    if (current.outcome !== 'available') return current;

    try {
      const revokedAt = this.now();
      const revoked = await this.invitations.revoke.conduct({
        inviteId,
        revokedAt,
        revokedBy: authority.principalId,
      });
      return { outcome: 'available', value: project(revoked, revokedAt) };
    } catch {
      return { outcome: 'conflict' };
    }
  }

  async recover(
    sessionToken: string | undefined,
    teamId: string,
    inviteId: string,
    expectedRevision: number,
  ): Promise<InvitationAdministrationResult<InvitationRecoveryResultDto>> {
    const authority = await this.ownerAuthority(sessionToken, teamId);
    if (authority.outcome !== 'available') return authority;
    const current = await this.currentForTeam(inviteId, teamId, expectedRevision);
    if (current.outcome !== 'available') return current;
    if (current.value.status !== 'redeeming' || !this.memberships) {
      return { outcome: 'conflict' };
    }

    try {
      const resumed = await this.invitations.resumeByInviteId.conduct({ inviteId });
      if (resumed.outcome !== 'claimed') return { outcome: 'conflict' };
      const membership = await this.memberships.conduct({ claim: resumed.claim });
      if (!membership.ok) {
        return {
          outcome: 'available',
          value: {
            invitation: project(current.value, this.now()),
            membershipChanged: false,
            outcome: membership.retryable ? 'still-reconciling' : 'manual-review',
          },
        };
      }

      const completedAt = this.now();
      const completed = await this.invitations.complete.conduct({
        redemptionId: resumed.claim.redemptionId,
        redeemedAt: completedAt,
      });
      return {
        outcome: 'available',
        value: {
          invitation: project(completed, completedAt),
          membershipChanged:
            membership.receipt.user !== 'matched' || membership.receipt.membership !== 'matched',
          outcome: 'resolved',
        },
      };
    } catch {
      return { outcome: 'unavailable' };
    }
  }

  private async ownerAuthority(
    sessionToken: string | undefined,
    teamId: string,
  ): Promise<
    | { readonly outcome: 'available'; readonly principalId: string }
    | { readonly outcome: 'unauthenticated' | 'forbidden' | 'not-found' }
  > {
    const authority = await this.sessions.resolveBrowserAuthority(sessionToken);
    const decision = authorizeTeamScope(
      authority ?? { kind: 'public' },
      teamId,
      'owner',
      'team:write',
    );
    if (!decision.allowed) return { outcome: decision.reason };
    return { outcome: 'available', principalId: decision.principalId };
  }

  private async currentForTeam(
    inviteId: string,
    teamId: string,
    expectedRevision: number,
  ): Promise<InvitationAdministrationResult<TeamInvitationAccessView>> {
    if (
      !safeIdentifier(inviteId) ||
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1
    ) {
      return { outcome: 'invalid' };
    }
    try {
      const current = await this.invitations.read.conduct({ inviteId });
      if (!current || current.teamId !== teamId) return { outcome: 'not-found' };
      if (current.revision !== expectedRevision) return { outcome: 'conflict' };
      return { outcome: 'available', value: current };
    } catch {
      return { outcome: 'unavailable' };
    }
  }
}

function normalizeIssue(input: IssueInvitationRequestDto):
  | {
      readonly prospectiveUserId: string;
      readonly displayName: string;
      readonly role: 'member' | 'observer';
      readonly title?: string;
    }
  | undefined {
  const prospectiveUserId = input.prospectiveUserId?.trim();
  const displayName = input.displayName?.trim();
  const title = input.title?.trim();
  if (
    !prospectiveUserId ||
    !displayName ||
    !safeIdentifier(prospectiveUserId) ||
    !safeText(displayName) ||
    (input.role !== 'member' && input.role !== 'observer') ||
    (title !== undefined && !safeText(title))
  ) {
    return undefined;
  }
  return {
    prospectiveUserId,
    displayName,
    role: input.role,
    ...(title ? { title } : {}),
  };
}

function project(
  invitation: TeamInvitationAccessView,
  evaluatedAt: Date,
): TeamInvitationAdministrationItemDto {
  const effectivelyExpired =
    invitation.status === 'pending' && Date.parse(invitation.expiresAt) <= evaluatedAt.getTime();
  const status = effectivelyExpired ? 'expired' : invitation.status;
  const allowedActions =
    status === 'pending'
      ? (['rotate', 'revoke'] as const)
      : status === 'redeeming'
        ? (['recover', 'revoke'] as const)
        : [];
  const reconciliationState =
    status === 'redeeming' &&
    invitation.claimedAt &&
    evaluatedAt.getTime() - Date.parse(invitation.claimedAt) >= STUCK_REDEMPTION_AFTER_MS
      ? 'stuck'
      : 'in-progress';
  return {
    inviteId: invitation.inviteId,
    prospectiveUserId: invitation.prospectiveUserId,
    displayName: invitation.displayName,
    ...(invitation.title ? { title: invitation.title } : {}),
    role: invitation.role,
    status,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.issuedAt,
    revision: invitation.revision,
    allowedActions,
    ...(status === 'redeeming'
      ? {
          reconciliation: {
            state: reconciliationState,
            retryable: true,
          },
        }
      : {}),
  };
}

function safeIdentifier(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && !hasControlCharacter(value);
}

function safeText(value: string): boolean {
  return safeIdentifier(value);
}

function hasControlCharacter(value: string): boolean {
  return [...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}
