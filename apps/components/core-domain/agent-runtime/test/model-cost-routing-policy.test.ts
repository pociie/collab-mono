import { describe, expect, it } from 'vitest';
import {
  CanonicalReasoningEffortValue,
  aggregateAssignmentPhaseExpectedCostPerSuccess,
  calculateNormalizedCost,
  createFailureFingerprint,
  createModelCostEnvelope,
  createModelExecutionPolicyDecision,
  createModelExecutionUsageObservation,
  createModelProviderCandidate,
  createModelRoleBounds,
  createModelWorkloadFacts,
  determineModelCostOutcome,
  filterCompatibleProviderCandidates,
  isSameStrategyRetryRejected,
  rankCompatibleProviderCandidates,
  strategyRefForExecution,
} from '../domain/execution-configuration/model-cost-routing-policy.js';

const workload = () =>
  createModelWorkloadFacts({
    workloadRef: 'workload-1',
    sliceRef: 'slice-1',
    assignmentRef: 'assignment-1',
    taskClass: 'implementation',
    outputContractRef: 'contract-1',
    riskClass: 'medium',
    uncertaintyClass: 'medium',
    reversibility: 'bounded',
    expectedInputTokens: 1_000,
    expectedCachedInputTokens: 200,
    expectedCacheWriteTokens: 100,
    expectedOutputTokens: 500,
    contextClass: 'short',
    latencyClass: 'normal',
    endpointRequirements: ['responses'],
    toolRequirements: ['function'],
    modalityRequirements: ['text'],
    structuredOutputRequirements: ['json-schema'],
    requestShapeRequirements: ['tool-call'],
    acceptanceRequirements: ['validator-1'],
    requiresStateReuse: true,
    deferredExecutionAllowed: false,
    validationStrength: 'deterministic',
    priorAttemptFingerprintRefs: [],
    evidenceRefs: ['evidence-1'],
  });

const envelope = (overrides: Partial<Parameters<typeof createModelCostEnvelope>[0]> = {}) =>
  createModelCostEnvelope({
    envelopeRef: 'envelope-1',
    currency: 'USD',
    maxEstimatedCostPerCall: 10,
    maxActualCostPerAssignment: 20,
    maxActualCostPerPhase: 50,
    maxAttempts: 2,
    maxAutomaticEscalations: 1,
    allowedQualityClasses: ['economy', 'balanced', 'frontier'],
    allowedReasoningEfforts: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
    allowedServiceClasses: ['standard', 'batch', 'flex', 'fast'],
    warningThresholdRatio: 0.8,
    budgetOwner: 'owner-1',
    ...overrides,
  });

const bounds = (overrides: Partial<Parameters<typeof createModelRoleBounds>[0]> = {}) =>
  createModelRoleBounds({
    roleRef: 'role-1',
    allowedQualityClasses: ['economy', 'balanced', 'frontier'],
    allowedReasoningEfforts: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
    allowedServiceClasses: ['standard', 'batch', 'flex', 'fast'],
    ...overrides,
  });

const candidate = (overrides: Partial<Parameters<typeof createModelProviderCandidate>[0]> = {}) =>
  createModelProviderCandidate({
    candidateRef: 'candidate-1',
    providerId: 'provider-a',
    modelId: 'model-a',
    qualityClass: 'balanced',
    supportedReasoningEfforts: ['medium'],
    serviceClasses: ['standard'],
    endpoints: ['responses'],
    toolCapabilities: ['function'],
    modalityCapabilities: ['text'],
    structuredOutputCapabilities: ['json-schema'],
    requestShapeCapabilities: ['tool-call'],
    acceptanceCapabilities: ['validator-1'],
    supportsStateReuse: true,
    supportsDeferredExecution: true,
    contextWindowTokens: 10_000,
    maxOutputTokens: 2_000,
    pricingSnapshotRef: 'pricing-1',
    rateCard: {
      short: {
        inputPerMillionTokens: 2,
        cachedInputPerMillionTokens: 1,
        cacheWritePerMillionTokens: 3,
        outputPerMillionTokens: 8,
      },
      long: {
        inputPerMillionTokens: 4,
        cachedInputPerMillionTokens: 2,
        cacheWritePerMillionTokens: 6,
        outputPerMillionTokens: 16,
      },
      longContextThresholdInputTokens: 2_000,
    },
    ...overrides,
  });

