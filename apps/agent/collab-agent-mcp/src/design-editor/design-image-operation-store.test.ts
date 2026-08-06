import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  authorizeDesignImageOperation,
  beginDesignImageOperation,
  DesignImageOperationIdempotencyConflictError,
  DesignImageOperationRevisionConflictError,
  finalizeDesignImageOperation,
  fingerprintDesignImageRequest,
  readDesignImageCancellationIntent,
  readDesignImageOperationArtifact,
  reconcileInterruptedDesignImageOperations,
  requestDesignImageOperationCancellation,
  startDesignImageOperation,
} from './design-image-operation-store.js';
import { InMemoryBoundedImageGenerationGovernance } from './design-image-generation-governance-port.js';

const roots: string[] = [];
const context = (workspaceRoot: string) => ({
  workspaceRoot,
  runId: 'run-a',
  appId: 'agent-runtime-observer',
});

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('design image operation store', () => {
  it('persists and replays cancellation intent before operation registration', async () => {
    const workspaceRoot = await root();
    const first = await requestDesignImageOperationCancellation({
      ...context(workspaceRoot),
      operationId: 'operation-before-registration',
      reason: 'cancelled-from-another-runtime',
      now: fixedNow(0),
    });
    const replay = await requestDesignImageOperationCancellation({
      ...context(workspaceRoot),
      operationId: 'operation-before-registration',
      reason: 'a-later-reason-does-not-replace-the-first-command',
      now: fixedNow(1),
    });

    expect(first).toMatchObject({ status: 'committed', revision: 1 });
    expect(replay).toMatchObject({
      status: 'replayed',
      revision: 1,
      intent: {
        operationId: 'operation-before-registration',
        reason: 'cancelled-from-another-runtime',
      },
    });
    expect(
      await readDesignImageCancellationIntent({
        ...context(workspaceRoot),
        operationId: 'operation-before-registration',
      }),
    ).toMatchObject({ reason: 'cancelled-from-another-runtime' });
  });

  it('reports an already-terminal operation without appending cancellation intent', async () => {
    const workspaceRoot = await root();
    await beginDesignImageOperation(beginInput(workspaceRoot));
    await finalizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 1,
      state: 'unavailable',
      reason: 'provider-disabled',
    });

    const result = await requestDesignImageOperationCancellation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      reason: 'too-late',
    });

    expect(result).toMatchObject({
      status: 'already-terminal',
      revision: 2,
      operation: { state: 'unavailable' },
    });
    expect(
      (await readDesignImageOperationArtifact(context(workspaceRoot))).cancellationIntents,
    ).toEqual([]);
  });

  it('persists an exact governance authorization and settlement on the durable operation', async () => {
    const workspaceRoot = await root();
    await beginDesignImageOperation(beginInput(workspaceRoot));
    const authorized = await authorizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 1,
      authorizationId: 'authorization-a',
      currency: 'USD',
      unitCostMinor: 3,
      authorizedMinorUnits: 18,
      unitLimit: 6,
    });
    expect(authorized.operation.governance).toMatchObject({
      status: 'authorized',
      authorizedMinorUnits: 18,
      unitLimit: 6,
    });
    const started = await startDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 2,
      providerId: 'test-provider',
      modelId: 'test-model',
    });
    const finalized = await finalizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: started.operation.revision,
      state: 'completed',
      imageConcepts: [imageConcept('image-a')],
      governanceSettlement: {
        status: 'settled',
        consumedUnits: 2,
        settledMinorUnits: 6,
      },
    });
    expect(finalized.operation.governance).toMatchObject({
      status: 'settled',
      consumedUnits: 2,
      settledMinorUnits: 6,
    });
  });

  it('reserves before dispatch, starts, finalizes, and replays the terminal operation', async () => {
    const workspaceRoot = await root();
    const input = beginInput(workspaceRoot);
    const began = await beginDesignImageOperation(input);
    expect(began).toMatchObject({
      status: 'committed',
      revision: 1,
      operation: { state: 'queued', revision: 1 },
    });
    const started = await startDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 1,
      providerId: 'test-provider',
      modelId: 'test-model',
      now: fixedNow(1),
    });
    expect(started.operation).toMatchObject({
      state: 'generating',
      revision: 2,
      providerId: 'test-provider',
      generationMetrics: {
        initialCandidateCount: 4,
        regeneratedCandidateCount: 0,
        regenerationRounds: 0,
        providerCandidateDispatchCount: 0,
      },
    });
    const finalized = await finalizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 2,
      state: 'completed',
      imageConcepts: [imageConcept('image-a')],
      regeneratedCandidateCount: 2,
      regenerationRounds: 1,
      providerCandidateDispatchCount: 6,
      now: fixedNow(2),
    });
    expect(finalized.operation).toMatchObject({
      state: 'completed',
      revision: 3,
      imageConceptIds: ['image-a'],
      generationMetrics: {
        initialCandidateCount: 4,
        regeneratedCandidateCount: 2,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 6,
      },
    });

    const replay = await beginDesignImageOperation(input);
    expect(replay).toMatchObject({
      status: 'replayed',
      revision: 3,
      operation: { state: 'completed', revision: 3 },
    });
    expect(
      (await readDesignImageOperationArtifact(context(workspaceRoot))).operations,
    ).toHaveLength(1);
  });

  it('rejects idempotency drift and stale operation revisions', async () => {
    const workspaceRoot = await root();
    await beginDesignImageOperation(beginInput(workspaceRoot));
    await expect(
      beginDesignImageOperation({
        ...beginInput(workspaceRoot),
        requestFingerprint: fingerprintDesignImageRequest({ request: 'changed' }),
      }),
    ).rejects.toBeInstanceOf(DesignImageOperationIdempotencyConflictError);
    await expect(
      startDesignImageOperation({
        ...context(workspaceRoot),
        operationId: 'operation-a',
        expectedOperationRevision: 9,
        providerId: 'provider',
        modelId: 'model',
      }),
    ).rejects.toBeInstanceOf(DesignImageOperationRevisionConflictError);
  });

  it('rejects late finalization and completed-without-image', async () => {
    const workspaceRoot = await root();
    await beginDesignImageOperation(beginInput(workspaceRoot));
    await expect(
      finalizeDesignImageOperation({
        ...context(workspaceRoot),
        operationId: 'operation-a',
        expectedOperationRevision: 1,
        state: 'completed',
        imageConcepts: [],
      }),
    ).rejects.toThrow('requires at least one image concept');
    await finalizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 1,
      state: 'unavailable',
      reason: 'provider-disabled',
    });
    await expect(
      finalizeDesignImageOperation({
        ...context(workspaceRoot),
        operationId: 'operation-a',
        expectedOperationRevision: 2,
        state: 'failed',
      }),
    ).rejects.toThrow('already terminal');
  });

  it('allows retry only from a matching failed terminal predecessor', async () => {
    const workspaceRoot = await root();
    const fingerprint = fingerprintDesignImageRequest({ request: 'same' });
    await beginDesignImageOperation({
      ...beginInput(workspaceRoot),
      requestFingerprint: fingerprint,
    });
    await finalizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-a',
      expectedOperationRevision: 1,
      state: 'failed',
      failures: [
        {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          reason: 'rate-limited',
          retryable: true,
        },
      ],
    });
    const retry = await beginDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-b',
      idempotencyKey: 'image-key-b',
      requestId: 'request-a',
      requestFingerprint: fingerprint,
      candidateCount: 4,
      retryOfOperationId: 'operation-a',
    });
    expect(retry.operation).toMatchObject({
      state: 'queued',
      retryOfOperationId: 'operation-a',
    });
    await expect(
      beginDesignImageOperation({
        ...context(workspaceRoot),
        operationId: 'operation-c',
        idempotencyKey: 'image-key-c',
        requestId: 'request-a',
        requestFingerprint: fingerprintDesignImageRequest({ request: 'different' }),
        candidateCount: 4,
        retryOfOperationId: 'operation-a',
      }),
    ).rejects.toThrow('retry fingerprint mismatch');
  });

  it('terminalizes only stale non-terminal operations during runtime restart recovery', async () => {
    const workspaceRoot = await root();
    const first = await beginDesignImageOperation(beginInput(workspaceRoot));
    await startDesignImageOperation({
      ...context(workspaceRoot),
      operationId: first.operation.id,
      expectedOperationRevision: first.operation.revision,
      providerId: 'provider-a',
      modelId: 'model-a',
      now: fixedNow(1),
    });
    await beginDesignImageOperation({
      ...context(workspaceRoot),
      operationId: 'operation-live',
      idempotencyKey: 'image-key-live',
      requestId: 'request-a',
      requestFingerprint: fingerprintDesignImageRequest({ request: 'live' }),
      candidateCount: 1,
      now: fixedNow(8),
    });

    const recovered = await reconcileInterruptedDesignImageOperations({
      ...context(workspaceRoot),
      staleBefore: new Date('2026-07-27T00:00:05.000Z'),
      excludeOperationIds: ['operation-live'],
      now: fixedNow(9),
    });

    expect(recovered).toHaveLength(1);
    expect(recovered[0]?.operation).toMatchObject({
      id: 'operation-a',
      state: 'cancelled',
      reason: 'image-generation-interrupted-runtime-restart',
      imageConcepts: [],
      cancellation: {
        origin: 'runtime-recovery',
        runtimeAbortObserved: false,
        providerCompletion: 'not-dispatched',
        settlement: 'not-authorized',
      },
    });
    const artifact = await readDesignImageOperationArtifact(context(workspaceRoot));
    expect(artifact.operations.find(operation => operation.id === 'operation-live')).toMatchObject({
      state: 'queued',
    });
  });

  it('projects an already settled governance record instead of overwriting it as released', async () => {
    const workspaceRoot = await root();
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 20,
    });
    const begun = await beginDesignImageOperation(beginInput(workspaceRoot));
    const authorization = await governance.authorize({
      operationId: begun.operation.id,
      idempotencyKey: begun.operation.idempotencyKey,
      providerId: 'provider-a',
      modelId: 'model-a',
      currency: 'USD',
      unitCostMinor: 3,
      requestedUnitLimit: 4,
    });
    if (!authorization.approved) throw new Error('expected governance authorization');
    const authorized = await authorizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: begun.operation.id,
      expectedOperationRevision: begun.operation.revision,
      authorizationId: authorization.authorizationId,
      currency: authorization.currency,
      unitCostMinor: authorization.unitCostMinor,
      authorizedMinorUnits: authorization.authorizedMinorUnits,
      unitLimit: authorization.unitLimit,
      now: fixedNow(1),
    });
    await startDesignImageOperation({
      ...context(workspaceRoot),
      operationId: begun.operation.id,
      expectedOperationRevision: authorized.operation.revision,
      providerId: authorization.providerId,
      modelId: authorization.modelId,
      now: fixedNow(2),
    });
    await governance.settle({ authorization, consumedUnits: 2 });

    const recovered = await reconcileInterruptedDesignImageOperations({
      ...context(workspaceRoot),
      staleBefore: new Date('2026-07-27T00:00:05.000Z'),
      governance,
      now: fixedNow(9),
    });

    expect(recovered[0]?.operation).toMatchObject({
      state: 'cancelled',
      cancellation: {
        origin: 'runtime-recovery',
        providerCompletion: 'uncertain-after-runtime-loss',
        settlement: 'settled-observed-units',
      },
      governance: {
        status: 'settled',
        consumedUnits: 2,
        settledMinorUnits: 6,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 6,
      consumedUnits: 2,
    });
  });

  it('keeps an authorized stale operation non-terminal when its ledger is unavailable', async () => {
    const workspaceRoot = await root();
    const begun = await beginDesignImageOperation(beginInput(workspaceRoot));
    const authorized = await authorizeDesignImageOperation({
      ...context(workspaceRoot),
      operationId: begun.operation.id,
      expectedOperationRevision: begun.operation.revision,
      authorizationId: 'authorization-a',
      currency: 'USD',
      unitCostMinor: 3,
      authorizedMinorUnits: 12,
      unitLimit: 4,
      now: fixedNow(1),
    });
    await startDesignImageOperation({
      ...context(workspaceRoot),
      operationId: begun.operation.id,
      expectedOperationRevision: authorized.operation.revision,
      providerId: 'provider-a',
      modelId: 'model-a',
      now: fixedNow(2),
    });

    await expect(
      reconcileInterruptedDesignImageOperations({
        ...context(workspaceRoot),
        staleBefore: new Date('2026-07-27T00:00:05.000Z'),
        now: fixedNow(9),
      }),
    ).rejects.toThrow('requires its transactional governance ledger');
    expect(
      (await readDesignImageOperationArtifact(context(workspaceRoot))).operations[0],
    ).toMatchObject({
      state: 'generating',
      governance: { status: 'authorized' },
    });
  });
});

