import {
  CANONICAL_REASONING_EFFORTS,
  createModelProviderCandidate,
  type CanonicalReasoningEffort,
  type ModelProviderCandidate,
  type ModelProviderRateBracketInput,
  type ModelQualityClass,
  type ModelServiceClass,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  ModelProviderCatalogPricingSnapshot,
  ModelProviderCatalogPricingSnapshotPort,
} from '../../../application/ports/outbound/model-cost-routing-ports.js';

export const OPENAI_GPT_5_6_CATALOG_REF = 'openai-gpt-5.6-provider-catalog/v1@2026-08-10' as const;
export const OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF = 'openai-gpt-5.6-pricing/v1@2026-08-10' as const;

type OpenAiGpt56ServicePricing = Readonly<
  Record<
    ModelServiceClass,
    {
      readonly short: ModelProviderRateBracketInput;
      readonly long: ModelProviderRateBracketInput;
    }
  >
>;

export interface OpenAiGpt56CatalogModelSnapshot {
  readonly id: 'gpt-5.6-sol' | 'gpt-5.6-terra' | 'gpt-5.6-luna';
  readonly qualityClass: ModelQualityClass;
  readonly contextWindowTokens: number;
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly longContextThresholdInputTokens: number;
  readonly endpoints: readonly ['responses', 'chat_completions', 'batch'];
  readonly pricing: OpenAiGpt56ServicePricing;
}

export interface OpenAiGpt56EndpointCompatibilitySnapshot {
  readonly variant: 'responses' | 'chat_completions' | 'chat_completions_function_tools' | 'batch';
  readonly endpoint: 'responses' | 'chat_completions' | 'batch';
  readonly supportedReasoningEfforts: readonly CanonicalReasoningEffort[];
  readonly serviceClasses: readonly ModelServiceClass[];
  readonly toolCapabilities: readonly string[];
  readonly modalityCapabilities: readonly string[];
  readonly structuredOutputCapabilities: readonly string[];
  readonly requestShapeCapabilities: readonly string[];
  readonly supportsStateReuse: boolean;
  readonly supportsDeferredExecution: boolean;
}

const endpointCompatibility = [
  {
    variant: 'responses',
    endpoint: 'responses',
    supportedReasoningEfforts: CANONICAL_REASONING_EFFORTS,
    serviceClasses: ['standard', 'flex', 'fast'],
    toolCapabilities: ['function'],
    modalityCapabilities: ['image', 'text'],
    structuredOutputCapabilities: ['json-schema'],
    requestShapeCapabilities: ['reasoning', 'reasoning-with-tools', 'tool-call'],
    supportsStateReuse: false,
    supportsDeferredExecution: false,
  },
  {
    variant: 'chat_completions',
    endpoint: 'chat_completions',
    supportedReasoningEfforts: CANONICAL_REASONING_EFFORTS,
    serviceClasses: ['standard', 'flex', 'fast'],
    toolCapabilities: [],
    modalityCapabilities: ['image', 'text'],
    structuredOutputCapabilities: ['json-schema'],
    requestShapeCapabilities: [],
    supportsStateReuse: false,
    supportsDeferredExecution: false,
  },
  {
    variant: 'chat_completions_function_tools',
    endpoint: 'chat_completions',
    supportedReasoningEfforts: ['none'],
    serviceClasses: ['standard', 'flex', 'fast'],
    toolCapabilities: ['function'],
    modalityCapabilities: ['image', 'text'],
    structuredOutputCapabilities: ['json-schema'],
    requestShapeCapabilities: [
      'chat_completions',
      'chat_completions_function_tools',
      'effective_reasoning_none',
      'tool-call',
    ],
    supportsStateReuse: false,
    supportsDeferredExecution: false,
  },
  {
    variant: 'batch',
    endpoint: 'batch',
    supportedReasoningEfforts: CANONICAL_REASONING_EFFORTS,
    serviceClasses: ['batch'],
    toolCapabilities: ['function'],
    modalityCapabilities: ['image', 'text'],
    structuredOutputCapabilities: ['json-schema'],
    requestShapeCapabilities: ['batch-request', 'tool-call'],
    supportsStateReuse: false,
    supportsDeferredExecution: true,
  },
] as const satisfies readonly OpenAiGpt56EndpointCompatibilitySnapshot[];

