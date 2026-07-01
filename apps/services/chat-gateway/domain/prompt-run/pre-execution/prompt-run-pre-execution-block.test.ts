import { describe, expect, it } from 'vitest';
import { PromptRunPreExecutionBlock } from './prompt-run-pre-execution-block.js';

describe('PromptRunPreExecutionBlock', () => {
  const lowConfidence = {
    score: 0.42,
    threshold: 0.8,
    decision: 'request_context',
    missingContext: ['src/app.ts'],
    risks: ['대상 파일 미확인'],
  };

  it('requests more context when confidence policy requires context', () => {
    const step = PromptRunPreExecutionBlock.lowConfidenceStep({
      confidence: lowConfidence,
      lowConfidenceAction: 'request_context',
    });

    expect(step).toMatchObject({
      kind: 'block',
      block: {
        kind: 'request_context',
        summary: 'low confidence 정책이 추가 컨텍스트 요청으로 실행을 중단했습니다.',
        detail: {
          enforcedAction: 'request_context',
        },
      },
    });
    expect(step.kind === 'block' ? step.block.response : '').toContain('현재 실행 신뢰도 42%');
    expect(step.kind === 'block' ? step.block.response : '').toContain('src/app.ts');
  });

  it('does not block when low confidence policy adds a review agent', () => {
    expect(PromptRunPreExecutionBlock.lowConfidenceStep({
      confidence: lowConfidence,
      lowConfidenceAction: 'add_review_agent',
    })).toEqual({
      kind: 'none',
      reason: 'review_agent_added',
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
    expect(PromptRunPreExecutionBlock.guardrailStep({
      guardrail: {
        hookName: 'validateToolInput',
        reason: 'unsafe tool input',
      },
    })).toMatchObject({
      kind: 'block',
      block: {
        kind: 'guardrail',
        summary: 'unsafe tool input',
      },
    });
  });
});
