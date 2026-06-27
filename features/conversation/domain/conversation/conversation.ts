import type { Exchange } from './exchange.js';
import type { Message } from './message.js';

export type Conversation = {
  channelId: string;
  messages: Message[];
  exchanges: Exchange[];
};

export const createConversation = (channelId: string): Conversation => ({
  channelId,
  messages: [],
  exchanges: [],
});

/** 특정 메시지와 연결된 Exchange 조회 (exchangeId 기반) */
export const findExchangeOf = (
  conversation: Conversation,
  messageId: string,
): Exchange | undefined => {
  const message = conversation.messages.find(m => m.id === messageId);
  if (!message?.exchangeId) return undefined;
  return conversation.exchanges.find(e => e.id === message.exchangeId);
};

/** AI 교환 이력만 추출 */
export const exchangesIn = (conversation: Conversation): Exchange[] =>
  conversation.exchanges;

/** 현재 응답을 기다리고 있는 Exchange가 있는지 */
export const hasActiveExchange = (conversation: Conversation): boolean =>
  conversation.exchanges.some(e => e.status === 'awaiting');

/** 가장 최근 Exchange 조회 */
export const latestExchange = (conversation: Conversation): Exchange | undefined =>
  conversation.exchanges.length > 0
    ? conversation.exchanges[conversation.exchanges.length - 1]
    : undefined;
