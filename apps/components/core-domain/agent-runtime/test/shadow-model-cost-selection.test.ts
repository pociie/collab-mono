import { describe, expect, it } from 'vitest';
import { resolveExecutableModel } from '../application/model-execution/model-settings-resolver.js';
import {
  ShadowModelCostSelectionUseCase,
  type ShadowModelCostSelectionInput,
} from '../application/model-execution/shadow-model-cost-selection.js';
import type {
  ModelProviderCatalogPricingSnapshot,
  ShadowModelCostDecisionObservation,
} from '../application/ports/outbound/model-cost-routing-ports.js';
import type { ModelProviderCandidateInput } from '../domain/execution-configuration/model-cost-routing-policy.js';

const candidate = (
  overrides: Partial<ModelProviderCandidateInput> = {},
): ModelProviderCandidateInput => ({
  candidateRef: 'candidate-balanced',
  providerId: 'openai',
  modelId: 'gpt-balanced',
  qualityClass: 'balanced',
  supportedReasoningEfforts: ['medium'],
  serviceClasses: ['standard'],
  endpoints: ['responses'],
  toolCapabilities: ['function'],
  modalityCapabilities: ['text'],
  structuredOutputCapabilities: ['json-schema'],
  requestShapeCapabilities: ['tool-call'],
  acceptanceCapabilities: ['validator'],
  supportsStateReuse: true,
  supportsDeferredExecution: true,
  contextWindowTokens: 100_000,
  maxOutputTokens: 10_000,
  pricingSnapshotRef: 'pricing-v1',
  rateCard: {
    short: {
      inputPerMillionTokens: 2,
      cachedInputPerMillionTokens: 0.2,
      cacheWritePerMillionTokens: 2.5,
      outputPerMillionTokens: 12,
    },
  },
  ...overrides,
});

const selectionInput = (
  overrides: Partial<ShadowModelCostSelectionInput> = {},
): ShadowModelCostSelectionInput => ({
  decisionRef: 'decision-1',
  observationRef: 'observation-1',
  escalationPolicyRef: 'escalation-v1',
  workload: {
    workloadRef: 'workload-1',
    sliceRef: 'slice-1',
    assignmentRef: 'assignment-1',
    taskClass: 'implementation',
    outputContractRef: 'contract-1',
    riskClass: 'medium',
    uncertaintyClass: 'medium',
    reversibility: 'bounded',
    expectedInputTokens: 1_000,
    expectedCachedInputTokens: 100,
    expectedCacheWriteTokens: 0,
    expectedOutputTokens: 500,
    contextClass: 'short',
    latencyClass: 'normal',
    endpointRequirements: ['responses'],
    toolRequirements: ['function'],
    modalityRequirements: ['text'],
    structuredOutputRequirements: ['json-schema'],
    requestShapeRequirements: ['tool-call'],
    acceptanceRequirements: ['validator'],
    requiresStateReuse: true,
    deferredExecutionAllowed: false,
    validationStrength: 'deterministic',
    priorAttemptFingerprintRefs: [],
    evidenceRefs: ['evidence-1'],
  },
  roleBounds: {
    roleRef: 'role-1',
    allowedQualityClasses: ['economy', 'balanced', 'frontier'],
    allowedReasoningEfforts: ['low', 'medium', 'high'],
    allowedServiceClasses: ['standard'],
  },
  envelope: {
    envelopeRef: 'envelope-1',
    currency: 'USD',
    maxEstimatedCostPerCall: 10,
    maxActualCostPerAssignment: 20,
    maxActualCostPerPhase: 50,
    maxAttempts: 2,
    maxAutomaticEscalations: 1,
    allowedQualityClasses: ['economy', 'balanced', 'frontier'],
    allowedReasoningEfforts: ['low', 'medium', 'high'],
    allowedServiceClasses: ['standard'],
    warningThresholdRatio: 0.8,
    budgetOwner: 'owner-1',
  },
  ...overrides,
});

const catalog = (
  candidates: readonly ModelProviderCandidateInput[],
): ModelProviderCatalogPricingSnapshot => ({
  schemaVersion: 1,
  catalogVersion: 1,
  catalogRef: 'catalog-v1',
  observedAt: '2026-08-10',
  sourceRefs: ['catalog-source'],
  candidates,
  authorityEffect: 'none',
});

const createUseCase = (input: {
  readonly candidates: readonly ModelProviderCandidateInput[];
  readonly observations?: ShadowModelCostDecisionObservation[];
  readonly observerFailure?: Error;
}) =>
  new ShadowModelCostSelectionUseCase({
    catalog: { readSnapshot: () => catalog(input.candidates) },
    clock: { now: () => new Date('2026-08-10T03:00:00.000Z') },
    observer: {
      observe(observation) {
        if (input.observerFailure) throw input.observerFailure;
        input.observations?.push(observation);
      },
    },
  });