async function root(): Promise<string> {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'design-image-operation-'));
  roots.push(workspaceRoot);
  return workspaceRoot;
}

function beginInput(workspaceRoot: string) {
  return {
    ...context(workspaceRoot),
    operationId: 'operation-a',
    idempotencyKey: 'image-key-a',
    requestId: 'request-a',
    requestFingerprint: fingerprintDesignImageRequest({ request: 'same' }),
    candidateCount: 4,
    now: fixedNow(0),
  };
}

function fixedNow(offset: number) {
  return () => new Date(`2026-07-27T00:00:0${offset}.000Z`);
}

function imageConcept(id: string) {
  return {
    kind: 'image-concept' as const,
    id,
    directionId: 'direction-a',
    title: 'Image A',
    rationale: 'Explore.',
    altDescription: 'A design concept.',
    artifactRef: `image-concepts/${id}.png`,
    mimeType: 'image/png' as const,
    width: 1280,
    height: 800,
    aspectRatio: '16:10',
    contentHash: `sha256:${'a'.repeat(64)}`,
    origin: {
      kind: 'provider' as const,
      providerId: 'provider',
      modelId: 'model',
      promptProfileVersion: 'design-editor/image-concept-prompt/v1',
    },
    executable: false as const,
    sourceApplyAllowed: false as const,
  };
}
