import { describe, expect, it, vi } from 'vitest';
import type { WorkflowAIClient } from '@collab/feature-agent-runtime/read-model';
import { MissionWorkflowPlanningService } from './mission-workflow-planning.providers.js';

function settingsReader() {
  return {
    read: vi.fn(async () => ({
      defaultModel: 'model-a',
      modelProviders: [{ id: 'provider-a', kind: 'openai' as const, models: ['model-a'] }],
      modelAuth: [
        {
          providerId: 'provider-a',
          selectedModel: 'model-a',
          connectionMethod: 'cli' as const,
          credentialStatus: 'ready' as const,
        },
      ],
      entries: [
        {
          agent: { id: 'builder', tier: 'team' as const, scope: ['back'] },
          policy: {
            requiresApproval: false,
            allowModelOverride: false,
            allowInstructionAppend: false,
            preferredModel: 'model-a',
            preferredProvider: 'provider-a',
          },
        },
      ],
      declarations: [
        {
          id: 'build-flow',
          fromAgentId: 'builder',
          toAgentId: 'builder',
          spec: { trigger: 'upstream_complete', context: 'summary', autoRoute: true },
          policy: { maxSessionWait: '1m', maxCoordination: 2 },
        },
      ],
    })),
  };
}

function aiClient(): WorkflowAIClient {
  return {
    generateStructured: vi.fn(async () => ({
      reasoning: 'one bounded implementation stage',
      confidence: 0.93,
      risks: [],
      warnings: [],
      workflowPatternDecision: {
        workflowPattern: 'pipeline',
        coordinationPolicyRef:
          'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
        topologyRequirement: 'architecture_only',
        aggregationOwnerAgentId: 'mission-orchestrator',
        rationale: 'one ordered output',
        activationEvidence: [
          'ordered_dependency',
          'exact_output_contract',
          'single_aggregation_owner',
        ],
        rejectedPatternIds: ['fan_out_fan_in'],
      },
      agentTopologyProposal: architectureOnlyProposal(),
      steps: [
        {
          goalId: 'goal-a',
          agentId: 'builder',
          agentRole: 'back',
          parallelWith: [],
          trigger: 'always',
          decisionGate: 'auto',
          reasoning: 'team policy binding',
        },
      ],
    })),
    generateText: vi.fn(async () => ''),
    streamText: vi.fn() as never,
  };
}

describe('MissionWorkflowPlanningService', () => {
  it('uses the server-owned model client and returns only a deterministically qualified AI plan', async () => {
    const client = aiClient();
    const factory = { create: vi.fn(() => ({ client })) };
    const service = new MissionWorkflowPlanningService(settingsReader(), factory);

    const result = await service.conduct({
      requestId: 'request-1',
      teamId: 'team-1',
      userId: 'user-1',
      missionId: 'mission-1',
      mission: {
        title: 'Ship runtime',
        purpose: 'deliver the runtime',
        deliverable: 'validated runtime',
        completionCriteria: 'all goals settle',
        validation: 'mission review',
        stopConditions: 'stop on missing authority',
      },
      goals: [
        {
          goalId: 'goal-a',
          title: 'Build',
          category: 'engineering',
          suggestedAgentKinds: ['back'],
          purpose: 'complete the runtime',
          deliverable: 'implementation',
          completionCriteria: 'tests pass',
          validation: 'focused tests',
          effectClaims: [{ resource: 'source:a', mode: 'write' }],
        },
      ],
    });

    expect(factory.create).toHaveBeenCalledWith(
      expect.objectContaining({ preferredProviderId: 'provider-a', preferredModel: 'model-a' }),
    );
    expect(client.generateStructured).toHaveBeenCalledOnce();
    expect(vi.mocked(client.generateStructured).mock.calls[0]?.[0]).toMatchObject({
      user: expect.stringContaining('목적: deliver the runtime'),
    });
    expect(result).toMatchObject({
      status: 'qualified',
      requestId: 'request-1',
      missionId: 'mission-1',
      plan: { source: 'llm', missionId: 'mission-1' },
      qualification: { status: 'qualified', findings: [], missingEvidence: [] },
    });
  });

  it('withholds an AI proposal when its pattern and coordination policy do not match', async () => {
    const client = aiClient();
    vi.mocked(client.generateStructured).mockResolvedValueOnce({
      reasoning: 'invalid policy pairing',
      confidence: 0.2,
      risks: [],
      warnings: [],
      workflowPatternDecision: {
        workflowPattern: 'pipeline',
        coordinationPolicyRef: 'not-allowlisted',
        topologyRequirement: 'architecture_only',
        aggregationOwnerAgentId: 'mission-orchestrator',
        rationale: 'invalid',
        activationEvidence: [
          'ordered_dependency',
          'exact_output_contract',
          'single_aggregation_owner',
        ],
        rejectedPatternIds: [],
      },
      agentTopologyProposal: architectureOnlyProposal(),
      steps: [
        {
          goalId: 'goal-a',
          agentId: 'builder',
          agentRole: 'back',
          parallelWith: [],
          trigger: 'always',
          decisionGate: 'auto',
          reasoning: 'invalid',
        },
      ],
    } as never);
    const service = new MissionWorkflowPlanningService(settingsReader(), {
      create: () => ({ client }),
    });

    const result = await service.conduct({
      requestId: 'request-2',
      teamId: 'team-1',
      userId: 'user-1',
      missionId: 'mission-1',
      mission: { title: 'Ship runtime' },
      goals: [
        {
          goalId: 'goal-a',
          title: 'Build',
          category: 'engineering',
          suggestedAgentKinds: ['back'],
          deliverable: 'implementation',
          completionCriteria: 'tests pass',
          validation: 'focused tests',
        },
      ],
    });

    expect(result).toMatchObject({
      status: 'rejected',
      requestId: 'request-2',
      missionId: 'mission-1',
      qualification: { status: 'unqualified', findings: ['coordination_policy_mismatch'] },
    });
    expect(result).not.toHaveProperty('plan');
  });
});

function architectureOnlyProposal() {
  return {
    architectureCandidate: {
      candidateId: 'mission-architecture:mission-1',
      kind: 'run_private_candidate' as const,
      patternBinding: 'primary' as const,
      aggregationOwnerAgentId: 'mission-orchestrator',
      roleIds: ['mission-orchestrator', 'back'],
      agentIds: ['mission-orchestrator', 'builder'],
      relations: [
        {
          fromAgentId: 'builder',
          toAgentId: 'mission-orchestrator',
          kind: 'handoff' as const,
        },
      ],
      rationale: 'one builder and one aggregation owner',
    },
    swarmCandidate: null,
    dynamicAgentBlueprints: [],
  };
}
