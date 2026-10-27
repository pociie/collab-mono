import { describe, expect, it } from 'vitest';
import type {
  AgentEntryItem,
  GoalSummaryItem,
  HarnessContextItem,
  WorkflowPlan,
} from './mission-workflow-plan.js';
import { qualifyMissionWorkflowPlan } from './mission-workflow-plan-qualification.js';

const goals: GoalSummaryItem[] = [
  {
    goalId: 'goal-a',
    title: 'Build',
    category: 'engineering',
    suggestedAgentKinds: ['back'],
    deliverable: 'implementation',
    completionCriteria: 'tests pass',
    validation: 'focused test',
    effectClaims: [{ resource: 'source:a', mode: 'write' }],
  },
  {
    goalId: 'goal-b',
    title: 'Document',
    category: 'documentation',
    suggestedAgentKinds: ['doc'],
    deliverable: 'guide',
    completionCriteria: 'guide is complete',
    validation: 'link check',
    dependsOn: ['goal-a'],
    effectClaims: [{ resource: 'docs:b', mode: 'write' }],
  },
];

const entries: AgentEntryItem[] = [
  {
    agent: { id: 'backend', scope: ['back'] },
    policy: {
      requiresApproval: false,
      allowModelOverride: false,
      allowInstructionAppend: false,
      preferredModel: 'model-a',
    },
  },
  {
    agent: { id: 'writer', scope: ['doc'] },
    policy: {
      requiresApproval: false,
      allowModelOverride: false,
      allowInstructionAppend: false,
      preferredModel: 'model-a',
    },
  },
];

const harnessContext: HarnessContextItem = {
  harnessFlows: [
    {
      id: 'build-to-doc',
      from: 'backend',
      to: 'writer',
      trigger: 'upstream_complete',
      reviewGate: 'auto',
      limits: { maxCoordination: 2 },
    },
  ],
  harnessSettings: {},
};

function pipelinePlan(): WorkflowPlan {
  return {
    missionId: 'mission-1',
    generatedAt: '2026-10-27T00:00:00.000Z',
    source: 'llm',
    reasoning: 'ordered output chain',
    confidence: 0.9,
    risks: [],
    warnings: [],
    workflowPatternDecision: {
      workflowPattern: 'pipeline',
      coordinationPolicyRef:
        'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
      topologyRequirement: 'architecture_only',
      aggregationOwnerAgentId: 'mission-orchestrator',
      rationale: 'The second bounded output consumes the first.',
      activationEvidence: [
        'ordered_dependency',
        'exact_output_contract',
        'single_aggregation_owner',
      ],
      rejectedPatternIds: ['fan_out_fan_in'],
    },
    agentTopologyProposal: {
      architectureCandidate: {
        candidateId: 'mission-architecture:mission-1',
        kind: 'run_private_candidate',
        patternBinding: 'primary',
        aggregationOwnerAgentId: 'mission-orchestrator',
        roleIds: ['mission-orchestrator', 'back', 'doc'],
        agentIds: ['mission-orchestrator', 'backend', 'writer'],
        relations: [
          { fromAgentId: 'backend', toAgentId: 'writer', kind: 'handoff' },
          { fromAgentId: 'writer', toAgentId: 'mission-orchestrator', kind: 'handoff' },
        ],
        rationale: 'two ordered roles and one aggregation owner',
      },
      swarmCandidate: null,
      dynamicAgentBlueprints: [],
    },
    steps: [
      {
        goalId: 'goal-a',
        agentId: 'backend',
        agentRole: 'back',
        parallelWith: [],
        trigger: 'always',
        decisionGate: 'auto',
        reasoning: 'first stage',
      },
      {
        goalId: 'goal-b',
        agentId: 'writer',
        agentRole: 'doc',
        parallelWith: [],
        trigger: 'upstream_complete',
        decisionGate: 'auto',
        reasoning: 'second stage',
      },
    ],
  };
}

