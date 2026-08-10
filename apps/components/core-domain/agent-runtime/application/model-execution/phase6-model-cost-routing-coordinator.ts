import {
  calculateNormalizedCost,
  type ModelFailureAttribution,
  type ModelProviderCandidate,
} from '../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  AgentExecutionSelection,
  AgentRuntimeDriverResult,
} from '../ports/outbound/agent-runtime-driver.js';
import type {
  ModelCostEnvelopeRecord,
  ModelCostOutcomeRecord,
  ModelCostSessionRecordIdentity,
  ModelCostSessionStore,
  ModelPolicyDecisionRecord,
  ModelUsageObservationRecord,
  ModelWorkloadFactsRecord,
  StoredModelCostSessionRecord,
} from '../ports/outbound/model-cost-session-store.js';
import type { NormalizedModelExecutionUsage } from '../ports/outbound/model-cost-routing-ports.js';
import type {
  ShadowModelCostSelectionInput,
  ShadowModelCostSelectionResult,
} from './shadow-model-cost-selection.js';
import {
  PHASE_6_CANARY_CAPS,
  admitPhase6Canary,
  canContinuePhase6Canary,
  resolvePhase6Attempt,
  type Phase6CanaryAdmission,
  type Phase6CanaryAdmissionInput,
  type Phase6CanaryPersistenceContext,
} from './bounded-model-cost-routing-rollout.js';

const WARNING_THRESHOLD_MILLIONTHS = Math.round(PHASE_6_CANARY_CAPS.warningRatio * 1_000_000);

export interface Phase6ModelCostPhaseFactsSnapshot {
  readonly phaseRef: string;
  readonly records: readonly StoredModelCostSessionRecord[];
}

export interface Phase6CanonicalDecisionRecord {
  readonly decisionId: string;
  readonly sessionId: string;
  readonly assignmentId: string | null;
  readonly kind: string;
  readonly authority: string;
  readonly outcome: string;
  readonly evidenceRefs: readonly string[];
  readonly createdAt: string;
}

export interface Phase6ReserveModelCostPolicyDecisionInput {
  readonly decision: ModelPolicyDecisionRecord;
  readonly maxActualAssignmentCostMicrousd: number;
  readonly maxActualPhaseCostMicrousd: number;
}

export type Phase6ReserveModelCostPolicyDecisionResult =
  | {
      readonly status: 'reserved';
      readonly recordId: string;
      readonly canonicalOffset: number;
      readonly idempotent: boolean;
      readonly settled: boolean;
      readonly projection: 'current' | 'pending';
    }
  | {
      readonly status: 'rejected';
      readonly reason: 'UNKNOWN_ACTUAL_COST' | 'ASSIGNMENT_CAP_EXCEEDED' | 'PHASE_CAP_EXCEEDED';
    };

/** Phase 6 private structural extension; it is never exported by a package entry. */
export interface Phase6ModelCostSessionStore extends ModelCostSessionStore {
  readPhase(phaseRef: string): Promise<Phase6ModelCostPhaseFactsSnapshot>;
  readCanonicalDecision(decisionId: string): Promise<Phase6CanonicalDecisionRecord | undefined>;
  reserve(
    input: Phase6ReserveModelCostPolicyDecisionInput,
  ): Promise<Phase6ReserveModelCostPolicyDecisionResult>;
}

export interface Phase6AttemptEvidence {
  readonly observedAt: string;
  readonly normalizedUsage: NormalizedModelExecutionUsage;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly failureAttribution?: ModelFailureAttribution;
  readonly failureFingerprintRef?: string;
  readonly evidenceRefs?: readonly string[];
}

export interface Phase6AttemptEvidenceCollector {
  collect(input: {
    readonly result?: AgentRuntimeDriverResult;
    readonly error?: unknown;
    readonly requestedModelId: string;
  }): Phase6AttemptEvidence | undefined | Promise<Phase6AttemptEvidence | undefined>;
}

export interface Phase6CanaryExecutionInput {
  readonly admissionInput: Phase6CanaryAdmissionInput;
  readonly shadowInput: ShadowModelCostSelectionInput;
  readonly shadowResult: ShadowModelCostSelectionResult;
  readonly effectiveSelection: AgentExecutionSelection;
  readonly routedByPolicy: boolean;
}

export interface Phase6CanaryExecutionToken {
  readonly id: string;
  readonly context: Phase6CanaryPersistenceContext;
  readonly requestedModelId: string;
  readonly candidate: ModelProviderCandidate;
  readonly decisionRef: string;
  readonly decisionObservedAt: string;
  readonly estimatedCallCostMicrousd: number;
  readonly automaticEscalations: 0 | 1;
  readonly reservationRecordId: string;
}

export type Phase6CanaryPreparation =
  | { readonly status: 'legacy'; readonly admission: Phase6CanaryAdmission }
  | { readonly status: 'dispatch'; readonly token: Phase6CanaryExecutionToken };

export type Phase6CanaryAttemptDisposition =
  | { readonly action: 'complete'; readonly warning: boolean }
  | { readonly action: 'stop_cohort'; readonly reason: string }
  | { readonly action: 'escalate_once'; readonly failureFingerprintRef: string }
  | { readonly action: 'ask_human'; readonly owner: 'judangs'; readonly reason: string };

