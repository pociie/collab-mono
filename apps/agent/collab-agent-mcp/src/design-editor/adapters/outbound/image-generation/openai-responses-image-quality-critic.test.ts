import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DesignImageQualityCriticPort } from '../../../design-image-quality-critic-port.js';
import {
  configuredOpenAIImageQualityCriticPort,
  OpenAIResponsesImageQualityCriticAdapter,
} from './openai-responses-image-quality-critic.js';

const roots: string[] = [];
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);
const PNG_1X1_HASH = `sha256:${createHash('sha256').update(PNG_1X1).digest('hex')}`;

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('OpenAI Responses image quality critic adapter', () => {
  it('stays explicitly unavailable until provider, model, and credentials are opted in', async () => {
    const capability = await configuredOpenAIImageQualityCriticPort({
      artifactRoot: '/unused',
      env: {},
    }).capability();
    expect(capability).toMatchObject({
      status: 'unavailable',
      reason: expect.stringContaining('not-configured'),
    });

    const incomplete = await configuredOpenAIImageQualityCriticPort({
      artifactRoot: '/unused',
      env: { COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: 'openai' },
    }).capability();
    expect(incomplete).toMatchObject({
      status: 'unavailable',
      reason: expect.stringContaining('incomplete'),
    });
  });

  it('sends a contained image as high-detail input and parses strict structured output', async () => {
    const artifactRoot = await fixtureRoot();
    let capturedInit: RequestInit | undefined;
    const fetchFn = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      capturedInit = init;
      return responseWithObservation();
    }) as unknown as typeof fetch;
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'secret-test-key',
      model: 'explicit-vision-model',
      artifactRoot,
      fetchFn,
      estimatedMinorUnitsPerEvaluation: 7,
    });
    const onEvaluationStarted = vi.fn(async () => {
      expect(fetchFn).not.toHaveBeenCalled();
    });

    const result = await adapter.critique(
      critiqueInput(),
      new AbortController().signal,
      onEvaluationStarted,
    );
    const body = JSON.parse(String(capturedInit?.body)) as {
      store: boolean;
      input: Array<{ content: Array<Record<string, unknown>> }>;
      text: { format: Record<string, unknown> };
    };

    expect(result).toMatchObject({
      providerId: 'openai-responses-vision',
      modelId: 'explicit-vision-model',
      scores: { requestFit: 82, dataFidelity: 88 },
    });
    await expect(adapter.capability()).resolves.toMatchObject({
      billing: {
        mode: 'metered',
        currency: 'USD',
        estimatedMinorUnitsPerEvaluation: 7,
      },
    });
    expect(onEvaluationStarted).toHaveBeenCalledTimes(1);
    expect(capturedInit?.headers).toMatchObject({
      authorization: 'Bearer secret-test-key',
    });
    expect(body.store).toBe(false);
    expect(body.input[0]?.content[1]).toMatchObject({
      type: 'input_image',
      detail: 'high',
      image_url: expect.stringMatching(/^data:image\/png;base64,/u),
    });
    expect(body.text.format).toMatchObject({
      type: 'json_schema',
      strict: true,
      name: 'design_image_quality_critique',
    });
  });

  it('rejects traversal before dispatch and surfaces model refusal', async () => {
    const artifactRoot = await fixtureRoot();
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        status: 'completed',
        output: [
          {
            type: 'message',
            content: [{ type: 'refusal', refusal: 'Unable to evaluate this image.' }],
          },
        ],
      }),
    ) as unknown as typeof fetch;
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'key',
      model: 'model',
      artifactRoot,
      fetchFn,
    });
    const onEvaluationStarted = vi.fn(async () => undefined);

    await expect(
      adapter.critique(
        {
          ...critiqueInput(),
          concept: { ...critiqueInput().concept, artifactRef: '../escape.png' },
        },
        new AbortController().signal,
        onEvaluationStarted,
      ),
    ).rejects.toThrow('escapes');
    expect(fetchFn).not.toHaveBeenCalled();
    expect(onEvaluationStarted).not.toHaveBeenCalled();

    await expect(
      adapter.critique(critiqueInput(), new AbortController().signal, onEvaluationStarted),
    ).rejects.toThrow('refused');
    expect(onEvaluationStarted).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['content hash', { contentHash: `sha256:${'a'.repeat(64)}` }],
    ['dimensions', { width: 2 }],
    ['MIME', { mimeType: 'image/jpeg' as const }],
  ])('rejects %s metadata drift before provider dispatch', async (_label, override) => {
    const artifactRoot = await fixtureRoot();
    const fetchFn = vi.fn(async () => responseWithObservation()) as unknown as typeof fetch;
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'key',
      model: 'model',
      artifactRoot,
      fetchFn,
    });

    await expect(
      adapter.critique(
        {
          ...critiqueInput(),
          concept: { ...critiqueInput().concept, ...override },
        },
        new AbortController().signal,
      ),
    ).rejects.toThrow(/mismatch/u);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('honors cancellation before reading or dispatching the artifact', async () => {
    const artifactRoot = await fixtureRoot();
    const fetchFn = vi.fn(async () => responseWithObservation()) as unknown as typeof fetch;
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'key',
      model: 'model',
      artifactRoot,
      fetchFn,
    });
    const controller = new AbortController();
    controller.abort('cancel-quality-check');

    await expect(adapter.critique(critiqueInput(), controller.signal)).rejects.toThrow(
      'cancel-quality-check',
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('retries only transient HTTP failures within the bounded attempt count', async () => {
    const artifactRoot = await fixtureRoot();
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(responseWithObservation()) as unknown as typeof fetch;
    const retryDelay = vi.fn(async () => undefined);
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'key',
      model: 'model',
      artifactRoot,
      fetchFn,
      retryDelay,
    });

    await expect(
      adapter.critique(critiqueInput(), new AbortController().signal),
    ).resolves.toMatchObject({ modelId: 'model' });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(retryDelay).toHaveBeenCalledTimes(1);
  });

  it('retries fetch timeout and exposes a redacted typed terminal failure', async () => {
    const artifactRoot = await fixtureRoot();
    const timeout = new DOMException('provider socket detail', 'TimeoutError');
    const fetchFn = vi.fn().mockRejectedValue(timeout) as unknown as typeof fetch;
    const retryDelay = vi.fn(async () => undefined);
    const adapter = new OpenAIResponsesImageQualityCriticAdapter({
      apiKey: 'key',
      model: 'model',
      artifactRoot,
      fetchFn,
      retryDelay,
    });

    let failure: (Error & { failureCode?: string; attemptCount?: number }) | undefined;
    try {
      await adapter.critique(critiqueInput(), new AbortController().signal);
    } catch (error) {
      failure = error as Error & { failureCode?: string; attemptCount?: number };
    }

    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(retryDelay).toHaveBeenCalledTimes(2);
    expect(failure).toMatchObject({
      name: 'QualityCriticNetworkError',
      failureCode: 'provider-network-timeout',
      attemptCount: 3,
      message: 'image quality critic provider-network-timeout at attempt 3',
    });
    expect(failure?.message).not.toContain('provider socket detail');
  });
});

