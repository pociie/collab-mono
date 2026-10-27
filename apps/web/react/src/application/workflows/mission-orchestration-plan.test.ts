import { describe, expect, it } from 'vitest';
import type { MergedWorkflowStep } from '@collab/app-admin';
import type { WorkspaceMissionSnapshotDto } from '@collab/app-board';
import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import {
  createMissionOrchestrationPlan,
  projectMissionOrchestrationRuntime,
} from './mission-orchestration-plan';

const mission: WorkspaceMissionSnapshotDto = {
  id: 'mission-1',
  title: '결제 경험 개선',
  teamId: 'team-1',
  projectId: 'project-1',
  status: 'active',
  source: 'manual',
  detail: {
    purpose: '고객이 실패 없이 결제를 마치게 한다.',
    deliverable: '검증된 결제 흐름',
  },
  goals: [
    {
      id: 'goal-domain',
      missionId: 'mission-1',
      title: '결제 규칙 정의',
      category: 'domain',
      order: 0,
      status: 'planned',
      progress: 0,
      suggestedAgentKinds: ['spec'],
      detail: {
        purpose: '실패와 재시도 규칙을 고정한다.',
        deliverable: '결제 상태 규칙',
        completionCriteria: '모든 전이가 정의된다.',
        validation: '상태 전이 검토',
      },
    },
    {
      id: 'goal-ui',
      missionId: 'mission-1',
      title: '결제 화면 구현',
      category: 'frontend',
      order: 1,
      status: 'planned',
      progress: 0,
      suggestedAgentKinds: ['front'],
      detail: { deliverable: '결제 화면' },
    },
  ],
};

const steps: MergedWorkflowStep[] = [
  {
    goalId: 'goal-domain',
    goalTitle: '결제 규칙 정의',
    agentRole: 'plan',
    agentId: 'domain-agent',
    model: 'model-a',
    provider: 'provider-a',
    systemPrompt: '결제 도메인 규칙을 정의합니다.',
    trigger: 'always',
    requiresApproval: false,
    maxCoordination: 2,
    parallelWith: [],
    validationStatus: 'approved',
    isModelOverridden: false,
    policySource: 'team',
  },
  {
    goalId: 'goal-ui',
    goalTitle: '결제 화면 구현',
    agentRole: 'front',
    agentId: 'frontend-agent',
    model: 'model-b',
    provider: 'provider-b',
    systemPrompt: '결제 화면을 구현합니다.',
    trigger: 'always',
    requiresApproval: false,
    maxCoordination: 2,
    parallelWith: ['goal-domain'],
    validationStatus: 'approved',
    isModelOverridden: false,
    policySource: 'team',
  },
];

const aiWorkflowPlan: WorkflowPlan = {
  missionId: mission.id,
  generatedAt: '2026-10-27T00:00:00.000Z',
  source: 'llm',
  reasoning: '결제 규칙 정의와 화면 구현은 독립 기여이므로 병렬 실행 후 수렴합니다.',
  confidence: 0.91,
  risks: [],
  warnings: [],
  workflowPatternDecision: {
    workflowPattern: 'fan_out_fan_in',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json',
    topologyRequirement: 'architecture_only',
    aggregationOwnerAgentId: 'mission-orchestrator',
    rationale: '독립 기여를 한 수렴 owner가 통합합니다.',
    activationEvidence: [
      'multiple_independent',
      'partitionable_context',
      'declared_aggregation_owner',
    ],
    rejectedPatternIds: ['pipeline', 'expert_pool'],
  },
  agentTopologyProposal: {
    architectureCandidate: {
      candidateId: 'mission-architecture:mission-1',
      kind: 'run_private_candidate',
      patternBinding: 'primary',
      aggregationOwnerAgentId: 'mission-orchestrator',
      roleIds: ['mission-orchestrator', 'plan', 'front'],
      agentIds: ['mission-orchestrator', 'domain-agent', 'frontend-agent'],
      relations: [
        {
          fromAgentId: 'domain-agent',
          toAgentId: 'mission-orchestrator',
          kind: 'handoff',
        },
        {
          fromAgentId: 'frontend-agent',
          toAgentId: 'mission-orchestrator',
          kind: 'handoff',
        },
      ],
      rationale: '독립 역할과 단일 수렴 owner를 정적 관계로 선언합니다.',
    },
    swarmCandidate: null,
    dynamicAgentBlueprints: [],
  },
  steps: [
    {
      goalId: 'goal-domain',
      agentId: 'domain-agent',
      agentRole: 'plan',
      parallelWith: ['goal-ui'],
      trigger: 'always',
      decisionGate: 'auto',
      reasoning: '도메인 규칙 책임',
    },
    {
      goalId: 'goal-ui',
      agentId: 'frontend-agent',
      agentRole: 'front',
      parallelWith: ['goal-domain'],
      trigger: 'always',
      decisionGate: 'auto',
      reasoning: '사용자 접점 구현 책임',
    },
  ],
};

