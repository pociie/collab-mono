import { describe, expect, it } from 'vitest';
import {
  Session,
} from '../domain/conversation/conversation.js';
import {
  createConversation,
  exchangeRecorded,
  exchangeSettled,
  findExchangeById,
  findExchangeOf,
  hasActiveExchange,
  latestExchange,
  messageRecorded,
  messageSubstituted,
} from '../domain/conversation/index.js';
import { instructionReceived } from '../domain/conversation/exchange.js';
import type { Exchange, Instruction } from '../domain/conversation/exchange.js';
import { Message, participantPosted, replyPosted, thinkingPosted } from '../domain/conversation/message.js';
import type { Message as MessageSnapshot } from '../domain/conversation/message.js';

const makeInstruction = (overrides: Partial<Instruction> = {}): Instruction => ({
  id: 'instr-1',
  content: '작업 계획을 정리해줘',
  authorId: 'user-1',
  context: {},
  sentAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

const makeExchange = (id = 'ex-1', overrides: Partial<Exchange> = {}): Exchange => ({
  ...instructionReceived(id, 'ch-1', makeInstruction({ id: `instr-${id}` })),
  ...overrides,
});

const makeMessage = (id = 'msg-1', exchangeId?: string): MessageSnapshot => (
  exchangeId
    ? thinkingPosted(id, 'ch-1', exchangeId)
    : participantPosted(id, 'ch-1', 'user-1', '안녕하세요')
);

describe('Conversation aggregate', () => {
  it('records messages and exchanges through Session', () => {
    const exchange = makeExchange('ex-1');
    const thinking = Message.thinking('thinking-1', 'ch-1', 'ex-1');

    const session = Session.start('ch-1')
      .recordExchange(exchange)
      .recordMessage(thinking);

    expect(session.channelId).toBe('ch-1');
    expect(session.hasActiveExchange()).toBe(true);
    expect(session.findExchangeById('ex-1')).toEqual(exchange);
    expect(session.replyState().toSnapshot()).toEqual({
      channelId: 'ch-1',
      awaitingExchangeIds: ['ex-1'],
      latestExchangeId: 'ex-1',
    });
    expect(session.timeline().toSnapshot()).toEqual({
      channelId: 'ch-1',
      messages: [thinking],
      exchanges: [exchange],
    });
    expect(session.toSnapshot().messages).toEqual([thinking]);
  });

  it('returns defensive timeline snapshots for conversation reads', () => {
    const exchange = makeExchange('ex-1');
    const thinking = Message.thinking('thinking-1', 'ch-1', 'ex-1');
    const session = Session.start('ch-1')
      .recordExchange(exchange)
      .recordMessage(thinking);
    const timeline = session.timeline().toSnapshot();

    timeline.messages[0]?.postedAt.setUTCFullYear(2030);
    timeline.exchanges[0]?.instruction.sentAt.setUTCFullYear(2030);

    expect(session.timeline().toSnapshot().messages[0]?.postedAt.toISOString())
      .toBe(thinking.postedAt.toISOString());
    expect(session.timeline().toSnapshot().exchanges[0]?.instruction.sentAt.toISOString())
      .toBe(exchange.instruction.sentAt.toISOString());
  });

  it('records messages without mutating the previous conversation', () => {
    const conversation = createConversation('ch-1');
    const message = makeMessage();

    const next = messageRecorded(conversation, message);

    expect(conversation.messages).toHaveLength(0);
    expect(next.messages).toEqual([message]);
  });

  it('substitutes a matching message and keeps unrelated messages', () => {
    const first = makeMessage('msg-1');
    const thinking = makeMessage('thinking-1', 'ex-1');
    const reply = replyPosted(thinking, 'reply-1', '정리했습니다');
    const conversation = {
      ...createConversation('ch-1'),
      messages: [first, thinking],
    };

    const next = messageSubstituted(conversation, 'thinking-1', reply);

    expect(next.messages).toEqual([first, reply]);
    expect(conversation.messages).toEqual([first, thinking]);
  });

  it('creates replies only from thinking messages on the strict path', () => {
    const thinking = Message.thinking('thinking-1', 'ch-1', 'ex-1');
    const reply = Message.replyFromThinking(thinking, 'reply-1', '정리했습니다');

    expect(Message.replySource(thinking).toSnapshot()).toEqual({
      messageId: 'thinking-1',
      kind: 'thinking',
      exchangeId: 'ex-1',
      replyable: true,
    });
    expect(Message.replySource(makeMessage('msg-1')).canReply()).toBe(false);
    expect(reply.kind).toBe('reply');
    expect(reply.exchangeId).toBe('ex-1');
    expect(() => Message.replyFromThinking(makeMessage('msg-1'), 'reply-2', '실패'))
      .toThrow('ReplySourceNotThinkingError');
  });

  it('records exchanges and exposes the active latest exchange', () => {
    const exchange = makeExchange('ex-1');

    const next = exchangeRecorded(createConversation('ch-1'), exchange);

    expect(hasActiveExchange(next)).toBe(true);
    expect(latestExchange(next)).toEqual(exchange);
  });

  it('settles the matching exchange and leaves unrelated exchanges unchanged', () => {
    const first = makeExchange('ex-1');
    const second = makeExchange('ex-2');
    const conversation = {
      ...createConversation('ch-1'),
      exchanges: [first, second],
    };

    const next = exchangeSettled(conversation, 'ex-1', { status: 'completed' });

    expect(next.exchanges[0]?.status).toBe('completed');
    expect(next.exchanges[1]).toEqual(second);
    expect(conversation.exchanges[0]?.status).toBe('awaiting');
  });

  it('finds the exchange connected to a message', () => {
    const exchange = makeExchange('ex-1');
    const message = makeMessage('thinking-1', 'ex-1');
    const conversation = {
      ...createConversation('ch-1'),
      messages: [message],
      exchanges: [exchange],
    };

    expect(findExchangeOf(conversation, 'thinking-1')).toEqual(exchange);
  });

  it('finds an exchange by aggregate identity', () => {
    const first = makeExchange('ex-1');
    const second = makeExchange('ex-2');
    const conversation = {
      ...createConversation('ch-1'),
      exchanges: [first, second],
    };

    expect(findExchangeById(conversation, 'ex-2')).toEqual(second);
  });
});
