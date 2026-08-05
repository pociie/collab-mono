import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
  type ComponentRecipeRegistryManifest,
} from './component-recipe-contracts.js';
import { fingerprintComponentRecipeRegistryManifest } from './component-recipe-proposal-compiler.js';
import {
  publishComponentRecipeRegistryManifest,
  readComponentRecipeRegistryPublication,
} from './component-recipe-registry-store.js';

const roots: string[] = [];
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('component recipe registry publication store', () => {
  it('remains explicitly empty until a host manifest is published', async () => {
    const input = await context();
    const artifact = await readComponentRecipeRegistryPublication(input);

    expect(artifact).toMatchObject({
      schemaVersion: 'design-editor/component-recipe-registry-publication/v1',
      revision: 0,
      manifest: null,
      sourceApplyAllowed: false,
    });
    expect(artifact.notes.join(' ')).toContain('does not invent registry entries');
  });

  it('publishes an exact hash-verified manifest and replays the same command', async () => {
    const input = await context();
    const manifest = registryManifest();
    const first = await publishComponentRecipeRegistryManifest({
      ...input,
      manifest,
      expectedRevision: 0,
      idempotencyKey: 'publish-registry-v1',
      now: () => new Date('2026-07-27T00:00:00.000Z'),
    });
    const replay = await publishComponentRecipeRegistryManifest({
      ...input,
      manifest,
      expectedRevision: 0,
      idempotencyKey: 'publish-registry-v1',
    });

    expect(first).toMatchObject({ status: 'committed', revision: 1 });
    expect(replay).toMatchObject({ status: 'replayed', revision: 1 });
    expect((await readComponentRecipeRegistryPublication(input)).manifest).toEqual(manifest);
  });

  it('rejects stale revisions, idempotency conflicts, bad hashes, and executable fields', async () => {
    const input = await context();
    const manifest = registryManifest();
    await publishComponentRecipeRegistryManifest({
      ...input,
      manifest,
      idempotencyKey: 'publish-registry-v1',
    });

    await expect(
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest,
        expectedRevision: 0,
        idempotencyKey: 'publish-registry-v2',
      }),
    ).rejects.toThrow('revision conflict');
    await expect(
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest: { ...manifest, registryVersion: 'changed-with-same-key' },
        idempotencyKey: 'publish-registry-v1',
      }),
    ).rejects.toThrow();
    await expect(
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest: { ...manifest, manifestHash: HASH_B },
        idempotencyKey: 'bad-hash',
      }),
    ).rejects.toThrow('manifest hash mismatch');
    const withCode = structuredClone(manifest) as ComponentRecipeRegistryManifest & {
      rawRendererCode: string;
    };
    withCode.rawRendererCode = 'eval(userInput)';
    await expect(
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest: withCode,
        idempotencyKey: 'raw-code',
      }),
    ).rejects.toThrow('malformed');
  });

  it('serializes concurrent writers so only one expected revision wins', async () => {
    const input = await context();
    const results = await Promise.allSettled([
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest: registryManifest(),
        expectedRevision: 0,
        idempotencyKey: 'concurrent-a',
      }),
      publishComponentRecipeRegistryManifest({
        ...input,
        manifest: registryManifest(),
        expectedRevision: 0,
        idempotencyKey: 'concurrent-b',
      }),
    ]);

    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected')).toHaveLength(1);
    expect((await readComponentRecipeRegistryPublication(input)).revision).toBe(1);
  });
});

function registryManifest(): ComponentRecipeRegistryManifest {
  const unsigned = {
    schemaVersion: COMPONENT_RECIPE_REGISTRY_MANIFEST_VERSION,
    registryId: 'runtime-observer-correlation-recipes',
    registryVersion: '1',
    recipes: [
      {
        recipeId: 'correlation.scatter',
        title: 'Scatter',
        description: 'Registered scatter projection',
        recipeRevision: 1,
        recipeHash: HASH_B,
        rendererId: 'runtime-correlation-renderer',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
        placementCapability: 'component-recipe:runtime-static-correlation',
        previewDisposition: 'reversible-preview' as const,
        dataBinding: {
          id: 'runtime-correlation-read-model',
          schemaVersion: 'runtime-correlation/read-model/v1',
          schemaHash: HASH_C,
        },
        props: [
          {
            id: 'annotationMode',
            label: 'Annotation mode',
            schema: {
              kind: 'enum' as const,
              values: ['selected', 'risk-overlap', 'none'],
            },
          },
        ],
        executableLeafIds: ['scatter-renderer'],
        proposalOnlyLeafIds: [],
      },
    ],
  };
  return {
    ...unsigned,
    manifestHash: fingerprintComponentRecipeRegistryManifest(unsigned),
  };
}

async function context() {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'component-recipe-registry-'));
  roots.push(workspaceRoot);
  return {
    workspaceRoot,
    runId: 'run-registry',
    appId: 'agent-runtime-observer',
  };
}
