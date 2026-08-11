import type {
  WorkCheckpointSnapshot,
  WorkHistoryEventSnapshot,
} from '../../../domain/work-history/index.js';

export type RuntimeLedgerSchemaInspection =
  | { readonly kind: 'virgin_database' }
  | { readonly kind: 'supported_schema_3'; readonly legacyTableNames: readonly string[] }
  | { readonly kind: 'supported_schema_4' }
  | { readonly kind: 'empty_or_missing_version'; readonly tableNames: readonly string[] }
  | {
      readonly kind: 'contradictory_version';
      readonly reason: string;
      readonly tableNames: readonly string[];
    }
  | { readonly kind: 'unsupported_newer'; readonly version: number }
  | { readonly kind: 'inspection_failed'; readonly reason: string };

export type RuntimeLedgerInitializationStatus =
  | 'ready'
  | 'virgin_database'
  | 'empty_or_missing_version'
  | 'contradictory_version'
  | 'unsupported_runtime'
  | 'unsupported_schema'
  | 'migration_required'
  | 'migration_failed'
  | 'canonical_store_failed';

export interface RuntimeLedgerInitializationResult {
  readonly status: RuntimeLedgerInitializationStatus;
  readonly schemaVersion?: 4;
  readonly migratedFrom?: 3;
  readonly projectionState?: 'fresh' | 'stale' | 'rebuild_required';
  readonly reason?: string;
}

export type RuntimeLedgerReceiptOutcome =
  | 'committed'
  | 'idempotent_replay'
  | 'revision_conflict'
  | 'operation_conflict'
  | 'busy'
  | 'rejected'
  | 'failed'
  | 'outcome_unknown';

export interface RuntimeLedgerOperationReceipt {
  readonly operationId: string;
  readonly requestDigest: string;
  readonly operationKind: string;
  readonly sessionId?: string;
  readonly outcome: RuntimeLedgerReceiptOutcome;
  readonly durable: boolean;
  readonly originalOutcome?: Exclude<RuntimeLedgerReceiptOutcome, 'idempotent_replay'>;
  readonly sessionRevision?: number;
  readonly eventOffset?: number;
  readonly refs: Readonly<Record<string, string>>;
  readonly failureCode?: string;
  readonly createdAt: string;
}

export interface RuntimeLedgerMutationIdentity {
  readonly operationId: string;
  readonly requestDigest: string;
  readonly sessionId: string;
  readonly expectedSessionRevision: number;
  readonly sliceRef: string;
  readonly runId?: string;
  readonly assignmentId?: string;
  readonly principalRef: string;
  readonly authorityRef?: string;
  readonly correlationId: string;
  readonly causationId: string | 'root';
}

export interface CreateOrResumeRuntimeLedgerSessionCommand extends RuntimeLedgerMutationIdentity {
  readonly planRef?: string;
  readonly readinessRef?: string;
  readonly activeSliceRef: string;
  readonly occurredAt: string;
}

export interface UpdateRuntimeLedgerSessionRefsCommand extends RuntimeLedgerMutationIdentity {
  readonly planRef?: string;
  readonly readinessRef?: string;
  readonly activeSliceRef?: string;
  readonly occurredAt: string;
}

export interface AppendWorkHistoryEventCommand extends RuntimeLedgerMutationIdentity {
  readonly event: WorkHistoryEventSnapshot;
}

export interface AppendWorkCheckpointCommand extends RuntimeLedgerMutationIdentity {
  readonly checkpoint: WorkCheckpointSnapshot;
}

export interface AcceptedPreDispatchCheckpointFactSet {
  readonly candidateEnvelopeRef: string;
  readonly effectiveEnvelopeRef: string;
  readonly ownerDecisionRefs: readonly string[];
  readonly compositionRevisionRef: string;
  readonly bindingRevisionRefs: readonly string[];
  readonly assignmentRevisionRefs: readonly string[];
  readonly ownershipClaimEventRefs: readonly string[];
  readonly evidenceRequirementRefs: readonly string[];
  readonly humanGateRefs: readonly string[];
  readonly requestedEffectRefs: readonly string[];
  readonly allowedEffectRefs: readonly string[];
  readonly degradedOutcomeRefs: readonly string[];
  readonly unresolvedOutcomeRefs: readonly string[];
}

export interface CommitAcceptedPreDispatchCheckpointCommand extends RuntimeLedgerMutationIdentity {
  readonly checkpoint: WorkCheckpointSnapshot;
  readonly checkpointEvent: WorkHistoryEventSnapshot;
  readonly facts: AcceptedPreDispatchCheckpointFactSet;
}

