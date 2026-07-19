import { DiscussionThread } from '../../domain/thread/index.js';
import { Session, Message } from '../../domain/conversation/index.js';
import type { PublishMessage } from '../ports/inbound/publish-message.js';
import type { ConversationRepository, ThreadRepository } from '../ports/outbound/repositories.js';

export const createPublishMessageUseCase = (
  conversationRepo: ConversationRepository,
  threadRepo: ThreadRepository,
): PublishMessage => ({
  conduct({ messageId, channelId, content, authorId, anchor, threadId: _threadId }) {
    const message = Message.participant(messageId, channelId, authorId, content);

    if (anchor) {
      // comment 모드: 앵커에 연결된 스레드에 메시지 추가
      const existing = threadRepo.findByAnchor(channelId, anchor.targetId);
      if (existing) {
        threadRepo.update(
          existing.id,
          DiscussionThread.fromSnapshot(existing).addReply(message).toSnapshot(),
        );
      } else {
        threadRepo.save(
          DiscussionThread.open(channelId + '-t-' + messageId, channelId, anchor)
            .addReply(message)
            .toSnapshot(),
        );
      }
    } else {
      const conversation = conversationRepo.findByChannel(channelId);
      conversationRepo.save(Session.fromSnapshot(conversation).recordMessage(message).toSnapshot());
    }

    return message;
  },
});
