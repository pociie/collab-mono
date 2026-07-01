import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunStartedResponse,
} from './prompt-run-started-response.js';

describe('PromptRunStartedResponse', () => {
  it('publishes the prompt run start signal with request and task references', () => {
    const client = { emit: vi.fn() };
    const clientPublisher = {
      replyStarted: vi.fn(),
    };
    const requestRef = {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Write docs',
    };
    const taskRef = {
      id: 'task-1',
      label: 'Task',
      status: 'running' as const,
    };

    PromptRunStartedResponse.from({
      clientPublisher,
      now: () => 1234,
    }).publish({
      client,
      requestRef,
      taskRef,
    });

    expect(clientPublisher.replyStarted).toHaveBeenCalledWith(client, {
      requestRef,
      taskRef,
      startedAt: 1234,
    });
  });
});
