import { describe, expect, it } from 'vitest';
import type { DesignConceptSetTransport } from '../mcp/toolTypes';
import { followUpContextForGallery, projectDesignConceptLineage } from './designConceptLineage';
import { buildDesignConceptGalleryView } from './designConceptGalleryModel';

describe('design concept lineage', () => {
  it('projects immutable parent and follow-up sets as one deduplicated gallery lineage', () => {
    const parent = conceptSet('set-a', 'request-a', 'plan-a', undefined, 'direction-a', 'hash-a');
    const child = conceptSet(
      'set-b',
      'request-b',
      'plan-b',
      {
        mode: 'more-directions',
        parentConceptSetId: parent.id,
        parentPlanFingerprint: parent.planFingerprint,
        parentArtifactRevision: 1,
        excludedDirectionIds: ['direction-a'],
      },
      'direction-b',
      'hash-b',
    );
    child.imageConcepts.push({ ...parent.imageConcepts[0]!, id: 'duplicate-image' });

    const projected = projectDesignConceptLineage([parent, child], child.id);

    expect(projected.sets.map(set => set.id)).toEqual(['set-a', 'set-b']);
    expect(projected.requestIds).toEqual(['request-a', 'request-b']);
    expect(projected.directions.map(direction => direction.id)).toEqual([
      'direction-a',
      'direction-b',
    ]);
    expect(projected.imageConcepts.map(concept => concept.contentHash)).toEqual([
      `sha256:${'a'.repeat(64)}`,
      `sha256:${'b'.repeat(64)}`,
    ]);
  });

  it('pins a selected provider image and its generation prompt into follow-up causality', () => {
    const parent = conceptSet('set-a', 'request-a', 'plan-a', undefined, 'direction-a', 'hash-a');
    const item = buildDesignConceptGalleryView({
      executableVariants: [],
      imageConcepts: parent.imageConcepts,
      directions: parent.directions,
      generationState: 'completed',
      filter: 'all',
    }).productionItems[0]!;

    const followUp = followUpContextForGallery({
      mode: 'more-from-concept',
      sets: [parent],
      artifactRevision: 3,
      leafConceptSetId: parent.id,
      item,
    });

    expect(followUp).toMatchObject({
      parentConceptSetId: 'set-a',
      parentPlanFingerprint: 'plan-a',
      parentArtifactRevision: 3,
      selectedConcept: {
        kind: 'image-concept',
        id: 'image-set-a',
        imageReference: {
          artifactRef: 'image-concepts/set-a.png',
          contentHash: `sha256:${'a'.repeat(64)}`,
          promptProfileVersion: 'design-editor/image-concept-prompt/v1',
          promptHash: `sha256:${'c'.repeat(64)}`,
        },
      },
      selectedDirection: { id: 'direction-a' },
      excludedDirectionIds: ['direction-a'],
    });
  });
});

function conceptSet(
  id: string,
  requestId: string,
  planFingerprint: string,
  followUp: DesignConceptSetTransport['followUp'],
  directionId: string,
  hashSeed: string,
): DesignConceptSetTransport {
  const hashCharacter = hashSeed.endsWith('a') ? 'a' : 'b';
  return {
    id,
    requestId,
    idempotencyKey: `key-${id}`,
    planFingerprint,
    followUp,
    targetSnapshot: {
      nodeId: 'runtime-static-correlation',
      selector: "[data-component='runtime-static-correlation']",
      propertyIds: [],
    },
    brief: null,
    directions: [
      {
        id: directionId,
        family: 'core',
        axes: ['visual-metaphor-chart-grammar'],
        hypothesis: `${directionId} hypothesis`,
        promptIntent: `${directionId} intent`,
        feasibility: 'reference-only',
      },
    ],
    countPlan: null,
    generationState: 'completed',
    executableVariantIds: [`variant-${id}`],
    imageConcepts: [
      {
        kind: 'image-concept',
        id: `image-${id}`,
        directionId,
        title: `${id} image`,
        rationale: `${id} rationale`,
        altDescription: `${id} image`,
        artifactRef: `image-concepts/${id}.png`,
        mimeType: 'image/png',
        width: 1280,
        height: 800,
        aspectRatio: '16:10',
        contentHash: `sha256:${hashCharacter.repeat(64)}`,
        generationPrompt: {
          profileVersion: 'design-editor/image-concept-prompt/v1',
          promptHash: `sha256:${'c'.repeat(64)}`,
        },
        origin: {
          kind: 'provider',
          providerId: 'provider',
          modelId: 'model',
          promptProfileVersion: 'design-editor/image-concept-prompt/v1',
        },
        executable: false,
        sourceApplyAllowed: false,
      },
    ],
    createdAt: '2026-07-27T00:00:00.000Z',
    updatedAt: '2026-07-27T00:00:00.000Z',
  };
}
