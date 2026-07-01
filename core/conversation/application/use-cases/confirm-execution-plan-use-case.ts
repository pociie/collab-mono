import { planConfirmed } from '../../domain/index.js';
import type { ConfirmExecutionPlan } from '../ports/inbound/confirm-execution-plan.js';
import type {
  ExecutionRepository, ConversationRepository,
} from '../ports/outbound/repositories.js';
import type { InstructionProcessor } from '../ports/outbound/instruction-processor.js';

export const createConfirmExecutionPlanUseCase = (
  executionRepo: ExecutionRepository,
  conversationRepo: ConversationRepository,
  processor: InstructionProcessor,
): ConfirmExecutionPlan => ({
  conduct({ executionId, confirmingUserId }) {
    const execution = executionRepo.findById(executionId);
    if (!execution || execution.kind !== 'plan') {
      throw new Error(`PlanExecution not found: ${executionId}`);
    }

    const conv = conversationRepo.findByChannel(execution.channelId);
    const exchange = conv.exchanges.find(e => e.id === execution.exchangeId);
    if (!exchange) throw new Error('Exchange not found');
    if (exchange.instruction.authorId !== confirmingUserId) {
      throw new Error('Only the instruction author can confirm');
    }

    const confirmed = planConfirmed(execution, confirmingUserId);
    executionRepo.update(executionId, confirmed);
    return confirmed;
  },
});
