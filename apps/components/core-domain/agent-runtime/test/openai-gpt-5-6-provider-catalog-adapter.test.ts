import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT,
  OpenAiGpt56ProviderCatalogAdapter,
  resolveOpenAiGpt56ModelAlias,
} from '../adapters/outbound/model-execution/openai-gpt-5-6-provider-catalog-adapter.js';
import {
  calculateNormalizedCost,
  type ModelProviderCandidate,
  type ModelServiceClass,
} from '../domain/execution-configuration/model-cost-routing-policy.js';

interface SourceRateBracket {
  readonly input: number;
  readonly cachedInput: number;
  readonly cacheWrite: number;
  readonly output: number;
}

interface SourceProviderCatalog {
  readonly schemaVersion: number;
  readonly catalogVersion: number;
  readonly status: 'report_only';
  readonly contractRef: string;
  readonly providerId: string;
  readonly familyId: string;
  readonly observedAt: string;
  readonly authorityEffect: 'none';
  readonly currency: 'USD';
  readonly tokenRateUnit: 'per_million_tokens';
  readonly sourceRefs: readonly string[];
  readonly aliases: Readonly<Record<string, string>>;
  readonly canonicalReasoningEfforts: readonly string[];
  readonly defaultReasoningEffort: string;
  readonly compatibilityRules: readonly unknown[];
  readonly guardrails: readonly string[];
  readonly models: readonly {
    readonly id: string;
    readonly qualityClass: string;
    readonly contextWindowTokens: number;
    readonly maxInputTokens: number;
    readonly maxOutputTokens: number;
    readonly longContextThresholdInputTokens: number;
    readonly endpoints: readonly string[];
    readonly pricing: Readonly<
      Record<
        ModelServiceClass,
        { readonly short: SourceRateBracket; readonly long: SourceRateBracket }
      >
    >;
  }[];
}

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../');
const sourceCatalog = JSON.parse(
  readFileSync(
    resolve(
      repositoryRoot,
      'artifacts/loop-architecture/package/openai-gpt-5-6-provider-catalog.json',
    ),
    'utf8',
  ),
) as SourceProviderCatalog;

function rateBracket(source: SourceRateBracket) {
  return {
    inputPerMillionTokens: source.input,
    cachedInputPerMillionTokens: source.cachedInput,
    cacheWritePerMillionTokens: source.cacheWrite,
    outputPerMillionTokens: source.output,
  };
}

function candidateWith(
  candidates: readonly ModelProviderCandidate[],
  predicate: (candidate: ModelProviderCandidate) => boolean,
): ModelProviderCandidate {
  const candidate = candidates.find(predicate);
  expect(candidate).toBeDefined();
  return candidate!;
}

