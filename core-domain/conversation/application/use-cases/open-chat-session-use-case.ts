import { Channel } from '../../domain/channel/index.js';
import { ConversationMemory } from '../../domain/memory/index.js';
import type { OpenChatSession } from '../ports/inbound/open-chat-session.js';
import type { ChannelRepository } from '../ports/outbound/repositories.js';
import type { MemoryRepository } from '../ports/outbound/repositories.js';

export const createOpenChatSessionUseCase = (
  channelRepository: ChannelRepository,
  memoryRepository: MemoryRepository,
): OpenChatSession => ({
  conduct({ id, mode, participantIds: _, purpose, workflowRef }) {
    const channel = Channel.open(id, mode, { purpose, workflowRef }).toSnapshot();
    channelRepository.save(channel);
    memoryRepository.save(ConversationMemory.start(id).toSnapshot());
    return channel;
  },
});
