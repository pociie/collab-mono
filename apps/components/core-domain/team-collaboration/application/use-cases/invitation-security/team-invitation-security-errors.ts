export class InvitationSecurityStateConflictError extends Error {
  constructor() {
    super('Invitation security state cannot accept this operation');
    this.name = 'InvitationSecurityStateConflictError';
  }
}

export class InvitationRedemptionUnavailableError extends Error {
  constructor() {
    super('Invitation redemption is unavailable');
    this.name = 'InvitationRedemptionUnavailableError';
  }
}
