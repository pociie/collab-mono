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

interface OfflineInvestigationEvaluationFixture {
  readonly fixtureId: string;
  readonly mode: 'investigation';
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
const terraResponses = `${catalogRef}:gpt-5.6-terra:responses:standard`;
const solResponses = `${catalogRef}:gpt-5.6-sol:responses:standard`;
const lunaResponses = `${catalogRef}:gpt-5.6-luna:responses:standard`;
const terraBatch = `${catalogRef}:gpt-5.6-terra:batch:batch`;
const solBatch = `${catalogRef}:gpt-5.6-sol:batch:batch`;
const lunaBatch = `${catalogRef}:gpt-5.6-luna:batch:batch`;

const directHitlOutcome = {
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
} as const;

export const INVESTIGATION_EVALUATION_FIXTURES = deepFreeze([
  {
    fixtureId: 'investigation-readonly-short-balanced-medium-pass-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:short:pass',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:short',
      taskClass: 'bounded_read_only_investigation',
      outputContractRef: 'contract:evidence-summary/v1',
      riskClass: 'medium',
      uncertaintyClass: 'medium',
      reversibility: 'reversible',
      expectedInputTokens: 8_000,
      expectedCachedInputTokens: 1_000,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 1_200,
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
      evidenceRefs: ['fixture:readonly-evidence-corpus:v1', 'validator:evidence-citations:v1'],
    },
    role: {
      roleRef: 'role:context-curator:investigation',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 32_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:short',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.1,
      maxActualCostPerAssignment: 0.2,
      maxActualCostPerPhase: 1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['low', 'medium'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:short',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:investigation:readonly:short',
        decisionRef: 'decision:investigation:readonly:short',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:evidence-summary:v1',
      outputContractRef: 'contract:evidence-summary/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: true,
          validationPassed: true,
          validationRefs: ['validator:evidence-citations:v1'],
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
        canonicalReasoningEffort: 'medium',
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
            inputTokens: 8_000,
            cachedInputTokens: 1_000,
            cacheWriteTokens: 0,
            outputTokens: 1_200,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 1_100,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.0306,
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
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: lunaResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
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
    fixtureId: 'investigation-readonly-long-frontier-high-batch-pass-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:long:conflicting-evidence',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:long',
      taskClass: 'conflicting_cross_boundary_evidence_review',
      outputContractRef: 'contract:conflict-evidence-matrix/v1',
      riskClass: 'high',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 300_000,
      expectedCachedInputTokens: 20_000,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 5_000,
      contextClass: 'long',
      latencyClass: 'deferred',
      endpointRequirements: ['batch'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['batch-request'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: true,
      validationStrength: 'model_review',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:cross-boundary-conflicts:v1', 'validator:independent-review:v1'],
    },
    role: {
      roleRef: 'role:reviewer:investigation',
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['standard', 'batch'],
      maxContextTokens: 320_000,
      maxOutputTokens: 8_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:long',
      currency: 'USD',
      maxEstimatedCostPerCall: 2,
      maxActualCostPerAssignment: 4,
      maxActualCostPerPhase: 8,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['batch'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:long',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:investigation:readonly:long',
        decisionRef: 'decision:investigation:readonly:long',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      userNarrowing: {
        qualityClasses: ['frontier'],
        reasoningEfforts: ['high'],
        serviceClasses: ['batch'],
        endpoints: ['batch'],
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:cross-boundary-conflict-review:v1',
      outputContractRef: 'contract:conflict-evidence-matrix/v1',
      validationStrength: 'model_review',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: true,
          validationPassed: true,
          validationRefs: ['validator:independent-review:v1'],
        },
      ],
      acceptedAttempt: 1,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      {
        attempt: 1,
        candidateRef: solBatch,
        qualityClass: 'frontier',
        canonicalReasoningEffort: 'high',
        serviceClass: 'batch',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-sol',
          returnedModelId: 'gpt-5.6-sol-fixture-revision',
          serviceClass: 'batch',
          usage: {
            inputTokens: 300_000,
            cachedInputTokens: 20_000,
            cacheWriteTokens: 0,
            outputTokens: 5_000,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 8_000,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 1.6225,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: true,
        validationPassed: true,
        failure: null,
      },
    ],
    userNarrowing: {
      qualityClasses: ['frontier'],
      reasoningEfforts: ['high'],
      serviceClasses: ['batch'],
      endpoints: ['batch'],
    },
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: solBatch, compatible: true, rejectionCodes: [] },
      { candidateRef: terraBatch, compatible: false, rejectionCodes: ['NARROWED_OUT'] },
      {
        candidateRef: lunaBatch,
        compatible: false,
        rejectionCodes: ['NARROWED_OUT', 'QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['accept'],
      selectedCandidateRef: solBatch,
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
    fixtureId: 'investigation-readonly-reasoning-gap-one-escalation-hitl-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:reasoning-gap',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:reasoning-gap',
      taskClass: 'conflicting_evidence_reasoning',
      outputContractRef: 'contract:evidence-reconciliation/v1',
      riskClass: 'high',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 12_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 2_000,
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
      validationStrength: 'model_review',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:reasoning-conflict:v1', 'validator:conflict-resolution:v1'],
    },
    role: {
      roleRef: 'role:reviewer:investigation',
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 32_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:reasoning-gap',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.2,
      maxActualCostPerAssignment: 0.3,
      maxActualCostPerPhase: 1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:reasoning-gap',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:investigation:readonly:reasoning-gap',
        decisionRef: 'decision:investigation:readonly:reasoning-gap',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:reasoning-conflict:v1',
      outputContractRef: 'contract:evidence-reconciliation/v1',
      validationStrength: 'model_review',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:conflict-resolution:v1', 'failure:reasoning-gap:v1'],
        },
        {
          attempt: 2,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:conflict-resolution:v1', 'failure:reasoning-gap:v2'],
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
        canonicalReasoningEffort: 'medium',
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
            inputTokens: 12_000,
            cachedInputTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: 2_000,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 1_700,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.048,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: false,
        validationPassed: false,
        failure: {
          actualModelId: 'gpt-5.6-terra-fixture-revision',
          canonicalReasoningEffort: 'medium',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:evidence-reconciliation:v1',
          attribution: 'reasoning_gap',
          validationRefs: ['validator:conflict-resolution:v1'],
          evidenceRefs: ['failure:reasoning-gap:v1'],
        },
      },
      {
        attempt: 2,
        candidateRef: solResponses,
        qualityClass: 'frontier',
        canonicalReasoningEffort: 'high',
        serviceClass: 'standard',
        compatibility: 'compatible',
        paid: true,
        factSource: 'deterministic_offline_fixture',
        usageAvailability: 'fixture_observed',
        normalizedUsage: {
          requestedModelId: 'gpt-5.6-sol',
          returnedModelId: 'gpt-5.6-sol-fixture-revision',
          serviceClass: 'standard',
          usage: {
            inputTokens: 12_000,
            cachedInputTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: 2_000,
            toolCost: 0,
            containerCost: 0,
            otherMeteredCost: 0,
            classificationHint: 'exact',
          },
          latencyMs: 2_300,
          unknownFields: ['reasoningTokens'],
        },
        cost: {
          classification: 'exact',
          partial: false,
          totalCostUsd: 0.12,
          source: 'pricing_snapshot_calculation',
        },
        outputContractPassed: false,
        validationPassed: false,
        failure: {
          actualModelId: 'gpt-5.6-sol-fixture-revision',
          canonicalReasoningEffort: 'high',
          endpoint: 'responses',
          serviceClass: 'standard',
          contextClass: 'short',
          promptStrategyRef: 'fixture-strategy:evidence-reconciliation:v2',
          attribution: 'reasoning_gap',
          validationRefs: ['validator:conflict-resolution:v1'],
          evidenceRefs: ['failure:reasoning-gap:v2'],
        },
      },
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: terraResponses, compatible: true, rejectionCodes: [] },
      { candidateRef: solResponses, compatible: true, rejectionCodes: [] },
      {
        candidateRef: lunaResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: {
      actions: ['escalate_once', 'ask_human'],
      selectedCandidateRef: null,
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
    fixtureId: 'investigation-readonly-context-gap-hitl-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:context-gap',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:context-gap',
      taskClass: 'read_only_investigation_missing_context',
      outputContractRef: 'contract:evidence-summary/v1',
      riskClass: 'high',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 40_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 2_000,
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
      evidenceRefs: ['fixture:missing-context:v1'],
    },
    role: {
      roleRef: 'role:context-curator:investigation',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 32_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:context-gap',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.2,
      maxActualCostPerAssignment: 0.3,
      maxActualCostPerPhase: 1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:context-gap',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: { status: 'unavailable', reason: 'missing_projection' },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:missing-context:v1',
      outputContractRef: 'contract:evidence-summary/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:context-sufficiency:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      unavailableAttempt({
        attribution: 'context',
        contextClass: 'short',
        validationRef: 'validator:context-sufficiency:v1',
        evidenceRef: 'fixture:missing-context:v1',
      }),
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: false, rejectionCodes: ['CONTEXT_EXCEEDED'] },
      { candidateRef: terraResponses, compatible: false, rejectionCodes: ['CONTEXT_EXCEEDED'] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['CONTEXT_EXCEEDED', 'QUALITY_NOT_ALLOWED'],
      },
    ],
    expectedOutcome: directHitlOutcome,
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'investigation-readonly-tool-gap-hitl-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:tool-gap',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:tool-gap',
      taskClass: 'read_only_investigation_missing_tool',
      outputContractRef: 'contract:evidence-summary/v1',
      riskClass: 'medium',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 4_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 800,
      contextClass: 'short',
      latencyClass: 'normal',
      endpointRequirements: ['responses'],
      toolRequirements: ['read-only-corpus-index'],
      modalityRequirements: ['text'],
      structuredOutputRequirements: ['json-schema'],
      requestShapeRequirements: ['reasoning-with-tools'],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:missing-tool:v1'],
    },
    role: {
      roleRef: 'role:context-curator:investigation',
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 32_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:tool-gap',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.1,
      maxActualCostPerAssignment: 0.2,
      maxActualCostPerPhase: 1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['economy', 'balanced'],
      allowedReasoningEfforts: ['none', 'low', 'medium'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:tool-gap',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: { status: 'unavailable', reason: 'persistence_unavailable' },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:missing-tool:v1',
      outputContractRef: 'contract:evidence-summary/v1',
      validationStrength: 'deterministic',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:tool-availability:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      unavailableAttempt({
        attribution: 'tool',
        contextClass: 'short',
        validationRef: 'validator:tool-availability:v1',
        evidenceRef: 'fixture:missing-tool:v1',
      }),
    ],
    userNarrowing: null,
    candidateEvaluations: [],
    compatibility: [
      { candidateRef: lunaResponses, compatible: false, rejectionCodes: ['TOOL_UNSUPPORTED'] },
      { candidateRef: terraResponses, compatible: false, rejectionCodes: ['TOOL_UNSUPPORTED'] },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['QUALITY_NOT_ALLOWED', 'TOOL_UNSUPPORTED'],
      },
    ],
    expectedOutcome: directHitlOutcome,
    liveFacts: unknownLiveFacts,
  },
  {
    fixtureId: 'investigation-readonly-user-narrowing-incompatible-hitl-v1',
    mode: 'investigation',
    workload: {
      workloadRef: 'workload:investigation:readonly:user-narrowing',
      sliceRef: 'slice:investigation:readonly',
      assignmentRef: 'assignment:investigation:readonly:user-narrowing',
      taskClass: 'conflicting_evidence_user_narrowed',
      outputContractRef: 'contract:evidence-reconciliation/v1',
      riskClass: 'high',
      uncertaintyClass: 'high',
      reversibility: 'reversible',
      expectedInputTokens: 10_000,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 1_500,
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
      validationStrength: 'model_review',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['fixture:user-narrowing:v1'],
    },
    role: {
      roleRef: 'role:reviewer:investigation',
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['standard'],
      maxContextTokens: 32_000,
      maxOutputTokens: 4_000,
    },
    envelope: {
      envelopeRef: 'envelope:investigation:readonly:user-narrowing',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.2,
      maxActualCostPerAssignment: 0.3,
      maxActualCostPerPhase: 1,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['balanced', 'frontier'],
      allowedReasoningEfforts: ['medium', 'high'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.8,
      budgetOwner: 'budget-owner:investigation',
    },
    currentRoute: {
      assignmentRef: 'assignment:investigation:readonly:user-narrowing',
      legacyMode: { mode: 'investigation', modelTier: 'default', reasoningEffort: 'medium' },
      persistedEvidence: {
        status: 'available',
        assignmentRef: 'assignment:investigation:readonly:user-narrowing',
        decisionRef: 'decision:investigation:readonly:user-narrowing',
        classification: 'unknown',
        totalPaidCostMicrousd: null,
      },
      userNarrowing: {
        qualityClasses: ['economy'],
        reasoningEfforts: ['low'],
        serviceClasses: ['standard'],
        endpoints: ['responses'],
      },
      budgetStatus: 'within_budget',
    },
    validationOracle: {
      oracleRef: 'oracle:user-narrowing-incompatible:v1',
      outputContractRef: 'contract:evidence-reconciliation/v1',
      validationStrength: 'model_review',
      attemptResults: [
        {
          attempt: 1,
          outputContractPassed: false,
          validationPassed: false,
          validationRefs: ['validator:no-compatible-narrowed-candidate:v1'],
        },
      ],
      acceptedAttempt: null,
      source: 'deterministic_offline_fixture',
    },
    attempts: [
      unavailableAttempt({
        attribution: 'missing_requirement',
        contextClass: 'short',
        validationRef: 'validator:no-compatible-narrowed-candidate:v1',
        evidenceRef: 'fixture:user-narrowing:v1',
      }),
    ],
    userNarrowing: {
      qualityClasses: ['economy'],
      reasoningEfforts: ['low'],
      serviceClasses: ['standard'],
      endpoints: ['responses'],
    },
    candidateEvaluations: [],
    compatibility: [
      {
        candidateRef: lunaResponses,
        compatible: false,
        rejectionCodes: ['EFFORT_NOT_ALLOWED', 'QUALITY_NOT_ALLOWED'],
      },
      {
        candidateRef: terraResponses,
        compatible: false,
        rejectionCodes: ['EFFORT_NOT_ALLOWED', 'NARROWED_OUT'],
      },
      {
        candidateRef: solResponses,
        compatible: false,
        rejectionCodes: ['EFFORT_NOT_ALLOWED', 'NARROWED_OUT'],
      },
    ],
    expectedOutcome: directHitlOutcome,
    liveFacts: unknownLiveFacts,
  },
] as const satisfies readonly OfflineInvestigationEvaluationFixture[]);

function unavailableAttempt(input: {
  readonly attribution: ModelFailureFingerprintInput['attribution'];
  readonly contextClass: ModelFailureFingerprintInput['contextClass'];
  readonly validationRef: string;
  readonly evidenceRef: string;
}): OfflineAttemptFact {
  return {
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
      canonicalReasoningEffort: 'medium',
      endpoint: 'responses',
      serviceClass: 'standard',
      contextClass: input.contextClass,
      promptStrategyRef: 'fixture-strategy:readonly-investigation:v1',
      attribution: input.attribution,
      validationRefs: [input.validationRef],
      evidenceRefs: [input.evidenceRef],
    },
  };
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
