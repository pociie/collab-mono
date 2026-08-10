export interface OpenAiLegacyGenerationUsageBaseline {
  readonly input_tokens?: number;
  readonly output_tokens?: number;
}

export interface UnavailableUsageDetailBaseline {
  readonly availability: 'unavailable';
}

export interface ObservedUsageDetailBaseline<T> {
  readonly availability: 'observed';
  readonly value: T;
}

export const OPENAI_LEGACY_USAGE_BASELINE = {
  generationSpans: [
    { usage: { input_tokens: 13, output_tokens: 7 } },
    { usage: { input_tokens: 5, output_tokens: 3 } },
  ] as const satisfies readonly {
    readonly usage: OpenAiLegacyGenerationUsageBaseline;
  }[],
  observed: {
    totalInputAndOutputTokens: {
      availability: 'observed',
      value: 28,
    },
    executionTimeMs: {
      availability: 'observed',
      value: 1_500,
    },
    executionOutcome: {
      availability: 'observed',
      value: 'completed',
    },
  } as const satisfies Readonly<Record<string, ObservedUsageDetailBaseline<unknown>>>,
  detailedUsage: {
    uncachedInputTokens: { availability: 'unavailable' },
    cachedInputTokens: { availability: 'unavailable' },
    cacheWriteTokens: { availability: 'unavailable' },
    outputTokens: { availability: 'unavailable' },
    reasoningTokens: { availability: 'unavailable' },
    toolOrContainerCost: { availability: 'unavailable' },
    returnedModelId: { availability: 'unavailable' },
    serviceTier: { availability: 'unavailable' },
    retryCount: { availability: 'unavailable' },
    validationOutcome: { availability: 'unavailable' },
  } as const satisfies Readonly<Record<string, UnavailableUsageDetailBaseline>>,
} as const;
