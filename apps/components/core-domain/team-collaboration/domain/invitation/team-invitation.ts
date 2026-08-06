export type TeamInvitationRole = 'member' | 'observer';

export type TeamInvitationStatus = 'pending' | 'redeeming' | 'redeemed' | 'revoked' | 'expired';

export interface TeamInvitation {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationRole;
  readonly title?: string;
  readonly status: TeamInvitationStatus;
  readonly expiresAt: Date;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly claimedAt?: Date;
  readonly redeemedAt?: Date;
  readonly revokedAt?: Date;
  readonly rotatedAt?: Date;
  readonly rotatedBy?: string;
  readonly revision: number;
}

export type TeamInvitationAction = 'revoke' | 'rotate' | 'claim' | 'redeem';

export type TeamInvitationEvent =
  | {
      readonly kind: 'TeamInvitationIssued';
      readonly inviteId: string;
      readonly teamId: string;
      readonly prospectiveUserId: string;
      readonly role: TeamInvitationRole;
      readonly createdBy: string;
      readonly occurredAt: Date;
    }
  | {
      readonly kind: 'TeamInvitationRevoked';
      readonly inviteId: string;
      readonly teamId: string;
      readonly revokedBy: string;
      readonly occurredAt: Date;
    }
  | {
      readonly kind: 'TeamInvitationRotated';
      readonly inviteId: string;
      readonly teamId: string;
      readonly rotatedBy: string;
      readonly occurredAt: Date;
    }
  | {
      readonly kind: 'TeamInvitationClaimed';
      readonly inviteId: string;
      readonly teamId: string;
      readonly prospectiveUserId: string;
      readonly occurredAt: Date;
    }
  | {
      readonly kind: 'TeamInvitationRedeemed';
      readonly inviteId: string;
      readonly teamId: string;
      readonly prospectiveUserId: string;
      readonly occurredAt: Date;
    }
  | {
      readonly kind: 'TeamInvitationExpired';
      readonly inviteId: string;
      readonly teamId: string;
      readonly occurredAt: Date;
    };

export interface TeamInvitationDecision {
  readonly invitation: TeamInvitation;
  readonly events: readonly TeamInvitationEvent[];
}

export interface IssueTeamInvitationInput {
  readonly inviteId: string;
  readonly teamId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly role: TeamInvitationRole | 'owner';
  readonly title?: string;
  readonly createdBy: string;
  readonly createdAt: Date;
}

export class InvitationOwnerRoleNotAllowedError extends Error {
  constructor() {
    super('Team owner invitations are not allowed');
    this.name = 'InvitationOwnerRoleNotAllowedError';
  }
}

export class InvitationInvalidTransitionError extends Error {
  constructor(
    readonly inviteId: string,
    readonly status: TeamInvitationStatus,
    readonly action: TeamInvitationAction,
  ) {
    super(`Cannot ${action} invitation ${inviteId} from ${status}`);
    this.name = 'InvitationInvalidTransitionError';
  }
}

export class InvitationExpiredError extends Error {
  constructor(readonly inviteId: string) {
    super(`Invitation expired: ${inviteId}`);
    this.name = 'InvitationExpiredError';
  }
}

export class InvitationExpiryMustBeFutureError extends Error {
  constructor() {
    super('Invitation expiry must be later than its creation time');
    this.name = 'InvitationExpiryMustBeFutureError';
  }
}

export function teamInvitationIssued(
  input: IssueTeamInvitationInput,
  expiresAt: Date,
): TeamInvitationDecision {
  if (input.role === 'owner') throw new InvitationOwnerRoleNotAllowedError();
  if (expiresAt.getTime() <= input.createdAt.getTime()) {
    throw new InvitationExpiryMustBeFutureError();
  }

  const invitation: TeamInvitation = {
    inviteId: input.inviteId,
    teamId: input.teamId,
    prospectiveUserId: input.prospectiveUserId,
    displayName: input.displayName,
    role: input.role,
    title: input.title,
    status: 'pending',
    expiresAt: copyDate(expiresAt),
    createdBy: input.createdBy,
    createdAt: copyDate(input.createdAt),
    revision: 1,
  };

  return {
    invitation,
    events: [
      {
        kind: 'TeamInvitationIssued',
        inviteId: invitation.inviteId,
        teamId: invitation.teamId,
        prospectiveUserId: invitation.prospectiveUserId,
        role: invitation.role,
        createdBy: invitation.createdBy,
        occurredAt: copyDate(invitation.createdAt),
      },
    ],
  };
}

