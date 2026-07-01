import { describe, expect, it } from 'vitest';
import {
  DynamicWorkflowDecisionPolicy,
  DynamicWorkflowPlanDraft,
  DynamicWorkflowPlanExecutionPolicy,
  DynamicWorkflowPlanningConfidenceDecision,
  DynamicWorkflowPlanningNodePresence,
  DynamicWorkflowPlanningPolicyMaterial,
  DynamicWorkflowPlanningRationale,
  DynamicWorkflowReviewEscalationMaterial,
  DynamicWorkflowReviewEscalationPolicy,
  DynamicWorkflowSpawnBudget,
  DynamicWorkflowTriggerPolicy,
} from './index.js';

describe('DynamicWorkflowReviewEscalationPolicy', () => {
  const policy = new DynamicWorkflowReviewEscalationPolicy();

  it('plans a review workflow only for low confidence add-review escalation', () => {
    const decision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.62, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    });

    expect(decision.shouldPlanReview()).toBe(true);
    expect(decision.reason()).toBe('review_agent_requested');
    expect(decision.snapshot()).toEqual({
      shouldPlanReview: true,
      reason: 'review_agent_requested',
    });
    expect(policy.shouldPlanReview({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.62, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    })).toBe(decision.shouldPlanReview());
  });

  it('does not plan a review workflow when confidence is sufficient', () => {
    const decision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.8, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    });

    expect(decision.shouldPlanReview()).toBe(false);
    expect(decision.reason()).toBe('confidence_sufficient');
    expect(policy.shouldPlanReview({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.8, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    })).toBe(false);
  });

  it('uses confidence posture behavior instead of requiring raw score fields', () => {
    const decision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: {
        belowThreshold: () => true,
      },
      lowConfidenceAction: 'add_review_agent',
    });

    expect(decision.shouldPlanReview()).toBe(true);
    expect(decision.reason()).toBe('review_agent_requested');
  });

  it('uses guardrail posture behavior instead of requiring raw guardrail flags', () => {
    const decision = policy.decisionFor({
      guardrail: {
        blocksPreparation: () => true,
      },
      confidence: {
        belowThreshold: () => true,
      },
      lowConfidenceAction: 'add_review_agent',
    });

    expect(decision.shouldPlanReview()).toBe(false);
    expect(decision.reason()).toBe('blocked_by_guardrail');
  });

  it('normalizes review escalation material for policy collaboration', () => {
    const material = DynamicWorkflowReviewEscalationMaterial.from({
      guardrail: {
        blocksPreparation: () => false,
      },
      confidence: {
        belowThreshold: () => true,
      },
      lowConfidenceAction: 'add_review_agent',
    });
    const decision = policy.decisionFor(material.escalationSource());

    expect(material.guardrail().blocksPreparation()).toBe(false);
    expect(material.confidence().belowThreshold()).toBe(true);
    expect(material.lowConfidenceAction()).toBe('add_review_agent');
    expect(decision.shouldPlanReview()).toBe(true);
    expect(decision.reason()).toBe('review_agent_requested');
  });

  it('does not plan a review workflow when guardrails block execution or a different action is requested', () => {
    const guardrailDecision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: true },
      confidence: { score: 0.2, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    });
    expect(guardrailDecision.shouldPlanReview()).toBe(false);
    expect(guardrailDecision.reason()).toBe('blocked_by_guardrail');

    const actionDecision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.2, threshold: 0.8 },
      lowConfidenceAction: 'request_context',
    });
    expect(actionDecision.shouldPlanReview()).toBe(false);
    expect(actionDecision.reason()).toBe('different_low_confidence_action');
  });

  it('selects collaboration outcome by escalation reason without exposing boolean branching', () => {
    const selected = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.2, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    }).selectOutcome({
      reviewAgentRequested: () => 'plan-review-workflow',
      blockedByGuardrail: () => 'guardrail-blocked',
      confidenceSufficient: () => 'capability-only',
      differentLowConfidenceAction: () => 'different-action',
    });

    expect(selected).toBe('plan-review-workflow');
  });
});

