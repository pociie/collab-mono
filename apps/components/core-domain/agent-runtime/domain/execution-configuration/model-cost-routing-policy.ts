/**
 * Provider-neutral, report-only model cost routing language.  This module
 * deliberately accepts already-normalized facts: adapters own provider
 * catalogs, pricing documents, and runtime observations.
 */

export const MODEL_QUALITY_CLASSES = ['economy', 'balanced', 'frontier'] as const;
export type ModelQualityClass = (typeof MODEL_QUALITY_CLASSES)[number];

export const CANONICAL_REASONING_EFFORTS = [
  'none',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
] as const;
export type CanonicalReasoningEffort = (typeof CANONICAL_REASONING_EFFORTS)[number];
export type LegacyReasoningEffort = Extract<CanonicalReasoningEffort, 'low' | 'medium' | 'high'>;

export const MODEL_SERVICE_CLASSES = ['standard', 'batch', 'flex', 'fast'] as const;
export type ModelServiceClass = (typeof MODEL_SERVICE_CLASSES)[number];

export const COST_VALUE_CLASSIFICATIONS = ['exact', 'estimated', 'inferred', 'unknown'] as const;
export type CostValueClassification = (typeof COST_VALUE_CLASSIFICATIONS)[number];

export const MODEL_COST_OUTCOME_ACTIONS = [
  'accept',
  'deescalate_next',
  'escalate_once',
  'ask_human',
  'allow_degraded',
  'stop',
] as const;
export type ModelCostOutcomeAction = (typeof MODEL_COST_OUTCOME_ACTIONS)[number];

export type ModelRiskClass = 'low' | 'medium' | 'high' | 'critical';
export type ModelUncertaintyClass = 'low' | 'medium' | 'high';
export type ModelReversibility = 'reversible' | 'bounded' | 'irreversible';
export type ModelContextClass = 'short' | 'long';
export type ModelLatencyClass = 'interactive' | 'normal' | 'deferred';
export type ModelValidationStrength = 'deterministic' | 'model_review' | 'human';

