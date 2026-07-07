import type { Thread } from '../../../domain/thread/index.js';

export type DiscussionClosure = {
  channelId: string;
  anchorTargetId: string;
};

export type ClosedDiscussion = Thread;

export interface CloseDiscussion {
  conduct(input: DiscussionClosure): ClosedDiscussion;
}
