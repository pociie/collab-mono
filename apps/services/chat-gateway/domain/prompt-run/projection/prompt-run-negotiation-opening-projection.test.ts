import { describe, expect, it } from 'vitest';
import {
  PromptRunNegotiationOpeningProjection,
} from '../index.js';

describe('PromptRunNegotiationOpeningProjection', () => {
  it('projects an opened negotiation as a running guardrail trace', () => {
    expect(PromptRunNegotiationOpeningProjection.openedTrace({
      runId: 'sub-1',
      session: {
        title: '워크스페이스 파일 작성 권한 조정',
        recommendedAction: 'promote_to_approval',
      },
    })).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'running',
      summary: 'Agent negotiation opened: 워크스페이스 파일 작성 권한 조정 · promote_to_approval',
      detail: {
        title: '워크스페이스 파일 작성 권한 조정',
        recommendedAction: 'promote_to_approval',
      },
    });
  });

  it('marks rejected negotiation openings as failed traces', () => {
    expect(PromptRunNegotiationOpeningProjection.openedTrace({
      runId: 'sub-1',
      session: {
        title: '실행 중단',
        recommendedAction: 'reject_and_cancel',
      },
    })).toMatchObject({
      type: 'guardrail',
      status: 'failed',
    });
  });
});