export class Phase6CanaryExecutionRejectedError extends Error {
  readonly code = 'phase6_model_cost_routing_rejected' as const;

  constructor(readonly reason: string) {
    super(`Phase 6 model-cost routing rejected: ${reason}`);
    this.name = 'Phase6CanaryExecutionRejectedError';
  }
}

/**
 * Private Phase 6 coordinator. Canonical writes are completed before model
 * dispatch and before a successful result can escape. Projection failures are
 * tolerated only because the strict store has already committed the canonical row.
 */
export class Phase6ModelCostRoutingCoordinator {
  private readonly rollbackPhases = new Set<string>();
  private operation: Promise<void> = Promise.resolve();

  constructor(private readonly store: Phase6ModelCostSessionStore) {}

  isRollbackActive(phaseRef: string): boolean {
    return this.rollbackPhases.has(phaseRef);
  }

  async prepare(input: Phase6CanaryExecutionInput): Promise<Phase6CanaryPreparation> {
    return this.exclusive(async () => {
      const context = requiredContext(input.admissionInput.persistence);
      const activationDecision = await this.store.readCanonicalDecision(
        PHASE_6_CANARY_CAPS.activationRef,
      );
      const trustedActivation = trustedPhase6Activation(activationDecision);
      if (trustedActivation) {
        await this.store.append(
          createPhase6ActivationApprovalRecord({
            observedAt: trustedActivation.createdAt,
            baselineFailureRatePercentagePoints:
              trustedActivation.baselineFailureRatePercentagePoints,
          }),
        );
      }
      const phaseSnapshot = await this.store.readPhase(context.phaseRef);
      const rollbackActive = hasCanonicalRollback(phaseSnapshot);
      if (rollbackActive) this.rollbackPhases.add(context.phaseRef);
      const decision =
        input.shadowResult.status === 'decision_created' ? input.shadowResult.decision : undefined;
      const estimatedCallCostMicrousd = decision
        ? usdToMicrousd(decision.estimatedCost)
        : undefined;
      const canonical = canonicalAdmissionFacts(phaseSnapshot, context);
      const continuation = phase6ContinuationState(
        phaseSnapshot,
        input.shadowResult.observation.observedAt,
      );
      if (continuation.stopForRegression && !rollbackActive) {
        await this.appendRollback({
          context,
          requestedModelId: decision?.modelId ?? input.effectiveSelection.model,
          observedAt: input.shadowResult.observation.observedAt,
          reasonRef: 'canary:failure_rate_regression',
        });
        this.rollbackPhases.add(context.phaseRef);
      }
      const admission =
        rollbackActive || continuation.stopForRegression
          ? legacyAdmission('ROLLOUT_OFF')
          : admitPhase6Canary({
              ...input.admissionInput,
              activationRef:
                trustedActivation && hasCanonicalActivation(phaseSnapshot)
                  ? PHASE_6_CANARY_CAPS.activationRef
                  : undefined,
              estimatedCallCostMicrousd,
              actualAssignmentCostMicrousd: canonical.assignmentCost,
              actualPhaseCostMicrousd: canonical.phaseCost,
              priorAttemptFingerprints: canonical.failureFingerprints,
              automaticEscalations: canonical.automaticEscalations,
            });
      await this.appendFoundations(input, context, admission, phaseSnapshot);
      if (
        !rollbackActive &&
        !continuation.stopForRegression &&
        trustedActivation &&
        hasCanonicalActivation(phaseSnapshot) &&
        (canonical.assignmentCost === null || canonical.phaseCost === null)
      ) {
        await this.appendPreDispatchRejection(
          context,
          input.shadowResult.observation.observedAt,
          decision?.modelId ?? input.effectiveSelection.model,
          'UNKNOWN_ACTUAL_COST',
        );
        throw new Phase6CanaryExecutionRejectedError('UNKNOWN_ACTUAL_COST');
      }
      if (admission.status === 'legacy' || !input.routedByPolicy) {
        await this.appendFallback(
          context,
          admission,
          input.effectiveSelection.model,
          canonicalCreatedAt(phaseSnapshot, context, 'fallback') ??
            input.shadowResult.observation.observedAt,
        );
        return { status: 'legacy', admission };
      }
      if (!decision || input.shadowResult.status !== 'decision_created') {
        throw new Phase6CanaryExecutionRejectedError('POLICY_DECISION_UNAVAILABLE');
      }
      const candidate = input.shadowResult.compatibility.find(
        entry =>
          entry.candidate.modelId === decision.modelId &&
          entry.candidate.providerId === decision.providerId,
      )?.candidate;
      if (!candidate) {
        await this.appendPreDispatchRejection(
          context,
          input.shadowResult.observation.observedAt,
          decision.modelId,
          'PINNED_CANDIDATE_UNAVAILABLE',
        );
        throw new Phase6CanaryExecutionRejectedError('PINNED_CANDIDATE_UNAVAILABLE');
      }
      if (estimatedCallCostMicrousd === undefined)
        throw new Phase6CanaryExecutionRejectedError('UNKNOWN_ESTIMATE');
      if (
        input.effectiveSelection.surface !== 'openai_agents_sdk' ||
        input.effectiveSelection.modelProviderId !== decision.providerId ||
        input.effectiveSelection.model !== decision.modelId ||
        input.effectiveSelection.reasoningEffort !== decision.canonicalReasoningEffort
      ) {
        await this.appendPreDispatchRejection(
          context,
          input.shadowResult.observation.observedAt,
          decision.modelId,
          'EFFECTIVE_SELECTION_NOT_PINNED',
        );
        throw new Phase6CanaryExecutionRejectedError('EFFECTIVE_SELECTION_NOT_PINNED');
      }

      const reservation = decisionRecord(
        context,
        input,
        canonicalCreatedAt(phaseSnapshot, context, 'requested-identity'),
      );
      const reserved = await this.store.reserve({
        decision: reservation,
        maxActualAssignmentCostMicrousd: PHASE_6_CANARY_CAPS.maxActualAssignmentCostMicrousd,
        maxActualPhaseCostMicrousd: PHASE_6_CANARY_CAPS.maxActualPhaseCostMicrousd,
      });
      if (reserved.status === 'rejected') {
        await this.appendPreDispatchRejection(
          context,
          input.shadowResult.observation.observedAt,
          decision.modelId,
          reserved.reason,
        );
        throw new Phase6CanaryExecutionRejectedError(reserved.reason);
      }
      if (reserved.settled) {
        throw new Phase6CanaryExecutionRejectedError('ATTEMPT_ALREADY_SETTLED');
      }
      const tokenId = reservation.recordId;
      const token = Object.freeze({
        id: tokenId,
        context,
        requestedModelId: decision.modelId,
        candidate,
        decisionRef: decision.decisionRef,
        decisionObservedAt: input.shadowResult.observation.observedAt,
        estimatedCallCostMicrousd,
        automaticEscalations: canonical.automaticEscalations,
        reservationRecordId: reservation.recordId,
      } satisfies Phase6CanaryExecutionToken);
      return { status: 'dispatch', token };
    });
  }

