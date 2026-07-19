export type DecisionRecord = {
  id: string;
  sectionId: string;
  goalId: string;
  adjustmentRequestId?: string;
  selectedOptionIds: string[];
  rationale?: string;
  status: 'accepted' | 'rejected';
  decidedAt: string;
};
