import { describe, expect, it } from 'vitest';
import {
  COMPONENT_RECIPE_PROPOSAL_VERSION,
  COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
  type ComponentRecipeRegistryManifest,
  type ComponentRecipeRegistryPin,
} from './component-recipe-contracts.js';
import { compileComponentRecipeProposals } from './component-recipe-proposal-compiler.js';

const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;
const HASH_D = `sha256:${'d'.repeat(64)}` as const;

function registry(): ComponentRecipeRegistryManifest {
  return {
    schemaVersion: COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
    registryId: 'runtime-observer-correlation-recipes',
    registryVersion: '2026.07.27',
    manifestHash: HASH_A,
    recipes: [
      {
        recipeId: 'correlation.scatter',
        title: 'Scatter correlation',
        description: 'Plots the existing runtime correlation points as a scatter view.',
        recipeRevision: 3,
        recipeHash: HASH_B,
        rendererId: 'correlation-recipe-renderer',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'reversible-preview',
        dataBinding: {
          id: 'runtime-static-correlation-points',
          schemaVersion: 'runtime-static-correlation/read-model/v1',
          schemaHash: HASH_C,
        },
        props: [
          {
            id: 'pointSize',
            label: 'Point size',
            schema: { kind: 'number', minimum: 2, maximum: 12 },
          },
          {
            id: 'showLabels',
            label: 'Show labels',
            schema: { kind: 'boolean' },
          },
          {
            id: 'density',
            label: 'Density',
            schema: { kind: 'enum', values: ['compact', 'balanced', 'open'] },
          },
        ],
        executableLeafIds: ['scatter-frame', 'scatter-points'],
        proposalOnlyLeafIds: [],
      },
      {
        recipeId: 'correlation.small-multiples',
        title: 'Correlation small multiples',
        description: 'Proposes a structural small-multiples composition.',
        recipeRevision: 1,
        recipeHash: HASH_D,
        rendererId: 'correlation-recipe-renderer',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'proposal-only',
        dataBinding: {
          id: 'runtime-static-correlation-points',
          schemaVersion: 'runtime-static-correlation/read-model/v1',
          schemaHash: HASH_C,
        },
        props: [
          {
            id: 'columnCount',
            label: 'Column count',
            schema: { kind: 'integer', minimum: 2, maximum: 4 },
          },
        ],
        executableLeafIds: [],
        proposalOnlyLeafIds: ['small-multiples-grid'],
      },
    ],
  };
}

