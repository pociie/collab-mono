import {
  Session,
} from '../../domain/conversation/index.js';
import {
  ExecutionHaltSettlement,
} from '../../domain/execution/index.js';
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

    const conv = conversationRepo.findByChannel(execution.channelId);
    const exchange = Session.fromSnapshot(conv).findExchangeById(execution.exchangeId);
    if (!exchange) throw new Error(`Exchange not found`);

    const channel = channelRepo.findById(execution.channelId);
    if (!channel) throw new Error(`Channel not found`);
    const settlement = ExecutionHaltSettlement.from({
      execution,
      conversation: conv,
      exchange,
      channel,
    }).settle();

    executionRepo.update(executionId, settlement.executionPatch);
    conversationRepo.save(settlement.conversation);
    channelRepo.update(channel.id, { status: settlement.channel.status });

    return { exchange: settlement.exchange, channel: settlement.channel };
  },
});
