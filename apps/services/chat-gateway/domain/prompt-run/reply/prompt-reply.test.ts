import { describe, expect, it } from 'vitest';
import { PromptReply } from '../index.js';

describe('PromptReply', () => {
  it('keeps the full reply content', () => {
    const reply = PromptReply.fromText('작업을 완료했습니다.');

    expect(reply.content()).toBe('작업을 완료했습니다.');
  });

  it('splits reply content into delivery chunks', () => {
    const reply = PromptReply.fromText('a'.repeat(181));

    expect(reply.chunks()).toEqual(['a'.repeat(180), 'a']);
  });

  it('preserves an empty reply as one delivery chunk', () => {
    const reply = PromptReply.fromText('');

    expect(reply.chunks()).toEqual(['']);
  });

  it('does not split when the requested chunk length is invalid', () => {
    const reply = PromptReply.fromText('abcdef');

    expect(reply.chunks(0)).toEqual(['abcdef']);
  });

  it('projects reply chunks with the completion payload for delivery', () => {
    const reply = PromptReply.fromText('abcdef');

    expect(reply.delivery({ completedAt: 12345, maxChunkLength: 3 })).toEqual({
      chunks: ['abc', 'def'],
      completion: {
        content: 'abcdef',
        completedAt: 12345,
      },
    });
  });
});