const models = [
  {
    id: 'gpt-5.6-sol',
    qualityClass: 'frontier',
    contextWindowTokens: 1_050_000,
    maxInputTokens: 922_000,
    maxOutputTokens: 128_000,
    longContextThresholdInputTokens: 272_000,
    endpoints: ['responses', 'chat_completions', 'batch'],
    pricing: {
      standard: {
        short: {
          inputPerMillionTokens: 5,
          cachedInputPerMillionTokens: 0.5,
          cacheWritePerMillionTokens: 6.25,
          outputPerMillionTokens: 30,
        },
        long: {
          inputPerMillionTokens: 10,
          cachedInputPerMillionTokens: 1,
          cacheWritePerMillionTokens: 12.5,
          outputPerMillionTokens: 45,
        },
      },
      batch: {
        short: {
          inputPerMillionTokens: 2.5,
          cachedInputPerMillionTokens: 0.25,
          cacheWritePerMillionTokens: 3.125,
          outputPerMillionTokens: 15,
        },
        long: {
          inputPerMillionTokens: 5,
          cachedInputPerMillionTokens: 0.5,
          cacheWritePerMillionTokens: 6.25,
          outputPerMillionTokens: 22.5,
        },
      },
      flex: {
        short: {
          inputPerMillionTokens: 2.5,
          cachedInputPerMillionTokens: 0.25,
          cacheWritePerMillionTokens: 3.125,
          outputPerMillionTokens: 15,
        },
        long: {
          inputPerMillionTokens: 5,
          cachedInputPerMillionTokens: 0.5,
          cacheWritePerMillionTokens: 6.25,
          outputPerMillionTokens: 22.5,
        },
      },
      fast: {
        short: {
          inputPerMillionTokens: 10,
          cachedInputPerMillionTokens: 1,
          cacheWritePerMillionTokens: 12.5,
          outputPerMillionTokens: 60,
        },
        long: {
          inputPerMillionTokens: 20,
          cachedInputPerMillionTokens: 2,
          cacheWritePerMillionTokens: 25,
          outputPerMillionTokens: 90,
        },
      },
    },
  },
  {
    id: 'gpt-5.6-terra',
    qualityClass: 'balanced',
    contextWindowTokens: 1_050_000,
    maxInputTokens: 922_000,
    maxOutputTokens: 128_000,
    longContextThresholdInputTokens: 272_000,
    endpoints: ['responses', 'chat_completions', 'batch'],
    pricing: {
      standard: {
        short: {
          inputPerMillionTokens: 2,
          cachedInputPerMillionTokens: 0.2,
          cacheWritePerMillionTokens: 2.5,
          outputPerMillionTokens: 12,
        },
        long: {
          inputPerMillionTokens: 4,
          cachedInputPerMillionTokens: 0.4,
          cacheWritePerMillionTokens: 5,
          outputPerMillionTokens: 18,
        },
      },
      batch: {
        short: {
          inputPerMillionTokens: 1,
          cachedInputPerMillionTokens: 0.1,
          cacheWritePerMillionTokens: 1.25,
          outputPerMillionTokens: 6,
        },
        long: {
          inputPerMillionTokens: 2,
          cachedInputPerMillionTokens: 0.2,
          cacheWritePerMillionTokens: 2.5,
          outputPerMillionTokens: 9,
        },
      },
      flex: {
        short: {
          inputPerMillionTokens: 1,
          cachedInputPerMillionTokens: 0.1,
          cacheWritePerMillionTokens: 1.25,
          outputPerMillionTokens: 6,
        },
        long: {
          inputPerMillionTokens: 2,
          cachedInputPerMillionTokens: 0.2,
          cacheWritePerMillionTokens: 2.5,
          outputPerMillionTokens: 9,
        },
      },
      fast: {
        short: {
          inputPerMillionTokens: 4,
          cachedInputPerMillionTokens: 0.4,
          cacheWritePerMillionTokens: 5,
          outputPerMillionTokens: 24,
        },
        long: {
          inputPerMillionTokens: 8,
          cachedInputPerMillionTokens: 0.8,
          cacheWritePerMillionTokens: 10,
          outputPerMillionTokens: 36,
        },
      },
    },
  },
  {
    id: 'gpt-5.6-luna',
    qualityClass: 'economy',
    contextWindowTokens: 1_050_000,
    maxInputTokens: 922_000,
    maxOutputTokens: 128_000,
    longContextThresholdInputTokens: 272_000,
    endpoints: ['responses', 'chat_completions', 'batch'],
    pricing: {
      standard: {
        short: {
          inputPerMillionTokens: 0.2,
          cachedInputPerMillionTokens: 0.02,
          cacheWritePerMillionTokens: 0.25,
          outputPerMillionTokens: 1.2,
        },
        long: {
          inputPerMillionTokens: 0.4,
          cachedInputPerMillionTokens: 0.04,
          cacheWritePerMillionTokens: 0.5,
          outputPerMillionTokens: 1.8,
        },
      },
      batch: {
        short: {
          inputPerMillionTokens: 0.1,
          cachedInputPerMillionTokens: 0.01,
          cacheWritePerMillionTokens: 0.125,
          outputPerMillionTokens: 0.6,
        },
        long: {
          inputPerMillionTokens: 0.2,
          cachedInputPerMillionTokens: 0.02,
          cacheWritePerMillionTokens: 0.25,
          outputPerMillionTokens: 0.9,
        },
      },
      flex: {
        short: {
          inputPerMillionTokens: 0.1,
          cachedInputPerMillionTokens: 0.01,
          cacheWritePerMillionTokens: 0.125,
          outputPerMillionTokens: 0.6,
        },
        long: {
          inputPerMillionTokens: 0.2,
          cachedInputPerMillionTokens: 0.02,
          cacheWritePerMillionTokens: 0.25,
          outputPerMillionTokens: 0.9,
        },
      },
      fast: {
        short: {
          inputPerMillionTokens: 0.4,
          cachedInputPerMillionTokens: 0.04,
          cacheWritePerMillionTokens: 0.5,
          outputPerMillionTokens: 2.4,
        },
        long: {
          inputPerMillionTokens: 0.8,
          cachedInputPerMillionTokens: 0.08,
          cacheWritePerMillionTokens: 1,
          outputPerMillionTokens: 3.6,
        },
      },
    },
  },
] as const satisfies readonly OpenAiGpt56CatalogModelSnapshot[];

