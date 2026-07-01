import type { Exchange } from './exchange.js';
import type { Message } from './message.js';

export type ConversationSnapshot = {
  channelId: string;
  messages: Message[];
  exchanges: Exchange[];
};

export type Conversation = ConversationSnapshot;

export type ConversationTimelineSnapshot = {
  readonly channelId: string;
  readonly messages: readonly Message[];
  readonly exchanges: readonly Exchange[];
};

export class ConversationTimeline {
  private constructor(private readonly snapshot: ConversationTimelineSnapshot) {}

  static from(snapshot: ConversationSnapshot): ConversationTimeline {
    return new ConversationTimeline({
      channelId: snapshot.channelId,
      messages: snapshot.messages.map(cloneMessage),
      exchanges: snapshot.exchanges.map(cloneExchange),
    });
  }

  messages(): readonly Message[] {
    return this.snapshot.messages.map(cloneMessage);
  }

  exchanges(): readonly Exchange[] {
    return this.snapshot.exchanges.map(cloneExchange);
  }

  findExchangeById(exchangeId: string): Exchange | undefined {
    const exchange = this.snapshot.exchanges.find(item => item.id === exchangeId);
    return exchange ? cloneExchange(exchange) : undefined;
  }

  findExchangeOf(messageId: string): Exchange | undefined {
    const message = this.snapshot.messages.find(item => item.id === messageId);
    if (!message?.exchangeId) return undefined;
    return this.findExchangeById(message.exchangeId);
  }

  latestExchange(): Exchange | undefined {
    const exchange = this.snapshot.exchanges[this.snapshot.exchanges.length - 1];
    return exchange ? cloneExchange(exchange) : undefined;
  }

  toSnapshot(): ConversationTimelineSnapshot {
    return {
      channelId: this.snapshot.channelId,
      messages: this.messages(),
      exchanges: this.exchanges(),
    };
  }
}

export type ConversationReplyStateSnapshot = {
  readonly channelId: string;
  readonly awaitingExchangeIds: readonly string[];
  readonly latestExchangeId?: string;
};

export class ConversationReplyState {
  private constructor(private readonly snapshot: ConversationReplyStateSnapshot) {}

  static from(snapshot: ConversationSnapshot): ConversationReplyState {
    return new ConversationReplyState({
      channelId: snapshot.channelId,
      awaitingExchangeIds: snapshot.exchanges
        .filter(exchange => exchange.status === 'awaiting')
        .map(exchange => exchange.id),
      latestExchangeId: snapshot.exchanges.at(-1)?.id,
    });
  }

  hasActiveExchange(): boolean {
    return this.snapshot.awaitingExchangeIds.length > 0;
  }

  latestExchangeId(): string | undefined {
    return this.snapshot.latestExchangeId;
  }

  toSnapshot(): ConversationReplyStateSnapshot {
    return {
      channelId: this.snapshot.channelId,
      awaitingExchangeIds: [...this.snapshot.awaitingExchangeIds],
      latestExchangeId: this.snapshot.latestExchangeId,
    };
  }
}

export class Session {
  private constructor(private readonly snapshot: ConversationSnapshot) {}

  static start(channelId: string): Session {
    return new Session({
      channelId,
      messages: [],
      exchanges: [],
    });
  }

  static fromSnapshot(snapshot: ConversationSnapshot): Session {
    return new Session({
      channelId: snapshot.channelId,
      messages: snapshot.messages.map(cloneMessage),
      exchanges: snapshot.exchanges.map(cloneExchange),
    });
  }

  get channelId(): string {
    return this.snapshot.channelId;
  }

  timeline(): ConversationTimeline {
    return ConversationTimeline.from(this.snapshot);
  }

  replyState(): ConversationReplyState {
    return ConversationReplyState.from(this.snapshot);
  }

  get messages(): readonly Message[] {
    return this.timeline().messages();
  }

  get exchanges(): readonly Exchange[] {
    return this.timeline().exchanges();
  }

  recordMessage(message: Message): Session {
    return new Session({
      ...this.snapshot,
      messages: [...this.snapshot.messages, cloneMessage(message)],
    });
  }

