export class TeamInvitationNotFoundError extends Error {
  constructor(readonly inviteId: string) {
    super(`Team invitation not found: ${inviteId}`);
    this.name = 'TeamInvitationNotFoundError';
  }
}

export class TeamInvitationIdentityConflictError extends Error {
  constructor(readonly inviteId: string) {
    super(`Team invitation identifier is already used with different intent: ${inviteId}`);
    this.name = 'TeamInvitationIdentityConflictError';
  }
}