  async completeAttempt(
    token: Phase6CanaryExecutionToken,
    evidence: Phase6AttemptEvidence | undefined,
  ): Promise<Phase6CanaryAttemptDisposition> {
    return this.exclusive(async () => {
      const normalized = evidence?.normalizedUsage;
      const cost = normalized
        ? calculateNormalizedCost({ usage: normalized.usage, rateCard: token.candidate.rateCard })
        : undefined;
      const actualCostMicrousd =
        cost?.totalCost === undefined ? undefined : usdToMicrousd(cost.totalCost);
      const returnedModelId = normalized?.returnedModelId;
      const outputContractPassed = evidence?.outputContractPassed ?? false;
      const validationPassed = evidence?.validationPassed ?? false;
      const classification = cost?.classification ?? 'unknown';
      const partial = cost?.partial ?? true;
      await this.store.append(
        usageRecord(token, evidence, {
          actualCostMicrousd,
          returnedModelId,
          outputContractPassed,
          validationPassed,
          classification,
          partial,
        }),
      );
      const phaseSnapshot = await this.store.readPhase(token.context.phaseRef);
      const canonical = canonicalAdmissionFacts(phaseSnapshot, token.context);
      const assignmentCost = canonical.assignmentCost;
      const phaseCost = canonical.phaseCost;
      const hardCapReached =
        assignmentCost === null ||
        phaseCost === null ||
        assignmentCost > PHASE_6_CANARY_CAPS.maxActualAssignmentCostMicrousd ||
        phaseCost > PHASE_6_CANARY_CAPS.maxActualPhaseCostMicrousd;
      const resolution = resolvePhase6Attempt({
        requestedModelId: token.requestedModelId,
        ...(returnedModelId === undefined ? {} : { returnedModelId }),
        pinnedCatalogModelIds: [token.candidate.modelId],
        qualityGapAttributable:
          evidence?.failureAttribution === 'model_quality_gap' ||
          evidence?.failureAttribution === 'reasoning_gap',
        automaticEscalations: token.automaticEscalations,
        hardCapReached,
      });
      const fingerprint = evidence?.failureFingerprintRef;
      const duplicate = fingerprint
        ? await hasFailureFingerprint(
            this.store,
            token.context.phaseRef,
            token.context.attemptRef,
            fingerprint,
          )
        : false;
      const warning =
        (assignmentCost !== null &&
          assignmentCost >=
            PHASE_6_CANARY_CAPS.maxActualAssignmentCostMicrousd *
              PHASE_6_CANARY_CAPS.warningRatio) ||
        (phaseCost !== null &&
          phaseCost >=
            PHASE_6_CANARY_CAPS.maxActualPhaseCostMicrousd * PHASE_6_CANARY_CAPS.warningRatio);
      const disposition = dispositionFor({
        resolution,
        actualCostKnown: actualCostMicrousd !== undefined,
        outputContractPassed,
        validationPassed,
        duplicate,
        fingerprint,
        warning,
      });
      await this.store.append(outcomeRecord(token, evidence, disposition, actualCostMicrousd));
      if (disposition.action === 'ask_human' && disposition.reason === 'HARD_CAP') {
        await this.appendRollback({
          context: token.context,
          requestedModelId: token.requestedModelId,
          observedAt: evidence?.observedAt ?? token.decisionObservedAt,
          reasonRef: 'canary:canonical_hard_cap',
        });
        this.rollbackPhases.add(token.context.phaseRef);
      }
      return disposition;
    });
  }