export interface ModelWorkloadFactsInput {
  readonly workloadRef: string;
  readonly sliceRef: string;
  readonly assignmentRef?: string;
  readonly taskClass: string;
  readonly outputContractRef: string;
  readonly riskClass: ModelRiskClass;
  readonly uncertaintyClass: ModelUncertaintyClass;
  readonly reversibility: ModelReversibility;
  readonly expectedInputTokens: number;
  readonly expectedCachedInputTokens: number;
  readonly expectedCacheWriteTokens: number;
  readonly expectedOutputTokens: number;
  readonly contextClass: ModelContextClass;
  readonly latencyClass: ModelLatencyClass;
  readonly endpointRequirements: readonly string[];
  readonly toolRequirements: readonly string[];
  readonly modalityRequirements: readonly string[];
  readonly structuredOutputRequirements: readonly string[];
  readonly requestShapeRequirements: readonly string[];
  readonly acceptanceRequirements: readonly string[];
  readonly requiresStateReuse: boolean;
  readonly deferredExecutionAllowed: boolean;
  readonly validationStrength: ModelValidationStrength;
  readonly priorAttemptFingerprintRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface ModelWorkloadFacts extends Readonly<ModelWorkloadFactsInput> {}

export interface ModelCostEnvelopeInput {
  readonly envelopeRef: string;
  readonly currency: 'USD';
  readonly maxEstimatedCostPerCall: number;
  readonly maxActualCostPerAssignment: number;
  readonly maxActualCostPerPhase: number;
  readonly maxAttempts: number;
  readonly maxAutomaticEscalations: 0 | 1;
  readonly allowedQualityClasses: readonly ModelQualityClass[];
  readonly allowedReasoningEfforts: readonly CanonicalReasoningEffort[];
  readonly allowedServiceClasses: readonly ModelServiceClass[];
  readonly warningThresholdRatio: number;
  readonly budgetOwner: string;
}

export interface ModelCostEnvelope extends Readonly<ModelCostEnvelopeInput> {}

export interface ModelRoleBoundsInput {
  readonly roleRef: string;
  readonly allowedQualityClasses: readonly ModelQualityClass[];
  readonly allowedReasoningEfforts: readonly CanonicalReasoningEffort[];
  readonly allowedServiceClasses: readonly ModelServiceClass[];
  readonly maxContextTokens?: number;
  readonly maxOutputTokens?: number;
}

export interface ModelRoleBounds extends Readonly<ModelRoleBoundsInput> {
  readonly authorityEffect: 'none';
}

export interface ModelProviderRateBracketInput {
  readonly inputPerMillionTokens: number;
  readonly cachedInputPerMillionTokens: number;
  readonly cacheWritePerMillionTokens: number;
  readonly outputPerMillionTokens: number;
}

export interface ModelProviderRateCardInput {
  readonly short: ModelProviderRateBracketInput;
  readonly long?: ModelProviderRateBracketInput;
  /** Provider-defined input threshold; output tokens never contribute to it. */
  readonly longContextThresholdInputTokens?: number;
}

export interface ModelProviderCandidateInput {
  readonly candidateRef: string;
  readonly providerId: string;
  readonly modelId: string;
  readonly qualityClass: ModelQualityClass;
  readonly supportedReasoningEfforts: readonly CanonicalReasoningEffort[];
  readonly serviceClasses: readonly ModelServiceClass[];
  readonly endpoints: readonly string[];
  readonly toolCapabilities: readonly string[];
  readonly modalityCapabilities: readonly string[];
  readonly structuredOutputCapabilities: readonly string[];
  readonly requestShapeCapabilities: readonly string[];
  readonly acceptanceCapabilities: readonly string[];
  readonly supportsStateReuse: boolean;
  readonly supportsDeferredExecution: boolean;
  readonly contextWindowTokens: number;
  readonly maxOutputTokens: number;
  readonly pricingSnapshotRef: string;
  readonly rateCard: ModelProviderRateCardInput;
  readonly requiredValidationCost?: number;
  readonly allowedRetryCost?: number;
}

export interface ModelProviderCandidate extends Readonly<
  Omit<ModelProviderCandidateInput, 'rateCard'>
> {
  readonly rateCard: Readonly<ModelProviderRateCardInput>;
  readonly authorityEffect: 'none';
}

export interface ModelCandidateNarrowing {
  readonly providerIds?: readonly string[];
  readonly modelIds?: readonly string[];
  readonly qualityClasses?: readonly ModelQualityClass[];
  readonly reasoningEfforts?: readonly CanonicalReasoningEffort[];
  readonly serviceClasses?: readonly ModelServiceClass[];
  readonly endpoints?: readonly string[];
}

export type CandidateRejectionCode =
  | 'NARROWED_OUT'
  | 'QUALITY_NOT_ALLOWED'
  | 'EFFORT_NOT_ALLOWED'
  | 'SERVICE_NOT_ALLOWED'
  | 'ENDPOINT_UNSUPPORTED'
  | 'ENDPOINT_UNSELECTABLE'
  | 'TOOL_UNSUPPORTED'
  | 'MODALITY_UNSUPPORTED'
  | 'STRUCTURED_OUTPUT_UNSUPPORTED'
  | 'STATE_REUSE_UNSUPPORTED'
  | 'DEFERRED_EXECUTION_UNSUPPORTED'
  | 'REQUEST_SHAPE_UNSUPPORTED'
  | 'ACCEPTANCE_UNSUPPORTED'
  | 'LONG_CONTEXT_PRICING_UNAVAILABLE'
  | 'CONTEXT_EXCEEDED'
  | 'OUTPUT_EXCEEDED'
  | 'ESTIMATED_COST_EXCEEDED';

export interface ProviderCandidateCompatibility {
  readonly candidate: ModelProviderCandidate;
  readonly compatible: boolean;
  readonly rejectionCodes: readonly CandidateRejectionCode[];
  readonly estimatedCost: ModelCostCalculation;
  readonly canonicalReasoningEffort?: CanonicalReasoningEffort;
  readonly serviceClass?: ModelServiceClass;
  readonly endpoint?: string;
}

export interface ModelCostUsageFacts {
  readonly inputTokens?: number;
  readonly cachedInputTokens?: number;
  readonly cacheWriteTokens?: number;
  readonly outputTokens?: number;
  readonly toolCost?: number;
  readonly containerCost?: number;
  readonly otherMeteredCost?: number;
  readonly classificationHint?: Exclude<CostValueClassification, 'unknown'>;
}

export interface ModelCostCalculation {
  readonly bracket: ModelContextClass;
  readonly tokenCost?: number;
  readonly totalCost?: number;
  readonly classification: CostValueClassification;
  readonly partial: boolean;
}

export interface CandidateEvaluation {
  readonly candidateRef: string;
  readonly estimatedSuccessProbability: number;
}

export interface RankedModelCandidate {
  readonly candidate: ModelProviderCandidate;
  readonly canonicalReasoningEffort: CanonicalReasoningEffort;
  readonly serviceClass: ModelServiceClass;
  readonly endpoint: string;
  readonly estimatedCallCost: number;
  readonly expectedCompletePathCost: number;
  readonly estimatedSuccessProbability: number;
  readonly expectedCostPerSuccess: number;
  readonly probabilitySource: 'evaluation' | 'conservative';
}

export interface ModelCandidateRanking {
  readonly ranked: readonly RankedModelCandidate[];
  readonly reportOnly: boolean;
}

export interface PaidModelAttempt {
  readonly cost: ModelCostCalculation;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
}

export interface AssignmentPhaseCostPerSuccess {
  readonly scope: 'assignment' | 'phase';
  readonly scopeRef: string;
  readonly paidAttemptCount: number;
  readonly acceptedTaskCount: number;
  readonly totalPaidCost?: number;
  readonly classification: CostValueClassification;
  readonly expectedCostPerSuccessfulTask?: number;
  readonly conservative: boolean;
  readonly authorityEffect: 'none';
}

export interface ModelExecutionPolicyDecisionInput {
  readonly decisionRef: string;
  readonly workloadRef: string;
  readonly costEnvelopeRef: string;
  readonly providerCatalogRef: string;
  readonly selected: RankedModelCandidate;
  readonly surfaceReasoningPreset?: string;
  readonly surfaceCapabilitySnapshotRef?: string;
  readonly rejectedCandidateRefs: readonly string[];
  readonly reasonCodes: readonly string[];
  readonly escalationPolicyRef: string;
}

export interface ModelExecutionPolicyDecision {
  readonly contractVersion: 'model-execution-cost-policy/v1';
  readonly decisionRef: string;
  readonly workloadRef: string;
  readonly costEnvelopeRef: string;
  readonly providerCatalogRef: string;
  readonly pricingSnapshotRef: string;
  readonly providerId: string;
  readonly modelId: string;
  readonly qualityClass: ModelQualityClass;
  readonly canonicalReasoningEffort: CanonicalReasoningEffort;
  readonly surfaceReasoningPreset?: string;
  readonly surfaceCapabilitySnapshotRef?: string;
  readonly endpoint: string;
  readonly serviceClass: ModelServiceClass;
  readonly estimatedCost: number;
  readonly estimateClassification: 'estimated' | 'inferred' | 'exact';
  readonly reasonCodes: readonly string[];
  readonly rejectedCandidateRefs: readonly string[];
  readonly escalationPolicyRef: string;
  readonly authorityEffect: 'none';
}

export interface ModelExecutionUsageObservationInput {
  readonly observationRef: string;
  readonly decisionRef: string;
  readonly assignmentRef: string;
  readonly requestedModelId: string;
  readonly returnedModelId?: string;
  readonly usage: ModelCostUsageFacts;
  readonly latencyMs: number;
  readonly attempt: number;
  readonly outputContractPassed: boolean;
  readonly validationRefs: readonly string[];
  readonly pricingSnapshotRef: string;
}

export interface ModelExecutionUsageObservation extends Readonly<
  Omit<ModelExecutionUsageObservationInput, 'usage'>
> {
  readonly usage: Readonly<ModelCostUsageFacts>;
  readonly cost: ModelCostCalculation;
  readonly returnedModelAvailability: 'returned' | 'unavailable';
  readonly authorityEffect: 'none';
}

export type ModelFailureAttribution =
  | 'model_quality_gap'
  | 'reasoning_gap'
  | 'missing_requirement'
  | 'authority'
  | 'context'
  | 'tool'
  | 'validator'
  | 'unknown';

export interface ModelExecutionStrategy {
  readonly actualModelId: string;
  readonly canonicalReasoningEffort: CanonicalReasoningEffort;
  readonly endpoint: string;
  readonly serviceClass: ModelServiceClass;
  readonly contextClass: ModelContextClass;
  readonly promptStrategyRef: string;
}

export interface ModelFailureFingerprintInput extends ModelExecutionStrategy {
  readonly attribution: ModelFailureAttribution;
  readonly validationRefs: readonly string[];
  readonly evidenceRefs?: readonly string[];
}

export interface ModelFailureFingerprint {
  readonly value: string;
  readonly strategyRef: string;
  readonly attribution: ModelFailureAttribution;
}

export interface ModelCostOutcomeInput {
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly lowerCostCandidateAvailable?: boolean;
  readonly attribution?: ModelFailureAttribution;
  readonly retryAllowed: boolean;
  readonly automaticEscalationsUsed: number;
  readonly envelope: ModelCostEnvelope;
  readonly sameStrategyFailureRepeated?: boolean;
  readonly degradedOutcomeAllowed?: boolean;
  readonly stopRequested?: boolean;
}

export interface ModelCostOutcome {
  readonly action: ModelCostOutcomeAction;
  readonly repeatedFailureFingerprint: boolean;
  readonly automaticEscalationCount: number;
  readonly reasonCodes: readonly string[];
  readonly authorityEffect: 'none';
}

export class CanonicalReasoningEffortValue {
  private constructor(private readonly value: CanonicalReasoningEffort) {}

