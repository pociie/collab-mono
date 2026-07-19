import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunUnavailableResponse,
} from './prompt-run-unavailable-response.js';

describe('PromptRunUnavailableResponse', () => {
  it('publishes a user-facing error before a prompt run is opened', () => {
    const client = { emit: vi.fn() };
    const clientPublisher = {
      replyError: vi.fn(),
    };
    const requestRef = {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Write docs',
    };

    PromptRunUnavailableResponse.from({ clientPublisher }).publish({
      client,
      message: 'missing API key',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
    });

    expect(clientPublisher.replyError).toHaveBeenCalledWith(client, {
      message: 'missing API key',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
    });
  });
});
