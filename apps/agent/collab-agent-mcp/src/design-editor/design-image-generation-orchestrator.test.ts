import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateAndMaterializeDesignImages } from './design-image-generation-orchestrator.js';
import type {
  DesignConceptImageGenerationPort,
  ImageAssetMaterializationPort,
} from './design-image-generation-port.js';
import { UnavailableDesignConceptImageGenerationAdapter } from './design-image-generation-port.js';
import { readDesignImageOperationArtifact } from './design-image-operation-store.js';
import { InMemoryBoundedImageGenerationGovernance } from './design-image-generation-governance-port.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('design image generation orchestrator', () => {
  it('denies a metered provider before start when the cost or quota ceiling is insufficient', async () => {
    const workspaceRoot = await root();
    const start = vi.fn();
    const port = availablePort(start);
    const capability = await port.capability();
    port.capability = async () => ({
      ...capability,
      billing: {
        mode: 'metered',
        currency: 'USD',
        estimatedMinorUnitsPerImage: 2,
      },
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-governance-denied',
      request: request(),
      port,
      governance: new InMemoryBoundedImageGenerationGovernance({
        maxCostMinor: 2,
        quotaUnits: 1,
      }),
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).not.toHaveBeenCalled();
    expect(result.operationResult.operation).toMatchObject({
      state: 'unavailable',
      reason: expect.stringContaining('image-generation-governance-denied'),
    });
  });

  it('denies the combined critic envelope before either provider starts', async () => {
    const workspaceRoot = await root();
    const start = vi.fn();
    const critique = vi.fn();
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 12,
      criticQuotaUnits: 0,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-combined-governance-denied',
      request: request(),
      port: meteredPort(start),
      governance,
      materializer: materializer(),
      qualityCritic: {
        async capability() {
          return {
            status: 'available',
            providerId: 'quality-provider',
            modelId: 'quality-model',
            supportsAbort: true,
            billing: {
              mode: 'metered',
              currency: 'USD',
              estimatedMinorUnitsPerEvaluation: 3,
            },
          };
        },
        critique,
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).not.toHaveBeenCalled();
    expect(critique).not.toHaveBeenCalled();
    expect(result.operationResult.operation).toMatchObject({
      state: 'unavailable',
      reason: expect.stringContaining('critic-required=12'),
      generationMetrics: {
        providerCandidateDispatchCount: 0,
        qualityCriticProviderStartCount: 0,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      reservedCriticUnits: 0,
    });
  });

  it('settles a bounded metered authorization after provider dispatch', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: 'operation-a',
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
          providerRequestId: 'provider-request-a',
          attemptCount: 2,
        },
      };
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const port = meteredPort(start);
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 24,
      quotaUnits: 12,
    });
    const input = {
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: request(),
      port,
      governance,
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    };
    const result = await generateAndMaterializeDesignImages(input);
    const replay = await generateAndMaterializeDesignImages(input);

    expect(start).toHaveBeenCalledTimes(1);
    expect(replay.dispatch).toBe('replayed');
    expect(result.operationResult.operation).toMatchObject({
      state: 'completed',
      governance: {
        status: 'settled',
        authorizedMinorUnits: 24,
        consumedUnits: 1,
        settledMinorUnits: 2,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      settledMinorUnits: 2,
      consumedUnits: 1,
    });
  });

  it('journals and settles one metered critic evaluation independently from its quality outcome', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-started' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-a',
        directionId: 'direction-a',
      };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: 'operation-a',
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
        },
      };
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 100,
      quotaUnits: 12,
      criticQuotaUnits: 12,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-combined-success',
      request: request(),
      port: meteredPort(start),
      governance,
      materializer: materializer(),
      qualityCritic: {
        async capability() {
          return {
            status: 'available',
            providerId: 'quality-provider',
            modelId: 'quality-model',
            supportsAbort: true,
            billing: {
              mode: 'metered',
              currency: 'USD',
              estimatedMinorUnitsPerEvaluation: 3,
            },
          };
        },
        async critique(_input, _signal, onEvaluationStarted) {
          await onEvaluationStarted?.();
          return {
            providerId: 'quality-provider',
            modelId: 'quality-model',
            scores: {
              requestFit: 90,
              visualDistinctiveness: 80,
              legibility: 85,
              accessibility: 80,
              dataFidelity: 95,
              implementationFeasibility: 75,
            },
            findings: ['The visual preserves the requested data and hierarchy.'],
            regenerationGuidance: 'Preserve the current data fidelity.',
          };
        },
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(result.operationResult.operation).toMatchObject({
      state: 'completed',
      generationMetrics: {
        providerCandidateDispatchCount: 1,
        qualityCriticProviderStartCount: 1,
        qualityEvaluatedCandidateCount: 1,
      },
      governance: {
        status: 'settled',
        consumedUnits: 1,
        settledMinorUnits: 5,
        critic: {
          consumedUnits: 1,
          settledMinorUnits: 3,
        },
      },
    });
    expect(governance.snapshot()).toMatchObject({
      settledMinorUnits: 5,
      consumedUnits: 1,
      consumedCriticUnits: 1,
    });
  });

  it('settles zero units when the provider cancels before any candidate starts', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'cancelled' as const,
        operationId: 'operation-a',
        reason: 'provider-cancelled-before-first-candidate',
      };
    });
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 24,
      quotaUnits: 12,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-zero-start',
      request: request(),
      port: meteredPort(start),
      governance,
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).toHaveBeenCalledTimes(1);
    expect(result.operationResult.operation).toMatchObject({
      state: 'cancelled',
      cancellation: {
        origin: 'provider',
        runtimeAbortObserved: false,
        providerCompletion: 'not-dispatched',
        settlement: 'settled-observed-units',
      },
      generationMetrics: { providerCandidateDispatchCount: 0 },
      governance: {
        status: 'settled',
        consumedUnits: 0,
        settledMinorUnits: 0,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });
  });

  it('settles only the candidate observed before a multi-candidate cancellation', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-started' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-a',
        directionId: 'direction-a',
      };
      yield {
        type: 'cancelled' as const,
        operationId: 'operation-a',
        reason: 'provider-cancelled-after-first-candidate',
      };
    });
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 24,
      quotaUnits: 12,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-one-start',
      request: requestWithCandidateCount(3),
      port: meteredPort(start),
      governance,
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(result.operationResult.operation).toMatchObject({
      state: 'cancelled',
      cancellation: {
        origin: 'provider',
        runtimeAbortObserved: false,
        providerCompletion: 'completed-before-cancel',
        settlement: 'settled-observed-units',
      },
      generationMetrics: { providerCandidateDispatchCount: 1 },
      governance: {
        status: 'settled',
        authorizedMinorUnits: 6,
        consumedUnits: 1,
        settledMinorUnits: 2,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 2,
      consumedUnits: 1,
    });
  });

  it('settles the two observed units in a partial success plus provider failure', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-started' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-a',
        directionId: 'direction-a',
      };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: 'operation-a',
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
        },
      };
      yield {
        type: 'candidate-started' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-b',
        directionId: 'direction-a',
      };
      yield {
        type: 'candidate-failed' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-b',
        directionId: 'direction-a',
        reason: 'provider-rejected-candidate',
        retryable: false,
      };
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 24,
      quotaUnits: 12,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-partial-starts',
      request: requestWithCandidateCount(3),
      port: meteredPort(start),
      governance,
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(result.operationResult.operation).toMatchObject({
      state: 'partial',
      generationMetrics: { providerCandidateDispatchCount: 2 },
      governance: {
        status: 'settled',
        authorizedMinorUnits: 6,
        consumedUnits: 2,
        settledMinorUnits: 4,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 4,
      consumedUnits: 2,
    });
  });

  it('manual retry dispatches and reserves only retryable missing slots while preserving successes', async () => {
    const workspaceRoot = await root();
    const generationRequest = requestWithCandidateCount(2);
    let round = 0;
    const start = vi.fn(async function* (
      requestForRound: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      round += 1;
      yield { type: 'accepted' as const, operationId: requestForRound.operationId };
      for (const candidate of requestForRound.candidates) {
        yield {
          type: 'candidate-started' as const,
          operationId: requestForRound.operationId,
          candidateId: candidate.candidateId,
          directionId: candidate.directionId,
        };
        if (round === 1 && candidate.candidateId === 'candidate-b') {
          yield {
            type: 'candidate-failed' as const,
            operationId: requestForRound.operationId,
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            reason: 'provider-temporarily-unavailable',
            retryable: true,
          };
          continue;
        }
        yield {
          type: 'candidate-succeeded' as const,
          operationId: requestForRound.operationId,
          receipt: {
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidate.candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: requestForRound.operationId };
    });
    const base = materializer();
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 6,
      quotaUnits: 3,
    });
    const materialize: ImageAssetMaterializationPort = {
      async materialize(input) {
        const concept = await base.materialize(input);
        return {
          ...concept,
          contentHash:
            input.receipt.candidateId === 'candidate-a'
              ? (`sha256:${'a'.repeat(64)}` as const)
              : (`sha256:${'b'.repeat(64)}` as const),
        };
      },
    };
    const first = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-first',
      request: generationRequest,
      port: meteredPort(start),
      governance,
      materializer: materialize,
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });
    expect(first.operationResult.operation).toMatchObject({
      state: 'partial',
      imageConceptIds: ['candidate-a'],
      governance: { authorizedMinorUnits: 4, consumedUnits: 2 },
    });

    const retry = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-retry',
      request: { ...generationRequest, operationId: 'operation-b' },
      port: meteredPort(start),
      governance,
      materializer: materialize,
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
      retryOfOperationId: 'operation-a',
    });

    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1]?.[0]).toMatchObject({
      plan: {
        targetCount: 1,
        batchSize: 1,
        budget: { maxCandidates: 1, maxRegenerationRounds: 1 },
      },
      candidates: [{ candidateId: 'candidate-b' }],
    });
    expect(retry.imageConcepts.map(concept => concept.id)).toEqual(['candidate-a', 'candidate-b']);
    expect(retry.operationResult.operation).toMatchObject({
      state: 'completed',
      candidateCount: 1,
      imageConceptIds: ['candidate-a', 'candidate-b'],
      failures: [],
      governance: { authorizedMinorUnits: 2, consumedUnits: 1, settledMinorUnits: 2 },
    });
    expect(governance.snapshot()).toMatchObject({
      settledMinorUnits: 6,
      consumedUnits: 3,
    });
  });

  it('commits a pre-dispatch cancellation without invoking provider capability or start', async () => {
    const workspaceRoot = await root();
    const controller = new AbortController();
    controller.abort('cancelled-before-provider-dispatch');
    const capability = vi.fn();
    const start = vi.fn();
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: request(),
      port: {
        capability,
        start,
      },
      materializer: materializer(),
      signal: controller.signal,
      maxImageBytes: 1_024,
    });

    expect(capability).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
    expect(result.operationResult.operation).toMatchObject({
      state: 'cancelled',
      reason: 'cancelled-before-provider-dispatch',
      imageConceptIds: [],
      cancellation: {
        reason: 'cancelled-before-provider-dispatch',
        origin: 'user',
        runtimeAbortObserved: true,
        providerCompletion: 'not-dispatched',
        settlement: 'not-authorized',
      },
    });
  });

  it('durably reserves and marks generating before provider dispatch, then materializes', async () => {
    const workspaceRoot = await root();
    let stateAtDispatch: string | undefined;
    const start = vi.fn(async function* () {
      stateAtDispatch = (await readDesignImageOperationArtifact(context(workspaceRoot)))
        .operations[0]?.state;
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-started' as const,
        operationId: 'operation-a',
        candidateId: 'candidate-a',
        directionId: 'direction-a',
      };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: 'operation-a',
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
          providerRequestId: 'provider-request-a',
          attemptCount: 2,
        },
      };
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: request(),
      port: availablePort(start),
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(stateAtDispatch).toBe('generating');
    expect(result).toMatchObject({
      dispatch: 'executed',
      operationResult: {
        operation: {
          state: 'completed',
          imageConceptIds: ['candidate-a'],
          providerAttempts: [
            {
              candidateId: 'candidate-a',
              outcome: 'succeeded',
              providerRequestId: 'provider-request-a',
              attemptCount: 2,
            },
          ],
          sourceApplyAllowed: false,
        },
      },
      imageConcepts: [{ id: 'candidate-a', executable: false, sourceApplyAllowed: false }],
    });
    const persisted = await readDesignImageOperationArtifact(context(workspaceRoot));
    expect(JSON.stringify(persisted)).not.toContain('/temporary/candidate-a.png');
  });

  it('does not redispatch a replayed terminal operation', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: 'operation-a',
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
        },
      };
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const input = {
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: request(),
      port: availablePort(start),
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    };
    await generateAndMaterializeDesignImages(input);
    const replay = await generateAndMaterializeDesignImages(input);

    expect(start).toHaveBeenCalledTimes(1);
    expect(replay).toMatchObject({
      dispatch: 'replayed',
      operationResult: { status: 'replayed', operation: { state: 'completed' } },
      imageConcepts: [],
    });
  });

  it('finalizes unavailable without invoking provider start or fabricating concepts', async () => {
    const workspaceRoot = await root();
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: request(),
      port: new UnavailableDesignConceptImageGenerationAdapter('provider-disabled'),
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });
    expect(result).toMatchObject({
      dispatch: 'executed',
      operationResult: {
        operation: { state: 'unavailable', reason: 'provider-disabled' },
      },
      imageConcepts: [],
    });
  });

  it('records partial materialization failure without persisting provider receipts', async () => {
    const workspaceRoot = await root();
    const start = async function* () {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      for (const candidateId of ['candidate-a', 'candidate-b']) {
        yield {
          type: 'candidate-succeeded' as const,
          operationId: 'operation-a',
          receipt: {
            candidateId,
            directionId: 'direction-a',
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: 'operation-a' };
    };
    const requestWithTwo = request();
    requestWithTwo.plan.targetCount = 2;
    requestWithTwo.plan.batchSize = 2;
    requestWithTwo.plan.budget.maxCandidates = 2;
    requestWithTwo.candidates.push({
      ...requestWithTwo.candidates[0]!,
      candidateId: 'candidate-b',
    });
    const base = materializer();
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: requestWithTwo,
      port: availablePort(start),
      materializer: {
        async materialize(input) {
          if (input.receipt.candidateId === 'candidate-b') {
            throw new Error('invalid-image-bytes');
          }
          return base.materialize(input);
        },
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });
    expect(result.operationResult.operation).toMatchObject({
      state: 'partial',
      imageConceptIds: ['candidate-a'],
      failures: [{ candidateId: 'candidate-b', retryable: false }],
    });
    expect(JSON.stringify(result.operationResult.operation)).not.toContain('temporaryAssetRef');
  });

  it('deduplicates identical durable content hashes and marks the missing slot retryable', async () => {
    const workspaceRoot = await root();
    const requestWithTwo = request();
    requestWithTwo.plan.targetCount = 2;
    requestWithTwo.plan.batchSize = 2;
    requestWithTwo.plan.budget.maxCandidates = 2;
    requestWithTwo.candidates.push({
      ...requestWithTwo.candidates[0]!,
      candidateId: 'candidate-b',
    });
    const start = vi.fn(async function* (
      generationRequest: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      yield { type: 'accepted' as const, operationId: 'operation-a' };
      for (const { candidateId } of generationRequest.candidates) {
        yield {
          type: 'candidate-succeeded' as const,
          operationId: 'operation-a',
          receipt: {
            candidateId,
            directionId: 'direction-a',
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });

    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: requestWithTwo,
      port: availablePort(start),
      materializer: materializer(),
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(result.imageConcepts).toHaveLength(1);
    expect(result.imageConcepts[0]?.generationPrompt).toMatchObject({
      profileVersion: request().promptProfileVersion,
      promptHash: request().candidates[0]?.promptHash,
    });
    expect(start).toHaveBeenCalledTimes(1);
    expect(result.operationResult.operation).toMatchObject({
      state: 'partial',
      generationMetrics: {
        initialCandidateCount: 2,
        regeneratedCandidateCount: 0,
        regenerationRounds: 0,
        providerCandidateDispatchCount: 2,
      },
      failures: [
        {
          candidateId: 'candidate-b',
          reason: expect.stringContaining('duplicate-image-content'),
          retryable: true,
        },
      ],
    });
  });

  it('regenerates only retryable missing slots once and completes within total candidate budget', async () => {
    const workspaceRoot = await root();
    const requestWithTwo = request();
    requestWithTwo.plan.targetCount = 2;
    requestWithTwo.plan.batchSize = 2;
    requestWithTwo.plan.budget.maxCandidates = 3;
    requestWithTwo.candidates.push({
      ...requestWithTwo.candidates[0]!,
      candidateId: 'candidate-b',
    });
    const start = vi.fn(async function* (
      generationRequest: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      yield { type: 'accepted' as const, operationId: generationRequest.operationId };
      for (const candidate of generationRequest.candidates) {
        yield {
          type: 'candidate-succeeded' as const,
          operationId: generationRequest.operationId,
          receipt: {
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidate.candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: generationRequest.operationId };
    });
    let candidateBCount = 0;
    const base = materializer();
    const governance = new InMemoryBoundedImageGenerationGovernance({
      maxCostMinor: 12,
      quotaUnits: 6,
    });
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-a',
      request: requestWithTwo,
      port: meteredPort(start),
      governance,
      materializer: {
        async materialize(input) {
          const concept = await base.materialize(input);
          if (input.receipt.candidateId === 'candidate-b') candidateBCount += 1;
          return {
            ...concept,
            contentHash:
              input.receipt.candidateId === 'candidate-b' && candidateBCount > 1
                ? `sha256:${'b'.repeat(64)}`
                : concept.contentHash,
          };
        },
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1]?.[0]).toMatchObject({
      plan: { targetCount: 1, batchSize: 1 },
      candidates: [
        {
          candidateId: 'candidate-b',
          prompt: expect.stringContaining('BOUNDED_REGENERATION_ROUND_1'),
        },
      ],
    });
    expect(result.imageConcepts).toHaveLength(2);
    expect(result.operationResult.operation).toMatchObject({
      state: 'completed',
      failures: [],
      generationMetrics: {
        initialCandidateCount: 2,
        regeneratedCandidateCount: 1,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 3,
      },
      governance: {
        status: 'settled',
        consumedUnits: 3,
        settledMinorUnits: 6,
      },
    });
    expect(governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 6,
      consumedUnits: 3,
    });
  });

  it('isolates a low-quality image, regenerates only its slot, and persists accepted critique', async () => {
    const workspaceRoot = await root();
    const qualityRequest = request();
    qualityRequest.plan.targetCount = 2;
    qualityRequest.plan.batchSize = 2;
    qualityRequest.plan.budget.maxCandidates = 3;
    qualityRequest.candidates.push({
      ...qualityRequest.candidates[0]!,
      candidateId: 'candidate-b',
      title: 'Candidate B',
    });
    const start = vi.fn(async function* (
      generationRequest: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      yield { type: 'accepted' as const, operationId: generationRequest.operationId };
      for (const candidate of generationRequest.candidates) {
        yield {
          type: 'candidate-succeeded' as const,
          operationId: generationRequest.operationId,
          receipt: {
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidate.candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: generationRequest.operationId };
    });
    let candidateBMaterializations = 0;
    let candidateBCritiques = 0;
    const discarded = vi.fn(async () => undefined);
    const base = materializer();
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-quality',
      request: qualityRequest,
      port: availablePort(start),
      materializer: {
        async materialize(input) {
          const concept = await base.materialize(input);
          if (concept.id === 'candidate-b') candidateBMaterializations += 1;
          const hashSeed =
            concept.id === 'candidate-a' ? 'a' : candidateBMaterializations === 1 ? 'b' : 'c';
          return { ...concept, contentHash: `sha256:${hashSeed.repeat(64)}` };
        },
        discard: discarded,
      },
      qualityCritic: {
        async capability() {
          return {
            status: 'available',
            providerId: 'quality-provider',
            modelId: 'quality-model',
            supportsAbort: true,
          };
        },
        async critique({ concept }) {
          if (concept.id === 'candidate-b') candidateBCritiques += 1;
          const rejected = concept.id === 'candidate-b' && candidateBCritiques === 1;
          return {
            providerId: 'quality-provider',
            modelId: 'quality-model',
            scores: {
              requestFit: rejected ? 40 : 85,
              visualDistinctiveness: rejected ? 45 : 80,
              legibility: 78,
              accessibility: 75,
              dataFidelity: rejected ? 55 : 90,
              implementationFeasibility: 72,
            },
            findings: [rejected ? 'The chart no longer preserves the source data.' : 'Strong fit.'],
            regenerationGuidance: rejected
              ? 'Preserve every source correlation value and use a distinct chart grammar.'
              : 'Preserve the current hierarchy.',
          };
        },
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1]?.[0].candidates[0]?.prompt).toContain('image-quality-rejected');
    expect(discarded).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: expect.stringContaining('image-quality-rejected'),
      }),
    );
    expect(result.imageConcepts).toHaveLength(2);
    expect(result.imageConcepts.every(concept => concept.critique?.quality)).toBe(true);
    expect(result.operationResult.operation).toMatchObject({
      state: 'completed',
      failures: [],
      generationMetrics: {
        initialCandidateCount: 2,
        regeneratedCandidateCount: 1,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 3,
        qualityEvaluatedCandidateCount: 3,
        qualityRejectedCandidateCount: 1,
        qualityCritiqueFailureCount: 0,
      },
    });
  });

  it('fails closed when an available critic cannot produce quality evidence', async () => {
    const workspaceRoot = await root();
    const start = vi.fn(async function* (
      generationRequest: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      yield { type: 'accepted' as const, operationId: generationRequest.operationId };
      for (const candidate of generationRequest.candidates) {
        yield {
          type: 'candidate-succeeded' as const,
          operationId: generationRequest.operationId,
          receipt: {
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            providerId: 'provider-a',
            modelId: 'model-a',
            temporaryAssetRef: `/temporary/${candidate.candidateId}.png`,
            mimeType: 'image/png' as const,
          },
        };
      }
      yield { type: 'completed' as const, operationId: generationRequest.operationId };
    });
    const discarded = vi.fn(async () => undefined);
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-quality-failure',
      request: request(),
      port: availablePort(start),
      materializer: { ...materializer(), discard: discarded },
      qualityCritic: {
        async capability() {
          return {
            status: 'available',
            providerId: 'quality-provider',
            modelId: 'quality-model',
            supportsAbort: true,
          };
        },
        async critique() {
          throw new Error('vision-response-malformed');
        },
      },
      signal: new AbortController().signal,
      maxImageBytes: 1_024,
    });

    expect(start).toHaveBeenCalledTimes(2);
    expect(discarded).toHaveBeenCalledTimes(2);
    expect(result.imageConcepts).toEqual([]);
    expect(result.operationResult.operation).toMatchObject({
      state: 'failed',
      failures: [
        {
          candidateId: 'candidate-a',
          reason: 'image-quality-critic-failed:vision-response-malformed',
          retryable: true,
        },
      ],
      generationMetrics: {
        initialCandidateCount: 1,
        regeneratedCandidateCount: 1,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 2,
        qualityEvaluatedCandidateCount: 0,
        qualityRejectedCandidateCount: 0,
        qualityCritiqueFailureCount: 2,
      },
    });
  });

  it('lets cancellation win over a critic error and skips regeneration', async () => {
    const workspaceRoot = await root();
    const controller = new AbortController();
    const start = vi.fn(async function* (
      generationRequest: Parameters<DesignConceptImageGenerationPort['start']>[0],
    ) {
      yield { type: 'accepted' as const, operationId: generationRequest.operationId };
      yield {
        type: 'candidate-succeeded' as const,
        operationId: generationRequest.operationId,
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'provider-a',
          modelId: 'model-a',
          temporaryAssetRef: '/temporary/candidate-a.png',
          mimeType: 'image/png' as const,
        },
      };
      yield { type: 'completed' as const, operationId: generationRequest.operationId };
    });
    const discarded = vi.fn(async () => undefined);
    const result = await generateAndMaterializeDesignImages({
      ...context(workspaceRoot),
      idempotencyKey: 'image-key-quality-cancelled',
      request: request(),
      port: availablePort(start),
      materializer: { ...materializer(), discard: discarded },
      qualityCritic: {
        async capability() {
          return {
            status: 'available',
            providerId: 'quality-provider',
            modelId: 'quality-model',
            supportsAbort: true,
          };
        },
        async critique() {
          controller.abort('cancelled-during-quality-critic');
          throw new Error('critic-observed-abort');
        },
      },
      signal: controller.signal,
      maxImageBytes: 1_024,
    });

    expect(start).toHaveBeenCalledTimes(1);
    expect(discarded).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'cancelled-during-quality-critic' }),
    );
    expect(result.imageConcepts).toEqual([]);
    expect(result.operationResult.operation).toMatchObject({
      state: 'cancelled',
      reason: 'cancelled-during-quality-critic',
      failures: [],
      generationMetrics: {
        regeneratedCandidateCount: 0,
        regenerationRounds: 0,
        qualityEvaluatedCandidateCount: 0,
        qualityRejectedCandidateCount: 0,
        qualityCritiqueFailureCount: 0,
      },
    });
  });
});

