import { describe, expect, it } from 'vitest';
import { RunQualityRouteDecisionObservation } from './run-quality-route-decision-observation.js';

describe('RunQualityRouteDecisionObservation', () => {
  it('projects route contract details from the latest routing decision trace', () => {
    const observation = RunQualityRouteDecisionObservation.from([{
      runId: 'run-1',
      ts: 1,
      type: 'routing_decision',
      status: 'success',
      summary: 'old route',
      detail: {
        routeContract: {
          routeKind: 'status_query',
          topology: 'single_agent',
        },
      },
    }, {
      runId: 'run-1',
      ts: 2,
      type: 'routing_decision',
      status: 'success',
      summary: 'route selected',
      detail: {
        routeContract: {
          routeKind: 'workspace_edit',
          topology: 'parallel_agents',
          selectedAgents: [{ agentId: 'agent-a' }, { agentId: 'agent-b' }],
          trace: { classifier: 'policy', policyRuleIds: ['rule-1', 'rule-2'] },
          contextPlan: { missingKinds: ['workspace_file'] },
        },
      },
    }]);

    expect(observation).toEqual({
      routeKind: 'workspace_edit',
      routeTopology: 'parallel_agents',
      routeClassifier: 'policy',
      selectedAgentCount: 2,
      selectedAgentIds: ['agent-a', 'agent-b'],
      routingPolicyAdjustmentCount: 2,
      missingContextKindCount: 1,
    });
  });
});
