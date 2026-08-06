import { describe, expect, it, vi } from 'vitest';
import type { PreviewExecutableComponentRecipeDescriptor } from '@collab/app-design-preview';
import type { ComponentRecipeRegistryManifest } from '../mcp/toolTypes';
import {
  assertManifestMatchesPreviewCatalog,
  loadVerifiedComponentRecipeRegistryManifest,
} from './componentRecipeRegistrySync';

const descriptor: PreviewExecutableComponentRecipeDescriptor = {
  kind: 'component-recipe',
  recipeId: 'observer/bubble/v1',
  recipeRevision: 2,
  recipeHash: `sha256:${'a'.repeat(64)}`,
  requiredCapability: 'component-recipe:runtime-static-correlation',
  allowedTargetKinds: ['component'],
  allowedModes: ['replace'],
  dataBindingRefs: ['observer/correlation-read-model/v1'],
  proposalOnly: false,
  executionPolicy: 'state-driven-preview',
};

describe('component recipe registry synchronization', () => {
  it('loads only a manifest pinned to the live preview catalog', async () => {
    const manifest = registryManifest();
    const fetchManifest = vi.fn(async () => new Response(JSON.stringify(manifest)));

    await expect(
      loadVerifiedComponentRecipeRegistryManifest({
        previewUrl: 'http://127.0.0.1:5190/?designPreviewHost=1',
        catalog: [descriptor],
        fetchManifest,
      }),
    ).resolves.toEqual(manifest);
    expect(fetchManifest).toHaveBeenCalledWith(
      new URL('http://127.0.0.1:5190/design-editor/component-recipe-registry-manifest'),
      expect.objectContaining({ method: 'GET', credentials: 'omit' }),
    );
  });

  it('rejects recipe, revision, hash, capability, binding, and disposition drift', () => {
    for (const recipe of [
      { ...registryManifest().recipes[0], recipeRevision: 3 },
      {
        ...registryManifest().recipes[0],
        recipeHash: `sha256:${'b'.repeat(64)}` as `sha256:${string}`,
      },
      { ...registryManifest().recipes[0], placementCapability: 'component-recipe:other' },
      {
        ...registryManifest().recipes[0],
        dataBinding: {
          ...registryManifest().recipes[0].dataBinding,
          id: 'observer/other-binding/v1',
        },
      },
      { ...registryManifest().recipes[0], previewDisposition: 'proposal-only' as const },
    ]) {
      expect(() =>
        assertManifestMatchesPreviewCatalog({ ...registryManifest(), recipes: [recipe] }, [
          descriptor,
        ]),
      ).toThrow(/drift/u);
    }
  });
});

function registryManifest(): ComponentRecipeRegistryManifest {
  return {
    schemaVersion: 'design-editor/component-recipe-registry-manifest/v1',
    registryId: 'observer/runtime-correlation',
    registryVersion: '2',
    manifestHash: `sha256:${'c'.repeat(64)}`,
    recipes: [
      {
        recipeId: descriptor.recipeId,
        title: 'Bubble magnitude',
        description: 'Bubble size maps magnitude.',
        recipeRevision: descriptor.recipeRevision,
        recipeHash: descriptor.recipeHash,
        rendererId: 'observer/correlation-renderer/v2',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: descriptor.requiredCapability,
        previewDisposition: 'reversible-preview',
        dataBinding: {
          id: descriptor.dataBindingRefs[0],
          schemaVersion: descriptor.dataBindingRefs[0],
          schemaHash: `sha256:${'d'.repeat(64)}`,
        },
        props: [],
        executableLeafIds: ['approved-renderer'],
        proposalOnlyLeafIds: [],
      },
    ],
  };
}
