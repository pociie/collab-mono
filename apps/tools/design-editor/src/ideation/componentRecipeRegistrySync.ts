import type { PreviewComponentRecipeCatalogEntry } from '@collab/app-design-preview';
import type { ComponentRecipeRegistryManifest } from '../mcp/toolTypes';

export const COMPONENT_RECIPE_REGISTRY_MANIFEST_PATH =
  '/design-editor/component-recipe-registry-manifest';

export async function loadVerifiedComponentRecipeRegistryManifest(input: {
  previewUrl: string;
  catalog: readonly PreviewComponentRecipeCatalogEntry[];
  fetchManifest?: typeof fetch;
}): Promise<ComponentRecipeRegistryManifest> {
  const endpoint = new URL(COMPONENT_RECIPE_REGISTRY_MANIFEST_PATH, input.previewUrl);
  const response = await (input.fetchManifest ?? fetch)(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    credentials: 'omit',
  });
  if (!response.ok) {
    throw new Error(`component recipe registry endpoint returned ${response.status}`);
  }
  const manifest = (await response.json()) as ComponentRecipeRegistryManifest;
  assertManifestMatchesPreviewCatalog(manifest, input.catalog);
  return manifest;
}

export function assertManifestMatchesPreviewCatalog(
  manifest: ComponentRecipeRegistryManifest,
  catalog: readonly PreviewComponentRecipeCatalogEntry[],
): void {
  if (
    manifest.schemaVersion !== 'design-editor/component-recipe-registry-manifest/v1' ||
    !/^sha256:[a-f0-9]{64}$/u.test(manifest.manifestHash) ||
    !Array.isArray(manifest.recipes) ||
    manifest.recipes.length === 0
  ) {
    throw new Error('component recipe registry manifest is malformed');
  }
  const catalogById = new Map(catalog.map(entry => [entry.recipeId, entry] as const));
  if (catalogById.size !== catalog.length || manifest.recipes.length !== catalog.length) {
    throw new Error('component recipe registry and preview catalog size mismatch');
  }
  for (const recipe of manifest.recipes) {
    const descriptor = catalogById.get(recipe.recipeId);
    const executable =
      descriptor && descriptor.proposalOnly === false
        ? descriptor.executionPolicy === 'state-driven-preview'
        : false;
    if (
      !descriptor ||
      recipe.recipeRevision !== descriptor.recipeRevision ||
      recipe.recipeHash !== descriptor.recipeHash ||
      recipe.placementCapability !== descriptor.requiredCapability ||
      !descriptor.dataBindingRefs.includes(recipe.dataBinding.id) ||
      (recipe.previewDisposition === 'reversible-preview') !== executable
    ) {
      throw new Error(`component recipe registry drift detected: ${recipe.recipeId}`);
    }
  }
}
