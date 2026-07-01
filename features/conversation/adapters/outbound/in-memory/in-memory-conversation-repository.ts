import type { Conversation } from '../../../domain/conversation/conversation.js';
import type { Exchange } from '../../../domain/conversation/exchange.js';
import type { Message } from '../../../domain/conversation/message.js';
import {
  Session,
} from '../../../domain/conversation/conversation.js';
import type { ConversationRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryConversationRepository implements ConversationRepository {
  private readonly store = new Map<string, Conversation>();

  save(conversation: Conversation): void {
    this.store.set(conversation.channelId, conversation);
  }

  findByChannel(channelId: string): Conversation {
    return this.store.get(channelId) ?? Session.start(channelId).toSnapshot();
  }

  addMessage(channelId: string, message: Message): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, Session.fromSnapshot(conv).recordMessage(message).toSnapshot());
  }

  substituteMessage(channelId: string, messageId: string, replacement: Message): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, Session.fromSnapshot(conv).replaceMessage(messageId, replacement).toSnapshot());
  }

  addExchange(channelId: string, exchange: Exchange): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, Session.fromSnapshot(conv).recordExchange(exchange).toSnapshot());
  }

  settleExchange(channelId: string, exchangeId: string, patch: Partial<Exchange>): void {
    const conv = this.findByChannel(channelId);
    this.store.set(channelId, Session.fromSnapshot(conv).settleExchange(exchangeId, patch).toSnapshot());
  }
}
