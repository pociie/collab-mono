// AgentWorkflow 뷰 모델 — UI 어댑터가 소비하는 프레젠테이션 타입
// engine AST 상태값을 그대로 사용하는 raw projection 뷰 모델이다.
// goal domain의 GoalAchievementStatus(의미론적 판정값)와 구분된다.
export type AgentWorkflowStatus =
  | 'planned'
  | 'running'
  | 'waiting_feedback'
  | 'done'
  | 'rejected';

export type PromptTemplateSummary = {
  id: string;
  title: string;
  agent: string;
  category: string;
  purpose: string;
};

export type WorkflowOutputKind =
  | 'document'
  | 'design'
  | 'image'
  | 'code'
  | 'diff'
  | 'test_case'
  | 'text'
  | 'link';

export type WorkflowOutput = {
  id: string;
  label: string;
  kind: WorkflowOutputKind;
  preview?: string;
  ref?: string;
  source: 'workflow_step' | 'adjustment_artifact';
};

export type AdjustmentFeedback = {
  id: string;
  author: string;
  role?: string;
  status: 'comment' | 'decision' | 'resolved';
  body: string;
  selectedOptionId?: string;
};

export type AdjustmentOption = {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  rationale?: string;
  tags?: string[];
  criteria?: string[];
  artifacts: WorkflowOutput[];
};

export type AdjustmentReviewItem = {
  id: string;
  label: string;
  description?: string;
  priority?: 'low' | 'normal' | 'high';
  artifacts: WorkflowOutput[];
};

export type AdjustmentField = {
  id: string;
  label: string;
  input: 'text' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options: AdjustmentOption[];
};

export type AdjustmentInteraction =
  | { kind: 'single_select'; options: AdjustmentOption[] }
  | { kind: 'visual_select'; options: AdjustmentOption[] }
  | { kind: 'code_direction'; options: AdjustmentOption[] }
  | { kind: 'qa_review'; items: AdjustmentReviewItem[] }
  | { kind: 'form'; fields: AdjustmentField[] };

export type AdjustmentRequest = {
  id: string;
  goalId: string;
  missionId: string;
  workflowId: string;
  stepId?: string;
  promptTemplateId: string;
  agentId: string;
  category: string;
  type: string;
  status: 'draft' | 'shared' | 'waiting_feedback' | 'resolved' | 'rejected';
  title: string;
  question: string;
  options: AdjustmentOption[];
  interaction?: AdjustmentInteraction;
  feedback: AdjustmentFeedback[];
  blocking: boolean;
  provenance?: {
    promptRunId: string;
    schemaVersion: number;
    parserVersion: string;
  };
};

export type AgentWorkflowStep = {
  id: string;
  agent: string;
  status: AgentWorkflowStatus;
  promptTemplate?: PromptTemplateSummary;
  outputs: WorkflowOutput[];
  adjustments: AdjustmentRequest[];
};

export type AgentWorkflow = {
  id: string;
  goalId: string;
  missionId: string;
  status: AgentWorkflowStatus;
  primaryAgent: string;
  steps: AgentWorkflowStep[];
  adjustments: AdjustmentRequest[];
};
