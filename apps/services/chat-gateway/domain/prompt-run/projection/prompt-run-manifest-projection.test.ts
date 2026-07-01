import { describe, expect, it } from 'vitest';
import { PromptRunManifestProjection } from './prompt-run-manifest-projection.js';

describe('PromptRunManifestProjection', () => {
  it('projects runtime preparation trace items into prompt-run trace intents', () => {
    const traces = PromptRunManifestProjection.runtimePreparationTraces({
      runId: 'sub-1',
      runKind: 'sub_agent',
      items: [{
        kind: 'context_assembly',
        status: 'success',
        summary: 'context ready',
        detail: { count: 2 },
      }],
    });

    expect(traces).toEqual([{
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'context_assembly',
      status: 'success',
      summary: 'context ready',
      detail: { count: 2 },
    }]);
  });

  it('projects a guardrail block as a running trace when approval is required', () => {
    expect(PromptRunManifestProjection.guardrailTrace({
      runId: 'sub-1',
      runKind: 'sub_agent',
      summary: 'approval required',
      detail: { reason: 'low confidence' },
      approvalRequired: true,
    })).toMatchObject({
      type: 'guardrail',
      status: 'running',
    });
  });

  it('projects reviewed context sufficiency verdicts into trace intents', () => {
    expect(PromptRunManifestProjection.contextSufficiencyTraceStep({
      runId: 'sub-1',
      runKind: 'sub_agent',
      verdict: {
        status: 'insufficient',
        missingContextCandidates: ['src/app.ts', 'README.md'],
        rationale: '대상 파일이 부족합니다.',
        reviewed: true,
      },
    })).toMatchObject({
      kind: 'emit',
      trace: {
        type: 'context_sufficiency',
        status: 'failed',
        summary: '컨텍스트 부족 후보 2개: 대상 파일이 부족합니다.',
      },
    });
  });

  it('skips context sufficiency trace when the reviewer was not called', () => {
    expect(PromptRunManifestProjection.contextSufficiencyTraceStep({
      runId: 'sub-1',
      runKind: 'sub_agent',
      verdict: {
        status: 'sufficient',
        missingContextCandidates: [],
        rationale: 'deterministic gate skipped',
        reviewed: false,
      },
    })).toEqual({
      kind: 'skip',
      reason: 'not_reviewed',
    });
  });
});
