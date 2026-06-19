import type { AdjustmentInteraction, AdjustmentOption } from './adjustment-interaction.js';

export type AdjustmentStatus =
  | 'draft' | 'shared' | 'waiting_feedback' | 'resolved' | 'rejected';

export type AdjustmentFeedback = {
  readonly id: string;
  readonly author: string;
  readonly role?: string;
  readonly status: 'comment' | 'decision' | 'resolved';
  readonly body: string;
  readonly selectedOptionId?: string;
};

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
  status: AdjustmentStatus;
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

// adjustmentBlockingExecution 이벤트 감지: blocking이고 아직 미해결
export const isBlockingAdjustment = (request: AdjustmentRequest): boolean =>
  request.blocking && request.status !== 'resolved' && request.status !== 'rejected';

// adjustmentRequestRaised 이벤트 감지: 아직 resolved·rejected가 아님
export const isPendingAdjustment = (request: AdjustmentRequest): boolean =>
  request.status !== 'resolved' && request.status !== 'rejected';
