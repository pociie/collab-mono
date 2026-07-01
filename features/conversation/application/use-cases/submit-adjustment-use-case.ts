import {
  Plan,
  WorkflowAdjustmentSettlement,
} from '../../domain/execution/index.js';
import type { SubmitAdjustment } from '../ports/inbound/submit-adjustment.js';
import type {
  ExecutionRepository, ConversationRepository,
} from '../ports/outbound/repositories.js';
import type { AdjustmentResolver } from '../ports/outbound/workflow-registry.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';

export const createSubmitAdjustmentUseCase = (
  executionRepo: ExecutionRepository,
  conversationRepo: ConversationRepository,
  adjustmentResolver: AdjustmentResolver,
  eventPublisher?: EventPublisher,
): SubmitAdjustment => ({
  conduct({ adjustmentId, executionId, responderId, response }) {
    const execution = Plan.requireSnapshot(executionRepo.findById(executionId), executionId);

    const conversation = conversationRepo.findByChannel(execution.channelId);
    const settlement = WorkflowAdjustmentSettlement.settleForConversation({
      conversation,
      execution,
      adjustmentId,
      responderId,
      response,
    });

    adjustmentResolver.resolve(settlement.resolverCommand);

    if (settlement.updatedExecution) {
      executionRepo.update(executionId, settlement.updatedExecution);
    }

    eventPublisher?.publish(settlement.event);
  },
});
