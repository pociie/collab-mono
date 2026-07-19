export type EvidenceKind =
  | 'document'
  | 'design'
  | 'image'
  | 'code'
  | 'diff'
  | 'test_case'
  | 'text'
  | 'link'
  | 'before_after';

export type Evidence = {
  id: string;
  kind: EvidenceKind;
  label: string;
  goalId?: string;
  workflowId?: string;
  stepId?: string;
  adjustmentRequestId?: string;
  ref?: string;
  preview?: string;
  beforeRef?: string;
  afterRef?: string;
};
