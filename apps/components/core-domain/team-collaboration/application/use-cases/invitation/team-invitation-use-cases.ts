import {
  defaultTeamInvitationExpiryPolicy,
  isTeamInvitationStuck,
  projectTeamInvitation,
  teamInvitationClaimed,
  teamInvitationExpired,
  teamInvitationIssued,
  teamInvitationRedeemed,
  teamInvitationRevoked,
  teamInvitationRotated,
  InvitationExpiredError,
  type TeamInvitation,
  type TeamInvitationDecision,
  type TeamInvitationExpiryPolicy,
} from '../../../domain/invitation/index.js';
import type {
  ClaimTeamInvitation,
  IssueTeamInvitation,
  ReconcileStuckTeamInvitations,
  RedeemTeamInvitation,
  RevokeTeamInvitation,
  RotateTeamInvitation,
} from '../../ports/inbound/team-invitation.js';
import type {
  TeamInvitationDirectory,
  TeamMembershipDirectory,
  TeamUserDirectory,
} from '../../ports/outbound/team-directory.js';
import type { EventPublisher } from '../../ports/outbound/event-publisher.js';
import {
  TeamInvitationIdentityConflictError,
  TeamInvitationNotFoundError,
} from './team-invitation-errors.js';

interface InvitationUseCaseDependencies {
  readonly invitations: TeamInvitationDirectory;
  readonly events?: EventPublisher;
}

export function createIssueTeamInvitationUseCase(
  dependencies: InvitationUseCaseDependencies,
  expiryPolicy: TeamInvitationExpiryPolicy = defaultTeamInvitationExpiryPolicy,
): IssueTeamInvitation {
  return {
    async conduct(input) {
      const existing = await dependencies.invitations.findInvitationById(input.inviteId);
      if (existing) {
        if (!sameInvitationIntent(existing, input)) {
          throw new TeamInvitationIdentityConflictError(input.inviteId);
        }
        return projectTeamInvitation(existing);
      }

      const decision = teamInvitationIssued(input, expiryPolicy.expiresAt(input.createdAt));
      const saved = await persistDecision(decision, dependencies);
      return projectTeamInvitation(saved);
    },
  };
}

export function createRevokeTeamInvitationUseCase(
  dependencies: InvitationUseCaseDependencies,
): RevokeTeamInvitation {
  return {
    async conduct(input) {
      const invitation = await requireInvitation(dependencies.invitations, input.inviteId);
      const decision = teamInvitationRevoked(invitation, input.revokedAt, input.revokedBy);
      return projectTeamInvitation(await persistDecision(decision, dependencies));
    },
  };
}

export function createRotateTeamInvitationUseCase(
  dependencies: InvitationUseCaseDependencies,
  expiryPolicy: TeamInvitationExpiryPolicy = defaultTeamInvitationExpiryPolicy,
): RotateTeamInvitation {
  return {
    async conduct(input) {
      const invitation = await requireInvitation(dependencies.invitations, input.inviteId);
      const decision = teamInvitationRotated(
        invitation,
        input.rotatedAt,
        input.rotatedBy,
        expiryPolicy.expiresAt(input.rotatedAt),
      );
      return projectTeamInvitation(await persistDecision(decision, dependencies));
    },
  };
}

export function createClaimTeamInvitationUseCase(
  dependencies: InvitationUseCaseDependencies,
): ClaimTeamInvitation {
  return {
    async conduct(input) {
      const invitation = await requireInvitation(dependencies.invitations, input.inviteId);
      const expiryDecision = teamInvitationExpired(invitation, input.claimedAt);
      if (expiryDecision.invitation.status === 'expired') {
        await persistDecision(expiryDecision, dependencies);
        throw new InvitationExpiredError(invitation.inviteId);
      }

      const decision = teamInvitationClaimed(invitation, input.claimedAt);
      return projectTeamInvitation(await persistDecision(decision, dependencies));
    },
  };
}

interface RedeemTeamInvitationDependencies extends InvitationUseCaseDependencies {
  readonly users: TeamUserDirectory;
  readonly memberships: TeamMembershipDirectory;
}

export function createRedeemTeamInvitationUseCase(
  dependencies: RedeemTeamInvitationDependencies,
): RedeemTeamInvitation {
  return {
    async conduct(input) {
      const invitation = await requireInvitation(dependencies.invitations, input.inviteId);
      if (invitation.status === 'redeemed') {
        return projectTeamInvitation(invitation);
      }
      const decision = teamInvitationRedeemed(invitation, input.redeemedAt);

      await dependencies.users.upsertUser({
        userId: invitation.prospectiveUserId,
        displayName: invitation.displayName,
      });
      await dependencies.memberships.upsertMembership({
        teamId: invitation.teamId,
        userId: invitation.prospectiveUserId,
        role: invitation.role,
        title: invitation.title,
        enrolledAt: input.redeemedAt,
      });
      return projectTeamInvitation(await persistDecision(decision, dependencies));
    },
  };
}

export function createReconcileStuckTeamInvitationsUseCase(
  dependencies: Pick<InvitationUseCaseDependencies, 'invitations'>,
): ReconcileStuckTeamInvitations {
  return {
    async conduct(input) {
      const redeeming = await dependencies.invitations.findInvitationsByStatus('redeeming');
      return {
        invitations: redeeming
          .filter(invitation =>
            isTeamInvitationStuck(invitation, input.evaluatedAt, input.stuckAfterMs),
          )
          .map(projectTeamInvitation),
      };
    },
  };
}

async function requireInvitation(
  invitations: TeamInvitationDirectory,
  inviteId: string,
): Promise<TeamInvitation> {
  const invitation = await invitations.findInvitationById(inviteId);
  if (!invitation) throw new TeamInvitationNotFoundError(inviteId);
  return invitation;
}

async function persistDecision(
  decision: TeamInvitationDecision,
  dependencies: InvitationUseCaseDependencies,
): Promise<TeamInvitation> {
  const saved =
    decision.events.length === 0
      ? decision.invitation
      : await dependencies.invitations.upsertInvitation(decision.invitation);
  for (const event of decision.events) {
    await dependencies.events?.publish(event);
  }
  return saved;
}

function sameInvitationIntent(
  invitation: TeamInvitation,
  input: Parameters<IssueTeamInvitation['conduct']>[0],
): boolean {
  return (
    invitation.teamId === input.teamId &&
    invitation.prospectiveUserId === input.prospectiveUserId &&
    invitation.displayName === input.displayName &&
    invitation.role === input.role &&
    invitation.title === input.title &&
    invitation.createdBy === input.createdBy &&
    invitation.createdAt.getTime() === input.createdAt.getTime()
  );
}