describe('DynamicWorkflowTriggerPolicy', () => {
  const policy = new DynamicWorkflowTriggerPolicy();

  it('uses confidence posture behavior when selecting low-confidence and risk triggers', () => {
    expect(policy.triggerFor({
      confidence: {
        belowThreshold: () => true,
        hasRisks: () => false,
      },
      assemblyPlan: { outputContract: {} },
    })).toBe('low_confidence');

    expect(policy.triggerFor({
      confidence: {
        belowThreshold: () => false,
        hasRisks: () => true,
      },
      assemblyPlan: { outputContract: {} },
    })).toBe('risk');
  });

  it('keeps raw confidence source compatibility for output-contract and complex triggers', () => {
    expect(policy.triggerFor({
      confidence: { score: 0.9, threshold: 0.8, risks: [] },
      assemblyPlan: { outputContract: { requiresVerification: true } },
    })).toBe('output_contract');

    expect(policy.triggerFor({
      confidence: { score: 0.9, threshold: 0.8, risks: [] },
      assemblyPlan: { outputContract: {} },
    })).toBe('complex_task');
  });
});

describe('DynamicWorkflowSpawnBudget', () => {
  it('answers max parallelism as a domain read for planned workflow nodes', () => {
    const budget = DynamicWorkflowSpawnBudget.from({
      spawnBudget: 3,
      confidence: {},
    });

    expect(budget.parallelismForNodeCount(0)).toBe(1);
    expect(budget.parallelismForNodeCount(2)).toBe(2);
    expect(budget.parallelismForNodeCount(5)).toBe(3);
  });
});

describe('DynamicWorkflowPlanningNodePresence', () => {
  it('answers node count collaboration questions as a value object', () => {
    const empty = DynamicWorkflowPlanningNodePresence.from({ count: () => 0 });
    const single = DynamicWorkflowPlanningNodePresence.from({ count: () => 1 });
    const multiple = DynamicWorkflowPlanningNodePresence.from({ count: () => 2 });

    expect(empty.empty()).toBe(true);
    expect(empty.requiresRegisteredAgentWorkflow()).toBe(false);
    expect(single.empty()).toBe(false);
    expect(single.requiresRegisteredAgentWorkflow()).toBe(false);
    expect(multiple.empty()).toBe(false);
    expect(multiple.requiresRegisteredAgentWorkflow()).toBe(true);
    expect(multiple.snapshot()).toEqual({
      nodeCount: 2,
      empty: false,
      requiresRegisteredAgentWorkflow: true,
    });
  });
});

describe('DynamicWorkflowPlanningPolicyMaterial', () => {
  it('owns default collaboration coverage thresholds and override merging', () => {
    expect(DynamicWorkflowPlanningPolicyMaterial.defaults().snapshot()).toEqual({
      primaryCoverageThreshold: 0.7,
      registeredCoverageThreshold: 0.7,
    });

    expect(DynamicWorkflowPlanningPolicyMaterial.from({
      registeredCoverageThreshold: 0.85,
    }).snapshot()).toEqual({
      primaryCoverageThreshold: 0.7,
      registeredCoverageThreshold: 0.85,
    });
  });
});

describe('DynamicWorkflowPlanExecutionPolicy', () => {
  it('projects dynamic workflow execution policy from collaboration and approval posture', () => {
    const policy = DynamicWorkflowPlanExecutionPolicy.fromWorkflowNodes({
      workflowNodes: {
        count: () => 4,
      },
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 3,
        confidence: {},
      }),
      confidence: {
        requiresApproval: () => false,
      },
      planningDecision: DynamicWorkflowPlanningConfidenceDecision.from('request_approval'),
    });

    expect(policy.requiresApproval()).toBe(true);
    expect(policy.maxParallelism()).toBe(3);
    expect(policy.snapshot()).toEqual({
      spawnBudget: 3,
      requiresApproval: true,
      maxParallelism: 3,
    });
  });

  it('keeps approval off when confidence and planning decision allow immediate execution', () => {
    const policy = DynamicWorkflowPlanExecutionPolicy.from({
      nodeCount: 1,
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 2,
        confidence: {},
      }),
      confidence: {
        requiresApproval: () => false,
      },
      planningDecision: DynamicWorkflowPlanningConfidenceDecision.from('single_agent'),
    });

    expect(policy.snapshot()).toEqual({
      spawnBudget: 2,
      requiresApproval: false,
      maxParallelism: 1,
    });
  });
});

