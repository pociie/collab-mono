import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import type {
  DesignConceptImageGenerationEvent,
  DesignConceptImageGenerationPort,
  ImageAssetMaterializationPort,
  ImageGenerationCapability,
  ImageProviderReceipt,
} from '../../../design-image-generation-port.js';
import { UnavailableDesignConceptImageGenerationAdapter } from '../../../design-image-generation-port.js';
import type { DesignImageConcept } from '../../../design-concept-contracts.js';
import { pngPerceptualDHash } from './png-perceptual-hash.js';

const OPENAI_IMAGES_ENDPOINT = 'https://api.openai.com/v1/images/generations';
const OPENAI_IMAGE_EDITS_ENDPOINT = 'https://api.openai.com/v1/images/edits';
const MAX_PROVIDER_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_PROVIDER_REFERENCE_IMAGES = 4;
const MAX_PROVIDER_REFERENCE_BYTES = 25 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export interface TemporaryImageAssetStore {
  stage(input: { candidateId: string; bytes: Uint8Array; mimeType: 'image/png' }): Promise<string>;
}

export interface ReferenceImageAssetStore {
  read(
    reference: NonNullable<
      Parameters<
        DesignConceptImageGenerationPort['start']
      >[0]['candidates'][number]['conditioningReferences']
    >[number],
  ): Promise<Uint8Array>;
}

export class FileSystemReferenceImageAssetStore implements ReferenceImageAssetStore {
  constructor(private readonly artifactRoot: string) {}

  async read(reference: Parameters<ReferenceImageAssetStore['read']>[0]): Promise<Uint8Array> {
    if (reference.mimeType !== 'image/png') {
      throw new Error(`unsupported conditioning reference MIME type: ${reference.mimeType}`);
    }
    const source = resolve(this.artifactRoot, reference.artifactRef);
    assertContainedPath(this.artifactRoot, source);
    const [realRoot, realSource] = await Promise.all([
      realpath(this.artifactRoot),
      realpath(source),
    ]);
    assertContainedPath(realRoot, realSource);
    const bytes = await readFile(realSource);
    if (
      bytes.byteLength !== reference.byteLength ||
      bytes.byteLength < 1 ||
      bytes.byteLength > MAX_PROVIDER_REFERENCE_BYTES
    ) {
      throw new Error('conditioning reference byte length does not match its pinned metadata');
    }
    const contentHash = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
    if (contentHash !== reference.contentHash) {
      throw new Error('conditioning reference content hash does not match its pinned metadata');
    }
    const dimensions = pngDimensions(bytes);
    if (dimensions.width !== reference.width || dimensions.height !== reference.height) {
      throw new Error('conditioning reference dimensions do not match its pinned metadata');
    }
    return bytes;
  }
}

export class FileSystemTemporaryImageAssetStore implements TemporaryImageAssetStore {
  constructor(private readonly stagingRoot: string) {}

  async stage(input: {
    candidateId: string;
    bytes: Uint8Array;
    mimeType: 'image/png';
  }): Promise<string> {
    assertPng(input.bytes);
    await mkdir(this.stagingRoot, { recursive: true });
    const filename = `${safeFilename(input.candidateId)}-${randomUUID()}.png`;
    const target = join(this.stagingRoot, filename);
    const temporary = `${target}.${process.pid}.tmp`;
    try {
      await writeFile(temporary, input.bytes, { flag: 'wx' });
      await rename(temporary, target);
      return target;
    } catch (error) {
      await unlink(temporary).catch(() => undefined);
      throw error;
    }
  }
}

export class OpenAIImagesHttpAdapter implements DesignConceptImageGenerationPort {
  private readonly endpoint: string;
  private readonly editEndpoint: string;
  private readonly fetchFn: typeof fetch;
  private readonly maxAttempts: number;
  private readonly retryDelay: (attempt: number, signal: AbortSignal) => Promise<void>;