  async rollback(input: {
    readonly context: Phase6CanaryPersistenceContext;
    readonly requestedModelId: string;
    readonly observedAt: string;
    readonly reasonRef: string;
  }): Promise<void> {
    await this.exclusive(async () => {
      this.rollbackPhases.add(input.context.phaseRef);
      await this.appendRollback(input);
    });
  }

  async rejectBeforeDispatch(token: Phase6CanaryExecutionToken, reason: string): Promise<void> {
    await this.exclusive(async () => {
      await this.appendPreDispatchRejection(
        token.context,
        token.decisionObservedAt,
        token.requestedModelId,
        reason,
      );
    });
  }

  private async appendFoundations(
    input: Phase6CanaryExecutionInput,
    context: Phase6CanaryPersistenceContext,
    admission: Phase6CanaryAdmission,
    phaseSnapshot: Phase6ModelCostPhaseFactsSnapshot,
  ): Promise<void> {
    await this.store.append(
      workloadRecord(context, input, canonicalCreatedAt(phaseSnapshot, context, 'eligibility')),
    );
    await this.store.append(
      envelopeRecord(
        context,
        input.shadowInput,
        canonicalCreatedAt(phaseSnapshot, context, 'envelope') ??
          input.shadowResult.observation.observedAt,
      ),
    );
  }

  private async appendFallback(
    context: Phase6CanaryPersistenceContext,
    admission: Phase6CanaryAdmission,
    legacyModelId: string,
    observedAt: string,
  ): Promise<void> {
    await this.store.append({
      ...recordIdentity(context, 'fallback', observedAt),
      kind: 'model_cost_outcome',
      classification: 'unknown',
      partial: true,
      facts: {
        attemptRef: `eligibility:${context.attemptRef}`,
        action: 'allow_degraded',
        outputContractPassed: false,
        validationPassed: false,
        escalationCount: 0,
        evidenceRefs: [
          `eligibility:${admission.reason}`,
          'fallback:legacy_selector',
          `legacy_model:${legacyModelId}`,
        ],
        authorityEffect: 'none',
      },
    });
  }

  private async appendPreDispatchRejection(
    context: Phase6CanaryPersistenceContext,
    observedAt: string,
    requestedModelId: string,
    reason: string,
  ): Promise<void> {
    await this.store.append({
      ...recordIdentity(context, `predispatch-${reason}`, observedAt),
      kind: 'model_cost_outcome',
      classification: 'unknown',
      partial: true,
      facts: {
        attemptRef: context.attemptRef,
        action: reason.includes('CAP') || reason.includes('UNKNOWN') ? 'ask_human' : 'stop',
        outputContractPassed: false,
        validationPassed: false,
        escalationCount: 0,
        evidenceRefs: [
          `predispatch:${reason}`,
          `requested_model:${requestedModelId}`,
          ...(reason.includes('CAP') || reason.includes('UNKNOWN')
            ? [`hitl:${PHASE_6_CANARY_CAPS.humanOwner}`]
            : []),
        ],
        authorityEffect: 'none',
      },
    });
  }

  private async appendRollback(input: {
    readonly context: Phase6CanaryPersistenceContext;
    readonly requestedModelId: string;
    readonly observedAt: string;
    readonly reasonRef: string;
  }): Promise<void> {
    await this.store.append(rollbackRecord(input));
  }

  private async exclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = this.operation;
    let release!: () => void;
    this.operation = new Promise<void>(resolve => {
      release = resolve;
    });
    await previous;
    try {
      return await operation();
    } finally {
      release();
    }
  }
}

function requiredContext(
  context: Phase6CanaryPersistenceContext | undefined,
): Phase6CanaryPersistenceContext {
  if (!context) throw new Phase6CanaryExecutionRejectedError('PERSISTENCE_CONTEXT_UNAVAILABLE');
  return context;
}

function recordIdentity(
  context: Phase6CanaryPersistenceContext,
  suffix: string,
  createdAt: string,
  causationId?: string,
): ModelCostSessionRecordIdentity {
  return {
    recordId: phase6RecordId(context, suffix),
    sessionId: context.sessionId,
    sliceRef: context.sliceRef,
    runId: context.runId,
    assignmentId: context.assignmentId,
    phaseRef: context.phaseRef,
    scopeKind: 'assignment',
    scopeRef: context.assignmentId,
    correlationId: context.correlationId,
    ...(causationId === undefined ? {} : { causationId }),
    contractRevision: context.contractRevision,
    catalogRevision: context.catalogRevision,
    pricingRevision: context.pricingRevision,
    projectionRevision: context.projectionRevision,
    createdAt,
  };
}

function phase6RecordId(context: Phase6CanaryPersistenceContext, suffix: string): string {
  const namespace = [
    context.sessionId,
    context.sliceRef,
    context.assignmentId,
    context.phaseRef,
    context.correlationId,
    context.attemptRef,
  ]
    .map(value => `${value.length}:${value}`)
    .join('|');
  return `phase6|${namespace}|${suffix}`;
}

function canonicalCreatedAt(
  snapshot: Phase6ModelCostPhaseFactsSnapshot,
  context: Phase6CanaryPersistenceContext,
  suffix: string,
): string | undefined {
  const recordId = phase6RecordId(context, suffix);
  return snapshot.records.find(entry => entry.record.recordId === recordId)?.record.createdAt;
}

