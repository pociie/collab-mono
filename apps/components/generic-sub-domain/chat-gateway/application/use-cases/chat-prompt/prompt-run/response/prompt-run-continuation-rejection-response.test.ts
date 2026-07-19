import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunContinuationRejectionResponse,
} from './prompt-run-continuation-rejection-response.js';

describe('PromptRunContinuationRejectionResponse', () => {
  it('publishes a user-facing error when continuation cannot recover the original request', () => {
    const client = { emit: vi.fn() };
    const clientPublisher = {
      replyError: vi.fn(),
    };
    const requestRef = {
      id: 'req-1',
      label: 'Continuation',
      excerpt: 'coord-1',
    };

    PromptRunContinuationRejectionResponse.from({ clientPublisher })
      .publishMissingOriginalRequest({
        client,
        requestRef,
      });

    expect(clientPublisher.replyError).toHaveBeenCalledWith(client, {
      message: '원래 요청 snapshot을 찾지 못해 continuation command를 실행하지 못했습니다.',
      requestRef,
    });
  });
});