describe('mission orchestration plan', () => {
  it('projects domain work and a qualified Architecture-only fan-in candidate', () => {
    const plan = createMissionOrchestrationPlan(mission, steps, aiWorkflowPlan);

    expect(plan).toMatchObject({
      missionId: 'mission-1',
      domainObjective: '고객이 실패 없이 결제를 마치게 한다.',
      readiness: { status: 'ready' },
      judgement: {
        status: 'ai_qualified_candidate',
        sourceLabel: 'AI 분석 결과',
        confidence: 0.91,
      },
      topology: {
        mode: 'single_task',
        workflowPattern: 'fan_out_fan_in',
        topologyRequirement: 'architecture_only',
        architecture: {
          kind: 'run_private_dynamic',
          proposalSource: 'ai',
          patternBinding: 'primary',
          roleIds: ['mission-orchestrator', 'plan', 'front'],
        },
        frameworkProjection: {
          framework: 'mastra',
          surface: 'workflow',
          support: 'runtime_adapter_available',
        },
        swarm: null,
      },
    });
    expect(plan?.agents).toMatchObject([
      {
        id: 'domain-agent',
        role: 'plan',
        goalIds: ['goal-domain'],
        downstreamAgentIds: [],
      },
      {
        id: 'frontend-agent',
        role: 'front',
        goalIds: ['goal-ui'],
        downstreamAgentIds: [],
      },
      {
        id: 'mission-orchestrator',
        role: 'orchestrator',
        coordinationRole: 'aggregation_owner',
      },
    ]);
    expect(plan?.goals[0]).toMatchObject({
      domainObjective: '실패와 재시도 규칙을 고정한다.',
      task: '결제 상태 규칙',
      completionCriteria: '모든 전이가 정의된다.',
      validation: '상태 전이 검토',
    });
    expect(plan?.goals[1]?.dependsOn).toEqual([]);
  });

  it('groups multiple goals under the responsible Agent instead of presenting goals as agents', () => {
    const sharedAgentSteps = steps.map(step => ({
      ...step,
      agentId: 'mission-builder',
      agentRole: 'plan' as const,
      parallelWith: [],
    }));

    const plan = createMissionOrchestrationPlan(mission, sharedAgentSteps, {
      ...aiWorkflowPlan,
      agentTopologyProposal: {
        architectureCandidate: {
          ...aiWorkflowPlan.agentTopologyProposal!.architectureCandidate,
          roleIds: ['mission-orchestrator', 'plan'],
          agentIds: ['mission-orchestrator', 'mission-builder'],
          relations: [
            {
              fromAgentId: 'mission-builder',
              toAgentId: 'mission-orchestrator',
              kind: 'handoff',
            },
          ],
        },
        swarmCandidate: null,
        dynamicAgentBlueprints: [],
      },
      steps: aiWorkflowPlan.steps.map(step => ({
        ...step,
        agentId: 'mission-builder',
        agentRole: 'plan',
        parallelWith: [],
      })),
    });

    expect(plan?.agents).toHaveLength(2);
    expect(plan?.agents[0]).toMatchObject({
      id: 'mission-builder',
      role: 'plan',
      goalIds: ['goal-domain', 'goal-ui'],
    });
    expect(plan?.agents[1]).toMatchObject({
      id: 'mission-orchestrator',
      coordinationRole: 'aggregation_owner',
    });
    expect(plan?.topology).toMatchObject({
      mode: 'single_task',
      topologyRequirement: 'architecture_only',
      swarm: null,
    });
  });

  it('withholds AI-qualified status when Generator / Validator roles are not actually separated', () => {
    const plan = createMissionOrchestrationPlan(mission, steps, {
      ...aiWorkflowPlan,
      workflowPatternDecision: {
        workflowPattern: 'generator_validator',
        coordinationPolicyRef:
          'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json',
        topologyRequirement: 'architecture_only',
        aggregationOwnerAgentId: 'mission-orchestrator',
        rationale: '후보 작성과 독립 검증 책임을 분리합니다.',
        activationEvidence: ['separable_validation', 'frozen_criteria', 'bounded_revision'],
        rejectedPatternIds: ['pipeline', 'fan_out_fan_in'],
      },
    });

    expect(plan?.topology).toMatchObject({
      workflowPattern: 'generator_validator',
      coordinationPolicyRef:
        'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json',
      topologyRequirement: 'architecture_only',
      swarm: null,
    });
    expect(plan?.judgement).toMatchObject({
      status: 'candidate_projection',
      summary: '후보 작성과 독립 검증 책임을 분리합니다.',
    });
  });

  it('keeps execution blocked when a goal has no admitted workflow binding', () => {
    const plan = createMissionOrchestrationPlan(mission, steps.slice(0, 1), aiWorkflowPlan);

    expect(plan?.readiness.status).toBe('blocked');
    expect(plan?.readiness.blockers).toEqual([
      '결제 화면 구현: 실행 가능한 agent/workflow 바인딩이 없습니다.',
    ]);
  });

  it('joins live sub-agent evidence back to its goal without treating the candidate as operation', () => {
    const plan = createMissionOrchestrationPlan(mission, steps, aiWorkflowPlan)!;
    const runtime = projectMissionOrchestrationRuntime(
      plan,
      {
        'run-1': {
          id: 'run-1',
          requestRefId: 'request-1',
          taskRef: { id: mission.id, label: mission.title, status: 'running' },
          userInstruction: '미션 실행',
          status: 'running',
          contextRefs: [],
          subAgentRunIds: ['agent-run-1'],
          createdAt: 1,
        },
      },
      {
        'agent-run-1': {
          id: 'agent-run-1',
          orchestratorRunId: 'run-1',
          label: '결제 규칙 정의',
          purpose: 'goal',
          instruction: 'Goal: 결제 규칙 정의 (goal-domain)',
          status: 'running',
          contextRefs: [],
          createdAt: 2,
        },
      },
    );

    expect(runtime).toEqual({
      status: 'running',
      runId: 'run-1',
      goalStatuses: { 'goal-domain': 'running' },
      agents: [
        {
          id: 'agent-run-1',
          orchestratorRunId: 'run-1',
          requestRefId: 'request-1',
          label: '결제 규칙 정의',
          purpose: 'goal',
          status: 'running',
          plannedAgentId: 'domain-agent',
          createdAt: 2,
        },
      ],
      routingRequestCount: 0,
    });
  });

  it('projects agents created by later chat instructions into the same mission workflow', () => {
    const plan = createMissionOrchestrationPlan(mission, steps, aiWorkflowPlan)!;
    const runtime = projectMissionOrchestrationRuntime(
      plan,
      {
        'run-1': {
          id: 'run-1',
          requestRefId: 'request-1',
          taskRef: { id: mission.id, label: mission.title, status: 'running' },
          userInstruction: '미션 실행',
          status: 'completed',
          contextRefs: [],
          subAgentRunIds: ['agent-run-1'],
          createdAt: 1,
        },
        'run-2': {
          id: 'run-2',
          requestRefId: 'request-2',
          taskRef: { id: mission.id, label: mission.title, status: 'running' },
          userInstruction: '추가 검증을 진행해줘',
          status: 'running',
          contextRefs: [],
          subAgentRunIds: ['dynamic-reviewer'],
          createdAt: 3,
        },
      },
      {
        'agent-run-1': {
          id: 'agent-run-1',
          orchestratorRunId: 'run-1',
          label: '결제 규칙 정의',
          purpose: '도메인 규칙 작성',
          instruction: 'Goal: 결제 규칙 정의 (goal-domain)',
          status: 'completed',
          contextRefs: [],
          createdAt: 2,
        },
        'dynamic-reviewer': {
          id: 'dynamic-reviewer',
          orchestratorRunId: 'run-2',
          label: '결제 회귀 검증 Agent',
          purpose: '추가 지시에 따른 회귀 검증',
          instruction: '새 결제 흐름을 독립적으로 검증합니다.',
          status: 'running',
          contextRefs: [],
          providerId: 'provider-c',
          model: 'model-c',
          createdAt: 4,
        },
      },
    );

    expect(runtime.status).toBe('running');
    expect(runtime.runId).toBe('run-2');
    expect(runtime.routingRequestCount).toBe(0);
    expect(runtime.agents).toMatchObject([
      {
        id: 'dynamic-reviewer',
        requestRefId: 'request-2',
        plannedAgentId: undefined,
        status: 'running',
        providerId: 'provider-c',
        model: 'model-c',
      },
    ]);
  });

  it('exposes a new chat request while the orchestrator is still creating its agents', () => {
    const plan = createMissionOrchestrationPlan(mission, steps, aiWorkflowPlan)!;
    const runtime = projectMissionOrchestrationRuntime(
      plan,
      {
        'run-routing': {
          id: 'run-routing',
          requestRefId: 'request-routing',
          taskRef: { id: mission.id, label: mission.title, status: 'running' },
          userInstruction: '추가 자료 검증 Agent를 구성해줘',
          status: 'running',
          contextRefs: [],
          subAgentRunIds: [],
          createdAt: 5,
        },
      },
      {},
    );

    expect(runtime).toMatchObject({
      status: 'running',
      runId: 'run-routing',
      agents: [],
      routingRequestCount: 1,
    });
  });
});
