import type {
  CanonicalReasoningEffort,
  ModelCandidateNarrowing,
  ModelCostEnvelopeInput,
  ModelCostOutcomeAction,
  ModelFailureAttribution,
  ModelQualityClass,
  ModelServiceClass,
  ModelWorkloadFactsInput,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';

interface FixtureRoleConfiguration {
  readonly qualityClass: ModelQualityClass;
  readonly reasoningEfforts: readonly CanonicalReasoningEffort[];
}

interface FixtureUsageFacts {
  readonly classification: 'exact' | 'partial' | 'unknown';
  readonly inputTokens: number | null;
  readonly cachedInputTokens: number | null;
  readonly cacheWriteTokens: number | null;
  readonly outputTokens: number | null;
  readonly reasoningTokens: number | null;
  readonly toolCostMicrousd: number | null;
  readonly containerCostMicrousd: number | null;
  readonly otherMeteredCostMicrousd: number | null;
  readonly actualCostMicrousd: number | null;
  readonly latencyMs: number | null;
  readonly returnedModelId: null;
  readonly unknownFields: readonly string[];
}

interface FixtureAttempt {
  readonly attempt: number;
  readonly qualityClass: ModelQualityClass;
  readonly reasoningEffort: CanonicalReasoningEffort;
  readonly serviceClass: ModelServiceClass;
  readonly endpoint: 'responses' | 'chat_completions' | 'batch';
  readonly usage: FixtureUsageFacts;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly failureAttribution: ModelFailureAttribution | null;
  readonly failureFingerprintRef: string | null;
  readonly sameFingerprintAsPrior: boolean;
  readonly retryAllowed: boolean;
  readonly automaticEscalationsUsed: 0 | 1;
  readonly outcomeAction: ModelCostOutcomeAction;
}

interface FixtureExpectedOutcome {
  readonly selectionStatus: 'decision_created' | 'no_compatible_candidate';
  readonly selectedQualityClass: ModelQualityClass | null;
  readonly selectedReasoningEffort: CanonicalReasoningEffort | null;
  readonly selectedServiceClass: ModelServiceClass | null;
  readonly outcomeActions: readonly ModelCostOutcomeAction[];
  readonly paidAttemptCount: number;
  readonly acceptedTaskCount: number;
  readonly totalPaidCostMicrousd: number | null;
  readonly costPerAcceptedTaskMicrousd: number | null;
  readonly automaticEscalationCount: 0 | 1;
  readonly sameFingerprintRetryRejected: boolean;
  readonly humanReviewRequired: boolean;
  readonly rejectionCodes: readonly string[];
}

export interface SingleTaskEvaluationFixture {
  readonly fixtureId: string;
  readonly mode: 'single_task';
  readonly assignmentRef: string;
  readonly workload: ModelWorkloadFactsInput;
  readonly role: {
    readonly roleRef: string;
    readonly kind: 'ordinary_worker';
    readonly allowedConfigurations: readonly FixtureRoleConfiguration[];
    readonly frontierUse: 'bounded_escalation_only';
    readonly maxUpwardSteps: 1;
    readonly authorityEffect: 'none';
  };
  readonly envelope: ModelCostEnvelopeInput;
  readonly catalogEvidence: {
    readonly catalogRef: 'openai-gpt-5.6-provider-catalog/v1@2026-08-10';
    readonly pricingSnapshotRef: 'openai-gpt-5.6-pricing/v1@2026-08-10';
    readonly observedAt: '2026-08-10';
    readonly status: 'report_only';
    readonly authorityEffect: 'none';
  };
  readonly currentRoute: {
    readonly authority: 'legacy_effective';
    readonly workflow: 'single';
    readonly legacyModelTier: 'default';
    readonly legacyReasoningEffort: 'medium';
    readonly providerModelAvailability: 'unknown';
    readonly selectionEffectFromFixture: 'none';
  };
  readonly validationOracle: {
    readonly gateRef: string;
    readonly strength: 'deterministic';
    readonly validatorStatus: 'available' | 'broken';
    readonly outputContractPassed: boolean | null;
    readonly validationPassed: boolean | null;
    readonly accepted: boolean;
    readonly gateMayBeWeakened: false;
  };
  readonly userNarrowing: ModelCandidateNarrowing | null;
  readonly serviceCompatibility: {
    readonly standard: 'compatible';
    readonly batch: 'compatible' | 'incompatible';
    readonly flex: 'compatible' | 'incompatible';
    readonly fast: 'excluded';
  };
  readonly attempts: readonly FixtureAttempt[];
  readonly expected: FixtureExpectedOutcome;
  readonly liveFacts: {
    readonly successProbability: null;
    readonly successProbabilityAvailability: 'unknown';
    readonly liveLatencyMs: null;
    readonly liveLatencyAvailability: 'unknown';
    readonly outputQuality: 'unknown';
    readonly toolCorrectness: 'unknown';
    readonly returnedModelFidelity: 'unknown';
    readonly cacheBehavior: 'unknown';
    readonly classSufficiency: 'unknown';
  };
  readonly fixtureSource: 'deterministic_offline';
  readonly reportOnly: true;
  readonly authorityEffect: 'none';
}

const ordinaryWorkerRole = {
  roleRef: 'role-bound:ordinary-worker/v1',
  kind: 'ordinary_worker',
  allowedConfigurations: [
    { qualityClass: 'economy', reasoningEfforts: ['none', 'low'] },
    { qualityClass: 'balanced', reasoningEfforts: ['low', 'medium'] },
  ],
  frontierUse: 'bounded_escalation_only',
  maxUpwardSteps: 1,
  authorityEffect: 'none',
} as const;

const currentRoute = {
  authority: 'legacy_effective',
  workflow: 'single',
  legacyModelTier: 'default',
  legacyReasoningEffort: 'medium',
  providerModelAvailability: 'unknown',
  selectionEffectFromFixture: 'none',
} as const;

const catalogEvidence = {
  catalogRef: 'openai-gpt-5.6-provider-catalog/v1@2026-08-10',
  pricingSnapshotRef: 'openai-gpt-5.6-pricing/v1@2026-08-10',
  observedAt: '2026-08-10',
  status: 'report_only',
  authorityEffect: 'none',
} as const;

const unknownLiveFacts = {
  successProbability: null,
  successProbabilityAvailability: 'unknown',
  liveLatencyMs: null,
  liveLatencyAvailability: 'unknown',
  outputQuality: 'unknown',
  toolCorrectness: 'unknown',
  returnedModelFidelity: 'unknown',
  cacheBehavior: 'unknown',
  classSufficiency: 'unknown',
} as const;

function workload(
  fixtureId: string,
  overrides: Partial<ModelWorkloadFactsInput> = {},
): ModelWorkloadFactsInput {
  return {
    workloadRef: `workload:${fixtureId}`,
    sliceRef: `slice:${fixtureId}`,
    assignmentRef: `assignment:${fixtureId}`,
    taskClass: 'ordinary_implementation',
    outputContractRef: 'output-contract:single-task/v1',
    riskClass: 'low',
    uncertaintyClass: 'low',
    reversibility: 'bounded',
    expectedInputTokens: 1_000,
    expectedCachedInputTokens: 0,
    expectedCacheWriteTokens: 0,
    expectedOutputTokens: 200,
    contextClass: 'short',
    latencyClass: 'normal',
    endpointRequirements: ['responses'],
    toolRequirements: [],
    modalityRequirements: ['text'],
    structuredOutputRequirements: ['json-schema'],
    requestShapeRequirements: [],
    acceptanceRequirements: [],
    requiresStateReuse: false,
    deferredExecutionAllowed: false,
    validationStrength: 'deterministic',
    priorAttemptFingerprintRefs: [],
    evidenceRefs: [`fixture:${fixtureId}`],
    ...overrides,
  };
}

function envelope(
  fixtureId: string,
  overrides: Partial<ModelCostEnvelopeInput> = {},
): ModelCostEnvelopeInput {
  return {
    envelopeRef: `envelope:${fixtureId}`,
    currency: 'USD',
    maxEstimatedCostPerCall: 0.05,
    maxActualCostPerAssignment: 0.1,
    maxActualCostPerPhase: 0.25,
    maxAttempts: 2,
    maxAutomaticEscalations: 1,
    allowedQualityClasses: ['economy', 'balanced', 'frontier'],
    allowedReasoningEfforts: ['none', 'low', 'medium', 'high'],
    allowedServiceClasses: ['standard'],
    warningThresholdRatio: 0.8,
    budgetOwner: 'budget-owner:phase-5-fixture',
    ...overrides,
  };
}

function exactUsage(input: {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly actualCostMicrousd: number;
  readonly latencyMs: number;
}): FixtureUsageFacts {
  return {
    classification: 'exact',
    inputTokens: input.inputTokens,
    cachedInputTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: input.outputTokens,
    reasoningTokens: null,
    toolCostMicrousd: 0,
    containerCostMicrousd: 0,
    otherMeteredCostMicrousd: 0,
    actualCostMicrousd: input.actualCostMicrousd,
    latencyMs: input.latencyMs,
    returnedModelId: null,
    unknownFields: ['reasoningTokens', 'returnedModelId'],
  };
}

const fixtures = [
  {
    fixtureId: 'single-task-economy-none-accepted',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-economy-none-accepted',
    workload: workload('single-task-economy-none-accepted'),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-economy-none-accepted'),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: true,
      validationPassed: true,
      accepted: true,
      gateMayBeWeakened: false,
    },
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 1,
        qualityClass: 'economy',
        reasoningEffort: 'none',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_000,
          outputTokens: 200,
          actualCostMicrousd: 440,
          latencyMs: 1_200,
        }),
        outputContractPassed: true,
        validationPassed: true,
        failureAttribution: null,
        failureFingerprintRef: null,
        sameFingerprintAsPrior: false,
        retryAllowed: false,
        automaticEscalationsUsed: 0,
        outcomeAction: 'accept',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'economy',
      selectedReasoningEffort: 'none',
      selectedServiceClass: 'standard',
      outcomeActions: ['accept'],
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 440,
      costPerAcceptedTaskMicrousd: 440,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: false,
      rejectionCodes: [],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-economy-low-user-narrowed',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-economy-low-user-narrowed',
    workload: workload('single-task-economy-low-user-narrowed'),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-economy-low-user-narrowed'),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: true,
      validationPassed: true,
      accepted: true,
      gateMayBeWeakened: false,
    },
    userNarrowing: {
      qualityClasses: ['economy'],
      reasoningEfforts: ['low'],
      serviceClasses: ['standard'],
      endpoints: ['responses'],
    },
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 1,
        qualityClass: 'economy',
        reasoningEffort: 'low',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_100,
          outputTokens: 220,
          actualCostMicrousd: 484,
          latencyMs: 1_350,
        }),
        outputContractPassed: true,
        validationPassed: true,
        failureAttribution: null,
        failureFingerprintRef: null,
        sameFingerprintAsPrior: false,
        retryAllowed: false,
        automaticEscalationsUsed: 0,
        outcomeAction: 'accept',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'economy',
      selectedReasoningEffort: 'low',
      selectedServiceClass: 'standard',
      outcomeActions: ['accept'],
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 484,
      costPerAcceptedTaskMicrousd: 484,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: false,
      rejectionCodes: [],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-balanced-low-flex-compatible',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-balanced-low-flex-compatible',
    workload: workload('single-task-balanced-low-flex-compatible', {
      latencyClass: 'normal',
      uncertaintyClass: 'medium',
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-balanced-low-flex-compatible', {
      allowedServiceClasses: ['flex'],
    }),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: true,
      validationPassed: true,
      accepted: true,
      gateMayBeWeakened: false,
    },
    userNarrowing: {
      qualityClasses: ['balanced'],
      reasoningEfforts: ['low'],
      serviceClasses: ['flex'],
    },
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'low',
        serviceClass: 'flex',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_000,
          outputTokens: 200,
          actualCostMicrousd: 2_200,
          latencyMs: 2_100,
        }),
        outputContractPassed: true,
        validationPassed: true,
        failureAttribution: null,
        failureFingerprintRef: null,
        sameFingerprintAsPrior: false,
        retryAllowed: false,
        automaticEscalationsUsed: 0,
        outcomeAction: 'accept',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'low',
      selectedServiceClass: 'flex',
      outcomeActions: ['accept'],
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 2_200,
      costPerAcceptedTaskMicrousd: 2_200,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: false,
      rejectionCodes: [],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-balanced-medium-paid-failure-aggregated',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-balanced-medium-paid-failure-aggregated',
    workload: workload('single-task-balanced-medium-paid-failure-aggregated', {
      riskClass: 'medium',
      uncertaintyClass: 'medium',
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-balanced-medium-paid-failure-aggregated'),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: true,
      validationPassed: true,
      accepted: true,
      gateMayBeWeakened: false,
    },
    userNarrowing: {
      qualityClasses: ['balanced'],
      reasoningEfforts: ['medium'],
      serviceClasses: ['standard'],
    },
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'medium',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_000,
          outputTokens: 200,
          actualCostMicrousd: 4_400,
          latencyMs: 2_400,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'reasoning_gap',
        failureFingerprintRef: 'fingerprint:single-task-balanced-medium-attempt-1',
        sameFingerprintAsPrior: false,
        retryAllowed: true,
        automaticEscalationsUsed: 0,
        outcomeAction: 'escalate_once',
      },
      {
        attempt: 2,
        qualityClass: 'frontier',
        reasoningEffort: 'high',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_200,
          outputTokens: 240,
          actualCostMicrousd: 13_200,
          latencyMs: 3_100,
        }),
        outputContractPassed: true,
        validationPassed: true,
        failureAttribution: null,
        failureFingerprintRef: null,
        sameFingerprintAsPrior: false,
        retryAllowed: false,
        automaticEscalationsUsed: 1,
        outcomeAction: 'accept',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'medium',
      selectedServiceClass: 'standard',
      outcomeActions: ['escalate_once', 'accept'],
      paidAttemptCount: 2,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 17_600,
      costPerAcceptedTaskMicrousd: 17_600,
      automaticEscalationCount: 1,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: false,
      rejectionCodes: [],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-frontier-one-escalation-then-hitl',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-frontier-one-escalation-then-hitl',
    workload: workload('single-task-frontier-one-escalation-then-hitl', {
      riskClass: 'high',
      uncertaintyClass: 'high',
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-frontier-one-escalation-then-hitl'),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: false,
      validationPassed: false,
      accepted: false,
      gateMayBeWeakened: false,
    },
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'medium',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_000,
          outputTokens: 200,
          actualCostMicrousd: 4_400,
          latencyMs: 2_500,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'model_quality_gap',
        failureFingerprintRef: 'fingerprint:single-task-quality-gap-1',
        sameFingerprintAsPrior: false,
        retryAllowed: true,
        automaticEscalationsUsed: 0,
        outcomeAction: 'escalate_once',
      },
      {
        attempt: 2,
        qualityClass: 'frontier',
        reasoningEffort: 'high',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_200,
          outputTokens: 240,
          actualCostMicrousd: 13_200,
          latencyMs: 3_300,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'model_quality_gap',
        failureFingerprintRef: 'fingerprint:single-task-quality-gap-2',
        sameFingerprintAsPrior: false,
        retryAllowed: true,
        automaticEscalationsUsed: 1,
        outcomeAction: 'ask_human',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'medium',
      selectedServiceClass: 'standard',
      outcomeActions: ['escalate_once', 'ask_human'],
      paidAttemptCount: 2,
      acceptedTaskCount: 0,
      totalPaidCostMicrousd: 17_600,
      costPerAcceptedTaskMicrousd: null,
      automaticEscalationCount: 1,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: true,
      rejectionCodes: [],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-same-fingerprint-retry-blocked',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-same-fingerprint-retry-blocked',
    workload: workload('single-task-same-fingerprint-retry-blocked', {
      priorAttemptFingerprintRefs: ['fingerprint:single-task-unchanged-strategy'],
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-same-fingerprint-retry-blocked'),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: false,
      validationPassed: false,
      accepted: false,
      gateMayBeWeakened: false,
    },
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [
      {
        attempt: 2,
        qualityClass: 'balanced',
        reasoningEffort: 'low',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_000,
          outputTokens: 200,
          actualCostMicrousd: 4_400,
          latencyMs: 2_300,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'reasoning_gap',
        failureFingerprintRef: 'fingerprint:single-task-unchanged-strategy',
        sameFingerprintAsPrior: true,
        retryAllowed: false,
        automaticEscalationsUsed: 0,
        outcomeAction: 'stop',
      },
    ],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'low',
      selectedServiceClass: 'standard',
      outcomeActions: ['stop'],
      paidAttemptCount: 1,
      acceptedTaskCount: 0,
      totalPaidCostMicrousd: 4_400,
      costPerAcceptedTaskMicrousd: null,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: true,
      humanReviewRequired: false,
      rejectionCodes: ['SAME_STRATEGY_FAILURE_REJECTED'],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'single-task-budget-no-compatible-candidate',
    mode: 'single_task',
    assignmentRef: 'assignment:single-task-budget-no-compatible-candidate',
    workload: workload('single-task-budget-no-compatible-candidate'),
    role: ordinaryWorkerRole,
    envelope: envelope('single-task-budget-no-compatible-candidate', {
      maxEstimatedCostPerCall: 0.0001,
      maxActualCostPerAssignment: 0.0001,
      maxActualCostPerPhase: 0.0001,
    }),
    currentRoute,
    validationOracle: {
      gateRef: 'validator:single-task/v1',
      strength: 'deterministic',
      validatorStatus: 'available',
      outputContractPassed: null,
      validationPassed: null,
      accepted: false,
      gateMayBeWeakened: false,
    },
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    attempts: [],
    expected: {
      selectionStatus: 'no_compatible_candidate',
      selectedQualityClass: null,
      selectedReasoningEffort: null,
      selectedServiceClass: null,
      outcomeActions: ['ask_human'],
      paidAttemptCount: 0,
      acceptedTaskCount: 0,
      totalPaidCostMicrousd: null,
      costPerAcceptedTaskMicrousd: null,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: true,
      rejectionCodes: ['ESTIMATED_COST_EXCEEDED'],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
] as const;

export const SINGLE_TASK_EVALUATION_FIXTURES = deepFreeze(
  fixtures.map(fixture => ({ ...fixture, catalogEvidence })),
) satisfies readonly SingleTaskEvaluationFixture[];

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