function workloadRecord(
  context: Phase6CanaryPersistenceContext,
  input: Phase6CanaryExecutionInput,
  existingCreatedAt?: string,
): ModelWorkloadFactsRecord {
  const workload = input.shadowInput.workload;
  return {
    ...recordIdentity(
      context,
      'eligibility',
      existingCreatedAt ?? input.shadowResult.observation.observedAt,
    ),
    kind: 'model_workload_facts',
    facts: {
      workloadRef: workload.workloadRef,
      taskClass: workload.taskClass,
      riskClass: workload.riskClass,
      uncertaintyClass: workload.uncertaintyClass,
      reversibility: workload.reversibility,
      expectedInputTokens: workload.expectedInputTokens,
      expectedCachedInputTokens: workload.expectedCachedInputTokens,
      expectedCacheWriteTokens: workload.expectedCacheWriteTokens,
      expectedOutputTokens: workload.expectedOutputTokens,
      contextClass: workload.contextClass,
      validationStrength: workload.validationStrength,
      evidenceRefs: [
        ...workload.evidenceRefs,
        PHASE_6_CANARY_CAPS.activationRef,
        `catalog_revision:${context.catalogRevision}`,
        `pricing_revision:${context.pricingRevision}`,
        `projection_revision:${context.projectionRevision}`,
      ],
    },
  };
}

function envelopeRecord(
  context: Phase6CanaryPersistenceContext,
  shadowInput: ShadowModelCostSelectionInput,
  observedAt: string,
): ModelCostEnvelopeRecord {
  return {
    ...recordIdentity(context, 'envelope', observedAt),
    kind: 'model_cost_envelope',
    facts: {
      envelopeRef: shadowInput.envelope.envelopeRef,
      currency: 'USD',
      maxEstimatedCallCostMicrousd: PHASE_6_CANARY_CAPS.maxEstimatedCallCostMicrousd,
      maxActualAssignmentCostMicrousd: PHASE_6_CANARY_CAPS.maxActualAssignmentCostMicrousd,
      maxActualPhaseCostMicrousd: PHASE_6_CANARY_CAPS.maxActualPhaseCostMicrousd,
      warningThresholdMillionths: WARNING_THRESHOLD_MILLIONTHS,
      maxAttempts: shadowInput.envelope.maxAttempts,
      maxAutomaticEscalations: 1,
      budgetOwnerRef: PHASE_6_CANARY_CAPS.humanOwner,
      roleBoundsRef: shadowInput.roleBounds.roleRef,
      overrideState: 'approved',
    },
  };
}

function decisionRecord(
  context: Phase6CanaryPersistenceContext,
  input: Phase6CanaryExecutionInput,
  existingCreatedAt?: string,
): ModelPolicyDecisionRecord {
  if (input.shadowResult.status !== 'decision_created')
    throw new Phase6CanaryExecutionRejectedError('POLICY_DECISION_UNAVAILABLE');
  const decision = input.shadowResult.decision;
  return {
    ...recordIdentity(
      context,
      'requested-identity',
      existingCreatedAt ?? input.shadowResult.observation.observedAt,
    ),
    kind: 'model_policy_decision',
    classification: decision.estimateClassification,
    partial: decision.estimateClassification !== 'exact',
    estimatedCostMicrousd: usdToMicrousd(decision.estimatedCost),
    facts: {
      decisionRef: decision.decisionRef,
      workloadRef: decision.workloadRef,
      envelopeRef: decision.costEnvelopeRef,
      selectedCandidateRef:
        input.shadowResult.compatibility.find(entry => entry.candidate.modelId === decision.modelId)
          ?.candidate.candidateRef ?? decision.modelId,
      selectedProviderId: decision.providerId,
      selectedModelId: decision.modelId,
      selectedQualityClass: decision.qualityClass,
      selectedReasoningEffort: decision.canonicalReasoningEffort,
      selectedServiceClass: decision.serviceClass,
      selectedEndpoint: decision.endpoint,
      rejectedCandidateRefs: decision.rejectedCandidateRefs,
      reasonCodes: [
        ...decision.reasonCodes,
        'PHASE6_EFFECTIVE_ROUTING',
        `requested_identity:${decision.modelId}`,
      ],
      authorityEffect: 'none',
    },
  };
}

