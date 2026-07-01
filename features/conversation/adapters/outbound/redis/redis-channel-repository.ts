import type { Channel } from '../../../domain/channel/channel.js';
import type { ChannelRepository } from '../../../application/ports/outbound/repositories.js';
import type { RedisClientLike } from './redis-share-session-store.js';

const KEY = (id: string) => `channel:${id}`;
const FORK_KEY = (parentId: string) => `channel:forks:${parentId}`;

// Phase 5: InMemoryChannelRepository의 Redis 대체 구현체.
// get / set 은 JSON 직렬화로 처리한다.
// findForkedChannels 는 parent 키에 자식 id 목록을 관리한다.
export class RedisChannelRepository implements ChannelRepository {
  private readonly cache = new Map<string, Channel>();

  constructor(private readonly redis: RedisClientLike) {}

  save(channel: Channel): void {
    this.cache.set(channel.id, channel);
    void this.redis.set(KEY(channel.id), JSON.stringify(channel));
    if (channel.parentChannelId) {
      void this.redis.rpush(FORK_KEY(channel.parentChannelId), channel.id);
    }
  }

  update(id: string, patch: Partial<Channel>): void {
    const existing = this.cache.get(id);
    if (!existing) throw new Error(`Channel not found: ${id}`);
    const updated = { ...existing, ...patch };
    this.save(updated as Channel);
  }

  findById(id: string): Channel | undefined {
    return this.cache.get(id);
  }

  findForkedChannels(parentChannelId: string): Channel[] {
    return [...this.cache.values()].filter(
      c => c.parentChannelId === parentChannelId,
    );
  }

  async warmUp(id: string): Promise<void> {
    if (this.cache.has(id)) return;
    const raw = await this.redis.get(KEY(id));
    if (raw) this.cache.set(id, JSON.parse(raw) as Channel);
  }
}
