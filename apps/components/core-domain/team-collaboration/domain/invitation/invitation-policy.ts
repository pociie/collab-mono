export const DEFAULT_TEAM_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1_000;

export interface TeamInvitationExpiryPolicy {
  expiresAt(createdAt: Date): Date;
}

export function createTeamInvitationExpiryPolicy(
  ttlMs = DEFAULT_TEAM_INVITATION_TTL_MS,
): TeamInvitationExpiryPolicy {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new Error('Invitation TTL must be a positive finite duration');
  }

  return {
    expiresAt(createdAt) {
      return new Date(createdAt.getTime() + ttlMs);
    },
  };
}

export const defaultTeamInvitationExpiryPolicy = createTeamInvitationExpiryPolicy();