describe('qualifyMissionWorkflowPlan', () => {
  it('qualifies an allowlisted pattern only when policy, owner, topology, and evidence agree', () => {
    expect(
      qualifyMissionWorkflowPlan({
        plan: pipelinePlan(),
        goals,
        teamAgentEntries: entries,
        harnessContext,
      }),
    ).toMatchObject({
      status: 'qualified',
      missingEvidence: [],
      findings: [],
      aggregationOwnerAgentId: 'mission-orchestrator',
    });
  });

  it('rejects a mismatched coordination policy and aggregation owner', () => {
    const plan = pipelinePlan();
    const decision = plan.workflowPatternDecision!;
    const result = qualifyMissionWorkflowPlan({
      plan: {
        ...plan,
        workflowPatternDecision: {
          ...decision,
          coordinationPolicyRef: 'not-allowlisted',
          aggregationOwnerAgentId: 'writer',
        },
      },
      goals,
      teamAgentEntries: entries,
      harnessContext,
    });

    expect(result.status).toBe('unqualified');
    expect(result.findings).toEqual(
      expect.arrayContaining(['coordination_policy_mismatch', 'aggregation_owner_mismatch']),
    );
  });

  it('rejects an AI architecture candidate that does not cover the planned agents', () => {
    const plan = pipelinePlan();
    const result = qualifyMissionWorkflowPlan({
      plan: {
        ...plan,
        agentTopologyProposal: {
          ...plan.agentTopologyProposal!,
          architectureCandidate: {
            ...plan.agentTopologyProposal!.architectureCandidate,
            agentIds: ['mission-orchestrator', 'backend'],
          },
        },
      },
      goals,
      teamAgentEntries: entries,
      harnessContext,
    });

    expect(result.status).toBe('unqualified');
    expect(result.findings).toContain('architecture_agent_coverage_mismatch');
  });

  it('rejects a Swarm candidate when the topology is architecture-only', () => {
    const plan = pipelinePlan();
    const result = qualifyMissionWorkflowPlan({
      plan: {
        ...plan,
        agentTopologyProposal: {
          ...plan.agentTopologyProposal!,
          swarmCandidate: {
            candidateId: 'mission-swarm:mission-1',
            kind: 'run_private_candidate',
            selectionMode: 'static',
            coordinationPattern: 'ordered_handoff',
            scheduling: 'dependency_ordered',
            maximumConcurrency: 1,
            decisionOwnerAgentId: 'mission-orchestrator',
            memberAgentIds: ['backend', 'writer'],
            rationale: 'invalid extra swarm',
          },
        },
      },
      goals,
      teamAgentEntries: entries,
      harnessContext,
    });

    expect(result.status).toBe('unqualified');
    expect(result.findings).toContain('unexpected_swarm_candidate');
  });

  it('rejects parallel agents whose declared effects conflict', () => {
    const parallelGoals = goals.map(goal => ({
      ...goal,
      dependsOn: [],
      effectClaims: [{ resource: 'shared:report', mode: 'write' as const }],
    }));
    const plan: WorkflowPlan = {
      ...pipelinePlan(),
      workflowPatternDecision: {
        workflowPattern: 'fan_out_fan_in',
        coordinationPolicyRef:
          'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json',
        topologyRequirement: 'architecture_only',
        aggregationOwnerAgentId: 'mission-orchestrator',
        rationale: 'parallel candidates',
        activationEvidence: [
          'multiple_independent',
          'partitionable_context',
          'declared_aggregation_owner',
        ],
        rejectedPatternIds: ['pipeline'],
      },
      steps: pipelinePlan().steps.map((step, index, all) => ({
        ...step,
        trigger: 'always',
        parallelWith: [all[index === 0 ? 1 : 0]!.goalId],
      })),
    };

    const result = qualifyMissionWorkflowPlan({
      plan,
      goals: parallelGoals,
      teamAgentEntries: entries,
      harnessContext,
    });

    expect(result.status).toBe('unqualified');
    expect(result.findings.some(finding => finding.startsWith('parallel_effect_conflict:'))).toBe(
      true,
    );
    expect(result.missingEvidence).toContain('partitionable_context');
  });

  it('qualifies a bounded dynamic Supervisor proposal with an exact Agent blueprint', () => {
    const base = pipelinePlan();
    const dynamicAgentId = 'mission-back-goal-a';
    const result = qualifyMissionWorkflowPlan({
      plan: {
        ...base,
        workflowPatternDecision: {
          workflowPattern: 'supervisor',
          coordinationPolicyRef:
            'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/adaptive-supervision/coordination-policy.json',
          topologyRequirement: 'architecture_and_swarm',
          aggregationOwnerAgentId: 'mission-orchestrator',
          rationale: 'one bounded dynamic member fills a missing admitted role',
          activationEvidence: [
            'dynamic_contribution_shape',
            'qualified_member_bounds',
            'supervision_owner',
          ],
          rejectedPatternIds: ['pipeline'],
        },
        agentTopologyProposal: {
          architectureCandidate: {
            candidateId: 'mission-architecture:mission-1',
            kind: 'run_private_candidate',
            patternBinding: 'primary',
            aggregationOwnerAgentId: 'mission-orchestrator',
            roleIds: ['mission-orchestrator', 'back', 'doc'],
            agentIds: ['mission-orchestrator', dynamicAgentId, 'writer'],
            relations: [
              {
                fromAgentId: 'mission-orchestrator',
                toAgentId: dynamicAgentId,
                kind: 'dispatch',
              },
              {
                fromAgentId: 'mission-orchestrator',
                toAgentId: 'writer',
                kind: 'dispatch',
              },
            ],
            rationale: 'bounded supervisor architecture',
          },
          swarmCandidate: {
            candidateId: 'mission-swarm:mission-1',
            kind: 'run_private_candidate',
            selectionMode: 'bounded_dynamic',
            coordinationPattern: 'adaptive_supervision',
            scheduling: 'bounded_parallel',
            maximumConcurrency: 2,
            decisionOwnerAgentId: 'mission-orchestrator',
            memberAgentIds: [dynamicAgentId, 'writer'],
            rationale: 'bounded member set and one supervision owner',
          },
          dynamicAgentBlueprints: [
            {
              agentId: dynamicAgentId,
              role: 'back',
              goalIds: ['goal-a'],
              responsibility: 'Build the implementation.',
              expectedContribution: 'Validated implementation.',
              validationResponsibility: 'Run the focused test.',
              dependsOnAgentIds: [],
            },
          ],
        },
        steps: base.steps.map((step, index) =>
          index === 0 ? { ...step, agentId: dynamicAgentId } : step,
        ),
      },
      goals,
      teamAgentEntries: entries.filter(entry => entry.agent.id !== 'backend'),
      harnessContext,
    });

    expect(result).toMatchObject({ status: 'qualified', findings: [], missingEvidence: [] });
  });

  it('rejects a dynamic member whose role is outside the goal and team policy boundary', () => {
    const base = pipelinePlan();
    const result = qualifyMissionWorkflowPlan({
      plan: {
        ...base,
        workflowPatternDecision: {
          workflowPattern: 'supervisor',
          coordinationPolicyRef:
            'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/adaptive-supervision/coordination-policy.json',
          topologyRequirement: 'architecture_and_swarm',
          aggregationOwnerAgentId: 'mission-orchestrator',
          rationale: 'bounded dynamic members',
          activationEvidence: [
            'dynamic_contribution_shape',
            'qualified_member_bounds',
            'supervision_owner',
          ],
          rejectedPatternIds: ['pipeline'],
        },
        steps: base.steps.map((step, index) =>
          index === 0
            ? { ...step, agentId: 'dynamic-unadmitted', agentRole: 'devops' as const }
            : step,
        ),
      },
      goals,
      teamAgentEntries: entries,
      harnessContext,
    });

    expect(result.status).toBe('unqualified');
    expect(result.findings).toContain('agent_role_not_admitted:goal-a');
  });
});
