import { describe, expect, it } from 'vitest';
import { canonicalFingerprint } from '../components/analysis/runtime-correlation/canonicalFingerprint';
import { runtimeCorrelationRecipeDefinitions } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeRegistry';
import {
  RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH,
  RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_PROJECTION,
  RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST,
  createRuntimeCorrelationRecipeRegistryManifest,
} from './runtimeCorrelationRecipeRegistryManifest';

describe('runtime correlation Design Editor registry manifest projection', () => {
  it('projects exactly the five executable recipes as a read-only manifest DTO', () => {
    const manifest = RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST;
    const definitions = runtimeCorrelationRecipeDefinitions();

    expect(manifest).toMatchObject({
      schemaVersion: 'design-editor/component-recipe-registry-manifest/v1',
      registryId: 'agent-runtime-observer/runtime-correlation-recipes',
      registryVersion: '2',
      manifestHash: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
    });
    expect(manifest.recipes.map(recipe => recipe.recipeId)).toEqual(
      definitions.map(definition => definition.recipeId),
    );
    for (const recipe of manifest.recipes) {
      const definition = definitions.find(candidate => candidate.recipeId === recipe.recipeId)!;
      expect(recipe).toMatchObject({
        recipeRevision: definition.recipeRevision,
        recipeHash: definition.definitionHash,
        rendererId: 'agent-runtime-observer/runtime-correlation-recipe-renderer/v1',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'reversible-preview',
        dataBinding: {
          id: 'agent-runtime-observer/runtime-correlation-read-model/v1',
          schemaVersion: 'agent-runtime-observer/runtime-correlation-read-model/v1',
          schemaHash: RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH,
        },
        proposalOnlyLeafIds: [],
      });
      expect(recipe.executableLeafIds).toEqual([`${definition.recipeId}#approved-renderer`]);
      expect(recipe.props.map(prop => prop.id)).toEqual(
        Object.keys(definition.propSchema.properties).sort(),
      );
      for (const prop of recipe.props) {
        const definitionProp = definition.propSchema.properties[prop.id]!;
        expect(prop.schema).toEqual({
          kind: 'enum',
          values: definitionProp.values,
        });
        expect(prop.schema.values).toContain(definitionProp.defaultValue);
      }
      for (const forbidden of [
        'graph',
        'nodes',
        'code',
        'html',
        'sourceApply',
        'sourceOperations',
      ]) {
        expect(recipe).not.toHaveProperty(forbidden);
      }
    }
    expect(Object.isFrozen(manifest)).toBe(true);
    expect(Object.isFrozen(manifest.recipes)).toBe(true);
  });

  it('uses exact canonical SHA-256 hashes for both schema and unsigned manifest', () => {
    expect(RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH).toBe(
      'sha256:5a5fc08872e4ba28cc1aeee5229bad46f1ba71a701a2df83b9f8b32c3127e4c4',
    );
    expect(RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_HASH).toBe(
      canonicalFingerprint(RUNTIME_CORRELATION_DATA_BINDING_SCHEMA_PROJECTION),
    );
    const { manifestHash, ...unsigned } = RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST;
    expect(manifestHash).toBe(
      'sha256:83b72349dc59511b8cb22c350000130ea065f6654e856f5b23bac8325028d7d8',
    );
    expect(manifestHash).toBe(canonicalFingerprint(unsigned));
    expect(createRuntimeCorrelationRecipeRegistryManifest()).toEqual(
      RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST,
    );
  });
});
