import type { ChatCompletion } from 'openai/resources/chat/completions/completions';
import type { Response } from 'openai/resources/responses/responses';
import type {
  ModelCostUsageFacts,
  ModelServiceClass,
} from '../../../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  ModelExecutionUsageNormalizationInput,
  ModelExecutionUsageNormalizer,
  NormalizedModelExecutionUsage,
} from '../../../../application/ports/outbound/model-cost-routing-ports.js';

export type OpenAiResponsesUsageSource = Pick<Response, 'model' | 'service_tier' | 'usage'>;
export type OpenAiChatCompletionsUsageSource = Pick<
  ChatCompletion,
  'model' | 'service_tier' | 'usage'
>;

export type OpenAiUsageField<T> =
  | { readonly availability: 'observed'; readonly value: T }
  | { readonly availability: 'derived'; readonly value: T; readonly reason: string }
  | { readonly availability: 'unavailable'; readonly reason: string }
  | { readonly availability: 'malformed'; readonly reason: string };

export interface OpenAiNormalizedModelUsage {
  readonly contractVersion: 'openai-model-usage/v1';
  readonly endpoint: 'responses' | 'chat_completions';
  readonly usage: Readonly<ModelCostUsageFacts>;
  readonly reportedInputTokens: OpenAiUsageField<number>;
  readonly uncachedInputTokens: OpenAiUsageField<number>;
  readonly cachedInputTokens: OpenAiUsageField<number>;
  readonly cacheWriteTokens: OpenAiUsageField<number>;
  readonly outputTokens: OpenAiUsageField<number>;
  readonly reasoningTokens: OpenAiUsageField<number>;
  readonly returnedModelId: OpenAiUsageField<string>;
  readonly serviceTier: OpenAiUsageField<string>;
  readonly serviceClass: OpenAiUsageField<ModelServiceClass>;
  readonly latencyMs: OpenAiUsageField<number>;
  readonly toolCost: OpenAiUsageField<number>;
  readonly containerCost: OpenAiUsageField<number>;
  readonly otherMeteredCost: OpenAiUsageField<number>;
  readonly classification: 'inferred' | 'unknown';
  readonly partial: true;
  readonly malformedFields: readonly string[];
}

export interface OpenAiUsageNormalizationOptions {
  readonly latencyMs?: unknown;
}

export class OpenAiModelUsageNormalizer implements ModelExecutionUsageNormalizer {
  normalize(input: ModelExecutionUsageNormalizationInput): NormalizedModelExecutionUsage {
    if (input.providerId !== 'openai') {
      throw new Error(`OpenAI usage normalizer cannot normalize provider ${input.providerId}.`);
    }
    const options = { latencyMs: input.latencyMs };
    const normalized =
      input.endpoint === 'responses'
        ? normalizeOpenAiResponsesModelUsage(input.providerResponse, options)
        : input.endpoint === 'chat_completions'
          ? normalizeOpenAiChatCompletionsModelUsage(input.providerResponse, options)
          : invalidOpenAiUsageEndpoint(input.endpoint);
    return deepFreeze({
      requestedModelId: input.requestedModelId,
      ...(hasValue(normalized.returnedModelId)
        ? { returnedModelId: normalized.returnedModelId.value }
        : {}),
      ...(hasValue(normalized.serviceClass) ? { serviceClass: normalized.serviceClass.value } : {}),
      ...(hasValue(normalized.reasoningTokens)
        ? { reasoningTokens: normalized.reasoningTokens.value }
        : {}),
      usage: normalized.usage,
      latencyMs: input.latencyMs,
      unknownFields: unavailableFieldNames(normalized),
    });
  }
}

function invalidOpenAiUsageEndpoint(endpoint: never): never {
  throw new Error(
    `OpenAI usage normalizer requires a supported endpoint, received ${String(endpoint)}.`,
  );
}

export function normalizeOpenAiResponsesModelUsage(
  source: OpenAiResponsesUsageSource,
  options?: OpenAiUsageNormalizationOptions,
): OpenAiNormalizedModelUsage;
export function normalizeOpenAiResponsesModelUsage(
  source: unknown,
  options?: OpenAiUsageNormalizationOptions,
): OpenAiNormalizedModelUsage;
export function normalizeOpenAiResponsesModelUsage(
  source: unknown,
  options: OpenAiUsageNormalizationOptions = {},
): OpenAiNormalizedModelUsage {
  const response = recordOf(source);
  const usage = recordOf(response?.['usage']);
  return normalize({
    endpoint: 'responses',
    response,
    usage,
    inputKey: 'input_tokens',
    inputDetailsKey: 'input_tokens_details',
    outputKey: 'output_tokens',
    outputDetailsKey: 'output_tokens_details',
    latencyMs: options.latencyMs,
  });
}

