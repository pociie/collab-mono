import { describe, expect, it } from 'vitest';
import {
  RoutingRecommendationDecision,
  type RoutingRecommendationSettlementStep,
} from './routing-recommendation-decision.js';

function readyDecision(step: RoutingRecommendationSettlementStep): RoutingRecommendationDecision {
  if (step.kind !== 'ready') throw new Error('Expected routing recommendation settlement to be ready.');
  return step.decision;
}

describe('RoutingRecommendationDecision', () => {
  it('expresses an accepted routing recommendation as a domain decision', () => {
    const decision = RoutingRecommendationDecision.accept(' route-1 ');

    expect(decision.snapshot()).toEqual({
      recommendationId: 'route-1',
      decision: 'accepted',
    });
  });

  it('expresses a dismissed routing recommendation as a domain decision', () => {
    const decision = RoutingRecommendationDecision.from({
      recommendationId: 'route-2',
      decision: 'dismissed',
    });

    expect(decision.recommendationId).toBe('route-2');
    expect(decision.decision).toBe('dismissed');
  });

  it('creates a decision only from complete settlement requests', () => {
    expect(readyDecision(RoutingRecommendationDecision.fromSettlementRequest({
      recommendationId: 'route-3',
      decision: 'accepted',
    })).snapshot()).toEqual({
      recommendationId: 'route-3',
      decision: 'accepted',
    });
    expect(RoutingRecommendationDecision.decisionFromSettlementRequest({
      recommendationId: 'route-3',
      decision: 'accepted',
    })?.snapshot()).toEqual({
      recommendationId: 'route-3',
      decision: 'accepted',
    });
    expect(RoutingRecommendationDecision.fromSettlementRequest({
      decision: 'accepted',
    })).toEqual({ kind: 'incomplete' });
    expect(RoutingRecommendationDecision.fromSettlementRequest({
      recommendationId: 'route-3',
      decision: 'unknown',
    })).toEqual({ kind: 'incomplete' });
    expect(RoutingRecommendationDecision.decisionFromSettlementRequest({
      recommendationId: 'route-3',
      decision: 'unknown',
    })).toBeUndefined();
  });

  it('rejects an unnamed recommendation decision', () => {
    expect(() => RoutingRecommendationDecision.accept(' ')).toThrow(
      'Routing recommendation decision requires a recommendation id.',
    );
  });
});
