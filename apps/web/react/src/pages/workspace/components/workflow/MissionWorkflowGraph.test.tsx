import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
  MissionOrchestrationPlan,
  MissionOrchestrationRuntimeProjection,
} from '../../../../application/workflows/mission-orchestration-plan';
import { MissionWorkflowGraph } from './MissionWorkflowGraph';

const plan: MissionOrchestrationPlan = {
  missionId: 'mission-1',
  missionTitle: 'Mission',
  domainObjective: 'Deliver the mission',
  deliverable: 'Validated result',
  topology: {
    source: 'loop_architecture_runtime_projection',
    state: 'candidate',
    mode: 'single_task',
    workflowPattern: 'pipeline',
    workflowPatternRef: 'pattern:pipeline',
    coordinationPolicyRef: 'policy:ordered-handoff',
    topologyRequirement: 'architecture_only',
    aggregationOwnerAgentId: 'mission-orchestrator',
    decision: {
      status: 'ai_qualified_candidate',
      source: 'llm',
      rationale: 'qualified',
      evidence: ['observed:ordered_dependency'],
      qualification: 'qualified',
      missingEvidence: [],
    },
    controlRefs: {
      composition:
        'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
      topologySelection:
        'artifacts/loop-architecture/components/agent-execution-topology-selection/component.json',
      coordination:
        'artifacts/loop-architecture/components/agent-architecture-coordination/component.json',
    },
    frameworkProjection: {
      framework: 'mastra',
      version: '1.79.0',
      surface: 'workflow',
      support: 'runtime_adapter_available',
      primitives: ['createWorkflow()', '.then()'],
      rationale: 'ordered workflow',
    },
    architecture: {
      id: 'architecture-1',
      kind: 'run_private_dynamic',
      label: 'Pipeline',
      proposalSource: 'ai',
      patternBinding: 'primary',
      rationale: 'one ordered architecture',
      roleIds: ['mission-orchestrator', 'back'],
      agentIds: ['mission-orchestrator', 'builder'],
      relations: [
        {
          fromAgentId: 'builder',
          toAgentId: 'mission-orchestrator',
          kind: 'handoff',
        },
      ],
    },
    swarm: null,
    dynamicAgentBlueprints: [],
  },
  judgement: {
    status: 'ai_qualified_candidate',
    sourceLabel: 'AI 분석 결과',
    summary: 'qualified',
    evidence: [],
  },
  agents: [
    {
      id: 'builder',
      role: 'back',
      origin: 'team',
      responsibility: 'Build',
      contribution: 'Implementation',
      validationResponsibility: 'Tests',
      goalIds: ['goal-1'],
      upstreamAgentIds: [],
      downstreamAgentIds: [],
      coordinationRole: 'member',
    },
    {
      id: 'mission-orchestrator',
      role: 'orchestrator',
      origin: 'aggregation_owner',
      responsibility: 'Aggregate',
      contribution: 'Final result',
      validationResponsibility: 'Settlement',
      goalIds: [],
      upstreamAgentIds: ['builder'],
      downstreamAgentIds: [],
      coordinationRole: 'aggregation_owner',
    },
  ],
  goals: [
    {
      id: 'goal-1',
      title: 'Build',
      category: 'engineering',
      status: 'executing',
      domainObjective: 'Build',
      task: 'Build',
      completionCriteria: 'Done',
      validation: 'Tests',
      stopConditions: 'Stop safely',
      dependsOn: [],
      agent: { id: 'builder', role: 'back' },
      validationStatus: 'approved',
      settled: false,
    },
  ],
  readiness: { status: 'ready', blockers: [] },
};

describe('MissionWorkflowGraph', () => {
  it('shows the declared aggregation owner but excludes completed Agent cards', () => {
    const runtime: MissionOrchestrationRuntimeProjection = {
      status: 'running',
      runId: 'run-2',
      goalStatuses: { 'goal-1': 'running' },
      routingRequestCount: 0,
      agents: [
        {
          id: 'completed-agent',
          orchestratorRunId: 'run-1',
          requestRefId: 'request-1',
          label: 'Completed Agent',
          purpose: 'old result',
          status: 'completed',
          plannedAgentId: 'builder',
          createdAt: 1,
        },
        {
          id: 'active-agent',
          orchestratorRunId: 'run-2',
          requestRefId: 'request-2',
          label: 'Active Agent',
          purpose: 'current work',
          status: 'running',
          plannedAgentId: 'builder',
          createdAt: 2,
        },
      ],
    };

    const html = renderToStaticMarkup(<MissionWorkflowGraph plan={plan} runtime={runtime} />);

    expect(html).toContain('Active Agent');
    expect(html).toContain('mission-orchestrator');
    expect(html).toContain('Aggregation owner');
    expect(html).toContain('Agent Architecture');
    expect(html).toContain('Architecture only');
    expect(html).toContain('Mastra projection');
    expect(html).toContain('ADAPTER READY');
    expect(html).not.toContain('Completed Agent');
    expect(html).not.toContain('completed-agent');
  });

  it('separates a dynamic Swarm policy, dynamic Agent blueprint, and Mastra supervisor projection', () => {
    const runtime: MissionOrchestrationRuntimeProjection = {
      status: 'not_started',
      goalStatuses: {},
      routingRequestCount: 0,
      agents: [],
    };
    const supervisorPlan: MissionOrchestrationPlan = {
      ...plan,
      topology: {
        ...plan.topology,
        mode: 'orchestration',
        workflowPattern: 'supervisor',
        topologyRequirement: 'architecture_and_swarm',
        frameworkProjection: {
          framework: 'mastra',
          version: '1.79.0',
          surface: 'supervisor_agent',
          support: 'projection_only',
          primitives: ['Agent({ agents })', '.stream() / .generate()', 'delegation hooks'],
          rationale: 'adaptive delegation requires a supervisor adapter',
        },
        architecture: {
          ...plan.topology.architecture,
          label: 'Supervisor mission architecture',
          relations: [
            {
              fromAgentId: 'mission-orchestrator',
              toAgentId: 'builder',
              kind: 'dispatch',
            },
          ],
        },
        swarm: {
          id: 'mission-swarm:mission-1',
          kind: 'run_private_dynamic',
          label: 'Dynamic Goal Swarm',
          proposalSource: 'ai',
          selectionMode: 'bounded_dynamic',
          coordinationPattern: 'adaptive_supervision',
          scheduling: 'bounded_parallel',
          maximumConcurrency: 1,
          decisionOwnerAgentId: 'mission-orchestrator',
          rationale: 'one bounded dynamic member',
          memberGoalIds: ['goal-1'],
          memberAgentIds: ['builder'],
        },
        dynamicAgentBlueprints: [
          {
            agentId: 'builder',
            role: 'back',
            goalIds: ['goal-1'],
            responsibility: 'Build',
            expectedContribution: 'Implementation',
            validationResponsibility: 'Tests',
            dependsOnAgentIds: [],
          },
        ],
      },
      agents: plan.agents.map(agent =>
        agent.id === 'builder' ? { ...agent, origin: 'dynamic_blueprint' as const } : agent,
      ),
    };

    const html = renderToStaticMarkup(
      <MissionWorkflowGraph plan={supervisorPlan} runtime={runtime} />,
    );

    expect(html).toContain('Bounded Dynamic Swarm');
    expect(html).toContain('adaptive_supervision · max 1');
    expect(html).toContain('DYNAMIC BLUEPRINT');
    expect(html).toContain('Supervisor Agent');
    expect(html).toContain('PROJECTION ONLY');
    expect(html).toMatch(/<path[^>]+data-kind="dispatch"/);
  });
});
