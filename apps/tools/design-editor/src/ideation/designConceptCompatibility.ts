import type { AiDesignVariant } from '../mcp/toolTypes';
import {
  DESIGN_CONCEPT_SET_VERSION,
  type DesignConceptGenerationState,
  type DesignConceptSetCollectionView,
  type DesignConceptSetView,
  type DesignTargetSnapshot,
} from './designIdeationModel';

export interface LegacyVariantProjectionOptions {
  generationState?: Extract<
    DesignConceptGenerationState,
    'legacy' | 'unavailable' | 'blocked' | 'failed' | 'cancelled'
  >;
}

export interface UnavailableConceptSetInput {
  id: string;
  requestId: string;
  targetSnapshot?: DesignTargetSnapshot;
  executableVariantIds?: readonly string[];
}

export function projectLegacyAiDesignVariants(
  variants: readonly AiDesignVariant[],
  options: LegacyVariantProjectionOptions = {},
): DesignConceptSetCollectionView {
  const byRequest = new Map<
    string,
    {
      targetSnapshot: DesignTargetSnapshot;
      executableVariantIds: string[];
    }
  >();

  for (const variant of variants) {
    const existing = byRequest.get(variant.requestId);
    if (existing) {
      if (!existing.executableVariantIds.includes(variant.id)) {
        existing.executableVariantIds.push(variant.id);
      }
      continue;
    }

    byRequest.set(variant.requestId, {
      targetSnapshot: {
        nodeId: variant.targetNodeId,
        selector: variant.targetSelector,
      },
      executableVariantIds: [variant.id],
    });
  }

  return {
    schemaVersion: DESIGN_CONCEPT_SET_VERSION,
    sets: [...byRequest.entries()].map(
      ([requestId, projection]): DesignConceptSetView => ({
        schemaVersion: DESIGN_CONCEPT_SET_VERSION,
        id: `legacy-v1:${requestId}`,
        requestId,
        source: 'legacy-v1',
        targetSnapshot: projection.targetSnapshot,
        brief: null,
        directions: [],
        countPlan: null,
        generationState: options.generationState ?? 'legacy',
        executableVariantIds: projection.executableVariantIds,
        imageConcepts: [],
      }),
    ),
  };
}

export function createUnavailableConceptSetView(
  input: UnavailableConceptSetInput,
): DesignConceptSetView {
  return {
    schemaVersion: DESIGN_CONCEPT_SET_VERSION,
    id: input.id,
    requestId: input.requestId,
    source: 'native',
    targetSnapshot: input.targetSnapshot,
    brief: null,
    directions: [],
    countPlan: null,
    generationState: 'unavailable',
    executableVariantIds: [...(input.executableVariantIds ?? [])],
    imageConcepts: [],
  };
}