  constructor(
    private readonly options: {
      apiKey: string;
      model: string;
      temporaryAssets: TemporaryImageAssetStore;
      referenceAssets?: ReferenceImageAssetStore;
      endpoint?: string;
      editEndpoint?: string;
      fetchFn?: typeof fetch;
      maxAttempts?: number;
      retryDelay?: (attempt: number, signal: AbortSignal) => Promise<void>;
      estimatedMinorUnitsPerImage?: number;
    },
  ) {
    if (!options.apiKey.trim()) throw new Error('OpenAI image adapter requires an API key');
    if (!options.model.trim()) throw new Error('OpenAI image adapter requires an explicit model');
    this.endpoint = options.endpoint ?? OPENAI_IMAGES_ENDPOINT;
    this.editEndpoint = options.editEndpoint ?? OPENAI_IMAGE_EDITS_ENDPOINT;
    this.fetchFn = options.fetchFn ?? fetch;
    this.maxAttempts = Math.max(1, Math.min(options.maxAttempts ?? 3, 3));
    this.retryDelay = options.retryDelay ?? abortableRetryDelay;
  }

  async capability(): Promise<ImageGenerationCapability> {
    return {
      status: 'available',
      providerId: 'openai-images',
      modelIds: [this.options.model],
      mimeTypes: ['image/png'],
      aspectRatios: ['1:1', '3:2', '2:3', '16:10', '10:16'],
      maxBatchSize: 12,
      supportsAbort: true,
      supportsSeed: false,
      billing: {
        mode: 'metered',
        currency: 'USD',
        estimatedMinorUnitsPerImage: this.options.estimatedMinorUnitsPerImage ?? 1,
      },
      conditioning: this.options.referenceAssets
        ? {
            mode: 'reference-image',
            mimeTypes: ['image/png'],
            maxReferenceImages: MAX_PROVIDER_REFERENCE_IMAGES,
            maxReferenceBytes: MAX_PROVIDER_REFERENCE_BYTES,
          }
        : { mode: 'none' },
    };
  }

  async *start(
    request: Parameters<DesignConceptImageGenerationPort['start']>[0],
    signal: AbortSignal,
  ): AsyncIterable<DesignConceptImageGenerationEvent> {
    yield { type: 'accepted', operationId: request.operationId };

    for (const candidate of request.candidates) {
      if (signal.aborted) {
        yield {
          type: 'cancelled',
          operationId: request.operationId,
          reason: 'image generation aborted',
        };
        return;
      }
      yield {
        type: 'candidate-started',
        operationId: request.operationId,
        candidateId: candidate.candidateId,
        directionId: candidate.directionId,
      };
      try {
        const generated = await this.generate(
          candidate.prompt,
          candidate.size,
          candidate.conditioningReferences ?? [],
          signal,
        );
        const temporaryAssetRef = await this.options.temporaryAssets.stage({
          candidateId: candidate.candidateId,
          bytes: generated.bytes,
          mimeType: 'image/png',
        });
        yield {
          type: 'candidate-succeeded',
          operationId: request.operationId,
          receipt: {
            candidateId: candidate.candidateId,
            directionId: candidate.directionId,
            providerId: 'openai-images',
            modelId: this.options.model,
            temporaryAssetRef,
            mimeType: 'image/png',
            attemptCount: generated.attemptCount,
            ...(generated.providerRequestId
              ? { providerRequestId: generated.providerRequestId }
              : {}),
          },
        };
      } catch (error) {
        if (signal.aborted) {
          yield {
            type: 'cancelled',
            operationId: request.operationId,
            reason: 'image generation aborted',
          };
          return;
        }
        yield {
          type: 'candidate-failed',
          operationId: request.operationId,
          candidateId: candidate.candidateId,
          directionId: candidate.directionId,
          reason: safeErrorMessage(error),
          retryable: error instanceof ProviderAttemptError && error.retryable,
          attemptCount: error instanceof ProviderAttemptError ? error.attemptCount : 1,
          failureCode:
            error instanceof ProviderAttemptError ? error.failureCode : 'provider-operation-failed',
          ...(error instanceof ProviderAttemptError && error.providerRequestId
            ? { providerRequestId: error.providerRequestId }
            : {}),
        };
      }
    }

    yield { type: 'completed', operationId: request.operationId };
  }