describe('DynamicWorkflowPlanDraft', () => {
  it('prepares planned workflow output material from collaboration reads and governance posture', () => {
    const draft = DynamicWorkflowPlanDraft.from({
      id: 'workflow-1',
      trigger: 'low_confidence',
      decision: 'request_approval',
      workflowNodes: {
        count: () => 2,
      },
      nodes: [{
        nodeId: 'node-primary',
        agentId: 'primary-agent',
        tier: 'team',
        role: 'primary',
        purpose: 'Own the request.',
        source: 'registered-agent',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }, {
        nodeId: 'node-review',
        tier: 'dynamic',
        role: 'risk_reviewer',
        purpose: 'Review risk.',
        source: 'ai-generated',
        requiredContextKinds: ['git_diff'],
        expectedOutput: 'risk_review',
      }],
      edges: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-review',
        handoffStrategy: 'output_summary',
        reason: 'Review primary output.',
      }],
      rejectedOptions: [{
        role: 'test_planner',
        reason: 'spawn budget 2을 초과합니다.',
      }],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 3,
        confidence: {},
      }),
      confidence: {
        requiresApproval: () => false,
      },
    });

    expect(draft.snapshot()).toEqual({
      id: 'workflow-1',
      status: 'planned',
      trigger: 'low_confidence',
      decision: 'request_approval',
      rationale: '2개 workflow node가 현재 작업 맥락에 필요합니다.',
      nodes: [{
        nodeId: 'node-primary',
        agentId: 'primary-agent',
        tier: 'team',
        role: 'primary',
        purpose: 'Own the request.',
        source: 'registered-agent',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }, {
        nodeId: 'node-review',
        tier: 'dynamic',
        role: 'risk_reviewer',
        purpose: 'Review risk.',
        source: 'ai-generated',
        requiredContextKinds: ['git_diff'],
        expectedOutput: 'risk_review',
      }],
      edges: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-review',
        handoffStrategy: 'output_summary',
        reason: 'Review primary output.',
      }],
      rejectedOptions: [{
        role: 'test_planner',
        reason: 'spawn budget 2을 초과합니다.',
      }],
      policy: {
        spawnBudget: 3,
        requiresApproval: true,
        maxParallelism: 2,
      },
    });
  });

  it('keeps planned workflow output snapshots isolated from mutation', () => {
    const draft = DynamicWorkflowPlanDraft.from({
      id: 'workflow-1',
      trigger: 'complex_task',
      decision: 'single_agent',
      workflowNodes: {
        count: () => 1,
      },
      nodes: [{
        nodeId: 'node-primary',
        agentId: 'primary-agent',
        tier: 'team',
        role: 'primary',
        purpose: 'Own the request.',
        source: 'registered-agent',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'final_answer',
      }],
      edges: [],
      rejectedOptions: [],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 2,
        confidence: {},
      }),
      confidence: {
        requiresApproval: () => false,
      },
    });
    const first = draft.snapshot() as unknown as {
      nodes: Array<{ requiredContextKinds: string[] }>;
      edges: Array<{ reason: string }>;
      rejectedOptions: Array<{ reason: string }>;
      policy: { maxParallelism: number };
    };

    first.nodes[0]!.requiredContextKinds.push('mutated');
    first.policy.maxParallelism = 99;

    const second = draft.snapshot();

    expect(second.nodes[0]!.requiredContextKinds).toEqual(['workspace_root']);
    expect(second.policy.maxParallelism).toBe(1);
  });
});

describe('DynamicWorkflowPlanningRationale', () => {
  it('answers planning rationale text from workflow node count', () => {
    const single = DynamicWorkflowPlanningRationale.fromNodeCount(1);
    expect(single.requiresMultipleWorkflowNodes()).toBe(false);
    expect(single.text()).toBe('등록 agent 하나로 처리 가능한 작업으로 판단했습니다.');

    const multiple = DynamicWorkflowPlanningRationale.fromWorkflowNodes({
      count: () => 3,
    });
    expect(multiple.requiresMultipleWorkflowNodes()).toBe(true);
    expect(multiple.nodeCount()).toBe(3);
    expect(multiple.text()).toBe('3개 workflow node가 현재 작업 맥락에 필요합니다.');

    expect(() => DynamicWorkflowPlanningRationale.fromNodeCount(-1))
      .toThrow('Workflow node count must be a finite non-negative number.');
  });
});

