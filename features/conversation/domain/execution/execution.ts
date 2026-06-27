import type { PlanExecution } from './execution-plan.js';

export type ExecutionStatus =
  | 'pending'
  | 'conducting'
  | 'awaiting-approval'
  | 'concluded'
  | 'halted'
  | 'failed';

export type AgentKind = 'spec' | 'code' | 'design' | 'qa' | 'doc';

export type SingleExecution = {
  kind: 'single';
  id: string;
  channelId: string;
  exchangeId: string;
  status: ExecutionStatus;
  conductedAt: Date;
};

export type Execution = SingleExecution | PlanExecution;

export const createSingleExecution = (
  id: string,
  channelId: string,
  exchangeId: string,
): SingleExecution => ({
  kind: 'single',
  id,
  channelId,
  exchangeId,
  status: 'pending',
  conductedAt: new Date(),
});

/** 실행이 최종 상태에 도달했는지 */
export const isTerminal = (execution: Execution): boolean =>
  execution.status === 'concluded' ||
  execution.status === 'halted' ||
  execution.status === 'failed';
