import { describe, expect, it } from 'vitest';
import {
  ConversationMemory,
  type ConversationTurn,
} from '../domain/memory/memory.js';
import {
  createMemory,
  forkContextFor,
  restoredFrom,
  turnsOf,
} from '../domain/memory/index.js';

const turn = (): ConversationTurn => ({
  role: 'participant',
  content: 'README 문서를 작성해줘',
  exchangeId: 'exchange-1',
  recordedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('ConversationMemory', () => {
  it('creates sequential memory and exposes immutable turns', () => {
    const memory = ConversationMemory.start('ch-1').toSnapshot();

    expect(memory).toEqual({
      kind: 'sequential',
      channelId: 'ch-1',
      turns: [],
    });
    expect(turnsOf(memory)).toEqual([]);
  });

  it('forks and restores snapshot memory through the memory object', () => {
    const parent = {
      ...createMemory('parent'),
      turns: [turn()],
    };

    const forked = ConversationMemory.fromSnapshot(parent).forkFor('child').toSnapshot();

    expect(forked).toEqual(expect.objectContaining({
      kind: 'snapshot',
      channelId: 'child',
      inheritedFrom: 'parent',
      turns: [expect.objectContaining({ exchangeId: 'exchange-1' })],
    }));
    expect(forkContextFor(parent, 'child')).toEqual(expect.objectContaining({
      kind: 'snapshot',
      channelId: 'child',
      inheritedFrom: 'parent',
    }));
    expect(restoredFrom('child-2', forked as ReturnType<typeof forkContextFor>)).toEqual(expect.objectContaining({
      channelId: 'child-2',
      inheritedFrom: 'parent',
    }));
  });
});
