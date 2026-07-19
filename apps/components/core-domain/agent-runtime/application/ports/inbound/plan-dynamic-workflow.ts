import type { ContextAssemblyPlan } from '../../chat-runtime-assembly.js';
import type { ContextInspectionReport } from './inspect-context.js';
import type { ExecutionConfidenceReport } from '../../../domain/confidence/index.js';
import type { RuntimeTaskProfile } from '../../../domain/confidence/index.js';
import type {
  AgentRuntimePhaseRequirementSnapshot,
} from '../../../read-model.js';
import type {
  DynamicAgentDescriptor,
  DynamicWorkflowAgentCapabilityCard,
  DynamicWorkflowDecision,
  DynamicWorkflowEdge,
  DynamicWorkflowMaterializationAgentCandidate,
  DynamicWorkflowMaterializationExpectedOutput,
  DynamicWorkflowMaterializationNodeSource,
  DynamicWorkflowMaterializationNodeTier,
  DynamicWorkflowNode,
  DynamicWorkflowPlan,
  DynamicWorkflowPlanStatus,
  DynamicWorkflowRejectedOption,
  DynamicWorkflowTrigger,
  DynamicWorkflowValidationFinding,
  DynamicWorkflowValidationReport,
  MaterializedDynamicWorkflowNode,
  MaterializedDynamicWorkflowPlan,
} from '../../../domain/workflow-declaration/index.js';

export type DynamicWorkflowNodeSource = DynamicWorkflowMaterializationNodeSource;
export type DynamicWorkflowNodeTier = DynamicWorkflowMaterializationNodeTier;

export type DynamicWorkflowExpectedOutput = DynamicWorkflowMaterializationExpectedOutput;

export type DynamicWorkflowAgentCandidate = DynamicWorkflowMaterializationAgentCandidate;

export type AgentCapabilityCard = DynamicWorkflowAgentCapabilityCard;
export type {
  DynamicWorkflowDecision,
  DynamicWorkflowEdge,
  DynamicWorkflowNode,
  DynamicWorkflowPlan,
  DynamicWorkflowPlanStatus,
  DynamicWorkflowRejectedOption,
  DynamicWorkflowTrigger,
};

export interface PlanDynamicWorkflowInput {
  readonly id: string;
  readonly userInstruction: string;
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly confidence: ExecutionConfidenceReport;
  readonly inspection?: ContextInspectionReport;
  readonly runtimeTaskProfile?: RuntimeTaskProfile;
  readonly availableAgents: readonly DynamicWorkflowAgentCandidate[];
  readonly primaryAgent?: DynamicWorkflowAgentCandidate;
  readonly spawnBudget?: number;
  readonly phaseRequirements?: readonly AgentRuntimePhaseRequirementSnapshot[];
}

export interface PlanDynamicWorkflow {
  conduct(input: PlanDynamicWorkflowInput): DynamicWorkflowPlan;
}

export type {
  DynamicWorkflowValidationFinding,
  DynamicWorkflowValidationReport,
};

export interface ValidateDynamicWorkflowPlanInput {
  readonly plan: DynamicWorkflowPlan;
  readonly availableAgents: readonly AgentCapabilityCard[];
  readonly allowApprovalRequired?: boolean;
}

export interface ValidateDynamicWorkflowPlan {
  conduct(input: ValidateDynamicWorkflowPlanInput): DynamicWorkflowValidationReport;
}

export type {
  DynamicAgentDescriptor,
  MaterializedDynamicWorkflowNode,
  MaterializedDynamicWorkflowPlan,
};

export interface MaterializeDynamicWorkflowPlanInput {
  readonly id: string;
  readonly plan: DynamicWorkflowPlan;
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly userInstruction: string;
  readonly availableAgents: readonly AgentCapabilityCard[];
}

export interface MaterializeDynamicWorkflowPlan {
  conduct(input: MaterializeDynamicWorkflowPlanInput): MaterializedDynamicWorkflowPlan;
}
