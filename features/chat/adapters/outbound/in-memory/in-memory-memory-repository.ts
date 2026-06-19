import type { Memory, ConversationTurn } from '../../../domain/index.js';
import { createMemory } from '../../../domain/index.js';
import type { MemoryRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryMemoryRepository implements MemoryRepository {
  private readonly store = new Map<string, Memory>();

  save(memory: Memory): void {
    this.store.set(memory.channelId, memory);
  }

  findByChannel(channelId: string): Memory {
    return this.store.get(channelId) ?? createMemory(channelId);
  }

  recordTurn(channelId: string, turn: ConversationTurn): void {
    const memory = this.findByChannel(channelId);
    this.store.set(channelId, {
      ...memory,
      turns: [...memory.turns, turn],
    });
  }
}
