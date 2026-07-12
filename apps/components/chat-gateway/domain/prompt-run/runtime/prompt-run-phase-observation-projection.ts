import type {
  AgentRuntimePhaseImprovementRoute,
  AgentRuntimePhaseObservationSnapshot,
  AgentRuntimePhaseOverallAssessment,
} from './prompt-run-runtime-snapshots.js';

export type PromptRunPhaseObservationProjectionStatus =
  | 'accepted'
  | 'needs_improvement'
  | 'model_change_required'
  | 'observed';

export interface PromptRunPhaseObservationProjectionSnapshot {
  readonly runId: string;
  readonly assessmentCount: number;
  readonly acceptedAssessmentCount: number;
  readonly improvementAssessmentCount: number;
  readonly modelChangeRequiredCount: number;
  readonly routedImprovementCount: number;
  readonly findingCount: number;
  readonly status: PromptRunPhaseObservationProjectionStatus;
  readonly improvementRoutes: readonly AgentRuntimePhaseImprovementRoute[];
  readonly overallAssessments: readonly AgentRuntimePhaseOverallAssessment[];
  readonly source: AgentRuntimePhaseObservationSnapshot['source'];
}

export class PromptRunPhaseObservationProjection {
  static from(input: {
    readonly runId: string;
    readonly observation: AgentRuntimePhaseObservationSnapshot;
  }): PromptRunPhaseObservationProjectionSnapshot {
    const { observation } = input;
    return {
      runId: input.runId,
      assessmentCount: observation.assessments.length,
      acceptedAssessmentCount: observation.acceptedAssessmentCount,
      improvementAssessmentCount: observation.improvementAssessmentCount,
      modelChangeRequiredCount: observation.modelChangeRequiredCount,
      routedImprovementCount: observation.routedImprovementCount,
      findingCount: observation.findingCount,
      status: projectStatus(observation),
      improvementRoutes: unique(
        observation.assessments.flatMap((assessment) => assessment.improvementRouting),
      ),
      overallAssessments: unique(
        observation.assessments.map((assessment) => assessment.overallAssessment),
      ),
      source: observation.source,
    };
  }
}

function projectStatus(
  observation: AgentRuntimePhaseObservationSnapshot,
): PromptRunPhaseObservationProjectionStatus {
  if (observation.modelChangeRequiredCount > 0) return 'model_change_required';
  if (observation.improvementAssessmentCount > 0 || observation.findingCount > 0) {
    return 'needs_improvement';
  }
  if (
    observation.assessments.length > 0
    && observation.acceptedAssessmentCount === observation.assessments.length
  ) {
    return 'accepted';
  }
  return 'observed';
}

function unique<T>(items: readonly T[]): readonly T[] {
  return [...new Set(items)];
}