  static from(value: CanonicalReasoningEffort): CanonicalReasoningEffortValue {
    assertMember(value, CANONICAL_REASONING_EFFORTS, 'canonical reasoning effort');
    return new CanonicalReasoningEffortValue(value);
  }

  valueOf(): CanonicalReasoningEffort {
    return this.value;
  }

  legacyProjection(): LegacyReasoningEffort | undefined {
    return isMember(this.value, ['low', 'medium', 'high'] as const) ? this.value : undefined;
  }
}

export const createModelWorkloadFacts = (input: ModelWorkloadFactsInput): ModelWorkloadFacts =>
  immutable({
    workloadRef: requiredText(input.workloadRef, 'workloadRef'),
    sliceRef: requiredText(input.sliceRef, 'sliceRef'),
    assignmentRef: optionalText(input.assignmentRef),
    taskClass: requiredText(input.taskClass, 'taskClass'),
    outputContractRef: requiredText(input.outputContractRef, 'outputContractRef'),
    riskClass: enumValue(
      input.riskClass,
      ['low', 'medium', 'high', 'critical'] as const,
      'riskClass',
    ),
    uncertaintyClass: enumValue(
      input.uncertaintyClass,
      ['low', 'medium', 'high'] as const,
      'uncertaintyClass',
    ),
    reversibility: enumValue(
      input.reversibility,
      ['reversible', 'bounded', 'irreversible'] as const,
      'reversibility',
    ),
    expectedInputTokens: tokenCount(input.expectedInputTokens, 'expectedInputTokens'),
    expectedCachedInputTokens: tokenCount(
      input.expectedCachedInputTokens,
      'expectedCachedInputTokens',
    ),
    expectedCacheWriteTokens: tokenCount(
      input.expectedCacheWriteTokens,
      'expectedCacheWriteTokens',
    ),
    expectedOutputTokens: tokenCount(input.expectedOutputTokens, 'expectedOutputTokens'),
    contextClass: enumValue(input.contextClass, ['short', 'long'] as const, 'contextClass'),
    latencyClass: enumValue(
      input.latencyClass,
      ['interactive', 'normal', 'deferred'] as const,
      'latencyClass',
    ),
    endpointRequirements: normalizedStrings(input.endpointRequirements, 'endpointRequirements'),
    toolRequirements: normalizedStrings(input.toolRequirements, 'toolRequirements'),
    modalityRequirements: normalizedStrings(input.modalityRequirements, 'modalityRequirements'),
    structuredOutputRequirements: normalizedStrings(
      input.structuredOutputRequirements,
      'structuredOutputRequirements',
    ),
    requestShapeRequirements: normalizedStrings(
      input.requestShapeRequirements,
      'requestShapeRequirements',
    ),
    acceptanceRequirements: normalizedStrings(
      input.acceptanceRequirements,
      'acceptanceRequirements',
    ),
    requiresStateReuse: booleanValue(input.requiresStateReuse, 'requiresStateReuse'),
    deferredExecutionAllowed: booleanValue(
      input.deferredExecutionAllowed,
      'deferredExecutionAllowed',
    ),
    validationStrength: enumValue(
      input.validationStrength,
      ['deterministic', 'model_review', 'human'] as const,
      'validationStrength',
    ),
    priorAttemptFingerprintRefs: normalizedStrings(
      input.priorAttemptFingerprintRefs,
      'priorAttemptFingerprintRefs',
    ),
    evidenceRefs: normalizedStrings(input.evidenceRefs, 'evidenceRefs'),
  });

export const createModelCostEnvelope = (input: ModelCostEnvelopeInput): ModelCostEnvelope =>
  immutable({
    envelopeRef: requiredText(input.envelopeRef, 'envelopeRef'),
    currency: enumValue(input.currency, ['USD'] as const, 'currency'),
    maxEstimatedCostPerCall: nonNegative(input.maxEstimatedCostPerCall, 'maxEstimatedCostPerCall'),
    maxActualCostPerAssignment: nonNegative(
      input.maxActualCostPerAssignment,
      'maxActualCostPerAssignment',
    ),
    maxActualCostPerPhase: nonNegative(input.maxActualCostPerPhase, 'maxActualCostPerPhase'),
    maxAttempts: positiveInteger(input.maxAttempts, 'maxAttempts'),
    maxAutomaticEscalations: enumValue(
      input.maxAutomaticEscalations,
      [0, 1] as const,
      'maxAutomaticEscalations',
    ),
    allowedQualityClasses: nonEmptyEnumList(
      input.allowedQualityClasses,
      MODEL_QUALITY_CLASSES,
      'allowedQualityClasses',
    ),
    allowedReasoningEfforts: nonEmptyEnumList(
      input.allowedReasoningEfforts,
      CANONICAL_REASONING_EFFORTS,
      'allowedReasoningEfforts',
    ),
    allowedServiceClasses: nonEmptyEnumList(
      input.allowedServiceClasses,
      MODEL_SERVICE_CLASSES,
      'allowedServiceClasses',
    ),
    warningThresholdRatio: boundedRatio(input.warningThresholdRatio, 'warningThresholdRatio'),
    budgetOwner: requiredText(input.budgetOwner, 'budgetOwner'),
  });

export const createModelRoleBounds = (input: ModelRoleBoundsInput): ModelRoleBounds =>
  immutable({
    roleRef: requiredText(input.roleRef, 'roleRef'),
    allowedQualityClasses: nonEmptyEnumList(
      input.allowedQualityClasses,
      MODEL_QUALITY_CLASSES,
      'allowedQualityClasses',
    ),
    allowedReasoningEfforts: nonEmptyEnumList(
      input.allowedReasoningEfforts,
      CANONICAL_REASONING_EFFORTS,
      'allowedReasoningEfforts',
    ),
    allowedServiceClasses: nonEmptyEnumList(
      input.allowedServiceClasses,
      MODEL_SERVICE_CLASSES,
      'allowedServiceClasses',
    ),
    maxContextTokens: optionalTokenCount(input.maxContextTokens, 'maxContextTokens'),
    maxOutputTokens: optionalTokenCount(input.maxOutputTokens, 'maxOutputTokens'),
    authorityEffect: 'none',
  });

export const createModelProviderCandidate = (
  input: ModelProviderCandidateInput,
): ModelProviderCandidate =>
  immutable({
    candidateRef: requiredText(input.candidateRef, 'candidateRef'),
    providerId: requiredText(input.providerId, 'providerId'),
    modelId: requiredText(input.modelId, 'modelId'),
    qualityClass: enumValue(input.qualityClass, MODEL_QUALITY_CLASSES, 'qualityClass'),
    supportedReasoningEfforts: nonEmptyEnumList(
      input.supportedReasoningEfforts,
      CANONICAL_REASONING_EFFORTS,
      'supportedReasoningEfforts',
    ),
    serviceClasses: nonEmptyEnumList(input.serviceClasses, MODEL_SERVICE_CLASSES, 'serviceClasses'),
    endpoints: nonEmptyStrings(input.endpoints, 'endpoints'),
    toolCapabilities: normalizedStrings(input.toolCapabilities, 'toolCapabilities'),
    modalityCapabilities: normalizedStrings(input.modalityCapabilities, 'modalityCapabilities'),
    structuredOutputCapabilities: normalizedStrings(
      input.structuredOutputCapabilities,
      'structuredOutputCapabilities',
    ),
    requestShapeCapabilities: normalizedStrings(
      input.requestShapeCapabilities,
      'requestShapeCapabilities',
    ),
    acceptanceCapabilities: normalizedStrings(
      input.acceptanceCapabilities,
      'acceptanceCapabilities',
    ),
    supportsStateReuse: booleanValue(input.supportsStateReuse, 'supportsStateReuse'),
    supportsDeferredExecution: booleanValue(
      input.supportsDeferredExecution,
      'supportsDeferredExecution',
    ),
    contextWindowTokens: positiveInteger(input.contextWindowTokens, 'contextWindowTokens'),
    maxOutputTokens: positiveInteger(input.maxOutputTokens, 'maxOutputTokens'),
    pricingSnapshotRef: requiredText(input.pricingSnapshotRef, 'pricingSnapshotRef'),
    rateCard: createRateCard(input.rateCard),
    requiredValidationCost: optionalNonNegative(
      input.requiredValidationCost,
      'requiredValidationCost',
    ),
    allowedRetryCost: optionalNonNegative(input.allowedRetryCost, 'allowedRetryCost'),
    authorityEffect: 'none',
  });

/** A user preference can only make the current set smaller; it never adds a candidate. */
export const filterCompatibleProviderCandidates = (input: {
  readonly workload: ModelWorkloadFacts;
  readonly roleBounds: ModelRoleBounds;
  readonly envelope: ModelCostEnvelope;
  readonly candidates: readonly ModelProviderCandidate[];
  readonly narrowing?: ModelCandidateNarrowing;
}): readonly ProviderCandidateCompatibility[] => {
  const requiredContext = totalExpectedTokens(input.workload);
  return immutable(
    input.candidates
      .map(candidate => {
        const rejectionCodes: CandidateRejectionCode[] = [];
        let estimate: ModelCostCalculation;
        try {
          estimate = estimateCandidateCost(candidate, input.workload);
        } catch (error) {
          if (!(error instanceof Error) || !error.message.includes('Long-context pricing'))
            throw error;
          estimate = immutable({
            bracket: 'long',
            classification: 'unknown',
            partial: true,
          });
          rejectionCodes.push('LONG_CONTEXT_PRICING_UNAVAILABLE');
        }
        const compatibleReasoningEffort = CANONICAL_REASONING_EFFORTS.find(
          effort =>
            candidate.supportedReasoningEfforts.includes(effort) &&
            input.roleBounds.allowedReasoningEfforts.includes(effort) &&
            input.envelope.allowedReasoningEfforts.includes(effort) &&
            (!input.narrowing?.reasoningEfforts ||
              input.narrowing.reasoningEfforts.includes(effort)),
        );
        const compatibleServiceClass = MODEL_SERVICE_CLASSES.find(
          service =>
            candidate.serviceClasses.includes(service) &&
            input.roleBounds.allowedServiceClasses.includes(service) &&
            input.envelope.allowedServiceClasses.includes(service) &&
            (!input.narrowing?.serviceClasses || input.narrowing.serviceClasses.includes(service)),
        );
        const compatibleEndpoint = [...candidate.endpoints]
          .filter(
            endpoint =>
              (input.workload.endpointRequirements.length === 0 ||
                input.workload.endpointRequirements.includes(endpoint)) &&
              (!input.narrowing?.endpoints || input.narrowing.endpoints.includes(endpoint)),
          )
          .sort()[0];
        if (!isNarrowedCandidate(candidate, input.narrowing)) rejectionCodes.push('NARROWED_OUT');
        if (
          !input.roleBounds.allowedQualityClasses.includes(candidate.qualityClass) ||
          !input.envelope.allowedQualityClasses.includes(candidate.qualityClass)
        )
          rejectionCodes.push('QUALITY_NOT_ALLOWED');
        if (!compatibleReasoningEffort) rejectionCodes.push('EFFORT_NOT_ALLOWED');
        if (!compatibleServiceClass) rejectionCodes.push('SERVICE_NOT_ALLOWED');
        if (!hasAll(candidate.endpoints, input.workload.endpointRequirements))
          rejectionCodes.push('ENDPOINT_UNSUPPORTED');
        if (!compatibleEndpoint) rejectionCodes.push('ENDPOINT_UNSELECTABLE');
        if (!hasAll(candidate.toolCapabilities, input.workload.toolRequirements))
          rejectionCodes.push('TOOL_UNSUPPORTED');
        if (!hasAll(candidate.modalityCapabilities, input.workload.modalityRequirements))
          rejectionCodes.push('MODALITY_UNSUPPORTED');
        if (
          !hasAll(
            candidate.structuredOutputCapabilities,
            input.workload.structuredOutputRequirements,
          )
        )
          rejectionCodes.push('STRUCTURED_OUTPUT_UNSUPPORTED');
        if (input.workload.requiresStateReuse && !candidate.supportsStateReuse)
          rejectionCodes.push('STATE_REUSE_UNSUPPORTED');
        if (
          input.workload.latencyClass === 'deferred' &&
          (!input.workload.deferredExecutionAllowed || !candidate.supportsDeferredExecution)
        )
          rejectionCodes.push('DEFERRED_EXECUTION_UNSUPPORTED');
        if (!hasAll(candidate.requestShapeCapabilities, input.workload.requestShapeRequirements))
          rejectionCodes.push('REQUEST_SHAPE_UNSUPPORTED');
        if (!hasAll(candidate.acceptanceCapabilities, input.workload.acceptanceRequirements))
          rejectionCodes.push('ACCEPTANCE_UNSUPPORTED');
        if (
          candidate.contextWindowTokens < requiredContext ||
          (input.roleBounds.maxContextTokens !== undefined &&
            requiredContext > input.roleBounds.maxContextTokens)
        )
          rejectionCodes.push('CONTEXT_EXCEEDED');
        if (
          candidate.maxOutputTokens < input.workload.expectedOutputTokens ||
          (input.roleBounds.maxOutputTokens !== undefined &&
            input.workload.expectedOutputTokens > input.roleBounds.maxOutputTokens)
        )
          rejectionCodes.push('OUTPUT_EXCEEDED');
        if (
          estimate.totalCost !== undefined &&
          estimate.totalCost > input.envelope.maxEstimatedCostPerCall
        )
          rejectionCodes.push('ESTIMATED_COST_EXCEEDED');
        return {
          candidate,
          compatible: rejectionCodes.length === 0,
          rejectionCodes: uniqueSorted(rejectionCodes),
          estimatedCost: estimate,
          canonicalReasoningEffort: compatibleReasoningEffort,
          serviceClass: compatibleServiceClass,
          endpoint: compatibleEndpoint,
        };
      })
      .sort((left, right) =>
        left.candidate.candidateRef.localeCompare(right.candidate.candidateRef),
      ),
  );
};

/** Uses one price bracket for the complete request when its long threshold is crossed. */
export const calculateNormalizedCost = (input: {
  readonly usage: ModelCostUsageFacts;
  readonly rateCard: ModelProviderRateCardInput;
  readonly contextClass?: ModelContextClass;
}): ModelCostCalculation => {
  const rateCard = createRateCard(input.rateCard);
  const tokens = [
    input.usage.inputTokens,
    input.usage.cachedInputTokens,
    input.usage.cacheWriteTokens,
    input.usage.outputTokens,
  ];
  for (const value of tokens) if (value !== undefined) tokenCount(value, 'usage token count');
  for (const value of [
    input.usage.toolCost,
    input.usage.containerCost,
    input.usage.otherMeteredCost,
  ])
    if (value !== undefined) nonNegative(value, 'metered cost');
  const inputSemanticTokens = [
    input.usage.inputTokens,
    input.usage.cachedInputTokens,
    input.usage.cacheWriteTokens,
  ].reduce<number>((total, value) => total + (value ?? 0), 0);
  const useLong =
    input.contextClass === 'long' ||
    (rateCard.longContextThresholdInputTokens !== undefined &&
      inputSemanticTokens >= rateCard.longContextThresholdInputTokens);
  if (useLong && !rateCard.long)
    throw new Error('Long-context pricing requires a complete long rate bracket.');
  const bracket = useLong ? rateCard.long! : rateCard.short;
  const tokenParts = [
    multiplyMillion(input.usage.inputTokens, bracket.inputPerMillionTokens),
    multiplyMillion(input.usage.cachedInputTokens, bracket.cachedInputPerMillionTokens),
    multiplyMillion(input.usage.cacheWriteTokens, bracket.cacheWritePerMillionTokens),
    multiplyMillion(input.usage.outputTokens, bracket.outputPerMillionTokens),
  ];
  const knownParts = [
    ...tokenParts,
    input.usage.toolCost,
    input.usage.containerCost,
    input.usage.otherMeteredCost,
  ].filter((value): value is number => value !== undefined);
  const complete =
    tokenParts.every(value => value !== undefined) &&
    input.usage.toolCost !== undefined &&
    input.usage.containerCost !== undefined &&
    input.usage.otherMeteredCost !== undefined;
  const totalCost =
    knownParts.length === 0
      ? undefined
      : currencyValue(knownParts.reduce((total, value) => total + value, 0));
  const tokenCost = tokenParts.every(value => value !== undefined)
    ? currencyValue(tokenParts.reduce((total, value) => total + (value ?? 0), 0))
    : undefined;
  if (totalCost !== undefined && !complete && input.usage.classificationHint === 'exact')
    throw new Error('Exact cost classification requires every priced component.');
  const classification: CostValueClassification =
    totalCost === undefined
      ? 'unknown'
      : (input.usage.classificationHint ?? (complete ? 'exact' : 'estimated'));
  return immutable({
    bracket: useLong ? 'long' : 'short',
    tokenCost,
    totalCost,
    classification,
    partial: !complete,
  });
};

export const estimateCandidateCost = (
  candidate: ModelProviderCandidate,
  workload: ModelWorkloadFacts,
): ModelCostCalculation =>
  calculateNormalizedCost({
    usage: {
      inputTokens: workload.expectedInputTokens,
      cachedInputTokens: workload.expectedCachedInputTokens,
      cacheWriteTokens: workload.expectedCacheWriteTokens,
      outputTokens: workload.expectedOutputTokens,
      toolCost: candidate.requiredValidationCost ?? 0,
      containerCost: candidate.allowedRetryCost ?? 0,
      otherMeteredCost: 0,
      classificationHint: 'estimated',
    },
    rateCard: candidate.rateCard,
    contextClass: workload.contextClass,
  });

export const rankCompatibleProviderCandidates = (input: {
  readonly compatibility: readonly ProviderCandidateCompatibility[];
  readonly workload: ModelWorkloadFacts;
  readonly evaluations?: readonly CandidateEvaluation[];
}): ModelCandidateRanking => {
  const evaluations = new Map<string, number>();
  for (const evaluation of input.evaluations ?? []) {
    if (isProbability(evaluation.estimatedSuccessProbability))
      evaluations.set(evaluation.candidateRef, evaluation.estimatedSuccessProbability);
  }
  const ranked = input.compatibility
    .filter(entry => entry.compatible)
    .map(entry => {
      const estimatedCallCost = entry.estimatedCost.totalCost;
      if (estimatedCallCost === undefined)
        throw new Error('Compatible candidates require a complete estimated cost.');
      if (!entry.canonicalReasoningEffort || !entry.serviceClass || !entry.endpoint)
        throw new Error(
          'Compatible candidates require selected effort, service, and endpoint facts.',
        );
      const probability = evaluations.get(entry.candidate.candidateRef);
      const estimatedSuccessProbability =
        probability ??
        conservativeSuccessProbability(entry.candidate.qualityClass, input.workload.riskClass);
      const expectedCompletePathCost = estimatedCallCost;
      return {
        candidate: entry.candidate,
        canonicalReasoningEffort: entry.canonicalReasoningEffort,
        serviceClass: entry.serviceClass,
        endpoint: entry.endpoint,
        estimatedCallCost,
        expectedCompletePathCost,
        estimatedSuccessProbability,
        expectedCostPerSuccess: expectedCompletePathCost / estimatedSuccessProbability,
        probabilitySource:
          probability === undefined ? ('conservative' as const) : ('evaluation' as const),
      };
    })
    .sort((left, right) => {
      const costDifference = left.expectedCostPerSuccess - right.expectedCostPerSuccess;
      if (costDifference !== 0) return costDifference;
      const latencyDifference =
        serviceLatencyRank(left.serviceClass, input.workload.latencyClass) -
        serviceLatencyRank(right.serviceClass, input.workload.latencyClass);
      if (latencyDifference !== 0) return latencyDifference;
      const qualityDifference =
        qualityRank(right.candidate.qualityClass) - qualityRank(left.candidate.qualityClass);
      return qualityDifference !== 0
        ? qualityDifference
        : left.candidate.candidateRef.localeCompare(right.candidate.candidateRef);
    });
  return immutable({
    ranked,
    reportOnly: ranked.some(entry => entry.probabilitySource === 'conservative'),
  });
};

/** Counts every paid attempt, including failed or rejected work, before an accepted result. */
export const aggregateAssignmentPhaseExpectedCostPerSuccess = (input: {
  readonly scope: 'assignment' | 'phase';
  readonly scopeRef: string;
  readonly attempts: readonly PaidModelAttempt[];
}): AssignmentPhaseCostPerSuccess => {
  const scope = enumValue(input.scope, ['assignment', 'phase'] as const, 'scope');
  const attempts = input.attempts.map(attempt => immutable({ ...attempt }));
  const hasUnknownCost = attempts.some(attempt => attempt.cost.totalCost === undefined);
  const acceptedTaskCount = attempts.filter(
    attempt => attempt.outputContractPassed && attempt.validationPassed,
  ).length;
  const totalPaidCost = hasUnknownCost
    ? undefined
    : currencyValue(attempts.reduce((total, attempt) => total + (attempt.cost.totalCost ?? 0), 0));
  const classification: CostValueClassification = hasUnknownCost
    ? 'unknown'
    : attempts.some(attempt => attempt.cost.classification === 'inferred')
      ? 'inferred'
      : attempts.some(attempt => attempt.cost.classification === 'estimated')
        ? 'estimated'
        : attempts.length === 0
          ? 'unknown'
          : 'exact';
  const expectedCostPerSuccessfulTask =
    totalPaidCost === undefined || acceptedTaskCount === 0
      ? undefined
      : currencyValue(totalPaidCost / acceptedTaskCount);
  return immutable({
    scope,
    scopeRef: requiredText(input.scopeRef, 'scopeRef'),
    paidAttemptCount: attempts.length,
    acceptedTaskCount,
    totalPaidCost,
    classification,
    expectedCostPerSuccessfulTask,
    conservative:
      classification === 'unknown' ||
      classification === 'estimated' ||
      classification === 'inferred',
    authorityEffect: 'none',
  });
};

export const createModelExecutionPolicyDecision = (
  input: ModelExecutionPolicyDecisionInput,
): ModelExecutionPolicyDecision => {
  const candidate = input.selected.candidate;
  const surfaceReasoningPreset = optionalText(input.surfaceReasoningPreset);
  const surfaceCapabilitySnapshotRef = optionalText(input.surfaceCapabilitySnapshotRef);
  if (surfaceReasoningPreset && !surfaceCapabilitySnapshotRef)
    throw new Error('surfaceReasoningPreset requires surfaceCapabilitySnapshotRef.');
  return immutable({
    contractVersion: 'model-execution-cost-policy/v1',
    decisionRef: requiredText(input.decisionRef, 'decisionRef'),
    workloadRef: requiredText(input.workloadRef, 'workloadRef'),
    costEnvelopeRef: requiredText(input.costEnvelopeRef, 'costEnvelopeRef'),
    providerCatalogRef: requiredText(input.providerCatalogRef, 'providerCatalogRef'),
    pricingSnapshotRef: candidate.pricingSnapshotRef,
    providerId: candidate.providerId,
    modelId: candidate.modelId,
    qualityClass: candidate.qualityClass,
    canonicalReasoningEffort: input.selected.canonicalReasoningEffort,
    surfaceReasoningPreset,
    surfaceCapabilitySnapshotRef,
    endpoint: input.selected.endpoint,
    serviceClass: input.selected.serviceClass,
    estimatedCost: input.selected.estimatedCallCost,
    estimateClassification: 'estimated',
    reasonCodes: normalizedStrings(input.reasonCodes, 'reasonCodes'),
    rejectedCandidateRefs: normalizedStrings(input.rejectedCandidateRefs, 'rejectedCandidateRefs'),
    escalationPolicyRef: requiredText(input.escalationPolicyRef, 'escalationPolicyRef'),
    authorityEffect: 'none',
  });
};

export const createModelExecutionUsageObservation = (
  input: ModelExecutionUsageObservationInput,
  rateCard: ModelProviderRateCardInput,
): ModelExecutionUsageObservation =>
  immutable({
    observationRef: requiredText(input.observationRef, 'observationRef'),
    decisionRef: requiredText(input.decisionRef, 'decisionRef'),
    assignmentRef: requiredText(input.assignmentRef, 'assignmentRef'),
    requestedModelId: requiredText(input.requestedModelId, 'requestedModelId'),
    returnedModelId: optionalText(input.returnedModelId),
    returnedModelAvailability: input.returnedModelId ? 'returned' : 'unavailable',
    usage: immutable({ ...input.usage }),
    cost: calculateNormalizedCost({ usage: input.usage, rateCard }),
    latencyMs: nonNegative(input.latencyMs, 'latencyMs'),
    attempt: positiveInteger(input.attempt, 'attempt'),
    outputContractPassed: booleanValue(input.outputContractPassed, 'outputContractPassed'),
    validationRefs: normalizedStrings(input.validationRefs, 'validationRefs'),
    pricingSnapshotRef: requiredText(input.pricingSnapshotRef, 'pricingSnapshotRef'),
    authorityEffect: 'none',
  });

export const strategyRefForExecution = (strategy: ModelExecutionStrategy): string =>
  canonicalEncode([
    'model-execution-strategy/v1',
    requiredText(strategy.actualModelId, 'actualModelId'),
    enumValue(
      strategy.canonicalReasoningEffort,
      CANONICAL_REASONING_EFFORTS,
      'canonicalReasoningEffort',
    ),
    requiredText(strategy.endpoint, 'endpoint'),
    enumValue(strategy.serviceClass, MODEL_SERVICE_CLASSES, 'serviceClass'),
    enumValue(strategy.contextClass, ['short', 'long'] as const, 'contextClass'),
    requiredText(strategy.promptStrategyRef, 'promptStrategyRef'),
  ]);

export const createFailureFingerprint = (
  input: ModelFailureFingerprintInput,
): ModelFailureFingerprint => {
  const strategyRef = strategyRefForExecution(input);
  const attribution = enumValue(
    input.attribution,
    [
      'model_quality_gap',
      'reasoning_gap',
      'missing_requirement',
      'authority',
      'context',
      'tool',
      'validator',
      'unknown',
    ] as const,
    'attribution',
  );
  const value = canonicalEncode({
    schema: 'model-failure-fingerprint/v1',
    strategyRef,
    attribution,
    validationRefs: normalizedStrings(input.validationRefs, 'validationRefs'),
    evidenceRefs: normalizedStrings(input.evidenceRefs ?? [], 'evidenceRefs'),
  });
  return immutable({ value, strategyRef, attribution });
};

export const isSameStrategyRetryRejected = (input: {
  readonly fingerprint: ModelFailureFingerprint;
  readonly priorFingerprints: readonly ModelFailureFingerprint[];
  readonly strategy: ModelExecutionStrategy;
}): boolean =>
  input.priorFingerprints.some(
    prior =>
      prior.value === input.fingerprint.value &&
      prior.strategyRef === strategyRefForExecution(input.strategy),
  );

export const determineModelCostOutcome = (input: ModelCostOutcomeInput): ModelCostOutcome => {
  const used = enumValue(
    input.automaticEscalationsUsed,
    [0, 1] as const,
    'automaticEscalationsUsed',
  );
  const repeated = input.sameStrategyFailureRepeated === true;
  let action: ModelCostOutcomeAction;
  let reason: string;
  if (input.outputContractPassed && input.validationPassed) {
    action = input.lowerCostCandidateAvailable ? 'deescalate_next' : 'accept';
    reason = input.lowerCostCandidateAvailable
      ? 'LOWER_COST_NEXT_ATTEMPT_AVAILABLE'
      : 'OUTPUT_AND_VALIDATION_ACCEPTED';
  } else if (input.stopRequested) {
    action = 'stop';
    reason = 'STOP_REQUESTED';
  } else if (repeated || !input.retryAllowed) {
    action = input.degradedOutcomeAllowed ? 'allow_degraded' : 'stop';
    reason = repeated ? 'SAME_STRATEGY_FAILURE_REJECTED' : 'RETRY_NOT_ALLOWED';
  } else if (input.attribution === 'model_quality_gap' || input.attribution === 'reasoning_gap') {
    if (used < input.envelope.maxAutomaticEscalations && used < 1) {
      action = 'escalate_once';
      reason = 'ATTRIBUTABLE_MODEL_GAP';
    } else if (input.degradedOutcomeAllowed) {
      action = 'allow_degraded';
      reason = 'AUTOMATIC_ESCALATION_EXHAUSTED';
    } else {
      action = 'ask_human';
      reason = 'AUTOMATIC_ESCALATION_EXHAUSTED';
    }
  } else {
    action = 'ask_human';
    reason = 'NON_MODEL_FAILURE_REQUIRES_OWNER';
  }
  return immutable({
    action,
    repeatedFailureFingerprint: repeated,
    automaticEscalationCount: action === 'escalate_once' ? used + 1 : used,
    reasonCodes: [reason],
    authorityEffect: 'none',
  });
};

const createRateCard = (input: ModelProviderRateCardInput): Readonly<ModelProviderRateCardInput> =>
  (() => {
    const threshold = optionalPositiveInteger(
      input.longContextThresholdInputTokens,
      'longContextThresholdInputTokens',
    );
    if ((input.long === undefined) !== (threshold === undefined))
      throw new Error(
        'Long-context pricing requires both a rate bracket and input-token threshold.',
      );
    return immutable({
      short: createRateBracket(input.short, 'short rate bracket'),
      long: input.long ? createRateBracket(input.long, 'long rate bracket') : undefined,
      longContextThresholdInputTokens: threshold,
    });
  })();

const createRateBracket = (
  input: ModelProviderRateBracketInput,
  label: string,
): Readonly<ModelProviderRateBracketInput> =>
  immutable({
    inputPerMillionTokens: nonNegative(
      input.inputPerMillionTokens,
      `${label}.inputPerMillionTokens`,
    ),
    cachedInputPerMillionTokens: nonNegative(
      input.cachedInputPerMillionTokens,
      `${label}.cachedInputPerMillionTokens`,
    ),
    cacheWritePerMillionTokens: nonNegative(
      input.cacheWritePerMillionTokens,
      `${label}.cacheWritePerMillionTokens`,
    ),
    outputPerMillionTokens: nonNegative(
      input.outputPerMillionTokens,
      `${label}.outputPerMillionTokens`,
    ),
  });

const totalExpectedTokens = (workload: ModelWorkloadFacts): number =>
  workload.expectedInputTokens +
  workload.expectedCachedInputTokens +
  workload.expectedCacheWriteTokens +
  workload.expectedOutputTokens;

const isNarrowedCandidate = (
  candidate: ModelProviderCandidate,
  narrowing: ModelCandidateNarrowing | undefined,
): boolean => {
  if (!narrowing) return true;
  return (
    (!narrowing.providerIds || narrowing.providerIds.includes(candidate.providerId)) &&
    (!narrowing.modelIds || narrowing.modelIds.includes(candidate.modelId)) &&
    (!narrowing.qualityClasses || narrowing.qualityClasses.includes(candidate.qualityClass)) &&
    (!narrowing.reasoningEfforts ||
      candidate.supportedReasoningEfforts.some(effort =>
        narrowing.reasoningEfforts?.includes(effort),
      )) &&
    (!narrowing.serviceClasses ||
      candidate.serviceClasses.some(service => narrowing.serviceClasses?.includes(service)))
  );
};

const hasAll = (available: readonly string[], required: readonly string[]): boolean =>
  required.every(item => available.includes(item));
const multiplyMillion = (tokens: number | undefined, rate: number): number | undefined =>
  tokens === undefined ? undefined : currencyValue((tokens * rate) / 1_000_000);
const currencyValue = (value: number): number =>
  Math.round(value * 1_000_000_000_000) / 1_000_000_000_000;
const conservativeSuccessProbability = (quality: ModelQualityClass, risk: ModelRiskClass): number =>
  Math.max(
    0.1,
    ({ economy: 0.55, balanced: 0.7, frontier: 0.82 } as const)[quality] -
      ({ low: 0, medium: 0.04, high: 0.09, critical: 0.14 } as const)[risk],
  );
const qualityRank = (quality: ModelQualityClass): number =>
  (({ economy: 0, balanced: 1, frontier: 2 }) as const)[quality];
const serviceLatencyRank = (service: ModelServiceClass, latency: ModelLatencyClass): number =>
  latency === 'interactive'
    ? service === 'fast'
      ? 0
      : 1
    : latency === 'deferred'
      ? service === 'batch' || service === 'flex'
        ? 0
        : 1
      : 0;
const isProbability = (value: number): boolean => Number.isFinite(value) && value > 0 && value <= 1;
const canonicalEncode = (value: unknown): string => JSON.stringify(value);
const requiredText = (value: string, name: string): string => {
  const normalized = value?.trim();
  if (!normalized) throw new Error(`${name} is required.`);
  return normalized;
};
const optionalText = (value: string | undefined): string | undefined =>
  value === undefined ? undefined : requiredText(value, 'optional text');
const nonNegative = (value: number, name: string): number => {
  if (!Number.isFinite(value) || value < 0)
    throw new Error(`${name} must be a finite non-negative number.`);
  return value;
};
const booleanValue = (value: boolean, name: string): boolean => {
  if (typeof value !== 'boolean') throw new Error(`${name} must be a boolean.`);
  return value;
};
const tokenCount = (value: number, name: string): number => {
  nonNegative(value, name);
  if (!Number.isInteger(value)) throw new Error(`${name} must be an integer.`);
  return value;
};
const positiveInteger = (value: number, name: string): number => {
  tokenCount(value, name);
  if (value === 0) throw new Error(`${name} must be greater than zero.`);
  return value;
};
const optionalNonNegative = (value: number | undefined, name: string): number | undefined =>
  value === undefined ? undefined : nonNegative(value, name);
const optionalTokenCount = (value: number | undefined, name: string): number | undefined =>
  value === undefined ? undefined : positiveInteger(value, name);
const optionalPositiveInteger = optionalTokenCount;
const boundedRatio = (value: number, name: string): number => {
  if (!Number.isFinite(value) || value <= 0 || value > 1)
    throw new Error(`${name} must be greater than zero and at most one.`);
  return value;
};
const normalizedStrings = (values: readonly string[], name: string): readonly string[] =>
  immutable(uniqueSorted(values.map(value => requiredText(value, name))));
const nonEmptyStrings = (values: readonly string[], name: string): readonly string[] => {
  const normalized = normalizedStrings(values, name);
  if (normalized.length === 0) throw new Error(`${name} must not be empty.`);
  return normalized;
};
const uniqueSorted = <T extends string>(values: readonly T[]): readonly T[] =>
  [...new Set(values)].sort();
const assertMember = <T extends string | number>(
  value: T,
  values: readonly T[],
  name: string,
): void => {
  if (!values.includes(value)) throw new Error(`Unsupported ${name}: ${String(value)}.`);
};
const enumValue = <T extends string | number>(value: T, values: readonly T[], name: string): T => {
  assertMember(value, values, name);
  return value;
};
const nonEmptyEnumList = <T extends string | number>(
  values: readonly T[],
  allowed: readonly T[],
  name: string,
): readonly T[] => {
  if (values.length === 0) throw new Error(`${name} must not be empty.`);
  for (const value of values) assertMember(value, allowed, name);
  return immutable(uniqueSorted(values.map(value => String(value))) as unknown as readonly T[]);
};
const isMember = <T extends string>(value: string, values: readonly T[]): value is T =>
  values.includes(value as T);
const immutable = <T>(value: T): T => deepFreeze(clone(value));
const clone = <T>(value: T): T => {
  if (Array.isArray(value)) return value.map(clone) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, clone(item)]),
    ) as T;
  return value;
};
const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
};
