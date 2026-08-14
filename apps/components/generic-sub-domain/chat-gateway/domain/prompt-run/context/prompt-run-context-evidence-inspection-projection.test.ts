import { describe, expect, it } from 'vitest';
import type {
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionTrace,
} from './prompt-run-context-evidence-inspection-projection.js';
import { PromptRunContextEvidenceInspectionProjection } from './prompt-run-context-evidence-inspection-projection.js';

function trace(
  overrides: Partial<PromptRunContextEvidenceInspectionTrace>,
): PromptRunContextEvidenceInspectionTrace {
  return {
    id: 'trace-1',
    runId: 'orch-1',
    runKind: 'orchestrator',
    ts: 1000,
    type: 'routing_decision',
    status: 'success',
    summary: 'routing',
    ...overrides,
  };
}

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

describe('PromptRunContextEvidenceInspectionProjection', () => {
  it('projects route context requirements as prompt-run evidence decisions', () => {
    const projection = PromptRunContextEvidenceInspectionProjection.project(
      snapshot({
        tracesByRunId: {
          'orch-1': [
            trace({
              detail: {
                routeContract: {
                  id: 'route-1',
                  routeKind: 'workflow_management',
                  topology: 'single_agent',
                  contextPlan: {
                    requiredKinds: ['plan', 'workspace_directory'],
                    missingKinds: ['plan'],
                    loadedKinds: ['workspace_directory'],
                  },
                  trace: {
                    reasoning: 'plan and workspace evidence are required.',
                  },
                },
              },
            }),
          ],
        },
        manifestsById: {
          'manifest-1': {
            id: 'manifest-1',
            loadedContext: [{ kind: 'workspace_directory', label: 'Workspace', path: 'apps/web' }],
          },
        },
      }),
    );

    expect(projection.requirements.map(item => [item.kind, item.status])).toEqual([
      ['plan', 'missing'],
      ['workspace_directory', 'satisfied'],
    ]);
    expect(projection.resolutions).toEqual([
      expect.objectContaining({
        requirementId: 'requirement-plan',
        nextAction: 'ask_user_to_choose',
      }),
      expect.objectContaining({
        requirementId: 'requirement-workspace_directory',
        nextAction: 'continue',
      }),
    ]);
  });

  it('marks a resolved context coordination as failed when no continuation evidence is present', () => {
    const projection = PromptRunContextEvidenceInspectionProjection.project(
      snapshot({
        recentCompletedOrchestratorRuns: [
          {
            id: 'orch-1',
            status: 'completed',
            finalAnswer: '필수 컨텍스트가 부족합니다: plan.',
          },
        ],
        recentResolvedCoordinations: [
          {
            id: 'coord-1',
            orchestratorRunId: 'orch-1',
            kind: 'context_request',
            status: 'resolved',
            title: 'Need plan context',
            recommendedAction: 'request_context',
            proposals: [],
            responses: [{ response: { direction: 'Use docs/plan.' } }],
            updatedAt: 2000,
          },
        ],
      }),
    );

    expect(projection.coordinations).toEqual([
      expect.objectContaining({
        id: 'coord-1',
        continuationStatus: 'failed',
      }),
    ]);
    expect(projection.actions.map(action => action.id)).toContain('coordination-coord-1');
  });
});
