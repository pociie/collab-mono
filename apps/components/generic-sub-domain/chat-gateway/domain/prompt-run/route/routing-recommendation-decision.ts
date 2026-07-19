export type RoutingRecommendationDecisionKind = 'accepted' | 'dismissed';

export interface RoutingRecommendationDecisionSnapshot {
  readonly recommendationId: string;
  readonly decision: RoutingRecommendationDecisionKind;
}

export type RoutingRecommendationSettlementStep =
  | {
      readonly kind: 'incomplete';
    }
  | {
      readonly kind: 'ready';
      readonly decision: RoutingRecommendationDecision;
    };

export class RoutingRecommendationDecision {
  private constructor(
    private readonly recommendationIdValue: string,
    private readonly decisionValue: RoutingRecommendationDecisionKind,
  ) {}

  static accept(recommendationId: string): RoutingRecommendationDecision {
    return new RoutingRecommendationDecision(assertRecommendationId(recommendationId), 'accepted');
  }

  static dismiss(recommendationId: string): RoutingRecommendationDecision {
    return new RoutingRecommendationDecision(assertRecommendationId(recommendationId), 'dismissed');
  }

  static from(input: {
    readonly recommendationId: string;
    readonly decision: RoutingRecommendationDecisionKind;
  }): RoutingRecommendationDecision {
    return input.decision === 'accepted'
      ? RoutingRecommendationDecision.accept(input.recommendationId)
      : RoutingRecommendationDecision.dismiss(input.recommendationId);
  }

  static fromSettlementRequest(input: {
    readonly recommendationId?: string;
    readonly decision?: string;
  }): RoutingRecommendationSettlementStep {
    if (input.decision !== 'accepted' && input.decision !== 'dismissed') return { kind: 'incomplete' };
    if (!input.recommendationId) return { kind: 'incomplete' };
    return {
      kind: 'ready',
      decision: RoutingRecommendationDecision.from({
        recommendationId: input.recommendationId,
        decision: input.decision,
      }),
    };
  }

  static decisionFromSettlementRequest(input: {
    readonly recommendationId?: string;
    readonly decision?: string;
  }): RoutingRecommendationDecision | undefined {
    const step = RoutingRecommendationDecision.fromSettlementRequest(input);
    return step.kind === 'ready' ? step.decision : undefined;
  }

  get recommendationId(): string {
    return this.recommendationIdValue;
  }

  get decision(): RoutingRecommendationDecisionKind {
    return this.decisionValue;
  }

  snapshot(): RoutingRecommendationDecisionSnapshot {
    return {
      recommendationId: this.recommendationId,
      decision: this.decision,
    };
  }
}

function assertRecommendationId(value: string): string {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error('Routing recommendation decision requires a recommendation id.');
  }
  return normalized;
}
