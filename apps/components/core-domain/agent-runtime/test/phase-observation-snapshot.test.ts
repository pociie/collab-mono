import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseObservationSnapshot,
  type AgentRuntimePhaseObservationAssessment,
} from '../read-model.js';

describe('projectAgentRuntimePhaseObservationSnapshot', () => {
  it('projects report-only phase observation assessments into reusable improvement evidence', () => {
    const assessments: readonly AgentRuntimePhaseObservationAssessment[] = [
      {
        phaseId: 'agent-runtime-preparation',
        owner: 'agent_runtime',
        observations: [
          {
            category: 'result_quality',
            signals: ['runtime_preparation_review', 'blocking_issue_count'],
          },
          {
            category: 'resume_success',
            signals: ['resume_material_present'],
          },
        ],
        overallAssessment: 'accepted_with_observations',
        improvementRouting: ['module_projection_improvement', 'loop_package_improvement_phase'],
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
        improvementRouting: ['skill_improvement_phase'],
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
    ];

    const snapshot = projectAgentRuntimePhaseObservationSnapshot({
      assessments,
    });

    expect(snapshot).toEqual({
      assessments,
      acceptedAssessmentCount: 1,
      improvementAssessmentCount: 1,
      modelChangeRequiredCount: 1,
      routedImprovementCount: 4,
      findingCount: 0,
      source: 'report_only',
    });
    expect(snapshot.assessments).not.toBe(assessments);
    expect(snapshot.assessments[0]?.observations).not.toBe(assessments[0]?.observations);
    expect(snapshot.assessments[0]?.observations[0]?.signals).not.toBe(
      assessments[0]?.observations[0]?.signals,
    );
  });

  it('keeps advisory findings separate from observation assessment results', () => {
    expect(projectAgentRuntimePhaseObservationSnapshot({
      assessments: [],
      findings: ['missing_phase_observations'],
    })).toMatchObject({
      acceptedAssessmentCount: 0,
      improvementAssessmentCount: 0,
      modelChangeRequiredCount: 0,
      routedImprovementCount: 0,
      findingCount: 1,
      source: 'report_only',
    });
  });
});
