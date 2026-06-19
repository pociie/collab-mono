export type Feedback = {
  id: string;
  sectionId: string;
  goalId?: string;
  adjustmentRequestId?: string;
  authorId: string;
  quote?: string;
  body: string;
  status: 'open' | 'resolved';
  createdAt: string;
};
