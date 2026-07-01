export class CoordinationApprovalSettlement<TDecision extends { readonly kind: string }> {
  private constructor(private readonly decision: TDecision | undefined) {}

  static from<TDecision extends { readonly kind: string }>(
    decision: TDecision | undefined,
  ): CoordinationApprovalSettlement<TDecision> {
    return new CoordinationApprovalSettlement(decision);
  }

  resolved(): Extract<TDecision, { readonly kind: 'coordination_resolved' }> | undefined {
    return this.decision?.kind === 'coordination_resolved'
      ? this.decision as Extract<TDecision, { readonly kind: 'coordination_resolved' }>
      : undefined;
  }

  rejected(): Extract<TDecision, { readonly kind: 'coordination_rejected' }> | undefined {
    return this.decision?.kind === 'coordination_rejected'
      ? this.decision as Extract<TDecision, { readonly kind: 'coordination_rejected' }>
      : undefined;
  }
}
