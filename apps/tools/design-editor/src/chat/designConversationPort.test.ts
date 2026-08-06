import { describe, expect, it } from 'vitest';
import {
  parseDesignConversationRevisionConflict,
  parseDesignConversationSseBlock,
} from './designConversationPort';

describe('design conversation SSE projection', () => {
  it('parses delta and completion events', () => {
    expect(parseDesignConversationSseBlock('event: delta\ndata: {"delta":"안녕"}')).toEqual({
      type: 'delta',
      delta: '안녕',
    });
    expect(
      parseDesignConversationSseBlock(
        'event: completed\ndata: {"content":"완료","threadId":"thread-1"}',
      ),
    ).toEqual({ type: 'completed', content: '완료', threadId: 'thread-1' });
  });

  it('keeps provider unavailable separate from a completed result', () => {
    expect(
      parseDesignConversationSseBlock(
        'event: unavailable\ndata: {"code":"chat-gateway-unavailable","message":"offline","retryable":true}',
      ),
    ).toEqual({
      type: 'unavailable',
      code: 'chat-gateway-unavailable',
      message: 'offline',
      retryable: true,
    });
  });

  it('recognizes a durable conversation revision conflict', () => {
    expect(
      parseDesignConversationRevisionConflict(
        'design conversation revision conflict: expected 0, current 4',
      ),
    ).toEqual({
      expectedRevision: 0,
      currentRevision: 4,
    });
    expect(parseDesignConversationRevisionConflict('provider unavailable')).toBeNull();
  });
});
