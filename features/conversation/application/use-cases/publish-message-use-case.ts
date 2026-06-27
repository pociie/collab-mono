import {
  participantPosted,
  openThread, addReply, anchorCaptured,
} from '../../domain/index.js';
import type { PublishMessage } from '../ports/inbound/publish-message.js';
import type {
  ConversationRepository, ThreadRepository,
} from '../ports/outbound/repositories.js';

export const createPublishMessageUseCase = (
  conversationRepo: ConversationRepository,
  threadRepo: ThreadRepository,
): PublishMessage => ({
  conduct({ messageId, channelId, content, authorId, anchor, threadId }) {
    const message = participantPosted(messageId, channelId, authorId, content);

    if (anchor) {
      // comment 모드: 앵커에 연결된 스레드에 메시지 추가
      const existing = threadRepo.findByAnchor(channelId, anchor.targetId);
      if (existing) {
        threadRepo.update(existing.id, { replies: [...existing.replies, message] });
      } else {
        const thread = openThread(channelId + '-t-' + messageId, channelId, anchor);
        const withReply = addReply(thread, message);
        threadRepo.save(withReply);
      }
    } else {
      conversationRepo.addMessage(channelId, message);
    }

    return message;
  },
});
