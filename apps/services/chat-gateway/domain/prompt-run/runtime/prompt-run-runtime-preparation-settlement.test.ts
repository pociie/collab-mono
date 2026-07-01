import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimePreparationSettlement,
} from '../index.js';

describe('PromptRunRuntimePreparationSettlement', () => {
  it('settles directly from runtime preparation input', () => {
    const settlement = PromptRunRuntimePreparationSettlement.fromRuntimePreparation({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: {
        id: 'manifest-1',
        loadedContext: [{ kind: 'workspace_file', label: 'src/app.ts' }],
      },
      handoffPackage: {
        id: 'handoff-1',
        reloadPlan: { requestIds: ['reload-1'] },
      },
      traceItems: [{
        kind: 'context_assembly',
        status: 'success',
        summary: 'context ready',
      }],
      inspection: { status: 'warning' },
      confidence: {
        score: 0.9,
        threshold: 0.8,
        decision: 'single_agent',
        missingContext: [],
        risks: [],
      },
    });

    expect(settlement.manifestSnapshot()).toMatchObject({ id: 'manifest-1' });
    expect(settlement.loadedHandoffReloadRequestIds()).toEqual(['reload-1']);
    expect(settlement.resultingHandoffPackageId()).toBe('handoff-1');
    expect(settlement.handoffReloadLoad({ workspacePath: '/repo' })).toEqual({
      kind: 'loaded',
      command: {
        workspacePath: '/repo',
        requestIds: ['reload-1'],
        loadedByRunId: 'sub-1',
        resultingHandoffPackageId: 'handoff-1',
      },
    });
    expect(settlement.handoffReloadLoadedCommand({ workspacePath: '/repo' })).toEqual({
      workspacePath: '/repo',
      requestIds: ['reload-1'],
      loadedByRunId: 'sub-1',
      resultingHandoffPackageId: 'handoff-1',
    });
    expect(settlement.traces()).toEqual([
      expect.objectContaining({ type: 'context_assembly', status: 'success' }),
    ]);
    expect(settlement.contextSufficiencyReview({
      fallbackUserRequest: 'fallback',
      inspection: { status: 'warning' },
    })).toMatchObject({
      kind: 'required',
      review: {
        userRequest: 'fallback',
        agentRole: 'sub_agent',
      },
    });
    expect(settlement.contextSufficiencyReviewRequest({
      fallbackUserRequest: 'fallback',
      inspection: { status: 'warning' },
    })).toMatchObject({
      userRequest: 'fallback',
      agentRole: 'sub_agent',
    });
  });

  it('settles manifest persistence, trace publication, and sub-agent manifest patch from the projection', () => {
    const settlement = PromptRunRuntimePreparationSettlement.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: {
        id: 'manifest-1',
        loadedContext: [{ kind: 'workspace_file', label: 'src/app.ts' }],
      },
      projection: {
        manifestId: 'manifest-1',
        runtimePreparationTraces: [{
          runId: 'sub-1',
          runKind: 'sub_agent',
          type: 'context_assembly',
          status: 'success',
          summary: 'context ready',
        }],
        loadedHandoffReloadRequestIds: ['reload-1'],
        resultingHandoffPackageId: 'handoff-1',
        immediateInterruptionTrace: {
          runId: 'sub-1',
          runKind: 'sub_agent',
          type: 'guardrail',
          status: 'failed',
          summary: 'low confidence',
        },
        preExecutionBlock: {
          kind: 'guardrail',
          summary: 'low confidence',
          response: '컨텍스트를 보강한 뒤 다시 실행합니다.',
          detail: { score: 0.42 },
        },
        interruptsBeforeContextSufficiencyReview: true,
        requiresContextSufficiencyReview: false,
      },
    });

    expect(settlement.manifestSnapshot()).toEqual({
      id: 'manifest-1',
      loadedContext: [{ kind: 'workspace_file', label: 'src/app.ts' }],
    });
    expect(settlement.manifestPatch()).toEqual({ manifestSnapshotId: 'manifest-1' });
    expect(settlement.loadedHandoffReloadRequestIds()).toEqual(['reload-1']);
    expect(settlement.resultingHandoffPackageId()).toBe('handoff-1');
    expect(settlement.traces()).toEqual([
      expect.objectContaining({ type: 'context_assembly', status: 'success' }),
      expect.objectContaining({ type: 'guardrail', status: 'failed' }),
    ]);
    expect(settlement.interruptionState().step()).toEqual({
      kind: 'interrupted_before_context_review',
    });
    expect(settlement.interruptionState().allowsContextSufficiencyReview()).toBe(false);
    expect(settlement.interruptionState().interruptedBeforeContextSufficiencyReview()).toBe(true);
    expect(settlement.contextReviewState().step()).toEqual({
      kind: 'review_not_required',
    });
    expect(settlement.preExecutionBlockStep()).toEqual({
      kind: 'present',
      block: {
        kind: 'guardrail',
        summary: 'low confidence',
        response: '컨텍스트를 보강한 뒤 다시 실행합니다.',
        detail: { score: 0.42 },
      },
    });
    expect(settlement.preExecutionBlock()).toEqual({
      kind: 'guardrail',
      summary: 'low confidence',
      response: '컨텍스트를 보강한 뒤 다시 실행합니다.',
      detail: { score: 0.42 },
    });
    expect(settlement.handoffReloadLoad({ workspacePath: '/repo' })).toEqual({
      kind: 'loaded',
      command: {
        workspacePath: '/repo',
        requestIds: ['reload-1'],
        loadedByRunId: 'sub-1',
        resultingHandoffPackageId: 'handoff-1',
      },
    });
    expect(settlement.contextSufficiencyReview({
      fallbackUserRequest: 'fallback',
      inspection: { status: 'insufficient' },
    })).toEqual({ kind: 'not_required' });
  });

  it('creates a context sufficiency review request only when runtime preparation requires one', () => {
    const settlement = PromptRunRuntimePreparationSettlement.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: {
        id: 'manifest-1',
        loadedContext: [{ kind: 'attachment', label: 'brief.md' }],
      },
      projection: {
        manifestId: 'manifest-1',
        runtimePreparationTraces: [],
        loadedHandoffReloadRequestIds: [],
        interruptsBeforeContextSufficiencyReview: false,
        requiresContextSufficiencyReview: true,
      },
    });

    expect(settlement.contextReviewState().step()).toEqual({
      kind: 'review_required',
    });
    expect(settlement.interruptionState().allowsContextSufficiencyReview()).toBe(true);
    expect(settlement.interruptionState().interruptedBeforeContextSufficiencyReview()).toBe(false);
    expect(settlement.preExecutionBlockStep()).toEqual({ kind: 'absent' });
    expect(settlement.handoffReloadLoad()).toEqual({ kind: 'none' });
    expect(settlement.handoffReloadLoadedCommand()).toBeUndefined();
    expect(settlement.contextSufficiencyReview({
      userRequest: '사용자 요청',
      fallbackUserRequest: 'fallback',
      intent: 'workspace_edit',
      inspection: { status: 'warning' },
    })).toEqual({
      kind: 'required',
      review: {
        userRequest: '사용자 요청',
        agentRole: 'sub_agent',
        intent: 'workspace_edit',
        loadedContext: [{ kind: 'attachment', label: 'brief.md' }],
        inspection: { status: 'warning' },
      },
    });
    expect(settlement.contextSufficiencyReviewRequest({
      userRequest: '사용자 요청',
      fallbackUserRequest: 'fallback',
      intent: 'workspace_edit',
      inspection: { status: 'warning' },
    })).toEqual({
      userRequest: '사용자 요청',
      agentRole: 'sub_agent',
      intent: 'workspace_edit',
      loadedContext: [{ kind: 'attachment', label: 'brief.md' }],
      inspection: { status: 'warning' },
    });
  });

  it('projects reviewed context sufficiency verdicts as run traces', () => {
    const settlement = PromptRunRuntimePreparationSettlement.from({
      runId: 'sub-1',
      runKind: 'sub_agent',
      manifest: { id: 'manifest-1' },
      projection: {
        manifestId: 'manifest-1',
        runtimePreparationTraces: [],
        loadedHandoffReloadRequestIds: [],
        interruptsBeforeContextSufficiencyReview: false,
        requiresContextSufficiencyReview: true,
      },
    });

    expect(settlement.contextSufficiencyTraceStep({
      status: 'insufficient',
      missingContextCandidates: ['src/app.ts'],
      rationale: '대상 파일이 없습니다.',
      reviewed: true,
    })).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'context_sufficiency',
        status: 'failed',
      },
    });
    expect(settlement.contextSufficiencyTrace({
      status: 'insufficient',
      missingContextCandidates: ['src/app.ts'],
      rationale: '대상 파일이 없습니다.',
      reviewed: true,
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'context_sufficiency',
      status: 'failed',
    });
    expect(settlement.contextSufficiencyTraceStep({
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: 'deterministic skip',
      reviewed: false,
    })).toEqual({
      kind: 'skip',
      reason: 'not_reviewed',
    });
    expect(settlement.contextSufficiencyTrace({
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: 'deterministic skip',
      reviewed: false,
    })).toBeUndefined();
  });
});
