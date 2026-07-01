import { describe, expect, it } from 'vitest';
import {
  PromptRunTextResponseCompletion,
} from '../index.js';

describe('PromptRunTextResponseCompletion', () => {
  it('settles sub-agent text output patch and output-created trace together', () => {
    const completion = PromptRunTextResponseCompletion.from({
      runId: 'sub-1',
      reply: '작업을 완료했습니다.',
      outputSummary: '답변을 완료했습니다.',
      traceSummary: '모델 답변을 생성했습니다.',
      completedAt: 12345,
    });

    expect(completion.subAgentPatch()).toEqual({
      status: 'completed',
      completedAt: 12345,
      output: {
        kind: 'text',
        summary: '답변을 완료했습니다.',
        content: '작업을 완료했습니다.',
      },
    });
    expect(completion.outputCreatedTrace()).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '모델 답변을 생성했습니다.',
    });
    expect(completion.textResponseImpact()).toEqual({
      subAgentPatch: {
        status: 'completed',
        completedAt: 12345,
        output: {
          kind: 'text',
          summary: '답변을 완료했습니다.',
          content: '작업을 완료했습니다.',
        },
      },
      outputCreatedTrace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'output_created',
        status: 'success',
        summary: '모델 답변을 생성했습니다.',
      },
    });
  });

  it('preserves optional structured output data for companion text completions', () => {
    const completion = PromptRunTextResponseCompletion.from({
      runId: 'sub-1',
      reply: '검토 완료',
      outputSummary: '동적 companion 검토 완료',
      traceSummary: '동적 companion 검토 완료',
      completedAt: 12345,
      outputData: {
        expectedOutput: 'text',
      },
    });

    expect(completion.subAgentPatch()).toMatchObject({
      output: {
        kind: 'text',
        content: '검토 완료',
        data: {
          expectedOutput: 'text',
        },
      },
    });
  });

  it('describes model reply completion in domain language', () => {
    expect(PromptRunTextResponseCompletion.modelReply()).toEqual({
      outputSummary: '모델 응답 생성을 완료했습니다.',
      traceSummary: '모델 응답을 생성했습니다.',
    });
  });

  it('describes status report completion in domain language', () => {
    expect(PromptRunTextResponseCompletion.statusReport()).toEqual({
      outputSummary: '작업 상태 보고를 완료했습니다.',
      traceSummary: '상태 보고 답변을 생성했습니다.',
    });
  });
});