  replaceMessage(messageId: string, replacement: Message): Session {
    return new Session({
      ...this.snapshot,
      messages: this.snapshot.messages.map(message =>
        message.id === messageId ? cloneMessage(replacement) : cloneMessage(message),
      ),
    });
  }

  recordExchange(exchange: Exchange): Session {
    return new Session({
      ...this.snapshot,
      exchanges: [...this.snapshot.exchanges, cloneExchange(exchange)],
    });
  }

  settleExchange(exchangeId: string, patch: Partial<Exchange>): Session {
    return new Session({
      ...this.snapshot,
      exchanges: this.snapshot.exchanges.map(exchange =>
        exchange.id === exchangeId ? cloneExchange({ ...exchange, ...patch }) : cloneExchange(exchange),
      ),
    });
  }

  findExchangeById(exchangeId: string): Exchange | undefined {
    return this.timeline().findExchangeById(exchangeId);
  }

  findExchangeOf(messageId: string): Exchange | undefined {
    return this.timeline().findExchangeOf(messageId);
  }

  hasActiveExchange(): boolean {
    return this.replyState().hasActiveExchange();
  }

  latestExchange(): Exchange | undefined {
    return this.timeline().latestExchange();
  }

  toSnapshot(): ConversationSnapshot {
    return {
      channelId: this.snapshot.channelId,
      messages: this.snapshot.messages.map(cloneMessage),
      exchanges: this.snapshot.exchanges.map(cloneExchange),
    };
  }
}

export const createConversation = (channelId: string): Conversation => ({
  ...Session.start(channelId).toSnapshot(),
});

export const messageRecorded = (
  conversation: Conversation,
  message: Message,
): Conversation => ({
  ...Session.fromSnapshot(conversation).recordMessage(message).toSnapshot(),
});

export const messageSubstituted = (
  conversation: Conversation,
  messageId: string,
  replacement: Message,
): Conversation => ({
  ...Session.fromSnapshot(conversation).replaceMessage(messageId, replacement).toSnapshot(),
});

export const exchangeRecorded = (
  conversation: Conversation,
  exchange: Exchange,
): Conversation => ({
  ...Session.fromSnapshot(conversation).recordExchange(exchange).toSnapshot(),
});

export const exchangeSettled = (
  conversation: Conversation,
  exchangeId: string,
  patch: Partial<Exchange>,
): Conversation => ({
  ...Session.fromSnapshot(conversation).settleExchange(exchangeId, patch).toSnapshot(),
});

export const findExchangeById = (
  conversation: Conversation,
  exchangeId: string,
): Exchange | undefined =>
  Session.fromSnapshot(conversation).findExchangeById(exchangeId);

/** 특정 메시지와 연결된 Exchange 조회 (exchangeId 기반) */
export const findExchangeOf = (
  conversation: Conversation,
  messageId: string,
): Exchange | undefined =>
  Session.fromSnapshot(conversation).findExchangeOf(messageId);

/**
 * @deprecated Use `Session.fromSnapshot(conversation).timeline().exchanges()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const exchangesIn = (conversation: Conversation): Exchange[] =>
  [...Session.fromSnapshot(conversation).exchanges];

/**
 * @deprecated Use `Session.fromSnapshot(conversation).replyState()` for domain
 * collaboration. Kept for snapshot compatibility.
 */
export const hasActiveExchange = (conversation: Conversation): boolean =>
  Session.fromSnapshot(conversation).hasActiveExchange();

/** 가장 최근 Exchange 조회 */
export const latestExchange = (conversation: Conversation): Exchange | undefined =>
  Session.fromSnapshot(conversation).latestExchange();

function cloneMessage(message: Message): Message {
  return {
    ...message,
    postedAt: new Date(message.postedAt),
  };
}

function cloneExchange(exchange: Exchange): Exchange {
  return {
    ...exchange,
    instruction: {
      ...exchange.instruction,
      sentAt: new Date(exchange.instruction.sentAt),
    },
    reply: exchange.reply
      ? {
          ...exchange.reply,
          receivedAt: new Date(exchange.reply.receivedAt),
        }
      : undefined,
  };
}
