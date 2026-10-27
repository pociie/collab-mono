import { describe, expect, it } from 'vitest';
import {
  MISSION_GOAL_EXECUTION_SCHEMA,
  MISSION_GOAL_LOOP_KNOWLEDGE_REFS,
  MissionGoalExecutionBlockedError,
  MissionGoalExecutionPlan,
  type MissionGoalExecutionContext,
} from './index.js';

function context(): MissionGoalExecutionContext {
  return {
    schema: MISSION_GOAL_EXECUTION_SCHEMA,
    mission: {
      id: 'mission-1',
      title: 'Ship goal workflow',
      detail: { purpose: 'Finish every accepted goal.' },
    },
    topology: {
      source: 'loop_architecture_runtime_projection',
      state: 'candidate',
      mode: 'orchestration',
      workflowPattern: 'pipeline',
      workflowPatternRef:
        'artifacts/loop-architecture/components/agentic-architecture/patterns/pipeline/workflow-pattern.json',
      coordinationPolicyRef:
        'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
      topologyRequirement: 'architecture_and_swarm',
      aggregationOwnerAgentId: 'mission-orchestrator',
      controlRefs: {
        composition:
          'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
        topologySelection:
          'artifacts/loop-architecture/components/agent-execution-topology-selection/component.json',
        coordination:
          'artifacts/loop-architecture/components/agent-architecture-coordination/component.json',
      },
      architecture: {
        id: 'mission-goal-architecture:mission-1',
        kind: 'run_private_dynamic',
        label: 'Goal dependency architecture',
        roleIds: ['mission-orchestrator', 'back', 'review'],
      },
      swarm: {
        id: 'mission-goal-swarm:mission-1',
        kind: 'run_private_dynamic',
        label: 'Dynamic Goal Swarm',
        selectionMode: 'bounded_dynamic',
        scheduling: 'dependency_ordered',
        maximumConcurrency: 2,
        memberGoalIds: ['goal-a', 'goal-b'],
      },
    },
    goals: [
      {
        id: 'goal-a',
        title: 'Implement runtime',
        category: 'engineering',
        status: 'planned',
        detail: { completionCriteria: 'Focused tests pass', validation: 'Run typecheck' },
        agent: { id: 'agent-a', role: 'back', instructions: 'Implement the bounded change.' },
        dependsOn: [],
        effectClaims: [{ resource: 'work-area:back', mode: 'write' }],
        requiresApproval: false,
        validationStatus: 'approved',
      },
      {
        id: 'goal-b',
        title: 'Review runtime',
        category: 'review',
        status: 'planned',
        agent: { id: 'agent-b', role: 'review', instructions: 'Review independently.' },
        dependsOn: ['goal-a'],
        effectClaims: [{ resource: 'work-area:review', mode: 'read' }],
        requiresApproval: false,
        validationStatus: 'approved',
      },
    ],
  };
}

describe('MissionGoalExecutionPlan', () => {
  it('creates one run-private skill and dynamic agent for every goal', () => {
    const snapshot = MissionGoalExecutionPlan.from(context()).snapshot();

    expect(snapshot.status).toBe('ready');
    expect(snapshot.goalCount).toBe(2);
    expect(snapshot.workflow.nodes).toHaveLength(2);
    expect(snapshot.workflow.edges).toEqual([
      expect.objectContaining({ fromNodeId: 'goal-goal-a', toNodeId: 'goal-goal-b' }),
    ]);
    expect(snapshot.workflow.nodes[0]?.dynamicAgent?.runtimeSkills?.[0]).toMatchObject({
      name: 'mission-goal-goal-a',
      source: 'mission_goal_runtime',
      lifetime: 'run',
      goalId: 'goal-a',
      knowledgeRefs: MISSION_GOAL_LOOP_KNOWLEDGE_REFS,
      successEvidence: ['Focused tests pass', 'Run typecheck'],
      effectClaims: [{ resource: 'work-area:back', mode: 'write' }],
    });
    expect(snapshot.workflow.nodes[0]?.instruction).toContain('Run-private skill');
    expect(snapshot.workflow.nodes[0]?.instruction).toContain('pre-route-workflow-resolution.md');
    expect(snapshot.workflow.nodes[0]?.instruction).toContain(
      'Agent Architecture candidate: mission-goal-architecture:mission-1',
    );
    expect(snapshot.workflow.nodes[0]?.instruction).toContain(
      'Do not claim Architecture or Swarm operation',
    );
    expect(snapshot.workflow.nodes[0]?.dynamicAgent?.allowedTools).toEqual(['read_file']);
    expect(snapshot.workflow.nodes[0]?.instruction).toContain('not as authority');
    expect(snapshot.topology?.swarm?.memberGoalIds).toEqual(['goal-a', 'goal-b']);
  });

  it('loads only the versioned mission execution document from context seeds', () => {
    const selected = MissionGoalExecutionPlan.fromContextSeeds([
      {
        kind: 'mission_doc',
        label: 'reference',
        content: JSON.stringify({
          schema: 'collab.mission-context.v1',
          mission: { id: 'mission-1', title: 'Reference only', status: 'active' },
          goals: [],
        }),
      },
      { kind: 'mission_doc', label: 'execution', content: JSON.stringify(context()) },
    ]);

    expect(selected?.snapshot().missionId).toBe('mission-1');
  });

  it('blocks unknown dependencies, cycles, and unadmitted approvals', () => {
    const value = context();
    const invalid: MissionGoalExecutionContext = {
      ...value,
      goals: value.goals.map((goal, index) =>
        index === 0
          ? { ...goal, dependsOn: ['goal-b'], requiresApproval: true }
          : { ...goal, dependsOn: ['goal-a', 'missing'] },
      ),
    };
    const plan = MissionGoalExecutionPlan.from(invalid);

    expect(plan.status()).toBe('blocked');
    expect(plan.findings().map(finding => finding.code)).toEqual(
      expect.arrayContaining(['approval_required', 'unknown_dependency', 'dependency_cycle']),
    );
    expect(() => plan.requireMaterializedWorkflow()).toThrow(MissionGoalExecutionBlockedError);
  });
});
