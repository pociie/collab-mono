import { describe, expect, it } from 'vitest';
import {
  PromptRunPhaseObservationProjection,
} from './prompt-run-phase-observation-projection.js';
import type {
  AgentRuntimePhaseObservationSnapshot,
} from '@collab/feature-agent-runtime/read-model';

function observation(
  input?: Partial<AgentRuntimePhaseObservationSnapshot>,
): AgentRuntimePhaseObservationSnapshot {
  return {
    assessments: [
      {
        phaseId: 'agent-runtime-preparation',
        owner: 'agent_runtime',
        observations: [
          {
            category: 'result_quality',
            signals: ['runtime_preparation_review'],
          },
        ],
        overallAssessment: 'accepted_with_observations',
        improvementRouting: ['module_projection_improvement'],
      },
      {
        phaseId: 'skill-binding-improvement',
        owner: 'agent_runtime',
        observations: [
          {
            category: 'skill_usefulness',
            signals: ['skill_evidence_count'],
          },
        ],
        overallAssessment: 'needs_improvement',
        improvementRouting: ['skill_improvement_phase', 'module_projection_improvement'],
      },
      {
        phaseId: 'phase-lifecycle-model-change-review',
        owner: 'framework',
        observations: [
          {
            category: 'governance_violation',
            signals: ['persisted_lifecycle_required'],
          },
        ],
        overallAssessment: 'model_change_required',
        improvementRouting: ['model_change_proposal'],
      },
    ],
    acceptedAssessmentCount: 1,
    improvementAssessmentCount: 1,
    modelChangeRequiredCount: 1,
    routedImprovementCount: 4,
    findingCount: 0,
    source: 'report_only',
    ...input,
  };
}

describe('PromptRunPhaseObservationProjection', () => {
  it('projects runtime-owned observation evidence into a gateway-owned diagnostic view', () => {
    expect(PromptRunPhaseObservationProjection.from({
      runId: 'run-1',
      observation: observation(),
    })).toEqual({
      runId: 'run-1',
      assessmentCount: 3,
      acceptedAssessmentCount: 1,
      improvementAssessmentCount: 1,
      modelChangeRequiredCount: 1,
      routedImprovementCount: 4,
      findingCount: 0,
      status: 'model_change_required',
      improvementRoutes: [
        'module_projection_improvement',
        'skill_improvement_phase',
        'model_change_proposal',
      ],
      overallAssessments: [
        'accepted_with_observations',
        'needs_improvement',
        'model_change_required',
      ],
      source: 'report_only',
    });
  });

  it('marks fully accepted evidence as accepted without changing runtime assessment semantics', () => {
    expect(PromptRunPhaseObservationProjection.from({
      runId: 'run-1',
      observation: observation({
        assessments: [
          {
            phaseId: 'agent-runtime-preparation',
            owner: 'agent_runtime',
            observations: [],
            overallAssessment: 'accepted',
            improvementRouting: [],
          },
        ],
        acceptedAssessmentCount: 1,
        improvementAssessmentCount: 0,
        modelChangeRequiredCount: 0,
        routedImprovementCount: 0,
        findingCount: 0,
      }),
    })).toMatchObject({
      assessmentCount: 1,
      status: 'accepted',
      overallAssessments: ['accepted'],
    });
  });

  it('keeps advisory findings visible without turning them into gateway execution policy', () => {
    expect(PromptRunPhaseObservationProjection.from({
      runId: 'run-1',
      observation: observation({
        assessments: [],
        acceptedAssessmentCount: 0,
        improvementAssessmentCount: 0,
        modelChangeRequiredCount: 0,
        routedImprovementCount: 0,
        findingCount: 1,
      }),
    })).toMatchObject({
      assessmentCount: 0,
      findingCount: 1,
      status: 'needs_improvement',
      source: 'report_only',
    });
  });
});
