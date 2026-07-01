import type { Execution } from '../../../domain/execution/execution.js';
import type { ExecutionRepository } from '../../../application/ports/outbound/repositories.js';
import type { RedisClientLike } from './redis-share-session-store.js';

const KEY     = (id: string)        => `execution:${id}`;
const CHAN_KEY = (channelId: string) => `execution:by-channel:${channelId}`;

// Phase 5: InMemoryExecutionRepository의 Redis 대체 구현체.
// write-through 캐시로 동기 인터페이스를 유지한다.
export class RedisExecutionRepository implements ExecutionRepository {
  private readonly cache    = new Map<string, Execution>();
  private readonly byChannel = new Map<string, string[]>();

  constructor(private readonly redis: RedisClientLike) {}

  save(execution: Execution): void {
    this.cache.set(execution.id, execution);
    const existing = this.byChannel.get(execution.channelId) ?? [];
    if (!existing.includes(execution.id)) {
      this.byChannel.set(execution.channelId, [...existing, execution.id]);
      void this.redis.rpush(CHAN_KEY(execution.channelId), execution.id);
    }
    void this.redis.set(KEY(execution.id), JSON.stringify(execution));
  }

  update(id: string, patch: object): void {
    const existing = this.cache.get(id);
    if (!existing) throw new Error(`Execution not found: ${id}`);
    const updated = { ...existing, ...patch } as Execution;
    this.cache.set(id, updated);
    void this.redis.set(KEY(id), JSON.stringify(updated));
  }

  findById(id: string): Execution | undefined {
    return this.cache.get(id);
  }

  findByChannel(channelId: string): Execution[] {
    const ids = this.byChannel.get(channelId) ?? [];
    return ids.flatMap(id => {
      const e = this.cache.get(id);
      return e ? [e] : [];
    });
  }

  async warmUp(id: string): Promise<void> {
    if (this.cache.has(id)) return;
    const raw = await this.redis.get(KEY(id));
    if (raw) {
      const execution = JSON.parse(raw) as Execution;
      this.cache.set(id, execution);
    }
  }
}
