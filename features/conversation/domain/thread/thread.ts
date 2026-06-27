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

export const openThread = (id: string, channelId: string, anchor: AnchorContext): Thread => ({
  id,
  channelId,
  anchor,
  replies: [],
  status: 'open',
  openedAt: new Date(),
});

export const addReply = (thread: Thread, message: Message): Thread => ({
  ...thread,
  replies: [...thread.replies, message],
});

/** 스레드 종결 가능 조건 — open 상태이며 답글이 하나 이상 */
export const canResolve = (thread: Thread): boolean =>
  thread.status === 'open' && thread.replies.length > 0;
