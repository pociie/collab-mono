export type ReportSection = {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  order: number;
  workflowId?: string;
  stepIds: string[];
  adjustmentRequestIds: string[];
  evidenceIds: string[];
};
