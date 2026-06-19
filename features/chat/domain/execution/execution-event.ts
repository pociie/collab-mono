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

export const isPlanProposed = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'plan_proposed' }> =>
  e.kind === 'plan_proposed';

export const isCoordinationRequested = (
  e: ExecutionEvent,
): e is Extract<ExecutionEvent, { kind: 'coordination_requested' }> =>
  e.kind === 'coordination_requested';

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
