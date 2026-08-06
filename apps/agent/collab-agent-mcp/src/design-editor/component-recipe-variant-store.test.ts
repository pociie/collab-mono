import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import type { ComponentRecipeVariant } from './component-recipe-contracts.js';
import {
  commitComponentRecipeVariants,
  ComponentRecipeIdempotencyConflictError,
  ComponentRecipeRevisionConflictError,
  discardComponentRecipeVariant,
  readComponentRecipeVariantArtifact,
  replayComponentRecipeCommand,
  selectComponentRecipeVariant,
} from './component-recipe-variant-store.js';

const roots: string[] = [];
const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('component recipe variant store', () => {
  it('commits and idempotently replays a source-disabled recipe proposal', async () => {
    const input = await context();
    const variant = recipeVariant();
    const first = await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate-scatter',
      expectedRevision: 0,
      operation: 'generate-direct',
      variants: [variant],
      fingerprintInput: { requestId: variant.requestId, registryHash: HASH_A },
    });
    const replay = await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate-scatter',
      expectedRevision: 0,
      operation: 'generate-direct',
      variants: [variant],
      fingerprintInput: { requestId: variant.requestId, registryHash: HASH_A },
    });

    expect(first).toMatchObject({
      status: 'committed',
      revision: 1,
      sourceApplyAllowed: false,
    });
    expect(replay).toMatchObject({
      status: 'replayed',
      revision: 1,
      variants: [{ id: variant.id }],
    });
    await expect(
      replayComponentRecipeCommand({
        ...input,
        idempotencyKey: 'generate-scatter',
        operation: 'generate-direct',
        fingerprintInput: { requestId: variant.requestId, registryHash: HASH_A },
      }),
    ).resolves.toMatchObject({
      status: 'replayed',
      revision: 1,
      variants: [{ id: variant.id }],
    });
  });

  it('guards revision and idempotency and serializes concurrent writers', async () => {
    const input = await context();
    await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate-a',
      operation: 'generate-direct',
      variants: [recipeVariant()],
      fingerprintInput: { requestId: 'request-a' },
    });
    await expect(
      commitComponentRecipeVariants({
        ...input,
        idempotencyKey: 'generate-b',
        expectedRevision: 0,
        operation: 'generate-direct',
        variants: [recipeVariant({ id: 'recipe-b' })],
        fingerprintInput: { requestId: 'request-b' },
      }),
    ).rejects.toBeInstanceOf(ComponentRecipeRevisionConflictError);
    await expect(
      commitComponentRecipeVariants({
        ...input,
        idempotencyKey: 'generate-a',
        operation: 'generate-direct',
        variants: [recipeVariant()],
        fingerprintInput: { requestId: 'changed' },
      }),
    ).rejects.toBeInstanceOf(ComponentRecipeIdempotencyConflictError);

    const concurrentInput = await context();
    const results = await Promise.allSettled([
      commitComponentRecipeVariants({
        ...concurrentInput,
        idempotencyKey: 'concurrent-a',
        expectedRevision: 0,
        operation: 'generate-direct',
        variants: [recipeVariant({ id: 'concurrent-a' })],
        fingerprintInput: { id: 'a' },
      }),
      commitComponentRecipeVariants({
        ...concurrentInput,
        idempotencyKey: 'concurrent-b',
        expectedRevision: 0,
        operation: 'generate-direct',
        variants: [recipeVariant({ id: 'concurrent-b' })],
        fingerprintInput: { id: 'b' },
      }),
    ]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected')).toHaveLength(1);
  });

  it('durably discards a variant without deleting provenance', async () => {
    const input = await context();
    await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate',
      operation: 'generate-direct',
      variants: [recipeVariant()],
      fingerprintInput: { requestId: 'request-a' },
    });
    const discarded = await discardComponentRecipeVariant({
      ...input,
      variantId: 'recipe-a',
      expectedRevision: 1,
      idempotencyKey: 'discard',
      fingerprintInput: { variantId: 'recipe-a' },
    });
    const artifact = await readComponentRecipeVariantArtifact(input);

    expect(discarded).toMatchObject({
      status: 'committed',
      operation: 'discard',
      revision: 2,
      variants: [{ id: 'recipe-a', status: 'discarded' }],
    });
    expect(artifact.variants[0]).toMatchObject({
      id: 'recipe-a',
      status: 'discarded',
      provenance: { kind: 'direct' },
      sourceApplyAllowed: false,
    });
  });

  it('durably selects a variant without creating source approval and replays safely', async () => {
    const input = await context();
    await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate',
      operation: 'generate-direct',
      variants: [recipeVariant()],
      fingerprintInput: { requestId: 'request-a' },
    });
    const command = {
      ...input,
      variantId: 'recipe-a',
      expectedRevision: 1,
      idempotencyKey: 'select',
      fingerprintInput: {
        variantId: 'recipe-a',
        intent: 'select-preview-direction',
        sourceApplyAllowed: false,
      },
    };
    const selected = await selectComponentRecipeVariant(command);
    const replay = await selectComponentRecipeVariant(command);
    const artifact = await readComponentRecipeVariantArtifact(input);

    expect(selected).toMatchObject({
      status: 'committed',
      operation: 'select',
      revision: 2,
      variants: [{ id: 'recipe-a', status: 'selected', sourceApplyAllowed: false }],
    });
    expect(replay).toMatchObject({
      status: 'replayed',
      operation: 'select',
      revision: 2,
      variants: [{ id: 'recipe-a', status: 'selected' }],
    });
    expect(artifact).toMatchObject({
      revision: 2,
      sourceApplyAllowed: false,
      variants: [{ id: 'recipe-a', status: 'selected', approvalRequired: true }],
    });
  });

  it('refuses to select a discarded component recipe variant', async () => {
    const input = await context();
    await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate',
      operation: 'generate-direct',
      variants: [recipeVariant()],
      fingerprintInput: { requestId: 'request-a' },
    });
    await discardComponentRecipeVariant({
      ...input,
      variantId: 'recipe-a',
      expectedRevision: 1,
      idempotencyKey: 'discard',
      fingerprintInput: { variantId: 'recipe-a' },
    });

    await expect(
      selectComponentRecipeVariant({
        ...input,
        variantId: 'recipe-a',
        expectedRevision: 2,
        idempotencyKey: 'select-discarded',
        fingerprintInput: { variantId: 'recipe-a' },
      }),
    ).rejects.toThrow('discarded component recipe variant cannot be selected');
  });

  it('rejects a tampered artifact that adds operations or changes validation proof', async () => {
    const input = await context();
    await commitComponentRecipeVariants({
      ...input,
      idempotencyKey: 'generate',
      operation: 'generate-direct',
      variants: [recipeVariant()],
      fingerprintInput: { requestId: 'request-a' },
    });
    const path = resolveDesignEditorRunArtifact(
      input.workspaceRoot,
      input.runId,
      'component-recipe-variants.json',
    );
    const artifact = JSON.parse(await readFile(path, 'utf8')) as {
      variants: Array<Record<string, unknown>>;
    };
    artifact.variants[0]!.operations = [{ kind: 'raw-code', value: 'eval()' }];
    await writeFile(path, JSON.stringify(artifact), 'utf8');

    await expect(readComponentRecipeVariantArtifact(input)).rejects.toThrow(
      'unsafe component recipe variant',
    );
  });
});

