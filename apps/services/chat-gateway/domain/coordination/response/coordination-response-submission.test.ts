import { describe, expect, it } from 'vitest';
import {
  CoordinationResponseSubmission,
} from './coordination-response-submission.js';

describe('CoordinationResponseSubmission', () => {
  it('describes missing session or responder values', () => {
    const submission = CoordinationResponseSubmission.from({
      sessionId: 'coordination-1',
    });

    expect(submission.step()).toEqual({
      kind: 'missing',
      sessionId: 'coordination-1',
      responderId: undefined,
    });
    expect(submission.readySubmission()).toBeUndefined();
  });

  it('describes ready coordination responses', () => {
    const response = { direction: '계획 문서를 기준으로 진행' };
    const submission = CoordinationResponseSubmission.from({
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response,
    });

    expect(submission.step()).toEqual({
      kind: 'ready',
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response,
    });
    expect(submission.readySubmission()).toEqual({
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response,
    });
  });
});
