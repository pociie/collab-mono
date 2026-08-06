import type {
  DesignConceptFollowUpContext,
  DesignDirectionPlan,
} from '../ideation/designIdeationModel';
import type { DesignConceptSetTransport } from '../mcp/toolTypes';
import type { DesignConceptGalleryItem } from './designConceptGalleryModel';

export interface DesignConceptLineageProjection {
  sets: DesignConceptSetTransport[];
  requestIds: string[];
  directions: DesignDirectionPlan[];
  imageConcepts: DesignConceptSetTransport['imageConcepts'];
  executableVariantIds: string[];
}

export function projectDesignConceptLineage(
  sets: readonly DesignConceptSetTransport[],
  leafConceptSetId: string,
): DesignConceptLineageProjection {
  const byId = new Map(sets.map(set => [set.id, set] as const));
  const lineage: DesignConceptSetTransport[] = [];
  const visited = new Set<string>();
  let current = byId.get(leafConceptSetId);

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    lineage.unshift(current);
    const parentId = current.followUp?.parentConceptSetId;
    if (!parentId) break;
    const parent = byId.get(parentId);
    if (!parent || parent.planFingerprint !== current.followUp?.parentPlanFingerprint) break;
    current = parent;
  }

  const directions = new Map<string, DesignDirectionPlan>();
  const images = new Map<string, DesignConceptSetTransport['imageConcepts'][number]>();
  const executableVariantIds = new Set<string>();
  for (const set of lineage) {
    for (const direction of set.directions) directions.set(direction.id, direction);
    for (const concept of set.imageConcepts) {
      if (!images.has(concept.contentHash)) images.set(concept.contentHash, concept);
    }
    for (const variantId of set.executableVariantIds) executableVariantIds.add(variantId);
  }

  return {
    sets: lineage,
    requestIds: [...new Set(lineage.map(set => set.requestId))],
    directions: [...directions.values()],
    imageConcepts: [...images.values()],
    executableVariantIds: [...executableVariantIds],
  };
}

export function followUpContextForGallery(input: {
  mode: DesignConceptFollowUpContext['mode'];
  sets: readonly DesignConceptSetTransport[];
  artifactRevision: number;
  leafConceptSetId: string;
  item?: DesignConceptGalleryItem;
}): DesignConceptFollowUpContext {
  const lineage = projectDesignConceptLineage(input.sets, input.leafConceptSetId);
  const leaf = lineage.sets[lineage.sets.length - 1];
  if (!leaf) throw new Error(`concept lineage leaf not found: ${input.leafConceptSetId}`);

  const selectedDirection = input.item?.directionId
    ? lineage.directions.find(direction => direction.id === input.item?.directionId)
    : undefined;
  if (input.item && (!input.item.directionId || !selectedDirection)) {
    throw new Error(`gallery item has no pinned lineage direction: ${input.item.id}`);
  }
  const providerOrigin =
    input.item?.kind === 'reference' && input.item.concept.origin.kind === 'provider'
      ? input.item.concept.origin
      : undefined;
  if (input.item?.kind === 'reference' && !providerOrigin) {
    throw new Error(`gallery reference is not provider-origin: ${input.item.id}`);
  }
  const selectedConcept = input.item
    ? input.item.kind === 'reference'
      ? {
          kind: 'image-concept' as const,
          id: input.item.id,
          title: input.item.title,
          summary: input.item.summary,
          directionId: input.item.directionId!,
          imageReference: {
            artifactRef: input.item.concept.artifactRef,
            contentHash: input.item.concept.contentHash,
            promptProfileVersion: providerOrigin!.promptProfileVersion,
            promptHash: input.item.concept.generationPrompt?.promptHash,
          },
        }
      : {
          kind: input.item.kind,
          id: input.item.id,
          title: input.item.title,
          summary: input.item.summary,
          directionId: input.item.directionId!,
        }
    : undefined;

  return {
    mode: input.mode,
    parentConceptSetId: leaf.id,
    parentPlanFingerprint: leaf.planFingerprint,
    parentArtifactRevision: input.artifactRevision,
    selectedConcept,
    selectedDirection,
    excludedDirectionIds: lineage.directions.map(direction => direction.id),
  };
}
