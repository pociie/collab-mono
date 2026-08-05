import { readFile, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import type {
  DesignImageQualityCriticCapability,
  DesignImageQualityCriticPort,
  DesignImageQualityObservation,
  DesignImageQualityScores,
} from '../../../design-image-quality-critic-port.js';
import { UnavailableDesignImageQualityCriticAdapter } from '../../../design-image-quality-critic-port.js';
import type { DesignImageConcept } from '../../../design-concept-contracts.js';
import {
  compileDesignImageQualityCriticPrompt,
  DESIGN_IMAGE_QUALITY_CRITIC_OUTPUT_SCHEMA,
} from '../../../design-image-quality-critic-prompt-profile.js';
import { verifyPngArtifactIntegrity } from './png-artifact-integrity.js';

const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
const DEFAULT_MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_RESPONSE_BYTES = 1024 * 1024;

export class OpenAIResponsesImageQualityCriticAdapter implements DesignImageQualityCriticPort {
  private readonly endpoint: string;
  private readonly fetchFn: typeof fetch;
  private readonly maxAttempts: number;
  private readonly maxImageBytes: number;
  private readonly retryDelay: (attempt: number, signal: AbortSignal) => Promise<void>;

  constructor(
    private readonly options: {
      apiKey: string;
      model: string;
      artifactRoot: string;
      endpoint?: string;
      fetchFn?: typeof fetch;
      maxAttempts?: number;
      maxImageBytes?: number;
      estimatedMinorUnitsPerEvaluation?: number;
      retryDelay?: (attempt: number, signal: AbortSignal) => Promise<void>;
    },
  ) {
    if (!options.apiKey.trim()) throw new Error('OpenAI image quality critic requires an API key');
    if (!options.model.trim()) {
      throw new Error('OpenAI image quality critic requires an explicit model');
    }
    if (!options.artifactRoot.trim()) {
      throw new Error('OpenAI image quality critic requires an artifact root');
    }
    if (
      !Number.isSafeInteger(options.estimatedMinorUnitsPerEvaluation ?? 0) ||
      (options.estimatedMinorUnitsPerEvaluation ?? 0) < 0
    ) {
      throw new Error('OpenAI image quality critic requires a bounded evaluation cost quote');
    }
    this.endpoint = options.endpoint ?? OPENAI_RESPONSES_ENDPOINT;
    this.fetchFn = options.fetchFn ?? fetch;
    this.maxAttempts = Math.max(1, Math.min(options.maxAttempts ?? 3, 3));
    this.maxImageBytes = Math.max(
      1,
      Math.min(options.maxImageBytes ?? DEFAULT_MAX_IMAGE_BYTES, DEFAULT_MAX_IMAGE_BYTES),
    );
    this.retryDelay = options.retryDelay ?? abortableRetryDelay;
  }

  async capability(): Promise<DesignImageQualityCriticCapability> {
    return {
      status: 'available',
      providerId: 'openai-responses-vision',
      modelId: this.options.model,
      supportsAbort: true,
      billing: {
        mode: 'metered',
        currency: 'USD',
        estimatedMinorUnitsPerEvaluation: this.options.estimatedMinorUnitsPerEvaluation ?? 0,
      },
    };
  }

  async critique(
    input: Parameters<DesignImageQualityCriticPort['critique']>[0],
    signal: AbortSignal,
    onEvaluationStarted?: () => Promise<void>,
  ): Promise<DesignImageQualityObservation> {
    throwIfAborted(signal);
    const imageBytes = await this.readConceptImage(input.concept);
    throwIfAborted(signal);
    const imageUrl = `data:${input.concept.mimeType};base64,${imageBytes.toString('base64')}`;
    const prompt = compileDesignImageQualityCriticPrompt(input);
    let lastError: unknown;
    let evaluationStarted = false;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      throwIfAborted(signal);
      try {
        if (!evaluationStarted) {
          evaluationStarted = true;
          await onEvaluationStarted?.();
        }
        let response: Response;
        try {
          response = await this.fetchFn(this.endpoint, {
            method: 'POST',
            headers: {
              authorization: `Bearer ${this.options.apiKey}`,
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              model: this.options.model,
              store: false,
              input: [
                {
                  role: 'user',
                  content: [
                    { type: 'input_text', text: prompt },
                    { type: 'input_image', image_url: imageUrl, detail: 'high' },
                  ],
                },
              ],
              text: {
                format: {
                  type: 'json_schema',
                  name: 'design_image_quality_critique',
                  strict: true,
                  schema: DESIGN_IMAGE_QUALITY_CRITIC_OUTPUT_SCHEMA,
                },
              },
            }),
            signal,
          });
        } catch (error) {
          if (signal.aborted) throw error;
          throw new QualityCriticNetworkError(error, attempt);
        }
        if (!response.ok) throw new QualityCriticHttpError(response.status, attempt);
        const responseText = await response.text();
        if (!responseText || responseText.length > MAX_RESPONSE_BYTES) {
          throw new Error('image quality critic returned an empty or oversized response');
        }
        return parseObservation(JSON.parse(responseText), this.options.model);
      } catch (error) {
        lastError = error;
        if (
          signal.aborted ||
          !(error instanceof QualityCriticAttemptError) ||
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

  private async readConceptImage(
    concept: Pick<
      DesignImageConcept,
      'artifactRef' | 'mimeType' | 'width' | 'height' | 'contentHash'
    >,
  ): Promise<Buffer> {
    const artifactRef = concept.artifactRef;
    if (!artifactRef.trim() || isAbsolute(artifactRef)) {
      throw new Error('image quality critic requires a run-relative artifact ref');
    }
    const root = resolve(this.options.artifactRoot);
    const target = resolve(root, artifactRef);
    const containment = relative(root, target);
    if (!containment || containment.startsWith('..') || isAbsolute(containment)) {
      throw new Error('image quality critic artifact ref escapes the configured run root');
    }
    const metadata = await stat(target);
    if (!metadata.isFile() || metadata.size < 1 || metadata.size > this.maxImageBytes) {
      throw new Error('image quality critic artifact is missing or exceeds the byte limit');
    }
    const bytes = await readFile(target);
    if (bytes.byteLength !== metadata.size) {
      throw new Error('image quality critic artifact changed while being read');
    }
    verifyPngArtifactIntegrity(bytes, concept);
    return bytes;
  }
}

export function configuredOpenAIImageQualityCriticPort(input: {
  artifactRoot: string;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
}): DesignImageQualityCriticPort {
  const env = input.env ?? process.env;
  if (env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER !== 'openai') {
    return new UnavailableDesignImageQualityCriticAdapter(
      'image-quality-critic-not-configured: set COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER=openai to opt in.',
      'disabled',
      'provider-not-selected',
    );
  }
  const apiKey = env.OPENAI_API_KEY?.trim();
  const model = env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL?.trim();
  const estimatedMinorUnitsPerEvaluation = Number(
    env.COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR,
  );
  if (
    !apiKey ||
    !model ||
    !Number.isSafeInteger(estimatedMinorUnitsPerEvaluation) ||
    estimatedMinorUnitsPerEvaluation < 0
  ) {
    const code = !apiKey ? 'credential-missing' : !model ? 'model-missing' : 'quote-missing';
    return new UnavailableDesignImageQualityCriticAdapter(
      'image-quality-critic-incomplete: OPENAI_API_KEY, COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL, and COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR are required.',
      'incomplete',
      code,
    );
  }
  return new OpenAIResponsesImageQualityCriticAdapter({
    apiKey,
    model,
    artifactRoot: input.artifactRoot,
    estimatedMinorUnitsPerEvaluation,
    fetchFn: input.fetchFn,
  });
}

class QualityCriticAttemptError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly attemptCount: number,
    readonly failureCode: string,
  ) {
    super(message);
    this.name = 'QualityCriticAttemptError';
  }
}

class QualityCriticHttpError extends QualityCriticAttemptError {
  constructor(readonly status: number, attemptCount: number) {
    super(
      `image quality critic request failed with HTTP ${status}`,
      status === 429 || status >= 500,
      attemptCount,
      `http-${status}`,
    );
    this.name = 'QualityCriticHttpError';
  }
}

class QualityCriticNetworkError extends QualityCriticAttemptError {
  constructor(error: unknown, attemptCount: number) {
    const timeout = isTimeoutLike(error);
    const failureCode = timeout
      ? 'provider-network-timeout'
      : 'provider-network-unavailable';
    super(
      `image quality critic ${failureCode} at attempt ${attemptCount}`,
      true,
      attemptCount,
      failureCode,
    );
    this.name = 'QualityCriticNetworkError';
  }
}

function isTimeoutLike(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return true;
  const code = (error as Error & { code?: unknown; cause?: { code?: unknown } }).code ??
    (error as Error & { cause?: { code?: unknown } }).cause?.code;
  return typeof code === 'string' && /TIMEOUT|TIMED_OUT/u.test(code);
}

function parseObservation(payload: unknown, model: string): DesignImageQualityObservation {
  const response = asRecord(payload, 'image quality critic response');
  if (response.status !== 'completed') {
    throw new Error(`image quality critic response did not complete: ${String(response.status)}`);
  }
  const output = Array.isArray(response.output) ? response.output : [];
  for (const item of output) {
    const message = asOptionalRecord(item);
    if (message?.type !== 'message' || !Array.isArray(message.content)) continue;
    for (const content of message.content) {
      const part = asOptionalRecord(content);
      if (part?.type === 'refusal' && typeof part.refusal === 'string') {
        throw new Error(`image quality critic refused the request: ${part.refusal.slice(0, 240)}`);
      }
      if (part?.type !== 'output_text' || typeof part.text !== 'string') continue;
      return parseStructuredOutput(part.text, model);
    }
  }
  throw new Error('image quality critic response did not contain structured output text');
}

function parseStructuredOutput(value: string, model: string): DesignImageQualityObservation {
  const parsed = asRecord(JSON.parse(value), 'image quality critic structured output');
  const scoresRecord = asRecord(parsed.scores, 'image quality critic scores');
  const scoreKeys = [
    'requestFit',
    'visualDistinctiveness',
    'legibility',
    'accessibility',
    'dataFidelity',
    'implementationFeasibility',
  ] as const satisfies readonly (keyof DesignImageQualityScores)[];
  const scores = Object.fromEntries(
    scoreKeys.map(key => {
      const score = scoresRecord[key];
      if (!Number.isInteger(score) || (score as number) < 0 || (score as number) > 100) {
        throw new Error(`image quality critic returned an invalid ${key} score`);
      }
      return [key, score];
    }),
  ) as DesignImageQualityScores;
  if (
    !Array.isArray(parsed.findings) ||
    parsed.findings.length < 1 ||
    parsed.findings.length > 8 ||
    parsed.findings.some(finding => typeof finding !== 'string')
  ) {
    throw new Error('image quality critic returned invalid findings');
  }
  if (typeof parsed.regenerationGuidance !== 'string') {
    throw new Error('image quality critic returned invalid regeneration guidance');
  }
  return {
    providerId: 'openai-responses-vision',
    modelId: model,
    scores,
    findings: parsed.findings as string[],
    regenerationGuidance: parsed.regenerationGuidance,
  };
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  const record = asOptionalRecord(value);
  if (!record) throw new Error(`${label} is malformed`);
  return record;
}

function asOptionalRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

async function abortableRetryDelay(attempt: number, signal: AbortSignal): Promise<void> {
  await new Promise<void>((resolveDelay, reject) => {
    const timeout = setTimeout(resolveDelay, Math.min(250 * 2 ** (attempt - 1), 1000));
    const onAbort = () => {
      clearTimeout(timeout);
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function throwIfAborted(signal: AbortSignal): void {
  if (!signal.aborted) return;
  if (signal.reason instanceof Error) throw signal.reason;
  throw new DOMException(
    typeof signal.reason === 'string' && signal.reason.trim() ? signal.reason : 'Aborted',
    'AbortError',
  );
}
