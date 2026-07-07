import type { ConsensusReport } from '../../../domain/confidence/index.js';

export type DynamicWorkflowConsensusMergeAction =
  | 'proceed'
  | 'proceed_with_approval'
  | 'request_context'
  | 'stop';

export interface MergeDynamicWorkflowConsensusInput {
  readonly route: 'status_query' | 'workspace_edit_plan' | 'model_response';
  readonly baseAnswer?: string;
  readonly consensus?: ConsensusReport;
}

export interface DynamicWorkflowConsensusMergeDecision {
  readonly action: DynamicWorkflowConsensusMergeAction;
  readonly finalAnswer?: string;
  readonly summary: string;
  readonly requiresApproval: boolean;
  readonly shouldStop: boolean;
  readonly shouldRequestContext: boolean;
}

export interface MergeDynamicWorkflowConsensus {
  conduct(input: MergeDynamicWorkflowConsensusInput): DynamicWorkflowConsensusMergeDecision;
}
