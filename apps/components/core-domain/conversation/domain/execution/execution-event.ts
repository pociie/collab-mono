import type { Exchange } from '../conversation/exchange.js';
import type { PlanExecution } from './execution-plan.js';
import type { AdjustmentSurface } from './adjustment-surface.js';

export type ExecutionEvent =
  | { kind: 'plan_proposed';           plan: PlanExecution }
  | { kind: 'coordination_requested';  adjustment: AdjustmentSurface }
  | { kind: 'coordination_resolved';   executionId: string; stepId: string }
  | { kind: 'step_concluded';          executionId: string; stepId: string }
  | { kind: 'reply_delivered';         exchange: Exchange }
  | { kind: 'instruction_withdrawn';   executionId: string }
  | { kind: 'execution_failed';        executionId: string; reason: string };

export type ExecutionEventHandlers = {
  readonly planProposed?: (event: Extract<ExecutionEvent, { kind: 'plan_proposed' }>) => void;
  readonly coordinationRequested?: (event: Extract<ExecutionEvent, { kind: 'coordination_requested' }>) => void;
  readonly coordinationResolved?: (event: Extract<ExecutionEvent, { kind: 'coordination_resolved' }>) => void;
  readonly stepConcluded?: (event: Extract<ExecutionEvent, { kind: 'step_concluded' }>) => void;
  readonly replyDelivered?: (event: Extract<ExecutionEvent, { kind: 'reply_delivered' }>) => void;
  readonly instructionWithdrawn?: (event: Extract<ExecutionEvent, { kind: 'instruction_withdrawn' }>) => void;
  readonly executionFailed?: (event: Extract<ExecutionEvent, { kind: 'execution_failed' }>) => void;
};

export class ExecutionEventRecord {
  private constructor(private readonly event: ExecutionEvent) {}

  static from(event: ExecutionEvent): ExecutionEventRecord {
    return new ExecutionEventRecord(event);
  }

  handle(handlers: ExecutionEventHandlers): void {
    switch (this.event.kind) {
      case 'plan_proposed':
        handlers.planProposed?.(this.event);
        return;
      case 'coordination_requested':
        handlers.coordinationRequested?.(this.event);
        return;
      case 'coordination_resolved':
        handlers.coordinationResolved?.(this.event);
        return;
      case 'step_concluded':
        handlers.stepConcluded?.(this.event);
        return;
      case 'reply_delivered':
        handlers.replyDelivered?.(this.event);
        return;
      case 'instruction_withdrawn':
        handlers.instructionWithdrawn?.(this.event);
        return;
      case 'execution_failed':
        handlers.executionFailed?.(this.event);
        return;
    }
  }
}

export const isPlanProposed = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'plan_proposed' }> =>
  e.kind === 'plan_proposed';

export const isCoordinationRequested = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'coordination_requested' }> =>
  e.kind === 'coordination_requested';

export const isStepConcluded = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'step_concluded' }> =>
  e.kind === 'step_concluded';

export const isReplyDelivered = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'reply_delivered' }> =>
  e.kind === 'reply_delivered';

export const isInstructionWithdrawn = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'instruction_withdrawn' }> =>
  e.kind === 'instruction_withdrawn';

export const isExecutionFailed = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'execution_failed' }> =>
  e.kind === 'execution_failed';