function availablePort(
  start: DesignConceptImageGenerationPort['start'],
): DesignConceptImageGenerationPort {
  return {
    async capability() {
      return {
        status: 'available',
        providerId: 'provider-a',
        modelIds: ['model-a'],
        mimeTypes: ['image/png'],
        aspectRatios: ['16:10'],
        maxBatchSize: 12,
        supportsAbort: true,
        supportsSeed: false,
      };
    },
    start,
  };
}

function meteredPort(
  start: DesignConceptImageGenerationPort['start'],
): DesignConceptImageGenerationPort {
  const port = availablePort(start);
  const capability = port.capability;
  port.capability = async () => ({
    ...(await capability()),
    billing: {
      mode: 'metered',
      currency: 'USD',
      estimatedMinorUnitsPerImage: 2,
    },
  });
  return port;
}

function materializer(): ImageAssetMaterializationPort {
  return {
    async materialize(input) {
      return {
        kind: 'image-concept',
        id: input.receipt.candidateId,
        directionId: input.receipt.directionId,
        title: input.title,
        rationale: input.rationale,
        altDescription: input.altDescription,
        artifactRef: `image-concepts/${input.receipt.candidateId}.png`,
        mimeType: 'image/png',
        width: 1280,
        height: 800,
        aspectRatio: '16:10',
        contentHash: `sha256:${'a'.repeat(64)}`,
        origin: {
          kind: 'provider',
          providerId: input.receipt.providerId,
          modelId: input.receipt.modelId,
          promptProfileVersion: input.promptProfileVersion,
        },
        executable: false,
        sourceApplyAllowed: false,
      };
    },
  };
}

