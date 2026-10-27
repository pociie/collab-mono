import { describe, expect, it } from 'vitest';
import { dynamicWorkflowPreparationUseCases } from '../composition/index.js';
import { MISSION_GOAL_EXECUTION_SCHEMA } from '../domain/workflow-declaration/index.js';

describe('mission goal workflow execution preparation', () => {
  it('replaces a generic workflow with one executable companion agent per mission goal', () => {
    const preparation =
      dynamicWorkflowPreparationUseCases().prepareDynamicWorkflowExecution.conduct({
        id: 'execution-1',
        requestRefId: 'request-1',
        route: 'model_response',
        primaryRun: {
          runId: 'primary-1',
          label: 'Primary',
          instruction: 'Complete mission',
          outputSummary: 'Mission understood',
        },
        contextSeeds: [
          {
            kind: 'mission_doc',
            label: 'Mission execution',
            content: JSON.stringify({
              schema: MISSION_GOAL_EXECUTION_SCHEMA,
              mission: { id: 'mission-1', title: 'Mission' },
              goals: [
                {
                  id: 'goal-a',
                  title: 'A',
                  category: 'code',
                  status: 'planned',
                  agent: {
                    id: 'agent-a',
                    role: 'back',
                    instructions: 'Do A',
                    providerId: 'p1',
                    model: 'm1',
                  },
                  dependsOn: [],
                  effectClaims: [{ resource: 'back', mode: 'write' }],
                  requiresApproval: false,
                  validationStatus: 'approved',
                },
                {
                  id: 'goal-b',
                  title: 'B',
                  category: 'review',
                  status: 'planned',
                  agent: { id: 'agent-b', role: 'review', instructions: 'Do B' },
                  dependsOn: ['goal-a'],
                  effectClaims: [{ resource: 'review', mode: 'read' }],
                  requiresApproval: false,
                  validationStatus: 'approved',
                },
              ],
            }),
          },
        ],
      });

    expect(preparation.status).toBe('prepared');
    expect(preparation.companionRunPlans).toHaveLength(2);
    expect(preparation.companionRunPlans[0]).toMatchObject({
      nodeId: 'goal-goal-a',
      agentId: 'agent-a',
      providerId: 'p1',
      model: 'm1',
      dynamicAgent: {
        id: 'mission-goal-agent-goal-a',
        runtimeSkills: [{ name: 'mission-goal-goal-a' }],
      },
    });
    expect(preparation.companionRunPlans[1]?.handoff.incomingEdges).toEqual([
      expect.objectContaining({ fromNodeId: 'goal-goal-a', toNodeId: 'goal-goal-b' }),
    ]);
    expect(preparation.companionRunPlans[0]?.handoff.package.selectedCapabilities.skills).toEqual([
      'mission-goal-goal-a',
    ]);
  });
});