function usageRecord(
  token: Phase6CanaryExecutionToken,
  evidence: Phase6AttemptEvidence | undefined,
  facts: {
    readonly actualCostMicrousd: number | undefined;
    readonly returnedModelId: string | undefined;
    readonly outputContractPassed: boolean;
    readonly validationPassed: boolean;
    readonly classification: ModelUsageObservationRecord['classification'];
    readonly partial: boolean;
  },
): ModelUsageObservationRecord {
  const usage = evidence?.normalizedUsage;
  return {
    ...recordIdentity(
      token.context,
      'usage',
      evidence?.observedAt ?? token.decisionObservedAt,
      token.reservationRecordId,
    ),
    kind: 'model_usage_observation',
    classification: facts.classification,
    partial: facts.partial,
    ...(facts.actualCostMicrousd === undefined
      ? {}
      : { actualCostMicrousd: facts.actualCostMicrousd }),
    facts: {
      attemptRef: token.context.attemptRef,
      requestedModelId: token.requestedModelId,
      ...(facts.returnedModelId === undefined ? {} : { returnedModelId: facts.returnedModelId }),
      ...(usage?.serviceClass === undefined ? {} : { serviceClass: usage.serviceClass }),
      ...(usage?.usage.inputTokens === undefined ? {} : { inputTokens: usage.usage.inputTokens }),
      ...(usage?.usage.cachedInputTokens === undefined
        ? {}
        : { cachedInputTokens: usage.usage.cachedInputTokens }),
      ...(usage?.usage.cacheWriteTokens === undefined
        ? {}
        : { cacheWriteTokens: usage.usage.cacheWriteTokens }),
      ...(usage?.usage.outputTokens === undefined
        ? {}
        : { outputTokens: usage.usage.outputTokens }),
      ...(usage?.reasoningTokens === undefined ? {} : { reasoningTokens: usage.reasoningTokens }),
      ...(usage?.latencyMs === undefined ? {} : { latencyMs: usage.latencyMs }),
      outputContractPassed: facts.outputContractPassed,
      validationPassed: facts.validationPassed,
      ...(evidence?.failureFingerprintRef === undefined
        ? {}
        : { failureFingerprintRef: evidence.failureFingerprintRef }),
      unknownFields: usage?.unknownFields ?? ['actualCostMicrousd', 'returnedModelId', 'usage'],
    },
  };
}

function outcomeRecord(
  token: Phase6CanaryExecutionToken,
  evidence: Phase6AttemptEvidence | undefined,
  disposition: Phase6CanaryAttemptDisposition,
  actualCostMicrousd: number | undefined,
): ModelCostOutcomeRecord {
  const action =
    disposition.action === 'complete'
      ? 'accept'
      : disposition.action === 'escalate_once'
        ? 'escalate_once'
        : disposition.action === 'ask_human'
          ? 'ask_human'
          : 'stop';
  return {
    ...recordIdentity(
      token.context,
      'outcome',
      evidence?.observedAt ?? token.decisionObservedAt,
      token.reservationRecordId,
    ),
    kind: 'model_cost_outcome',
    classification: actualCostMicrousd === undefined ? 'unknown' : 'inferred',
    partial: true,
    ...(actualCostMicrousd === undefined ? {} : { actualCostMicrousd }),
    facts: {
      attemptRef: token.context.attemptRef,
      action,
      outputContractPassed: evidence?.outputContractPassed ?? false,
      validationPassed: evidence?.validationPassed ?? false,
      ...(evidence?.failureFingerprintRef === undefined
        ? {}
        : { failureFingerprintRef: evidence.failureFingerprintRef }),
      escalationCount: disposition.action === 'escalate_once' ? 1 : token.automaticEscalations,
      evidenceRefs: [
        ...(evidence?.evidenceRefs ?? []),
        `disposition:${disposition.action}`,
        ...(disposition.action === 'complete' && disposition.warning ? ['budget:warning'] : []),
        ...(disposition.action === 'ask_human' ? [`hitl:${disposition.owner}`] : []),
        ...('reason' in disposition ? [`reason:${disposition.reason}`] : []),
      ],
      authorityEffect: 'none',
    },
  };
}

function dispositionFor(input: {
  readonly resolution: ReturnType<typeof resolvePhase6Attempt>;
  readonly actualCostKnown: boolean;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly duplicate: boolean;
  readonly fingerprint: string | undefined;
  readonly warning: boolean;
}): Phase6CanaryAttemptDisposition {
  if (!input.actualCostKnown) return { action: 'stop_cohort', reason: 'UNKNOWN_ACTUAL_COST' };
  if (input.duplicate) return { action: 'stop_cohort', reason: 'DUPLICATE_FINGERPRINT' };
  if (!input.outputContractPassed || !input.validationPassed) {
    if (input.resolution.action === 'escalate_once' && input.fingerprint)
      return { action: 'escalate_once', failureFingerprintRef: input.fingerprint };
    if (input.resolution.action === 'ask_human') return input.resolution;
    return { action: 'ask_human', owner: 'judangs', reason: 'UNATTRIBUTABLE_FAILURE' };
  }
  if (input.resolution.action === 'complete') return { action: 'complete', warning: input.warning };
  if (input.resolution.action === 'stop_cohort') return input.resolution;
  if (input.resolution.action === 'ask_human') return input.resolution;
  return { action: 'ask_human', owner: 'judangs', reason: 'UNATTRIBUTABLE_FAILURE' };
}

async function hasFailureFingerprint(
  store: Phase6ModelCostSessionStore,
  phaseRef: string,
  currentAttemptRef: string,
  fingerprint: string,
): Promise<boolean> {
  const snapshot = await store.readPhase(phaseRef);
  return snapshot.records.some(
    entry =>
      entry.record.kind === 'model_usage_observation' &&
      entry.record.facts.attemptRef !== currentAttemptRef &&
      entry.record.facts.failureFingerprintRef === fingerprint,
  );
}