describe('OpenAiGpt56ProviderCatalogAdapter', () => {
  it('pins the versioned adapter snapshot to the source-controlled provider catalog', () => {
    const snapshot = OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT;

    expect(snapshot).toMatchObject({
      schemaVersion: sourceCatalog.schemaVersion,
      catalogVersion: sourceCatalog.catalogVersion,
      status: sourceCatalog.status,
      contractRef: sourceCatalog.contractRef,
      providerId: sourceCatalog.providerId,
      familyId: sourceCatalog.familyId,
      observedAt: sourceCatalog.observedAt,
      authorityEffect: sourceCatalog.authorityEffect,
      currency: sourceCatalog.currency,
      tokenRateUnit: sourceCatalog.tokenRateUnit,
      aliases: sourceCatalog.aliases,
      canonicalReasoningEfforts: sourceCatalog.canonicalReasoningEfforts,
      defaultReasoningEffort: sourceCatalog.defaultReasoningEffort,
      sourceRefs: sourceCatalog.sourceRefs,
      compatibilityRules: sourceCatalog.compatibilityRules,
      guardrails: sourceCatalog.guardrails,
    });
    expect(snapshot.models.map(model => model.id)).toEqual(
      sourceCatalog.models.map(model => model.id),
    );

    for (const sourceModel of sourceCatalog.models) {
      const model = snapshot.models.find(candidate => candidate.id === sourceModel.id);
      expect(model).toBeDefined();
      expect(model).toMatchObject({
        qualityClass: sourceModel.qualityClass,
        contextWindowTokens: sourceModel.contextWindowTokens,
        maxInputTokens: sourceModel.maxInputTokens,
        maxOutputTokens: sourceModel.maxOutputTokens,
        longContextThresholdInputTokens: sourceModel.longContextThresholdInputTokens,
        endpoints: sourceModel.endpoints,
      });
      for (const serviceClass of ['standard', 'batch', 'flex', 'fast'] as const) {
        expect(model?.pricing[serviceClass]).toEqual({
          short: rateBracket(sourceModel.pricing[serviceClass].short),
          long: rateBracket(sourceModel.pricing[serviceClass].long),
        });
      }
    }
  });

  it('maps endpoint and service compatibility into provider-neutral candidates', () => {
    const adapter = new OpenAiGpt56ProviderCatalogAdapter();
    const candidates = adapter.candidates();
    expect(candidates).toHaveLength(30);
    expect(adapter.readSnapshot()).toMatchObject({
      schemaVersion: 1,
      catalogVersion: 1,
      catalogRef: 'openai-gpt-5.6-provider-catalog/v1@2026-08-10',
      observedAt: '2026-08-10',
      candidates,
      authorityEffect: 'none',
    });
    expect(new Set(candidates.map(candidate => candidate.modelId))).toEqual(
      new Set(['gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna']),
    );
    expect(
      candidates.every(
        candidate => candidate.providerId === 'openai' && candidate.authorityEffect === 'none',
      ),
    ).toBe(true);

    const responses = candidateWith(
      candidates,
      candidate =>
        candidate.modelId === 'gpt-5.6-terra' &&
        candidate.endpoints[0] === 'responses' &&
        candidate.serviceClasses[0] === 'flex',
    );
    expect(responses).toMatchObject({
      qualityClass: 'balanced',
      supportedReasoningEfforts: ['high', 'low', 'max', 'medium', 'none', 'xhigh'],
      toolCapabilities: ['function'],
      modalityCapabilities: ['image', 'text'],
      structuredOutputCapabilities: ['json-schema'],
      requestShapeCapabilities: ['reasoning', 'reasoning-with-tools', 'tool-call'],
      supportsStateReuse: false,
      supportsDeferredExecution: false,
      contextWindowTokens: 1_050_000,
      maxOutputTokens: 128_000,
      rateCard: {
        short: {
          inputPerMillionTokens: 1,
          cachedInputPerMillionTokens: 0.1,
          cacheWritePerMillionTokens: 1.25,
          outputPerMillionTokens: 6,
        },
        longContextThresholdInputTokens: 272_001,
      },
    });

    const chatWithTools = candidateWith(
      candidates,
      candidate =>
        candidate.modelId === 'gpt-5.6-sol' &&
        candidate.endpoints[0] === 'chat_completions' &&
        candidate.toolCapabilities.includes('function') &&
        candidate.serviceClasses[0] === 'standard',
    );
    expect(chatWithTools.supportedReasoningEfforts).toEqual(['none']);
    expect(chatWithTools.requestShapeCapabilities).toContain('effective_reasoning_none');

    const chatWithoutTools = candidateWith(
      candidates,
      candidate =>
        candidate.modelId === 'gpt-5.6-sol' &&
        candidate.endpoints[0] === 'chat_completions' &&
        candidate.toolCapabilities.length === 0 &&
        candidate.serviceClasses[0] === 'standard',
    );
    expect(chatWithoutTools.supportedReasoningEfforts).toContain('high');

    const batch = candidateWith(
      candidates,
      candidate => candidate.modelId === 'gpt-5.6-luna' && candidate.endpoints[0] === 'batch',
    );
    expect(batch).toMatchObject({
      serviceClasses: ['batch'],
      supportsDeferredExecution: true,
    });
  });

  it('translates the provider-exclusive input threshold to the domain inclusive boundary', () => {
    const lunaStandard = candidateWith(
      new OpenAiGpt56ProviderCatalogAdapter().candidates(),
      candidate =>
        candidate.modelId === 'gpt-5.6-luna' &&
        candidate.endpoints[0] === 'responses' &&
        candidate.serviceClasses[0] === 'standard',
    );

    const atProviderExclusiveThreshold = calculateNormalizedCost({
      usage: {
        inputTokens: 272_000,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 0,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
        classificationHint: 'exact',
      },
      rateCard: lunaStandard.rateCard,
    });
    const firstLongInputToken = calculateNormalizedCost({
      usage: {
        inputTokens: 272_001,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 0,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
        classificationHint: 'exact',
      },
      rateCard: lunaStandard.rateCard,
    });

    expect(atProviderExclusiveThreshold).toMatchObject({ bracket: 'short', tokenCost: 0.0544 });
    expect(firstLongInputToken).toMatchObject({ bracket: 'long', tokenCost: 0.1088004 });
  });

  it('resolves the family alias without rewriting other or returned model ids', () => {
    expect(resolveOpenAiGpt56ModelAlias('gpt-5.6')).toBe('gpt-5.6-sol');
    expect(resolveOpenAiGpt56ModelAlias('gpt-5.6-terra')).toBe('gpt-5.6-terra');
    expect(Object.isFrozen(OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT)).toBe(true);
  });
});
