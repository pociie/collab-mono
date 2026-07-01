import type { AnchorContext } from './anchor-context.js';
import type { Message } from '../conversation/message.js';

export type ThreadStatus = 'open' | 'resolved';

export type Thread = {
  id: string;
  channelId: string;
  anchor: AnchorContext;
  replies: Message[];
  status: ThreadStatus;
  openedAt: Date;
  resolvedAt?: Date;
};

export type ThreadResolutionStateSnapshot = {
  readonly threadId: string;
  readonly status: ThreadStatus;
  readonly replyCount: number;
  readonly resolvable: boolean;
};

export class ThreadResolutionState {
  private constructor(private readonly snapshot: ThreadResolutionStateSnapshot) {}

  static from(thread: Thread): ThreadResolutionState {
    return new ThreadResolutionState({
      threadId: thread.id,
      status: thread.status,
      replyCount: thread.replies.length,
      resolvable: thread.status === 'open' && thread.replies.length > 0,
    });
  }

  canResolve(): boolean {
    return this.snapshot.resolvable;
  }

  toSnapshot(): ThreadResolutionStateSnapshot {
    return { ...this.snapshot };
  }
}

export class DiscussionThread {
  private constructor(private readonly thread: Thread) {}

  static open(id: string, channelId: string, anchor: AnchorContext): DiscussionThread {
    return new DiscussionThread({
      id,
      channelId,
      anchor: cloneAnchor(anchor),
      replies: [],
      status: 'open',
      openedAt: new Date(),
    });
  }

  static fromSnapshot(thread: Thread): DiscussionThread {
    return new DiscussionThread(cloneThread(thread));
  }

  addReply(message: Message): DiscussionThread {
    return new DiscussionThread({
      ...this.thread,
      anchor: cloneAnchor(this.thread.anchor),
      replies: [...this.thread.replies, message],
      openedAt: new Date(this.thread.openedAt),
      resolvedAt: this.thread.resolvedAt ? new Date(this.thread.resolvedAt) : undefined,
    });
  }

  resolutionState(): ThreadResolutionState {
    return ThreadResolutionState.from(this.thread);
  }

  canResolve(): boolean {
    return this.resolutionState().canResolve();
  }

  resolve(): DiscussionThread {
    if (!this.canResolve()) throw new Error('Thread cannot be resolved');
    return new DiscussionThread({
      ...this.thread,
      anchor: cloneAnchor(this.thread.anchor),
      replies: [...this.thread.replies],
      status: 'resolved',
      openedAt: new Date(this.thread.openedAt),
      resolvedAt: new Date(),
    });
  }

  toSnapshot(): Thread {
    return cloneThread(this.thread);
  }
}

export const openThread = (id: string, channelId: string, anchor: AnchorContext): Thread => ({
  ...DiscussionThread.open(id, channelId, anchor).toSnapshot(),
});

export const addReply = (thread: Thread, message: Message): Thread => ({
  ...DiscussionThread.fromSnapshot(thread).addReply(message).toSnapshot(),
});

/**
 * @deprecated Use `DiscussionThread.fromSnapshot(thread).resolutionState()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const canResolve = (thread: Thread): boolean =>
  DiscussionThread.fromSnapshot(thread).canResolve();

function cloneThread(thread: Thread): Thread {
  return {
    ...thread,
    anchor: cloneAnchor(thread.anchor),
    replies: [...thread.replies],
    openedAt: new Date(thread.openedAt),
    resolvedAt: thread.resolvedAt ? new Date(thread.resolvedAt) : undefined,
  };
}

function cloneAnchor(anchor: AnchorContext): AnchorContext {
  return {
    ...anchor,
    headingPath: anchor.headingPath ? [...anchor.headingPath] : undefined,
    capturedAt: new Date(anchor.capturedAt),
  };
}
