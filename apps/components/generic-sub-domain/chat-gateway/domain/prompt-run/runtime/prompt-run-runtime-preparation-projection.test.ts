import { describe, expect, it } from 'vitest';
import { PromptRunRuntimePreparationProjection } from '../index.js';

const confidence = {
  score: 0.42,
  threshold: 0.8,
  decision: 'request_context',
  missingContext: ['완료 기준'],
  risks: ['사용자가 기대하는 완료 상태가 명시되지 않음'],
};

describe('PromptRunRuntimePreparationProjection', () => {
  it('projects a user-owned context gap as an immediate pre-execution interruption', () => {
    const projection = PromptRunRuntimePreparationProjection.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: { id: 'manifest-1' },
      handoffPackage: {
        id: 'handoff-1',
        reloadPlan: { requestIds: ['reload-1'] },
      },
      traceItems: [
        {
          kind: 'context_assembly',
          status: 'success',
          summary: 'context ready',
        },
      ],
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
        summary: '사용자 소유 요구사항이 필요해 실행을 일시 중단했습니다.',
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
    expect(projection.runtimePreparationTraces).toEqual([
      {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'context_assembly',
        status: 'success',
        summary: 'context ready',
        detail: undefined,
      },
    ]);
  });

  it('does not block model execution when low confidence requests approval', () => {
    const projection = PromptRunRuntimePreparationProjection.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: { id: 'manifest-1' },
      traceItems: [],
      inspection: { status: 'insufficient' },
      confidence: {
        ...confidence,
        score: 0.7,
        threshold: 0.75,
        decision: 'request_approval',
      },
      lowConfidenceAction: 'request_approval',
    });

    expect(projection).toMatchObject({
      preExecutionBlock: undefined,
      interruptsBeforeContextSufficiencyReview: false,
      requiresContextSufficiencyReview: true,
    });
    expect(projection.immediateInterruptionTrace).toBeUndefined();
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
    expect(
      PromptRunRuntimePreparationProjection.from({
        runId: 'sub-1',
        runKind: 'sub_agent',
        manifest: { id: 'manifest-1' },
        traceItems: [],
        inspection: { status: 'sufficient' },
        confidence: {
          ...confidence,
          score: 0.9,
          decision: 'continue',
          missingContext: [],
        },
      }),
    ).toMatchObject({
      preExecutionBlock: undefined,
      interruptsBeforeContextSufficiencyReview: false,
      requiresContextSufficiencyReview: false,
    });
  });
});