describe('ShadowModelCostSelectionUseCase', () => {
  it('creates a deterministic report-only decision and applies user input only as narrowing', () => {
    const observations: ShadowModelCostDecisionObservation[] = [];
    const candidates = [
      candidate({
        candidateRef: 'candidate-economy',
        modelId: 'gpt-economy',
        qualityClass: 'economy',
      }),
      candidate(),
    ];
    const useCase = createUseCase({ candidates, observations });
    const input = selectionInput({
      userNarrowing: { modelIds: ['gpt-balanced'] },
      evaluations: [{ candidateRef: 'candidate-balanced', estimatedSuccessProbability: 0.8 }],
    });

    const first = useCase.conduct(input);
    const second = useCase.conduct(input);

    expect(second).toEqual(first);
    expect(first).toMatchObject({
      status: 'decision_created',
      decision: {
        modelId: 'gpt-balanced',
        providerCatalogRef: 'catalog-v1',
        authorityEffect: 'none',
      },
      observationDelivery: { status: 'recorded' },
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    });
    expect(first.compatibility.map(entry => [entry.candidate.modelId, entry.compatible])).toEqual([
      ['gpt-balanced', true],
      ['gpt-economy', false],
    ]);
    expect(observations).toHaveLength(2);
    expect(observations[0]?.observedAt).toBe('2026-08-10T03:00:00.000Z');
  });

  it('observes no compatible candidate instead of adding a user-requested model', () => {
    const observations: ShadowModelCostDecisionObservation[] = [];
    const result = createUseCase({ candidates: [candidate()], observations }).conduct(
      selectionInput({ userNarrowing: { modelIds: ['unlisted-model'] } }),
    );

    expect(result).toMatchObject({
      status: 'no_compatible_candidate',
      observation: {
        status: 'no_compatible_candidate',
        reasonCodes: ['NARROWED_OUT', 'NO_COMPATIBLE_CANDIDATE', 'REPORT_ONLY'],
      },
      observationDelivery: { status: 'recorded' },
      currentExecutableSelectionEffect: 'none',
    });
    expect(result.decision).toBeUndefined();
    expect(result.compatibility).toHaveLength(1);
    expect(result.compatibility[0]?.candidate.modelId).toBe('gpt-balanced');
    expect(observations).toHaveLength(1);
  });

  it('keeps unavailable long-context pricing unknown and partial', () => {
    const result = createUseCase({ candidates: [candidate()] }).conduct(
      selectionInput({
        workload: {
          ...selectionInput().workload,
          contextClass: 'long',
        },
      }),
    );

    expect(result).toMatchObject({
      status: 'no_compatible_candidate',
      compatibility: [
        {
          compatible: false,
          rejectionCodes: ['LONG_CONTEXT_PRICING_UNAVAILABLE'],
          estimatedCost: {
            bracket: 'long',
            classification: 'unknown',
            partial: true,
          },
        },
      ],
    });
    expect(result.compatibility[0]?.estimatedCost.totalCost).toBeUndefined();
  });

  it('isolates observer failure and reports it without discarding the decision', () => {
    const result = createUseCase({
      candidates: [candidate()],
      observerFailure: new Error('observer unavailable'),
    }).conduct(selectionInput());

    expect(result).toMatchObject({
      status: 'decision_created',
      decision: { modelId: 'gpt-balanced', authorityEffect: 'none' },
      observationDelivery: { status: 'failed', message: 'observer unavailable' },
      currentExecutableSelectionEffect: 'none',
    });
  });

  it('returns deeply immutable decision evidence without retaining catalog arrays', () => {
    const sourceEfforts: ('medium' | 'high')[] = ['medium'];
    const sourceCandidate = candidate({ supportedReasoningEfforts: sourceEfforts });
    const result = createUseCase({ candidates: [sourceCandidate] }).conduct(selectionInput());

    sourceEfforts.push('high');
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.compatibility)).toBe(true);
    expect(Object.isFrozen(result.compatibility[0]?.candidate.rateCard.short)).toBe(true);
    expect(() => (result.observation.reasonCodes as string[]).push('MUTATED')).toThrow(TypeError);
    expect(result.compatibility[0]?.candidate.modelId).toBe('gpt-balanced');
    expect(result.compatibility[0]?.candidate.supportedReasoningEfforts).toEqual(['medium']);
  });

  it('has zero effect on current executable model resolution', () => {
    const resolverInput = {
      providers: [{ id: 'codex', kind: 'openai' as const, models: ['gpt-5.5'] }],
      credentials: [{ providerId: 'openai', authenticated: true }],
    };
    const before = resolveExecutableModel(resolverInput);
    const shadow = createUseCase({ candidates: [candidate()] }).conduct(selectionInput());
    const after = resolveExecutableModel(resolverInput);

    expect(after).toEqual(before);
    expect(after).toMatchObject({ ok: true, config: { model: 'gpt-5.5' } });
    expect(shadow).toMatchObject({
      status: 'decision_created',
      decision: { modelId: 'gpt-balanced' },
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    });
  });
});
