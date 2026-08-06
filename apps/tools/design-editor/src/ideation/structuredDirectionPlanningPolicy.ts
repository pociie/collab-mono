import type { DesignDirectionPlanningData } from '../mcp/toolTypes';
import { planDesignDirections } from './designDirectionPlanner';
import type {
  DesignConceptGenerationPlan,
  DesignDirectionPlan,
  DesignIdeationBrief,
} from './designIdeationModel';

export type StructuredDesignDirectionPlan = DesignDirectionPlanningData['directionPlanning'];

export function resolveStructuredDesignDirectionPlan(input: {
  brief: DesignIdeationBrief;
  targetCount: number;
  structuredPlan?: StructuredDesignDirectionPlan | null;
  requestFailure?: string;
}): {
  directions: DesignDirectionPlan[];
  directionPlanning: NonNullable<DesignConceptGenerationPlan['directionPlanning']>;
} {
  if (
    input.structuredPlan?.status === 'completed' &&
    directionPlanMeetsFollowUpPolicy(
      input.brief,
      input.structuredPlan.directions,
      input.targetCount,
    )
  ) {
    return {
      directions: input.structuredPlan.directions,
      directionPlanning: {
        source: 'provider',
        promptProfileVersion: input.structuredPlan.promptProfileVersion,
        promptHash: input.structuredPlan.promptHash,
        providerId: input.structuredPlan.providerId,
        modelId: input.structuredPlan.modelId,
      },
    };
  }

  return {
    directions: planDesignDirections(input.brief),
    directionPlanning: {
      source: 'deterministic-fallback',
      promptProfileVersion: 'design-editor/direction-planner/v1',
      ...(input.structuredPlan?.promptHash ? { promptHash: input.structuredPlan.promptHash } : {}),
      fallbackReason: (
        input.requestFailure ??
        (input.structuredPlan?.status === 'completed'
          ? 'provider-direction-plan-policy-rejected'
          : input.structuredPlan?.reason) ??
        'structured-direction-planner-unavailable'
      ).slice(0, 600),
    },
  };
}

export function directionPlanMeetsFollowUpPolicy(
  brief: DesignIdeationBrief,
  directions: readonly DesignDirectionPlan[],
  targetCount: number,
) {
  if (
    directions.length === 0 ||
    new Set(directions.map(direction => direction.id)).size !== directions.length ||
    directions.reduce((total, direction) => total + (direction.candidateAllocation ?? 0), 0) !==
      targetCount
  ) {
    return false;
  }
  if (brief.followUp?.mode === 'more-from-concept') {
    // This mode preserves the exact selected direction and only varies its image
    // execution. The deterministic planner owns that immutable policy projection.
    return false;
  }
  if (brief.followUp?.mode === 'more-directions') {
    const excluded = new Set(brief.followUp.excludedDirectionIds);
    return directions.every(direction => !excluded.has(direction.id));
  }
  return true;
}
