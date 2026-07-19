import type { DecisionRecord } from './decision-record.js';
import type { Feedback } from './feedback.js';

export type ReviewSession = {
  id: string;
  status: 'open' | 'resolved' | 'submitted';
  openedAt: string;
  closedAt?: string;
  feedback: Feedback[];
  decisions: DecisionRecord[];
};