describe('model cost routing policy', () => {
  it('supports every canonical effort while exposing only legacy compatibility reads', () => {
    expect(CanonicalReasoningEffortValue.from('none').legacyProjection()).toBeUndefined();
    expect(CanonicalReasoningEffortValue.from('low').legacyProjection()).toBe('low');
    expect(CanonicalReasoningEffortValue.from('medium').legacyProjection()).toBe('medium');
    expect(CanonicalReasoningEffortValue.from('high').legacyProjection()).toBe('high');
    expect(CanonicalReasoningEffortValue.from('xhigh').legacyProjection()).toBeUndefined();
    expect(CanonicalReasoningEffortValue.from('max').legacyProjection()).toBeUndefined();
  });

  it('rejects malformed workload, budget, role, candidate, and pricing facts', () => {
    expect(() =>
      createModelWorkloadFacts({ ...workload(), workloadRef: ' ', expectedOutputTokens: -1 }),
    ).toThrow('workloadRef');
    expect(() => createModelWorkloadFacts({ ...workload(), riskClass: 'urgent' as never })).toThrow(
      'riskClass',
    );
    expect(() =>
      createModelWorkloadFacts({ ...workload(), requiresStateReuse: 'yes' as never }),
    ).toThrow('requiresStateReuse');
    expect(() => envelope({ warningThresholdRatio: 0 })).toThrow('warningThresholdRatio');
    expect(() => bounds({ allowedQualityClasses: [] })).toThrow('allowedQualityClasses');
    expect(() => candidate({ contextWindowTokens: 1.5 })).toThrow('contextWindowTokens');
    expect(() =>
      candidate({
        rateCard: {
          short: {
            inputPerMillionTokens: -1,
            cachedInputPerMillionTokens: 0,
            cacheWritePerMillionTokens: 0,
            outputPerMillionTokens: 0,
          },
        },
      }),
    ).toThrow('inputPerMillionTokens');
  });

  it('uses the long price bracket for the complete request once its threshold is crossed', () => {
    const rateCard = candidate().rateCard;
    const short = calculateNormalizedCost({
      rateCard,
      usage: {
        inputTokens: 1_000,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 500,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
      },
    });
    const outputDoesNotCrossThreshold = calculateNormalizedCost({
      rateCard,
      usage: {
        inputTokens: 1_500,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 500,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
      },
    });

    expect(short).toMatchObject({
      bracket: 'short',
      tokenCost: 0.006,
      totalCost: 0.006,
      classification: 'exact',
      partial: false,
    });
    expect(outputDoesNotCrossThreshold).toMatchObject({
      bracket: 'short',
      tokenCost: 0.007,
      totalCost: 0.007,
    });
    const long = calculateNormalizedCost({
      rateCard,
      usage: {
        inputTokens: 2_000,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 1,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
      },
    });
    expect(long).toMatchObject({
      bracket: 'long',
      tokenCost: 0.008016,
      totalCost: 0.008016,
      classification: 'exact',
      partial: false,
    });
  });

  it('keeps partial costs honest and retains normalized usage without provider detail', () => {
    const partial = calculateNormalizedCost({
      rateCard: candidate().rateCard,
      usage: { inputTokens: 100, outputTokens: 20, classificationHint: 'inferred' },
    });
    const observation = createModelExecutionUsageObservation(
      {
        observationRef: 'observation-1',
        decisionRef: 'decision-1',
        assignmentRef: 'assignment-1',
        requestedModelId: 'alias',
        returnedModelId: 'resolved-model',
        usage: { inputTokens: 100, outputTokens: 20 },
        latencyMs: 25,
        attempt: 1,
        outputContractPassed: false,
        validationRefs: ['validator-1'],
        pricingSnapshotRef: 'pricing-1',
      },
      candidate().rateCard,
    );

    expect(partial).toMatchObject({
      classification: 'inferred',
      partial: true,
      totalCost: 0.00036,
    });
    expect(() =>
      calculateNormalizedCost({
        rateCard: candidate().rateCard,
        usage: { inputTokens: 100, outputTokens: 20, classificationHint: 'exact' },
      }),
    ).toThrow('Exact cost classification requires every priced component');
    expect(observation.cost).toMatchObject({ classification: 'estimated', partial: true });
    expect(observation.returnedModelId).toBe('resolved-model');
    expect(observation.authorityEffect).toBe('none');

    const failedAttempt = createModelExecutionUsageObservation(
      {
        observationRef: 'observation-2',
        decisionRef: 'decision-1',
        assignmentRef: 'assignment-1',
        requestedModelId: 'alias',
        returnedModelId: 'resolved-model',
        usage: {
          inputTokens: 100,
          cachedInputTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 20,
          toolCost: 0,
          containerCost: 0,
          otherMeteredCost: 0,
        },
        latencyMs: 25,
        attempt: 1,
        outputContractPassed: false,
        validationRefs: ['validator-1'],
        pricingSnapshotRef: 'pricing-1',
      },
      candidate().rateCard,
    );
    expect(failedAttempt).toMatchObject({
      outputContractPassed: false,
      cost: { classification: 'exact', totalCost: 0.00036 },
    });
  });

  it('removes incompatible candidates before ranking and preserves every rejection reason', () => {
    const incompatible = candidate({
      candidateRef: 'bad',
      qualityClass: 'economy',
      supportedReasoningEfforts: ['none'],
      serviceClasses: ['batch'],
      endpoints: ['chat'],
      toolCapabilities: [],
      modalityCapabilities: [],
      contextWindowTokens: 1_000,
      maxOutputTokens: 100,
    });
    const result = filterCompatibleProviderCandidates({
      workload: workload(),
      roleBounds: bounds({
        allowedQualityClasses: ['frontier'],
        allowedReasoningEfforts: ['max'],
        allowedServiceClasses: ['fast'],
        maxContextTokens: 1_000,
        maxOutputTokens: 100,
      }),
      envelope: envelope({
        allowedQualityClasses: ['frontier'],
        allowedReasoningEfforts: ['max'],
        allowedServiceClasses: ['fast'],
        maxEstimatedCostPerCall: 0,
      }),
      candidates: [incompatible],
    })[0];

    expect(result.compatible).toBe(false);
    expect(result.rejectionCodes).toEqual([
      'CONTEXT_EXCEEDED',
      'EFFORT_NOT_ALLOWED',
      'ENDPOINT_UNSELECTABLE',
      'ENDPOINT_UNSUPPORTED',
      'ESTIMATED_COST_EXCEEDED',
      'MODALITY_UNSUPPORTED',
      'OUTPUT_EXCEEDED',
      'QUALITY_NOT_ALLOWED',
      'SERVICE_NOT_ALLOWED',
      'TOOL_UNSUPPORTED',
    ]);
  });

  it('allows preferences only to narrow the eligible set and keeps all policy values non-authorizing', () => {
    const left = candidate({ candidateRef: 'left', providerId: 'left', modelId: 'left' });
    const right = candidate({ candidateRef: 'right', providerId: 'right', modelId: 'right' });
    const filtered = filterCompatibleProviderCandidates({
      workload: workload(),
      roleBounds: bounds(),
      envelope: envelope(),
      candidates: [left, right],
      narrowing: { providerIds: ['right'] },
    });

    expect(filtered.map(entry => [entry.candidate.candidateRef, entry.compatible])).toEqual([
      ['left', false],
      ['right', true],
    ]);
    expect(filtered[0].rejectionCodes).toEqual(['NARROWED_OUT']);
    expect(bounds().authorityEffect).toBe('none');
    expect(left.authorityEffect).toBe('none');

    const constrained = filterCompatibleProviderCandidates({
      workload: workload(),
      roleBounds: bounds(),
      envelope: envelope(),
      candidates: [
        candidate({
          supportedReasoningEfforts: ['medium', 'high'],
          serviceClasses: ['standard', 'fast'],
        }),
      ],
      narrowing: { reasoningEfforts: ['high'], serviceClasses: ['fast'] },
    })[0];
    expect(constrained).toMatchObject({
      compatible: true,
      canonicalReasoningEffort: 'high',
      serviceClass: 'fast',
    });
  });

  it('ranks by expected cost per success, reports conservative candidates, and has stable ordering', () => {
    const alpha = candidate({ candidateRef: 'alpha', modelId: 'alpha' });
    const beta = candidate({ candidateRef: 'beta', modelId: 'beta' });
    const compatible = filterCompatibleProviderCandidates({
      workload: workload(),
      roleBounds: bounds(),
      envelope: envelope(),
      candidates: [beta, alpha],
    });
    const withEvaluation = rankCompatibleProviderCandidates({
      compatibility: compatible,
      workload: workload(),
      evaluations: [
        { candidateRef: 'alpha', estimatedSuccessProbability: 0.5 },
        { candidateRef: 'beta', estimatedSuccessProbability: 0.5 },
      ],
    });
    const withoutEvaluation = rankCompatibleProviderCandidates({
      compatibility: compatible,
      workload: workload(),
    });

    expect(withEvaluation.ranked.map(entry => entry.candidate.candidateRef)).toEqual([
      'alpha',
      'beta',
    ]);
    expect(withEvaluation.reportOnly).toBe(false);
    expect(withoutEvaluation.reportOnly).toBe(true);
    expect(
      withoutEvaluation.ranked.every(entry => entry.probabilitySource === 'conservative'),
    ).toBe(true);

    const serviceTie = rankCompatibleProviderCandidates({
      compatibility: filterCompatibleProviderCandidates({
        workload: createModelWorkloadFacts({ ...workload(), latencyClass: 'interactive' }),
        roleBounds: bounds(),
        envelope: envelope(),
        candidates: [
          candidate({ candidateRef: 'alpha-standard', serviceClasses: ['standard'] }),
          candidate({ candidateRef: 'zeta-fast', serviceClasses: ['fast'] }),
        ],
      }),
      workload: createModelWorkloadFacts({ ...workload(), latencyClass: 'interactive' }),
      evaluations: [
        { candidateRef: 'alpha-standard', estimatedSuccessProbability: 0.5 },
        { candidateRef: 'zeta-fast', estimatedSuccessProbability: 0.5 },
      ],
    });
    expect(serviceTie.ranked.map(entry => entry.candidate.candidateRef)).toEqual([
      'zeta-fast',
      'alpha-standard',
    ]);
  });

  it('builds a private, immutable decision and requires a surface capability snapshot', () => {
    const constrainedCandidate = candidate({
      supportedReasoningEfforts: ['max', 'medium'],
      serviceClasses: ['fast', 'standard'],
    });
    const compatible = filterCompatibleProviderCandidates({
      workload: workload(),
      roleBounds: bounds({
        allowedReasoningEfforts: ['medium'],
        allowedServiceClasses: ['standard'],
      }),
      envelope: envelope({
        allowedReasoningEfforts: ['medium'],
        allowedServiceClasses: ['standard'],
      }),
      candidates: [constrainedCandidate],
    });
    const selected = rankCompatibleProviderCandidates({
      compatibility: compatible,
      workload: workload(),
    }).ranked[0];
    expect(() =>
      createModelExecutionPolicyDecision({
        decisionRef: 'decision-1',
        workloadRef: 'workload-1',
        costEnvelopeRef: 'envelope-1',
        providerCatalogRef: 'catalog-1',
        selected,
        surfaceReasoningPreset: 'provider-only',
        rejectedCandidateRefs: [],
        reasonCodes: [],
        escalationPolicyRef: 'escalation-1',
      }),
    ).toThrow('surfaceCapabilitySnapshotRef');
    const decision = createModelExecutionPolicyDecision({
      decisionRef: 'decision-1',
      workloadRef: 'workload-1',
      costEnvelopeRef: 'envelope-1',
      providerCatalogRef: 'catalog-1',
      selected,
      surfaceReasoningPreset: 'provider-only',
      surfaceCapabilitySnapshotRef: 'capability-1',
      rejectedCandidateRefs: ['rejected-1'],
      reasonCodes: ['REPORT_ONLY'],
      escalationPolicyRef: 'escalation-1',
    });
    expect(decision).toMatchObject({
      authorityEffect: 'none',
      canonicalReasoningEffort: 'medium',
      estimatedCost: 0.0065,
      serviceClass: 'standard',
    });
    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(decision.reasonCodes)).toBe(true);
  });

  it('does not retain mutable caller-owned arrays or nested price facts', () => {
    const source = {
      ...candidate(),
      supportedReasoningEfforts: ['medium'] as const,
      rateCard: {
        short: {
          inputPerMillionTokens: 2,
          cachedInputPerMillionTokens: 1,
          cacheWritePerMillionTokens: 3,
          outputPerMillionTokens: 8,
        },
      },
    };
    const immutableCandidate = createModelProviderCandidate(source);
    (source.supportedReasoningEfforts as unknown as string[]).push('high');
    source.rateCard.short.inputPerMillionTokens = 999;

    expect(immutableCandidate.supportedReasoningEfforts).toEqual(['medium']);
    expect(immutableCandidate.rateCard.short.inputPerMillionTokens).toBe(2);
    expect(Object.isFrozen(immutableCandidate)).toBe(true);
    expect(Object.isFrozen(immutableCandidate.rateCard.short)).toBe(true);
  });

  it('rejects an unchanged strategy after the same deterministic fingerprint', () => {
    const strategy = {
      actualModelId: 'returned-model-a',
      canonicalReasoningEffort: 'medium' as const,
      endpoint: 'responses',
      serviceClass: 'standard' as const,
      contextClass: 'short' as const,
      promptStrategyRef: 'prompt-v1',
    };
    const fingerprint = createFailureFingerprint({
      ...strategy,
      attribution: 'model_quality_gap',
      validationRefs: ['validator-1'],
      evidenceRefs: ['evidence-1'],
    });
    const reordered = createFailureFingerprint({
      ...strategy,
      attribution: 'model_quality_gap',
      validationRefs: ['validator-1'],
      evidenceRefs: ['evidence-1'],
    });

    expect(fingerprint.value).toBe(reordered.value);
    expect(
      isSameStrategyRetryRejected({
        fingerprint,
        priorFingerprints: [fingerprint],
        strategy,
      }),
    ).toBe(true);
    expect(
      isSameStrategyRetryRejected({
        fingerprint,
        priorFingerprints: [fingerprint],
        strategy: { ...strategy, promptStrategyRef: 'prompt-v2' },
      }),
    ).toBe(false);
    expect(strategyRefForExecution({ ...strategy, endpoint: 'chat' })).not.toBe(
      strategyRefForExecution(strategy),
    );
    expect(
      new Set([
        strategyRefForExecution(strategy),
        strategyRefForExecution({ ...strategy, actualModelId: 'returned-model-b' }),
        strategyRefForExecution({ ...strategy, canonicalReasoningEffort: 'high' }),
        strategyRefForExecution({ ...strategy, serviceClass: 'fast' }),
        strategyRefForExecution({ ...strategy, contextClass: 'long' }),
        strategyRefForExecution({ ...strategy, promptStrategyRef: 'prompt-v3' }),
      ]).size,
    ).toBe(6);

    const delimiterStrategy = {
      ...strategy,
      promptStrategyRef: 'plan|model_quality_gap|validator',
    };
    const shiftedStrategy = { ...strategy, promptStrategyRef: 'plan' };
    const delimiterFingerprint = createFailureFingerprint({
      ...delimiterStrategy,
      attribution: 'model_quality_gap',
      validationRefs: ['evidence'],
      evidenceRefs: [],
    });
    const shiftedFingerprint = createFailureFingerprint({
      ...shiftedStrategy,
      attribution: 'model_quality_gap',
      validationRefs: ['validator', 'model_quality_gap'],
      evidenceRefs: ['evidence'],
    });
    const reorderedFingerprint = createFailureFingerprint({
      ...strategy,
      attribution: 'model_quality_gap',
      validationRefs: ['validator-b', 'validator-a'],
      evidenceRefs: ['evidence-b', 'evidence-a'],
    });
    const sortedFingerprint = createFailureFingerprint({
      ...strategy,
      attribution: 'model_quality_gap',
      validationRefs: ['validator-a', 'validator-b'],
      evidenceRefs: ['evidence-a', 'evidence-b'],
    });
    expect(strategyRefForExecution(delimiterStrategy)).not.toBe(
      strategyRefForExecution(shiftedStrategy),
    );
    expect(delimiterFingerprint.value).not.toBe(shiftedFingerprint.value);
    expect(reorderedFingerprint.value).toBe(sortedFingerprint.value);
  });

  it('covers every bounded escalation outcome without granting authority', () => {
    const base = { envelope: envelope(), retryAllowed: true, automaticEscalationsUsed: 0 } as const;
    const outcomes = [
      determineModelCostOutcome({ ...base, outputContractPassed: true, validationPassed: true }),
      determineModelCostOutcome({
        ...base,
        outputContractPassed: true,
        validationPassed: true,
        lowerCostCandidateAvailable: true,
      }),
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        attribution: 'reasoning_gap',
      }),
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        attribution: 'context',
      }),
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        sameStrategyFailureRepeated: true,
        degradedOutcomeAllowed: true,
      }),
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        stopRequested: true,
      }),
    ];

    expect(outcomes.map(outcome => outcome.action)).toEqual([
      'accept',
      'deescalate_next',
      'escalate_once',
      'ask_human',
      'allow_degraded',
      'stop',
    ]);
    expect(outcomes[2]).toMatchObject({ automaticEscalationCount: 1, authorityEffect: 'none' });
    expect(
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        attribution: 'model_quality_gap',
        automaticEscalationsUsed: 1,
      }).action,
    ).toBe('ask_human');
    expect(
      determineModelCostOutcome({
        ...base,
        envelope: envelope({ maxAutomaticEscalations: 0 }),
        outputContractPassed: false,
        validationPassed: false,
        attribution: 'model_quality_gap',
      }).action,
    ).toBe('ask_human');
    expect(() =>
      determineModelCostOutcome({
        ...base,
        outputContractPassed: false,
        validationPassed: false,
        attribution: 'model_quality_gap',
        automaticEscalationsUsed: 2,
      }),
    ).toThrow('automaticEscalationsUsed');
  });

  it('rejects incomplete long pricing and preserves explicit or unavailable observations honestly', () => {
    expect(() =>
      candidate({
        rateCard: {
          short: candidate().rateCard.short,
          longContextThresholdInputTokens: 1,
        },
      }),
    ).toThrow('Long-context pricing');
    const shortOnlyCandidate = candidate({
      rateCard: { short: candidate().rateCard.short },
    });
    const longCompatibility = filterCompatibleProviderCandidates({
      workload: createModelWorkloadFacts({ ...workload(), contextClass: 'long' }),
      roleBounds: bounds(),
      envelope: envelope(),
      candidates: [shortOnlyCandidate],
    })[0];
    expect(longCompatibility).toMatchObject({
      compatible: false,
      estimatedCost: { classification: 'unknown' },
      rejectionCodes: ['LONG_CONTEXT_PRICING_UNAVAILABLE'],
    });
    expect(longCompatibility.estimatedCost.totalCost).toBeUndefined();
    const explicitEstimate = calculateNormalizedCost({
      rateCard: candidate().rateCard,
      usage: {
        inputTokens: 1,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 1,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
        classificationHint: 'estimated',
      },
    });
    const empty = calculateNormalizedCost({
      rateCard: candidate().rateCard,
      usage: { classificationHint: 'inferred' },
    });
    const unavailable = createModelExecutionUsageObservation(
      {
        observationRef: 'observation-unavailable',
        decisionRef: 'decision-1',
        assignmentRef: 'assignment-1',
        requestedModelId: 'requested-model',
        usage: {},
        latencyMs: 1,
        attempt: 1,
        outputContractPassed: false,
        validationRefs: [],
        pricingSnapshotRef: 'pricing-1',
      },
      candidate().rateCard,
    );
    expect(explicitEstimate.classification).toBe('estimated');
    expect(empty).toMatchObject({ classification: 'unknown', totalCost: undefined, partial: true });
    expect(unavailable).toMatchObject({
      returnedModelId: undefined,
      returnedModelAvailability: 'unavailable',
      cost: { classification: 'unknown', totalCost: undefined },
    });
  });

  it('hard-rejects unavailable execution-shape and acceptance compatibility facts', () => {
    const incompatible = candidate({
      structuredOutputCapabilities: [],
      requestShapeCapabilities: [],
      acceptanceCapabilities: [],
      supportsStateReuse: false,
      supportsDeferredExecution: false,
    });
    const deferredWorkload = createModelWorkloadFacts({
      ...workload(),
      latencyClass: 'deferred',
      deferredExecutionAllowed: true,
    });
    const result = filterCompatibleProviderCandidates({
      workload: deferredWorkload,
      roleBounds: bounds(),
      envelope: envelope(),
      candidates: [incompatible],
      narrowing: { endpoints: ['not-selectable'] },
    })[0];
    expect(result.rejectionCodes).toEqual([
      'ACCEPTANCE_UNSUPPORTED',
      'DEFERRED_EXECUTION_UNSUPPORTED',
      'ENDPOINT_UNSELECTABLE',
      'REQUEST_SHAPE_UNSUPPORTED',
      'STATE_REUSE_UNSUPPORTED',
      'STRUCTURED_OUTPUT_UNSUPPORTED',
    ]);
  });

  it('aggregates every paid failed attempt before success and stays conservative for unknown costs', () => {
    const exact = calculateNormalizedCost({
      rateCard: candidate().rateCard,
      usage: {
        inputTokens: 1_000,
        cachedInputTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 0,
        toolCost: 0,
        containerCost: 0,
        otherMeteredCost: 0,
      },
    });
    const aggregate = aggregateAssignmentPhaseExpectedCostPerSuccess({
      scope: 'phase',
      scopeRef: 'phase-1',
      attempts: [
        { cost: exact, outputContractPassed: false, validationPassed: false },
        { cost: exact, outputContractPassed: true, validationPassed: true },
      ],
    });
    const unknown = aggregateAssignmentPhaseExpectedCostPerSuccess({
      scope: 'assignment',
      scopeRef: 'assignment-1',
      attempts: [
        { cost: exact, outputContractPassed: false, validationPassed: false },
        {
          cost: calculateNormalizedCost({ rateCard: candidate().rateCard, usage: {} }),
          outputContractPassed: true,
          validationPassed: true,
        },
      ],
    });
    expect(aggregate).toMatchObject({
      paidAttemptCount: 2,
      acceptedTaskCount: 1,
      totalPaidCost: 0.004,
      expectedCostPerSuccessfulTask: 0.004,
      classification: 'exact',
      conservative: false,
    });
    expect(unknown).toMatchObject({
      totalPaidCost: undefined,
      expectedCostPerSuccessfulTask: undefined,
      classification: 'unknown',
      conservative: true,
    });
  });
});
