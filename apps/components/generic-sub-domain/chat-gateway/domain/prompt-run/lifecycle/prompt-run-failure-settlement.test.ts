import { describe, expect, it } from 'vitest';
import {
  PromptRunFailureSettlement,
} from '../index.js';

describe('PromptRunFailureSettlement', () => {
  it('settles a failed sub-agent run patch with an error trace', () => {
    const settlement = PromptRunFailureSettlement.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      message: '모델 응답 생성에 실패했습니다.',
      completedAt: 12345,
    });

    expect(settlement.subAgentPatch()).toEqual({
      status: 'failed',
      completedAt: 12345,
      output: {
        kind: 'error',
        summary: '모델 응답 생성에 실패했습니다.',
      },
    });
    expect(settlement.failedTrace()).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'error',
      status: 'failed',
      summary: '모델 응답 생성에 실패했습니다.',
    });
    expect(settlement.subAgentFailureImpact()).toEqual({
      subAgentPatch: {
        status: 'failed',
        completedAt: 12345,
        output: {
          kind: 'error',
          summary: '모델 응답 생성에 실패했습니다.',
        },
      },
      failedTrace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'error',
        status: 'failed',
        summary: '모델 응답 생성에 실패했습니다.',
      },
    });
  });

  it('settles a failed orchestrator run patch with a final answer trace', () => {
    const settlement = PromptRunFailureSettlement.from({
      runId: 'orch-1',
      runKind: 'orchestrator',
      message: '요청 처리에 실패했습니다.',
      completedAt: 12345,
    });

    expect(settlement.orchestratorPatch()).toEqual({
      status: 'failed',
      completedAt: 12345,
      finalAnswer: '요청 처리에 실패했습니다.',
    });
    expect(settlement.failedTrace()).toEqual({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'error',
      status: 'failed',
      summary: '요청 처리에 실패했습니다.',
    });
    expect(settlement.orchestratorFailureImpact()).toEqual({
      orchestratorPatch: {
        status: 'failed',
        completedAt: 12345,
        finalAnswer: '요청 처리에 실패했습니다.',
      },
      failedTrace: {
        runId: 'orch-1',
        runKind: 'orchestrator',
        type: 'error',
        status: 'failed',
        summary: '요청 처리에 실패했습니다.',
      },
    });
  });
});
