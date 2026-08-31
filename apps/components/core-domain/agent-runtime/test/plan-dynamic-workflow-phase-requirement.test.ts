import { describe, expect, it } from 'vitest';
import {
  DefaultDynamicWorkflowPlanDraftInputAssembler,
  DynamicWorkflowPlanProjector,
} from '../application/dynamic-workflow-planning.js';
import type { PlanDynamicWorkflowInput } from '../application/ports/inbound/plan-dynamic-workflow.js';
import type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
  ExecutionConfidenceReport,
} from '../domain/confidence/index.js';
import { DynamicWorkflowSpawnBudget } from '../domain/workflow-declaration/index.js';
import { projectAgentRuntimePhaseRequirementSnapshot } from '../read-model.js';

describe('dynamic workflow phase requirement planning evidence', () => {
  it('projects phase requirement material into plan architecture selection output', () => {
    const projector = new DynamicWorkflowPlanProjector(
      new DefaultDynamicWorkflowPlanDraftInputAssembler(),
    );

    const plan = projector.project({
      request: request(),
      collaboration: collaboration() as never,
      trigger: 'complex_task',
      decision: 'use_registered_agents',
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 2,
        confidence: confidenceReport(),
      }),
    });

    expect(plan.architecture).toEqual({
      phaseRequirementIds: ['phase-runtime-preparation-review'],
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
    expect(plan.policy).toMatchObject({
      spawnBudget: 2,
      maxParallelism: 2,
    });
  });

  it('keeps dynamic workflow plans unchanged when phase requirements are absent', () => {
    const projector = new DynamicWorkflowPlanProjector();

    const plan = projector.project({
      request: {
        ...request(),
        phaseRequirements: undefined,
      },
      collaboration: collaboration() as never,
      trigger: 'complex_task',
      decision: 'single_agent',
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 1,
        confidence: confidenceReport(),
      }),
    });

    expect(plan.architecture).toBeUndefined();
  });

  it('uses loop architecture skill packages as planning-only workflow decision evidence', () => {
    const projector = new DynamicWorkflowPlanProjector();

    const plan = projector.project({
      request: {
        ...request(),
        availableAgents: [
          {
            id: 'loop-planner',
            name: 'Loop Planner',
            skillRefs: [
              {
                name: 'loop-plan-generation',
                descriptorPath:
                  'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
              },
              {
                name: 'design-review',
                descriptorPath:
                  'artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md',
              },
              {
                name: 'skill-extraction',
                packageRef:
                  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/skill-extraction',
              },
            ],
          },
        ],
      },
      collaboration: collaboration() as never,
      trigger: 'complex_task',
      decision: 'use_registered_agents',
      spawnBudget: DynamicWorkflowSpawnBudget.from({
        spawnBudget: 2,
        confidence: confidenceReport(),
      }),
    });

    expect(plan.skillPackagePlanning).toEqual({
      selectedSkillIds: ['loop-plan-generation', 'skill-extraction'],
      selectedSkillCount: 2,
      planningRoleHints: ['loop_plan_generation', 'skill_extraction'],
      workflowPlanningDecision:
        'use loop architecture skill package roles as workflow planning hints',
      validationDepth: 'expanded',
      permissionBoundary: 'planning_only_no_runtime_permission',
      source: 'loop_architecture_skill_package',
    });
    expect(plan.architecture?.runtimeBehaviorBoundary).toBe('planning_output_only');
  });
});

