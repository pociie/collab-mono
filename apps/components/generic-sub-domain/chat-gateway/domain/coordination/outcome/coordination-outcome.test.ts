import { describe, expect, it } from 'vitest';
import { CoordinationOutcome } from '../index.js';

const session = {
  id: 'nego-1',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  title: '추가 컨텍스트 필요',
  summary: '대상 문서가 필요합니다.',
  responses: [],
  consensus: {
    recommendations: ['docs 디렉터리를 @ 컨텍스트로 추가하세요.'],
  },
};

describe('CoordinationOutcome', () => {
  it('describes a context request with recommendations', () => {
    const outcome = CoordinationOutcome.from(session, 'request_context');

    expect(outcome.finalAnswer()).toContain('추가 컨텍스트가 필요');
    expect(outcome.finalAnswer()).toContain('docs 디렉터리');
    expect(outcome.traceStatus()).toBe('running');
  });

  it('uses the latest coordination response as continuation evidence', () => {
    const outcome = CoordinationOutcome.from(
      {
        ...session,
        responses: [
          {
            response: {
              direction: 'docs/plan 내용을 근거로 사용해줘.',
            },
          },
        ],
      },
      'request_context',
    );

    expect(outcome.finalAnswer()).toContain('조정 응답을 보완 컨텍스트로 반영');
    expect(outcome.latestResponse()).toBe('docs/plan 내용을 근거로 사용해줘.');
    expect(outcome.continuationCommand({ primaryRunId: 'sub-1' })).toMatchObject({
      kind: 'resume_with_context_evidence',
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      coordinationId: 'nego-1',
      loadedContext: [
        {
          kind: 'coordination_response',
          excerpt: 'docs/plan 내용을 근거로 사용해줘.',
        },
      ],
    });
  });

  it('carries the selected decision into the primary run output', () => {
    const outcome = CoordinationOutcome.from(session, 'apply_scope_change');

    expect(outcome.primaryRunOutput()).toEqual({
      kind: 'text',
      summary: '대상 문서가 필요합니다.',
      content:
        '조정 결과에 따라 작업 범위 수정을 수락했습니다. 후속 요청에서 수정된 범위를 기준으로 이어갈 수 있습니다.',
      data: {
        coordinationId: 'nego-1',
        negotiationSessionId: 'nego-1',
        action: 'apply_scope_change',
      },
    });
  });
});
