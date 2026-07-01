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

export type ExecutionLifecycleSnapshot = {
  readonly executionId: string;
  readonly kind: Execution['kind'];
  readonly status: ExecutionStatus;
  readonly terminal: boolean;
};

export class ExecutionLifecycle {
  private constructor(private readonly snapshot: ExecutionLifecycleSnapshot) {}

  static from(execution: Execution): ExecutionLifecycle {
    return new ExecutionLifecycle({
      executionId: execution.id,
      kind: execution.kind,
      status: execution.status,
      terminal: execution.status === 'concluded' ||
        execution.status === 'halted' ||
        execution.status === 'failed',
    });
  }

  isTerminal(): boolean {
    return this.snapshot.terminal;
  }

  toSnapshot(): ExecutionLifecycleSnapshot {
    return { ...this.snapshot };
  }
}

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

/**
 * @deprecated Use `ExecutionLifecycle.from(execution)` for domain
 * collaboration. Kept for snapshot compatibility.
 */
export const isTerminal = (execution: Execution): boolean =>
  ExecutionLifecycle.from(execution).isTerminal();
