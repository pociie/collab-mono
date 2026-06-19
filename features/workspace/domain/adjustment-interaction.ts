import type { WorkflowOutput } from './workflow-output.js';

export type AdjustmentOption = {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly description?: string;
  readonly rationale?: string;
  readonly tags?: string[];
  readonly criteria?: string[];
  readonly artifacts: WorkflowOutput[];
};

export type AdjustmentReviewItem = {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly priority?: 'low' | 'normal' | 'high';
  readonly artifacts: WorkflowOutput[];
};

export type AdjustmentField = {
  readonly id: string;
  readonly label: string;
  readonly input: 'text' | 'textarea' | 'select';
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly options: AdjustmentOption[];
};

export type AdjustmentInteraction =
  | { kind: 'single_select';  options: AdjustmentOption[] }
  | { kind: 'visual_select';  options: AdjustmentOption[] }
  | { kind: 'code_direction'; options: AdjustmentOption[] }
  | { kind: 'qa_review';      items: AdjustmentReviewItem[] }
  | { kind: 'form';           fields: AdjustmentField[] };
