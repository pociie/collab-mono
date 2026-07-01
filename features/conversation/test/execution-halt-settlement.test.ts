import { describe, expect, it } from 'vitest';
import { openedChannel } from '../domain/channel/index.js';
import {
  createConversation,
  instructionReceived,
} from '../domain/conversation/index.js';
import {
  createSingleExecution,
  ExecutionLifecycle,
  ExecutionHaltSettlement,
  isTerminal,
} from '../domain/execution/index.js';

describe('ExecutionHaltSettlement', () => {
  it('settles execution halt effects across execution, exchange, conversation, and channel', () => {
    const channel = { ...openedChannel('ch-1', 'sequential'), status: 'blocked' as const };
    const exchange = instructionReceived('ex-1', 'ch-1', {
      id: 'instr-1',
      content: '요청',
      authorId: 'user-1',
      context: {},
      sentAt: new Date('2026-06-29T00:00:00.000Z'),
    });
    const execution = createSingleExecution('exec-1', 'ch-1', 'ex-1');
    const conversation = {
      ...createConversation('ch-1'),
      exchanges: [exchange],
    };
    const haltedExecution = { ...execution, status: 'halted' as const };

    expect(ExecutionLifecycle.from(execution).toSnapshot()).toEqual({
      executionId: 'exec-1',
      kind: 'single',
      status: 'pending',
      terminal: false,
    });
    expect(isTerminal(haltedExecution)).toBe(true);

    const settlement = ExecutionHaltSettlement.from({
      execution,
      conversation,
      exchange,
      channel,
    }).settle();

    expect(settlement.executionPatch).toEqual({ status: 'halted' });
    expect(settlement.exchange.status).toBe('cancelled');
    expect(settlement.channel.status).toBe('open');
    expect(settlement.notice).toMatchObject({
      id: 'exec-1-notice',
      channelId: 'ch-1',
      kind: 'notice',
      content: '실행이 중단되었습니다.',
    });
    expect(settlement.conversation.exchanges[0]?.status).toBe('cancelled');
    expect(settlement.conversation.messages[0]).toEqual(settlement.notice);
  });
});
