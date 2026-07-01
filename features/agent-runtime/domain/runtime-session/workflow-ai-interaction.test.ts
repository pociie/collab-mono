import { describe, expect, it } from 'vitest';
import {
  WorkflowAIChatTranscript,
  WorkflowAITextReply,
  WorkflowAITextReplyChunks,
  WorkflowAIUserMessageCursor,
  type WorkflowAIChatMessage,
} from './index.js';

describe('WorkflowAIChatTranscript', () => {
  it('attaches context to the latest user message through cursor material', () => {
    const transcript = WorkflowAIChatTranscript.from([
      { role: 'user', content: 'Initial request' },
      { role: 'assistant', content: 'Thinking...' },
      { role: 'user', content: 'Continue' },
    ]);

    const withContext = transcript.withUserContext('[Context]\nfile contents');

    expect(withContext.latestUserContent()).toBe('Continue\n\n[Context]\nfile contents');
    expect(withContext.messages()).toEqual([
      { role: 'user', content: 'Initial request' },
      { role: 'assistant', content: 'Thinking...' },
      { role: 'user', content: 'Continue\n\n[Context]\nfile contents' },
    ]);
    expect(transcript.latestUserContent()).toBe('Continue');
  });

  it('creates a user message when context is attached without an existing user turn', () => {
    const transcript = WorkflowAIChatTranscript.from([
      { role: 'assistant', content: 'Ready.' },
    ]);

    expect(transcript.withUserContext('[Context]').messages()).toEqual([
      { role: 'assistant', content: 'Ready.' },
      { role: 'user', content: '[Context]' },
    ]);
  });

  it('expresses user message cursor behavior as reusable read material', () => {
    const source: WorkflowAIChatMessage[] = [
      { role: 'user', content: 'Original' },
    ];
    const cursor = WorkflowAIUserMessageCursor.from(source);
    const firstRead = cursor.messages() as WorkflowAIChatMessage[];

    source[0] = { role: 'user', content: 'mutated-source' };
    firstRead[0] = { role: 'user', content: 'mutated-read' };

    expect(cursor.hasUserMessage()).toBe(true);
    expect(cursor.latestContent()).toBe('Original');
    expect(cursor.messages()).toEqual([{ role: 'user', content: 'Original' }]);
    expect(cursor.appendContext('[Context]')).toEqual([
      { role: 'user', content: 'Original\n\n[Context]' },
    ]);
  });
});

describe('WorkflowAITextReply', () => {
  it('delegates text delta chunking to reply chunk material', () => {
    const reply = WorkflowAITextReply.from('abcdefg');

    expect(reply.textDeltas({ maxChunkLength: 3 })).toEqual(['abc', 'def', 'g']);
    expect(reply.streamEvents({ maxChunkLength: 3 })).toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'abc' },
      { type: 'text_delta', text: 'def' },
      { type: 'text_delta', text: 'g' },
      { type: 'completed', text: 'abcdefg' },
    ]);
  });
});

describe('WorkflowAITextReplyChunks', () => {
  it('expresses reusable text chunk behavior as domain read material', () => {
    expect(WorkflowAITextReplyChunks.from({
      text: 'hello world',
      maxChunkLength: 5,
    }).deltas()).toEqual(['hello', ' worl', 'd']);
  });

  it('preserves an empty reply as one text delta', () => {
    expect(WorkflowAITextReplyChunks.from({ text: '' }).deltas()).toEqual(['']);
  });
});
