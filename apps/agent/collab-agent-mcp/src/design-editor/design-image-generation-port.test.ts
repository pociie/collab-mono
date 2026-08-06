import { describe, expect, it, vi } from 'vitest';
import type {
  DesignConceptImageGenerationEvent,
  DesignConceptImageGenerationPort,
  ImageGenerationCapability,
} from './design-image-generation-port.js';
import {
  reduceImageGenerationEvent,
  runDesignConceptImageGeneration,
  UnavailableDesignConceptImageGenerationAdapter,
} from './design-image-generation-port.js';

describe('design image generation port', () => {
  it('reports unavailable without invoking start or fabricating image receipts', async () => {
    const result = await runDesignConceptImageGeneration({
      port: new UnavailableDesignConceptImageGenerationAdapter('not-configured'),
      request: request(),
      signal: new AbortController().signal,
    });
    expect(result).toMatchObject({
      state: 'unavailable',
      terminal: true,
      succeededReceipts: [],
      reason: 'not-configured',
    });
  });

  it('projects partial success, retryable failure, and terminal completion', async () => {
    const result = await runDesignConceptImageGeneration({
      port: eventPort([
        { type: 'accepted', operationId: 'operation-a' },
        {
          type: 'candidate-started',
          operationId: 'operation-a',
          candidateId: 'candidate-a',
          directionId: 'direction-a',
        },
        {
          type: 'candidate-succeeded',
          operationId: 'operation-a',
          receipt: {
            candidateId: 'candidate-a',
            directionId: 'direction-a',
            providerId: 'provider',
            modelId: 'model',
            temporaryAssetRef: 'temporary://candidate-a',
            mimeType: 'image/png',
          },
        },
        {
          type: 'candidate-failed',
          operationId: 'operation-a',
          candidateId: 'candidate-b',
          directionId: 'direction-b',
          reason: 'rate-limited',
          retryable: true,
        },
        { type: 'completed', operationId: 'operation-a' },
      ]),
      request: request(),
      signal: new AbortController().signal,
    });
    expect(result).toMatchObject({
      state: 'completed',
      terminal: true,
      startedCandidateIds: ['candidate-a', 'candidate-b'],
      succeededReceipts: [{ candidateId: 'candidate-a' }],
      failures: [{ candidateId: 'candidate-b', retryable: true }],
    });
  });

  it('keeps cancellation terminal and ignores late provider completion', () => {
    const base = {
      operationId: 'operation-a',
      state: 'generating' as const,
      terminal: false,
      accepted: true,
      startedCandidateIds: [],
      succeededReceipts: [],
      failures: [],
      ignoredLateEventCount: 0,
    };
    const cancelled = reduceImageGenerationEvent(base, {
      type: 'cancelled',
      operationId: 'operation-a',
      reason: 'user-cancelled',
    });
    const late = reduceImageGenerationEvent(cancelled, {
      type: 'completed',
      operationId: 'operation-a',
    });
    expect(late).toMatchObject({
      state: 'cancelled',
      terminal: true,
      ignoredLateEventCount: 1,
    });
  });

  it('fails closed when a request exceeds provider batch limits', async () => {
    const result = await runDesignConceptImageGeneration({
      port: eventPort([], { maxBatchSize: 4 }),
      request: request({ targetCount: 6 }),
      signal: new AbortController().signal,
    });
    expect(result).toMatchObject({ state: 'failed', terminal: true });
    expect(result.reason).toContain('exceeds provider limit');
  });

  it('does not dispatch pixel-conditioned follow-up to a text-only provider', async () => {
    const start = vi.fn(async function* () {
      yield { type: 'completed' as const, operationId: 'operation-a' };
    });
    const port = eventPort([]);
    port.start = start;
    const conditioned = request();
    conditioned.candidates[0]!.conditioningReferences = [conditioningReference()];
    const result = await runDesignConceptImageGeneration({
      port,
      request: conditioned,
      signal: new AbortController().signal,
    });

    expect(start).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      state: 'unavailable',
      reason: expect.stringContaining('image-conditioning-unsupported'),
    });
  });

  it('passes a bounded content-addressed reference to a capable fake provider', async () => {
    const start = vi.fn(async function* (providerRequest: ReturnType<typeof request>) {
      expect(providerRequest.candidates[0]?.conditioningReferences).toEqual([
        conditioningReference(),
      ]);
      yield { type: 'completed' as const, operationId: providerRequest.operationId };
    });
    const port = eventPort([], {
      conditioning: {
        mode: 'reference-image',
        mimeTypes: ['image/png'],
        maxReferenceImages: 1,
        maxReferenceBytes: 1_024,
      },
    });
    port.start = start;
    const conditioned = request();
    conditioned.candidates[0]!.conditioningReferences = [conditioningReference()];
    await runDesignConceptImageGeneration({
      port,
      request: conditioned,
      signal: new AbortController().signal,
    });
    expect(start).toHaveBeenCalledTimes(1);
  });
});

function conditioningReference() {
  return {
    artifactRef: 'image-concepts/reference.png',
    contentHash: `sha256:${'b'.repeat(64)}` as const,
    mimeType: 'image/png' as const,
    width: 1280,
    height: 800,
    byteLength: 512,
  };
}

function eventPort(
  events: DesignConceptImageGenerationEvent[],
  overrides: Partial<ImageGenerationCapability> = {},
): DesignConceptImageGenerationPort {
  return {
    async capability() {
      return {
        status: 'available',
        providerId: 'provider',
        modelIds: ['model'],
        mimeTypes: ['image/png'],
        aspectRatios: ['16:10'],
        maxBatchSize: 12,
        supportsAbort: true,
        supportsSeed: true,
        ...overrides,
      };
    },
    async *start() {
      yield* events;
    },
  };
}

function request(overrides: { targetCount?: number } = {}) {
  const targetCount = overrides.targetCount ?? 4;
  return {
    operationId: 'operation-a',
    requestId: 'request-a',
    promptProfileVersion: 'design-editor/ideation/v2',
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
      targetCount,
      batchSize: targetCount,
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
    candidates: Array.from({ length: targetCount }, (_, index) => ({
      candidateId: `candidate-${index + 1}`,
      directionId: 'direction-a',
      title: `Candidate ${index + 1}`,
      rationale: 'Create a clearer comparison layout',
      altDescription: 'A clearer comparison layout.',
      prompt: 'Create a clearer comparison layout.',
      promptHash: `sha256:${'a'.repeat(64)}` as const,
      size: '1536x1024' as const,
      conditioningReferences: undefined as ReturnType<typeof conditioningReference>[] | undefined,
    })),
  };
}
