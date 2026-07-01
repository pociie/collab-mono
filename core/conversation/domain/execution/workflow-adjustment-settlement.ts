import type { AdjustmentResponse } from './adjustment-surface.js';
import {
  Plan,
} from './execution-plan.js';
import type {
  PlanExecution,
} from './execution-plan.js';
import type {
  WorkflowAdjustmentSettled,
} from '../events/workflow-adjustment-settled.js';
import {
  findExchangeById,
} from '../conversation/index.js';
import type {
  ConversationSnapshot,
} from '../conversation/index.js';

export interface WorkflowAdjustmentResolverCommand {
  readonly adjustmentId: string;
  readonly response: AdjustmentResponse;
  readonly responderId: string;
}

export type WorkflowAdjustmentResultSnapshot = {
  readonly adjustmentId: string;
  readonly executionId: string;
  readonly stepId?: string;
  readonly workflowId?: string;
  readonly responderId: string;
  readonly response: AdjustmentResponse;
  readonly settledAt: Date;
  readonly resolvedStep: boolean;
};

export class WorkflowAdjustmentResult {
  private constructor(private readonly snapshot: WorkflowAdjustmentResultSnapshot) {}

  static from(input: {
    readonly event: WorkflowAdjustmentSettled;
    readonly updatedExecution?: PlanExecution;
  }): WorkflowAdjustmentResult {
    return new WorkflowAdjustmentResult({
      adjustmentId: input.event.adjustmentId,
      executionId: input.event.executionId,
      stepId: input.event.stepId,
      workflowId: input.event.workflowId,
      responderId: input.event.responderId,
      response: input.event.response,
      settledAt: new Date(input.event.settledAt),
      resolvedStep: input.updatedExecution !== undefined,
    });
  }

  resolvedStep(): boolean {
    return this.snapshot.resolvedStep;
  }

  toSnapshot(): WorkflowAdjustmentResultSnapshot {
    return {
      ...this.snapshot,
      settledAt: new Date(this.snapshot.settledAt),
    };
  }
}

export interface WorkflowAdjustmentSettlementOutcome {
  readonly resolverCommand: WorkflowAdjustmentResolverCommand;
  readonly updatedExecution?: PlanExecution;
  readonly event: WorkflowAdjustmentSettled;
  readonly result: WorkflowAdjustmentResult;
}

export class WorkflowAdjustmentSettlement {
  static settleForConversation(input: {
    readonly conversation: ConversationSnapshot;
    readonly execution: PlanExecution;
    readonly adjustmentId: string;
    readonly responderId: string;
    readonly response: AdjustmentResponse;
    readonly settledAt?: Date;
  }): WorkflowAdjustmentSettlementOutcome {
    const exchange = findExchangeById(input.conversation, input.execution.exchangeId);
    if (!exchange) throw new Error('Exchange not found');

    return WorkflowAdjustmentSettlement.settle({
      execution: input.execution,
      adjustmentId: input.adjustmentId,
      instructionAuthorId: exchange.instruction.authorId,
      responderId: input.responderId,
      response: input.response,
      settledAt: input.settledAt,
    });
  }

  static settle(input: {
    readonly execution: PlanExecution;
    readonly adjustmentId: string;
    readonly instructionAuthorId: string;
    readonly responderId: string;
    readonly response: AdjustmentResponse;
    readonly settledAt?: Date;
  }): WorkflowAdjustmentSettlementOutcome {
    if (input.instructionAuthorId !== input.responderId) {
      throw new Error('Only the instruction author can respond to adjustments');
    }

    const settledAt = input.settledAt ?? new Date();
    const plan = Plan.fromSnapshot(input.execution);
    const step = plan.stepAwaitingAdjustment(input.adjustmentId);
    const updatedExecution = step
      ? plan.resolveStepCoordination(input.adjustmentId, settledAt).toSnapshot()
      : undefined;
    const event = {
      kind: 'WorkflowAdjustmentSettled',
      adjustmentId: input.adjustmentId,
      executionId: input.execution.id,
      stepId: step?.id,
      workflowId: input.execution.workflowRef,
      responderId: input.responderId,
      response: input.response,
      settledAt,
    } satisfies WorkflowAdjustmentSettled;

    return {
      resolverCommand: {
        adjustmentId: input.adjustmentId,
        response: input.response,
        responderId: input.responderId,
      },
      updatedExecution,
      event,
      result: WorkflowAdjustmentResult.from({ event, updatedExecution }),
    };
  }
}
