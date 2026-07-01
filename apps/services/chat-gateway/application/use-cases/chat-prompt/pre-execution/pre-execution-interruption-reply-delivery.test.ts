import { describe, expect, it, vi } from 'vitest';
import {
  PreExecutionInterruptionReplyDelivery,
} from './pre-execution-interruption-reply-delivery.js';

const requestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Continue safely',
};

describe('PreExecutionInterruptionReplyDelivery', () => {
  it('publishes reply chunks and completion with request context', () => {
    const client = { emit: vi.fn() };
    const clientPublisher = {
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
    };

    PreExecutionInterruptionReplyDelivery.from({
      client,
      clientPublisher,
    }).publish({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      replyDelivery: {
        chunks: ['hello', ' world'],
        completion: {
          content: 'hello world',
          completedAt: 123,
        },
      },
    });

    expect(clientPublisher.replyDelta).toHaveBeenNthCalledWith(1, client, {
      delta: 'hello',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
    expect(clientPublisher.replyDelta).toHaveBeenNthCalledWith(2, client, {
      delta: ' world',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, {
      content: 'hello world',
      completedAt: 123,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
  });
});
