import { describe, expect, it } from 'vitest';
import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import {
  createMissionChatExecutionContext,
  createMissionChatReferenceContext,
} from './mission-chat-execution-context';

describe('createMissionChatExecutionContext', () => {
  const workflowPlan: WorkflowPlan = {
    missionId: 'mission-1',
    generatedAt: '2026-10-27T00:00:00.000Z',
    source: 'llm',
    reasoning: '두 독립 기여를 병렬 실행하고 단일 owner가 수렴합니다.',
    confidence: 0.9,
    risks: [],
    warnings: [],
    workflowPatternDecision: {
      workflowPattern: 'fan_out_fan_in',
      coordinationPolicyRef:
        'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json',
      topologyRequirement: 'architecture_only',
      aggregationOwnerAgentId: 'mission-orchestrator',
      rationale: '독립 기여를 한 owner가 통합합니다.',
      activationEvidence: [
        'multiple_independent',
        'partitionable_context',
        'declared_aggregation_owner',
      ],
      rejectedPatternIds: ['pipeline'],
    },
    agentTopologyProposal: {
      architectureCandidate: {
        candidateId: 'mission-architecture:mission-1',
        kind: 'run_private_candidate',
        patternBinding: 'primary',
        aggregationOwnerAgentId: 'mission-orchestrator',
        roleIds: ['mission-orchestrator', 'back', 'review'],
        agentIds: ['mission-orchestrator', 'backend', 'reviewer'],
        relations: [
          {
            fromAgentId: 'backend',
            toAgentId: 'mission-orchestrator',
            kind: 'handoff',
          },
          {
            fromAgentId: 'reviewer',
            toAgentId: 'mission-orchestrator',
            kind: 'handoff',
          },
        ],
        rationale: 'AI가 독립 역할과 수렴 관계를 제안했습니다.',
      },
      swarmCandidate: null,
      dynamicAgentBlueprints: [],
    },
    steps: [
      {
        goalId: 'goal-1',
        agentId: 'backend',
        agentRole: 'back',
        parallelWith: ['goal-2'],
        trigger: 'always',
        decisionGate: 'auto',
        reasoning: '구현 책임',
      },
      {
        goalId: 'goal-2',
        agentId: 'reviewer',
        agentRole: 'review',
        parallelWith: ['goal-1'],
        trigger: 'always',
        decisionGate: 'auto',
        reasoning: '검토 책임',
      },
    ],
  };

  it('projects ordinary chat context without executable mission semantics', () => {
    const context = createMissionChatReferenceContext({
      id: 'mission-1',
      title: 'Explain the current context',
      teamId: 'team-1',
      projectId: 'project-1',
      status: 'active',
      source: 'manual',
      goals: [
        {
          id: 'goal-1',
          missionId: 'mission-1',
          title: 'Summarize',
          order: 1,
          status: 'planned',
          progress: 25,
          suggestedAgentKinds: ['plan'],
          detail: { completionCriteria: 'The context is clear.' },
        },
      ],
    });

    if (!context || context.kind !== 'mission_doc') throw new Error('mission context missing');
    const body = JSON.parse(context.body ?? '{}') as Record<string, unknown> & {
      goals: Array<Record<string, unknown>>;
    };
    expect(context.id).toBe('mission-reference:mission-1');
    expect(body.schema).toBe('collab.mission-context.v1');
    expect(body).not.toHaveProperty('topology');
    expect(body.goals[0]).not.toHaveProperty('agent');
    expect(body.goals[0]).not.toHaveProperty('effectClaims');
  });

  it('projects the /chat AI response into an Architecture-only fan-in candidate', () => {
    const context = createMissionChatExecutionContext(
      {
        id: 'mission-1',
        title: 'Ship the workflow',
        teamId: 'team-1',
        projectId: 'project-1',
        status: 'active',
        source: 'manual',
        goals: [
          {
            id: 'goal-1',
            missionId: 'mission-1',
            title: 'Implement',
            order: 1,
            status: 'planned',
            progress: 0,
            suggestedAgentKinds: ['back'],
            detail: { completionCriteria: 'Tests pass' },
          },
          {
            id: 'goal-2',
            missionId: 'mission-1',
            title: 'Review',
            order: 2,
            status: 'planned',
            progress: 0,
            suggestedAgentKinds: ['review'],
          },
        ],
      },
      [
        {
          goalId: 'goal-1',
          goalTitle: 'Implement',
          agentRole: 'back',
          agentId: 'backend',
          model: 'model-a',
          provider: 'provider-a',
          systemPrompt: 'Implement safely.',
          trigger: 'always',
          requiresApproval: false,
          maxCoordination: 2,
          parallelWith: [],
          validationStatus: 'approved',
          isModelOverridden: false,
          policySource: 'team',
        },
        {
          goalId: 'goal-2',
          goalTitle: 'Review',
          agentRole: 'review',
          agentId: 'reviewer',
          model: 'model-b',
          provider: 'provider-b',
          systemPrompt: 'Review independently.',
          trigger: 'always',
          requiresApproval: false,
          maxCoordination: 2,
          parallelWith: ['goal-1'],
          validationStatus: 'approved',
          isModelOverridden: false,
          policySource: 'team',
        },
      ],
      workflowPlan,
    );

    expect(context?.kind).toBe('mission_doc');
    if (!context || context.kind !== 'mission_doc') throw new Error('mission context missing');
    const body = JSON.parse(context.body ?? '{}') as {
      schema: string;
      topology: {
        mode: string;
        workflowPattern: string;
        topologyRequirement: string;
        frameworkProjection: { framework: string; surface: string; support: string };
        architecture: {
          kind: string;
          proposalSource: string;
          patternBinding: string;
          roleIds: string[];
        };
        swarm: { memberGoalIds: string[]; maximumConcurrency: number } | null;
        dynamicAgentBlueprints: unknown[];
      };
      goals: Array<{
        id: string;
        dependsOn: string[];
        agent: { id: string; instructions: string };
        effectClaims: Array<{ resource: string; mode: string }>;
      }>;
    };
    expect(body.schema).toBe('collab.mission-goal-execution.v1');
    expect(body.topology).toMatchObject({
      mode: 'single_task',
      workflowPattern: 'fan_out_fan_in',
      topologyRequirement: 'architecture_only',
      architecture: {
        kind: 'run_private_dynamic',
        proposalSource: 'ai',
        patternBinding: 'primary',
        roleIds: ['mission-orchestrator', 'back', 'review'],
      },
      frameworkProjection: {
        framework: 'mastra',
        surface: 'workflow',
        support: 'runtime_adapter_available',
      },
      aggregationOwnerAgentId: 'mission-orchestrator',
      swarm: null,
      dynamicAgentBlueprints: [],
    });
    expect(body.goals).toHaveLength(2);
    expect(body.goals[0]).toMatchObject({
      id: 'goal-1',
      dependsOn: [],
      agent: { id: 'backend', instructions: 'Implement safely.' },
    });
    expect(body.goals[1]?.dependsOn).toEqual([]);
    expect(body.goals[1]?.effectClaims).toContainEqual({
      resource: 'work-area:review',
      mode: 'write',
    });
  });

  it('does not synthesize a topology when the /chat AI response is absent', () => {
    const context = createMissionChatExecutionContext(
      {
        id: 'mission-1',
        title: 'Mission',
        teamId: 'team-1',
        projectId: 'project-1',
        status: 'active',
        source: 'manual',
        goals: [],
      },
      [],
    );

    expect(context).toBeUndefined();
  });

  it('marks missing workflow steps as blocked instead of inventing authority', () => {
    const context = createMissionChatExecutionContext(
      {
        id: 'mission-1',
        title: 'Mission',
        teamId: 'team-1',
        projectId: 'project-1',
        status: 'active',
        source: 'manual',
        goals: [
          {
            id: 'goal-1',
            missionId: 'mission-1',
            title: 'Goal',
            order: 1,
            status: 'planned',
            progress: 0,
            suggestedAgentKinds: [],
          },
        ],
      },
      [],
      {
        ...workflowPlan,
        agentTopologyProposal: {
          architectureCandidate: {
            ...workflowPlan.agentTopologyProposal!.architectureCandidate,
            roleIds: ['mission-orchestrator', 'plan'],
            agentIds: ['mission-orchestrator', 'unresolved-agent-goal-1'],
            relations: [
              {
                fromAgentId: 'unresolved-agent-goal-1',
                toAgentId: 'mission-orchestrator',
                kind: 'handoff',
              },
            ],
          },
          swarmCandidate: null,
          dynamicAgentBlueprints: [],
        },
        steps: [
          {
            goalId: 'goal-1',
            agentId: 'unresolved-agent-goal-1',
            agentRole: 'plan',
            parallelWith: [],
            trigger: 'always',
            decisionGate: 'auto',
            reasoning: '바인딩 대기',
          },
        ],
      },
    );
    if (!context || context.kind !== 'mission_doc') throw new Error('mission context missing');
    expect(JSON.parse(context.body ?? '{}').goals[0].validationStatus).toBe('blocked');
  });
});