export function teamInvitationRevoked(
  invitation: TeamInvitation,
  revokedAt: Date,
  revokedBy: string,
): TeamInvitationDecision {
  if (invitation.status === 'revoked') return unchanged(invitation);
  if (invitation.status !== 'pending' && invitation.status !== 'redeeming') {
    throw new InvitationInvalidTransitionError(invitation.inviteId, invitation.status, 'revoke');
  }

  return changed(
    {
      ...invitation,
      status: 'revoked',
      revokedAt: copyDate(revokedAt),
      revision: invitation.revision + 1,
    },
    {
      kind: 'TeamInvitationRevoked',
      inviteId: invitation.inviteId,
      teamId: invitation.teamId,
      revokedBy,
      occurredAt: copyDate(revokedAt),
    },
  );
}

export function teamInvitationRotated(
  invitation: TeamInvitation,
  rotatedAt: Date,
  rotatedBy: string,
  expiresAt: Date,
): TeamInvitationDecision {
  if (
    invitation.status === 'pending' &&
    invitation.rotatedAt?.getTime() === rotatedAt.getTime() &&
    invitation.rotatedBy === rotatedBy &&
    invitation.expiresAt.getTime() === expiresAt.getTime()
  ) {
    return unchanged(invitation);
  }
  if (invitation.status !== 'pending') {
    throw new InvitationInvalidTransitionError(invitation.inviteId, invitation.status, 'rotate');
  }
  if (expiresAt.getTime() <= rotatedAt.getTime()) {
    throw new InvitationExpiryMustBeFutureError();
  }

  return changed(
    {
      ...invitation,
      expiresAt: copyDate(expiresAt),
      rotatedAt: copyDate(rotatedAt),
      rotatedBy,
      revision: invitation.revision + 1,
    },
    {
      kind: 'TeamInvitationRotated',
      inviteId: invitation.inviteId,
      teamId: invitation.teamId,
      rotatedBy,
      occurredAt: copyDate(rotatedAt),
    },
  );
}

export function teamInvitationExpired(
  invitation: TeamInvitation,
  evaluatedAt: Date,
): TeamInvitationDecision {
  if (invitation.status === 'expired') return unchanged(invitation);
  if (invitation.status !== 'pending' || evaluatedAt.getTime() < invitation.expiresAt.getTime()) {
    return unchanged(invitation);
  }

  return changed(
    {
      ...invitation,
      status: 'expired',
      revision: invitation.revision + 1,
    },
    {
      kind: 'TeamInvitationExpired',
      inviteId: invitation.inviteId,
      teamId: invitation.teamId,
      occurredAt: copyDate(evaluatedAt),
    },
  );
}

export function teamInvitationClaimed(
  invitation: TeamInvitation,
  claimedAt: Date,
): TeamInvitationDecision {
  if (
    invitation.status === 'redeeming' &&
    invitation.claimedAt?.getTime() === claimedAt.getTime()
  ) {
    return unchanged(invitation);
  }
  if (invitation.status !== 'pending') {
    throw new InvitationInvalidTransitionError(invitation.inviteId, invitation.status, 'claim');
  }
  if (claimedAt.getTime() >= invitation.expiresAt.getTime()) {
    throw new InvitationExpiredError(invitation.inviteId);
  }

  return changed(
    {
      ...invitation,
      status: 'redeeming',
      claimedAt: copyDate(claimedAt),
      revision: invitation.revision + 1,
    },
    {
      kind: 'TeamInvitationClaimed',
      inviteId: invitation.inviteId,
      teamId: invitation.teamId,
      prospectiveUserId: invitation.prospectiveUserId,
      occurredAt: copyDate(claimedAt),
    },
  );
}

export function teamInvitationRedeemed(
  invitation: TeamInvitation,
  redeemedAt: Date,
): TeamInvitationDecision {
  if (invitation.status === 'redeemed') return unchanged(invitation);
  if (invitation.status !== 'redeeming') {
    throw new InvitationInvalidTransitionError(invitation.inviteId, invitation.status, 'redeem');
  }

  return changed(
    {
      ...invitation,
      status: 'redeemed',
      redeemedAt: copyDate(redeemedAt),
      revision: invitation.revision + 1,
    },
    {
      kind: 'TeamInvitationRedeemed',
      inviteId: invitation.inviteId,
      teamId: invitation.teamId,
      prospectiveUserId: invitation.prospectiveUserId,
      occurredAt: copyDate(redeemedAt),
    },
  );
}

export function isTeamInvitationStuck(
  invitation: TeamInvitation,
  evaluatedAt: Date,
  stuckAfterMs: number,
): boolean {
  if (invitation.status !== 'redeeming' || !invitation.claimedAt || stuckAfterMs < 0) {
    return false;
  }
  return evaluatedAt.getTime() - invitation.claimedAt.getTime() >= stuckAfterMs;
}

function changed(invitation: TeamInvitation, event: TeamInvitationEvent): TeamInvitationDecision {
  return { invitation, events: [event] };
}

function unchanged(invitation: TeamInvitation): TeamInvitationDecision {
  return { invitation, events: [] };
}

function copyDate(value: Date): Date {
  return new Date(value.getTime());
}