export function normalizeOpenAiChatCompletionsModelUsage(
  source: OpenAiChatCompletionsUsageSource,
  options?: OpenAiUsageNormalizationOptions,
): OpenAiNormalizedModelUsage;
export function normalizeOpenAiChatCompletionsModelUsage(
  source: unknown,
  options?: OpenAiUsageNormalizationOptions,
): OpenAiNormalizedModelUsage;
export function normalizeOpenAiChatCompletionsModelUsage(
  source: unknown,
  options: OpenAiUsageNormalizationOptions = {},
): OpenAiNormalizedModelUsage {
  const response = recordOf(source);
  const usage = recordOf(response?.['usage']);
  return normalize({
    endpoint: 'chat_completions',
    response,
    usage,
    inputKey: 'prompt_tokens',
    inputDetailsKey: 'prompt_tokens_details',
    outputKey: 'completion_tokens',
    outputDetailsKey: 'completion_tokens_details',
    latencyMs: options.latencyMs,
  });
}

function normalize(input: {
  readonly endpoint: OpenAiNormalizedModelUsage['endpoint'];
  readonly response: UnknownRecord | undefined;
  readonly usage: UnknownRecord | undefined;
  readonly inputKey: string;
  readonly inputDetailsKey: string;
  readonly outputKey: string;
  readonly outputDetailsKey: string;
  readonly latencyMs: unknown;
}): OpenAiNormalizedModelUsage {
  const malformedFields: string[] = [];
  const reportedInputTokens = counterField(
    input.usage,
    input.inputKey,
    `usage.${input.inputKey}`,
    malformedFields,
  );
  let cachedInputTokens = nestedCounterField(
    input.usage,
    input.inputDetailsKey,
    'cached_tokens',
    `usage.${input.inputDetailsKey}.cached_tokens`,
    malformedFields,
  );
  const outputTokens = counterField(
    input.usage,
    input.outputKey,
    `usage.${input.outputKey}`,
    malformedFields,
  );
  let reasoningTokens = nestedCounterField(
    input.usage,
    input.outputDetailsKey,
    'reasoning_tokens',
    `usage.${input.outputDetailsKey}.reasoning_tokens`,
    malformedFields,
  );

  if (
    hasValue(reportedInputTokens) &&
    hasValue(cachedInputTokens) &&
    cachedInputTokens.value > reportedInputTokens.value
  ) {
    const path = `usage.${input.inputDetailsKey}.cached_tokens`;
    malformedFields.push(path);
    cachedInputTokens = malformed('cached input tokens exceed reported input tokens');
  }
  if (
    hasValue(outputTokens) &&
    hasValue(reasoningTokens) &&
    reasoningTokens.value > outputTokens.value
  ) {
    const path = `usage.${input.outputDetailsKey}.reasoning_tokens`;
    malformedFields.push(path);
    reasoningTokens = malformed('reasoning tokens exceed reported output tokens');
  }

  const uncachedInputTokens = deriveUncachedInput(reportedInputTokens, cachedInputTokens);
  const returnedModelId = stringField(input.response, 'model', 'model', malformedFields);
  const serviceTier = serviceTierField(input.response, malformedFields);
  const serviceClass = serviceClassFor(serviceTier);
  const latencyMs = optionalLatencyField(input.latencyMs, malformedFields);
  const unavailableCacheWrite = unavailable<number>(
    'provider response does not expose cache writes',
  );
  const unavailableToolCost = unavailable<number>('provider response does not expose tool cost');
  const unavailableContainerCost = unavailable<number>(
    'provider response does not expose container cost',
  );
  const unavailableOtherCost = unavailable<number>(
    'provider response does not expose other metered cost',
  );

  const normalizedUsage: {
    inputTokens?: number;
    cachedInputTokens?: number;
    outputTokens?: number;
    classificationHint?: 'inferred';
  } = {};
  if (hasValue(uncachedInputTokens)) normalizedUsage.inputTokens = uncachedInputTokens.value;
  if (hasValue(cachedInputTokens)) normalizedUsage.cachedInputTokens = cachedInputTokens.value;
  if (hasValue(outputTokens)) normalizedUsage.outputTokens = outputTokens.value;
  const hasKnownTokenUsage = Object.keys(normalizedUsage).length > 0;
  if (hasKnownTokenUsage) normalizedUsage.classificationHint = 'inferred';

  return deepFreeze({
    contractVersion: 'openai-model-usage/v1',
    endpoint: input.endpoint,
    usage: normalizedUsage,
    reportedInputTokens,
    uncachedInputTokens,
    cachedInputTokens,
    cacheWriteTokens: unavailableCacheWrite,
    outputTokens,
    reasoningTokens,
    returnedModelId,
    serviceTier,
    serviceClass,
    latencyMs,
    toolCost: unavailableToolCost,
    containerCost: unavailableContainerCost,
    otherMeteredCost: unavailableOtherCost,
    classification: hasKnownTokenUsage ? 'inferred' : 'unknown',
    partial: true,
    malformedFields: [...new Set(malformedFields)].sort(),
  });
}

type UnknownRecord = Record<string, unknown>;

function recordOf(value: unknown): UnknownRecord | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : undefined;
}

