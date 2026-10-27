import { describe, expect, it } from 'vitest';
import { PromptRunPreExecutionBlock } from './prompt-run-pre-execution-block.js';

describe('PromptRunPreExecutionBlock', () => {
  const lowConfidence = {
    score: 0.42,
    threshold: 0.8,
    decision: 'request_context',
    missingContext: ['완료 기준'],
    risks: ['완료 기준 미확인'],
  };

  it('requests user-owned context without presenting confidence as the blocker', () => {
    const step = PromptRunPreExecutionBlock.userContextStep({
      confidence: lowConfidence,
      lowConfidenceAction: 'request_context',
    });

    expect(step).toMatchObject({
      kind: 'block',
      block: {
        kind: 'request_context',
        summary: '사용자 소유 요구사항이 필요해 실행을 일시 중단했습니다.',
        detail: {
          enforcedAction: 'request_context',
        },
      },
    });
    expect(step.kind === 'block' ? step.block.response : '').not.toContain('실행 신뢰도');
    expect(step.kind === 'block' ? step.block.response : '').toContain('완료 기준');
  });

  it('does not ask the user to rediscover technical context evidence', () => {
    const step = PromptRunPreExecutionBlock.userContextStep({
      confidence: {
        ...lowConfidence,
        missingContext: ['src/app.ts 파일 경로'],
      },
      lowConfidenceAction: 'request_context',
    });

    expect(step).toMatchObject({
      kind: 'none',
      reason: 'no_user_context_gap',
    });
  });

  it('does not use low confidence or a requested approval as a model-execution gate', () => {
    expect(
      PromptRunPreExecutionBlock.userContextStep({
        confidence: {
          ...lowConfidence,
          score: 0.7,
          threshold: 0.75,
          decision: 'request_approval',
        },
        lowConfidenceAction: 'request_approval',
      }),
    ).toEqual({
      kind: 'none',
      reason: 'confidence_not_an_execution_gate',
    });
  });

  it('creates a handoff review block for handoff package guardrails', () => {
    const step = PromptRunPreExecutionBlock.guardrailStep({
      guardrail: {
        hookName: 'validateHandoffPackage',
        reason: 'handoff context is stale',
      },
      handoffPackage: { id: 'pkg-1' },
    });

    expect(step).toMatchObject({
      kind: 'block',
      block: {
        kind: 'handoff_review',
        summary: 'handoff context is stale',
        detail: {
          handoffPackage: { id: 'pkg-1' },
        },
      },
    });
    expect(step.kind === 'block' ? step.block.response : '').toContain('검토 세션');
  });

  it('creates a guardrail block for other runtime policy hooks', () => {
    expect(
      PromptRunPreExecutionBlock.guardrailStep({
        guardrail: {
          hookName: 'validateToolInput',
          reason: 'unsafe tool input',
        },
      }),
    ).toMatchObject({
      kind: 'block',
      block: {
        kind: 'guardrail',
        summary: 'unsafe tool input',
      },
    });
  });
});
