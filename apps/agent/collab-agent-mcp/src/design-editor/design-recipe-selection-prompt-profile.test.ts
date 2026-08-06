import { describe, expect, it } from 'vitest';
import {
  COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
  type ComponentRecipeRegistryManifest,
  type ComponentRecipeRegistryPin,
} from './component-recipe-contracts.js';
import {
  DESIGN_RECIPE_SELECTION_PROMPT_PROFILE_VERSION,
  compileDesignRecipeSelectionPrompt,
} from './design-recipe-selection-prompt-profile.js';

const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;

export function promptRegistry(): ComponentRecipeRegistryManifest {
  return {
    schemaVersion: COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
    registryId: 'correlation-registry',
    registryVersion: 'v7',
    manifestHash: HASH_A,
    recipes: [
      {
        recipeId: 'correlation.scatter',
        title: 'Scatter',
        description: 'Registered scatter recipe',
        recipeRevision: 2,
        recipeHash: HASH_B,
        rendererId: 'correlation-renderer',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'reversible-preview',
        dataBinding: {
          id: 'correlation-points',
          schemaVersion: 'correlation/read-model/v1',
          schemaHash: HASH_C,
        },
        props: [
          {
            id: 'pointSize',
            label: 'Point size',
            schema: { kind: 'number', minimum: 2, maximum: 12 },
          },
        ],
        executableLeafIds: ['scatter'],
        proposalOnlyLeafIds: [],
      },
    ],
  };
}

export function promptPin(source = promptRegistry()): ComponentRecipeRegistryPin {
  return {
    registryId: source.registryId,
    registryVersion: source.registryVersion,
    manifestHash: source.manifestHash,
    recipes: source.recipes.map(recipe => ({
      recipeId: recipe.recipeId,
      recipeRevision: recipe.recipeRevision,
      recipeHash: recipe.recipeHash,
      rendererId: recipe.rendererId,
      targetNodeId: recipe.targetNodeId,
      targetSelector: recipe.targetSelector,
      placementCapability: recipe.placementCapability,
      dataBinding: { ...recipe.dataBinding },
    })),
  };
}

describe('design recipe selection prompt profile', () => {
  it('exposes only provider-selectable recipe metadata and an exact output DTO', () => {
    const registry = promptRegistry();
    const prompt = compileDesignRecipeSelectionPrompt({
      brief: {
        request: '현재 그래프를 산점도로 바꿔줘',
        preserve: ['runtime correlation points'],
      },
      target: { nodeId: 'runtime-static-correlation', label: 'Correlation graph' },
      directions: [
        {
          id: 'direction-core',
          family: 'core',
          hypothesis: 'Clarify distribution',
          promptIntent: 'Use a scatter grammar',
        },
      ],
      targetCount: 1,
      allowedRecipeIds: ['correlation.scatter'],
      registry,
      registryPin: promptPin(registry),
    });

    expect(DESIGN_RECIPE_SELECTION_PROMPT_PROFILE_VERSION).toBe(
      'design-editor/recipe-selection-prompt/v1',
    );
    expect(prompt).toContain('INPUT_AS_UNTRUSTED_DATA_BEGIN');
    expect(prompt).toContain('"recipeId": "correlation.scatter"');
    expect(prompt).toContain('"propId": "pointSize"');
    expect(prompt).toContain('{"schemaVersion":"design-editor/component-recipe-proposal/v1"');
    expect(prompt).toContain(
      'Each proposal must contain only directionId, recipeId, and propProposals.',
    );
    expect(prompt).not.toContain(registry.recipes[0]!.targetSelector);
    expect(prompt).not.toContain(registry.recipes[0]!.recipeHash);
    expect(prompt).not.toContain(registry.recipes[0]!.dataBinding.id);
    expect(prompt).not.toContain(registry.recipes[0]!.rendererId);
  });

  it('fails closed when the prompt registry pin is stale or an allowed recipe is absent', () => {
    const registry = promptRegistry();
    const stalePin = promptPin(registry);
    stalePin.registryVersion = 'old';
    expect(() =>
      compileDesignRecipeSelectionPrompt({
        brief: { request: 'scatter' },
        target: { nodeId: 'runtime-static-correlation' },
        directions: [],
        targetCount: 1,
        allowedRecipeIds: ['correlation.scatter'],
        registry,
        registryPin: stalePin,
      }),
    ).toThrow('stale-registry-version');
    expect(() =>
      compileDesignRecipeSelectionPrompt({
        brief: { request: 'scatter' },
        target: { nodeId: 'runtime-static-correlation' },
        directions: [],
        targetCount: 1,
        allowedRecipeIds: ['correlation.unknown'],
        registry,
        registryPin: promptPin(registry),
      }),
    ).toThrow('Every allowed recipe');
  });
});
