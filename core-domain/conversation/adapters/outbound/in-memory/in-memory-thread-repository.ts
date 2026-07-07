import type { Thread } from '../../../domain/thread/thread.js';
import type { ThreadRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryThreadRepository implements ThreadRepository {
  private readonly store = new Map<string, Thread>();

  save(thread: Thread): void {
    this.store.set(thread.id, thread);
  }

  update(id: string, patch: Partial<Thread>): void {
    const thread = this.store.get(id);
    if (!thread) throw new Error(`Thread not found: ${id}`);
    this.store.set(id, { ...thread, ...patch });
  }

  findByAnchor(channelId: string, anchorTargetId: string): Thread | undefined {
    return [...this.store.values()].find(
      t => t.channelId === channelId && t.anchor.targetId === anchorTargetId,
    );
  }

  findByChannel(channelId: string): Thread[] {
    return [...this.store.values()].filter(t => t.channelId === channelId);
  }
}