  private async generate(
    prompt: string,
    size: string,
    references: NonNullable<
      Parameters<
        DesignConceptImageGenerationPort['start']
      >[0]['candidates'][number]['conditioningReferences']
    >,
    signal: AbortSignal,
  ): Promise<{
    bytes: Uint8Array;
    providerRequestId?: string;
    attemptCount: number;
  }> {
    if (prompt.length > 32_000) throw new Error('image prompt exceeds the configured safe limit');
    if (references.length > MAX_PROVIDER_REFERENCE_IMAGES) {
      throw new Error('conditioning reference count exceeds the configured safe limit');
    }
    if (references.length > 0 && !this.options.referenceAssets) {
      throw new Error('conditioning references require a configured reference asset store');
    }
    const referenceBytes = await Promise.all(
      references.map(reference => this.options.referenceAssets!.read(reference)),
    );
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        let response: Response;
        try {
          response =
            references.length > 0
              ? await this.fetchFn(this.editEndpoint, {
                  method: 'POST',
                  headers: {
                    authorization: `Bearer ${this.options.apiKey}`,
                  },
                  body: imageEditForm({
                    model: this.options.model,
                    prompt,
                    size,
                    references,
                    referenceBytes,
                  }),
                  signal,
                })
              : await this.fetchFn(this.endpoint, {
                  method: 'POST',
                  headers: {
                    authorization: `Bearer ${this.options.apiKey}`,
                    'content-type': 'application/json',
                  },
                  body: JSON.stringify({
                    model: this.options.model,
                    prompt,
                    n: 1,
                    size,
                    quality: 'medium',
                    output_format: 'png',
                  }),
                  signal,
                });
        } catch (error) {
          if (signal.aborted) throw error;
          throw new ProviderNetworkError(error, attempt);
        }
        const providerRequestId = safeProviderRequestId(response.headers);
        if (!response.ok) {
          throw new ProviderHttpError(response.status, attempt, providerRequestId);
        }
        try {
          const payload = (await response.json()) as {
            data?: Array<{ b64_json?: unknown }>;
          };
          const encoded = payload.data?.[0]?.b64_json;
          if (typeof encoded !== 'string') {
            throw new Error('image provider response did not contain base64 image data');
          }
          const bytes = decodeBoundedBase64(encoded, MAX_PROVIDER_IMAGE_BYTES);
          assertPng(bytes);
          return { bytes, providerRequestId, attemptCount: attempt };
        } catch (error) {
          if (error instanceof ProviderAttemptError) throw error;
          throw new ProviderResponseError(safeErrorMessage(error), attempt, providerRequestId);
        }
      } catch (error) {
        lastError = error;
        if (
          signal.aborted ||
          !(error instanceof ProviderAttemptError) ||
          !error.retryable ||
          attempt >= this.maxAttempts
        ) {
          throw error;
        }
        await this.retryDelay(attempt, signal);
      }
    }
    throw lastError;
  }
}

export class FileSystemImageAssetMaterializationAdapter implements ImageAssetMaterializationPort {
  constructor(
    private readonly options: {
      stagingRoot: string;
      artifactRoot: string;
      artifactRefPrefix: string;
    },
  ) {}

