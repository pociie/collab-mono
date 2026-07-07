import type {
  ConversationSnapshot,
  Exchange,
  Message as MessageSnapshot,
} from '../conversation/index.js';
import {
  Message,
  Session,
} from '../conversation/index.js';
import type {
  Execution,
} from './execution.js';
import {
  planProposedFromExecution,
  stepCoordinationRequestedFromExecution,
  type PlanDraft,
  type PlanExecution,
} from './execution-plan.js';

export interface ExecutionPlanConversationInput {
  readonly conversation: ConversationSnapshot;
  readonly exchange: Exchange;
  readonly execution: PlanExecution;
  readonly currentExecution?: Execution;
}

export interface ExecutionPlanProposalConversationOutcome {
  readonly execution: PlanExecution;
  readonly conversation: ConversationSnapshot;
  readonly message: MessageSnapshot;
}

export interface ExecutionPlanCoordinationConversationOutcome {
  readonly execution?: PlanExecution;
  readonly conversation: ConversationSnapshot;
  readonly message: MessageSnapshot;
}

export class ExecutionPlanConversation {
  private constructor(private readonly input: ExecutionPlanConversationInput) {}

  static from(input: ExecutionPlanConversationInput): ExecutionPlanConversation {
    return new ExecutionPlanConversation(input);
  }

  presentProposal(plan: PlanDraft): ExecutionPlanProposalConversationOutcome {
    const proposed = planProposedFromExecution(
      this.input.currentExecution,
      this.input.execution,
      plan,
    );
    const message = Message.planCard(
      `${this.input.execution.id}-card`,
      this.input.execution.channelId,
      this.input.execution.id,
      this.input.exchange.id,
    );

    return {
      execution: proposed,
      conversation: Session.fromSnapshot(this.input.conversation)
        .recordMessage(message)
        .toSnapshot(),
      message,
    };
  }

  requestCoordination(input: {
    readonly adjustmentId: string;
    readonly stepId: string;
  }): ExecutionPlanCoordinationConversationOutcome {
    const updated = stepCoordinationRequestedFromExecution(
      this.input.currentExecution,
      input.stepId,
      input.adjustmentId,
    );
    const message = Message.coordinationCard(
      `${input.adjustmentId}-card`,
      this.input.execution.channelId,
      input.adjustmentId,
      this.input.exchange.id,
    );

    return {
      execution: updated,
      conversation: Session.fromSnapshot(this.input.conversation)
        .recordMessage(message)
        .toSnapshot(),
      message,
    };
  }
}