export const OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT = deepFreeze({
  schemaVersion: 1,
  catalogVersion: 1,
  status: 'report_only',
  contractRef:
    'artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/model-execution-cost.policy.md',
  catalogRef: OPENAI_GPT_5_6_CATALOG_REF,
  pricingSnapshotRef: OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF,
  providerId: 'openai',
  familyId: 'gpt-5.6',
  observedAt: '2026-08-10',
  authorityEffect: 'none',
  currency: 'USD',
  tokenRateUnit: 'per_million_tokens',
  aliases: { 'gpt-5.6': 'gpt-5.6-sol' },
  canonicalReasoningEfforts: CANONICAL_REASONING_EFFORTS,
  defaultReasoningEffort: 'medium',
  sourceRefs: [
    'https://developers.openai.com/api/docs/guides/model-guidance?model=gpt-5.6',
    'https://developers.openai.com/api/docs/pricing',
    'https://developers.openai.com/api/docs/models/gpt-5.6-sol',
    'https://developers.openai.com/api/docs/models/gpt-5.6-terra',
    'https://developers.openai.com/api/docs/models/gpt-5.6-luna',
  ],
  endpointCompatibility,
  models,
  compatibilityRules: [
    {
      id: 'chat_completions_function_tools',
      requirement: 'effective_reasoning_none',
      fallback: 'use_responses_when_reasoning_and_tools_are_both_required',
    },
    {
      id: 'surface_reasoning_extension',
      requirement: 'record_separate_surface_preset_and_capability_snapshot',
      fallback: 'do_not_infer_portable_effort_equivalence',
    },
  ],
  guardrails: [
    'Live provider documentation is authoritative for refreshes.',
    'A catalog refresh creates a new revision and never rewrites historical decisions.',
    'The family alias must not hide the returned model identity in usage evidence.',
    'Pro, persisted reasoning, explicit caching, programmatic tool calling, and multi-agent behavior are separate opt-in changes.',
  ],
} as const);

