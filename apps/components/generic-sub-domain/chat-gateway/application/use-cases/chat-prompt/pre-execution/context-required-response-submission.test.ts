import { describe, expect, it, vi } from 'vitest';
import { ContextRequiredResponseSubmission } from './context-required-response-submission.js';

describe('ContextRequiredResponseSubmission', () => {
  it('resumes the owning workflow with the bounded user response', async () => {
    const workflow = {
      open: vi.fn(),
      resume: vi.fn(async input => input.response),
    };
    const submission = new ContextRequiredResponseSubmission(workflow);

    await submission.conduct({
      connectionId: 'socket-1',
      contextRequestId: 'context-1',
      requestRefId: 'request-1',
      disposition: 'provided',
      content: '최근 30일과 기상청 자료를 기준으로 합니다.',
    });

    expect(workflow.resume).toHaveBeenCalledWith({
      connectionId: 'socket-1',
      contextRequestId: 'context-1',
      requestRefId: 'request-1',
      response: {
        disposition: 'provided',
        content: '최근 30일과 기상청 자료를 기준으로 합니다.',
      },
    });
  });
});
