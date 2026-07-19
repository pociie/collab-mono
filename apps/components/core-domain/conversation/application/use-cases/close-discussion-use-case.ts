import { DiscussionThread } from '../../domain/thread/index.js';
import type { CloseDiscussion } from '../ports/inbound/close-discussion.js';
import type { ThreadRepository } from '../ports/outbound/repositories.js';

export const createCloseDiscussionUseCase = (
  threadRepo: ThreadRepository,
): CloseDiscussion => ({
  conduct({ channelId, anchorTargetId }) {
    const thread = threadRepo.findByAnchor(channelId, anchorTargetId);
    if (!thread) throw new Error(`Thread not found for anchor: ${anchorTargetId}`);

    const resolved = DiscussionThread.fromSnapshot(thread).resolve().toSnapshot();
    threadRepo.update(thread.id, resolved);
    return resolved;
  },
});
