import { describe, expect, it } from 'vitest';
import {
  OpenAiModelUsageNormalizer,
  normalizeOpenAiChatCompletionsModelUsage,
  normalizeOpenAiResponsesModelUsage,
} from '../adapters/outbound/framework/openai-agents/openai-model-usage-normalizer.js';

describe('OpenAI model usage normalization', () => {
  it('normalizes Responses usage while preserving returned model and service evidence', () => {
    const normalized = normalizeOpenAiResponsesModelUsage(
      {
        model: 'gpt-5.6-terra-2026-08-10',
        service_tier: 'flex',
        usage: {
          input_tokens: 1_000,
          input_tokens_details: { cached_tokens: 250 },
          output_tokens: 400,
          output_tokens_details: { reasoning_tokens: 100 },
          total_tokens: 1_400,
        },
      },
      { latencyMs: 1_250 },
    );

    expect(normalized).toMatchObject({
      contractVersion: 'openai-model-usage/v1',
      endpoint: 'responses',
      usage: {
        inputTokens: 750,
        cachedInputTokens: 250,
        outputTokens: 400,
        classificationHint: 'inferred',
      },
      reportedInputTokens: { availability: 'observed', value: 1_000 },
      uncachedInputTokens: { availability: 'derived', value: 750 },
      cachedInputTokens: { availability: 'observed', value: 250 },
      outputTokens: { availability: 'observed', value: 400 },
      reasoningTokens: { availability: 'observed', value: 100 },
      returnedModelId: {
        availability: 'observed',
        value: 'gpt-5.6-terra-2026-08-10',
      },
      serviceTier: { availability: 'observed', value: 'flex' },
      serviceClass: { availability: 'observed', value: 'flex' },
      latencyMs: { availability: 'observed', value: 1_250 },
      classification: 'inferred',
      partial: true,
      malformedFields: [],
    });
  });

  it('normalizes Chat Completions prompt and completion usage', () => {
    const normalized = normalizeOpenAiChatCompletionsModelUsage({
      model: 'gpt-5.6-sol',
      service_tier: 'priority',
      usage: {
        prompt_tokens: 2_000,
        prompt_tokens_details: { cached_tokens: 500 },
        completion_tokens: 600,
        completion_tokens_details: { reasoning_tokens: 200 },
        total_tokens: 2_600,
      },
    });

    expect(normalized).toMatchObject({
      endpoint: 'chat_completions',
      usage: {
        inputTokens: 1_500,
        cachedInputTokens: 500,
        outputTokens: 600,
        classificationHint: 'inferred',
      },
      reasoningTokens: { availability: 'observed', value: 200 },
      returnedModelId: { availability: 'observed', value: 'gpt-5.6-sol' },
      serviceTier: { availability: 'observed', value: 'priority' },
      serviceClass: { availability: 'derived', value: 'fast' },
      latencyMs: { availability: 'unavailable' },
    });
  });

  it('treats all input as conservatively uncached when cache detail is unavailable', () => {
    const normalized = normalizeOpenAiResponsesModelUsage({
      usage: {
        input_tokens: 90,
        output_tokens: 10,
      },
      service_tier: 'auto',
    });

    expect(normalized.usage).toEqual({
      inputTokens: 90,
      outputTokens: 10,
      classificationHint: 'inferred',
    });
    expect(normalized.uncachedInputTokens).toMatchObject({
      availability: 'derived',
      value: 90,
    });
    expect(normalized.cachedInputTokens).toMatchObject({ availability: 'unavailable' });
    expect(normalized.returnedModelId).toMatchObject({ availability: 'unavailable' });
    expect(normalized.serviceTier).toEqual({ availability: 'observed', value: 'auto' });
    expect(normalized.serviceClass).toMatchObject({ availability: 'unavailable' });
  });

  it('keeps cache writes and metered tool/container costs unavailable rather than zero', () => {
    const normalized = normalizeOpenAiChatCompletionsModelUsage({
      model: 'gpt-5.6-luna',
      usage: {
        prompt_tokens: 12,
        completion_tokens: 3,
        total_tokens: 15,
      },
    });

    expect(normalized.cacheWriteTokens).toMatchObject({ availability: 'unavailable' });
    expect(normalized.toolCost).toMatchObject({ availability: 'unavailable' });
    expect(normalized.containerCost).toMatchObject({ availability: 'unavailable' });
    expect(normalized.otherMeteredCost).toMatchObject({ availability: 'unavailable' });
    expect(normalized.usage).not.toHaveProperty('cacheWriteTokens');
    expect(normalized.usage).not.toHaveProperty('toolCost');
    expect(normalized.usage).not.toHaveProperty('containerCost');
    expect(JSON.stringify(normalized)).not.toMatch(
      /"(cacheWriteTokens|toolCost|containerCost)":\{"availability":"observed","value":0/,
    );
  });

  it('projects Responses usage through the endpoint-discriminated application port without inventing values', () => {
    const normalized = new OpenAiModelUsageNormalizer().normalize({
      providerId: 'openai',
      requestedModelId: 'gpt-5.6',
      endpoint: 'responses',
      latencyMs: 750,
      providerResponse: {
        model: 'gpt-5.6-sol-2026-08-10',
        service_tier: 'default',
        usage: {
          input_tokens: 100,
          input_tokens_details: { cached_tokens: 20 },
          output_tokens: 30,
          output_tokens_details: { reasoning_tokens: 5 },
        },
      },
    });

    expect(normalized).toEqual({
      requestedModelId: 'gpt-5.6',
      returnedModelId: 'gpt-5.6-sol-2026-08-10',
      serviceClass: 'standard',
      reasoningTokens: 5,
      usage: {
        inputTokens: 80,
        cachedInputTokens: 20,
        outputTokens: 30,
        classificationHint: 'inferred',
      },
      latencyMs: 750,
      unknownFields: ['cacheWriteTokens', 'containerCost', 'otherMeteredCost', 'toolCost'],
    });
  });

  it('projects Chat Completions usage only when the input explicitly selects that endpoint', () => {
    const normalized = new OpenAiModelUsageNormalizer().normalize({
      providerId: 'openai',
      requestedModelId: 'gpt-5.6',
      endpoint: 'chat_completions',
      latencyMs: 750,
      providerResponse: {
        model: 'gpt-5.6-terra-2026-08-10',
        service_tier: 'flex',
        usage: {
          prompt_tokens: 100,
          prompt_tokens_details: { cached_tokens: 20 },
          completion_tokens: 30,
          completion_tokens_details: { reasoning_tokens: 5 },
        },
      },
    });

    expect(normalized).toEqual({
      requestedModelId: 'gpt-5.6',
      returnedModelId: 'gpt-5.6-terra-2026-08-10',
      serviceClass: 'flex',
      reasoningTokens: 5,
      usage: {
        inputTokens: 80,
        cachedInputTokens: 20,
        outputTokens: 30,
        classificationHint: 'inferred',
      },
      latencyMs: 750,
      unknownFields: ['cacheWriteTokens', 'containerCost', 'otherMeteredCost', 'toolCost'],
    });
  });

  it('does not infer an endpoint from a mismatched provider response and rejects invalid endpoint values', () => {
    const normalizer = new OpenAiModelUsageNormalizer();
    const mismatched = normalizer.normalize({
      providerId: 'openai',
      requestedModelId: 'gpt-5.6',
      endpoint: 'responses',
      latencyMs: 750,
      providerResponse: {
        usage: { prompt_tokens: 100, completion_tokens: 30 },
      },
    });

    expect(mismatched.usage).toEqual({});
    expect(mismatched.unknownFields).toEqual([
      'cacheWriteTokens',
      'cachedInputTokens',
      'containerCost',
      'otherMeteredCost',
      'outputTokens',
      'reasoningTokens',
      'returnedModelId',
      'serviceClass',
      'toolCost',
      'uncachedInputTokens',
    ]);
    expect(() =>
      normalizer.normalize({
        providerId: 'openai',
        requestedModelId: 'gpt-5.6',
        endpoint: 'batch' as never,
        latencyMs: 750,
        providerResponse: {},
      }),
    ).toThrow('requires a supported endpoint');
  });

  it('reports malformed and partial provider values without fabricating counters', () => {
    const normalized = normalizeOpenAiResponsesModelUsage(
      {
        model: '   ',
        service_tier: 'mystery',
        usage: {
          input_tokens: 100,
          input_tokens_details: { cached_tokens: 150 },
          output_tokens: '40',
          output_tokens_details: { reasoning_tokens: -1 },
        },
      },
      { latencyMs: -10 },
    );

    expect(normalized.usage).toEqual({
      inputTokens: 100,
      classificationHint: 'inferred',
    });
    expect(normalized.uncachedInputTokens).toMatchObject({
      availability: 'derived',
      value: 100,
    });
    expect(normalized.cachedInputTokens).toMatchObject({ availability: 'malformed' });
    expect(normalized.outputTokens).toMatchObject({ availability: 'malformed' });
    expect(normalized.reasoningTokens).toMatchObject({ availability: 'malformed' });
    expect(normalized.returnedModelId).toMatchObject({ availability: 'malformed' });
    expect(normalized.serviceTier).toMatchObject({ availability: 'malformed' });
    expect(normalized.latencyMs).toMatchObject({ availability: 'malformed' });
    expect(normalized.malformedFields).toEqual([
      'latencyMs',
      'model',
      'service_tier',
      'usage.input_tokens_details.cached_tokens',
      'usage.output_tokens',
      'usage.output_tokens_details.reasoning_tokens',
    ]);
  });

  it('returns an unknown partial observation when the provider usage is absent', () => {
    const normalized = normalizeOpenAiChatCompletionsModelUsage({});

    expect(normalized.usage).toEqual({});
    expect(normalized.classification).toBe('unknown');
    expect(normalized.partial).toBe(true);
    expect(normalized.reportedInputTokens).toMatchObject({ availability: 'unavailable' });
    expect(normalized.outputTokens).toMatchObject({ availability: 'unavailable' });
    expect(normalized.malformedFields).toEqual([]);
  });
});
