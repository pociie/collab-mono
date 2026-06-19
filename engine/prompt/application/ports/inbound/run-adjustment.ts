import type { AdjustmentRequestAny, PromptTemplate } from '../../../../ast/index.js';
import type { AdjustmentProposal } from '../../../domain/adjustment-proposal.js';
import type { AdjustmentProposalDiagnostic } from '../../../domain/adjustment-proposal-policy.js';

export type AdjustmentPromptInput = {
  userQuestion: string;
  goal: {
    id: string;
    title?: string;
    dod?: string;
  };
  mission: {
    id: string;
    title?: string;
    report?: string;
  };
  workflow: {
    id: string;
    stepId?: string;
  };
  promptTemplate: PromptTemplate;
  relatedData?: Record<string, unknown>;
};

export type AdjustmentMaterialization = {
  requestId: string;
  promptRunId: string;
  parserVersion: string;
  requestedBy: {
    userId: string;
    agentId: string;
  };
};

export type PromptRun = {
  id: string;
  promptTemplateId: string;
  promptTemplateVersion?: number;
  workflowId: string;
  stepId?: string;
  provider: string;
  model?: string;
  traceId?: string;
  rawResponse: string;
  proposal?: AdjustmentProposal;
  diagnostics: AdjustmentProposalDiagnostic[];
  status: 'received' | 'normalized' | 'needs_review' | 'materialized' | 'rejected';
  createdAt: string;
};

export type RunAdjustmentCommand = {
  input: AdjustmentPromptInput;
  materialization: AdjustmentMaterialization;
  createdAt?: string;
};

export type RunAdjustmentResult =
  | { status: 'materialized'; promptRun: PromptRun; request: AdjustmentRequestAny }
  | { status: 'needs_review'; promptRun: PromptRun };

export interface RunAdjustment {
  execute(command: RunAdjustmentCommand): Promise<RunAdjustmentResult>;
}
