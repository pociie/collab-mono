import { describe, expect, it } from 'vitest';
import {
  PromptRunCompletionOutcome,
  PromptRunFinalAnswerSettlement,
} from '../index.js';

describe('PromptRunFinalAnswerSettlement', () => {
  it('settles a successful final answer from the base answer', () => {
    const settlement = PromptRunFinalAnswerSettlement.from({
      baseAnswer: '현재 실행 중인 작업은 없습니다.',
      completedAt: 12345,
    });

    expect(settlement.finalAnswer()).toBe('현재 실행 중인 작업은 없습니다.');
    expect(settlement.completionOutcome().runStatus()).toBe('completed');
    expect(settlement.completionStep()).toEqual({
      kind: 'completed',
      runStatus: 'completed',
      outputKind: 'text',
    });
    expect(settlement.orchestratorPatch()).toEqual({
      status: 'completed',
      completedAt: 12345,
      finalAnswer: '현재 실행 중인 작업은 없습니다.',
    });
    expect(settlement.replyCompletion()).toEqual({
      content: '현재 실행 중인 작업은 없습니다.',
      completedAt: 12345,
    });
    expect(settlement.replyDelivery({ maxChunkLength: 8 })).toEqual({
      chunks: ['현재 실행 중인', ' 작업은 없습니', '다.'],
      completion: {
        content: '현재 실행 중인 작업은 없습니다.',
        completedAt: 12345,
      },
    });
    expect(settlement.replyDeliveryStep({ maxChunkLength: 8 })).toEqual({
      kind: 'available',
      delivery: {
        chunks: ['현재 실행 중인', ' 작업은 없습니', '다.'],
        completion: {
          content: '현재 실행 중인 작업은 없습니다.',
          completedAt: 12345,
        },
      },
    });
    expect(settlement.finalAnswerImpact({ maxChunkLength: 8 })).toEqual({
      orchestratorPatch: {
        status: 'completed',
        completedAt: 12345,
        finalAnswer: '현재 실행 중인 작업은 없습니다.',
      },
      replyDelivery: {
        chunks: ['현재 실행 중인', ' 작업은 없습니', '다.'],
        completion: {
          content: '현재 실행 중인 작업은 없습니다.',
          completedAt: 12345,
        },
      },
    });
  });

  it('uses a consensus final answer and marks the run failed when consensus stops the response', () => {
    const settlement = PromptRunFinalAnswerSettlement.from({
      baseAnswer: '초안 답변',
      decision: {
        shouldStop: true,
        finalAnswer: '검토 결과 답변을 중단합니다.',
      },
      completedAt: 12345,
    });

    expect(settlement.finalAnswer()).toBe('검토 결과 답변을 중단합니다.');
    expect(settlement.completionOutcome().runStatus()).toBe('failed');
    expect(PromptRunCompletionOutcome.fromDecision({
      shouldStop: true,
    }).outputKind()).toBe('error');
    expect(settlement.completionStep()).toEqual({
      kind: 'failed',
      runStatus: 'failed',
      outputKind: 'error',
    });
    expect(settlement.orchestratorPatch()).toEqual({
      status: 'failed',
      completedAt: 12345,
      finalAnswer: '검토 결과 답변을 중단합니다.',
    });
    expect(settlement.replyCompletion()).toEqual({
      content: '검토 결과 답변을 중단합니다.',
      completedAt: 12345,
    });
    expect(settlement.finalAnswerImpact()).toEqual(expect.objectContaining({
      orchestratorPatch: {
        status: 'failed',
        completedAt: 12345,
        finalAnswer: '검토 결과 답변을 중단합니다.',
      },
      replyDelivery: expect.objectContaining({
        completion: {
          content: '검토 결과 답변을 중단합니다.',
          completedAt: 12345,
        },
      }),
    }));
  });
});