describe('DynamicWorkflowDecisionPolicy', () => {
  const policy = new DynamicWorkflowDecisionPolicy();

  it('describes dynamic workflow planning choices as reusable value objects', () => {
    const choice = policy.choiceFor({
      nodes: [
        { tier: 'team' },
        { tier: 'dynamic' },
      ],
      rejected: [],
      confidenceDecision: 'execute_with_review',
    });

    expect(choice.decision()).toBe('create_dynamic_agents');
    expect(choice.reason()).toBe('dynamic_agent_required');
    expect(choice.createsDynamicAgents()).toBe(true);
    expect(choice.usesRegisteredAgents()).toBe(false);
    expect(choice.requestsContext()).toBe(false);
    expect(choice.requestsApproval()).toBe(false);
    expect(choice.snapshot()).toEqual({
      decision: 'create_dynamic_agents',
      reason: 'dynamic_agent_required',
      nodeCount: 2,
      rejectedOptionCount: 0,
    });
    expect(policy.decide({
      nodes: [
        { tier: 'team' },
        { tier: 'dynamic' },
      ],
      rejected: [],
      confidenceDecision: 'execute_with_review',
    })).toBe(choice.decision());
  });

  it('chooses from collaboration read sources instead of requiring raw arrays', () => {
    const choice = policy.choiceForCollaboration({
      workflowNodes: {
        count: () => 2,
        requiresDynamicAgents: () => true,
      },
      rejectedOptions: {
        count: () => 0,
        hasRejectedOptions: () => false,
      },
      confidenceDecision: 'execute_with_review',
    });

    expect(choice.decision()).toBe('create_dynamic_agents');
    expect(choice.reason()).toBe('dynamic_agent_required');
    expect(choice.snapshot()).toEqual({
      decision: 'create_dynamic_agents',
      reason: 'dynamic_agent_required',
      nodeCount: 2,
      rejectedOptionCount: 0,
    });
  });

  it('records context request reasons when collaboration candidates were rejected', () => {
    const choice = policy.choiceFor({
      nodes: [{ tier: 'team' }],
      rejected: [{ role: 'risk_reviewer' }],
      confidenceDecision: 'single_agent',
    });

    expect(choice.decision()).toBe('request_context');
    expect(choice.reason()).toBe('rejected_options_require_context');
    expect(choice.requestsContext()).toBe(true);
    expect(choice.snapshot()).toEqual({
      decision: 'request_context',
      reason: 'rejected_options_require_context',
      nodeCount: 1,
      rejectedOptionCount: 1,
    });
  });

  it('keeps confidence stop and approval waits explicit', () => {
    expect(policy.choiceFor({
      nodes: [],
      rejected: [],
      confidenceDecision: 'stop',
    }).snapshot()).toEqual({
      decision: 'stop',
      reason: 'confidence_stop',
      nodeCount: 0,
      rejectedOptionCount: 0,
    });

    const approvalChoice = policy.choiceFor({
      nodes: [],
      rejected: [],
      confidenceDecision: 'request_approval',
    });

    expect(approvalChoice.decision()).toBe('request_approval');
    expect(approvalChoice.reason()).toBe('approval_requested_without_nodes');
    expect(approvalChoice.requestsApproval()).toBe(true);
    expect(DynamicWorkflowPlanningConfidenceDecision.from('request_approval').requestsApproval()).toBe(true);
    expect(DynamicWorkflowPlanningConfidenceDecision.from('single_agent').requestsApproval()).toBe(false);
  });

  it('uses confidence decision behavior instead of requiring a raw decision string', () => {
    const contextChoice = policy.choiceFor({
      nodes: [],
      rejected: [],
      confidenceDecision: {
        decision: () => 'request_context',
      },
    });

    expect(contextChoice.decision()).toBe('request_context');
    expect(contextChoice.reason()).toBe('context_requested_without_nodes');
  });
});
