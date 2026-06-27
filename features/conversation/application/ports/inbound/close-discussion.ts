import type { Thread } from '../../../domain/index.js';

export interface CloseDiscussion {
  conduct(input: {
    channelId: string;
    anchorTargetId: string;
  }): Thread;
}
