import type { DecisionRecord } from './decision-record.js';
import type { Feedback } from './feedback.js';
import type { ReviewSession } from './review-session.js';

export type ReviewSessionOpened = {
  type: 'review.session_opened';
  session: ReviewSession;
};

export type FeedbackRecorded = {
  type: 'review.feedback_recorded';
  sessionId: string;
  feedback: Feedback;
};

export type FeedbackResolved = {
  type: 'review.feedback_resolved';
  sessionId: string;
  feedbackId: string;
  resolvedAt: string;
};

export type DecisionAccepted = {
  type: 'review.decision_accepted';
  sessionId: string;
  decision: DecisionRecord;
};

export type ReviewEvent =
  | ReviewSessionOpened
  | FeedbackRecorded
  | FeedbackResolved
  | DecisionAccepted;
