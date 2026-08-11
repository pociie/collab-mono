import type {
  CanonicalReasoningEffort,
  CostValueClassification,
  ModelCostOutcomeAction,
  ModelQualityClass,
  ModelRiskClass,
  ModelServiceClass,
  ModelUncertaintyClass,
  ModelValidationStrength,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';

export const MODEL_COST_SESSION_RECORD_KINDS = [
  'model_workload_facts',
  'model_cost_envelope',
  'model_policy_decision',
  'model_usage_observation',
  'model_cost_outcome',
  'model_cost_summary',
] as const;

export type ModelCostSessionRecordKind = (typeof MODEL_COST_SESSION_RECORD_KINDS)[number];
export type ModelCostSummaryScope = 'assignment' | 'phase' | 'session';

export interface ModelCostSessionRecordIdentity {
  readonly recordId: string;
  readonly sessionId: string;
  readonly sliceRef: string;
  readonly runId: string;
  readonly assignmentId: string;
  readonly phaseRef: string;
  readonly scopeKind: ModelCostSummaryScope;
  readonly scopeRef: string;
  readonly correlationId: string;
  readonly causationId?: string;
  readonly contractRevision: string;
  readonly catalogRevision?: string;
  readonly pricingRevision?: string;
  readonly projectionRevision: number;
  readonly createdAt: string;
}

export interface ModelWorkloadFactsRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_workload_facts';
  readonly facts: {
    readonly workloadRef: string;
    readonly taskClass: string;
    readonly riskClass: ModelRiskClass;
    readonly uncertaintyClass: ModelUncertaintyClass;
    readonly reversibility: 'reversible' | 'bounded' | 'irreversible';
    readonly expectedInputTokens: number;
    readonly expectedCachedInputTokens: number;
    readonly expectedCacheWriteTokens: number;
    readonly expectedOutputTokens: number;
    readonly contextClass: 'short' | 'long';
    readonly validationStrength: ModelValidationStrength;
    readonly evidenceRefs: readonly string[];
  };
}

export interface ModelCostEnvelopeRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_cost_envelope';
  readonly facts: {
    readonly envelopeRef: string;
    readonly currency: 'USD';
    readonly maxEstimatedCallCostMicrousd: number;
    readonly maxActualAssignmentCostMicrousd: number;
    readonly maxActualPhaseCostMicrousd: number;
    readonly warningThresholdMillionths: number;
    readonly maxAttempts: number;
    readonly maxAutomaticEscalations: 0 | 1;
    readonly budgetOwnerRef: string;
    readonly roleBoundsRef: string;
    readonly overrideState: 'none' | 'narrowed' | 'approved';
  };
}

export interface ModelPolicyDecisionRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_policy_decision';
  readonly classification: CostValueClassification;
  readonly partial: boolean;
  readonly estimatedCostMicrousd?: number;
  readonly facts: {
    readonly decisionRef: string;
    readonly workloadRef: string;
    readonly envelopeRef: string;
    readonly selectedCandidateRef: string;
    readonly selectedProviderId: string;
    readonly selectedModelId: string;
    readonly selectedQualityClass: ModelQualityClass;
    readonly selectedReasoningEffort: CanonicalReasoningEffort;
    readonly selectedServiceClass: ModelServiceClass;
    readonly selectedEndpoint: string;
    readonly rejectedCandidateRefs: readonly string[];
    readonly reasonCodes: readonly string[];
    readonly authorityEffect: 'none';
  };
}

export interface ModelUsageObservationRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_usage_observation';
  readonly classification: CostValueClassification;
  readonly partial: boolean;
  readonly actualCostMicrousd?: number;
  readonly facts: {
    readonly attemptRef: string;
    readonly requestedModelId: string;
    readonly returnedModelId?: string;
    readonly serviceClass?: ModelServiceClass;
    readonly inputTokens?: number;
    readonly cachedInputTokens?: number;
    readonly cacheWriteTokens?: number;
    readonly outputTokens?: number;
    readonly reasoningTokens?: number;
    readonly latencyMs?: number;
    readonly outputContractPassed: boolean;
    readonly validationPassed: boolean;
    readonly failureFingerprintRef?: string;
    readonly unknownFields: readonly string[];
  };
}

export interface ModelCostOutcomeRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_cost_outcome';
  readonly classification: CostValueClassification;
  readonly partial: boolean;
  readonly actualCostMicrousd?: number;
  readonly facts: {
    readonly attemptRef: string;
    readonly action: ModelCostOutcomeAction;
    readonly outputContractPassed: boolean;
    readonly validationPassed: boolean;
    readonly failureFingerprintRef?: string;
    readonly escalationCount: 0 | 1;
    readonly evidenceRefs: readonly string[];
    readonly authorityEffect: 'none';
  };
}

export interface ModelCostSummaryRecord extends ModelCostSessionRecordIdentity {
  readonly kind: 'model_cost_summary';
  readonly classification: CostValueClassification;
  readonly partial: boolean;
  readonly actualCostMicrousd?: number;
  readonly sourceHighWaterOffset: number;
  readonly facts: {
    readonly paidAttemptCount: number;
    readonly acceptedTaskCount: number;
    readonly costPerAcceptedTaskMicrousd?: number;
    readonly conservative: boolean;
    readonly authorityEffect: 'none';
  };
}

export type ModelCostSessionRecord =
  | ModelWorkloadFactsRecord
  | ModelCostEnvelopeRecord
  | ModelPolicyDecisionRecord
  | ModelUsageObservationRecord
  | ModelCostOutcomeRecord
  | ModelCostSummaryRecord;

export interface StoredModelCostSessionRecord {
  readonly offset: number;
  readonly record: ModelCostSessionRecord;
}

export interface ModelCostScopeSummary {
  readonly scopeKind: ModelCostSummaryScope;
  readonly scopeRef: string;
  readonly paidAttemptCount: number;
  readonly acceptedTaskCount: number;
  /** Null means at least one paid attempt has unknown cost. */
  readonly totalPaidCostMicrousd: number | null;
  readonly costPerAcceptedTaskMicrousd: number | null;
  readonly classification: CostValueClassification;
  readonly sourceHighWaterOffset: number;
  readonly conservative: boolean;
  readonly authorityEffect: 'none';
}

export interface ModelCostSessionFactsSnapshot {
  readonly sessionId: string;
  readonly sourceHighWaterOffset: number;
  readonly records: readonly StoredModelCostSessionRecord[];
  readonly summaries: readonly ModelCostScopeSummary[];
}

export interface AppendModelCostSessionRecordResult {
  readonly recordId: string;
  readonly canonicalOffset: number;
  readonly idempotent: boolean;
  readonly projection: 'current' | 'pending';
}

export interface RebuildModelCostSessionProjectionInput {
  readonly sessionId?: string;
}

export interface RebuildModelCostSessionProjectionResult {
  readonly sessionIds: readonly string[];
  readonly sourceHighWaterOffset: number;
}

/**
 * Strict private persistence path. Unlike the legacy recall port, construction
 * and canonical writes fail closed; only replaceable projection writes may be
 * reported as pending after the SQLite commit is durable.
 */
export interface ModelCostSessionStore {
  append(record: ModelCostSessionRecord): Promise<AppendModelCostSessionRecordResult>;
  read(sessionId: string): Promise<ModelCostSessionFactsSnapshot>;
  rebuildProjections(
    input?: RebuildModelCostSessionProjectionInput,
  ): Promise<RebuildModelCostSessionProjectionResult>;
}
