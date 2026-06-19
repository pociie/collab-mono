import { openedChannel, createMemory } from '../../domain/index.js';
import type { OpenChatSession } from '../ports/inbound/open-chat-session.js';
import type { ChannelRepository } from '../ports/outbound/repositories.js';
import type { MemoryRepository } from '../ports/outbound/repositories.js';

export const createOpenChatSessionUseCase = (
  channelRepository: ChannelRepository,
  memoryRepository: MemoryRepository,
): OpenChatSession => ({
  conduct({ id, mode, participantIds: _, purpose, workflowRef }) {
    const channel = openedChannel(id, mode, { purpose, workflowRef });
    channelRepository.save(channel);
    memoryRepository.save(createMemory(id));
    return channel;
  },
});
