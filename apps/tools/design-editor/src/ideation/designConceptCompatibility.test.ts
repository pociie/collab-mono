import { describe, expect, it } from 'vitest';
import type { AiDesignVariant } from '../mcp/toolTypes';
import {
  createUnavailableConceptSetView,
  projectLegacyAiDesignVariants,
} from './designConceptCompatibility';
import type { DesignImageConcept } from './designIdeationModel';

function legacyVariant(
  id: string,
  requestId: string,
  targetNodeId = 'module-priority-table',
): AiDesignVariant {
  return {
    id,
    requestId,
    title: `Variant ${id}`,
    summary: 'Legacy executable variant',
    targetNodeId,
    targetSelector: `[data-component='${targetNodeId}']`,
    operations: [
      {
        kind: 'css-variable',
        name: '--module-table-row-height',
        value: '27px',
      },
    ],
    status: 'generated',
    source: 'local-design-rules',
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-07-27T00:00:00.000Z',
  };
}

describe('legacy design concept compatibility', () => {
  it('projects v1 variants by request without mutating or inventing metadata', () => {
    const variants = [
      legacyVariant('variant-a', 'request-one'),
      legacyVariant('variant-b', 'request-one'),
      legacyVariant('variant-c', 'request-two', 'runtime-static-correlation'),
    ];
    const before = JSON.stringify(variants);

    const projection = projectLegacyAiDesignVariants(variants);

    expect(JSON.stringify(variants)).toBe(before);
    expect(projection.sets).toHaveLength(2);
    expect(projection.sets[0]).toMatchObject({
      id: 'legacy-v1:request-one',
      requestId: 'request-one',
      source: 'legacy-v1',
      brief: null,
      directions: [],
      countPlan: null,
      generationState: 'legacy',
      executableVariantIds: ['variant-a', 'variant-b'],
      imageConcepts: [],
    });
    expect(projection.sets[1]?.executableVariantIds).toEqual(['variant-c']);
  });

  it('keeps an explicit fixture image concept structurally non-executable', () => {
    const fixture = {
      kind: 'image-concept',
      id: 'fixture-concept-one',
      directionId: 'direction-core-layout-composition',
      title: 'Fixture only',
      rationale: 'Exercises gallery layout without claiming provider generation.',
      altDescription: 'A static gallery layout fixture.',
      artifactRef: 'fixtures/design-concepts/layout-one.webp',
      mimeType: 'image/webp',
      width: 1280,
      height: 800,
      aspectRatio: '16:10',
      contentHash: 'fixture-layout-one',
      origin: {
        kind: 'test-fixture',
        fixtureId: 'layout-one',
      },
      executable: false,
      sourceApplyAllowed: false,
    } satisfies DesignImageConcept;

    expect(fixture.origin.kind).toBe('test-fixture');
    expect(fixture.executable).toBe(false);
    expect(fixture.sourceApplyAllowed).toBe(false);
    expect('operations' in fixture).toBe(false);
  });

  it('does not fabricate image concepts when the provider is unavailable', () => {
    const unavailable = createUnavailableConceptSetView({
      id: 'concept-set-unavailable',
      requestId: 'request-unavailable',
      executableVariantIds: ['legacy-variant-still-visible'],
    });

    expect(unavailable.generationState).toBe('unavailable');
    expect(unavailable.executableVariantIds).toEqual(['legacy-variant-still-visible']);
    expect(unavailable.imageConcepts).toEqual([]);
    expect(projectLegacyAiDesignVariants([], { generationState: 'unavailable' }).sets).toEqual([]);
  });
});