export const PHASE_6_ACTIVATION_SESSION_ID = 'phase6:model-cost-routing:control';
const PHASE_6_CANONICAL_DECISION_SESSION_ID = 'issue42-model-cost-routing-20260810';
const PHASE_6_ACTIVATION_EVIDENCE = Object.freeze({
  phaseRef: 'phaseRef:phase6',
  flagVersion: 'flagVersion:COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1',
  cohort: 'cohort:communication',
  budgetOwner: 'budgetOwner:judangs',
  callCap: 'maxEstimatedCostPerCallUsd:0.02',
  assignmentCap: 'maxActualCostPerAssignmentUsd:0.04',
  phaseCap: 'maxActualCostPerPhaseUsd:5.00',
  warningRatio: 'warningRatio:0.75',
  maxReasoning: 'maxReasoningEffortEnabled:false',
  expansion: 'cohortExpansion:manual-only',
});

function trustedPhase6Activation(decision: Phase6CanonicalDecisionRecord | undefined):
  | {
      readonly createdAt: string;
      readonly baselineFailureRatePercentagePoints: number;
    }
  | undefined {
  if (
    !decision ||
    decision.decisionId !== PHASE_6_CANARY_CAPS.activationRef ||
    decision.sessionId !== PHASE_6_CANONICAL_DECISION_SESSION_ID ||
    decision.assignmentId !== null ||
    decision.kind !== 'phase_activation_approval/v1' ||
    decision.authority !== 'human' ||
    decision.outcome !== 'accepted' ||
    !Number.isFinite(Date.parse(decision.createdAt)) ||
    new Set(decision.evidenceRefs).size !== decision.evidenceRefs.length
  ) {
    return undefined;
  }
  const exactEvidence = Object.values(PHASE_6_ACTIVATION_EVIDENCE);
  if (!exactEvidence.every(ref => decision.evidenceRefs.includes(ref))) return undefined;
  const exactPrefixes = exactEvidence.map(ref => `${ref.slice(0, ref.indexOf(':'))}:`);
  if (
    exactPrefixes.some(
      prefix => decision.evidenceRefs.filter(ref => ref.startsWith(prefix)).length !== 1,
    )
  ) {
    return undefined;
  }
  const baselinePrefix = 'baseline_failure_rate_percentage_points:';
  const baselineRefs = decision.evidenceRefs.filter(ref => ref.startsWith(baselinePrefix));
  if (baselineRefs.length > 1) return undefined;
  const baseline = baselineRefs.length ? Number(baselineRefs[0]!.slice(baselinePrefix.length)) : 0;
  if (!Number.isFinite(baseline) || baseline < 0 || baseline > 100) return undefined;
  return Object.freeze({
    createdAt: decision.createdAt,
    baselineFailureRatePercentagePoints: baseline,
  });
}

export function createPhase6ActivationApprovalRecord(input: {
  readonly observedAt: string;
  readonly baselineFailureRatePercentagePoints?: number;
}): ModelCostOutcomeRecord {
  const baseline = input.baselineFailureRatePercentagePoints ?? 0;
  if (!Number.isFinite(baseline) || baseline < 0 || baseline > 100) {
    throw new Error('Phase 6 baseline failure rate must be between 0 and 100.');
  }
  return {
    recordId: PHASE_6_CANARY_CAPS.activationRef,
    sessionId: PHASE_6_ACTIVATION_SESSION_ID,
    sliceRef: 'phase-6:activation',
    runId: 'phase-6:activation',
    assignmentId: 'phase-6:activation',
    phaseRef: 'phase-6',
    scopeKind: 'phase',
    scopeRef: 'phase-6',
    correlationId: PHASE_6_CANARY_CAPS.activationRef,
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'catalog/v1',
    pricingRevision: 'pricing/v1',
    projectionRevision: 6,
    createdAt: input.observedAt,
    kind: 'model_cost_outcome',
    classification: 'unknown',
    partial: true,
    facts: {
      attemptRef: 'activation:communication',
      action: 'accept',
      outputContractPassed: true,
      validationPassed: true,
      escalationCount: 0,
      evidenceRefs: [
        'human:judangs',
        'activation:communication',
        `baseline_failure_rate_percentage_points:${baseline}`,
      ],
      authorityEffect: 'none',
    },
  };
}

export interface Phase6ContinuationState {
  readonly samples: number;
  readonly elapsedHours: number;
  readonly failureRatePercentagePoints: number;
  readonly baselineFailureRatePercentagePoints: number;
  readonly failureRateRegressionPercentagePoints: number;
  readonly continuationEligible: boolean;
  readonly stopForRegression: boolean;
}

export function phase6ContinuationState(
  snapshot: Phase6ModelCostPhaseFactsSnapshot,
  observedAt: string,
): Phase6ContinuationState {
  const activation = canonicalActivation(snapshot);
  const baselineFailureRatePercentagePoints = activation
    ? activationBaselineFailureRate(activation)
    : 0;
  const observations = snapshot.records.filter(
    entry =>
      entry.record.kind === 'model_usage_observation' &&
      (!activation || entry.record.createdAt >= activation.record.createdAt),
  );
  const failures = observations.filter(
    entry =>
      entry.record.kind === 'model_usage_observation' &&
      (!entry.record.facts.outputContractPassed || !entry.record.facts.validationPassed),
  ).length;
  const failureRatePercentagePoints = observations.length
    ? (failures / observations.length) * 100
    : 0;
  const failureRateRegressionPercentagePoints =
    failureRatePercentagePoints - baselineFailureRatePercentagePoints;
  const start = activation ? Date.parse(activation.record.createdAt) : Number.NaN;
  const end = Date.parse(observedAt);
  const elapsedHours =
    Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, (end - start) / 3_600_000) : 0;
  return Object.freeze({
    samples: observations.length,
    elapsedHours,
    failureRatePercentagePoints,
    baselineFailureRatePercentagePoints,
    failureRateRegressionPercentagePoints,
    continuationEligible: canContinuePhase6Canary({
      samples: observations.length,
      elapsedHours,
      failureRateRegressionPercentagePoints,
    }),
    stopForRegression:
      observations.length > 0 &&
      failureRateRegressionPercentagePoints >
        PHASE_6_CANARY_CAPS.maxFailureRateRegressionPercentagePoints,
  });
}