export interface FinalizeRuntimeLedgerRecoveryCommand extends RuntimeLedgerMutationIdentity {
  readonly planId: string;
  readonly planRequestDigest: string;
  readonly targetCheckpointRef: string;
  readonly targetStateDigest: string;
  readonly safetyCheckpointRef: string;
  readonly recoveryOutcomeRef: string;
  readonly outcome: 'recovered';
  readonly expectedOldRecoveryEpoch: number;
  readonly nextRecoveryEpoch: number;
  readonly freshness: {
    readonly inspectedSessionRevision: number;
    readonly inspectedCanonicalEventOffset: number;
    readonly inspectedProjectionRevision: number;
    readonly inspectedProjectionCursorRef: string;
    readonly workspaceIdentityRef: string;
    readonly planExpiresAt: string;
    readonly currentClaimSetDigest: string;
    readonly externalEffectSetDigest: string;
    readonly authorityDecisionRef: string;
    readonly authorityScopeRef: string;
    readonly authorityDecision: 'approved';
  };
  readonly freshRun: {
    readonly runId: string;
    readonly linkedFromRunId: string;
    readonly linkedCheckpointRef: string;
    readonly linkedPlanId: string;
    readonly linkedSafetyCheckpointRef: string;
  };
  readonly claimReaudit: {
    readonly beforeClaimSetDigest: string;
    readonly afterClaimSetDigest: string;
    readonly auditRef: string;
    readonly nonOverlapping: boolean;
  };
  readonly projectionReconciliation: {
    readonly state: 'fresh';
    readonly sessionRevision: number;
    readonly eventOffset: number;
    readonly generationId: string;
    readonly manifestDigest: string;
    readonly pointerDigest: string;
  };
  readonly occurredAt: string;
}

export interface RuntimeLedgerRecoveryFinalizationResult {
  readonly outcome:
    | 'committed'
    | 'idempotent_replay'
    | 'revision_conflict'
    | 'operation_conflict'
    | 'freshness_conflict'
    | 'rejected'
    | 'busy'
    | 'failed'
    | 'outcome_unknown';
  readonly durable: boolean;
  readonly operationId: string;
  readonly requestDigest: string;
  readonly sessionId: string;
  readonly recordedUnderRecoveryEpoch?: number;
  readonly advancedRecoveryEpoch?: number;
  readonly freshRunId?: string;
  readonly claimAuditRef?: string;
  readonly projectionReady: boolean;
  readonly receiptRef?: string;
  readonly failureCode?: string;
}

/**
 * Phase-4 composition must require this capability before enabling recovery execution. The
 * implementation commits the old-epoch outcome, one epoch advance, linked run, claim re-audit,
 * and exact fresh projection reconciliation in one idempotent transaction.
 */
export interface RuntimeLedgerRecoveryFinalizationPort {
  finalizeRecovery(
    command: FinalizeRuntimeLedgerRecoveryCommand,
  ): Promise<RuntimeLedgerRecoveryFinalizationResult>;
  findRecoveryFinalization(
    operationId: string,
  ): Promise<RuntimeLedgerRecoveryFinalizationResult | null>;
}

export type RuntimeLedgerRecoveryFinalizationValidation =
  | { readonly valid: true }
  | { readonly valid: false; readonly failureCode: string };

