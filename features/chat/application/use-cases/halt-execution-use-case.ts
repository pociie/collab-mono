import {
  instructionWithdrawn, noticePosted,
} from '../../domain/index.js';
import type { HaltExecution } from '../ports/inbound/halt-execution.js';
import type {
  ChannelRepository, ConversationRepository, ExecutionRepository,
} from '../ports/outbound/repositories.js';
import type { InstructionProcessor } from '../ports/outbound/instruction-processor.js';

export const createHaltExecutionUseCase = (
  executionRepo: ExecutionRepository,
  channelRepo: ChannelRepository,
  conversationRepo: ConversationRepository,
  processor: InstructionProcessor,
): HaltExecution => ({
  conduct({ executionId, requestedBy: _ }) {
    const execution = executionRepo.findById(executionId);
    if (!execution) throw new Error(`Execution not found: ${executionId}`);

    processor.halt(executionId);
    executionRepo.update(executionId, { status: 'halted' });

    const conv = conversationRepo.findByChannel(execution.channelId);
    const exchange = conv.exchanges.find(e => e.id === execution.exchangeId);
    if (!exchange) throw new Error(`Exchange not found`);

    const withdrawn = instructionWithdrawn(exchange);
    conversationRepo.settleExchange(execution.channelId, exchange.id, withdrawn);

    const notice = noticePosted(
      executionId + '-notice',
      execution.channelId,
      '실행이 중단되었습니다.',
    );
    conversationRepo.addMessage(execution.channelId, notice);

    const channel = channelRepo.findById(execution.channelId);
    if (!channel) throw new Error(`Channel not found`);
    channelRepo.update(channel.id, { status: 'open' });
    const updatedChannel = { ...channel, status: 'open' as const };

    return { exchange: withdrawn, channel: updatedChannel };
  },
});
