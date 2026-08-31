import { describe, expect, it } from 'vitest';
import {
  DynamicWorkflowArchitectureSelection,
  DynamicWorkflowDecisionPolicy,
  DynamicWorkflowPlanDraft,
  DynamicWorkflowPlanExecutionPolicy,
  DynamicWorkflowPlanningConfidenceDecision,
  DynamicWorkflowPlanningNodePresence,
  DynamicWorkflowPlanningPolicyMaterial,
  DynamicWorkflowPlanningRationale,
  DynamicWorkflowReviewEscalationMaterial,
  DynamicWorkflowReviewEscalationPolicy,
  DynamicWorkflowSkillPackagePlanningDecision,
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
    expect(
      policy.shouldPlanReview({
        guardrail: { hasBlockingGuardrail: false },
        confidence: { score: 0.62, threshold: 0.8 },
        lowConfidenceAction: 'add_review_agent',
      }),
    ).toBe(decision.shouldPlanReview());
  });

  it('does not plan a review workflow when confidence is sufficient', () => {
    const decision = policy.decisionFor({
      guardrail: { hasBlockingGuardrail: false },
      confidence: { score: 0.8, threshold: 0.8 },
      lowConfidenceAction: 'add_review_agent',
    });

    expect(decision.shouldPlanReview()).toBe(false);
    expect(decision.reason()).toBe('confidence_sufficient');
    expect(
      policy.shouldPlanReview({
        guardrail: { hasBlockingGuardrail: false },
        confidence: { score: 0.8, threshold: 0.8 },
        lowConfidenceAction: 'add_review_agent',
      }),
    ).toBe(false);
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
    const selected = policy
      .decisionFor({
        guardrail: { hasBlockingGuardrail: false },
        confidence: { score: 0.2, threshold: 0.8 },
        lowConfidenceAction: 'add_review_agent',
      })
      .selectOutcome({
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
    expect(
      policy.triggerFor({
        confidence: {
          belowThreshold: () => true,
          hasRisks: () => false,
        },
        assemblyPlan: { outputContract: {} },
      }),
    ).toBe('low_confidence');

    expect(
      policy.triggerFor({
        confidence: {
          belowThreshold: () => false,
          hasRisks: () => true,
        },
        assemblyPlan: { outputContract: {} },
      }),
    ).toBe('risk');
  });

  it('keeps raw confidence source compatibility for output-contract and complex triggers', () => {
    expect(
      policy.triggerFor({
        confidence: { score: 0.9, threshold: 0.8, risks: [] },
        assemblyPlan: { outputContract: { requiresVerification: true } },
      }),
    ).toBe('output_contract');

    expect(
      policy.triggerFor({
        confidence: { score: 0.9, threshold: 0.8, risks: [] },
        assemblyPlan: { outputContract: {} },
      }),
    ).toBe('complex_task');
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

    expect(
      DynamicWorkflowPlanningPolicyMaterial.from({
        registeredCoverageThreshold: 0.85,
      }).snapshot(),
    ).toEqual({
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

describe('DynamicWorkflowArchitectureSelection', () => {
  it('projects phase requirement material into workflow architecture evidence', () => {
    const selection = DynamicWorkflowArchitectureSelection.fromPhaseRequirements({
      phaseRequirements: [
        {
          phaseId: 'agent-runtime-preparation',
          phaseName: 'Agent Runtime Preparation',
          primaryPattern: 'fan_out_fan_in',
          nestedPatterns: ['generator_validator'],
          decision: 'review_required',
          agentRoleCount: 3,
          artifactBindingCount: 1,
          configurationDecisionCount: 1,
          interruptionCount: 0,
          validationRefCount: 2,
          observationCategoryCount: 1,
          findingCount: 1,
          source: 'report_only',
        },
      ],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 2,
        confidence: {},
      }),
    });

    expect(selection?.snapshot()).toEqual({
      phaseRequirementIds: ['agent-runtime-preparation'],
      primaryPattern: 'fan_out_fan_in',
      nestedPatterns: ['generator_validator'],
      qualitySpeedTokenTradeoff: {
        quality: 'independent reviewer evidence before synthesis',
        speed: 'parallel review may reduce elapsed time when outputs are independent',
        token: 'higher token cost capped by parallelism limit',
      },
      tokenBudgetClass: 'medium',
      parallelismLimit: 2,
      aggregationRule:
        'synthesize independent reviewer outputs through one owner before workflow acceptance',
      conflictRule: 'synthesis owner resolves reviewer disagreements before workflow acceptance',
      synthesisOwner: 'phase_synthesis_owner',
      workflowGenerationDecision:
        'generate bounded parallel reviewer steps followed by one synthesis step',
      runtimeBehaviorBoundary: 'planning_output_only',
      antiPatternGuardrails: [
        'evidence_laundering_guardrail',
        'changed_artifact_and_validation_required',
        'aggregation_rule_required',
        'parallelism_cap_required',
      ],
      source: 'phase_requirement',
    });
  });

  it('keeps supervisor architecture planning-only until lifecycle hardening exists', () => {
    const selection = DynamicWorkflowArchitectureSelection.fromPhaseRequirements({
      phaseRequirements: [
        {
          phaseId: 'a2a-runtime-policy',
          primaryPattern: 'supervisor',
          nestedPatterns: [],
          decision: 'interruption_required',
          agentRoleCount: 4,
          artifactBindingCount: 0,
          configurationDecisionCount: 1,
          interruptionCount: 1,
          validationRefCount: 1,
          observationCategoryCount: 1,
          findingCount: 1,
          source: 'report_only',
        },
      ],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 3,
        confidence: {},
      }),
    });

    expect(selection?.snapshot()).toMatchObject({
      primaryPattern: 'supervisor',
      parallelismLimit: 3,
      tokenBudgetClass: 'high',
      aggregationRule:
        'supervisor synthesis is planning-only unless lifecycle hardening is accepted',
      conflictRule:
        'supervisor conflicts stay planning-only until lifecycle hardening accepts runtime delegation',
      synthesisOwner: 'supervisor_planning_owner',
      workflowGenerationDecision:
        'generate planning-only delegated worker topology with lifecycle gate closed',
      runtimeBehaviorBoundary: 'planning_output_only',
      antiPatternGuardrails: expect.arrayContaining([
        'lifecycle_hardening_required_before_runtime_supervision',
      ]),
    });
  });

  it('selects architecture from aggregated phase evidence instead of only the first phase', () => {
    const selection = DynamicWorkflowArchitectureSelection.fromPhaseRequirements({
      phaseRequirements: [
        {
          phaseId: 'conversation-route-contract',
          primaryPattern: 'pipeline',
          nestedPatterns: [],
          decision: 'ready',
          agentRoleCount: 1,
          artifactBindingCount: 0,
          configurationDecisionCount: 0,
          interruptionCount: 0,
          validationRefCount: 1,
          observationCategoryCount: 0,
          findingCount: 0,
          source: 'report_only',
        },
        {
          phaseId: 'gateway-runtime-review',
          primaryPattern: 'fan_out_fan_in',
          nestedPatterns: ['generator_validator'],
          decision: 'review_required',
          agentRoleCount: 4,
          artifactBindingCount: 1,
          configurationDecisionCount: 1,
          interruptionCount: 1,
          validationRefCount: 2,
          observationCategoryCount: 2,
          findingCount: 2,
          source: 'report_only',
        },
      ],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 3,
        confidence: {},
      }),
    });

    expect(selection?.snapshot()).toMatchObject({
      phaseRequirementIds: ['conversation-route-contract', 'gateway-runtime-review'],
      primaryPattern: 'fan_out_fan_in',
      nestedPatterns: ['generator_validator', 'pipeline'],
      parallelismLimit: 3,
      runtimeBehaviorBoundary: 'planning_output_only',
    });
  });
});

