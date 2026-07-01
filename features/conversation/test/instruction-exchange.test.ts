import { describe, expect, it } from 'vitest';
import { InstructionExchange } from '../domain/conversation/exchange.js';
import type { Instruction, Reply } from '../domain/conversation/exchange.js';

const instruction = (overrides: Partial<Instruction> = {}): Instruction => ({
  id: 'instr-1',
  content: '문서를 정리해줘',
  authorId: 'user-1',
  context: {},
  sentAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

const reply = (overrides: Partial<Reply> = {}): Reply => ({
  content: '정리했습니다.',
  executionId: 'exec-1',
  receivedAt: new Date('2026-01-01T00:01:00.000Z'),
  ...overrides,
});

describe('InstructionExchange', () => {
  it('starts as an awaiting instruction exchange', () => {
    const exchange = InstructionExchange.receive('ex-1', 'ch-1', instruction());

    expect(exchange.id).toBe('ex-1');
    expect(exchange.channelId).toBe('ch-1');
    expect(exchange.status).toBe('awaiting');
    expect(exchange.isAwaiting()).toBe(true);
    expect(exchange.isSettled()).toBe(false);
    expect(exchange.settlementState().toSnapshot()).toEqual({
      exchangeId: 'ex-1',
      status: 'awaiting',
      awaiting: true,
      settled: false,
      hasReply: false,
    });
  });

  it('delivers a reply only while awaiting', () => {
    const exchange = InstructionExchange.receive('ex-1', 'ch-1', instruction());
    const completed = exchange.deliverReply(reply({ content: '첫 번째 응답' }));
    const ignored = completed.deliverReply(reply({ content: '두 번째 응답' }));

    expect(completed.status).toBe('completed');
    expect(completed.reply?.content).toBe('첫 번째 응답');
    expect(completed.settlementState().toSnapshot()).toEqual({
      exchangeId: 'ex-1',
      status: 'completed',
      awaiting: false,
      settled: true,
      hasReply: true,
    });
    expect(ignored.reply?.content).toBe('첫 번째 응답');
  });

  it('withdraws an awaiting instruction and keeps completed exchanges unchanged', () => {
    const exchange = InstructionExchange.receive('ex-1', 'ch-1', instruction());
    const cancelled = exchange.withdrawInstruction();
    const completed = exchange.deliverReply(reply());

    expect(cancelled.status).toBe('cancelled');
    expect(completed.withdrawInstruction().status).toBe('completed');
  });

  it('restores from snapshots without exposing mutable date references internally', () => {
    const source = InstructionExchange.receive('ex-1', 'ch-1', instruction()).toSnapshot();
    const restored = InstructionExchange.fromSnapshot(source);

    source.instruction.sentAt.setUTCFullYear(2030);

    expect(restored.instruction.sentAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });
});
