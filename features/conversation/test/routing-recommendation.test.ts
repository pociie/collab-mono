import { describe, expect, it } from 'vitest';
import {
  acceptRoutingRecommendation,
  dismissRoutingRecommendation,
  proposeRoutingRecommendations,
  RoutingRecommendationAlreadySettledError,
} from '../domain/execution/routing-recommendation.js';
import type { RoutingObservation } from '../domain/execution/routing-recommendation.js';

describe('RoutingRecommendation', () => {
  it('proposes a workflow topology recommendation from repeated successful observations', () => {
    const observations: RoutingObservation[] = [
      obs('req-a', 'workspace_edit_plan', 'chain', 'failed'),
      obs('req-b', 'workspace_edit_plan', 'chain', 'failed'),
      obs('req-c', 'workspace_edit_plan', 'orchestrator_worker', 'completed'),
      obs('req-d', 'workspace_edit_plan', 'orchestrator_worker', 'completed'),
      obs('req-e', 'workspace_edit_plan', 'orchestrator_worker', 'completed'),
    ];

    expect(proposeRoutingRecommendations(observations)).toEqual([
      expect.objectContaining({
        target: { kind: 'workflow_topology', routeKind: 'workspace_edit_plan' },
        proposedChange: { preferredTopology: 'orchestrator_worker' },
        status: 'pending',
      }),
    ]);
  });

  it('proposes conservative tool policy when policy adjustments repeat', () => {
    const observations: RoutingObservation[] = [
      obs('req-a', 'workspace_edit_plan', 'human_interrupt', 'completed', 1),
      obs('req-b', 'workspace_edit_plan', 'human_interrupt', 'approval_rejected', 2),
      obs('req-c', 'workspace_edit_plan', 'human_interrupt', 'completed', 1),
    ];

    expect(proposeRoutingRecommendations(observations)).toEqual([
      expect.objectContaining({
        target: { kind: 'tool_policy', routeKind: 'workspace_edit_plan' },
        proposedChange: { authority: 'ask_first' },
      }),
    ]);
  });

  it('settles pending recommendations exactly once', () => {
    const [recommendation] = proposeRoutingRecommendations([
      obs('req-a', 'context_request', 'direct', 'context_requested', 0),
      obs('req-b', 'context_request', 'direct', 'context_requested', 0),
      obs('req-c', 'context_request', 'direct', 'completed', 0),
    ]);
    expect(recommendation).toBeDefined();

    const accepted = acceptRoutingRecommendation(recommendation!);
    expect(accepted.status).toBe('accepted');
    expect(() => dismissRoutingRecommendation(accepted)).toThrow(RoutingRecommendationAlreadySettledError);
  });
});

function obs(
  requestRefId: string,
  routeKind: RoutingObservation['routeKind'],
  topology: RoutingObservation['topology'],
  outcome: RoutingObservation['outcome'],
  policyAdjustmentCount = 0,
): RoutingObservation {
  return {
    requestRefId,
    routeKind,
    topology,
    selectedAgentIds: [],
    modelTier: 'default',
    confidence: 0.8,
    policyAdjustmentCount,
    outcome,
  };
}