  async materialize(input: {
    receipt: ImageProviderReceipt;
    requestId: string;
    promptProfileVersion: string;
    title: string;
    rationale: string;
    altDescription: string;
    maxBytes: number;
  }): Promise<DesignImageConcept> {
    if (input.receipt.mimeType !== 'image/png') {
      throw new Error(`unsupported materialization MIME type: ${input.receipt.mimeType}`);
    }
    const source = resolve(input.receipt.temporaryAssetRef);
    assertContainedPath(this.options.stagingRoot, source);
    const bytes = await readFile(source);
    if (bytes.byteLength === 0 || bytes.byteLength > input.maxBytes) {
      throw new Error(`image asset size is outside the allowed range: ${bytes.byteLength}`);
    }
    const { width, height } = pngDimensions(bytes);
    const contentHash = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
    const filename = `${contentHash.slice('sha256:'.length)}.png`;
    const destination = join(this.options.artifactRoot, filename);
    assertContainedPath(this.options.artifactRoot, destination);
    await mkdir(dirname(destination), { recursive: true });
    const temporary = `${destination}.${process.pid}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, bytes, { flag: 'wx' });
      await rename(temporary, destination);
      await unlink(source);
    } catch (error) {
      await unlink(temporary).catch(() => undefined);
      throw error;
    }
    return {
      kind: 'image-concept',
      id: input.receipt.candidateId,
      directionId: input.receipt.directionId,
      title: input.title,
      rationale: input.rationale,
      altDescription: input.altDescription,
      artifactRef: join(this.options.artifactRefPrefix, filename),
      mimeType: 'image/png',
      width,
      height,
      aspectRatio: `${width}:${height}`,
      contentHash,
      perceptualHash: pngPerceptualDHash(bytes),
      origin: {
        kind: 'provider',
        providerId: input.receipt.providerId,
        modelId: input.receipt.modelId,
        promptProfileVersion: input.promptProfileVersion,
        seed: input.receipt.seed,
      },
      executable: false,
      sourceApplyAllowed: false,
    };
  }

  async discard(input: { concept: DesignImageConcept; reason: string }): Promise<void> {
    if (
      input.concept.mimeType !== 'image/png' ||
      !input.concept.contentHash.startsWith('sha256:')
    ) {
      throw new Error('only content-addressed PNG concepts can be discarded');
    }
    const filename = `${input.concept.contentHash.slice('sha256:'.length)}.png`;
    if (basename(input.concept.artifactRef) !== filename) {
      throw new Error('image concept artifact does not match its content hash');
    }
    const target = join(this.options.artifactRoot, filename);
    assertContainedPath(this.options.artifactRoot, target);
    await unlink(target).catch(error => {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    });
  }
}

export function configuredOpenAIImageGenerationPort(input: {
  env?: NodeJS.ProcessEnv;
  stagingRoot: string;
  artifactRoot?: string;
  fetchFn?: typeof fetch;
}): DesignConceptImageGenerationPort {
  const env = input.env ?? process.env;
  if (env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER !== 'openai') {
    return new UnavailableDesignConceptImageGenerationAdapter(
      'image-generation-provider-not-configured: set COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER=openai to opt in.',
    );
  }
  const apiKey = env.OPENAI_API_KEY?.trim();
  const model = env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL?.trim();
  const estimatedMinorUnitsPerImage = Number(
    env.COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR,
  );
  if (
    !apiKey ||
    !model ||
    !Number.isSafeInteger(estimatedMinorUnitsPerImage) ||
    estimatedMinorUnitsPerImage < 0
  ) {
    return new UnavailableDesignConceptImageGenerationAdapter(
      'image-generation-provider-incomplete: OPENAI_API_KEY, COLLAB_DESIGN_EDITOR_IMAGE_MODEL, and a non-negative COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR are required.',
    );
  }
  return new OpenAIImagesHttpAdapter({
    apiKey,
    model,
    temporaryAssets: new FileSystemTemporaryImageAssetStore(input.stagingRoot),
    referenceAssets: input.artifactRoot
      ? new FileSystemReferenceImageAssetStore(input.artifactRoot)
      : undefined,
    fetchFn: input.fetchFn,
    estimatedMinorUnitsPerImage,
  });
}

function imageEditForm(input: {
  model: string;
  prompt: string;
  size: string;
  references: NonNullable<
    Parameters<
      DesignConceptImageGenerationPort['start']
    >[0]['candidates'][number]['conditioningReferences']
  >;
  referenceBytes: Uint8Array[];
}) {
  const form = new FormData();
  form.set('model', input.model);
  form.set('prompt', input.prompt);
  form.set('n', '1');
  form.set('size', input.size);
  form.set('quality', 'medium');
  form.set('output_format', 'png');
  input.referenceBytes.forEach((bytes, index) => {
    form.append(
      'image[]',
      new Blob([Buffer.from(bytes)], { type: 'image/png' }),
      `reference-${index + 1}-${input.references[index]!.contentHash.slice(
        'sha256:'.length,
        'sha256:'.length + 12,
      )}.png`,
    );
  });
  return form;
}

class ProviderAttemptError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly attemptCount: number,
    readonly failureCode: string,
    readonly providerRequestId?: string,
  ) {
    super(message);
    this.name = 'ProviderAttemptError';
  }
}

class ProviderHttpError extends ProviderAttemptError {
  constructor(
    readonly status: number,
    attemptCount: number,
    providerRequestId?: string,
  ) {
    super(
      `image provider request failed with HTTP ${status}`,
      status === 429 || status >= 500,
      attemptCount,
      `http-${status}`,
      providerRequestId,
    );
    this.name = 'ProviderHttpError';
  }
}

class ProviderResponseError extends ProviderAttemptError {
  constructor(message: string, attemptCount: number, providerRequestId?: string) {
    super(message, false, attemptCount, 'provider-response-invalid', providerRequestId);
    this.name = 'ProviderResponseError';
  }
}

class ProviderNetworkError extends ProviderAttemptError {
  constructor(error: unknown, attemptCount: number) {
    const timeout = isTimeoutLike(error);
    const failureCode = timeout
      ? 'provider-network-timeout'
      : 'provider-network-unavailable';
    super(
      timeout
        ? 'image provider network request timed out'
        : 'image provider network request was unavailable',
      true,
      attemptCount,
      failureCode,
    );
    this.name = 'ProviderNetworkError';
  }
}

function isTimeoutLike(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return true;
  const code = (error as Error & { code?: unknown; cause?: { code?: unknown } }).code ??
    (error as Error & { cause?: { code?: unknown } }).cause?.code;
  return typeof code === 'string' && /TIMEOUT|TIMED_OUT/u.test(code);
}

function safeProviderRequestId(headers: Headers): string | undefined {
  const value =
    headers.get('x-request-id') ?? headers.get('request-id') ?? headers.get('openai-request-id');
  const normalized = value?.trim();
  return normalized && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(normalized)
    ? normalized
    : undefined;
}

function decodeBoundedBase64(value: string, maxBytes: number): Uint8Array {
  if (
    value.length === 0 ||
    value.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/u.test(value) ||
    value.length > Math.ceil(maxBytes / 3) * 4 + 4
  ) {
    throw new Error('image provider returned invalid or oversized base64 data');
  }
  const bytes = Buffer.from(value, 'base64');
  if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
    throw new Error('image provider returned invalid or oversized image bytes');
  }
  return bytes;
}

function assertPng(bytes: Uint8Array): void {
  if (
    bytes.byteLength < 24 ||
    !Buffer.from(bytes.subarray(0, PNG_SIGNATURE.length)).equals(PNG_SIGNATURE)
  ) {
    throw new Error('image provider output is not a valid PNG payload');
  }
  pngDimensions(bytes);
}

function pngDimensions(bytes: Uint8Array): { width: number; height: number } {
  const buffer = Buffer.from(bytes);
  if (
    buffer.byteLength < 24 ||
    !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE) ||
    buffer.toString('ascii', 12, 16) !== 'IHDR'
  ) {
    throw new Error('PNG header is missing or malformed');
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width < 1 || height < 1 || width > 16_384 || height > 16_384) {
    throw new Error(`PNG dimensions are outside the allowed range: ${width}x${height}`);
  }
  return { width, height };
}

function assertContainedPath(root: string, candidate: string): void {
  const absoluteRoot = resolve(root);
  const absoluteCandidate = resolve(candidate);
  const child = relative(absoluteRoot, absoluteCandidate);
  if (child.startsWith('..') || isAbsolute(child) || child === '') {
    throw new Error(`image asset path is outside the configured root: ${basename(candidate)}`);
  }
}

function safeFilename(value: string): string {
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 80);
  if (!normalized || extname(normalized)) return normalized.replace(/\./gu, '-') || 'image';
  return normalized;
}

function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 300);
  return 'image provider failed without a structured error';
}

async function abortableRetryDelay(attempt: number, signal: AbortSignal): Promise<void> {
  const milliseconds = Math.min(250 * 2 ** (attempt - 1), 1_000);
  await new Promise<void>((resolveDelay, reject) => {
    const timer = setTimeout(resolveDelay, milliseconds);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new Error('image generation aborted'));
      },
      { once: true },
    );
  });
}
