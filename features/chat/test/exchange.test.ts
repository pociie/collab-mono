import { describe, expect, it } from 'vitest';
import {
  instructionReceived, replyDelivered, instructionWithdrawn,
  isAwaiting, isSettled,
} from '../domain/conversation/exchange.js';
import type { Instruction, Reply } from '../domain/conversation/exchange.js';

const makeInstruction = (overrides: Partial<Instruction> = {}): Instruction => ({
  id: 'instr-1',
  content: '에러 케이스를 정리해줘',
  authorId: 'user-1',
  context: {},
  sentAt: new Date(),
  ...overrides,
});

const makeReply = (overrides: Partial<Reply> = {}): Reply => ({
  content: 'PAY_DECLINED, PAY_TIMEOUT...',
  executionId: 'exec-1',
  receivedAt: new Date(),
  ...overrides,
});

describe('instructionReceived', () => {
  it('awaiting 상태의 교환을 생성한다', () => {
    const instruction = makeInstruction();
    const exchange = instructionReceived('ex-1', 'ch-1', instruction);

    expect(exchange.id).toBe('ex-1');
    expect(exchange.channelId).toBe('ch-1');
    expect(exchange.instruction).toBe(instruction);
    expect(exchange.status).toBe('awaiting');
    expect(exchange.reply).toBeUndefined();
  });
});

describe('replyDelivered', () => {
  it('awaiting 교환에 응답이 전달되면 completed가 된다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const reply = makeReply();
    const settled = replyDelivered(exchange, reply);

    expect(settled.status).toBe('completed');
    expect(settled.reply).toBe(reply);
  });

  it('이미 settled된 교환에는 응답이 적용되지 않는다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const first = replyDelivered(exchange, makeReply({ content: '첫 번째 응답' }));
    const second = replyDelivered(first, makeReply({ content: '두 번째 응답' }));

    expect(second.reply?.content).toBe('첫 번째 응답');
  });
});

describe('instructionWithdrawn', () => {
  it('awaiting 교환은 cancelled가 된다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const cancelled = instructionWithdrawn(exchange);

    expect(cancelled.status).toBe('cancelled');
  });

  it('이미 completed된 교환은 변경되지 않는다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const completed = replyDelivered(exchange, makeReply());
    const result = instructionWithdrawn(completed);

    expect(result.status).toBe('completed');
  });
});

describe('isAwaiting / isSettled', () => {
  it('새로 생성된 교환은 awaiting이다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    expect(isAwaiting(exchange)).toBe(true);
    expect(isSettled(exchange)).toBe(false);
  });

  it('completed 교환은 settled이다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const completed = replyDelivered(exchange, makeReply());
    expect(isAwaiting(completed)).toBe(false);
    expect(isSettled(completed)).toBe(true);
  });

  it('cancelled 교환은 settled이다', () => {
    const exchange = instructionReceived('ex-1', 'ch-1', makeInstruction());
    const cancelled = instructionWithdrawn(exchange);
    expect(isAwaiting(cancelled)).toBe(false);
    expect(isSettled(cancelled)).toBe(true);
  });
});