export function validateRuntimeLedgerRecoveryFinalizationCommand(
  command: FinalizeRuntimeLedgerRecoveryCommand,
): RuntimeLedgerRecoveryFinalizationValidation {
  const requiredRefs = [
    command.operationId,
    command.sessionId,
    command.sliceRef,
    command.principalRef,
    command.planId,
    command.targetCheckpointRef,
    command.safetyCheckpointRef,
    command.recoveryOutcomeRef,
    command.freshRun.runId,
    command.freshRun.linkedFromRunId,
    command.claimReaudit.auditRef,
    command.projectionReconciliation.generationId,
    command.freshness.inspectedProjectionCursorRef,
    command.freshness.workspaceIdentityRef,
    command.freshness.authorityDecisionRef,
    command.freshness.authorityScopeRef,
  ];
  if (requiredRefs.some(value => !value.trim())) {
    return { valid: false, failureCode: 'recovery_finalization_ref_missing' };
  }
  const digests = [
    command.requestDigest,
    command.planRequestDigest,
    command.targetStateDigest,
    command.claimReaudit.beforeClaimSetDigest,
    command.claimReaudit.afterClaimSetDigest,
    command.projectionReconciliation.manifestDigest,
    command.projectionReconciliation.pointerDigest,
    command.freshness.currentClaimSetDigest,
    command.freshness.externalEffectSetDigest,
  ];
  if (digests.some(value => !/^[a-f0-9]{64}$/.test(value))) {
    return { valid: false, failureCode: 'recovery_finalization_digest_invalid' };
  }
  if (
    !Number.isSafeInteger(command.expectedSessionRevision) ||
    command.expectedSessionRevision < 0 ||
    !Number.isSafeInteger(command.expectedOldRecoveryEpoch) ||
    command.expectedOldRecoveryEpoch < 0 ||
    command.nextRecoveryEpoch !== command.expectedOldRecoveryEpoch + 1
  ) {
    return { valid: false, failureCode: 'recovery_finalization_epoch_or_revision_invalid' };
  }
  if (
    command.freshness.inspectedSessionRevision !== command.expectedSessionRevision ||
    !Number.isSafeInteger(command.freshness.inspectedCanonicalEventOffset) ||
    command.freshness.inspectedCanonicalEventOffset < 0 ||
    !Number.isSafeInteger(command.freshness.inspectedProjectionRevision) ||
    command.freshness.inspectedProjectionRevision < 0 ||
    command.freshness.authorityDecision !== 'approved' ||
    !Number.isFinite(Date.parse(command.freshness.planExpiresAt)) ||
    Date.parse(command.occurredAt) >= Date.parse(command.freshness.planExpiresAt) ||
    command.freshness.currentClaimSetDigest !== command.claimReaudit.beforeClaimSetDigest
  ) {
    return { valid: false, failureCode: 'recovery_finalization_freshness_or_authority_invalid' };
  }
  if (
    command.freshRun.linkedCheckpointRef !== command.targetCheckpointRef ||
    command.freshRun.linkedPlanId !== command.planId ||
    command.freshRun.linkedSafetyCheckpointRef !== command.safetyCheckpointRef
  ) {
    return { valid: false, failureCode: 'recovery_finalization_run_link_mismatch' };
  }
  if (!command.claimReaudit.nonOverlapping) {
    return { valid: false, failureCode: 'recovery_finalization_claim_reaudit_failed' };
  }
  if (
    command.projectionReconciliation.state !== 'fresh' ||
    command.projectionReconciliation.sessionRevision !== command.expectedSessionRevision + 1 ||
    command.projectionReconciliation.eventOffset !==
      command.freshness.inspectedCanonicalEventOffset ||
    !Number.isSafeInteger(command.projectionReconciliation.eventOffset) ||
    command.projectionReconciliation.eventOffset < 0
  ) {
    return { valid: false, failureCode: 'recovery_finalization_projection_not_reconciled' };
  }
  if (!Number.isFinite(Date.parse(command.occurredAt))) {
    return { valid: false, failureCode: 'recovery_finalization_time_invalid' };
  }
  return { valid: true };
}

export interface RuntimeLedgerProjectionSnapshot {
  readonly sessionId: string;
  readonly sessionRevision: number;
  readonly lastEventOffset: number;
  readonly events: readonly WorkHistoryEventSnapshot[];
  readonly checkpoints: readonly WorkCheckpointSnapshot[];
}

export interface RuntimeSessionLedgerPort {
  inspectSchema(): Promise<RuntimeLedgerSchemaInspection>;
  initialize(): Promise<RuntimeLedgerInitializationResult>;
  createOrResumeSession(
    command: CreateOrResumeRuntimeLedgerSessionCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  updateSessionRefs(
    command: UpdateRuntimeLedgerSessionRefsCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  appendEvent(command: AppendWorkHistoryEventCommand): Promise<RuntimeLedgerOperationReceipt>;
  appendCheckpoint(command: AppendWorkCheckpointCommand): Promise<RuntimeLedgerOperationReceipt>;
  commitAcceptedPreDispatchCheckpoint(
    command: CommitAcceptedPreDispatchCheckpointCommand,
  ): Promise<RuntimeLedgerOperationReceipt>;
  findOperationReceipt(operationId: string): Promise<RuntimeLedgerOperationReceipt | null>;
  readProjectionSnapshot(sessionId: string): Promise<RuntimeLedgerProjectionSnapshot | null>;
}