function recipeVariant(overrides: Partial<ComponentRecipeVariant> = {}): ComponentRecipeVariant {
  return {
    schemaVersion: 'design-editor/component-recipe-variant/v1',
    kind: 'component-recipe',
    id: 'recipe-a',
    requestId: 'request-a',
    directionId: 'direction-a',
    title: 'Scatter',
    summary: 'Registered scatter recipe',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    recipeRef: {
      registryId: 'runtime-observer-correlation-recipes',
      registryVersion: '1',
      manifestHash: HASH_A,
      recipeId: 'correlation.scatter',
      recipeRevision: 1,
      recipeHash: HASH_B,
      rendererId: 'runtime-correlation-renderer',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBinding: {
        id: 'runtime-correlation-read-model',
        schemaVersion: 'runtime-correlation/read-model/v1',
        schemaHash: HASH_C,
      },
      compiledProps: { annotationMode: 'selected' },
      executableLeafIds: ['scatter-renderer'],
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
      registryVersion: '1',
      manifestHash: HASH_A,
      recipeId: 'correlation.scatter',
      recipeRevision: 1,
      recipeHash: HASH_B,
      targetNodeId: 'runtime-static-correlation',
      targetSelector: "[data-component='runtime-static-correlation']",
      rendererId: 'runtime-correlation-renderer',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBindingId: 'runtime-correlation-read-model',
      dataBindingSchemaVersion: 'runtime-correlation/read-model/v1',
      dataBindingSchemaHash: HASH_C,
      propIds: ['annotationMode'],
    },
    ...overrides,
  };
}

async function context() {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'component-recipe-variants-'));
  roots.push(workspaceRoot);
  return {
    workspaceRoot,
    runId: `run-${roots.length}`,
    appId: 'agent-runtime-observer',
  };
}
