import { describe, expect, it } from 'vitest';
import { RunQualitySnapshotProjection } from './run-quality-snapshot-projection.js';

describe('RunQualitySnapshotProjection', () => {
  it('projects profile quality state and open handoff reload requests', () => {
    const snapshot = RunQualitySnapshotProjection.from({
      profiles: [{
        declarationId: 'flow-1',
        observations: [{
          runId: 'run-1',
          declarationId: 'flow-1',
          capturedAt: new Date('2026-01-01T00:00:00.000Z'),
          confidence: { score: 0.7, threshold: 0.8, decision: 'request_context' },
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
        }],
        proposals: [{
          id: 'proposal-1',
          signalIds: ['confidence'],
          status: 'pending',
          target: { kind: 'routing_policy', rationale: 'Add context gate' },
          confidence: 0.8,
        }],
      }],
      handoffReloadRequests: [{
        id: 'reload-2',
        runId: 'run-2',
        severity: 'warning',
        reason: 'missing_evidence',
        summary: 'warning reload',
        missingEvidence: [],
        reloadPlan: {
          requiredContextKinds: [],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: false,
        },
        status: 'loaded',
        createdAt: '2026-01-02T00:00:00.000Z',
      }, {
        id: 'reload-1',
        runId: 'run-1',
        severity: 'blocking',
        reason: 'missing_evidence',
        summary: 'blocking reload',
        missingEvidence: ['latest file'],
        reloadPlan: {
          requiredContextKinds: ['workspace_file'],
          includeRefs: ['src/app.ts'],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-01-03T00:00:00.000Z',
      }],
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

    expect(snapshot).toMatchObject({
      profileCount: 1,
      pendingProposalCount: 1,
      pendingHandoffReloadRequestCount: 1,
      blockingHandoffReloadRequestCount: 1,
      handoffReloadRequests: [{ id: 'reload-1' }],
      profiles: [{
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
        routeRecommendations: [{ id: 'rec-run-1', status: 'pending' }],
      }],
    });
  });

  it('hides route recommendations settled by the operator', () => {
    const snapshot = RunQualitySnapshotProjection.from({
      profiles: [{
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
            routeKind: 'status_query',
            routeTopology: 'single_agent',
          },
          spans: {
            agentTurns: 1,
            toolCalls: 0,
            failedToolCalls: 0,
            handoffs: 0,
            guardrailRejections: 0,
            totalTokens: 0,
            durationMs: 10,
            reasoningSteps: 0,
          },
          outcome: 'completed',
        }],
        signals: [],
        proposals: [],
      }],
      handoffReloadRequests: [],
      routingRecommendationDecisions: new Map([['rec-run-1', 'accepted']]),
      recommendRoutes: () => [{
        id: 'rec-run-1',
        scope: 'user',
        target: { kind: 'route_policy' },
        proposedChange: {},
        rationale: 'accepted',
        evidence: [],
        confidence: 0.9,
        status: 'pending',
      }],
    });

    expect(snapshot.profiles[0]?.routeRecommendations).toEqual([]);
  });
});
