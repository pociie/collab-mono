import type {
  DynamicWorkflowMaterializationEdge,
  DynamicWorkflowMaterializationNode,
} from './dynamic-workflow-materialization.js';
import {
  DynamicWorkflowPlanExecutionPolicy,
  DynamicWorkflowPlanningConfidenceDecision,
  DynamicWorkflowPlanningRationale,
  DynamicWorkflowSpawnBudget,
  type DynamicWorkflowApprovalRequirementSource,
  type DynamicWorkflowNodeCountSource,
} from './dynamic-workflow-planning-policy.js';

export type DynamicWorkflowTrigger =
  | 'low_confidence'
  | 'complex_task'
  | 'user_requested_team'
  | 'risk'
  | 'output_contract';

export type DynamicWorkflowDecision =
  | 'single_agent'
  | 'use_registered_agents'
  | 'create_dynamic_agents'
  | 'request_context'
  | 'request_approval'
  | 'stop';

export type DynamicWorkflowPlanStatus =
  | 'planned'
  | 'validated'
  | 'materialized'
  | 'running'
  | 'completed'
  | 'blocked';

export type DynamicWorkflowNode = DynamicWorkflowMaterializationNode;

export type DynamicWorkflowEdge = DynamicWorkflowMaterializationEdge;

export interface DynamicWorkflowRejectedOption {
  readonly role: string;
  readonly reason: string;
}

export interface DynamicWorkflowPlanPolicySnapshot {
  readonly spawnBudget: number;
  readonly requiresApproval: boolean;
  readonly maxParallelism: number;
}

export interface DynamicWorkflowPlan {
  readonly id: string;
  readonly status: DynamicWorkflowPlanStatus;
  readonly trigger: DynamicWorkflowTrigger;
  readonly decision: DynamicWorkflowDecision;
  readonly rationale: string;
  readonly nodes: readonly DynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly rejectedOptions: readonly DynamicWorkflowRejectedOption[];
  readonly policy: DynamicWorkflowPlanPolicySnapshot;
}

export interface DynamicWorkflowPlanDraftInput {
  readonly id: string;
  readonly trigger: DynamicWorkflowTrigger;
  readonly decision: DynamicWorkflowDecision;
  readonly workflowNodes: DynamicWorkflowNodeCountSource;
  readonly nodes: readonly DynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly rejectedOptions: readonly DynamicWorkflowRejectedOption[];
  readonly spawnBudget: DynamicWorkflowSpawnBudget;
  readonly confidence: DynamicWorkflowApprovalRequirementSource;
}

export class DynamicWorkflowPlanDraft {
  private constructor(private readonly value: DynamicWorkflowPlan) {}

  static from(input: DynamicWorkflowPlanDraftInput): DynamicWorkflowPlanDraft {
    const planningDecision = DynamicWorkflowPlanningConfidenceDecision.from(input.decision);
    const planningRationale = DynamicWorkflowPlanningRationale.fromWorkflowNodes(input.workflowNodes);
    const executionPolicy = DynamicWorkflowPlanExecutionPolicy.fromWorkflowNodes({
      workflowNodes: input.workflowNodes,
      spawnBudget: input.spawnBudget,
      confidence: input.confidence,
      planningDecision,
    });

    return new DynamicWorkflowPlanDraft({
      id: input.id,
      status: 'planned',
      trigger: input.trigger,
      decision: input.decision,
      rationale: planningRationale.text(),
      nodes: input.nodes.map(cloneDynamicWorkflowNode),
      edges: input.edges.map(edge => ({ ...edge })),
      rejectedOptions: input.rejectedOptions.map(option => ({ ...option })),
      policy: executionPolicy.snapshot(),
    });
  }

  snapshot(): DynamicWorkflowPlan {
    return {
      ...this.value,
      nodes: this.value.nodes.map(cloneDynamicWorkflowNode),
      edges: this.value.edges.map(edge => ({ ...edge })),
      rejectedOptions: this.value.rejectedOptions.map(option => ({ ...option })),
      policy: { ...this.value.policy },
    };
  }
}

function cloneDynamicWorkflowNode(node: DynamicWorkflowNode): DynamicWorkflowNode {
  return {
    ...node,
    requiredContextKinds: [...node.requiredContextKinds],
  };
}
