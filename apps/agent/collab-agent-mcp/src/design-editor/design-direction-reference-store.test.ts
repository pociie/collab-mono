import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { DesignDirectionReference } from './design-direction-reference-contracts.js';
import {
  DesignDirectionReferenceIdempotencyConflictError,
  DesignDirectionReferenceRevisionConflictError,
  readDesignDirectionReferenceArtifact,
  selectDesignDirectionReference,
} from './design-direction-reference-store.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('design direction reference store', () => {
  it('stores and replays an immutable provider image selection without source intent', async () => {
    const context = await testContext();
    const reference = providerReference();
    const command = {
      ...context,
      expectedRevision: 0,
      idempotencyKey: 'select-image-a',
      reference,
      fingerprintInput: {
        conceptSetId: reference.conceptSetId,
        imageConceptId: reference.imageConceptId,
        imageContentHash: reference.imageContentHash,
      },
    };
    const committed = await selectDesignDirectionReference(command);
    const replayed = await selectDesignDirectionReference(command);
    const artifact = await readDesignDirectionReferenceArtifact(context);

    expect(committed).toMatchObject({
      status: 'committed',
      revision: 1,
      sourceApplyAllowed: false,
      reference: {
        imageConceptId: 'image-a',
        executable: false,
        sourceApplyAllowed: false,
        approvalRequired: true,
      },
    });
    expect(replayed).toMatchObject({ status: 'replayed', revision: 1 });
    expect(artifact.references).toHaveLength(1);
  });

  it('guards stale revisions and conflicting idempotency keys', async () => {
    const context = await testContext();
    const reference = providerReference();
    await selectDesignDirectionReference({
      ...context,
      idempotencyKey: 'first',
      reference,
      fingerprintInput: { imageContentHash: reference.imageContentHash },
    });

    await expect(
      selectDesignDirectionReference({
        ...context,
        expectedRevision: 0,
        idempotencyKey: 'stale',
        reference: providerReference({ id: 'reference-b', imageConceptId: 'image-b' }),
        fingerprintInput: { imageContentHash: 'sha256:changed' },
      }),
    ).rejects.toBeInstanceOf(DesignDirectionReferenceRevisionConflictError);
    await expect(
      selectDesignDirectionReference({
        ...context,
        idempotencyKey: 'first',
        reference,
        fingerprintInput: { imageContentHash: 'sha256:changed' },
      }),
    ).rejects.toBeInstanceOf(DesignDirectionReferenceIdempotencyConflictError);
  });

  it('rejects fixture provenance and executable/source-enabled references', async () => {
    const context = await testContext();
    const unsafe = {
      ...providerReference(),
      imageOrigin: { kind: 'test-fixture', fixtureId: 'fixture-a' },
      executable: true,
    } as unknown as DesignDirectionReference;

    await expect(
      selectDesignDirectionReference({
        ...context,
        idempotencyKey: 'unsafe',
        reference: unsafe,
        fingerprintInput: unsafe,
      }),
    ).rejects.toThrow('unsafe design direction reference');
  });
});

async function testContext() {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'direction-reference-store-'));
  roots.push(workspaceRoot);
  return {
    workspaceRoot,
    runId: 'direction-reference-test',
    appId: 'agent-runtime-observer',
  };
}

function providerReference(
  overrides: Partial<DesignDirectionReference> = {},
): DesignDirectionReference {
  return {
    schemaVersion: 'design-editor/design-direction-reference/v1',
    id: 'reference-a',
    conceptSetId: 'concept-set-a',
    conceptSetPlanFingerprint: 'plan-a',
    conceptSetArtifactRevision: 1,
    requestId: 'request-a',
    directionId: 'direction-a',
    imageConceptId: 'image-a',
    imageContentHash: `sha256:${'a'.repeat(64)}`,
    imageArtifactRef: 'artifact://image-a',
    imageOrigin: {
      kind: 'provider',
      providerId: 'image-provider',
      modelId: 'image-model',
      promptProfileVersion: 'design-editor/ideation/v2',
    },
    status: 'selected',
    executable: false,
    sourceApplyAllowed: false,
    approvalRequired: true,
    createdAt: '2026-07-27T00:00:00.000Z',
    ...overrides,
  };
}