function request(): PlanDynamicWorkflowInput {
  return {
    id: 'workflow-phase-requirement',
    userInstruction: 'Plan runtime preparation review workflow.',
    assemblyPlan: {
      route: 'workspace_edit_plan',
      outputContract: {
        kind: 'workspace_edit_plan',
        requiresVerification: true,
      },
      runtimeExecution: {
        outputRequirement: {
          workflowExpectedOutput: () => 'workspace_edit_plan',
        },
      },
    } as never,
    confidence: confidenceReport(),
    availableAgents: [],
    spawnBudget: 2,
    phaseRequirements: [
      projectAgentRuntimePhaseRequirementSnapshot({
        phaseId: 'phase-runtime-preparation-review',
        phaseName: 'Runtime Preparation Review',
        primaryPattern: 'fan_out_fan_in',
        nestedPatterns: ['generator_validator'],
        roleRequirements: [
          {
            role: 'reviewer',
            responsibility: 'Review runtime preparation evidence from independent perspectives.',
            requiredCapabilities: ['runtime_preparation_review'],
            outputContract: ['review_findings'],
          },
          {
            role: 'synthesizer',
            responsibility: 'Synthesize reviewer findings into one workflow decision.',
            requiredCapabilities: ['evidence_synthesis'],
            outputContract: ['workflow_generation_decision'],
          },
        ],
        artifactBindings: [
          {
            artifactId: 'runtime-phase-requirement-dynamic-workflow-planning-slice',
            artifactKind: 'planning_document',
            source: 'harness_engineering',
            path: 'docs/plan/harness/runtime-phase-requirement-dynamic-workflow-planning-slice.md',
            purpose: 'Select dynamic workflow architecture from phase evidence.',
            fitnessEvidence: {
              status: 'advisory_findings',
              evidenceRefs: ['p1_dynamic_workflow_plan'],
              checkedBy: ['runtime_policy_reviewer'],
            },
          },
        ],
        validationRefs: [
          'core-domain/agent-runtime/test/plan-dynamic-workflow-phase-requirement.test.ts',
        ],
        observationCategories: ['validation_outcome', 'cost_and_latency'],
        findings: ['current planning output does not explain phase architecture selection'],
      }),
    ],
  };
}

function collaboration(): {
  workflowPlanMaterial(): {
    workflowNodes(): { count(): number };
    nodes(): readonly [
      {
        nodeId: string;
        tier: 'team';
        role: string;
        purpose: string;
        source: 'registered-agent';
        requiredContextKinds: readonly string[];
        expectedOutput: string;
      },
      {
        nodeId: string;
        tier: 'dynamic';
        role: string;
        purpose: string;
        source: 'ai-generated';
        requiredContextKinds: readonly string[];
        expectedOutput: string;
      },
    ];
    edges(): readonly [
      {
        fromNodeId: string;
        toNodeId: string;
        handoffStrategy: 'output_summary';
        reason: string;
      },
    ];
    rejectedOptionItems(): readonly [];
  };
} {
  return {
    workflowPlanMaterial() {
      return {
        workflowNodes: () => ({ count: () => 2 }),
        nodes: () => [
          {
            nodeId: 'node-reviewer',
            tier: 'team',
            role: 'reviewer',
            purpose: 'Review runtime preparation evidence.',
            source: 'registered-agent',
            requiredContextKinds: ['phase_requirement'],
            expectedOutput: 'review_findings',
          },
          {
            nodeId: 'node-synthesis',
            tier: 'dynamic',
            role: 'synthesizer',
            purpose: 'Synthesize review findings.',
            source: 'ai-generated',
            requiredContextKinds: ['review_findings'],
            expectedOutput: 'workflow_generation_decision',
          },
        ],
        edges: () => [
          {
            fromNodeId: 'node-reviewer',
            toNodeId: 'node-synthesis',
            handoffStrategy: 'output_summary',
            reason: 'Synthesis consumes independent review output.',
          },
        ],
        rejectedOptionItems: () => [],
      };
    },
  };
}

function confidenceReport(): ExecutionConfidenceReport {
  const dimension = (id: ConfidenceDimensionId): ConfidenceDimensionScore => ({
    id,
    score: 0.72,
    weight: 1,
    reasons: [],
  });

  return {
    score: 0.72,
    threshold: 0.8,
    decision: 'execute_with_review',
    dimensions: {
      ambiguity: dimension('ambiguity'),
      domainComplexity: dimension('domainComplexity'),
      risk: dimension('risk'),
      contextSufficiency: dimension('contextSufficiency'),
      executionReadiness: dimension('executionReadiness'),
      verifiability: dimension('verifiability'),
    },
    spawnBudget: 2,
    recommendedAgents: ['reviewer'],
    requiredApprovals: [],
    missingContext: [],
    risks: ['phase architecture selection requires evidence synthesis'],
    traceSummary: 'Confidence 0.72 / threshold 0.80',
  };
}
