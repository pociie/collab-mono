import { canResolve } from '../../domain/index.js';
import type { CloseDiscussion } from '../ports/inbound/close-discussion.ts';
import type { ThreadRepository } from '../ports/outbound/repositories.js';

export const createCloseDiscussionUseCase = (
  threadRepo: ThreadRepository,
): CloseDiscussion => ({
  conduct({ channelId, anchorTargetId }) {
    const thread = threadRepo.findByAnchor(channelId, anchorTargetId);
    if (!thread) throw new Error(`Thread not found for anchor: ${anchorTargetId}`);
    if (!canResolve(thread)) throw new Error('Thread cannot be resolved');

    const resolved = {
      ...thread,
      status: 'resolved' as const,
      resolvedAt: new Date(),
    };
    threadRepo.update(thread.id, resolved);
    return resolved;
  },
});
