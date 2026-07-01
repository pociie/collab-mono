import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimePreparationProjection,
} from '../index.js';

const confidence = {
  score: 0.42,
  threshold: 0.8,
  decision: 'request_context',
  missingContext: ['src/app.ts'],
  risks: ['대상 파일 미확인'],
};

describe('PromptRunRuntimePreparationProjection', () => {
  it('projects low-confidence preparation as an immediate pre-execution interruption', () => {
    const projection = PromptRunRuntimePreparationProjection.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: { id: 'manifest-1' },
      handoffPackage: {
        id: 'handoff-1',
        reloadPlan: { requestIds: ['reload-1'] },
      },
      traceItems: [{
        kind: 'context_assembly',
        status: 'success',
        summary: 'context ready',
      }],
      inspection: { status: 'insufficient' },
      confidence,
      lowConfidenceAction: 'request_context',
    });

    expect(projection).toMatchObject({
      manifestId: 'manifest-1',
      loadedHandoffReloadRequestIds: ['reload-1'],
      resultingHandoffPackageId: 'handoff-1',
      preExecutionBlock: {
        kind: 'request_context',
        summary: 'low confidence 정책이 추가 컨텍스트 요청으로 실행을 중단했습니다.',
      },
      immediateInterruptionTrace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'guardrail',
        status: 'failed',
      },
      interruptsBeforeContextSufficiencyReview: true,
      requiresContextSufficiencyReview: false,
    });
    expect(projection.runtimePreparationTraces).toEqual([{
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'context_assembly',
      status: 'success',
      summary: 'context ready',
      detail: undefined,
    }]);
  });

  it('projects blocking guardrails without adding an extra immediate trace', () => {
    const projection = PromptRunRuntimePreparationProjection.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: {
        id: 'manifest-1',
        handoffPackage: { id: 'handoff-1' },
      },
      traceItems: [],
      inspection: { status: 'insufficient' },
      confidence,
      blockingGuardrail: {
        hookName: 'validateHandoffPackage',
        reason: 'handoff context is stale',
      },
    });

    expect(projection).toMatchObject({
      manifestId: 'manifest-1',
      loadedHandoffReloadRequestIds: [],
      preExecutionBlock: {
        kind: 'handoff_review',
        summary: 'handoff context is stale',
        detail: {
          handoffPackage: { id: 'handoff-1' },
        },
      },
      interruptsBeforeContextSufficiencyReview: false,
      requiresContextSufficiencyReview: true,
    });
    expect(projection.immediateInterruptionTrace).toBeUndefined();
  });

  it('skips context sufficiency review for sufficient runtime inspections', () => {
    expect(PromptRunRuntimePreparationProjection.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: { id: 'manifest-1' },
      traceItems: [],
      inspection: { status: 'sufficient' },
      confidence: {
        ...confidence,
        score: 0.9,
      },
    })).toMatchObject({
      preExecutionBlock: undefined,
      interruptsBeforeContextSufficiencyReview: false,
      requiresContextSufficiencyReview: false,
    });
  });
});
