import type { Message } from '../../../domain/conversation/index.js';
import type { AnchorContext } from '../../../domain/thread/index.js';

export type MessagePublication = {
  messageId: string;
  channelId: string;
  content: string;
  authorId: string;
  anchor?: AnchorContext;
  threadId?: string;
};

export type PublishedMessage = Message;

export interface PublishMessage {
  conduct(input: MessagePublication): PublishedMessage;
}