function pin(source = registry()): ComponentRecipeRegistryPin {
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

function payload(proposals: unknown[]) {
  return {
    schemaVersion: COMPONENT_RECIPE_PROPOSAL_VERSION,
    proposals,
  };
}

function scatterProposal() {
  return {
    directionId: 'direction-core',
    recipeId: 'correlation.scatter',
    propProposals: [
      { propId: 'pointSize', value: 7.5 },
      { propId: 'showLabels', value: true },
      { propId: 'density', value: 'balanced' },
    ],
  };
}

function compile(overrides: Record<string, unknown> = {}) {
  const currentRegistry = (overrides.registry as ComponentRecipeRegistryManifest) ?? registry();
  return compileComponentRecipeProposals({
    payload: overrides.payload ?? payload([scatterProposal()]),
    requestId: 'request-graph-shape',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    allowedDirectionIds: ['direction-core', 'direction-divergent'],
    allowedRecipeIds: ['correlation.scatter', 'correlation.small-multiples'],
    registry: currentRegistry,
    registryPin: (overrides.registryPin as ComponentRecipeRegistryPin) ?? pin(),
    provenance: (overrides.provenance as { kind: 'direct' }) ?? { kind: 'direct' },
    maxVariants: 4,
    createdAt: '2026-07-27T00:00:00.000Z',
    variantIdPrefix: 'recipe-variant-request-graph-shape',
  });
}

describe('component recipe provider proposal compiler', () => {
  it('compiles an exact direct proposal entirely from pinned registry data', () => {
    const result = compile();

    expect(result).toMatchObject({
      status: 'compiled',
      variants: [
        {
          schemaVersion: 'design-editor/component-recipe-variant/v1',
          kind: 'component-recipe',
          id: 'recipe-variant-request-graph-shape-1',
          requestId: 'request-graph-shape',
          directionId: 'direction-core',
          targetNodeId: 'runtime-static-correlation',
          targetSelector: "[data-component='runtime-static-correlation']",
          previewDisposition: 'reversible-preview',
          status: 'generated',
          provenance: { kind: 'direct' },
          sourceApplyAllowed: false,
          approvalRequired: true,
          preservesRuntimeData: true,
          recipeRef: {
            recipeId: 'correlation.scatter',
            recipeRevision: 3,
            recipeHash: HASH_B,
            rendererId: 'correlation-recipe-renderer',
            dataBinding: {
              id: 'runtime-static-correlation-points',
              schemaHash: HASH_C,
            },
            compiledProps: {
              pointSize: 7.5,
              showLabels: true,
              density: 'balanced',
            },
          },
          validation: {
            profileVersion: 'design-editor/component-recipe-safety/v1',
            recipeId: 'correlation.scatter',
            recipeRevision: 3,
            propIds: ['pointSize', 'showLabels', 'density'],
          },
        },
      ],
    });
    if (result.status !== 'compiled') throw new Error('Expected compiled result.');
    expect(result.variants[0]).not.toHaveProperty('operations');
  });

  it('preserves explicit image-reference conversion provenance and proposal-only disposition', () => {
    const result = compile({
      payload: payload([
        {
          directionId: 'direction-divergent',
          recipeId: 'correlation.small-multiples',
          propProposals: [{ propId: 'columnCount', value: 3 }],
        },
      ]),
      provenance: {
        kind: 'image-reference-conversion',
        conceptSetId: 'concept-set-graph',
        conceptSetRevision: 8,
        imageConceptId: 'image-concept-a',
        imageContentHash: HASH_D,
      },
    });

    expect(result).toMatchObject({
      status: 'compiled',
      variants: [
        {
          previewDisposition: 'proposal-only',
          provenance: {
            kind: 'image-reference-conversion',
            conceptSetId: 'concept-set-graph',
            conceptSetRevision: 8,
            imageConceptId: 'image-concept-a',
            imageContentHash: HASH_D,
          },
          sourceApplyAllowed: false,
        },
      ],
    });
  });

  it.each([
    ['selector', { targetSelector: "[data-component='attacker']" }],
    ['raw graph schema', { graphSchema: { nodes: [] } }],
    ['HTML', { html: '<script>alert(1)</script>' }],
    ['JavaScript', { code: 'window.location = evil' }],
    ['binding', { dataBinding: { id: 'invented' } }],
  ])('atomically rejects an extra executable-looking %s field', (_label, extra) => {
    expect(compile({ payload: payload([{ ...scatterProposal(), ...extra }]) })).toMatchObject({
      status: 'blocked',
      variants: [],
      reason: { code: 'malformed-provider-proposal' },
    });
  });

  it('rejects unknown directions and recipes instead of inferring them', () => {
    expect(
      compile({
        payload: payload([{ ...scatterProposal(), directionId: 'direction-injected' }]),
      }),
    ).toMatchObject({ status: 'blocked', reason: { code: 'unknown-direction' } });
    expect(
      compile({
        payload: payload([{ ...scatterProposal(), recipeId: 'correlation.raw-html' }]),
      }),
    ).toMatchObject({ status: 'blocked', reason: { code: 'unknown-recipe' } });
  });

  it.each([
    ['missing prop', scatterProposal().propProposals.slice(0, 2), 'density'],
    [
      'duplicate prop',
      [...scatterProposal().propProposals, { propId: 'density', value: 'open' }],
      'density',
    ],
    [
      'unknown prop',
      [...scatterProposal().propProposals, { propId: 'rawCode', value: 'evil()' }],
      'rawCode',
    ],
    [
      'out-of-range number',
      scatterProposal().propProposals.map(prop =>
        prop.propId === 'pointSize' ? { ...prop, value: 99 } : prop,
      ),
      'pointSize',
    ],
    [
      'wrong boolean type',
      scatterProposal().propProposals.map(prop =>
        prop.propId === 'showLabels' ? { ...prop, value: 'yes' } : prop,
      ),
      'showLabels',
    ],
  ])('rejects %s with an explicit prop reason', (_label, propProposals, propId) => {
    expect(compile({ payload: payload([{ ...scatterProposal(), propProposals }]) })).toMatchObject({
      status: 'blocked',
      variants: [],
      reason: { code: 'invalid-recipe-props', propId },
    });
  });

  it('rejects malformed JSON, schema drift, root unknown keys, and over-budget output', () => {
    expect(compile({ payload: '```json\n{}\n```' })).toMatchObject({
      status: 'blocked',
      reason: { code: 'malformed-provider-json' },
    });
    expect(
      compile({
        payload: { ...payload([scatterProposal()]), schemaVersion: 'unsafe/v0' },
      }),
    ).toMatchObject({
      status: 'blocked',
      reason: { code: 'proposal-schema-version-mismatch' },
    });
    expect(
      compile({ payload: { ...payload([scatterProposal()]), selector: 'body' } }),
    ).toMatchObject({
      status: 'blocked',
      reason: { code: 'malformed-provider-payload' },
    });
    expect(
      compile({
        payload: payload(Array.from({ length: 5 }, scatterProposal)),
      }),
    ).toMatchObject({
      status: 'blocked',
      reason: { code: 'too-many-proposals' },
    });
    expect(compile({ payload: payload([]) })).toMatchObject({
      status: 'blocked',
      reason: { code: 'no-proposals' },
    });
  });

  it.each([
    [
      'stale registry version',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.registryVersion = 'stale';
      },
      'stale-registry-version',
    ],
    [
      'stale registry hash',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.manifestHash = HASH_D;
      },
      'stale-registry-hash',
    ],
    [
      'stale recipe revision',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.recipeRevision = 2;
      },
      'stale-recipe-revision',
    ],
    [
      'stale recipe hash',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.recipeHash = HASH_D;
      },
      'stale-recipe-hash',
    ],
    [
      'stale renderer',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.rendererId = 'old-renderer';
      },
      'stale-renderer',
    ],
    [
      'stale target',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.targetSelector = "[data-component='old-target']";
      },
      'stale-target',
    ],
    [
      'stale placement capability',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.placementCapability = 'component-recipe:other';
      },
      'stale-placement-capability',
    ],
    [
      'stale binding',
      (nextPin: ComponentRecipeRegistryPin) => {
        nextPin.recipes[0]!.dataBinding.schemaHash = HASH_D;
      },
      'stale-data-binding',
    ],
  ])('rejects %s before compiling provider data', (_label, mutate, code) => {
    const nextPin = structuredClone(pin());
    mutate(nextPin);
    expect(compile({ registryPin: nextPin })).toMatchObject({
      status: 'blocked',
      variants: [],
      reason: { code },
    });
  });

  it('rejects malformed image provenance and duplicate proposals atomically', () => {
    expect(
      compile({
        provenance: {
          kind: 'image-reference-conversion',
          conceptSetId: 'concept-set-graph',
          conceptSetRevision: 8,
          imageConceptId: 'image-concept-a',
          imageContentHash: 'not-a-hash',
        },
      }),
    ).toMatchObject({ status: 'blocked', reason: { code: 'invalid-provenance' } });
    expect(compile({ payload: payload([scatterProposal(), scatterProposal()]) })).toMatchObject({
      status: 'blocked',
      reason: { code: 'duplicate-proposal' },
    });
  });
});
