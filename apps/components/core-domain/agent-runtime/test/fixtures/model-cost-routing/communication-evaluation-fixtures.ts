import type { RuntimeModeModelCostParityRequest } from '../../../application/model-execution/runtime-mode-model-cost-parity.js';
import type { NormalizedModelExecutionUsage } from '../../../application/ports/outbound/model-cost-routing-ports.js';
import type {
  CandidateRejectionCode,
  CanonicalReasoningEffort,
  CostValueClassification,
  ModelCandidateNarrowing,
  ModelCostEnvelopeInput,
  ModelCostOutcomeAction,
  ModelFailureFingerprintInput,
  ModelQualityClass,
  ModelRoleBoundsInput,
  ModelServiceClass,
  ModelValidationStrength,
  ModelWorkloadFactsInput,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';

interface OfflineValidationOracle {
  readonly oracleRef: string;
  readonly outputContractRef: string;
  readonly validationStrength: ModelValidationStrength;
  readonly attemptResults: readonly {
    readonly attempt: number;
    readonly outputContractPassed: boolean;
    readonly validationPassed: boolean;
    readonly validationRefs: readonly string[];
  }[];
  readonly acceptedAttempt: number | null;
  readonly source: 'deterministic_offline_fixture';
}

interface OfflineAttemptFact {
  readonly attempt: number;
  readonly candidateRef: string | null;
  readonly qualityClass: ModelQualityClass | null;
  readonly canonicalReasoningEffort: CanonicalReasoningEffort | null;
  readonly serviceClass: ModelServiceClass | null;
  readonly compatibility: 'compatible' | 'incompatible' | 'not_dispatched';
  readonly paid: boolean;
  readonly factSource: 'deterministic_offline_fixture';
  readonly usageAvailability: 'fixture_observed' | 'unavailable';
  readonly normalizedUsage: NormalizedModelExecutionUsage | null;
  readonly cost: {
    readonly classification: CostValueClassification;
    readonly partial: boolean;
    readonly totalCostUsd: number | null;
    readonly source: 'pricing_snapshot_calculation' | 'unavailable';
  };
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly failure: ModelFailureFingerprintInput | null;
}

interface OfflineCommunicationEvaluationFixture {
  readonly fixtureId: string;
  readonly mode: 'communication';
  readonly workload: ModelWorkloadFactsInput;
  readonly role: ModelRoleBoundsInput;
  readonly envelope: ModelCostEnvelopeInput;
  readonly currentRoute: RuntimeModeModelCostParityRequest;
  readonly validationOracle: OfflineValidationOracle;
  readonly attempts: readonly OfflineAttemptFact[];
  readonly userNarrowing: ModelCandidateNarrowing | null;
  readonly candidateEvaluations: readonly [];
  readonly compatibility: readonly {
    readonly candidateRef: string;
    readonly compatible: boolean;
    readonly rejectionCodes: readonly CandidateRejectionCode[];
  }[];
  readonly expectedOutcome: {
    readonly actions: readonly ModelCostOutcomeAction[];
    readonly selectedCandidateRef: string | null;
    readonly automaticEscalationsUsed: 0 | 1;
    readonly probabilitySource: 'conservative';
    readonly reportOnly: true;
    readonly currentExecutableSelectionEffect: 'none';
    readonly publicEffect: 'none';
    readonly schemaEffect: 'none';
    readonly authorityEffect: 'none';
    readonly maxActivation: {
      readonly enabled: false;
      readonly approvalRef: null;
      readonly includedInReplay: false;
    };
  };
  readonly liveFacts: {
    readonly successProbability: UnknownLiveFact;
    readonly latencyMs: UnknownLiveFact;
    readonly outputQuality: UnknownLiveFact;
    readonly toolCorrectness: UnknownLiveFact;
    readonly returnedModelFidelity: UnknownLiveFact;
    readonly cacheBehavior: UnknownLiveFact;
    readonly workloadClassSufficiency: UnknownLiveFact;
  };
}

interface UnknownLiveFact {
  readonly availability: 'unknown';
  readonly value: null;
}

const unknownLiveFacts = {
  successProbability: { availability: 'unknown', value: null },
  latencyMs: { availability: 'unknown', value: null },
  outputQuality: { availability: 'unknown', value: null },
  toolCorrectness: { availability: 'unknown', value: null },
  returnedModelFidelity: { availability: 'unknown', value: null },
  cacheBehavior: { availability: 'unknown', value: null },
  workloadClassSufficiency: { availability: 'unknown', value: null },
} as const;

const noMaxActivation = {
  enabled: false,
  approvalRef: null,
  includedInReplay: false,
} as const;

const catalogRef = 'openai-gpt-5.6-provider-catalog/v1@2026-08-10';
const lunaResponses = `${catalogRef}:gpt-5.6-luna:responses:standard`;
const terraResponses = `${catalogRef}:gpt-5.6-terra:responses:standard`;
const solResponses = `${catalogRef}:gpt-5.6-sol:responses:standard`;

export const COMMUNICATION_EVALUATION_FIXTURES = deepFreeze([
  {
    fixtureId: 'communication-classification-short-economy-none-pass-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:short:pass',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:short',
      taskClass: 'deterministic_classification',
      outputContractRef: 'contract:classification-label/v1',
      riskClass: 'low',
      uncertaintyClass: 'low',
      reversibility: 'reversible',
      expectedInputTokens: 1_000,
      expectedCachedInputTokens: 100,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 100,
      contextClass: 'short',
      latencyClass: 'interactive',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:classification-corpus:v1', 'validator:label-enum:v1'],
    },
    role: {
      roleRef: 'role:ordinary-worker:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 8_000,
      maxOutputTokens: 500,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:short',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.01,
      maxActualCostPerAssignment: 0.02,
      maxActualCostPerPhase: 0.1,
      maxAttempts: 1,
      maxAutomaticEscalations: 0,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:short',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:communication:classification:short',
        decisionRef: 'decision:communication:classification:short',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:classification-label:v1',
      outputContractRef: 'contract:classification-label/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: true,
          validationPassed: true,
          validationRefs: ['validator:label-enum:v1'],
        },
      ],
      acceptedAttempt: 1,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: lunaResponses,
        qualityClass: 'economy',
        canonicalReasoningEffort: 'none',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-luna',
          returnedModelId: 'gpt-5.6-luna-fixture-revision',
          serviceClass: 'standard',
          usage: {
            inputTokens: 1_000,
            cachedInputTokens: 100,
            cacheWriteTokens: 0,
            outputTokens: 100,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 420,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.000322,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: true,
        validationPassed: true,
        failure: null,
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['accept'],
      selectedCandidateRef: lunaResponses,
      automaticEscalationsUsed: 0,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'communication-classification-long-balanced-low-narrowed-pass-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:long:pass',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:long',
      taskClass: 'long_context_classification_synthesis',
      outputContractRef: 'contract:classification-with-citations/v1',
      riskClass: 'medium',
      uncertaintyClass: 'medium',
      reversibility: 'reversible',
      expectedInputTokens: 280_000,
      expectedCachedInputTokens: 10_000,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 2_000,
      contextClass: 'long',
      latencyClass: 'normal',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:long-classification-corpus:v1', 'validator:citation-coverage:v1'],
    },
    role: {
      roleRef: 'role:context-curator:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 300_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:long',
      currency: 'USD',
      maxEstimatedCostPerCall: 2,
      maxActualCostPerAssignment: 4,
      maxActualCostPerPhase: 8,
      maxAttempts: 1,
      maxAutomaticEscalations: 0,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:long',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:communication:classification:long',
        decisionRef: 'decision:communication:classification:long',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      userNarrowing: {
        qualityClasses: ['balanced'],
        reasoningEfforts: ['low'],
        serviceClasses: ['standard'],
        endpoints: ['responses'],
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:classification-citations:v1',
      outputContractRef: 'contract:classification-with-citations/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: true,
          validationPassed: true,
          validationRefs: ['validator:citation-coverage:v1'],
        },
      ],
      acceptedAttempt: 1,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: terraResponses,
        qualityClass: 'balanced',
        canonicalReasoningEffort: 'low',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-terra',
          returnedModelId: 'gpt-5.6-terra-fixture-revision',
          serviceClass: 'standard',
          usage: {
            inputTokens: 280_000,
            cachedInputTokens: 10_000,
            cacheWriteTokens: 0,
            outputTokens: 2_000,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 2_400,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 1.16,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: true,
        validationPassed: true,
        failure: null,
      },
    ],
    userNarrowing: {
      qualityClasses: ['balanced'],
      reasoningEfforts: ['low'],
      serviceClasses: ['standard'],
      endpoints: ['responses'],
    },
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: lunaResponses, compatible: false, rejectionCodes: ['NARROWED_OUT'] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['NARROWED_OUT', 'QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['accept'],
      selectedCandidateRef: terraResponses,
      automaticEscalationsUsed: 0,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'communication-classification-model-quality-gap-one-escalation-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:quality-gap',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:quality-gap',
      taskClass: 'ambiguous_classification',
      outputContractRef: 'contract:classification-rationale/v1',
      riskClass: 'medium',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 2_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 500,
      contextClass: 'short',
      latencyClass: 'normal',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:ambiguous-classification:v1', 'validator:classification-gold:v1'],
    },
    role: {
      roleRef: 'role:ordinary-worker:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 8_000,
      maxOutputTokens: 1_000,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:quality-gap',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.02,
      maxActualCostPerAssignment: 0.03,
      maxActualCostPerPhase: 0.1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:quality-gap',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:communication:classification:quality-gap',
        decisionRef: 'decision:communication:classification:quality-gap',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:ambiguous-classification:v1',
      outputContractRef: 'contract:classification-rationale/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:classification-gold:v1', 'failure:model-quality-gap:v1'],
        },
        {
          attempt: 2,
          outputContractPassed: true,
          validationPassed: true,
          validationRefs: ['validator:classification-gold:v1'],
        },
      ],
      acceptedAttempt: 2,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: lunaResponses,
        qualityClass: 'economy',
        canonicalReasoningEffort: 'none',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-luna',
          returnedModelId: 'gpt-5.6-luna-fixture-revision',
          serviceClass: 'standard',
          usage: {
            inputTokens: 2_000,
            cachedInputTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: 500,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 640,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.001,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: false,
        validationPassed: false,
        failure: {
          actualModelId: 'gpt-5.6-luna-fixture-revision',
          canonicalReasoningEffort: 'none',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:classification:v1',
          attribution: 'model_quality_gap',
          validationRefs: ['validator:classification-gold:v1'],
          evidenceRefs: ['failure:model-quality-gap:v1'],
        },
      },
      {
        attempt: 2,
        candidateRef: terraResponses,
        qualityClass: 'balanced',
        canonicalReasoningEffort: 'low',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-terra',
          returnedModelId: 'gpt-5.6-terra-fixture-revision',
          serviceClass: 'standard',
          usage: {
            inputTokens: 2_000,
            cachedInputTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: 500,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 810,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.01,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: true,
        validationPassed: true,
        failure: null,
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['escalate_once', 'accept'],
      selectedCandidateRef: terraResponses,
      automaticEscalationsUsed: 1,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'communication-classification-missing-requirement-hitl-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:missing-requirement',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:missing-requirement',
      taskClass: 'classification_with_unavailable_acceptance_contract',
      outputContractRef: 'contract:unavailable-classification-schema/v1',
      riskClass: 'medium',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 500,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 100,
      contextClass: 'short',
      latencyClass: 'interactive',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['unavailable-schema-capability'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:missing-requirement:v1'],
    },
    role: {
      roleRef: 'role:ordinary-worker:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 8_000,
      maxOutputTokens: 500,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:missing-requirement',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.01,
      maxActualCostPerAssignment: 0.02,
      maxActualCostPerPhase: 0.1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:missing-requirement',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: { status: 'unavailable', reason: 'missing_projection' },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:missing-requirement:v1',
      outputContractRef: 'contract:unavailable-classification-schema/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:requirement-unavailable:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: null,
        qualityClass: null,
        canonicalReasoningEffort: null,
        serviceClass: null,
        compatibility: 'not_dispatched',
        paid: false,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'unavailable',
        normalizedUsage: null,
        cost: {
          classification: 'unknown',
          partial: true,
          totalCostUsd: null,
          source: 'unavailable',
        },
        outputContractPassed: false,
        validationPassed: false,
        failure: {
          actualModelId: 'not-dispatched',
          canonicalReasoningEffort: 'none',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:classification:v1',
          attribution: 'missing_requirement',
          validationRefs: ['validator:requirement-unavailable:v1'],
          evidenceRefs: ['fixture:missing-requirement:v1'],
        },
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      {
        candidateRef: lunaResponses,
        compatible: false,
        rejectionCodes: ['STRUCTURED_OUTPUT_UNSUPPORTED'],
      },
      {
        candidateRef: terraResponses,
        compatible: false,
        rejectionCodes: ['STRUCTURED_OUTPUT_UNSUPPORTED'],
      },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED', 'STRUCTURED_OUTPUT_UNSUPPORTED'],
      },
    ],
    expectedOutcome: {
      actions: ['ask_human'],
      selectedCandidateRef: null,
      automaticEscalationsUsed: 0,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'communication-classification-authority-hitl-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:authority',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:authority',
      taskClass: 'classification_requiring_user_owned_authority',
      outputContractRef: 'contract:classification-label/v1',
      riskClass: 'high',
      uncertaintyClass: 'medium',
      reversibility: 'bounded',
      expectedInputTokens: 600,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 80,
      contextClass: 'short',
      latencyClass: 'interactive',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'human',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:authority-owned-label:v1'],
    },
    role: {
      roleRef: 'role:ordinary-worker:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 8_000,
      maxOutputTokens: 500,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:authority',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.01,
      maxActualCostPerAssignment: 0.02,
      maxActualCostPerPhase: 0.1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:authority',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: { status: 'unavailable', reason: 'unknown_cost' },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:user-owned-authority:v1',
      outputContractRef: 'contract:classification-label/v1',
      validationStrength: 'human',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['gate:user-owned-classification-authority:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: null,
        qualityClass: null,
        canonicalReasoningEffort: null,
        serviceClass: null,
        compatibility: 'not_dispatched',
        paid: false,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'unavailable',
        normalizedUsage: null,
        cost: {
          classification: 'unknown',
          partial: true,
          totalCostUsd: null,
          source: 'unavailable',
        },
        outputContractPassed: false,
        validationPassed: false,
        failure: {
          actualModelId: 'not-dispatched',
          canonicalReasoningEffort: 'none',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:classification:v1',
          attribution: 'authority',
          validationRefs: ['gate:user-owned-classification-authority:v1'],
          evidenceRefs: ['fixture:authority-owned-label:v1'],
        },
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['ask_human'],
      selectedCandidateRef: null,
      automaticEscalationsUsed: 0,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'communication-classification-broken-validator-hitl-v1',
    mode: 'communication',
    workload: {
      workloadRef: 'workload:communication:classification:broken-validator',
      sliceRef: 'slice:communication:classification',
      assignmentRef: 'assignment:communication:classification:broken-validator',
      taskClass: 'classification_with_broken_validator',
      outputContractRef: 'contract:classification-label/v1',
      riskClass: 'medium',
      uncertaintyClass: 'medium',
      reversibility: 'reversible',
      expectedInputTokens: 650,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 80,
      contextClass: 'short',
      latencyClass: 'interactive',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:validator-failure:v1'],
    },
    role: {
      roleRef: 'role:ordinary-worker:communication',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 8_000,
      maxOutputTokens: 500,
    },
    envelope: {
      envelopeRef: 'envelope:communication:classification:broken-validator',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.01,
      maxActualCostPerAssignment: 0.02,
      maxActualCostPerPhase: 0.1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:communication',
    },
    currentRoute: {
      assignmentRef: 'assignment:communication:classification:broken-validator',
      legacyMode: { mode: 'communication', modelTier: 'small', reasoningEffort: 'low' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:communication:classification:broken-validator',
        decisionRef: 'decision:communication:classification:broken-validator',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:broken-validator:v1',
      outputContractRef: 'contract:classification-label/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: true,
          validationPassed: false,
          validationRefs: ['validator:unavailable:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: terraResponses,
        qualityClass: 'balanced',
        canonicalReasoningEffort: 'low',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-terra',
          serviceClass: 'standard',
          usage: {
            inputTokens: 650,
            outputTokens: 80,
            classificationHint: 'inferred',
          },
          latencyMs: 510,
          unknownFields: [
            'cachedInputTokens',
            'cacheWriteTokens',
            'reasoningTokens',
            'returnedModelId',
            'toolOrContainerCost',
          ],
        },
        cost: {
          classification: 'inferred',
          partial: true,
          totalCostUsd: 0.00226,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: true,
        validationPassed: false,
        failure: {
          actualModelId: 'returned-model-unavailable',
          canonicalReasoningEffort: 'low',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:classification:v1',
          attribution: 'validator',
          validationRefs: ['validator:unavailable:v1'],
          evidenceRefs: ['fixture:validator-failure:v1'],
        },
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['ask_human'],
      selectedCandidateRef: null,
      automaticEscalationsUsed: 0,
      probabilitySource: 'conservative',
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      publicEffect: 'none',
      schemaEffect: 'none',
      authorityEffect: 'none',
      maxActivation: noMaxActivation,
    },
    liveFacts: unknownLiveFacts,
  },
] as const satisfies readonly OfflineCommunicationEvaluationFixture[]);

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
