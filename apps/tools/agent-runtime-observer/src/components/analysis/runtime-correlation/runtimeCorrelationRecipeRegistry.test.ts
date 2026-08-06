import { describe, expect, it } from 'vitest';
import { canonicalFingerprint } from './canonicalFingerprint';
import {
  normalizeRuntimeCorrelationRecipeProps,
  RUNTIME_CORRELATION_RECIPE_IDS,
  RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST,
  runtimeCorrelationRecipeById,
  runtimeCorrelationRecipeDefinitions,
  validateRuntimeCorrelationRecipeRegistry,
  type RuntimeCorrelationRecipeDefinition,
} from './runtimeCorrelationRecipeRegistry';

describe('runtime correlation recipe registry', () => {
  it('contains only the five approved state-driven recipes without generation policy', () => {
    const definitions = runtimeCorrelationRecipeDefinitions();
    expect(definitions.map(definition => definition.recipeId)).toEqual(
      Object.values(RUNTIME_CORRELATION_RECIPE_IDS),
    );
    for (const definition of definitions) {
      expect(definition).toMatchObject({
        recipeRevision: 2,
        targetNodeId: 'runtime-static-correlation',
        requiredCapability: 'component-recipe:runtime-static-correlation',
        dataBindingRef: 'agent-runtime-observer/runtime-correlation-read-model/v1',
        allowedTargetKinds: ['component'],
        allowedModes: ['replace'],
        executionPolicy: 'state-driven-preview',
        sourceApplyAllowed: false,
      });
      expect(definition.propSchema.additionalProperties).toBe(false);
      expect(definition.definitionHash).toMatch(/^sha256:[0-9a-f]{64}$/);
      expect(definition.graph.rollbackOrder).toEqual(
        [...definition.graph.dependencyOrder].reverse(),
      );
      expect(
        definition.graph.nodes
          .filter(node => node.kind === 'approved-react-renderer')
          .every(node => !node.proposalOnly),
      ).toBe(true);
      expect(definition).not.toHaveProperty('defaultRecipe');
      expect(definition).not.toHaveProperty('generationWeight');
      expect(Object.isFrozen(definition)).toBe(true);
    }
    expect(validateRuntimeCorrelationRecipeRegistry(definitions)).toEqual({
      valid: true,
      errors: [],
    });
    expect(RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST.manifestHash).toMatch(
      /^sha256:[0-9a-f]{64}$/,
    );
  });

  it('derives definition hashes from canonical unsigned definitions', () => {
    for (const definition of runtimeCorrelationRecipeDefinitions()) {
      const { definitionHash, ...unsigned } = definition;
      expect(definitionHash).toBe(canonicalFingerprint(unsigned));
    }
  });

  it('normalizes defaults and rejects unknown or invalid props', () => {
    const heatmap = runtimeCorrelationRecipeById(RUNTIME_CORRELATION_RECIPE_IDS.heatmap)!;
    expect(normalizeRuntimeCorrelationRecipeProps(heatmap, {})).toEqual({
      status: 'normalized',
      props: { binCount: 4, cellSummary: 'count' },
    });
    expect(
      normalizeRuntimeCorrelationRecipeProps(heatmap, {
        binCount: 5,
        cellSummary: 'max-risk',
      }),
    ).toEqual({
      status: 'normalized',
      props: { binCount: 5, cellSummary: 'max-risk' },
    });
    expect(normalizeRuntimeCorrelationRecipeProps(heatmap, { selector: 'body' })).toEqual({
      status: 'blocked',
      reason: 'unknown-recipe-prop:selector',
    });
    expect(normalizeRuntimeCorrelationRecipeProps(heatmap, { binCount: 99 })).toEqual({
      status: 'blocked',
      reason: 'invalid-recipe-prop:binCount',
    });
  });

  it('detects cycles, dependency-order drift, and rollback-order drift', () => {
    const cyclic = cloneRegistry();
    const cyclicDefinition = cyclic[0]!;
    const firstNode = cyclicDefinition.graph.nodes[0]!;
    const secondNode = cyclicDefinition.graph.nodes[1]!;
    firstNode.dependsOn = [secondNode.id];
    expect(validateRuntimeCorrelationRecipeRegistry(cyclic).errors).toContain(
      `cyclic-graph:${cyclicDefinition.recipeId}`,
    );

    const dependencyDrift = cloneRegistry();
    dependencyDrift[0]!.graph.dependencyOrder = [
      ...dependencyDrift[0]!.graph.dependencyOrder,
    ].reverse();
    expect(validateRuntimeCorrelationRecipeRegistry(dependencyDrift).errors).toContain(
      `invalid-dependency-order:${dependencyDrift[0]!.recipeId}:${dependencyDrift[0]!.graph.nodes[1]!.id}`,
    );

    const rollbackDrift = cloneRegistry();
    rollbackDrift[0]!.graph.rollbackOrder = [...rollbackDrift[0]!.graph.dependencyOrder];
    expect(validateRuntimeCorrelationRecipeRegistry(rollbackDrift).errors).toContain(
      `invalid-rollback-order:${rollbackDrift[0]!.recipeId}`,
    );
  });
});

function cloneRegistry(): RuntimeCorrelationRecipeDefinition[] {
  return structuredClone(
    runtimeCorrelationRecipeDefinitions(),
  ) as RuntimeCorrelationRecipeDefinition[];
}