async function fixtureRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'quality-critic-'));
  roots.push(root);
  await mkdir(join(root, 'image-concepts'));
  await writeFile(join(root, 'image-concepts', 'concept-a.png'), PNG_1X1);
  return root;
}

function critiqueInput(): Parameters<DesignImageQualityCriticPort['critique']>[0] {
  return {
    brief: {
      schemaVersion: 'design-editor/ideation-brief/v1',
      request: 'Change the correlation graph shape.',
      preserve: ['correlation values'],
      change: ['chart grammar'],
      avoid: ['invented data'],
    },
    direction: {
      id: 'direction-a',
      family: 'core',
      axes: ['visual-metaphor-chart-grammar'],
      hypothesis: 'Use a more legible chart grammar.',
      promptIntent: 'Explore a chart redesign.',
      feasibility: 'reference-only',
    },
    concept: {
      kind: 'image-concept',
      id: 'concept-a',
      directionId: 'direction-a',
      title: 'Concept A',
      rationale: 'Explore chart grammar.',
      altDescription: 'A chart redesign.',
      artifactRef: 'image-concepts/concept-a.png',
      mimeType: 'image/png',
      width: 1,
      height: 1,
      aspectRatio: '1:1',
      contentHash: PNG_1X1_HASH,
      origin: {
        kind: 'provider',
        providerId: 'image-provider',
        modelId: 'image-model',
        promptProfileVersion: 'design-editor/image-concept-prompt/v1',
      },
      executable: false,
      sourceApplyAllowed: false,
    },
  };
}

function responseWithObservation(): Response {
  return jsonResponse({
    status: 'completed',
    output: [
      {
        type: 'message',
        content: [
          {
            type: 'output_text',
            text: JSON.stringify({
              scores: {
                requestFit: 82,
                visualDistinctiveness: 78,
                legibility: 80,
                accessibility: 74,
                dataFidelity: 88,
                implementationFeasibility: 72,
              },
              findings: ['The chart hierarchy remains legible.'],
              regenerationGuidance: 'Preserve the hierarchy and improve contrast.',
            }),
          },
        ],
      },
    ],
  });
}

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}
