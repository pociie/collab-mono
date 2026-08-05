import { describe, expect, it } from 'vitest';
import type { ComponentRecipeVariant } from '../mcp/toolTypes';
import { componentRecipePreviewCandidate } from './componentRecipePreviewCandidate';

describe('component recipe preview candidate', () => {
  it('compiles a registry-backed reversible variant into the executable host contract', async () => {
    const result = await componentRecipePreviewCandidate(
      variant(),
      async () => `sha256:${'d'.repeat(64)}`,
    );

    expect(result).toMatchObject({
      executable: true,
      candidate: {
        candidateId: 'recipe-bubble',
        recipeId: 'observer/bubble/v2',
        recipeRevision: 2,
        executionPolicy: 'state-driven-preview',
        sourceApplyAllowed: false,
      },
    });
    if (!result.executable) throw new Error('candidate should be executable');
    expect(result.candidate.candidateCanonicalKey).toContain(
      'collab-design-preview/executable-component-recipe-candidate/v1',
    );
    expect(result.candidate.candidateHash).toMatch(/^sha256:[a-f0-9]{64}$/u);
  });

  it('keeps proposal-only and discarded variants non-executable', async () => {
    await expect(
      componentRecipePreviewCandidate({
        ...variant(),
        previewDisposition: 'proposal-only',
      }),
    ).resolves.toEqual({ executable: false, reason: 'proposal-only-variant' });
    await expect(
      componentRecipePreviewCandidate({ ...variant(), status: 'discarded' }),
    ).resolves.toEqual({ executable: false, reason: 'variant-discarded' });
  });
});

function variant(): ComponentRecipeVariant {
  return {
    schemaVersion: 'design-editor/component-recipe-variant/v1',
    kind: 'component-recipe',
    id: 'recipe-bubble',
    requestId: 'request-graph',
    directionId: 'direction-core',
    title: 'Bubble magnitude',
    summary: 'Magnitude를 bubble 크기로 비교합니다.',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    recipeRef: {
      registryId: 'observer/runtime-correlation',
      registryVersion: '2',
      manifestHash: `sha256:${'a'.repeat(64)}`,
      recipeId: 'observer/bubble/v2',
      recipeRevision: 2,
      recipeHash: `sha256:${'b'.repeat(64)}`,
      rendererId: 'observer/runtime-correlation-renderer/v2',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBinding: {
        id: 'agent-runtime-observer/runtime-correlation-read-model/v1',
        schemaVersion: 'agent-runtime-observer/runtime-correlation-read-model/v1',
        schemaHash: `sha256:${'c'.repeat(64)}`,
      },
      compiledProps: { magnitude: 'architectureDebtSignal' },
      executableLeafIds: ['approved-renderer'],
      proposalOnlyLeafIds: [],
    },
    previewDisposition: 'reversible-preview',
    status: 'generated',
    provenance: { kind: 'direct' },
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-07-27T00:00:00.000Z',
  };
}
