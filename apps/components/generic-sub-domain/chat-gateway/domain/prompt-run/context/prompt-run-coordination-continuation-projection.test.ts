import { describe, expect, it } from 'vitest';
import type {
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionCoordination,
} from './prompt-run-context-evidence-inspection-types.js';
import {
  coordinationContinuations,
  finalAnswerContextNeedStep,
  mergeCoordinations,
} from './prompt-run-coordination-continuation-projection.js';

function snapshot(
  overrides: Partial<PromptRunContextEvidenceInspectionInput> = {},
): PromptRunContextEvidenceInspectionInput {
  return {
    now: '2026-06-29T00:00:00.000Z',
    activeOrchestratorRuns: [],
    recentCompletedOrchestratorRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {},
    manifestsById: {},
    activeCoordinations: [],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
    ...overrides,
  };
}

describe('coordination continuation projection', () => {
  it('deduplicates active and recent coordination projections by id', () => {
    const active: PromptRunContextEvidenceInspectionCoordination = {
      id: 'coord-1',
      orchestratorRunId: 'orch-1',
      kind: 'context_request',
      status: 'open',
      title: 'Need context',
      proposals: [],
      responses: [],
      updatedAt: 1000,
    };
    const recent: PromptRunContextEvidenceInspectionCoordination = {
      ...active,
      status: 'resolved',
      updatedAt: 2000,
    };

    expect(
      mergeCoordinations(
        snapshot({
          activeCoordinations: [active],
          recentResolvedCoordinations: [recent],
        }),
      ),
    ).toEqual([recent]);
  });

  it('marks resolved context requests as continued when continuation traces are present', () => {
    const projection = coordinationContinuations({
      snapshot: snapshot({
        activeOrchestratorRuns: [{ id: 'orch-1', status: 'running' }],
        recentResolvedCoordinations: [
          {
            id: 'coord-1',
            orchestratorRunId: 'orch-1',
            kind: 'context_request',
            status: 'resolved',
            title: 'Need context',
            recommendedAction: 'request_context',
            proposals: [],
            responses: [{ response: { direction: 'Use docs/plan.' } }],
            updatedAt: 2000,
          },
        ],
      }),
      traces: [
        {
          id: 'trace-1',
          runId: 'orch-1',
          runKind: 'orchestrator',
          ts: 2500,
          type: 'continuation_loaded',
          status: 'success',
          summary: 'loaded',
        },
      ],
    });

    expect(projection).toEqual([
      expect.objectContaining({
        id: 'coord-1',
        responseCount: 1,
        lastResponseSummary: 'Use docs/plan.',
        continuationStatus: 'continued',
      }),
    ]);
  });

  it('describes whether a final answer still asks for missing context', () => {
    expect(
      finalAnswerContextNeedStep({
        id: 'orch-1',
        status: 'completed',
        finalAnswer: '추가 컨텍스트가 필요합니다.',
      }),
    ).toEqual({
      kind: 'context_needed',
      reason: 'final_answer_requests_context',
    });
    expect(
      finalAnswerContextNeedStep({
        id: 'orch-1',
        status: 'completed',
        finalAnswer: '작업이 완료되었습니다.',
      }),
    ).toEqual({
      kind: 'context_not_needed',
      reason: 'final_answer_does_not_request_context',
    });
    expect(finalAnswerContextNeedStep(undefined)).toEqual({
      kind: 'context_not_needed',
      reason: 'missing_final_answer',
    });
  });
});
