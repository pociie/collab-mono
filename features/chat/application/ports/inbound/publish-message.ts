import type { Message, AnchorContext } from '../../../domain/index.js';

export interface PublishMessage {
  conduct(input: {
    messageId: string;
    channelId: string;
    content: string;
    authorId: string;
    anchor?: AnchorContext;
    threadId?: string;
  }): Message;
}
