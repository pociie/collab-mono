import { createHash } from 'node:crypto';
import {
  OpenAiImageModelAccessProbe,
  type OpenAiImageModelAccessAttestation,
} from '../../../application/ports/outbound/openai-image-model-access-probe.js';

const DEFAULT_MODELS_ENDPOINT = 'https://api.openai.com/v1/models';
const MAX_RESPONSE_BYTES = 64 * 1024;
const MAX_MODEL_ID_LENGTH = 128;

export class OpenAiImageModelAccessHttpProbe extends OpenAiImageModelAccessProbe {
  constructor(
    private readonly fetchFn: typeof fetch = fetch,
    private readonly endpoint = DEFAULT_MODELS_ENDPOINT,
    private readonly timeoutMs = 8_000,
  ) {
    super();
  }

  async verify(input: {
    apiKey: string;
    generatorModel: string;
    criticModel?: string;
  }): Promise<OpenAiImageModelAccessAttestation> {
    const apiKey = input.apiKey.trim();
    const generatorModel = normalizeModelId(input.generatorModel, 'generator');
    const criticModel = input.criticModel?.trim()
      ? normalizeModelId(input.criticModel, 'critic')
      : undefined;
    if (!apiKey) throw new Error('OpenAI API credential must not be empty.');
    if (!isDirectImageApiModel(generatorModel)) {
      throw new Error(
        'The generator model must be a GPT Image model supported by the direct Images API.',
      );
    }
    if (criticModel && isDirectImageApiModel(criticModel)) {
      throw new Error(
        'The vision critic requires a Responses API model, not a direct GPT Image model.',
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    timer.unref?.();
    try {
      const availableModels = await Promise.all(
        [generatorModel, ...(criticModel ? [criticModel] : [])].map(model =>
          this.retrieveModel({ apiKey, model, signal: controller.signal }),
        ),
      );
      const checkedAt = new Date().toISOString();
      const capabilities = [
        'image.generate' as const,
        'image.edit' as const,
        ...(criticModel ? (['image.evaluate'] as const) : []),
      ];
      const revision = createHash('sha256')
        .update(
          JSON.stringify({
            schemaVersion: 'openai/image-model-access-attestation/v1',
            generatorModel,
            criticModel: criticModel ?? null,
            availableModels,
            capabilities,
          }),
        )
        .digest('hex');
      return {
        providerId: 'openai',
        generatorModel,
        ...(criticModel ? { criticModel } : {}),
        availableModels,
        capabilities,
        checkedAt,
        revision,
      };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error(`OpenAI model access probe timed out after ${this.timeoutMs}ms.`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private async retrieveModel(input: {
    apiKey: string;
    model: string;
    signal: AbortSignal;
  }): Promise<string> {
    const response = await this.fetchFn(`${this.endpoint}/${encodeURIComponent(input.model)}`, {
      method: 'GET',
      headers: { authorization: `Bearer ${input.apiKey}` },
      signal: input.signal,
    });
    if (!response.ok) throw modelAccessError(response.status, input.model);
    const contentLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
      throw new Error('OpenAI model access probe returned an oversized response.');
    }
    const body = await response.text();
    if (!body || body.length > MAX_RESPONSE_BYTES) {
      throw new Error('OpenAI model access probe returned an empty or oversized response.');
    }
    let payload: { id?: unknown; object?: unknown };
    try {
      payload = JSON.parse(body) as typeof payload;
    } catch {
      throw new Error('OpenAI model access probe returned malformed JSON.');
    }
    if (payload.object !== 'model' || payload.id !== input.model) {
      throw new Error('OpenAI model access probe returned an unexpected model identity.');
    }
    return input.model;
  }
}

function normalizeModelId(value: string, role: string): string {
  const model = value.trim();
  if (
    !model ||
    model.length > MAX_MODEL_ID_LENGTH ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/u.test(model)
  ) {
    throw new Error(`OpenAI ${role} model ID is invalid.`);
  }
  return model;
}

function isDirectImageApiModel(model: string): boolean {
  return model.startsWith('gpt-image-');
}

function modelAccessError(status: number, model: string): Error {
  if (status === 401 || status === 403) {
    return new Error('OpenAI rejected the credential or model permission.');
  }
  if (status === 404) return new Error(`OpenAI model is unavailable to this credential: ${model}`);
  if (status === 429 || status >= 500) {
    return new Error(`OpenAI model access probe is temporarily unavailable (HTTP ${status}).`);
  }
  return new Error(`OpenAI model access probe failed (HTTP ${status}).`);
}
