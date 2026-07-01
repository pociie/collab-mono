import type { Channel } from '../../../domain/channel/channel.js';
import type { ChannelRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryChannelRepository implements ChannelRepository {
  private readonly store = new Map<string, Channel>();

  save(channel: Channel): void {
    this.store.set(channel.id, channel);
  }

  update(id: string, patch: Partial<Channel>): void {
    const channel = this.store.get(id);
    if (!channel) throw new Error(`Channel not found: ${id}`);
    this.store.set(id, { ...channel, ...patch });
  }

  findById(id: string): Channel | undefined {
    return this.store.get(id);
  }

  findForkedChannels(parentChannelId: string): Channel[] {
    return [...this.store.values()].filter(c => c.parentChannelId === parentChannelId);
  }
}
