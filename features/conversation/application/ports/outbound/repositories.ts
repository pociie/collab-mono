import type {
  Channel, Conversation, Exchange, Message, Memory, SnapshotMemory,
  ConversationTurn, Thread,
} from '../../../domain/index.js';

export interface ChannelRepository {
  save(channel: Channel): void;
  update(id: string, patch: Partial<Channel>): void;
  findById(id: string): Channel | undefined;
  findForkedChannels(parentChannelId: string): Channel[];
}

export interface ConversationRepository {
  save(conversation: Conversation): void;
  findByChannel(channelId: string): Conversation;
  addMessage(channelId: string, message: Message): void;
  substituteMessage(channelId: string, messageId: string, replacement: Message): void;
  addExchange(channelId: string, exchange: Exchange): void;
  settleExchange(channelId: string, exchangeId: string, patch: Partial<Exchange>): void;
}

export interface MemoryRepository {
  save(memory: Memory): void;
  findByChannel(channelId: string): Memory;
  recordTurn(channelId: string, turn: ConversationTurn): void;
}

export interface ThreadRepository {
  save(thread: Thread): void;
  update(id: string, patch: Partial<Thread>): void;
  findByAnchor(channelId: string, anchorTargetId: string): Thread | undefined;
  findByChannel(channelId: string): Thread[];
}

export interface ExecutionRepository {
  save(execution: import('../../../domain/index.js').Execution): void;
  update(id: string, patch: object): void;
  findById(id: string): import('../../../domain/index.js').Execution | undefined;
  findByChannel(channelId: string): import('../../../domain/index.js').Execution[];
}
