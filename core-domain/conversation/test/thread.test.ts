import { describe, expect, it } from 'vitest';
import {
  Anchor,
  anchorCaptured,
  describeAnchor,
  isSameAnchor,
} from '../domain/thread/anchor-context.js';
import {
  canResolve,
  DiscussionThread,
  openThread,
} from '../domain/thread/thread.js';
import { Message } from '../domain/conversation/message.js';

describe('Anchor and DiscussionThread', () => {
  it('captures, describes, and compares anchors through the anchor object', () => {
    const anchor = Anchor.capture('document-block', 'block-1', '문서 본문 일부입니다.', {
      headingPath: ['README', 'Overview'],
      authorId: 'user-1',
    });
    const snapshot = anchor.toSnapshot();

    expect(anchor.describe()).toBe("README > Overview > '문서 본문 일부입니다.'");
    expect(describeAnchor(snapshot)).toBe(anchor.describe());
    expect(isSameAnchor(snapshot, anchorCaptured('document-block', 'block-1', '다른 발췌'))).toBe(true);
  });

  it('keeps thread reply and resolution rules inside the thread object', () => {
    const anchor = Anchor.capture('chat-message', 'message-1', '질문').toSnapshot();
    const message = Message.participant('message-2', 'ch-1', 'user-1', '답글');
    const thread = DiscussionThread.open('thread-1', 'ch-1', anchor);

    expect(thread.canResolve()).toBe(false);
    expect(thread.resolutionState().toSnapshot()).toEqual({
      threadId: 'thread-1',
      status: 'open',
      replyCount: 0,
      resolvable: false,
    });

    const withReply = thread.addReply(message);
    expect(withReply.canResolve()).toBe(true);
    expect(withReply.resolutionState().toSnapshot()).toEqual({
      threadId: 'thread-1',
      status: 'open',
      replyCount: 1,
      resolvable: true,
    });
    expect(withReply.resolve().toSnapshot()).toEqual(expect.objectContaining({
      status: 'resolved',
      replies: [message],
    }));

    expect(canResolve(openThread('thread-2', 'ch-1', anchor))).toBe(false);
  });
});
