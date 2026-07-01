import type {
  AdjustmentInteraction,
  AdjustmentOption,
  CodeOption,
  DecisionOption,
  DocSuggestionOption,
  VisualOption,
} from './adjustment-interaction.js';

export type RequestedBy = {
  userId: string;
  agentId: string;
};

export type AdjustmentProvenance = {
  promptRunId: string;
  schemaVersion: number;
  parserVersion: string;
};

export type AdjustmentRequest<O extends AdjustmentOption = AdjustmentOption> = {
  id: string;
  goalId: string;
  missionId: string;
  workflowId: string;
  stepId?: string;
  promptTemplateId: string;
  requestedBy: RequestedBy;
  category: string;
  type: 'option_select' | 'visual_select' | 'code_direction' | 'qa_review' | 'doc_review' | string;
  status: 'draft' | 'shared' | 'waiting_feedback' | 'resolved' | 'rejected';
  title: string;
  question: string;
  options: O[];
  interaction?: AdjustmentInteraction<O>;
  blocking?: boolean;
  provenance?: AdjustmentProvenance;
};

export type AdjustmentRequestAny =
  | AdjustmentRequest<DecisionOption>
  | AdjustmentRequest<VisualOption>
  | AdjustmentRequest<CodeOption>
  | AdjustmentRequest<DocSuggestionOption>;

export type Feedback = {
  id: string;
  author: string;
  role?: string;
  status: 'comment' | 'decision' | 'resolved';
  body: string;
  selectedOptionId?: string;
};

export type ShareSession = {
  id: string;
  adjustmentRequestId: string;
  goalId: string;
  missionId: string;
  status: 'open' | 'resolved' | 'archived';
  sharedAt?: string;
  sharedBy: string;
  reviewers: string[];
  visibility: 'private' | 'mission_reviewers' | 'team';
  feedback: Feedback[];
};
