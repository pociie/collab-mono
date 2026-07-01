import { describe, expect, it } from 'vitest';
import {
  ConversationReplyDelivery,
  InstructionExchange,
  Message,
  Session,
} from '../domain/conversation/index.js';

describe('ConversationReplyDelivery', () => {
  it('delivers an execution reply into the conversation exchange and reply message', () => {
    const instruction = {
      id: 'exchange-1-instr',
      content: 'please help',
      authorId: 'user-1',
      context: {},
      sentAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const exchange = InstructionExchange.receive('exchange-1', 'channel-1', instruction).toSnapshot();
    const thinking = Message.thinking('exchange-1-think', 'channel-1', exchange.id);
    const conversation = Session.start('channel-1')
      .recordExchange(exchange)
      .recordMessage(Message.instruction(
        'exchange-1-msg',
        'channel-1',
        'user-1',
        instruction.content,
        exchange.id,
      ))
      .recordMessage(thinking)
      .toSnapshot();

    const delivered = ConversationReplyDelivery.from({
      conversation,
      exchange,
      thinking,
      reply: {
        content: 'done',
        executionId: 'execution-1',
        receivedAt: new Date('2026-01-01T00:00:01.000Z'),
      },
    }).deliver();

    expect(delivered.exchange).toMatchObject({
      id: 'exchange-1',
      status: 'completed',
      reply: {
        content: 'done',
        executionId: 'execution-1',
      },
    });
    expect(delivered.replyMessage).toMatchObject({
      id: 'exchange-1-think-reply',
      kind: 'reply',
      role: 'assistant',
      content: 'done',
      exchangeId: 'exchange-1',
    });
    expect(delivered.conversation.exchanges).toEqual([
      expect.objectContaining({ id: 'exchange-1', status: 'completed' }),
    ]);
    expect(delivered.conversation.messages).toEqual([
      expect.objectContaining({ id: 'exchange-1-msg', kind: 'instruction' }),
      expect.objectContaining({ id: 'exchange-1-think-reply', kind: 'reply', content: 'done' }),
    ]);
  });
});