function canonicalActivation(snapshot: Phase6ModelCostPhaseFactsSnapshot) {
  return snapshot.records.find(
    entry =>
      entry.record.recordId === PHASE_6_CANARY_CAPS.activationRef &&
      entry.record.kind === 'model_cost_outcome' &&
      entry.record.facts.action === 'accept' &&
      entry.record.facts.evidenceRefs.includes('human:judangs') &&
      entry.record.facts.evidenceRefs.includes('activation:communication'),
  );
}

function hasCanonicalActivation(snapshot: Phase6ModelCostPhaseFactsSnapshot): boolean {
  return canonicalActivation(snapshot) !== undefined;
}

function activationBaselineFailureRate(
  activation: NonNullable<ReturnType<typeof canonicalActivation>>,
): number {
  if (activation.record.kind !== 'model_cost_outcome') return 0;
  const prefix = 'baseline_failure_rate_percentage_points:';
  const encoded = activation.record.facts.evidenceRefs.find(ref => ref.startsWith(prefix));
  const value = encoded ? Number(encoded.slice(prefix.length)) : 0;
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : 0;
}

function hasCanonicalRollback(snapshot: Phase6ModelCostPhaseFactsSnapshot): boolean {
  return snapshot.records.some(
    entry =>
      entry.record.kind === 'model_cost_outcome' &&
      entry.record.facts.action === 'stop' &&
      entry.record.facts.evidenceRefs.includes('rollback:new_calls_off'),
  );
}

function canonicalAdmissionFacts(
  snapshot: Phase6ModelCostPhaseFactsSnapshot,
  context: Phase6CanaryPersistenceContext,
): {
  readonly assignmentCost: number | null;
  readonly phaseCost: number | null;
  readonly failureFingerprints: readonly string[];
  readonly automaticEscalations: 0 | 1;
} {
  const usages = snapshot.records.filter(entry => entry.record.kind === 'model_usage_observation');
  const assignment = usages.filter(
    entry =>
      entry.record.kind === 'model_usage_observation' &&
      entry.record.assignmentId === context.assignmentId,
  );
  return {
    assignmentCost: canonicalUsageCost(assignment),
    phaseCost: canonicalUsageCost(usages),
    failureFingerprints: usages.flatMap(entry =>
      entry.record.kind === 'model_usage_observation' && entry.record.facts.failureFingerprintRef
        ? [entry.record.facts.failureFingerprintRef]
        : [],
    ),
    automaticEscalations: snapshot.records.some(
      entry =>
        entry.record.kind === 'model_cost_outcome' && entry.record.facts.escalationCount === 1,
    )
      ? 1
      : 0,
  };
}

function canonicalUsageCost(
  records: readonly Phase6ModelCostPhaseFactsSnapshot['records'][number][],
): number | null {
  if (
    records.some(
      entry =>
        entry.record.kind === 'model_usage_observation' &&
        entry.record.actualCostMicrousd === undefined,
    )
  ) {
    return null;
  }
  return records.reduce(
    (sum, entry) =>
      sum +
      (entry.record.kind === 'model_usage_observation'
        ? (entry.record.actualCostMicrousd ?? 0)
        : 0),
    0,
  );
}

function rollbackRecord(input: {
  readonly context: Phase6CanaryPersistenceContext;
  readonly requestedModelId: string;
  readonly observedAt: string;
  readonly reasonRef: string;
}): ModelCostOutcomeRecord {
  return {
    ...recordIdentity(input.context, 'rollback', input.observedAt),
    kind: 'model_cost_outcome',
    classification: 'unknown',
    partial: true,
    facts: {
      attemptRef: `rollback:${input.context.phaseRef}`,
      action: 'stop',
      outputContractPassed: false,
      validationPassed: false,
      escalationCount: 0,
      evidenceRefs: [
        'rollback:new_calls_off',
        'rollback:pinned_in_flight_preserved',
        'rollback:legacy_selector_restored',
        'rollback:observations_retained',
        input.reasonRef,
        `requested_model:${input.requestedModelId}`,
      ],
      authorityEffect: 'none',
    },
  };
}

function usdToMicrousd(value: number): number {
  return Math.round(value * 1_000_000);
}

function legacyAdmission(
  reason: Extract<Phase6CanaryAdmission, { status: 'legacy' }>['reason'],
): Phase6CanaryAdmission {
  return Object.freeze({ status: 'legacy', pinned: false, reason, privateObservation: true });
}
