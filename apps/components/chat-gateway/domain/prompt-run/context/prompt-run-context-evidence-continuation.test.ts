import { describe, expect, it } from 'vitest';
import {
  PromptRunContextEvidenceContinuation,
  PromptRunContextEvidenceContinuationDecision,
} from './prompt-run-context-evidence-continuation.js';

describe('PromptRunContextEvidenceContinuation', () => {
  it('projects coordination evidence into continuation context refs and instruction content', () => {
    const continuation = PromptRunContextEvidenceContinuation.from({
      coordinationId: 'coord-1',
      loadedContext: [{
        label: 'User response',
        excerpt: 'Use the new evidence.',
      }],
    });

    expect(continuation.evidenceRefs()).toEqual([{
      kind: 'chat_message',
      id: 'coordination:coord-1:0',
      label: 'User response',
      excerpt: 'Use the new evidence.',
      content: [
        '[Coordination Evidence: coord-1]',
        'Use the new evidence.',
      ].join('\n'),
    }]);
    expect(continuation.content('Original request')).toContain('[Continuation]');
    expect(continuation.content('Original request')).toContain('coordinationId: coord-1');
    expect(continuation.missingOriginalRequestRef('req-1')).toEqual({
      id: 'req-1',
      label: 'Continuation',
      excerpt: 'coord-1',
    });
  });

  it('matches ready and missing original request continuation decisions', () => {
    const ready = PromptRunContextEvidenceContinuationDecision
      .ready<{ id: string }, { id: string }>({ id: 'request-1' });
    const missing = PromptRunContextEvidenceContinuationDecision
      .missingOriginalRequest<{ id: string }, { id: string }>({ id: 'missing-1' });

    expect(ready.match({
      ready: request => request.id,
      missingOriginalRequest: () => 'missing',
    })).toBe('request-1');
    expect(missing.match({
      ready: () => 'ready',
      missingOriginalRequest: requestRef => requestRef.id,
    })).toBe('missing-1');
  });

  it('describes a missing original request as a user-facing continuation error', () => {
    expect(PromptRunContextEvidenceContinuation.missingOriginalRequestMessage())
      .toBe('원래 요청 snapshot을 찾지 못해 continuation command를 실행하지 못했습니다.');
  });
});
