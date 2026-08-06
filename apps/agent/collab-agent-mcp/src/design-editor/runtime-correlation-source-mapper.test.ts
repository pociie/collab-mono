import { describe, expect, it } from 'vitest';
import type {
  ComponentRecipeRegistryManifest,
  ComponentRecipeVariant,
} from './component-recipe-contracts.js';
import {
  mapRuntimeCorrelationRecipeSource,
  RUNTIME_CORRELATION_SOURCE_TARGET,
} from './runtime-correlation-source-mapper.js';

const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;
const HASH_D = `sha256:${'d'.repeat(64)}` as const;

describe('runtime correlation app-owned source mapper', () => {
  it('maps an exact pinned recipe to one registered source-default operation', () => {
    const first = mapRuntimeCorrelationRecipeSource({
      variant: variant(),
      registry: registry(),
    });
    const replay = mapRuntimeCorrelationRecipeSource({
      variant: variant(),
      registry: registry(),
    });

    expect(first).toMatchObject({
      schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
      mapperId: 'agent-runtime-observer/runtime-correlation-source-mapper',
      sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
      targetFile: RUNTIME_CORRELATION_SOURCE_TARGET,
      writeScopes: [RUNTIME_CORRELATION_SOURCE_TARGET],
      sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
      operation: {
        kind: 'set-registered-component-recipe-default',
        recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
        compiledProps: { magnitude: 'hotspot' },
      },
      operationHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      writesSource: false,
      sourceApplyAllowed: false,
    });
    expect(replay.operationHash).toBe(first.operationHash);
  });

  it('fails closed on stale registry identity or props outside the registered schema', () => {
    expect(() =>
      mapRuntimeCorrelationRecipeSource({
        variant: {
          ...variant(),
          recipeRef: { ...variant().recipeRef, manifestHash: HASH_D },
        },
        registry: registry(),
      }),
    ).toThrow('stale or unsupported');
    expect(() =>
      mapRuntimeCorrelationRecipeSource({
        variant: {
          ...variant(),
          recipeRef: {
            ...variant().recipeRef,
            compiledProps: { magnitude: 'unregistered-signal' },
          },
        },
        registry: registry(),
      }),
    ).toThrow('prop is invalid');
  });
});

function registry(): ComponentRecipeRegistryManifest {
  return {
    schemaVersion: 'design-editor/component-recipe-registry-manifest/v1',
    registryId: 'agent-runtime-observer/runtime-correlation-recipes',
    registryVersion: '2',
    manifestHash: HASH_A,
    recipes: [
      {
        recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
        title: 'Bubble magnitude correlation',
        description: 'Encode magnitude with bubble size.',
        recipeRevision: 2,
        recipeHash: HASH_B,
        rendererId: 'agent-runtime-observer/runtime-correlation-recipe-renderer/v1',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'reversible-preview',
        dataBinding: {
          id: 'agent-runtime-observer/runtime-correlation-read-model/v1',
          schemaVersion: 'agent-runtime-observer/runtime-correlation-read-model/v1',
          schemaHash: HASH_C,
        },
        props: [
          {
            id: 'magnitude',
            label: 'Magnitude',
            schema: {
              kind: 'enum',
              values: ['hotspot', 'fanOut', 'architectureDebtSignal'],
            },
          },
        ],
        executableLeafIds: ['bubble-renderer'],
        proposalOnlyLeafIds: [],
      },
    ],
  };
}

function variant(): ComponentRecipeVariant {
  return {
    schemaVersion: 'design-editor/component-recipe-variant/v1',
    kind: 'component-recipe',
    id: 'variant-bubble',
    requestId: 'request-a',
    directionId: 'direction-a',
    title: 'Bubble magnitude correlation',
    summary: 'Encode magnitude with bubble size.',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    recipeRef: {
      registryId: 'agent-runtime-observer/runtime-correlation-recipes',
      registryVersion: '2',
      manifestHash: HASH_A,
      recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
      recipeRevision: 2,
      recipeHash: HASH_B,
      rendererId: 'agent-runtime-observer/runtime-correlation-recipe-renderer/v1',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBinding: {
        id: 'agent-runtime-observer/runtime-correlation-read-model/v1',
        schemaVersion: 'agent-runtime-observer/runtime-correlation-read-model/v1',
        schemaHash: HASH_C,
      },
      compiledProps: { magnitude: 'hotspot' },
      executableLeafIds: ['bubble-renderer'],
      proposalOnlyLeafIds: [],
    },
    previewDisposition: 'reversible-preview',
    status: 'generated',
    provenance: { kind: 'direct' },
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-07-27T00:00:00.000Z',
    validation: {
      profileVersion: 'design-editor/component-recipe-safety/v1',
      registryVersion: '2',
      manifestHash: HASH_A,
      recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
      recipeRevision: 2,
      recipeHash: HASH_B,
      targetNodeId: 'runtime-static-correlation',
      targetSelector: "[data-component='runtime-static-correlation']",
      rendererId: 'agent-runtime-observer/runtime-correlation-recipe-renderer/v1',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBindingId: 'agent-runtime-observer/runtime-correlation-read-model/v1',
      dataBindingSchemaVersion: 'agent-runtime-observer/runtime-correlation-read-model/v1',
      dataBindingSchemaHash: HASH_C,
      propIds: ['magnitude'],
    },
  };
}
