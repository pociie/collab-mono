import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runDesignConceptImageGeneration } from '../../../design-image-generation-port.js';
import {
  configuredOpenAIImageGenerationPort,
  FileSystemImageAssetMaterializationAdapter,
  FileSystemReferenceImageAssetStore,
  FileSystemTemporaryImageAssetStore,
  OpenAIImagesHttpAdapter,
} from './openai-images-http-adapter.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('OpenAI images HTTP adapter', () => {
  it('is disabled by default and requires an explicit provider, key, and model', async () => {
    const root = await temporaryRoot();
    const disabled = configuredOpenAIImageGenerationPort({
      env: {},
      stagingRoot: join(root, 'staging'),
    });
    expect(await disabled.capability()).toMatchObject({
      status: 'unavailable',
      reason: expect.stringContaining('opt in'),
    });

    const incomplete = configuredOpenAIImageGenerationPort({
      env: { COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai' },
      stagingRoot: join(root, 'staging'),
    });
    expect(await incomplete.capability()).toMatchObject({
      status: 'unavailable',
      reason: expect.stringContaining('OPENAI_API_KEY'),
    });
  });

  it('retries a transient response, stages decoded PNG bytes, and never returns base64', async () => {
    const root = await temporaryRoot();
    const png = pngBytes(640, 400);
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response('', { status: 429, headers: { 'x-request-id': 'provider-request-1' } }),
      )
      .mockResolvedValueOnce(
        Response.json(
          { data: [{ b64_json: Buffer.from(png).toString('base64') }] },
          { headers: { 'x-request-id': 'provider-request-2' } },
        ),
      );
    const port = new OpenAIImagesHttpAdapter({
      apiKey: 'test-key',
      model: 'test-image-model',
      temporaryAssets: new FileSystemTemporaryImageAssetStore(join(root, 'staging')),
      fetchFn,
      retryDelay: async () => undefined,
    });

    const projection = await runDesignConceptImageGeneration({
      port,
      request: request(),
      signal: new AbortController().signal,
    });

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(projection).toMatchObject({
      state: 'completed',
      succeededReceipts: [
        {
          candidateId: 'candidate-a',
          providerId: 'openai-images',
          modelId: 'test-image-model',
          mimeType: 'image/png',
          providerRequestId: 'provider-request-2',
          attemptCount: 2,
        },
      ],
    });
    const receipt = projection.succeededReceipts[0]!;
    expect(receipt).not.toHaveProperty('b64_json');
    expect(await readFile(receipt.temporaryAssetRef)).toEqual(Buffer.from(png));
    const requestBody = JSON.parse(String(fetchFn.mock.calls[1]?.[1]?.body)) as {
      model: string;
      output_format: string;
    };
    expect(requestBody).toMatchObject({
      model: 'test-image-model',
      output_format: 'png',
    });
  });

  it('retries fetch rejection and persists a typed bounded network failure', async () => {
    const root = await temporaryRoot();
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError('fetch failed: internal endpoint detail'));
    const retryDelay = vi.fn(async () => undefined);
    const port = new OpenAIImagesHttpAdapter({
      apiKey: 'test-key',
      model: 'test-image-model',
      temporaryAssets: new FileSystemTemporaryImageAssetStore(join(root, 'staging')),
      fetchFn,
      retryDelay,
    });

    const projection = await runDesignConceptImageGeneration({
      port,
      request: request(),
      signal: new AbortController().signal,
    });

    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(retryDelay).toHaveBeenCalledTimes(2);
    expect(projection).toMatchObject({
      state: 'failed',
      succeededReceipts: [],
      failures: [
        {
          retryable: true,
          reason: 'image provider network request was unavailable',
          failureCode: 'provider-network-unavailable',
          attemptCount: 3,
        },
      ],
    });
    expect(JSON.stringify(projection)).not.toContain('internal endpoint detail');
  });

  it('classifies non-transient HTTP failure without retrying or fabricating a receipt', async () => {
    const root = await temporaryRoot();
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('', {
        status: 400,
        headers: { 'x-request-id': 'provider-request-failed' },
      }),
    );
    const port = new OpenAIImagesHttpAdapter({
      apiKey: 'test-key',
      model: 'test-image-model',
      temporaryAssets: new FileSystemTemporaryImageAssetStore(join(root, 'staging')),
      fetchFn,
    });

    const projection = await runDesignConceptImageGeneration({
      port,
      request: request(),
      signal: new AbortController().signal,
    });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(projection).toMatchObject({
      state: 'failed',
      succeededReceipts: [],
      failures: [
        {
          retryable: false,
          reason: expect.stringContaining('HTTP 400'),
          failureCode: 'http-400',
          providerRequestId: 'provider-request-failed',
          attemptCount: 1,
        },
      ],
    });
  });

  it('sends verified content-addressed PNG references to the image edits endpoint', async () => {
    const root = await temporaryRoot();
    const referenceBytes = pngBytes(1280, 800);
    const referencePath = join(root, 'image-concepts', 'reference.png');
    await mkdir(join(root, 'image-concepts'), { recursive: true });
    await writeFile(referencePath, referenceBytes);
    const output = pngBytes(1536, 1024);
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ data: [{ b64_json: Buffer.from(output).toString('base64') }] }),
      );
    const port = new OpenAIImagesHttpAdapter({
      apiKey: 'test-key',
      model: 'test-image-model',
      temporaryAssets: new FileSystemTemporaryImageAssetStore(join(root, 'staging')),
      referenceAssets: new FileSystemReferenceImageAssetStore(root),
      endpoint: 'https://provider.test/v1/images/generations',
      editEndpoint: 'https://provider.test/v1/images/edits',
      fetchFn,
    });
    const conditioned = request();
    conditioned.candidates[0]!.conditioningReferences = [conditioningReference(referenceBytes)];

    expect(await port.capability()).toMatchObject({
      conditioning: {
        mode: 'reference-image',
        mimeTypes: ['image/png'],
        maxReferenceImages: 4,
      },
    });
    const projection = await runDesignConceptImageGeneration({
      port,
      request: conditioned,
      signal: new AbortController().signal,
    });

    expect(projection.state).toBe('completed');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0]?.[0]).toBe('https://provider.test/v1/images/edits');
    const init = fetchFn.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).has('content-type')).toBe(false);
    const form = init?.body as FormData;
    expect(form.get('model')).toBe('test-image-model');
    expect(form.get('prompt')).toBe('Generate a comparison layout.');
    expect(form.get('size')).toBe('1536x1024');
    const image = form.getAll('image[]')[0];
    expect(image).toBeInstanceOf(Blob);
    expect(Buffer.from(await (image as Blob).arrayBuffer())).toEqual(Buffer.from(referenceBytes));
  });

  it('fails before provider dispatch when a conditioning reference hash is stale', async () => {
    const root = await temporaryRoot();
    const referenceBytes = pngBytes(1280, 800);
    await writeFile(join(root, 'reference.png'), referenceBytes);
    const fetchFn = vi.fn<typeof fetch>();
    const port = new OpenAIImagesHttpAdapter({
      apiKey: 'test-key',
      model: 'test-image-model',
      temporaryAssets: new FileSystemTemporaryImageAssetStore(join(root, 'staging')),
      referenceAssets: new FileSystemReferenceImageAssetStore(root),
      fetchFn,
    });
    const conditioned = request();
    conditioned.candidates[0]!.conditioningReferences = [
      {
        ...conditioningReference(referenceBytes),
        artifactRef: 'reference.png',
        contentHash: `sha256:${'f'.repeat(64)}`,
      },
    ];

    const projection = await runDesignConceptImageGeneration({
      port,
      request: conditioned,
      signal: new AbortController().signal,
    });

    expect(fetchFn).not.toHaveBeenCalled();
    expect(projection).toMatchObject({
      state: 'failed',
      failures: [
        {
          candidateId: 'candidate-a',
          retryable: false,
          reason: expect.stringContaining('content hash'),
        },
      ],
    });
  });

  it('rejects a conditioning reference whose contained path is a symlink escape', async () => {
    const root = await temporaryRoot();
    const outside = await temporaryRoot();
    const referenceBytes = pngBytes(1280, 800);
    const outsidePath = join(outside, 'outside.png');
    await writeFile(outsidePath, referenceBytes);
    await symlink(outsidePath, join(root, 'linked.png'));
    const store = new FileSystemReferenceImageAssetStore(root);

    await expect(
      store.read({
        ...conditioningReference(referenceBytes),
        artifactRef: 'linked.png',
      }),
    ).rejects.toThrow('outside the configured root');
  });

  it('materializes only contained, bounded PNG assets with dimensions and a content hash', async () => {
    const root = await temporaryRoot();
    const stagingRoot = join(root, 'staging');
    const artifactRoot = join(root, 'artifact', 'image-concepts');
    const temporaryAssetRef = await new FileSystemTemporaryImageAssetStore(stagingRoot).stage({
      candidateId: 'candidate-a',
      bytes: pngBytes(1280, 800),
      mimeType: 'image/png',
    });
    const materializer = new FileSystemImageAssetMaterializationAdapter({
      stagingRoot,
      artifactRoot,
      artifactRefPrefix: 'image-concepts',
    });

    const concept = await materializer.materialize({
      receipt: {
        candidateId: 'candidate-a',
        directionId: 'direction-a',
        providerId: 'openai-images',
        modelId: 'test-image-model',
        temporaryAssetRef,
        mimeType: 'image/png',
      },
      requestId: 'request-a',
      promptProfileVersion: 'design-editor/image-concept-prompt/v1',
      title: 'Scatter exploration',
      rationale: 'Show distribution.',
      altDescription: 'A scatter chart UI exploration.',
      maxBytes: 1_024,
    });

    expect(concept).toMatchObject({
      kind: 'image-concept',
      width: 1280,
      height: 800,
      executable: false,
      sourceApplyAllowed: false,
      contentHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      artifactRef: expect.stringMatching(/^image-concepts\//u),
    });
    await expect(stat(temporaryAssetRef)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(readFile(join(root, 'artifact', concept.artifactRef))).resolves.toEqual(
      Buffer.from(pngBytes(1280, 800)),
    );
  });

  it('rejects a temporary receipt outside the configured staging root', async () => {
    const root = await temporaryRoot();
    const outside = join(root, 'outside.png');
    const materializer = new FileSystemImageAssetMaterializationAdapter({
      stagingRoot: join(root, 'staging'),
      artifactRoot: join(root, 'artifact'),
      artifactRefPrefix: 'image-concepts',
    });
    await expect(
      materializer.materialize({
        receipt: {
          candidateId: 'candidate-a',
          directionId: 'direction-a',
          providerId: 'openai-images',
          modelId: 'test-image-model',
          temporaryAssetRef: outside,
          mimeType: 'image/png',
        },
        requestId: 'request-a',
        promptProfileVersion: 'design-editor/image-concept-prompt/v1',
        title: 'Title',
        rationale: 'Rationale',
        altDescription: 'Description',
        maxBytes: 1_024,
      }),
    ).rejects.toThrow('outside the configured root');
  });
});

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'openai-image-adapter-'));
  roots.push(root);
  return root;
}

function request() {
  return {
    operationId: 'operation-a',
    requestId: 'request-a',
    promptProfileVersion: 'design-editor/image-concept-prompt/v1',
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
        conditioningReferences: undefined as ReturnType<typeof conditioningReference>[] | undefined,
      },
    ],
  };
}

function pngBytes(width: number, height: number): Uint8Array {
  const bytes = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'ascii');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

function conditioningReference(bytes: Uint8Array) {
  return {
    artifactRef: 'image-concepts/reference.png',
    contentHash: `sha256:${createHash('sha256').update(bytes).digest('hex')}` as const,
    mimeType: 'image/png' as const,
    width: 1280,
    height: 800,
    byteLength: bytes.byteLength,
  };
}