function counterField(
  record: UnknownRecord | undefined,
  key: string,
  path: string,
  malformedFields: string[],
): OpenAiUsageField<number> {
  if (!record || !Object.hasOwn(record, key) || record[key] === undefined) {
    return unavailable(`${path} was not returned`);
  }
  const value = record[key];
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    Number.isInteger(value)
  ) {
    return observed(value);
  }
  malformedFields.push(path);
  return malformed(`${path} is not a non-negative integer`);
}

function nestedCounterField(
  record: UnknownRecord | undefined,
  detailsKey: string,
  counterKey: string,
  path: string,
  malformedFields: string[],
): OpenAiUsageField<number> {
  if (!record || !Object.hasOwn(record, detailsKey) || record[detailsKey] == null) {
    return unavailable(`${path} was not returned`);
  }
  const details = recordOf(record[detailsKey]);
  if (!details) {
    malformedFields.push(`usage.${detailsKey}`);
    return malformed(`usage.${detailsKey} is not an object`);
  }
  return counterField(details, counterKey, path, malformedFields);
}

function stringField(
  record: UnknownRecord | undefined,
  key: string,
  path: string,
  malformedFields: string[],
): OpenAiUsageField<string> {
  if (!record || !Object.hasOwn(record, key) || record[key] == null) {
    return unavailable(`${path} was not returned`);
  }
  const value = record[key];
  if (typeof value === 'string' && value.trim()) return observed(value.trim());
  malformedFields.push(path);
  return malformed(`${path} is not a non-empty string`);
}

function serviceTierField(
  response: UnknownRecord | undefined,
  malformedFields: string[],
): OpenAiUsageField<string> {
  const field = stringField(response, 'service_tier', 'service_tier', malformedFields);
  if (!hasValue(field)) return field;
  if (['auto', 'default', 'flex', 'scale', 'priority'].includes(field.value)) return field;
  malformedFields.push('service_tier');
  return malformed('service_tier is not recognized by the installed OpenAI SDK contract');
}

function serviceClassFor(
  serviceTier: OpenAiUsageField<string>,
): OpenAiUsageField<ModelServiceClass> {
  if (!hasValue(serviceTier)) return serviceTier;
  if (serviceTier.value === 'default') return observed('standard');
  if (serviceTier.value === 'flex') return observed('flex');
  if (serviceTier.value === 'priority' || serviceTier.value === 'scale') {
    return derived('fast', `provider service tier ${serviceTier.value} maps to fast`);
  }
  return unavailable('provider auto tier does not identify the effective service class');
}

function optionalLatencyField(value: unknown, malformedFields: string[]): OpenAiUsageField<number> {
  if (value === undefined) return unavailable('latency was not measured');
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return observed(value);
  malformedFields.push('latencyMs');
  return malformed('latencyMs is not a finite non-negative number');
}

function deriveUncachedInput(
  reported: OpenAiUsageField<number>,
  cached: OpenAiUsageField<number>,
): OpenAiUsageField<number> {
  if (!hasValue(reported)) return reported;
  if (hasValue(cached)) {
    return derived(
      reported.value - cached.value,
      'reported input includes cached input; uncached input is the conservative remainder',
    );
  }
  return derived(
    reported.value,
    'cached input was unavailable or malformed; all reported input is conservatively uncached',
  );
}

function unavailableFieldNames(normalized: OpenAiNormalizedModelUsage): readonly string[] {
  const fields = {
    uncachedInputTokens: normalized.uncachedInputTokens,
    cachedInputTokens: normalized.cachedInputTokens,
    cacheWriteTokens: normalized.cacheWriteTokens,
    outputTokens: normalized.outputTokens,
    reasoningTokens: normalized.reasoningTokens,
    returnedModelId: normalized.returnedModelId,
    serviceClass: normalized.serviceClass,
    latencyMs: normalized.latencyMs,
    toolCost: normalized.toolCost,
    containerCost: normalized.containerCost,
    otherMeteredCost: normalized.otherMeteredCost,
  };
  return [
    ...Object.entries(fields)
      .filter(([, field]) => field.availability !== 'observed' && field.availability !== 'derived')
      .map(([name]) => name),
    ...normalized.malformedFields,
  ]
    .filter((name, index, values) => values.indexOf(name) === index)
    .sort();
}

function hasValue<T>(
  field: OpenAiUsageField<T>,
): field is Extract<OpenAiUsageField<T>, { readonly value: T }> {
  return field.availability === 'observed' || field.availability === 'derived';
}

function observed<T>(value: T): OpenAiUsageField<T> {
  return { availability: 'observed', value };
}

function derived<T>(value: T, reason: string): OpenAiUsageField<T> {
  return { availability: 'derived', value, reason };
}

function unavailable<T>(reason: string): OpenAiUsageField<T> {
  return { availability: 'unavailable', reason };
}

function malformed<T>(reason: string): OpenAiUsageField<T> {
  return { availability: 'malformed', reason };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
