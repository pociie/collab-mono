export type WorkflowOutput = {
  readonly id: string;
  readonly label: string;
  readonly kind:
    | 'document' | 'design' | 'image' | 'code'
    | 'diff' | 'test_case' | 'text' | 'link';
  readonly preview?: string;
  readonly ref?: string;
  readonly source: 'workflow_step' | 'adjustment_artifact';
};
