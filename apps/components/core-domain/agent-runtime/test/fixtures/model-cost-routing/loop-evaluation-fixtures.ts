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

interface LoopRoleConfiguration {
  readonly qualityClass: ModelQualityClass;
  readonly reasoningEfforts: readonly CanonicalReasoningEffort[];
}

interface LoopUsageFacts {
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

interface LoopAttemptFacts {
  readonly attempt: number;
  readonly qualityClass: ModelQualityClass;
  readonly reasoningEffort: CanonicalReasoningEffort;
  readonly serviceClass: ModelServiceClass;
  readonly endpoint: 'responses' | 'chat_completions' | 'batch';
  readonly usage: LoopUsageFacts;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly failureAttribution: ModelFailureAttribution | null;
  readonly failureFingerprintRef: string | null;
  readonly sameFingerprintAsPrior: boolean;
  readonly retryAllowed: boolean;
  readonly automaticEscalationsUsed: 0 | 1;
  readonly outcomeAction: ModelCostOutcomeAction;
}

export interface LoopEvaluationFixture {
  readonly fixtureId: string;
  readonly mode: 'loop';
  readonly phaseRef: string;
  readonly assignment: {
    readonly assignmentRef: string;
    readonly stage: 'classify' | 'generate' | 'validate' | 'repair';
    readonly ordinal: number;
    readonly decisionScope: 'per_assignment';
  };
  readonly workload: ModelWorkloadFactsInput;
  readonly role: {
    readonly roleRef: string;
    readonly kind: 'ordinary_worker';
    readonly allowedConfigurations: readonly LoopRoleConfiguration[];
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
    readonly workflow: 'loop';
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
    readonly standard: 'compatible' | 'incompatible';
    readonly batch: 'compatible' | 'incompatible';
    readonly flex: 'compatible' | 'incompatible';
    readonly fast: 'excluded';
  };
  readonly preflightFailure: {
    readonly attribution: ModelFailureAttribution;
    readonly outcomeAction: 'ask_human';
    readonly automaticEscalationsUsed: 0;
    readonly paidAttemptCount: 0;
  } | null;
  readonly attempts: readonly LoopAttemptFacts[];
  readonly expected: {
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
  };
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
  workflow: 'loop',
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
  stage: LoopEvaluationFixture['assignment']['stage'],
  overrides: Partial<ModelWorkloadFactsInput> = {},
): ModelWorkloadFactsInput {
  return {
    workloadRef: `workload:${fixtureId}`,
    sliceRef: `slice:${fixtureId}`,
    assignmentRef: `assignment:${fixtureId}`,
    taskClass: `loop_${stage}`,
    outputContractRef: `output-contract:loop-${stage}/v1`,
    riskClass: 'low',
    uncertaintyClass: 'low',
    reversibility: 'bounded',
    expectedInputTokens: 800,
    expectedCachedInputTokens: 0,
    expectedCacheWriteTokens: 0,
    expectedOutputTokens: 150,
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
}): LoopUsageFacts {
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

function validation(
  stage: LoopEvaluationFixture['assignment']['stage'],
  input: {
    readonly outputContractPassed: boolean | null;
    readonly validationPassed: boolean | null;
    readonly validatorStatus?: 'available' | 'broken';
  },
): LoopEvaluationFixture['validationOracle'] {
  return {
    gateRef: `validator:loop-${stage}/v1`,
    strength: 'deterministic',
    validatorStatus: input.validatorStatus ?? 'available',
    outputContractPassed: input.outputContractPassed,
    validationPassed: input.validationPassed,
    accepted: input.outputContractPassed === true && input.validationPassed === true,
    gateMayBeWeakened: false,
  };
}

const fixtures = [
  {
    fixtureId: 'loop-classify-economy-none-accepted',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-classify-economy-none-accepted',
      stage: 'classify',
      ordinal: 1,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-classify-economy-none-accepted', 'classify'),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-classify-economy-none-accepted'),
    currentRoute,
    validationOracle: validation('classify', {
      outputContractPassed: true,
      validationPassed: true,
    }),
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'economy',
        reasoningEffort: 'none',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 800,
          outputTokens: 150,
          actualCostMicrousd: 340,
          latencyMs: 900,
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
      totalPaidCostMicrousd: 340,
      costPerAcceptedTaskMicrousd: 340,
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
    fixtureId: 'loop-generate-economy-low-accepted',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-generate-economy-low-accepted',
      stage: 'generate',
      ordinal: 2,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-generate-economy-low-accepted', 'generate', {
      expectedInputTokens: 1_500,
      expectedOutputTokens: 300,
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-generate-economy-low-accepted'),
    currentRoute,
    validationOracle: validation('generate', {
      outputContractPassed: true,
      validationPassed: true,
    }),
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'economy',
        reasoningEffort: 'low',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_500,
          outputTokens: 300,
          actualCostMicrousd: 660,
          latencyMs: 1_600,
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
      totalPaidCostMicrousd: 660,
      costPerAcceptedTaskMicrousd: 660,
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
    fixtureId: 'loop-repair-balanced-low-flex-accepted',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-repair-balanced-low-flex-accepted',
      stage: 'repair',
      ordinal: 3,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-repair-balanced-low-flex-accepted', 'repair', {
      uncertaintyClass: 'medium',
      expectedInputTokens: 1_500,
      expectedOutputTokens: 300,
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-repair-balanced-low-flex-accepted', {
      allowedServiceClasses: ['flex'],
    }),
    currentRoute,
    validationOracle: validation('repair', {
      outputContractPassed: true,
      validationPassed: true,
    }),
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
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'low',
        serviceClass: 'flex',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_500,
          outputTokens: 300,
          actualCostMicrousd: 3_300,
          latencyMs: 2_300,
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
      totalPaidCostMicrousd: 3_300,
      costPerAcceptedTaskMicrousd: 3_300,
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
    fixtureId: 'loop-validate-balanced-medium-accepted',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-validate-balanced-medium-accepted',
      stage: 'validate',
      ordinal: 4,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-validate-balanced-medium-accepted', 'validate', {
      riskClass: 'medium',
      uncertaintyClass: 'medium',
      expectedInputTokens: 1_500,
      expectedOutputTokens: 300,
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-validate-balanced-medium-accepted'),
    currentRoute,
    validationOracle: validation('validate', {
      outputContractPassed: true,
      validationPassed: true,
    }),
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
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'medium',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_500,
          outputTokens: 300,
          actualCostMicrousd: 6_600,
          latencyMs: 2_700,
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
      selectedReasoningEffort: 'medium',
      selectedServiceClass: 'standard',
      outcomeActions: ['accept'],
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 6_600,
      costPerAcceptedTaskMicrousd: 6_600,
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
  ...(['context', 'tool', 'authority'] as const).map((attribution, index) => {
    const fixtureId = `loop-${attribution}-failure-direct-hitl`;
    return {
      fixtureId,
      mode: 'loop' as const,
      phaseRef: 'phase:loop-evaluation',
      assignment: {
        assignmentRef: `assignment:${fixtureId}`,
        stage: 'repair' as const,
        ordinal: 5 + index,
        decisionScope: 'per_assignment' as const,
      },
      workload: workload(fixtureId, 'repair', {
        riskClass: attribution === 'authority' ? 'high' : 'medium',
      }),
      role: ordinaryWorkerRole,
      envelope: envelope(fixtureId),
      currentRoute,
      validationOracle: validation('repair', {
        outputContractPassed: null,
        validationPassed: null,
      }),
      userNarrowing: null,
      serviceCompatibility: {
        standard: 'compatible' as const,
        batch: 'incompatible' as const,
        flex: 'compatible' as const,
        fast: 'excluded' as const,
      },
      preflightFailure: {
        attribution,
        outcomeAction: 'ask_human' as const,
        automaticEscalationsUsed: 0 as const,
        paidAttemptCount: 0 as const,
      },
      attempts: [],
      expected: {
        selectionStatus: 'decision_created' as const,
        selectedQualityClass: 'economy' as const,
        selectedReasoningEffort: 'low' as const,
        selectedServiceClass: 'standard' as const,
        outcomeActions: ['ask_human'] as const,
        paidAttemptCount: 0,
        acceptedTaskCount: 0,
        totalPaidCostMicrousd: null,
        costPerAcceptedTaskMicrousd: null,
        automaticEscalationCount: 0 as const,
        sameFingerprintRetryRejected: false,
        humanReviewRequired: true,
        rejectionCodes: ['NON_MODEL_FAILURE_REQUIRES_OWNER'],
      },
      liveFacts: unknownLiveFacts,
      fixtureSource: 'deterministic_offline' as const,
      reportOnly: true as const,
      authorityEffect: 'none' as const,
    };
  }),
  {
    fixtureId: 'loop-broken-validator-direct-hitl',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-broken-validator-direct-hitl',
      stage: 'validate',
      ordinal: 8,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-broken-validator-direct-hitl', 'validate', {
      riskClass: 'high',
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-broken-validator-direct-hitl'),
    currentRoute,
    validationOracle: validation('validate', {
      outputContractPassed: null,
      validationPassed: null,
      validatorStatus: 'broken',
    }),
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    preflightFailure: {
      attribution: 'validator',
      outcomeAction: 'ask_human',
      automaticEscalationsUsed: 0,
      paidAttemptCount: 0,
    },
    attempts: [],
    expected: {
      selectionStatus: 'decision_created',
      selectedQualityClass: 'balanced',
      selectedReasoningEffort: 'medium',
      selectedServiceClass: 'standard',
      outcomeActions: ['ask_human'],
      paidAttemptCount: 0,
      acceptedTaskCount: 0,
      totalPaidCostMicrousd: null,
      costPerAcceptedTaskMicrousd: null,
      automaticEscalationCount: 0,
      sameFingerprintRetryRejected: false,
      humanReviewRequired: true,
      rejectionCodes: ['NON_MODEL_FAILURE_REQUIRES_OWNER'],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
  {
    fixtureId: 'loop-model-gap-one-escalation-then-hitl',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-model-gap-one-escalation-then-hitl',
      stage: 'repair',
      ordinal: 9,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-model-gap-one-escalation-then-hitl', 'repair', {
      riskClass: 'high',
      uncertaintyClass: 'high',
      expectedInputTokens: 1_500,
      expectedOutputTokens: 300,
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-model-gap-one-escalation-then-hitl'),
    currentRoute,
    validationOracle: validation('repair', {
      outputContractPassed: false,
      validationPassed: false,
    }),
    userNarrowing: null,
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'balanced',
        reasoningEffort: 'medium',
        serviceClass: 'standard',
        endpoint: 'responses',
        usage: exactUsage({
          inputTokens: 1_500,
          outputTokens: 300,
          actualCostMicrousd: 6_600,
          latencyMs: 2_800,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'model_quality_gap',
        failureFingerprintRef: 'fingerprint:loop-model-gap-1',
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
          inputTokens: 1_800,
          outputTokens: 360,
          actualCostMicrousd: 19_800,
          latencyMs: 3_600,
        }),
        outputContractPassed: false,
        validationPassed: false,
        failureAttribution: 'model_quality_gap',
        failureFingerprintRef: 'fingerprint:loop-model-gap-2',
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
      totalPaidCostMicrousd: 26_400,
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
    fixtureId: 'loop-deferred-batch-user-narrowing-compatible',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-deferred-batch-user-narrowing-compatible',
      stage: 'generate',
      ordinal: 10,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-deferred-batch-user-narrowing-compatible', 'generate', {
      latencyClass: 'deferred',
      deferredExecutionAllowed: true,
      endpointRequirements: ['batch'],
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-deferred-batch-user-narrowing-compatible', {
      allowedServiceClasses: ['batch'],
    }),
    currentRoute,
    validationOracle: validation('generate', {
      outputContractPassed: true,
      validationPassed: true,
    }),
    userNarrowing: {
      qualityClasses: ['economy'],
      reasoningEfforts: ['low'],
      serviceClasses: ['batch'],
      endpoints: ['batch'],
    },
    serviceCompatibility: {
      standard: 'incompatible',
      batch: 'compatible',
      flex: 'incompatible',
      fast: 'excluded',
    },
    preflightFailure: null,
    attempts: [
      {
        attempt: 1,
        qualityClass: 'economy',
        reasoningEffort: 'low',
        serviceClass: 'batch',
        endpoint: 'batch',
        usage: exactUsage({
          inputTokens: 800,
          outputTokens: 150,
          actualCostMicrousd: 170,
          latencyMs: 8_000,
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
      selectedServiceClass: 'batch',
      outcomeActions: ['accept'],
      paidAttemptCount: 1,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 170,
      costPerAcceptedTaskMicrousd: 170,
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
    fixtureId: 'loop-fast-service-excluded-no-compatible-candidate',
    mode: 'loop',
    phaseRef: 'phase:loop-evaluation',
    assignment: {
      assignmentRef: 'assignment:loop-fast-service-excluded-no-compatible-candidate',
      stage: 'classify',
      ordinal: 11,
      decisionScope: 'per_assignment',
    },
    workload: workload('loop-fast-service-excluded-no-compatible-candidate', 'classify', {
      latencyClass: 'interactive',
    }),
    role: ordinaryWorkerRole,
    envelope: envelope('loop-fast-service-excluded-no-compatible-candidate'),
    currentRoute,
    validationOracle: validation('classify', {
      outputContractPassed: null,
      validationPassed: null,
    }),
    userNarrowing: {
      serviceClasses: ['fast'],
    },
    serviceCompatibility: {
      standard: 'compatible',
      batch: 'incompatible',
      flex: 'compatible',
      fast: 'excluded',
    },
    preflightFailure: null,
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
      rejectionCodes: ['SERVICE_NOT_ALLOWED'],
    },
    liveFacts: unknownLiveFacts,
    fixtureSource: 'deterministic_offline',
    reportOnly: true,
    authorityEffect: 'none',
  },
] as const;

export const LOOP_EVALUATION_FIXTURES = deepFreeze(
  fixtures.map(fixture => ({ ...fixture, catalogEvidence })),
) satisfies readonly LoopEvaluationFixture[];

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
