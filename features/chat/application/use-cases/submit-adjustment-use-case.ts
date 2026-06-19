import { coordinationResolvedAt } from '../../domain/index.js';
import type { SubmitAdjustment } from '../ports/inbound/submit-adjustment.js';
import type {
  ExecutionRepository, ConversationRepository,
} from '../ports/outbound/repositories.js';
import type { AdjustmentResolver } from '../ports/outbound/workflow-registry.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';
import type { WorkflowAdjustmentSettled } from '../../domain/events/workflow-adjustment-settled.js';

export const createSubmitAdjustmentUseCase = (
  executionRepo: ExecutionRepository,
  conversationRepo: ConversationRepository,
  adjustmentResolver: AdjustmentResolver,
  eventPublisher?: EventPublisher,
): SubmitAdjustment => ({
  conduct({ adjustmentId, executionId, responderId, response }) {
    const execution = executionRepo.findById(executionId);
    if (!execution || execution.kind !== 'plan') {
      throw new Error(`PlanExecution not found: ${executionId}`);
    }

    const conv = conversationRepo.findByChannel(execution.channelId);
    const exchange = conv.exchanges.find(e => e.id === execution.exchangeId);
    if (!exchange) throw new Error('Exchange not found');
    if (exchange.instruction.authorId !== responderId) {
      throw new Error('Only the instruction author can respond to adjustments');
    }

    adjustmentResolver.resolve({ adjustmentId, response, responderId });

    const step = execution.steps.find(s => s.status === 'awaiting-approval');
    if (step) {
      const updated = coordinationResolvedAt(execution, step.id);
      executionRepo.update(executionId, updated);
    }

    if (eventPublisher) {
      const event: WorkflowAdjustmentSettled = {
        kind: 'WorkflowAdjustmentSettled',
        adjustmentId,
        executionId,
        stepId: step?.id,
        responderId,
        response,
        settledAt: new Date(),
      };
      eventPublisher.publish(event);
    }
  },
});
