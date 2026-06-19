import type { Conversation, Message, Exchange } from '../../../domain/index.js';
import { createConversation } from '../../../domain/index.js';
import type { ConversationRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryConversationRepository implements ConversationRepository {
  private readonly store = new Map<string, Conversation>();

  save(conversation: Conversation): void {
    this.store.set(conversation.channelId, conversation);
  }

  findByChannel(channelId: string): Conversation {
    return this.store.get(channelId) ?? createConversation(channelId);
  }

  addMessage(channelId: string, message: Message): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, { ...conv, messages: [...conv.messages, message] });
  }

  substituteMessage(channelId: string, messageId: string, replacement: Message): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, {
      ...conv,
      messages: conv.messages.map(m => m.id === messageId ? replacement : m),
    });
  }

  addExchange(channelId: string, exchange: Exchange): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, { ...conv, exchanges: [...conv.exchanges, exchange] });
  }

  settleExchange(channelId: string, exchangeId: string, patch: Partial<Exchange>): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, {
      ...conv,
      exchanges: conv.exchanges.map(e => e.id === exchangeId ? { ...e, ...patch } : e),
    });
  }
}
