import { describe, expect, it } from 'vitest';
import { RunQualityProfileSnapshotProjection } from './run-quality-profile-snapshot-projection.js';

describe('RunQualityProfileSnapshotProjection', () => {
  it('projects urgent signals, pending proposals, route summaries, and route recommendations for one profile', () => {
    const profile = RunQualityProfileSnapshotProjection.from({
      profile: {
        declarationId: 'flow-1',
        observations: [{
          runId: 'run-1',
          declarationId: 'flow-1',
          capturedAt: new Date('2026-01-01T00:00:00.000Z'),
          policy: {
            runtimeHookBlocks: 0,
            runtimeHookWarnings: 0,
            approvalDecisionCount: 0,
            requiredApprovals: [],
            blockedCapabilities: [],
            routeKind: 'model_response',
            routeTopology: 'single_agent',
            routeClassifier: 'llm',
            selectedAgentIds: ['agent-1'],
            missingContextKindCount: 1,
            routingPolicyAdjustmentCount: 2,
          },
          spans: {
            agentTurns: 1,
            toolCalls: 0,
            failedToolCalls: 0,
            handoffs: 0,
            guardrailRejections: 0,
            totalTokens: 0,
            durationMs: 1200,
            reasoningSteps: 0,
          },
          outcome: 'approval_required',
        }],
        signals: [{
          metricId: 'confidence',
          status: 'warn',
          currentValue: 0.7,
          threshold: '>= 0.8',
          trend: 'down',
        }, {
          metricId: 'latency',
          status: 'pass',
          currentValue: 100,
          threshold: '<= 1000',
          trend: 'flat',
        }],
        proposals: [{
          id: 'proposal-1',
          signalIds: ['confidence'],
          status: 'pending',
          target: { kind: 'routing_policy', rationale: 'Add context gate' },
          confidence: 0.8,
        }, {
          id: 'proposal-2',
          signalIds: ['latency'],
          status: 'accepted',
          target: { kind: 'runtime_policy' },
          confidence: 0.9,
        }],
      },
      routingRecommendationDecisions: new Map(),
      recommendRoutes: observations => observations.map(observation => ({
        id: `rec-${observation.requestRefId}`,
        scope: 'team' as const,
        target: { kind: 'route_policy' },
        proposedChange: { routeKind: observation.routeKind },
        rationale: 'Tune routing',
        evidence: ['approval required'],
        confidence: 0.76,
        status: 'pending' as const,
      })),
    });

    expect(profile).toMatchObject({
      declarationId: 'flow-1',
      observationCount: 1,
      urgentSignals: [{ metricId: 'confidence' }],
      pendingProposals: [{ id: 'proposal-1', targetKind: 'routing_policy' }],
      routeSummaries: [{
        routeKind: 'model_response',
        missingContextCount: 1,
        policyAdjustmentCount: 2,
        approvalRequiredCount: 1,
      }],
      routeRecommendations: [{ id: 'rec-run-1', targetKind: 'route_policy' }],
    });
  });
});