export function resolveOpenAiGpt56ModelAlias(modelId: string): string {
  return modelId === 'gpt-5.6'
    ? OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.aliases['gpt-5.6']
    : modelId;
}

/** The source catalog defines long pricing as input tokens strictly greater than its threshold. */
function inclusiveFirstLongInputToken(exclusiveThreshold: number): number {
  return exclusiveThreshold + 1;
}

export function createOpenAiGpt56ProviderCandidates(): readonly ModelProviderCandidate[] {
  const candidates: ModelProviderCandidate[] = [];
  for (const model of OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.models) {
    for (const compatibility of OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.endpointCompatibility) {
      for (const serviceClass of compatibility.serviceClasses) {
        const pricing = model.pricing[serviceClass];
        candidates.push(
          createModelProviderCandidate({
            candidateRef: [
              OPENAI_GPT_5_6_CATALOG_REF,
              model.id,
              compatibility.variant,
              serviceClass,
            ].join(':'),
            providerId: 'openai',
            modelId: model.id,
            qualityClass: model.qualityClass,
            supportedReasoningEfforts: compatibility.supportedReasoningEfforts,
            serviceClasses: [serviceClass],
            endpoints: [compatibility.endpoint],
            toolCapabilities: compatibility.toolCapabilities,
            modalityCapabilities: compatibility.modalityCapabilities,
            structuredOutputCapabilities: compatibility.structuredOutputCapabilities,
            requestShapeCapabilities: compatibility.requestShapeCapabilities,
            acceptanceCapabilities: [],
            supportsStateReuse: compatibility.supportsStateReuse,
            supportsDeferredExecution: compatibility.supportsDeferredExecution,
            contextWindowTokens: model.contextWindowTokens,
            maxOutputTokens: model.maxOutputTokens,
            pricingSnapshotRef: OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF,
            rateCard: {
              short: pricing.short,
              long: pricing.long,
              longContextThresholdInputTokens: inclusiveFirstLongInputToken(
                model.longContextThresholdInputTokens,
              ),
            },
          }),
        );
      }
    }
  }
  return Object.freeze(candidates);
}

export const OPENAI_GPT_5_6_PROVIDER_CATALOG_PRICING_SNAPSHOT =
  deepFreeze<ModelProviderCatalogPricingSnapshot>({
    schemaVersion: OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.schemaVersion,
    catalogVersion: OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.catalogVersion,
    catalogRef: OPENAI_GPT_5_6_CATALOG_REF,
    observedAt: OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.observedAt,
    sourceRefs: OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT.sourceRefs,
    candidates: createOpenAiGpt56ProviderCandidates(),
    authorityEffect: 'none',
  });

export class OpenAiGpt56ProviderCatalogAdapter implements ModelProviderCatalogPricingSnapshotPort {
  readSnapshot(): ModelProviderCatalogPricingSnapshot {
    return OPENAI_GPT_5_6_PROVIDER_CATALOG_PRICING_SNAPSHOT;
  }

  snapshot(): typeof OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT {
    return OPENAI_GPT_5_6_PROVIDER_CATALOG_SNAPSHOT;
  }

  candidates(): readonly ModelProviderCandidate[] {
    return createOpenAiGpt56ProviderCandidates();
  }
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
