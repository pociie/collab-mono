import { describe, expect, it } from 'vitest';
import {
  PromptRunPreExecutionInterruption,
} from '../index.js';

describe('PromptRunPreExecutionInterruption', () => {
  it('keeps approval and handoff review interruptions waiting for user action', () => {
    expect(PromptRunPreExecutionInterruption.from({
      kind: 'request_approval',
      summary: 'approval required',
      response: '승인이 필요합니다.',
      detail: { reason: 'low_confidence' },
    }).waitingState().runStatus()).toBe('waiting_approval');

    expect(PromptRunPreExecutionInterruption.from({
      kind: 'handoff_review',
      summary: 'handoff requires review',
      response: '핸드오프 검토가 필요합니다.',
      detail: { stale: true },
    }).waitingState().runStatus()).toBe('waiting_approval');
  });

  it('keeps context requests suspended until the original owner re-evaluates', () => {
    const interruption = PromptRunPreExecutionInterruption.from({
      kind: 'request_context',
      summary: 'context required',
      response: '추가 컨텍스트를 첨부해 주세요.',
      detail: { missingKinds: ['workspace_file'] },
    });

    expect(interruption.waitingState().orchestratorCompletedAt(12345)).toBeUndefined();
    expect(interruption.subAgentPatch({ completedAt: 12345 })).toEqual({
      status: 'waiting_context',
      completedAt: 12345,
      output: {
        kind: 'text',
        summary: 'context required',
        content: '추가 컨텍스트를 첨부해 주세요.',
      },
    });
    expect(interruption.orchestratorPatch({ completedAt: 12345 })).toEqual({
      status: 'waiting_context',
      completedAt: undefined,
      finalAnswer: '추가 컨텍스트를 첨부해 주세요.',
    });
    expect(interruption.replyDelivery({ completedAt: 12345 })).toEqual({
      chunks: ['추가 컨텍스트를 첨부해 주세요.'],
      completion: {
        content: '추가 컨텍스트를 첨부해 주세요.',
        completedAt: 12345,
      },
    });
    expect(interruption.subAgentOutput()).toEqual({
      kind: 'text',
      summary: 'context required',
      content: '추가 컨텍스트를 첨부해 주세요.',
    });
    expect(interruption.trace()).toEqual({
      type: 'output_created',
      status: 'success',
      summary: '실행 전 정책 판단 안내를 생성했습니다.',
      detail: { missingKinds: ['workspace_file'] },
    });
    expect(interruption.runTrace({ runId: 'sub-1' })).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '실행 전 정책 판단 안내를 생성했습니다.',
      detail: { missingKinds: ['workspace_file'] },
    });
    expect(interruption.runImpact({
      subAgentRunId: 'sub-1',
      completedAt: 12345,
    })).toEqual({
      subAgentPatch: {
        status: 'waiting_context',
        completedAt: 12345,
        output: {
          kind: 'text',
          summary: 'context required',
          content: '추가 컨텍스트를 첨부해 주세요.',
        },
      },
      orchestratorPatch: {
        status: 'waiting_context',
        completedAt: undefined,
        finalAnswer: '추가 컨텍스트를 첨부해 주세요.',
      },
      runTrace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: '실행 전 정책 판단 안내를 생성했습니다.',
        detail: { missingKinds: ['workspace_file'] },
      },
      replyDelivery: {
        chunks: ['추가 컨텍스트를 첨부해 주세요.'],
        completion: {
          content: '추가 컨텍스트를 첨부해 주세요.',
          completedAt: 12345,
        },
      },
    });
  });

  it('describes the handoff review negotiation request without application branching', () => {
    const interruption = PromptRunPreExecutionInterruption.from({
      kind: 'handoff_review',
      summary: 'stale context detected',
      response: '핸드오프 컨텍스트를 검토해 주세요.',
      detail: { blocker: 'stale_context' },
    });

    expect(interruption.handoffReviewRequest()).toEqual({
      title: '핸드오프 컨텍스트 검토',
      summary: 'stale context detected',
      kind: 'handoff_review',
      requestedPermissions: ['handoff.review'],
      risks: [
        'stale context가 다음 agent 초기 컨텍스트에 포함될 수 있습니다.',
        '이전 세션 상태와 현재 작업 범위가 일치하지 않을 수 있습니다.',
      ],
    });
    expect(interruption.subAgentOutput({ negotiationSessionId: 'nego-1' })).toEqual({
      kind: 'text',
      summary: 'stale context detected',
      content: '핸드오프 컨텍스트를 검토해 주세요.',
      data: { negotiationSessionId: 'nego-1' },
    });
    expect(interruption.subAgentPatch({
      completedAt: 12345,
      negotiationSessionId: 'nego-1',
    })).toMatchObject({
      status: 'waiting_approval',
      completedAt: 12345,
      output: {
        data: { negotiationSessionId: 'nego-1' },
      },
    });
    expect(interruption.orchestratorPatch({ completedAt: 12345 })).toEqual({
      status: 'waiting_approval',
      completedAt: undefined,
      finalAnswer: '핸드오프 컨텍스트를 검토해 주세요.',
    });
  });
});