function context(workspaceRoot: string) {
  return { workspaceRoot, runId: 'run-a', appId: 'agent-runtime-observer' };
}

async function root(): Promise<string> {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'image-orchestrator-'));
  roots.push(workspaceRoot);
  return workspaceRoot;
}

function request() {
  return {
    operationId: 'operation-a',
    requestId: 'request-a',
    promptProfileVersion: 'design-editor/image-concept-prompt/v1',
    brief: {
      schemaVersion: 'design-editor/ideation-brief/v1' as const,
      request: 'Change the correlation graph shape.',
      preserve: ['correlation values'],
      change: ['chart grammar'],
      avoid: ['invented data'],
    },
    directions: [
      {
        id: 'direction-a',
        family: 'core' as const,
        axes: ['layout-composition' as const],
        hypothesis: 'Improve comparison',
        promptIntent: 'Create a clearer comparison layout',
        feasibility: 'reference-only' as const,
      },
    ],
    plan: {
      promptProfileVersion: 'design-editor/ideation/v2',
      targetCount: 1,
      batchSize: 1,
      directions: [
        {
          id: 'direction-a',
          family: 'core' as const,
          axes: ['layout-composition' as const],
          hypothesis: 'Improve comparison',
          promptIntent: 'Create a clearer comparison layout',
          feasibility: 'reference-only' as const,
        },
      ],
      imageSpec: {
        purpose: 'work-reference' as const,
        aspectRatios: ['16:10'],
        minLongEdge: 1280,
      },
      budget: { maxCandidates: 12, maxRegenerationRounds: 1 as const },
    },
    candidates: [
      {
        candidateId: 'candidate-a',
        directionId: 'direction-a',
        title: 'Candidate A',
        rationale: 'Explore comparison.',
        altDescription: 'A comparison layout concept.',
        prompt: 'Generate a comparison layout.',
        promptHash: `sha256:${'a'.repeat(64)}` as const,
        size: '1536x1024' as const,
      },
    ],
  };
}

function requestWithCandidateCount(count: number) {
  const generationRequest = request();
  generationRequest.plan.targetCount = count;
  generationRequest.plan.batchSize = count;
  generationRequest.plan.budget.maxCandidates = count;
  generationRequest.candidates = Array.from({ length: count }, (_, index) => ({
    ...generationRequest.candidates[0]!,
    candidateId: `candidate-${String.fromCharCode(97 + index)}`,
  }));
  return generationRequest;
}