describe('DynamicWorkflowSkillPackagePlanningDecision', () => {
  it('promotes only loop architecture skill package refs into planning decision evidence', () => {
    const decision = DynamicWorkflowSkillPackagePlanningDecision.fromSkillRefs([
      {
        name: 'loop-operation',
        descriptorPath:
          'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation/SKILL.md',
      },
      {
        name: 'design-review',
        descriptorPath:
          'artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md',
      },
      {
        name: 'loop-skill-improvement',
        packageRef:
          'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/loop-skill-improvement',
      },
      {
        name: 'loop-operation',
        packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
      },
    ]);

    expect(decision?.snapshot()).toEqual({
      selectedSkillIds: ['loop-operation', 'loop-skill-improvement'],
      selectedSkillCount: 2,
      planningRoleHints: ['loop_operation', 'loop_skill_improvement'],
      workflowPlanningDecision:
        'use loop architecture skill package roles as workflow planning hints',
      validationDepth: 'expanded',
      permissionBoundary: 'planning_only_no_runtime_permission',
      source: 'loop_architecture_skill_package',
    });
  });

  it('does not create a planning decision for non-framework skill refs', () => {
    const decision = DynamicWorkflowSkillPackagePlanningDecision.fromSkillRefs([
      {
        name: 'typescript',
        descriptorPath: 'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
      },
    ]);

    expect(decision).toBeUndefined();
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
      nodes: [
        {
          nodeId: 'node-primary',
          agentId: 'primary-agent',
          tier: 'team',
          role: 'primary',
          purpose: 'Own the request.',
          source: 'registered-agent',
          requiredContextKinds: ['workspace_root'],
          expectedOutput: 'workspace_edit_plan',
        },
        {
          nodeId: 'node-review',
          tier: 'dynamic',
          role: 'risk_reviewer',
          purpose: 'Review risk.',
          source: 'ai-generated',
          requiredContextKinds: ['git_diff'],
          expectedOutput: 'risk_review',
        },
      ],
      edges: [
        {
          fromNodeId: 'node-primary',
          toNodeId: 'node-review',
          handoffStrategy: 'output_summary',
          reason: 'Review primary output.',
        },
      ],
      rejectedOptions: [
        {
          role: 'test_planner',
          reason: 'spawn budget 2을 초과합니다.',
        },
      ],
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 3,
        confidence: {},
      }),
      confidence: {
        requiresApproval: () => false,
      },
      architecture: {
        phaseRequirementIds: ['agent-runtime-preparation'],
        primaryPattern: 'fan_out_fan_in',
        nestedPatterns: ['generator_validator'],
        qualitySpeedTokenTradeoff: {
          quality: 'independent reviewer evidence before synthesis',
          speed: 'parallel review may reduce elapsed time when outputs are independent',
          token: 'higher token cost capped by parallelism limit',
        },
        tokenBudgetClass: 'medium',
        parallelismLimit: 2,
        aggregationRule:
          'synthesize independent reviewer outputs through one owner before workflow acceptance',
        conflictRule: 'synthesis owner resolves reviewer disagreements before workflow acceptance',
        synthesisOwner: 'phase_synthesis_owner',
        workflowGenerationDecision:
          'generate bounded parallel reviewer steps followed by one synthesis step',
        runtimeBehaviorBoundary: 'planning_output_only',
        antiPatternGuardrails: ['parallelism_cap_required'],
        source: 'phase_requirement',
      },
    });

    expect(draft.snapshot()).toEqual({
      id: 'workflow-1',
      status: 'planned',
      trigger: 'low_confidence',
      decision: 'request_approval',
      rationale: '2개 workflow node가 현재 작업 맥락에 필요합니다.',
      architecture: {
        phaseRequirementIds: ['agent-runtime-preparation'],
        primaryPattern: 'fan_out_fan_in',
        nestedPatterns: ['generator_validator'],
        qualitySpeedTokenTradeoff: {
          quality: 'independent reviewer evidence before synthesis',
          speed: 'parallel review may reduce elapsed time when outputs are independent',
          token: 'higher token cost capped by parallelism limit',
        },
        tokenBudgetClass: 'medium',
        parallelismLimit: 2,
        aggregationRule:
          'synthesize independent reviewer outputs through one owner before workflow acceptance',
        conflictRule: 'synthesis owner resolves reviewer disagreements before workflow acceptance',
        synthesisOwner: 'phase_synthesis_owner',
        workflowGenerationDecision:
          'generate bounded parallel reviewer steps followed by one synthesis step',
        runtimeBehaviorBoundary: 'planning_output_only',
        antiPatternGuardrails: ['parallelism_cap_required'],
        source: 'phase_requirement',
      },
      nodes: [
        {
          nodeId: 'node-primary',
          agentId: 'primary-agent',
          tier: 'team',
          role: 'primary',
          purpose: 'Own the request.',
          source: 'registered-agent',
          requiredContextKinds: ['workspace_root'],
          expectedOutput: 'workspace_edit_plan',
        },
        {
          nodeId: 'node-review',
          tier: 'dynamic',
          role: 'risk_reviewer',
          purpose: 'Review risk.',
          source: 'ai-generated',
          requiredContextKinds: ['git_diff'],
          expectedOutput: 'risk_review',
        },
      ],
      edges: [
        {
          fromNodeId: 'node-primary',
          toNodeId: 'node-review',
          handoffStrategy: 'output_summary',
          reason: 'Review primary output.',
        },
      ],
      rejectedOptions: [
        {
          role: 'test_planner',
          reason: 'spawn budget 2을 초과합니다.',
        },
      ],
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
      nodes: [
        {
          nodeId: 'node-primary',
          agentId: 'primary-agent',
          tier: 'team',
          role: 'primary',
          purpose: 'Own the request.',
          source: 'registered-agent',
          requiredContextKinds: ['workspace_root'],
          expectedOutput: 'final_answer',
        },
      ],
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
      architecture?: {
        phaseRequirementIds: string[];
        nestedPatterns: string[];
        antiPatternGuardrails: string[];
        qualitySpeedTokenTradeoff: { quality: string };
      };
    };

    first.nodes[0]!.requiredContextKinds.push('mutated');
    first.policy.maxParallelism = 99;
    if (first.architecture) {
      first.architecture.phaseRequirementIds.push('mutated-phase');
      first.architecture.nestedPatterns.push('supervisor');
      first.architecture.antiPatternGuardrails.push('mutated-guardrail');
      first.architecture.qualitySpeedTokenTradeoff.quality = 'mutated';
    }

    const second = draft.snapshot();

    expect(second.nodes[0]!.requiredContextKinds).toEqual(['workspace_root']);
    expect(second.policy.maxParallelism).toBe(1);
    expect(second.architecture).toBeUndefined();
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

    expect(() => DynamicWorkflowPlanningRationale.fromNodeCount(-1)).toThrow(
      'Workflow node count must be a finite non-negative number.',
    );
  });
});

describe('DynamicWorkflowDecisionPolicy', () => {
  const policy = new DynamicWorkflowDecisionPolicy();

  it('describes dynamic workflow planning choices as reusable value objects', () => {
    const choice = policy.choiceFor({
      nodes: [{ tier: 'team' }, { tier: 'dynamic' }],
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
    expect(
      policy.decide({
        nodes: [{ tier: 'team' }, { tier: 'dynamic' }],
        rejected: [],
        confidenceDecision: 'execute_with_review',
      }),
    ).toBe(choice.decision());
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
    expect(
      policy
        .choiceFor({
          nodes: [],
          rejected: [],
          confidenceDecision: 'stop',
        })
        .snapshot(),
    ).toEqual({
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
    expect(
      DynamicWorkflowPlanningConfidenceDecision.from('request_approval').requestsApproval(),
    ).toBe(true);
    expect(DynamicWorkflowPlanningConfidenceDecision.from('single_agent').requestsApproval()).toBe(
      false,
    );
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
