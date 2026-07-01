import { Session } from '../../domain/conversation/index.js';
import { Plan } from '../../domain/execution/index.js';
import type { ConfirmExecutionPlan } from '../ports/inbound/confirm-execution-plan.js';
import type {
  ExecutionRepository, ConversationRepository,
} from '../ports/outbound/repositories.js';

export const createConfirmExecutionPlanUseCase = (
  executionRepo: ExecutionRepository,
  conversationRepo: ConversationRepository,
): ConfirmExecutionPlan => ({
  conduct({ executionId, confirmingUserId }) {
    const execution = Plan.requireSnapshot(executionRepo.findById(executionId), executionId);

    const conv = conversationRepo.findByChannel(execution.channelId);
    const exchange = Session.fromSnapshot(conv).findExchangeById(execution.exchangeId);
    if (!exchange) throw new Error('Exchange not found');
    if (exchange.instruction.authorId !== confirmingUserId) {
      throw new Error('Only the instruction author can confirm');
    }

    const confirmed = Plan.fromSnapshot(execution)
      .confirm(confirmingUserId)
      .toSnapshot();
    executionRepo.update(executionId, confirmed);
    return confirmed;
  },
});
